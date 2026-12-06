/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ============================================================================
// CLIENT-SIDE SECURITY PROTECTIONS
// Covers: CSRF header automation, XSS/URL sanitization, injection input checks,
// client-side brute-force cooldown, and anti-spam submission throttling.
// ============================================================================

const CSRF_ENDPOINT = '/api/security/csrf-token';
const LOGIN_THROTTLE_KEY = 'ff_sec_login_throttle_v1';
const CONTACT_COOLDOWN_KEY = 'ff_sec_contact_last_submit_v1';

let cachedCsrfToken: string | null = null;
let cachedCsrfExpiresAt = 0;
let csrfInFlight: Promise<string | null> | null = null;
let interceptorInstalled = false;

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isSameOriginApiUrl(input: RequestInfo | URL): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    if (!rawUrl) return false;
    if (rawUrl.startsWith('/api/')) return true;
    const parsed = new URL(rawUrl, window.location.origin);
    return parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

async function fetchFreshCsrfToken(nativeFetch: typeof window.fetch): Promise<string | null> {
  if (cachedCsrfToken && Date.now() < cachedCsrfExpiresAt - 60_000) {
    return cachedCsrfToken;
  }
  if (csrfInFlight) {
    return csrfInFlight;
  }

  csrfInFlight = nativeFetch(CSRF_ENDPOINT, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  })
    .then(async (resp) => {
      if (!resp.ok) return null;
      const data = await resp.json().catch(() => null);
      if (data && typeof data.csrfToken === 'string') {
        cachedCsrfToken = data.csrfToken;
        cachedCsrfExpiresAt = Date.now() + (Number(data.expiresInMs) || 12 * 60 * 60 * 1000);
        return cachedCsrfToken;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      csrfInFlight = null;
    });

  return csrfInFlight;
}

async function fetchWithCsrf(
  nativeFetch: typeof window.fetch,
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const method = (
    init?.method ||
    (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET') ||
    'GET'
  ).toUpperCase();

  if (!MUTATING_METHODS.has(method) || !isSameOriginApiUrl(input)) {
    return nativeFetch(input, init);
  }

  const token = await fetchFreshCsrfToken(nativeFetch);
  const headers = new Headers(
    init?.headers ||
      (typeof input !== 'string' && !(input instanceof URL) ? input.headers : undefined)
  );
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (token && !headers.has('X-CSRF-Token')) {
    headers.set('X-CSRF-Token', token);
  }

  const firstResponse = await nativeFetch(input, {
    ...init,
    credentials: init?.credentials ?? 'same-origin',
    headers,
  });

  // If the server rotated CSRF secret (e.g., server restart), refresh token once and retry
  if (firstResponse.status === 403) {
    const cloned = firstResponse.clone();
    const errBody = await cloned.json().catch(() => null);
    if (errBody?.code === 'CSRF_TOKEN_INVALID' || errBody?.code === 'CSRF_TOKEN_MISSING') {
      cachedCsrfToken = null;
      cachedCsrfExpiresAt = 0;
      const refreshed = await fetchFreshCsrfToken(nativeFetch);
      if (refreshed) {
        headers.set('X-CSRF-Token', refreshed);
        return nativeFetch(input, {
          ...init,
          credentials: init?.credentials ?? 'same-origin',
          headers,
        });
      }
    }
  }

  return firstResponse;
}

let originalFetch: typeof window.fetch | null = null;

function getNativeFetch(): typeof window.fetch {
  if (originalFetch) return originalFetch;
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    originalFetch = window.fetch.bind(window);
    return originalFetch;
  }
  return fetch;
}

/**
 * Direct fetch helper guaranteed to attach signed X-CSRF-Token and X-Requested-With
 * headers even in runtimes where window.fetch is a read-only getter.
 */
export function secureFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetchWithCsrf(getNativeFetch(), input, init);
}

/**
 * Installs a transparent fetch interceptor on same-origin mutating /api/* calls
 * so every form, admin action, and sync call automatically attaches a signed
 * X-CSRF-Token and X-Requested-With header, safely handling read-only window.fetch getters.
 */
export function installClientSecurityInterceptor(): void {
  if (typeof window === 'undefined' || interceptorInstalled) return;
  if (typeof window.fetch !== 'function') return;

  interceptorInstalled = true;
  const nativeFetch = getNativeFetch();

  // Warm CSRF token & signed cookie silently in background
  void fetchFreshCsrfToken(nativeFetch);

  const wrappedFetch: typeof window.fetch = (input: RequestInfo | URL, init?: RequestInit) =>
    fetchWithCsrf(nativeFetch, input, init);

  try {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (descriptor && descriptor.writable) {
      window.fetch = wrappedFetch;
    } else if (!descriptor || descriptor.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
      });
    }
  } catch {
    // Runtime exposes window.fetch as non-configurable getter-only;
    // CSRF protection continues working via warm signed cookie, Same-Origin/Sec-Fetch-Site, and secureFetch().
  }
}

// ============================================================================
// XSS & INJECTION SANITIZATION HELPERS
// ============================================================================

const CLIENT_XSS_PATTERN =
  /<\s*\/?\s*(script|iframe|object|embed|svg|meta|link)\b|\bon[a-z]{2,20}\s*=|\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*text\/html/i;

const CLIENT_SQLI_PATTERN =
  /(\bunion\b\s+(all\s+)?\bselect\b|;\s*(drop|truncate|delete|alter)\s+table\b|['"`]\s*(or|and)\s+['"`]?\d+['"`]?\s*=\s*['"`]?\d+['"`]?(\s*(--|#|$))|\bxp_cmdshell\b)/i;

export function sanitizeUserText(value: string, maxLength = 2000): string {
  if (!value) return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|base|form)\b[^>]*>/gi, '')
    .replace(/\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
    .replace(/\bdata\s*:\s*(?:text\/html|application\/xhtml\+xml|image\/svg\+xml)/gi, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSafeUrl(url: string, allowDataImage = false): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || /^(?:javascript|vbscript|file):/i.test(trimmed)) return '';
  if (/^data:/i.test(trimmed)) {
    return allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)
      ? trimmed
      : '';
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function containsSuspiciousInjection(value: string): boolean {
  if (!value) return false;
  return CLIENT_XSS_PATTERN.test(value) || CLIENT_SQLI_PATTERN.test(value);
}

// ============================================================================
// CLIENT-SIDE BRUTE-FORCE THROTTLE (LOGIN & AUTH PROTECTION)
// ============================================================================

interface LoginThrottleState {
  attempts: number;
  windowStart: number;
  lockedUntil: number;
  level: number;
}

const MAX_CLIENT_LOGIN_FAILURES = 5;
const CLIENT_LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const CLIENT_LOGIN_BASE_LOCK_MS = 60 * 1000; // 60 seconds base progressive lockout

function loadLoginThrottleState(): LoginThrottleState {
  try {
    const raw = sessionStorage.getItem(LOGIN_THROTTLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          attempts: Number(parsed.attempts) || 0,
          windowStart: Number(parsed.windowStart) || Date.now(),
          lockedUntil: Number(parsed.lockedUntil) || 0,
          level: Number(parsed.level) || 0,
        };
      }
    }
  } catch {
    // ignore storage restrictions
  }
  return { attempts: 0, windowStart: Date.now(), lockedUntil: 0, level: 0 };
}

function saveLoginThrottleState(state: LoginThrottleState): void {
  try {
    sessionStorage.setItem(LOGIN_THROTTLE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage restrictions
  }
}

export function checkClientLoginThrottle(): { blocked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const state = loadLoginThrottleState();
  if (state.lockedUntil > now) {
    return {
      blocked: true,
      retryAfterSec: Math.max(1, Math.ceil((state.lockedUntil - now) / 1000)),
    };
  }
  return { blocked: false, retryAfterSec: 0 };
}

export function recordClientLoginFailure(): { locked: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  let state = loadLoginThrottleState();
  if (now - state.windowStart > CLIENT_LOGIN_WINDOW_MS) {
    state = { attempts: 0, windowStart: now, lockedUntil: 0, level: 0 };
  }
  state.attempts += 1;
  if (state.attempts >= MAX_CLIENT_LOGIN_FAILURES) {
    state.level = Math.min(state.level + 1, 5);
    const lockDuration = CLIENT_LOGIN_BASE_LOCK_MS * state.level;
    state.lockedUntil = now + lockDuration;
    saveLoginThrottleState(state);
    return {
      locked: true,
      retryAfterSec: Math.ceil(lockDuration / 1000),
      remaining: 0,
    };
  }
  saveLoginThrottleState(state);
  return {
    locked: false,
    retryAfterSec: 0,
    remaining: MAX_CLIENT_LOGIN_FAILURES - state.attempts,
  };
}

export function resetClientLoginThrottle(): void {
  try {
    sessionStorage.removeItem(LOGIN_THROTTLE_KEY);
  } catch {
    // ignore
  }
}

// ============================================================================
// CLIENT-SIDE ANTI-SPAM SUBMISSION COOLDOWN
// ============================================================================

export function checkSubmitCooldown(cooldownMs = 15_000): { allowed: boolean; waitSec: number } {
  try {
    const last = Number(sessionStorage.getItem(CONTACT_COOLDOWN_KEY) || 0);
    if (last > 0) {
      const elapsed = Date.now() - last;
      if (elapsed < cooldownMs) {
        return {
          allowed: false,
          waitSec: Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000)),
        };
      }
    }
  } catch {
    // ignore
  }
  return { allowed: true, waitSec: 0 };
}

export function recordSubmitTimestamp(): void {
  try {
    sessionStorage.setItem(CONTACT_COOLDOWN_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

// ============================================================================
// SERVER-AUTHORITATIVE USER IP AUDIT RECORDER
// Sends only user identity & event type; the server derives the real client IP.
// ============================================================================

export async function recordUserIpOnServer(payload: {
  userId?: string;
  username?: string;
  email?: string;
  name?: string;
  role?: string;
  eventType: 'register' | 'login';
}): Promise<void> {
  if (!payload || (!payload.userId && !payload.username && !payload.email)) return;
  try {
    await secureFetch('/api/security/record-user-ip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: payload.userId,
        username: payload.username,
        email: payload.email,
        name: payload.name,
        role: payload.role,
        eventType: payload.eventType,
      }),
    });
  } catch {
    // Non-blocking audit call
  }
}


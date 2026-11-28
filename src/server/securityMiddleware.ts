/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import type { Request, Response, NextFunction } from 'express';

// ============================================================================
// 1. CONSTANTS & HELPERS
// ============================================================================

const CSRF_RUNTIME_SECRET =
  (process.env.CSRF_SECRET && process.env.CSRF_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');

const CSRF_TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_JSON_DEPTH = 16;
const MAX_OBJECT_KEYS = 250;
const MAX_ARRAY_ITEMS = 1000;
const MAX_STORE_ENTRIES = 10000;

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const NOSQL_OPERATOR_KEYS = new Set([
  '$gt',
  '$gte',
  '$lt',
  '$lte',
  '$ne',
  '$eq',
  '$in',
  '$nin',
  '$where',
  '$regex',
  '$or',
  '$and',
  '$nor',
  '$not',
  '$expr',
  '$function',
  '$accumulator',
  '$lookup',
  '$set',
  '$unset',
  '$inc',
  '$push',
  '$pull',
  '$elemMatch',
  '$exists',
  '$type',
  '$jsonSchema',
]);

// High-confidence SQL injection attack patterns (carefully tuned to avoid false positives on normal Spanish prose)
const SQLI_PATTERNS: RegExp[] = [
  /(\bunion\b\s+(all\s+)?\bselect\b)/i,
  /(\bselect\b\s+[\w*.,\s]+\s+\bfrom\b\s+\b(information_schema|mysql|pg_catalog|sys|sqlite_master|users|admin)\b)/i,
  /(;\s*(drop|truncate|alter|delete|insert|update|exec|execute|declare)\s+(table|database|from|into)\b)/i,
  /(['"`]\s*(or|and)\s+['"`]?\d+['"`]?\s*=\s*['"`]?\d+['"`]?(\s*(--|#|\/\*|$)))/i,
  /(\bor\b\s+1\s*=\s*1\s*(--|#|\/\*))/i,
  /(\bwaitfor\b\s+\bdelay\b|\bbenchmark\s*\(|\bpg_sleep\s*\(|\bsleep\s*\(\s*\d+\s*\))/i,
  /(\bxp_cmdshell\b|\bload_file\s*\(|\binto\s+outfile\b|\binto\s+dumpfile\b)/i,
];

// High-confidence XSS payload patterns
const XSS_TAG_PATTERN = /<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|base|form)\b[^>]*>/gi;
const XSS_EVENT_ATTR_PATTERN = /\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const XSS_PROTOCOL_PATTERN = /\b(?:javascript|vbscript)\s*:/gi;
const XSS_DATA_HTML_PATTERN = /\bdata\s*:\s*(?:text\/html|application\/xhtml\+xml|image\/svg\+xml)/gi;

// Known malicious scanners & automated vulnerability tools
const MALICIOUS_BOT_UA_PATTERN =
  /\b(sqlmap|nikto|nessus|masscan|zgrab|acunetix|dirbuster|gobuster|wpscan|nuclei|hydra|medusa|commix|havij|openvas|netsparker|appscan|wfuzz|ffuf|feroxbuster|metasploit|w3af|skipfish|arachni)\b/i;

export function getClientIp(req: IncomingMessage | Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  if (Array.isArray(xff) && xff[0]) {
    return xff[0].split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// ============================================================================
// 2. XSS & SECURITY HEADERS PROTECTION
// ============================================================================

export function sanitizePlainText(value: unknown, maxLength = 2000): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Remove null bytes and non-printable control chars (keep newline, tab, carriage return)
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  // Strip dangerous script/iframe/object/embed tags and inline script contents
  text = text.replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '');
  text = text.replace(/<\s*style\b[^>]*>[\s\S]*?<\s*\/\s*style\s*>/gi, '');
  text = text.replace(XSS_TAG_PATTERN, '');
  text = text.replace(XSS_EVENT_ATTR_PATTERN, '');
  text = text.replace(XSS_PROTOCOL_PATTERN, '');
  text = text.replace(XSS_DATA_HTML_PATTERN, '');
  // Strip any remaining angle brackets that look like raw HTML tags
  text = text.replace(/<\/?[a-z][a-z0-9:-]*(\s+[^>]*)?>/gi, '');
  return text.trim().slice(0, maxLength);
}

export function sanitizeSafeUrl(
  value: unknown,
  options: { allowDataImage?: boolean; maxLength?: number } = {}
): string {
  const maxLength = options.maxLength ?? 1000;
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, maxLength);
  if (!trimmed) return '';
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return '';
  if (/^(?:javascript|vbscript|file):/i.test(trimmed)) return '';
  if (/^data:/i.test(trimmed)) {
    if (
      options.allowDataImage &&
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)
    ) {
      return trimmed;
    }
    return '';
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function applySecurityHeaders(req: Request, res: Response, next: NextFunction): void {
  // Never emit X-Frame-Options because this app renders inside an iframe preview
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(self), camera=(self), payment=(self), usb=(), magnetometer=()'
  );

  // Content Security Policy tuned to prevent XSS while staying fully compatible with Vite, React, Google Fonts, iOS Safari media & iframe embedding
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https: http:",
    "media-src 'self' data: blob: https: http:",
    "connect-src 'self' https: http: wss: ws: blob: data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  res.setHeader('Content-Security-Policy', cspDirectives.join('; '));

  if (req.headers['x-forwarded-proto'] === 'https' || req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}

// ============================================================================
// 3. SQL / NoSQL INJECTION & PROTOTYPE POLLUTION PROTECTION
// ============================================================================

function isLargeMediaDataString(val: string): boolean {
  if (val.length > 4096) {
    if (
      val.startsWith('data:image/') ||
      val.startsWith('data:video/') ||
      val.startsWith('data:audio/') ||
      /^[A-Za-z0-9+/=\r\n]+$/.test(val.slice(0, 256))
    ) {
      return true;
    }
  }
  return false;
}

export function detectSqlInjectionString(value: string): boolean {
  if (!value || value.length < 5 || isLargeMediaDataString(value)) return false;
  return SQLI_PATTERNS.some((pattern) => pattern.test(value));
}

export interface DeepSanitizeResult {
  value: any;
  detectedNoSqlInjection: boolean;
  detectedSqlInjection: boolean;
  depthExceeded: boolean;
}

export function sanitizeDeepPayload(
  input: any,
  options: { checkSql?: boolean; stripXssStrings?: boolean; maxDepth?: number } = {},
  depth = 0
): DeepSanitizeResult {
  const maxDepth = options.maxDepth ?? MAX_JSON_DEPTH;
  if (depth > maxDepth) {
    return {
      value: undefined,
      detectedNoSqlInjection: false,
      detectedSqlInjection: false,
      depthExceeded: true,
    };
  }

  if (input === null || input === undefined) {
    return {
      value: input,
      detectedNoSqlInjection: false,
      detectedSqlInjection: false,
      depthExceeded: false,
    };
  }

  if (Buffer.isBuffer(input)) {
    return {
      value: input,
      detectedNoSqlInjection: false,
      detectedSqlInjection: false,
      depthExceeded: false,
    };
  }

  if (typeof input === 'string') {
    if (isLargeMediaDataString(input)) {
      return {
        value: input,
        detectedNoSqlInjection: false,
        detectedSqlInjection: false,
        depthExceeded: false,
      };
    }
    const detectedSql = options.checkSql ? detectSqlInjectionString(input) : false;
    let cleaned = input.replace(/\u0000/g, '');
    if (options.stripXssStrings) {
      cleaned = cleaned
        .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
        .replace(XSS_TAG_PATTERN, '')
        .replace(XSS_EVENT_ATTR_PATTERN, '')
        .replace(XSS_PROTOCOL_PATTERN, '')
        .replace(XSS_DATA_HTML_PATTERN, '');
    }
    return {
      value: cleaned,
      detectedNoSqlInjection: false,
      detectedSqlInjection: detectedSql,
      depthExceeded: false,
    };
  }

  if (typeof input !== 'object') {
    return {
      value: input,
      detectedNoSqlInjection: false,
      detectedSqlInjection: false,
      depthExceeded: false,
    };
  }

  if (Array.isArray(input)) {
    let detectedNoSql = false;
    let detectedSql = false;
    let depthExceeded = false;
    const bounded = input.slice(0, MAX_ARRAY_ITEMS);
    const out: any[] = [];
    for (const item of bounded) {
      const res = sanitizeDeepPayload(item, options, depth + 1);
      if (res.detectedNoSqlInjection) detectedNoSql = true;
      if (res.detectedSqlInjection) detectedSql = true;
      if (res.depthExceeded) depthExceeded = true;
      out.push(res.value);
    }
    return {
      value: out,
      detectedNoSqlInjection: detectedNoSql,
      detectedSqlInjection: detectedSql,
      depthExceeded,
    };
  }

  // Plain object inspection
  const out: Record<string, any> = {};
  let detectedNoSql = false;
  let detectedSql = false;
  let depthExceeded = false;

  const keys = Object.keys(input).slice(0, MAX_OBJECT_KEYS);
  for (const key of keys) {
    if (FORBIDDEN_PROTO_KEYS.has(key)) {
      detectedNoSql = true;
      continue;
    }
    if (NOSQL_OPERATOR_KEYS.has(key) || key.startsWith('$')) {
      detectedNoSql = true;
      continue;
    }
    const res = sanitizeDeepPayload(input[key], options, depth + 1);
    if (res.detectedNoSqlInjection) detectedNoSql = true;
    if (res.detectedSqlInjection) detectedSql = true;
    if (res.depthExceeded) depthExceeded = true;
    out[key] = res.value;
  }

  return {
    value: out,
    detectedNoSqlInjection: detectedNoSql,
    detectedSqlInjection: detectedSql,
    depthExceeded,
  };
}

export function injectionProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.url || !req.url.startsWith('/api/')) {
    next();
    return;
  }

  // Skip raw Stripe webhook body (protected by HMAC verification)
  if (req.path === '/api/founders/stripe-webhook') {
    next();
    return;
  }

  // 1. Inspect query parameters for SQL/NoSQL injection
  if (req.query && typeof req.query === 'object') {
    const queryCheck = sanitizeDeepPayload(req.query, { checkSql: true, stripXssStrings: true });
    if (queryCheck.depthExceeded) {
      res.status(400).json({ error: 'Estructura de consulta demasiado compleja.' });
      return;
    }
    if (queryCheck.detectedNoSqlInjection || queryCheck.detectedSqlInjection) {
      res.status(400).json({
        error: 'Solicitud bloqueada por patrón sospechoso de inyección en los parámetros.',
      });
      return;
    }
  }

  // 2. Inspect JSON body (skip raw binary Buffers)
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    const bodyCheck = sanitizeDeepPayload(req.body, { checkSql: true, stripXssStrings: true });
    if (bodyCheck.depthExceeded) {
      res.status(400).json({ error: 'Profundidad máxima de datos JSON excedida.' });
      return;
    }
    if (bodyCheck.detectedNoSqlInjection || bodyCheck.detectedSqlInjection) {
      res.status(400).json({
        error: 'Solicitud bloqueada por detección de patrón de inyección SQL/NoSQL no permitido.',
      });
      return;
    }
    req.body = bodyCheck.value;
  }

  next();
}

// ============================================================================
// 4. CSRF PROTECTION (SIGNED DOUBLE-SUBMIT TOKEN + SAME-ORIGIN VERIFICATION)
// ============================================================================

export function generateSignedCsrfToken(): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const issuedAt = Date.now().toString(36);
  const payload = `${nonce}.${issuedAt}`;
  const signature = crypto
    .createHmac('sha256', CSRF_RUNTIME_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 32);
  return `${payload}.${signature}`;
}

export function verifySignedCsrfToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return false;
  const [nonce, issuedAtStr, signature] = parts;
  if (!nonce || !issuedAtStr || !signature) return false;

  const issuedAt = parseInt(issuedAtStr, 36);
  if (!Number.isFinite(issuedAt)) return false;
  const age = Date.now() - issuedAt;
  if (age < -60000 || age > CSRF_TOKEN_TTL_MS) return false;

  const payload = `${nonce}.${issuedAtStr}`;
  const expectedSig = crypto
    .createHmac('sha256', CSRF_RUNTIME_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 32);

  return timingSafeStringEqual(signature, expectedSig);
}

function isSameOriginRequest(req: IncomingMessage): boolean {
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers['host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const originHeader = String(req.headers['origin'] || '').trim();
  const refererHeader = String(req.headers['referer'] || '').trim();

  if (!originHeader && !refererHeader) {
    // No browser cross-origin headers present (e.g., same-origin fetch without Origin or server call)
    return true;
  }

  const checkHost = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      const reqHost = parsed.host.toLowerCase();
      if (!hostHeader) return true;
      if (reqHost === hostHeader) return true;
      // Allow localhost / 127.0.0.1 parity in local dev
      const normA = reqHost.replace(/^127\.0\.0\.1/, 'localhost');
      const normB = hostHeader.replace(/^127\.0\.0\.1/, 'localhost');
      return normA === normB;
    } catch {
      return false;
    }
  };

  if (originHeader && originHeader !== 'null') {
    return checkHost(originHeader);
  }
  if (refererHeader) {
    return checkHost(refererHeader);
  }
  return false;
}

export function handleCsrfTokenEndpoint(req: Request, res: Response): void {
  const token = generateSignedCsrfToken();
  const isHttps = req.headers['x-forwarded-proto'] === 'https' || req.secure;
  const cookieAttrs = isHttps
    ? `ff_csrf_token=${token}; Path=/; Max-Age=${Math.floor(CSRF_TOKEN_TTL_MS / 1000)}; Secure; SameSite=None; Partitioned`
    : `ff_csrf_token=${token}; Path=/; Max-Age=${Math.floor(CSRF_TOKEN_TTL_MS / 1000)}; SameSite=Lax`;

  res.setHeader('Set-Cookie', cookieAttrs);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ csrfToken: token, expiresInMs: CSRF_TOKEN_TTL_MS });
}

function readCookieValue(req: IncomingMessage, cookieName: string): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader || typeof cookieHeader !== 'string') return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === cookieName) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

function isNonSimpleContentType(req: IncomingMessage): boolean {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  return (
    ct.includes('application/json') ||
    ct.includes('application/octet-stream') ||
    ct.startsWith('video/')
  );
}

export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  if (!req.url || !req.url.startsWith('/api/')) {
    next();
    return;
  }

  // Stripe webhooks use raw-body HMAC signature verification instead of browser CSRF tokens
  if (req.path === '/api/founders/stripe-webhook' || req.path === '/api/security/csrf-token') {
    next();
    return;
  }

  // Step 1: Reject cross-site Fetch Metadata and Origin/Referer mismatches immediately
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site' || !isSameOriginRequest(req)) {
    res.status(403).json({
      error: 'Solicitud bloqueada por protección CSRF (origen no autorizado).',
      code: 'CSRF_ORIGIN_MISMATCH',
    });
    return;
  }

  // Step 2: If explicit X-CSRF-Token header is provided, it MUST be cryptographically valid
  const csrfHeader = String(req.headers['x-csrf-token'] || '').trim();
  if (csrfHeader) {
    if (!verifySignedCsrfToken(csrfHeader)) {
      res.status(403).json({
        error: 'Token CSRF inválido o expirado. Recarga la solicitud.',
        code: 'CSRF_TOKEN_INVALID',
      });
      return;
    }
    next();
    return;
  }

  // Step 3: Allow same-origin requests carrying explicit non-simple XHR/auth headers
  const xRequestedWith = String(req.headers['x-requested-with'] || '').toLowerCase();
  const hasExplicitAuth = Boolean(req.headers['x-admin-token'] || req.headers['authorization']);
  if (xRequestedWith === 'xmlhttprequest' || hasExplicitAuth) {
    next();
    return;
  }

  // Step 4: Allow same-origin non-simple JSON/media browser fetches when paired with
  // a valid signed ff_csrf_token cookie OR browser-enforced Sec-Fetch-Site: same-origin
  // (cross-site HTML forms cannot send application/json and cross-site fetches fail CORS preflight)
  const csrfCookie = readCookieValue(req, 'ff_csrf_token');
  if (
    isNonSimpleContentType(req) &&
    (verifySignedCsrfToken(csrfCookie) || (secFetchSite === 'same-origin' && Boolean(req.headers['origin'])))
  ) {
    next();
    return;
  }

  // Block forged cross-site simple form POSTs or unverified requests lacking CSRF credentials
  res.status(403).json({
    error: 'Protección CSRF activa: falta el token de verificación de seguridad.',
    code: 'CSRF_TOKEN_MISSING',
  });
}

// ============================================================================
// 5. BOTS & SPAM PROTECTION
// ============================================================================

const recentSubmissionFingerprints = new Map<string, number>();

export function botProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.url || !req.url.startsWith('/api/')) {
    next();
    return;
  }

  // Allow Stripe webhook user-agent unconditionally
  if (req.path === '/api/founders/stripe-webhook') {
    next();
    return;
  }

  const userAgent = String(req.headers['user-agent'] || '').trim();

  if (userAgent && MALICIOUS_BOT_UA_PATTERN.test(userAgent)) {
    res.status(403).json({
      error: 'Acceso bloqueado por detección de herramienta automatizada no autorizada.',
    });
    return;
  }

  // Block missing User-Agent on sensitive public write endpoints
  const method = (req.method || 'GET').toUpperCase();
  if (
    !userAgent &&
    method !== 'GET' &&
    (req.path === '/api/contact' || req.path === '/api/founders/reserve' || req.path === '/api/admin/auth/verify')
  ) {
    res.status(403).json({
      error: 'Solicitud bloqueada por política anti-bots.',
    });
    return;
  }

  next();
}

export interface AntiSpamValidationResult {
  allowed: boolean;
  statusCode?: number;
  error?: string;
  reason?: 'honeypot' | 'too_fast' | 'duplicate' | 'link_spam';
}

export function validateAntiSpamSubmission(
  req: IncomingMessage | Request,
  body: Record<string, any>,
  options: { minElapsedMs?: number; textFields?: string[]; duplicateWindowMs?: number; maxLinks?: number } = {}
): AntiSpamValidationResult {
  const minElapsedMs = options.minElapsedMs ?? 1200;
  const duplicateWindowMs = options.duplicateWindowMs ?? 60_000;
  const maxLinks = options.maxLinks ?? 5;

  // 1. Honeypot trap check
  const honeypotCandidates = [
    body?._hp_website,
    body?.website_hp,
    body?.company_url_hp,
    body?.hp_field,
  ];
  if (honeypotCandidates.some((v) => typeof v === 'string' && v.trim().length > 0)) {
    return {
      allowed: false,
      statusCode: 400,
      error: 'Envío rechazado por validación anti-bots.',
      reason: 'honeypot',
    };
  }

  // 2. Minimum human fill-time check (when client timestamp is supplied)
  if (body?._formStartedAt !== undefined) {
    const startedAt = Number(body._formStartedAt);
    if (Number.isFinite(startedAt) && startedAt > 0) {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= 0 && elapsed < minElapsedMs) {
        return {
          allowed: false,
          statusCode: 429,
          error: 'Envío demasiado rápido detectado. Por favor, espera un instante e inténtalo de nuevo.',
          reason: 'too_fast',
        };
      }
    }
  }

  // 3. Link flood spam detection
  const combinedText = (options.textFields || [])
    .map((field) => String(body?.[field] || ''))
    .join(' ');
  const urlMatches = combinedText.match(/https?:\/\/[^\s]+/gi) || [];
  if (urlMatches.length > maxLinks) {
    return {
      allowed: false,
      statusCode: 400,
      error: 'Tu mensaje contiene demasiados enlaces externos y ha sido retenido por el filtro anti-spam.',
      reason: 'link_spam',
    };
  }

  // 4. Duplicate payload throttle per IP
  const ip = getClientIp(req);
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${ip}|${combinedText.toLowerCase().replace(/\s+/g, ' ').trim()}`)
    .digest('hex');

  const now = Date.now();
  const prevTs = recentSubmissionFingerprints.get(fingerprint);
  if (prevTs && now - prevTs < duplicateWindowMs) {
    return {
      allowed: false,
      statusCode: 429,
      error: 'Ya hemos recibido un mensaje idéntico hace unos segundos. Evita envíos duplicados.',
      reason: 'duplicate',
    };
  }

  if (recentSubmissionFingerprints.size >= MAX_STORE_ENTRIES) {
    const firstKey = recentSubmissionFingerprints.keys().next().value;
    if (firstKey) recentSubmissionFingerprints.delete(firstKey);
  }
  recentSubmissionFingerprints.set(fingerprint, now);

  return { allowed: true };
}

// ============================================================================
// 6. BRUTE-FORCE PROTECTION (PROGRESSIVE LOCKOUT PER IP & ACCOUNT)
// ============================================================================

interface BruteForceRecord {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
  lockoutLevel: number;
}

class BruteForceGuard {
  private readonly store = new Map<string, BruteForceRecord>();
  private readonly windowMs = 15 * 60 * 1000; // 15 minutes
  private readonly maxFailures = 5;
  private readonly baseLockoutMs = 15 * 60 * 1000; // 15 minutes base lockout

  private makeKeys(ip: string, identifier?: string): string[] {
    const cleanId = String(identifier || '')
      .trim()
      .toLowerCase()
      .slice(0, 64);
    const keys = [`ip:${ip}`];
    if (cleanId) keys.push(`acct:${ip}:${cleanId}`);
    return keys;
  }

  check(ip: string, identifier?: string): { blocked: boolean; retryAfterSec: number } {
    const now = Date.now();
    let maxRemainingMs = 0;

    for (const key of this.makeKeys(ip, identifier)) {
      const rec = this.store.get(key);
      if (!rec) continue;
      if (rec.lockedUntil > now) {
        maxRemainingMs = Math.max(maxRemainingMs, rec.lockedUntil - now);
      } else if (now - rec.firstFailureAt > this.windowMs) {
        this.store.delete(key);
      }
    }

    if (maxRemainingMs > 0) {
      return {
        blocked: true,
        retryAfterSec: Math.max(1, Math.ceil(maxRemainingMs / 1000)),
      };
    }
    return { blocked: false, retryAfterSec: 0 };
  }

  recordFailure(ip: string, identifier?: string): { locked: boolean; attemptsRemaining: number; retryAfterSec: number } {
    const now = Date.now();
    let locked = false;
    let maxRetrySec = 0;
    let minRemaining = this.maxFailures;

    for (const key of this.makeKeys(ip, identifier)) {
      let rec = this.store.get(key);
      if (!rec || now - rec.firstFailureAt > this.windowMs) {
        rec = {
          failures: 0,
          firstFailureAt: now,
          lockedUntil: 0,
          lockoutLevel: 0,
        };
      }

      rec.failures += 1;

      if (rec.failures >= this.maxFailures) {
        rec.lockoutLevel = Math.min(rec.lockoutLevel + 1, 4);
        const lockoutDuration = this.baseLockoutMs * rec.lockoutLevel;
        rec.lockedUntil = now + lockoutDuration;
        locked = true;
        maxRetrySec = Math.max(maxRetrySec, Math.ceil(lockoutDuration / 1000));
        minRemaining = 0;
      } else {
        minRemaining = Math.min(minRemaining, this.maxFailures - rec.failures);
      }

      if (this.store.size >= MAX_STORE_ENTRIES) {
        const oldest = this.store.keys().next().value;
        if (oldest) this.store.delete(oldest);
      }
      this.store.set(key, rec);
    }

    return { locked, attemptsRemaining: minRemaining, retryAfterSec: maxRetrySec };
  }

  recordSuccess(ip: string, identifier?: string): void {
    for (const key of this.makeKeys(ip, identifier)) {
      this.store.delete(key);
    }
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, rec] of this.store.entries()) {
      if (rec.lockedUntil <= now && now - rec.firstFailureAt > this.windowMs) {
        this.store.delete(key);
      }
    }
  }
}

export const bruteForceGuard = new BruteForceGuard();

// ============================================================================
// 7. DoS & RESOURCE ABUSE PROTECTION (RATE LIMITERS & BOUNDED BODY READER)
// ============================================================================

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  name: string;
  windowMs: number;
  maxRequests: number;
  message?: string;
  skip?: (req: IncomingMessage | Request) => boolean;
}

export class MemoryRateLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();
  private readonly opts: RateLimiterOptions;

  constructor(opts: RateLimiterOptions) {
    this.opts = opts;
  }

  checkAndConsume(req: IncomingMessage | Request, res: ServerResponse): boolean {
    if (this.opts.skip && this.opts.skip(req)) {
      return true;
    }

    const ip = getClientIp(req);
    const now = Date.now();
    let bucket = this.buckets.get(ip);

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + this.opts.windowMs };
      if (this.buckets.size >= MAX_STORE_ENTRIES) {
        const oldestKey = this.buckets.keys().next().value;
        if (oldestKey) this.buckets.delete(oldestKey);
      }
      this.buckets.set(ip, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, this.opts.maxRequests - bucket.count);
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    res.setHeader('X-RateLimit-Limit', String(this.opts.maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > this.opts.maxRequests) {
      res.setHeader('Retry-After', String(retryAfterSec));
      res.statusCode = 429;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error:
            this.opts.message ||
            `Demasiadas solicitudes. Por favor, espera ${retryAfterSec} segundos antes de intentarlo de nuevo.`,
          retryAfterSec,
          code: 'RATE_LIMIT_EXCEEDED',
        })
      );
      return false;
    }

    return true;
  }

  middleware = (req: Request, res: Response, next: NextFunction): void => {
    if (!this.checkAndConsume(req, res)) {
      return;
    }
    next();
  };

  cleanup(): void {
    const now = Date.now();
    for (const [key, bucket] of this.buckets.entries()) {
      if (now >= bucket.resetAt) {
        this.buckets.delete(key);
      }
    }
  }
}

export const globalApiRateLimiter = new MemoryRateLimiter({
  name: 'global-api',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 240,
  skip: (req) => {
    const url = req.url || '';
    return (
      !url.startsWith('/api/') ||
      url.startsWith('/api/founders/stripe-webhook') ||
      url.startsWith('/api/live-rooms/')
    );
  },
  message: 'Límite de solicitudes de la API alcanzado. Inténtalo de nuevo en unos segundos.',
});

export const publicMutationRateLimiter = new MemoryRateLimiter({
  name: 'public-mutation',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 25,
  message: 'Has realizado demasiados envíos en poco tiempo. Espera un momento antes de continuar.',
});

export const authEndpointRateLimiter = new MemoryRateLimiter({
  name: 'auth-endpoint',
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 20,
  message: 'Demasiados intentos de inicio de sesión desde esta conexión. Inténtalo más tarde.',
});

export const uploadEndpointRateLimiter = new MemoryRateLimiter({
  name: 'upload-endpoint',
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 6,
  message: 'Límite de subidas de vídeo alcanzado temporalmente. Inténtalo de nuevo más tarde.',
});

// Bounded raw stream body reader to prevent memory exhaustion DoS
export class PayloadTooLargeError extends Error {
  constructor(maxBytes: number) {
    super(`Payload exceeds limit of ${maxBytes} bytes`);
    this.name = 'PayloadTooLargeError';
  }
}

export function readBoundedRawBody(req: IncomingMessage, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        settled = true;
        req.pause();
        reject(new PayloadTooLargeError(maxBytes));
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

// Periodic background cleanup so in-memory maps never grow unbounded
const securityCleanupTimer = setInterval(() => {
  globalApiRateLimiter.cleanup();
  publicMutationRateLimiter.cleanup();
  authEndpointRateLimiter.cleanup();
  uploadEndpointRateLimiter.cleanup();
  bruteForceGuard.cleanup();

  const now = Date.now();
  for (const [key, ts] of recentSubmissionFingerprints.entries()) {
    if (now - ts > 5 * 60 * 1000) {
      recentSubmissionFingerprints.delete(key);
    }
  }
}, 60_000);

if (typeof securityCleanupTimer.unref === 'function') {
  securityCleanupTimer.unref();
}

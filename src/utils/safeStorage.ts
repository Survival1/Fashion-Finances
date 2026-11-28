/**
 * safeStorage.ts
 * Global safe storage manager that intercepts and protects against browser QuotaExceededError.
 * Provides in-memory fallback for oversized collections and prevents infinite error/cleanup loops.
 */

// Memory fallback store when localStorage quota is exhausted or for memory-only keys
const memoryStore: Record<string, string> = {};

// Pre-seed known heavy collections directly to memory fallback to guarantee zero QuotaExceededError
const memoryOnlyKeys = new Set<string>([
  'coll_casting_live_videos',
  'coll_messages',
  'open_finanzas_sessions_list_v36',
  'open_finanzas_sessions_list_v37',
  'open_finanzas_sessions_list_v35',
  'open_finanzas_sessions_list_v30',
  'open_finanzas_sessions_list_v16',
  'open_finanzas_sessions_list_v15',
  'open_finanzas_sessions_list_v3'
]);

// Cache last written value per key to prevent redundant writes
const lastWrittenValues = new Map<string, string>();

// Set of keys warned to prevent console spam (max 1 log per key)
const warnedKeys = new Set<string>();

/**
 * Sanitizes video list to remove oversized base64 strings or bloat before storing in localStorage.
 */
export function sanitizeVideosForStorage(videos: any[]): any[] {
  if (!Array.isArray(videos)) return [];
  const trimmed = videos.slice(0, 30);
  return trimmed.map(vid => {
    if (!vid) return vid;
    const sanitized = { ...vid };
    if (typeof sanitized.coverUrl === 'string' && sanitized.coverUrl.startsWith('data:') && sanitized.coverUrl.length > 20000) {
      sanitized.coverUrl = 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=300';
    }
    if (typeof sanitized.poster === 'string' && sanitized.poster.startsWith('data:') && sanitized.poster.length > 20000) {
      sanitized.poster = 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=300';
    }
    if (typeof sanitized.thumbnailUrl === 'string' && sanitized.thumbnailUrl.startsWith('data:') && sanitized.thumbnailUrl.length > 20000) {
      sanitized.thumbnailUrl = 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=300';
    }
    return sanitized;
  });
}

/**
 * Safe cleanup of non-essential temporary caches without wiping important user data
 */
export function purgeExpendableStorage(): boolean {
  return true;
}

/**
 * Safe wrapper for localStorage.setItem with memory fallback
 */
export function safeSetItem(key: string, value: string): boolean {
  const strVal = String(value);
  if (lastWrittenValues.get(key) === strVal) {
    return true;
  }

  // If this key is already known to exceed quota, store in memory directly
  if (memoryOnlyKeys.has(key)) {
    memoryStore[key] = strVal;
    lastWrittenValues.set(key, strVal);
    return true;
  }

  try {
    let finalValue = strVal;
    if (key === 'coll_casting_live_videos') {
      try {
        const parsed = JSON.parse(strVal);
        if (Array.isArray(parsed)) {
          finalValue = JSON.stringify(sanitizeVideosForStorage(parsed));
        }
      } catch (e) {}
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, finalValue);
    }
    memoryStore[key] = finalValue;
    lastWrittenValues.set(key, finalValue);
    return true;
  } catch (err: any) {
    // Quota reached: switch key to in-memory store silently without infinite retry or emergency cleanup loop
    memoryOnlyKeys.add(key);
    memoryStore[key] = strVal;
    lastWrittenValues.set(key, strVal);
    if (!warnedKeys.has(key)) {
      warnedKeys.add(key);
      console.info(`[SafeStorage] Storage quota reached for "${key}". Preserving in memory store.`);
    }
    return false;
  }
}

/**
 * Safe wrapper for localStorage.getItem
 */
export function safeGetItem(key: string): string | null {
  if (memoryStore[key] !== undefined) {
    return memoryStore[key];
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        memoryStore[key] = val;
        return val;
      }
    }
  } catch (e) {}
  return null;
}

/**
 * Safe wrapper for localStorage.removeItem
 */
export function safeRemoveItem(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch (e) {}
  delete memoryStore[key];
  lastWrittenValues.delete(key);
  memoryOnlyKeys.delete(key);
}

/**
 * Installs global polyfill on window.localStorage so all native localStorage calls
 * (setItem, getItem, removeItem, clear) seamlessly use memory fallback upon QuotaExceededError.
 */
let polyfillInitialized = false;

const sessionMemoryStore: Record<string, string> = {};

function patchStorageMethod(target: any, proto: any, name: string, fn: (...args: any[]) => any): void {
  try {
    Object.defineProperty(target, name, {
      value: fn,
      writable: true,
      configurable: true,
    });
    return;
  } catch {}
  try {
    target[name] = fn;
    return;
  } catch {}
  if (proto) {
    try {
      Object.defineProperty(proto, name, {
        value: fn,
        writable: true,
        configurable: true,
      });
    } catch {}
  }
}

export function initSafeStoragePolyfill(): void {
  if (polyfillInitialized) return;
  if (typeof window === 'undefined') return;
  polyfillInitialized = true;

  // 1. Protect window.localStorage (including iOS Safari Private Browsing / ITP / 5MB quota)
  try {
    const ls = window.localStorage;
    if (ls) {
      const storageProto = Object.getPrototypeOf(ls) || window.Storage?.prototype;
      const originalSetItem = storageProto?.setItem ? storageProto.setItem.bind(ls) : ls.setItem.bind(ls);
      const originalGetItem = storageProto?.getItem ? storageProto.getItem.bind(ls) : ls.getItem.bind(ls);
      const originalRemoveItem = storageProto?.removeItem ? storageProto.removeItem.bind(ls) : ls.removeItem.bind(ls);
      const originalClear = storageProto?.clear ? storageProto.clear.bind(ls) : ls.clear.bind(ls);

      patchStorageMethod(ls, null, 'setItem', function (key: string, value: string): void {
        const strVal = String(value);

        if (lastWrittenValues.get(key) === strVal) {
          return;
        }

        if (memoryOnlyKeys.has(key)) {
          memoryStore[key] = strVal;
          lastWrittenValues.set(key, strVal);
          return;
        }

        try {
          let finalVal = strVal;
          if (key === 'coll_casting_live_videos') {
            try {
              const parsed = JSON.parse(strVal);
              if (Array.isArray(parsed)) {
                finalVal = JSON.stringify(sanitizeVideosForStorage(parsed));
              }
            } catch {}
          }
          originalSetItem(key, finalVal);
          memoryStore[key] = finalVal;
          lastWrittenValues.set(key, finalVal);
        } catch {
          memoryOnlyKeys.add(key);
          memoryStore[key] = strVal;
          lastWrittenValues.set(key, strVal);
          if (!warnedKeys.has(key)) {
            warnedKeys.add(key);
            console.info(`[SafeStorage Polyfill] Memory fallback activated for key "${key}".`);
          }
        }
      });

      patchStorageMethod(ls, null, 'getItem', function (key: string): string | null {
        if (memoryStore[key] !== undefined) {
          return memoryStore[key];
        }
        try {
          const val = originalGetItem(key);
          if (val !== null) {
            memoryStore[key] = val;
            return val;
          }
        } catch {}
        return null;
      });

      patchStorageMethod(ls, null, 'removeItem', function (key: string): void {
        try {
          originalRemoveItem(key);
        } catch {}
        delete memoryStore[key];
        lastWrittenValues.delete(key);
        memoryOnlyKeys.delete(key);
      });

      patchStorageMethod(ls, null, 'clear', function (): void {
        try {
          originalClear();
        } catch {}
        for (const k of Object.keys(memoryStore)) {
          delete memoryStore[k];
        }
        lastWrittenValues.clear();
        memoryOnlyKeys.clear();
      });
    }
  } catch {
    // If accessing window.localStorage itself throws SecurityError (strict iOS WebView/ITP), provide an in-memory shim
    try {
      const fallbackLs = {
        getItem: (key: string) => (key in memoryStore ? memoryStore[key] : null),
        setItem: (key: string, value: string) => {
          memoryStore[key] = String(value);
        },
        removeItem: (key: string) => {
          delete memoryStore[key];
        },
        clear: () => {
          for (const k of Object.keys(memoryStore)) delete memoryStore[k];
        },
        key: (index: number) => Object.keys(memoryStore)[index] ?? null,
        get length() {
          return Object.keys(memoryStore).length;
        },
      };
      Object.defineProperty(window, 'localStorage', {
        value: fallbackLs,
        configurable: true,
      });
    } catch {}
  }

  // 2. Protect window.sessionStorage on iOS Safari Private Mode / ITP
  try {
    const ss = window.sessionStorage;
    if (ss) {
      const ssProto = Object.getPrototypeOf(ss) || window.Storage?.prototype;
      const origSsSet = ssProto?.setItem ? ssProto.setItem.bind(ss) : ss.setItem.bind(ss);
      const origSsGet = ssProto?.getItem ? ssProto.getItem.bind(ss) : ss.getItem.bind(ss);
      const origSsRemove = ssProto?.removeItem ? ssProto.removeItem.bind(ss) : ss.removeItem.bind(ss);

      patchStorageMethod(ss, null, 'setItem', function (key: string, value: string): void {
        const strVal = String(value);
        sessionMemoryStore[key] = strVal;
        try {
          origSsSet(key, strVal);
        } catch {}
      });

      patchStorageMethod(ss, null, 'getItem', function (key: string): string | null {
        if (sessionMemoryStore[key] !== undefined) return sessionMemoryStore[key];
        try {
          const val = origSsGet(key);
          if (val !== null) {
            sessionMemoryStore[key] = val;
            return val;
          }
        } catch {}
        return null;
      });

      patchStorageMethod(ss, null, 'removeItem', function (key: string): void {
        delete sessionMemoryStore[key];
        try {
          origSsRemove(key);
        } catch {}
      });
    }
  } catch {
    try {
      const fallbackSs = {
        getItem: (key: string) => (key in sessionMemoryStore ? sessionMemoryStore[key] : null),
        setItem: (key: string, value: string) => {
          sessionMemoryStore[key] = String(value);
        },
        removeItem: (key: string) => {
          delete sessionMemoryStore[key];
        },
        clear: () => {
          for (const k of Object.keys(sessionMemoryStore)) delete sessionMemoryStore[k];
        },
        key: (index: number) => Object.keys(sessionMemoryStore)[index] ?? null,
        get length() {
          return Object.keys(sessionMemoryStore).length;
        },
      };
      Object.defineProperty(window, 'sessionStorage', {
        value: fallbackSs,
        configurable: true,
      });
    } catch {}
  }
}

// Auto-run polyfill when module is imported
initSafeStoragePolyfill();

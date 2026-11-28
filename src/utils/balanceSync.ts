/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const BALANCE_SYNC_EVENT = 'ff_balance_synced';
export const BALANCE_SYNC_STORAGE_KEY = 'ff_last_balance_sync';

export interface BalanceSyncBroadcastPayload {
  userId?: string;
  username?: string;
  email?: string;
  name?: string;
  newBalance: number;
  delta?: number;
  reason?: string;
  source: 'admin' | 'backoffice';
  timestamp: number;
}

export interface ServerBalanceAdjustmentSummary {
  id: string;
  operation: 'add' | 'subtract' | 'set';
  amount: number;
  delta: number;
  previousBalance: number;
  newBalance: number;
  reason: string;
  reference?: string;
  timestamp: string;
}

export interface AuthoritativeBalanceResponse {
  found: boolean;
  user?: {
    id: string;
    name: string;
    username: string;
    balance: number;
    role: string;
    avatar?: string;
  };
  recentAdjustments?: ServerBalanceAdjustmentSummary[];
}

export function normalizeBalanceHandle(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .trim();
}

const CANONICAL_ALIAS_GROUPS: string[][] = [
  ['marcos', 'marcos_inv', 'usr-investor-002'],
  ['ernesto', 'ernestovs', 'user-investor', 'usr-investor-001']
];

function getAliasGroupIndex(idOrHandle: string): number {
  const clean = idOrHandle.trim().toLowerCase();
  if (!clean) return -1;
  const handle = normalizeBalanceHandle(clean);
  for (let i = 0; i < CANONICAL_ALIAS_GROUPS.length; i++) {
    const group = CANONICAL_ALIAS_GROUPS[i];
    if (group.includes(clean) || (handle && group.includes(handle))) {
      return i;
    }
  }
  return -1;
}

export function isSameUserAccount(
  a?: { id?: string; username?: string; email?: string } | null,
  b?: { id?: string; username?: string; email?: string } | null
): boolean {
  if (!a || !b) return false;

  const idA = String(a.id || '').trim().toLowerCase();
  const idB = String(b.id || '').trim().toLowerCase();
  if (idA && idB && idA === idB) return true;

  const userA = normalizeBalanceHandle(a.username);
  const userB = normalizeBalanceHandle(b.username);
  if (userA && userB && userA === userB) return true;

  const emailA = String(a.email || '').trim().toLowerCase();
  const emailB = String(b.email || '').trim().toLowerCase();
  if (emailA && emailB && emailA.includes('@') && emailA === emailB) return true;

  // Canonical investor aliases (e.g. @marcos <-> @marcos_inv, @ernesto <-> @ernestovs)
  const groupA = getAliasGroupIndex(userA || idA);
  const groupB = getAliasGroupIndex(userB || idB);
  if (groupA !== -1 && groupA === groupB) return true;

  // Base handle match for models (e.g. adrianalima <-> adrianalima_w1)
  if (userA && userB) {
    const baseA = userA.replace(/_[wm]\d+$/i, '');
    const baseB = userB.replace(/_[wm]\d+$/i, '');
    if (baseA.length >= 5 && baseA === baseB) return true;
  }

  return false;
}

/**
 * Fetches the authoritative balance for a user from the backend database.
 */
export async function fetchAuthoritativeUserBalance(query: {
  id?: string;
  username?: string;
  email?: string;
}): Promise<AuthoritativeBalanceResponse | null> {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams();
  if (query.id) params.set('id', String(query.id).trim());
  if (query.username) params.set('username', String(query.username).trim());
  if (query.email) params.set('email', String(query.email).trim());
  if (!params.toString()) return null;

  try {
    const res = await fetch(`/api/admin/users/balance?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data === 'object') {
      return data as AuthoritativeBalanceResponse;
    }
  } catch {
    // Non-blocking sync failure
  }
  return null;
}

/**
 * Synchronizes a Backoffice balance update to the backend database so
 * Admin Portal ("Añadir Saldo Manual" & "Gestión de Usuarios") always matches.
 */
export async function pushWalletBalanceToServer(payload: {
  id?: string;
  username?: string;
  email?: string;
  name?: string;
  balance: number;
  delta?: number;
  reason?: string;
}): Promise<number | null> {
  if (typeof window === 'undefined') return null;
  const safeBalance = Number(Math.max(0, Number(payload.balance) || 0).toFixed(2));
  if (!Number.isFinite(safeBalance)) return null;

  // Update matching entries in localStorage coll_registered_users immediately
  updateLocalRegisteredUsersBalance(
    { id: payload.id, username: payload.username, email: payload.email },
    safeBalance
  );

  // Broadcast to same-tab & other-tab listeners
  emitBalanceSyncBroadcast({
    userId: payload.id,
    username: payload.username,
    email: payload.email,
    name: payload.name,
    newBalance: safeBalance,
    delta: payload.delta,
    reason: payload.reason,
    source: 'backoffice',
    timestamp: Date.now()
  });

  try {
    const res = await fetch('/api/admin/users/balance-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: payload.id,
        username: payload.username,
        email: payload.email,
        balance: safeBalance,
        delta: payload.delta,
        reason: payload.reason
      })
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data && typeof data.balance === 'number' && Number.isFinite(data.balance)) {
        return data.balance;
      }
    }
  } catch {
    // Non-blocking sync error
  }
  return safeBalance;
}

/**
 * Updates cached localStorage records (coll_registered_users, coll_userProfile, coll_current_user)
 * when an admin or Backoffice updates a user's balance.
 */
export function updateLocalRegisteredUsersBalance(
  target: { id?: string; username?: string; email?: string },
  newBalance: number
): void {
  if (typeof window === 'undefined') return;
  const safeBalance = Number(Math.max(0, Number(newBalance) || 0).toFixed(2));

  try {
    const rawReg = localStorage.getItem('coll_registered_users');
    if (rawReg) {
      const parsed = JSON.parse(rawReg);
      if (Array.isArray(parsed)) {
        let changed = false;
        const next = parsed.map((u: any) => {
          if (u && isSameUserAccount(u, target)) {
            changed = true;
            return { ...u, balance: safeBalance };
          }
          return u;
        });
        if (changed) {
          localStorage.setItem('coll_registered_users', JSON.stringify(next));
        }
      }
    }
  } catch {}

  for (const key of ['coll_userProfile', 'coll_current_user']) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && isSameUserAccount(parsed, target)) {
        localStorage.setItem(key, JSON.stringify({ ...parsed, balance: safeBalance }));
      }
    } catch {}
  }
}

export function emitBalanceSyncBroadcast(payload: BalanceSyncBroadcastPayload): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BALANCE_SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(BALANCE_SYNC_EVENT, { detail: payload }));
  } catch {}
}

/**
 * Called by AdminPortal after applying a manual balance adjustment to immediately
 * sync localStorage, same-tab listeners, and any other open tabs.
 */
export function broadcastAdminBalanceUpdate(payload: {
  userId: string;
  username: string;
  email?: string;
  name: string;
  newBalance: number;
  delta: number;
  reason: string;
}): void {
  const safeBalance = Number(Math.max(0, Number(payload.newBalance) || 0).toFixed(2));
  updateLocalRegisteredUsersBalance(
    { id: payload.userId, username: payload.username, email: payload.email },
    safeBalance
  );
  emitBalanceSyncBroadcast({
    userId: payload.userId,
    username: payload.username,
    email: payload.email,
    name: payload.name,
    newBalance: safeBalance,
    delta: payload.delta,
    reason: payload.reason,
    source: 'admin',
    timestamp: Date.now()
  });
}

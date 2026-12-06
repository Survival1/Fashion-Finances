/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import type { FinancialMovement } from '../types';

export const USER_GIFTS_BASE_EUR = 180.0;
export const USER_GIFTS_VAULT_SYNC_KEY = 'ff_synced_user_gifts_value_v1';
export const USER_GIFTS_VAULT_UPDATED_EVENT = 'ff-user-gifts-vault-updated';

const GIFT_MOVEMENT_KEYWORDS = [
  'regalo',
  'rosa',
  'perfume',
  'helado',
  'gift',
  'donación recibida',
  'donacion recibida',
  'donación directa',
  'donacion directa',
  'reloj de oro',
  'collar diamantes',
  'certificado prof',
  'bóveda',
  'boveda',
  'monedas canjeadas',
];

export function isUserGiftMovement(m: FinancialMovement | null | undefined): boolean {
  if (!m || typeof m !== 'object') return false;
  const desc = String(m.description || '').toLowerCase();
  if (!desc) return false;
  return GIFT_MOVEMENT_KEYWORDS.some((kw) => desc.includes(kw));
}

function readStoredMovements(): FinancialMovement[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('coll_movements');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function detectVisitorFromStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem('coll_userProfile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return String(parsed.role || '').toLowerCase() === 'visitor';
      }
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

function mergeMovementsDeduplicated(
  propMovements?: FinancialMovement[],
  storedMovements?: FinancialMovement[]
): FinancialMovement[] {
  const byId = new Map<string, FinancialMovement>();
  const addList = (list?: FinancialMovement[]) => {
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const key =
        item.id ||
        `${item.date || ''}|${item.type || ''}|${item.amount || 0}|${item.description || ''}|${i}`;
      if (!byId.has(key)) {
        byId.set(key, item);
      }
    }
  };
  // Prefer localStorage freshest writes first, then merge React state movements
  addList(storedMovements);
  addList(propMovements);
  return Array.from(byId.values());
}

/**
 * Single source of truth for both:
 * - "VALOR EN BÓVEDA" (VictoriaSecretRanking -> Bóveda de Regalos Custodiados)
 * - "REGALOS DE USUARIOS" (DashboardStats -> Mis Finanzas / LIVE GIFTS)
 */
export function computeSyncedUserGiftsValue(
  movements?: FinancialMovement[],
  isVisitor?: boolean
): number {
  const visitorMode = typeof isVisitor === 'boolean' ? isVisitor : detectVisitorFromStorage();
  if (visitorMode) {
    return 0;
  }

  const mergedMovements = mergeMovementsDeduplicated(movements, readStoredMovements());
  const userGiftsFromMovements = mergedMovements
    .filter(isUserGiftMovement)
    .reduce((sum, m) => sum + Math.abs(Number(m.amount) || 0), 0);

  const total = Number((USER_GIFTS_BASE_EUR + userGiftsFromMovements).toFixed(2));
  return Number.isFinite(total) && total > 0 ? total : USER_GIFTS_BASE_EUR;
}

export function notifyUserGiftsVaultUpdated(nextValue?: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof nextValue === 'number' && Number.isFinite(nextValue)) {
      window.localStorage.setItem(USER_GIFTS_VAULT_SYNC_KEY, nextValue.toFixed(2));
    }
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent(USER_GIFTS_VAULT_UPDATED_EVENT, {
      detail: typeof nextValue === 'number' ? { value: nextValue } : undefined,
    })
  );
}

/**
 * Reactive hook keeping "Valor en Bóveda" and "REGALOS DE USUARIOS" strictly
 * synchronized across all gift transactions, live gifts, and cross-component events.
 */
export function useSyncedUserGiftsValue(
  movements?: FinancialMovement[],
  isVisitor?: boolean
): number {
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const triggerRefresh = () => setSyncTick((t) => t + 1);

    window.addEventListener('movements-updated', triggerRefresh);
    window.addEventListener('ff-received-gifts-updated', triggerRefresh);
    window.addEventListener('luxury-watch-opened', triggerRefresh);
    window.addEventListener('user-profile-updated', triggerRefresh);
    window.addEventListener('wallet-updated', triggerRefresh);
    window.addEventListener(USER_GIFTS_VAULT_UPDATED_EVENT, triggerRefresh);
    window.addEventListener('storage', triggerRefresh);

    return () => {
      window.removeEventListener('movements-updated', triggerRefresh);
      window.removeEventListener('ff-received-gifts-updated', triggerRefresh);
      window.removeEventListener('luxury-watch-opened', triggerRefresh);
      window.removeEventListener('user-profile-updated', triggerRefresh);
      window.removeEventListener('wallet-updated', triggerRefresh);
      window.removeEventListener(USER_GIFTS_VAULT_UPDATED_EVENT, triggerRefresh);
      window.removeEventListener('storage', triggerRefresh);
    };
  }, []);

  const syncedValue = useMemo(
    () => computeSyncedUserGiftsValue(movements, isVisitor),
    [movements, isVisitor, syncTick]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(USER_GIFTS_VAULT_SYNC_KEY, syncedValue.toFixed(2));
    } catch {
      // ignore storage errors
    }
  }, [syncedValue]);

  return syncedValue;
}

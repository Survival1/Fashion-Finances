/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import type { FinancialMovement } from '../types';

export const USER_GIFTS_BASE_EUR = 180.0;
export const USER_GIFTS_VAULT_SYNC_KEY = 'ff_synced_user_gifts_value_v1';
export const USER_GIFTS_VAULT_UPDATED_EVENT = 'ff-user-gifts-vault-updated';
export const VAULT_RECEIVED_GIFTS_KEY = 'ff_received_gifts_v3';
export const VAULT_SENT_GIFTS_KEY = 'ff_sent_gifts_v3';
export const VAULT_NEEDS_SEED_MERGE_KEY = 'ff_received_gifts_needs_seed_v3';
export const VAULT_SENT_GIFTS_NEEDS_SEED_KEY = 'ff_sent_gifts_needs_seed_v3';

export interface VaultGiftDepositInput {
  id?: string;
  senderName?: string;
  senderUsername?: string;
  senderAvatar?: string;
  receiverName?: string;
  receiverUsername?: string;
  receiverAvatar?: string;
  giftName: string;
  giftIcon?: string;
  price: number;
  euroCost?: number;
  message?: string;
  status?: 'delivered' | 'confirmed' | 'pending' | 'replied';
  alsoRecordSent?: boolean;
}

export interface VaultGiftRecord {
  id: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  receiverName: string;
  receiverUsername: string;
  receiverAvatar: string;
  giftName: string;
  giftIcon: string;
  price: number;
  euroCost: number;
  message: string;
  dateFormatted: string;
  timestamp: number;
  status: 'delivered' | 'confirmed' | 'pending' | 'replied';
  isExclusive: boolean;
  category: 'basico' | 'intermedio' | 'lujo';
}

function readActiveProfileFallback(): {
  name: string;
  username: string;
  avatar: string;
} {
  const fallback = {
    name: 'Ernesto VS',
    username: 'ernestovs',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem('coll_userProfile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const cleanName = String(parsed.name || '').trim();
        const cleanUsername = String(parsed.username || '')
          .trim()
          .replace(/^@+/, '');
        const cleanAvatar = String(parsed.avatar || '').trim();
        return {
          name: cleanName || fallback.name,
          username: cleanUsername || fallback.username,
          avatar: cleanAvatar || fallback.avatar,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

/**
 * Persists ANY sent/received gift immediately into the official
 * "BÓVEDA DE REGALOS CUSTODIADOS" (ff_received_gifts_v3) and broadcasts
 * real-time update events so VictoriaSecretRanking & Mis Finanzas update live.
 */
export function depositGiftIntoVault(input: VaultGiftDepositInput): VaultGiftRecord | null {
  if (typeof window === 'undefined') return null;

  const now = Date.now();
  const activeProfile = readActiveProfileFallback();
  const numericPrice = Math.max(0, Number(input.price) || 0);
  const numericEuroCost = Math.max(0, Number(input.euroCost ?? numericPrice) || 0);

  const senderName = (input.senderName || '').trim() || activeProfile.name;
  const senderUsername =
    (input.senderUsername || '').trim().replace(/^@+/, '') ||
    senderName.toLowerCase().replace(/[^a-z0-9_]/g, '') ||
    activeProfile.username;
  const senderAvatar = (input.senderAvatar || '').trim() || activeProfile.avatar;

  const receiverName = (input.receiverName || '').trim() || 'Adriana Lima';
  const receiverUsername =
    (input.receiverUsername || '').trim().replace(/^@+/, '') ||
    receiverName.toLowerCase().replace(/[^a-z0-9_]/g, '') ||
    'adrianalima_w1';
  const receiverAvatar =
    (input.receiverAvatar || '').trim() ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650';

  const giftRecord: VaultGiftRecord = {
    id: input.id || `rec-gift-${now}-${Math.random().toString(36).slice(2, 7)}`,
    senderName,
    senderUsername,
    senderAvatar,
    receiverName,
    receiverUsername,
    receiverAvatar,
    giftName: input.giftName || 'Regalo Especial',
    giftIcon: input.giftIcon || '🎁',
    price: numericPrice,
    euroCost: numericEuroCost,
    message: input.message || `¡Regalo especial "${input.giftName}" recibido! 🎉💖`,
    dateFormatted: 'Ahora mismo',
    timestamp: now,
    status: input.status || 'delivered',
    isExclusive: numericPrice >= 1000,
    category: numericPrice >= 1000 ? 'lujo' : numericPrice >= 100 ? 'intermedio' : 'basico',
  };

  try {
    let existingReceived: VaultGiftRecord[] = [];
    const rawReceived = window.localStorage.getItem(VAULT_RECEIVED_GIFTS_KEY);
    if (rawReceived) {
      try {
        const parsed = JSON.parse(rawReceived);
        if (Array.isArray(parsed) && parsed.length > 0) {
          existingReceived = parsed;
        }
      } catch {
        // ignore parse errors
      }
    }
    if (existingReceived.length === 0) {
      window.localStorage.setItem(VAULT_NEEDS_SEED_MERGE_KEY, '1');
    }

    const updatedReceived = [
      giftRecord,
      ...existingReceived.filter((g) => g && g.id !== giftRecord.id),
    ];
    window.localStorage.setItem(VAULT_RECEIVED_GIFTS_KEY, JSON.stringify(updatedReceived));

    if (input.alsoRecordSent !== false) {
      let existingSent: VaultGiftRecord[] = [];
      const rawSent = window.localStorage.getItem(VAULT_SENT_GIFTS_KEY);
      if (rawSent) {
        try {
          const parsedSent = JSON.parse(rawSent);
          if (Array.isArray(parsedSent) && parsedSent.length > 0) {
            existingSent = parsedSent;
          }
        } catch {
          // ignore parse errors
        }
      }
      if (existingSent.length === 0) {
        window.localStorage.setItem(VAULT_SENT_GIFTS_NEEDS_SEED_KEY, '1');
      }
      const sentRecord: VaultGiftRecord = {
        ...giftRecord,
        id: `sent-${giftRecord.id}`,
      };
      const updatedSent = [
        sentRecord,
        ...existingSent.filter((g) => g && g.id !== sentRecord.id),
      ];
      window.localStorage.setItem(VAULT_SENT_GIFTS_KEY, JSON.stringify(updatedSent));
      window.dispatchEvent(new CustomEvent('ff-sent-gifts-updated', { detail: updatedSent }));
    }

    window.dispatchEvent(new CustomEvent('ff-received-gifts-updated', { detail: updatedReceived }));
    notifyUserGiftsVaultUpdated();
    window.dispatchEvent(new Event('storage'));
  } catch (err) {
    console.error('Error depositing gift into vault:', err);
  }

  return giftRecord;
}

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

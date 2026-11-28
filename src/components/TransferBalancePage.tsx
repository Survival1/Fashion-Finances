import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Search,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  UserX,
  Send,
  Wallet,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Users,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { ModelProfile, UserSessionProfile } from '../types';
import {
  FriendUser,
  getFriendsFromStorage,
  isMutualFriend,
  isSameSocialIdentity,
  isUserInFriendsList
} from '../utils/friendsService';
import {
  fetchAuthoritativeUserBalance,
  isSameUserAccount,
  pushWalletBalanceToServer,
  updateLocalRegisteredUsersBalance
} from '../utils/balanceSync';
import { sanitizeUserText } from '../utils/securityProtection';
import { pushAppNotification } from './NotificationCenterModal';

export const BALANCE_TRANSFERS_STORAGE_KEY = 'ff_balance_transfers_history_v1';
export const BALANCE_TRANSFERS_SYNC_EVENT = 'ff_balance_transfers_synced';

export interface BalanceTransferRecord {
  id: string;
  referenceCode: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar?: string;
  recipientId: string;
  recipientName: string;
  recipientUsername: string;
  recipientAvatar?: string;
  amount: number;
  concept: string;
  createdAt: string;
  status: 'completed';
}

interface TransferBalancePageProps {
  userProfile: UserSessionProfile;
  models: ModelProfile[];
  friendsList: FriendUser[];
  onExecuteTransfer: (payload: {
    recipient: FriendUser;
    amount: number;
    concept: string;
    referenceCode: string;
  }) => Promise<void>;
  onOpenFriendsModal: () => void;
  onOpenAddFunds: () => void;
  canRecharge?: boolean;
}

function readTransferHistory(): BalanceTransferRecord[] {
  try {
    const raw = localStorage.getItem(BALANCE_TRANSFERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTransferHistory(records: BalanceTransferRecord[]): void {
  try {
    localStorage.setItem(BALANCE_TRANSFERS_STORAGE_KEY, JSON.stringify(records.slice(0, 200)));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(BALANCE_TRANSFERS_SYNC_EVENT, { detail: records }));
  } catch {}
}

function formatEur(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

function formatTransferDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

type HistoryPeriod = 'week' | 'month' | 'year' | 'all';

function normalizeSearchText(value?: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getPeriodWindow(period: HistoryPeriod, offset: number): {
  start: Date | null;
  end: Date | null;
  label: string;
  sublabel: string;
} {
  if (period === 'all') {
    return {
      start: null,
      end: null,
      label: 'Todo el historial',
      sublabel: 'Todas las fechas'
    };
  }

  const now = new Date();

  if (period === 'week') {
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + offset * 7, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
    const startStr = start.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    const endStr = end.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
    return {
      start,
      end,
      label: `${startStr} – ${endStr}`,
      sublabel: offset === 0 ? 'Semana actual' : offset === -1 ? 'Semana pasada' : 'Vista semanal'
    };
  }

  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
    const rawMonth = start.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    const label = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
    return {
      start,
      end,
      label,
      sublabel: offset === 0 ? 'Mes actual' : offset === -1 ? 'Mes pasado' : 'Vista mensual'
    };
  }

  const targetYear = now.getFullYear() + offset;
  const start = new Date(targetYear, 0, 1, 0, 0, 0, 0);
  const end = new Date(targetYear, 11, 31, 23, 59, 59, 999);
  return {
    start,
    end,
    label: `Año ${targetYear}`,
    sublabel: offset === 0 ? 'Año actual' : offset === -1 ? 'Año pasado' : 'Vista anual'
  };
}

function getInitials(name: string): string {
  const parts = (name || 'U').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'U';
}

function AvatarThumb({
  src,
  name,
  sizeClass = 'w-10 h-10'
}: {
  src?: string;
  name: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-pink-50 border border-pink-200 text-[#c2185b] font-semibold text-xs flex items-center justify-center shrink-0 select-none`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100`}
    />
  );
}

export default function TransferBalancePage({
  userProfile,
  models,
  friendsList,
  onExecuteTransfer,
  onOpenFriendsModal,
  onOpenAddFunds,
  canRecharge = false
}: TransferBalancePageProps) {
  const [syncedFriends, setSyncedFriends] = useState<FriendUser[]>(() => {
    const stored = getFriendsFromStorage(userProfile);
    return stored.length > 0 ? stored : friendsList.filter(f => !isSameSocialIdentity(f, userProfile));
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [friendFilterTab, setFriendFilterTab] = useState<'mutual' | 'ineligible'>('mutual');
  const [selectedFriend, setSelectedFriend] = useState<FriendUser | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [conceptInput, setConceptInput] = useState('');
  const [step, setStep] = useState<'form' | 'confirm' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<BalanceTransferRecord | null>(null);
  const [activePageView, setActivePageView] = useState<'transfer' | 'history'>('transfer');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod>('month');
  const [periodOffset, setPeriodOffset] = useState<number>(0);
  const [historySearch, setHistorySearch] = useState('');
  const [selectedHistoryUser, setSelectedHistoryUser] = useState<{
    id: string;
    name: string;
    username: string;
    avatar?: string;
  } | null>(null);
  const [isHistorySearchFocused, setIsHistorySearchFocused] = useState(false);
  const [transferHistory, setTransferHistory] = useState<BalanceTransferRecord[]>(() => readTransferHistory());

  useEffect(() => {
    const refreshFriends = () => {
      const fromStorage = getFriendsFromStorage(userProfile);
      setSyncedFriends(fromStorage);
    };
    refreshFriends();
    const handleHistorySync = () => setTransferHistory(readTransferHistory());

    // Fetch server-persisted sent & received transfers for this user and merge with localStorage
    let isMounted = true;
    const syncUserTransfersFromServer = async () => {
      try {
        const qs = new URLSearchParams();
        if (userProfile.id) qs.set('id', userProfile.id);
        if (userProfile.username) qs.set('username', userProfile.username);
        const res = await fetch(`/api/admin/transfers/user?${qs.toString()}`);
        if (!res.ok) return;
        const json = await res.json();
        const serverList: BalanceTransferRecord[] = Array.isArray(json?.transfers) ? json.transfers : [];
        if (serverList.length === 0) return;

        const localList = readTransferHistory();
        const mergedMap = new Map<string, BalanceTransferRecord>();
        for (const rec of [...localList, ...serverList]) {
          const key = String(rec.id || rec.referenceCode || '').trim();
          if (key && !mergedMap.has(key)) mergedMap.set(key, rec);
        }
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        if (isMounted) {
          setTransferHistory(merged);
          try {
            localStorage.setItem(BALANCE_TRANSFERS_STORAGE_KEY, JSON.stringify(merged.slice(0, 200)));
          } catch {}
        }
      } catch {}
    };
    void syncUserTransfersFromServer();

    window.addEventListener('sync-friends-list', refreshFriends);
    window.addEventListener('sync-friend-requests', refreshFriends);
    window.addEventListener(BALANCE_TRANSFERS_SYNC_EVENT, handleHistorySync);
    window.addEventListener('storage', refreshFriends);
    window.addEventListener('storage', handleHistorySync);
    return () => {
      isMounted = false;
      window.removeEventListener('sync-friends-list', refreshFriends);
      window.removeEventListener('sync-friend-requests', refreshFriends);
      window.removeEventListener(BALANCE_TRANSFERS_SYNC_EVENT, handleHistorySync);
      window.removeEventListener('storage', refreshFriends);
      window.removeEventListener('storage', handleHistorySync);
    };
  }, [userProfile, friendsList]);

  // Split friends into strictly mutual friends vs non-mutual/pending accounts
  const { mutualFriends, ineligibleContacts } = useMemo(() => {
    const mutual: FriendUser[] = [];
    const ineligible: Array<FriendUser & { reason: string }> = [];
    const seenKeys = new Set<string>();

    const keyOf = (u: { id?: string; username?: string; name?: string }) =>
      `${(u.username || '').toLowerCase().replace(/^@/, '').trim() || (u.id || '').toLowerCase().trim()}`;

    for (const f of syncedFriends) {
      if (!f || isSameSocialIdentity(f, userProfile)) continue;
      const k = keyOf(f);
      if (k && seenKeys.has(k)) continue;
      if (k) seenKeys.add(k);

      if (isMutualFriend(f)) {
        mutual.push(f);
      } else {
        ineligible.push({
          ...f,
          reason: 'Aún no te ha agregado como amigo mutuo'
        });
      }
    }

    // Also include pending sent requests (not yet mutually accepted) so user understands why they cannot transfer yet
    try {
      const rawSent = localStorage.getItem('ff_sent_friend_requests');
      if (rawSent) {
        const parsedSent = JSON.parse(rawSent);
        if (Array.isArray(parsedSent)) {
          for (const req of parsedSent) {
            if (!req || isSameSocialIdentity(req, userProfile)) continue;
            const k = keyOf(req);
            if (k && seenKeys.has(k)) continue;
            if (k) seenKeys.add(k);
            ineligible.push({
              id: req.id || `sent-${k}`,
              name: req.name || req.recipientName || 'Usuario',
              username: (req.username || req.recipientUsername || 'usuario').replace(/^@/, ''),
              avatar: req.avatar || '',
              role: req.role || 'model',
              addedMe: false,
              reason: 'Solicitud enviada pendiente de aceptación'
            });
          }
        }
      }
    } catch {}

    // Include other platform models not in friends list when searching
    for (const m of models) {
      if (!m || isSameSocialIdentity(m, userProfile)) continue;
      if (isUserInFriendsList(m, syncedFriends)) continue;
      const k = keyOf(m);
      if (k && seenKeys.has(k)) continue;
      if (k) seenKeys.add(k);
      ineligible.push({
        id: m.id,
        name: m.name,
        username: (m.username || '').replace(/^@/, ''),
        avatar: m.avatar || '',
        role: m.role || 'model',
        addedMe: false,
        reason: 'No figura en tu lista de amigos mutuos'
      });
    }

    return { mutualFriends: mutual, ineligibleContacts: ineligible };
  }, [syncedFriends, models, userProfile]);

  // Keep selected friend strictly synced with mutual friends list (if friendship was removed, clear selection)
  useEffect(() => {
    if (!selectedFriend) return;
    const stillMutual = mutualFriends.some(f => isSameSocialIdentity(f, selectedFriend));
    if (!stillMutual) {
      setSelectedFriend(null);
      setStep('form');
    }
  }, [mutualFriends, selectedFriend]);

  const normalizedQuery = normalizeSearchText(searchQuery);

  const filteredMutualFriends = useMemo(() => {
    if (!normalizedQuery) return mutualFriends;
    return mutualFriends.filter(
      f =>
        normalizeSearchText(f.name).includes(normalizedQuery) ||
        normalizeSearchText(f.username).includes(normalizedQuery)
    );
  }, [mutualFriends, normalizedQuery]);

  const filteredIneligible = useMemo(() => {
    if (!normalizedQuery) return ineligibleContacts.slice(0, 12);
    return ineligibleContacts.filter(
      f =>
        normalizeSearchText(f.name).includes(normalizedQuery) ||
        normalizeSearchText(f.username).includes(normalizedQuery)
    );
  }, [ineligibleContacts, normalizedQuery]);

  const availableBalance = Number(Math.max(0, Number(userProfile.balance) || 0).toFixed(2));
  const parsedAmount = Number(amountInput.replace(',', '.'));
  const validAmount = Number.isFinite(parsedAmount) ? Math.round(parsedAmount * 100) / 100 : NaN;
  const remainingBalance =
    Number.isFinite(validAmount) && validAmount > 0
      ? Math.round((availableBalance - validAmount) * 100) / 100
      : availableBalance;

  const allUserTransfers = useMemo(() => {
    return transferHistory
      .filter(
        rec =>
          isSameUserAccount(
            { id: rec.senderId, username: rec.senderUsername },
            userProfile
          ) ||
          isSameUserAccount(
            { id: rec.recipientId, username: rec.recipientUsername },
            userProfile
          )
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transferHistory, userProfile]);

  const allTimeSummary = useMemo(() => {
    let sentTotal = 0;
    let receivedTotal = 0;
    for (const rec of allUserTransfers) {
      const amt = Number(rec.amount || 0);
      const isSent = isSameUserAccount(
        { id: rec.senderId, username: rec.senderUsername },
        userProfile
      );
      if (isSent) sentTotal += amt;
      else receivedTotal += amt;
    }
    return {
      totalCount: allUserTransfers.length,
      sentTotal: Math.round(sentTotal * 100) / 100,
      receivedTotal: Math.round(receivedTotal * 100) / 100
    };
  }, [allUserTransfers, userProfile]);

  const periodWindow = useMemo(
    () => getPeriodWindow(historyPeriod, periodOffset),
    [historyPeriod, periodOffset]
  );

  const periodTransfers = useMemo(() => {
    if (!periodWindow.start || !periodWindow.end) return allUserTransfers;
    const startMs = periodWindow.start.getTime();
    const endMs = periodWindow.end.getTime();
    return allUserTransfers.filter((rec) => {
      const ts = new Date(rec.createdAt).getTime();
      if (Number.isNaN(ts)) return false;
      return ts >= startMs && ts <= endMs;
    });
  }, [allUserTransfers, periodWindow]);

  // Searchable users directory for the history user search dropdown (counterparties + mutual friends)
  const historySearchableUsers = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; username: string; avatar?: string; transferCount: number }
    >();

    const keyOf = (u: { id?: string; username?: string; name?: string }) =>
      normalizeSearchText(u.username) || normalizeSearchText(u.id) || normalizeSearchText(u.name);

    for (const rec of allUserTransfers) {
      const isSent = isSameUserAccount(
        { id: rec.senderId, username: rec.senderUsername },
        userProfile
      );
      const cp = isSent
        ? { id: rec.recipientId, name: rec.recipientName, username: rec.recipientUsername, avatar: rec.recipientAvatar }
        : { id: rec.senderId, name: rec.senderName, username: rec.senderUsername, avatar: rec.senderAvatar };
      const k = keyOf(cp);
      if (!k) continue;
      const existing = map.get(k);
      if (existing) {
        existing.transferCount += 1;
        if (!existing.avatar && cp.avatar) existing.avatar = cp.avatar;
      } else {
        map.set(k, {
          id: cp.id,
          name: cp.name,
          username: (cp.username || '').replace(/^@/, ''),
          avatar: cp.avatar,
          transferCount: 1
        });
      }
    }

    for (const f of mutualFriends) {
      const k = keyOf(f);
      if (!k || map.has(k)) continue;
      map.set(k, {
        id: f.id,
        name: f.name,
        username: (f.username || '').replace(/^@/, ''),
        avatar: f.avatar,
        transferCount: 0
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.transferCount !== a.transferCount) return b.transferCount - a.transferCount;
      return a.name.localeCompare(b.name, 'es');
    });
  }, [allUserTransfers, mutualFriends, userProfile]);

  const matchingHistoryUsers = useMemo(() => {
    const q = normalizeSearchText(historySearch);
    if (!q) return historySearchableUsers.slice(0, 6);
    return historySearchableUsers
      .filter(
        (u) =>
          normalizeSearchText(u.name).includes(q) ||
          normalizeSearchText(u.username).includes(q)
      )
      .slice(0, 6);
  }, [historySearchableUsers, historySearch]);

  const matchesHistoryQuery = (rec: BalanceTransferRecord): boolean => {
    if (selectedHistoryUser) {
      const matchesSender = isSameSocialIdentity(
        { id: rec.senderId, username: rec.senderUsername, name: rec.senderName },
        selectedHistoryUser
      );
      const matchesRecipient = isSameSocialIdentity(
        { id: rec.recipientId, username: rec.recipientUsername, name: rec.recipientName },
        selectedHistoryUser
      );
      return matchesSender || matchesRecipient;
    }

    const q = normalizeSearchText(historySearch);
    if (!q) return true;

    const amountFormatted = formatEur(rec.amount);
    const searchableFields = [
      rec.senderName,
      rec.senderUsername,
      rec.recipientName,
      rec.recipientUsername,
      rec.concept,
      rec.referenceCode,
      amountFormatted,
      String(rec.amount)
    ];

    return searchableFields.some((field) => normalizeSearchText(field).includes(q));
  };

  const periodAndSearchTransfers = useMemo(() => {
    return periodTransfers.filter(matchesHistoryQuery);
  }, [periodTransfers, historySearch, selectedHistoryUser]);

  const historySummary = useMemo(() => {
    let sentCount = 0;
    let sentTotal = 0;
    let receivedCount = 0;
    let receivedTotal = 0;

    for (const rec of periodAndSearchTransfers) {
      const amt = Number(rec.amount || 0);
      const isSent = isSameUserAccount(
        { id: rec.senderId, username: rec.senderUsername },
        userProfile
      );
      if (isSent) {
        sentCount += 1;
        sentTotal += amt;
      } else {
        receivedCount += 1;
        receivedTotal += amt;
      }
    }

    return {
      totalCount: periodAndSearchTransfers.length,
      sentCount,
      sentTotal: Math.round(sentTotal * 100) / 100,
      receivedCount,
      receivedTotal: Math.round(receivedTotal * 100) / 100
    };
  }, [periodAndSearchTransfers, userProfile]);

  const userHistory = useMemo(() => {
    return periodAndSearchTransfers.filter((rec) => {
      const isSent = isSameUserAccount(
        { id: rec.senderId, username: rec.senderUsername },
        userProfile
      );
      if (historyFilter === 'sent' && !isSent) return false;
      if (historyFilter === 'received' && isSent) return false;
      return true;
    });
  }, [periodAndSearchTransfers, userProfile, historyFilter]);

  const allTimeMatchesForSearchCount = useMemo(() => {
    if (!historySearch.trim() && !selectedHistoryUser) return allUserTransfers.length;
    return allUserTransfers.filter(matchesHistoryQuery).length;
  }, [allUserTransfers, historySearch, selectedHistoryUser]);

  const validateBeforeConfirm = (): string | null => {
    if (!selectedFriend) {
      return 'Selecciona un amigo mutuo destinatario antes de continuar.';
    }
    const freshFriends = getFriendsFromStorage(userProfile);
    const verifiedFriend = freshFriends.find(f => isSameSocialIdentity(f, selectedFriend));
    if (!verifiedFriend || !isMutualFriend(verifiedFriend)) {
      return 'La transferencia está bloqueada: ambos debéis ser amigos mutuos confirmados.';
    }
    if (isSameSocialIdentity(verifiedFriend, userProfile)) {
      return 'No puedes transferir saldo a tu propia cuenta.';
    }
    if (!Number.isFinite(validAmount) || validAmount < 1) {
      return 'Introduce un importe válido de al menos 1,00 €.';
    }
    if (validAmount > availableBalance) {
      return `Saldo insuficiente en Backoffice. Tu saldo disponible es de ${formatEur(availableBalance)} €.`
    }
    return null;
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateBeforeConfirm();
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setStep('confirm');
  };

  const handleConfirmTransfer = async () => {
    const err = validateBeforeConfirm();
    if (err || !selectedFriend) {
      setErrorMsg(err || 'Verifica los datos de la transferencia.');
      setStep('form');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const cleanConcept = sanitizeUserText(conceptInput, 120) || 'Transferencia entre amigos';
      const referenceCode = `TRF-${Math.floor(100000 + Math.random() * 900000)}`;

      // 1. Deduct from sender's Backoffice balance & record sender FinancialMovement
      await onExecuteTransfer({
        recipient: selectedFriend,
        amount: validAmount,
        concept: cleanConcept,
        referenceCode
      });

      // 2. Credit recipient's Backoffice balance (both local registry & backend if registered)
      let recipientBaseBalance = 0;
      try {
        const authRes = await fetchAuthoritativeUserBalance({
          id: selectedFriend.id,
          username: selectedFriend.username
        });
        if (authRes?.found && authRes.user && Number.isFinite(authRes.user.balance)) {
          recipientBaseBalance = authRes.user.balance;
        } else {
          const rawReg = localStorage.getItem('coll_registered_users');
          if (rawReg) {
            const parsed = JSON.parse(rawReg);
            if (Array.isArray(parsed)) {
              const matched = parsed.find((u: any) =>
                isSameUserAccount(u, { id: selectedFriend.id, username: selectedFriend.username })
              );
              if (matched && Number.isFinite(Number(matched.balance))) {
                recipientBaseBalance = Number(matched.balance);
              }
            }
          }
        }
      } catch {}

      const nextRecipientBalance = Number((recipientBaseBalance + validAmount).toFixed(2));
      updateLocalRegisteredUsersBalance(
        { id: selectedFriend.id, username: selectedFriend.username },
        nextRecipientBalance
      );
      void pushWalletBalanceToServer({
        id: selectedFriend.id,
        username: selectedFriend.username,
        name: selectedFriend.name,
        balance: nextRecipientBalance,
        delta: validAmount,
        reason: `Transferencia recibida de @${userProfile.username} (${referenceCode})`
      });

      // 3. Persist transfer receipt in shared history
      const record: BalanceTransferRecord = {
        id: `trf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        referenceCode,
        senderId: userProfile.id,
        senderName: userProfile.name,
        senderUsername: userProfile.username,
        senderAvatar: userProfile.avatar,
        recipientId: selectedFriend.id,
        recipientName: selectedFriend.name,
        recipientUsername: selectedFriend.username,
        recipientAvatar: selectedFriend.avatar,
        amount: validAmount,
        concept: cleanConcept,
        createdAt: new Date().toISOString(),
        status: 'completed'
      };
      const updatedHistory = [record, ...readTransferHistory()];
      saveTransferHistory(updatedHistory);
      setTransferHistory(updatedHistory);

      // Persist transfer on backend so Admin Portal can inspect all user transfers
      void fetch('/api/admin/transfers/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transfer: record })
      }).catch(() => {});

      // 4. Notify recipient account
      pushAppNotification({
        id: `notif-trf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: Date.now(),
        read: false,
        category: 'comisiones',
        title: `Has recibido ${formatEur(validAmount)} € en tu Backoffice`,
        message: `${userProfile.name} (@${userProfile.username}) te ha transferido ${formatEur(validAmount)} €. Concepto: ${cleanConcept} (Ref. ${referenceCode}).`,
        amount: validAmount,
        avatar: userProfile.avatar,
        targetTab: 'transfer_balance',
        actionLabel: 'Ver transferencia',
        senderId: userProfile.id,
        senderName: userProfile.name,
        senderUsername: userProfile.username,
        recipientId: selectedFriend.id,
        recipientName: selectedFriend.name,
        recipientUsername: selectedFriend.username
      });

      setLastReceipt(record);
      setAmountInput('');
      setConceptInput('');
      setStep('success');
    } catch {
      setErrorMsg('No se pudo completar la transferencia. Inténtalo de nuevo.');
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickAmounts = [10, 25, 50, 100];

  return (
    <div className="w-full space-y-6 pb-8">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-pink-50 border border-pink-200 text-[#ff2d85] flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
                Transferir Saldo
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
              Envía saldo directamente desde tu Backoffice a la cuenta de un amigo. Requisito obligatorio: ambos debéis ser amigos mutuos confirmados.
            </p>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
            <div className="text-left md:text-right">
              <span className="text-xs text-slate-500 block">Saldo disponible en Backoffice</span>
              <strong className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900">
                {formatEur(availableBalance)} €
              </strong>
            </div>
            {canRecharge && (
              <button
                type="button"
                onClick={onOpenAddFunds}
                className="custom-bg px-3.5 py-2.5 rounded-xl bg-white hover:bg-pink-50 border border-pink-300 text-[#d9006c] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Recargar</span>
              </button>
            )}
          </div>
        </div>

        {/* Top Navigation Switcher: Nueva transferencia / Historial de transferencias */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActivePageView('transfer')}
              id="btn-transfer-tab-new"
              className={`custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activePageView === 'transfer'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="w-3.5 h-3.5 text-[#ff2d85]" />
              <span>Nueva transferencia</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePageView('history')}
              id="btn-transfer-tab-history"
              className={`custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activePageView === 'history'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#ff2d85]" />
              <span>Historial de transferencias</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                  activePageView === 'history'
                    ? 'bg-pink-50 text-[#d9006c]'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {allTimeSummary.totalCount}
              </span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#ff2d85]" />
              Enviado: <strong className="font-mono tabular-nums text-slate-800">{formatEur(allTimeSummary.sentTotal)} €</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
              Recibido: <strong className="font-mono tabular-nums text-emerald-700">{formatEur(allTimeSummary.receivedTotal)} €</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace (shown in 'transfer' view) */}
      {activePageView === 'transfer' && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Mutual Friend Directory & Eligibility */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Selecciona destinatario</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Solo las cuentas con amistad mutua están habilitadas
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenFriendsModal}
              className="custom-bg px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Mis amigos</span>
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre o @usuario..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-pink-400 transition"
            />
          </div>

          {/* Interactive segmented filter */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setFriendFilterTab('mutual')}
              className={`custom-bg py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                friendFilterTab === 'mutual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Amigos mutuos ({mutualFriends.length})
            </button>
            <button
              type="button"
              onClick={() => setFriendFilterTab('ineligible')}
              className={`custom-bg py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                friendFilterTab === 'ineligible'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              No elegibles ({ineligibleContacts.length})
            </button>
          </div>

          {/* Friends List */}
          {friendFilterTab === 'mutual' ? (
            filteredMutualFriends.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-3 border-t border-slate-100">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {normalizedQuery
                      ? 'Ningún amigo mutuo coincide con tu búsqueda'
                      : 'Todavía no tienes amigos mutuos confirmados'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Para transferir saldo, envía una solicitud de amistad o acepta una pendiente para que ambos seáis amigos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenFriendsModal}
                  className="custom-bg px-4 py-2 rounded-xl bg-[#ff2d85] hover:bg-[#e11470] text-white text-xs font-semibold transition cursor-pointer"
                >
                  Gestionar amigos
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
                {filteredMutualFriends.map((friend) => {
                  const isSelected = Boolean(
                    selectedFriend && isSameSocialIdentity(selectedFriend, friend)
                  );
                  return (
                    <button
                      key={friend.id || friend.username}
                      type="button"
                      onClick={() => {
                        setSelectedFriend(friend);
                        setErrorMsg(null);
                        if (step === 'success') setStep('form');
                      }}
                      className={`custom-bg w-full flex items-center justify-between gap-3 py-3 px-3 text-left transition cursor-pointer rounded-xl ${
                        isSelected
                          ? 'bg-pink-50/90 ring-1 ring-pink-300'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarThumb src={friend.avatar} name={friend.name} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {friend.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                            <span className="font-mono truncate">@{friend.username}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-medium whitespace-nowrap">
                              Amigo mutuo
                            </span>
                          </div>
                        </div>
                      </div>
                      <UserCheck
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#ff2d85]' : 'text-emerald-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                Estas cuentas no cumplen la condición de amistad mutua. Hasta que ambos os tengáis como amigos confirmados, no es posible transferirles saldo.
              </p>
              <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto pr-1">
                {filteredIneligible.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No se encontraron cuentas no elegibles con ese filtro.
                  </p>
                ) : (
                  filteredIneligible.map((contact) => (
                    <div
                      key={contact.id || contact.username}
                      className="flex items-center justify-between gap-3 py-3 px-2 opacity-75"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarThumb src={contact.avatar} name={contact.name} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {contact.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            @{contact.username} · {contact.reason}
                          </p>
                        </div>
                      </div>
                      <UserX className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Transfer Form / Confirmation / Receipt */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          {step === 'success' && lastReceipt ? (
            <div className="py-4 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">
                    Transferencia realizada con éxito
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    El importe se ha descontado de tu Backoffice y acreditado en la cuenta de{' '}
                    <strong className="text-slate-900">{lastReceipt.recipientName}</strong>.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-slate-200 divide-y divide-slate-100 text-sm">
                <div className="py-3 flex justify-between items-center gap-4">
                  <span className="text-slate-500">Referencia</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {lastReceipt.referenceCode}
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center gap-4">
                  <span className="text-slate-500">Destinatario (amigo mutuo)</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {lastReceipt.recipientName}{' '}
                    <span className="font-mono text-xs text-slate-500">
                      @{lastReceipt.recipientUsername}
                    </span>
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center gap-4">
                  <span className="text-slate-500">Importe enviado</span>
                  <span className="font-mono tabular-nums font-bold text-[#d9006c] text-base">
                    {formatEur(lastReceipt.amount)} €
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center gap-4">
                  <span className="text-slate-500">Concepto</span>
                  <span className="text-slate-800 text-right">{lastReceipt.concept}</span>
                </div>
                <div className="py-3 flex justify-between items-center gap-4">
                  <span className="text-slate-500">Nuevo saldo en Backoffice</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatEur(availableBalance)} €
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setLastReceipt(null);
                  }}
                  className="custom-bg px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d9006c] to-[#ff2d85] hover:brightness-105 text-white text-xs font-bold transition cursor-pointer"
                >
                  Hacer otra transferencia
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePageView('history');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="custom-bg px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[#ff2d85]" />
                  <span>Ver historial ({historySummary.totalCount})</span>
                </button>
              </div>
            </div>
          ) : step === 'confirm' && selectedFriend ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  2. Confirmar transferencia de saldo
                </h3>
                <p className="text-xs text-slate-500">
                  Revisa los detalles antes de ejecutar el movimiento desde tu Backoffice.
                </p>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <AvatarThumb src={selectedFriend.avatar} name={selectedFriend.name} sizeClass="w-12 h-12" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{selectedFriend.name}</p>
                  <p className="text-xs text-slate-500 font-mono truncate">
                    @{selectedFriend.username} · Amistad mutua verificada
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-slate-200 divide-y divide-slate-100 text-sm">
                <div className="py-3 flex justify-between items-center">
                  <span className="text-slate-500">Saldo actual</span>
                  <span className="font-mono tabular-nums text-slate-800">
                    {formatEur(availableBalance)} €
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-slate-500">Importe a transferir</span>
                  <span className="font-mono tabular-nums font-bold text-lg text-[#d9006c]">
                    -{formatEur(validAmount)} €
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-slate-500">Comisión</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-medium">0,00 €</span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-slate-500">Concepto</span>
                  <span className="text-slate-800 text-right max-w-[60%] truncate">
                    {sanitizeUserText(conceptInput, 120) || 'Transferencia entre amigos'}
                  </span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="font-semibold text-slate-900">Saldo tras la operación</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatEur(Math.max(0, remainingBalance))} €
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-[#ff2d85] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('form')}
                  className="custom-bg flex-1 py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  Volver y editar
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmTransfer}
                  className="custom-bg flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#d9006c] to-[#ff2d85] hover:brightness-105 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting
                      ? 'Procesando envío...'
                      : `Confirmar envío de ${formatEur(validAmount)} €`}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleContinue} className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">2. Detalles de la transferencia</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transferencia instantánea sin comisiones entre cuentas amigas
                  </p>
                </div>
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>

              {/* Selected recipient box */}
              {selectedFriend ? (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-pink-50/60 border border-pink-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarThumb src={selectedFriend.avatar} name={selectedFriend.name} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {selectedFriend.name}
                      </p>
                      <p className="text-xs text-slate-600 font-mono truncate">
                        @{selectedFriend.username} · Amigo mutuo verificado
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFriend(null)}
                    className="custom-bg px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-600 flex items-center gap-3">
                  <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Elige un amigo mutuo de la lista de la izquierda para habilitar el envío de saldo.
                  </span>
                </div>
              )}

              {/* Amount Input */}
              <div className="space-y-2.5">
                <label htmlFor="transfer-amount-input" className="block text-xs font-semibold text-slate-700">
                  Importe a transferir (EUR)
                </label>
                <div className="relative">
                  <input
                    id="transfer-amount-input"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max={availableBalance > 0 ? availableBalance : undefined}
                    step="0.01"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="0.00"
                    className="w-full pr-12 pl-4 py-3 rounded-xl border border-slate-300 bg-white font-mono tabular-nums text-xl font-bold text-slate-900 placeholder:text-slate-300 focus:outline-none focus:border-[#ff2d85] transition"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-500 text-base">
                    €
                  </span>
                </div>

                {/* Quick Amount Buttons */}
                <div className="flex flex-wrap gap-2">
                  {quickAmounts.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={availableBalance < preset}
                      onClick={() => {
                        setAmountInput(String(preset));
                        setErrorMsg(null);
                      }}
                      className="custom-bg px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-slate-700 hover:text-[#d9006c] font-mono tabular-nums text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {preset} €
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={availableBalance < 1}
                    onClick={() => {
                      setAmountInput(availableBalance.toFixed(2));
                      setErrorMsg(null);
                    }}
                    className="custom-bg px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-slate-700 hover:text-[#d9006c] text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Máximo ({formatEur(availableBalance)} €)
                  </button>
                </div>
              </div>

              {/* Optional Concept */}
              <div className="space-y-1.5">
                <label htmlFor="transfer-concept-input" className="block text-xs font-semibold text-slate-700">
                  Concepto (opcional)
                </label>
                <input
                  id="transfer-concept-input"
                  type="text"
                  maxLength={120}
                  value={conceptInput}
                  onChange={(e) => setConceptInput(e.target.value)}
                  placeholder="Ej. Aporte para campaña, regalo o colaboración"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#ff2d85] transition"
                />
              </div>

              {/* Live Summary Table */}
              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Saldo disponible en Backoffice</span>
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    {formatEur(availableBalance)} €
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Comisión de operación</span>
                  <span className="font-mono tabular-nums font-medium text-emerald-700">0,00 €</span>
                </div>
                <div className="flex justify-between text-slate-900 font-semibold pt-2 border-t border-slate-100">
                  <span>Saldo restante tras transferir</span>
                  <span
                    className={`font-mono tabular-nums ${
                      remainingBalance < 0 ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    {formatEur(remainingBalance)} €
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-[#ff2d85] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!selectedFriend || !Number.isFinite(validAmount) || validAmount < 1 || validAmount > availableBalance}
                className="custom-bg w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#d9006c] to-[#ff2d85] hover:brightness-105 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Continuar con la transferencia</span>
              </button>
            </form>
          )}
        </div>
      </div>
      )}

      {/* Transfer History Section (always visible below the workspace and full-focus on 'history' tab) */}
      <div
        id="transfer-history-section"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#ff2d85]" />
              <h3 className="text-base font-bold text-slate-900">
                Historial de tus transferencias
              </h3>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                {historySummary.totalCount}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Registro completo de todas las transferencias de saldo enviadas y recibidas en tu Backoffice.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            {/* Working User / Concept / Reference Search with User Autocomplete */}
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                id="input-history-user-search"
                value={historySearch}
                onFocus={() => setIsHistorySearchFocused(true)}
                onBlur={() => {
                  window.setTimeout(() => setIsHistorySearchFocused(false), 160);
                }}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  if (selectedHistoryUser) setSelectedHistoryUser(null);
                  setIsHistorySearchFocused(true);
                }}
                placeholder="Buscar usuario, @handle, ref. o concepto..."
                aria-label="Buscar usuario en historial de transferencias"
                className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-pink-400 transition"
              />
              {(historySearch || selectedHistoryUser) && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setHistorySearch('');
                    setSelectedHistoryUser(null);
                  }}
                  aria-label="Limpiar búsqueda"
                  className="custom-bg absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {/* Autocomplete User Dropdown */}
              {isHistorySearchFocused && matchingHistoryUsers.length > 0 && (
                <div
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 max-h-60 overflow-y-auto"
                  role="listbox"
                  aria-label="Usuarios sugeridos"
                >
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Filtrar por usuario
                  </p>
                  {matchingHistoryUsers.map((u) => (
                    <button
                      key={`${u.id}-${u.username}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedHistoryUser({
                          id: u.id,
                          name: u.name,
                          username: u.username,
                          avatar: u.avatar
                        });
                        setHistorySearch(u.name);
                        setIsHistorySearchFocused(false);
                      }}
                      className="custom-bg w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-pink-50/70 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarThumb src={u.avatar} name={u.name} sizeClass="w-7 h-7" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{u.name}</p>
                          <p className="text-[11px] font-mono text-slate-500 truncate">@{u.username}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md shrink-0">
                        {u.transferCount}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Direction Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
              {([
                { id: 'all', label: `Todas (${historySummary.totalCount})` },
                { id: 'sent', label: `Enviadas (${historySummary.sentCount})` },
                { id: 'received', label: `Recibidas (${historySummary.receivedCount})` }
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryFilter(tab.id)}
                  className={`custom-bg px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    historyFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Period View Selector (Semana / Mes / Año / Todo) + Date Range Navigator */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-[#ff2d85]" />
              Periodo:
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {([
                { id: 'week', label: 'Semana' },
                { id: 'month', label: 'Mes' },
                { id: 'year', label: 'Año' },
                { id: 'all', label: 'Todo' }
              ] as const).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  id={`btn-history-period-${p.id}`}
                  onClick={() => {
                    setHistoryPeriod(p.id);
                    setPeriodOffset(0);
                  }}
                  className={`custom-bg px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    historyPeriod === p.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {historyPeriod !== 'all' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPeriodOffset((prev) => prev - 1)}
                aria-label="Periodo anterior"
                className="custom-bg p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <div className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-center min-w-[155px]">
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  {periodWindow.label}
                </span>
                <span className="text-[10px] text-slate-500 block leading-tight">
                  {periodWindow.sublabel}
                </span>
              </div>
              <button
                type="button"
                disabled={periodOffset >= 0}
                onClick={() => setPeriodOffset((prev) => Math.min(0, prev + 1))}
                aria-label="Periodo siguiente"
                className="custom-bg p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {periodOffset < 0 && (
                <button
                  type="button"
                  onClick={() => setPeriodOffset(0)}
                  className="custom-bg px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#d9006c] text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  Actual
                </button>
              )}
            </div>
          )}
        </div>

        {/* Active User Filter Chip */}
        {selectedHistoryUser && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-pink-50 border border-pink-200 text-[#9b004f] font-semibold">
              <AvatarThumb src={selectedHistoryUser.avatar} name={selectedHistoryUser.name} sizeClass="w-5 h-5" />
              <span>
                Usuario: {selectedHistoryUser.name}{' '}
                <span className="font-mono text-[11px] opacity-80">@{selectedHistoryUser.username}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedHistoryUser(null);
                  setHistorySearch('');
                }}
                aria-label="Quitar filtro de usuario"
                className="custom-bg p-0.5 rounded-md hover:bg-pink-200/70 text-[#9b004f] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setHistoryFilter('sent')}
            aria-pressed={historyFilter === 'sent'}
            id="btn-history-kpi-sent"
            className={`custom-bg text-left p-3.5 rounded-xl border transition cursor-pointer ${
              historyFilter === 'sent'
                ? 'bg-pink-50/70 border-pink-300 ring-2 ring-pink-200/70'
                : 'bg-slate-50/80 border-slate-200/80 hover:border-pink-200 hover:bg-pink-50/30'
            }`}
          >
            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#ff2d85]" />
              Total enviado ({historyPeriod === 'week' ? 'semana' : historyPeriod === 'month' ? 'mes' : historyPeriod === 'year' ? 'año' : 'total'})
            </span>
            <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-1">
              {formatEur(historySummary.sentTotal)} €
            </p>
            <span className="text-[11px] text-slate-500">
              {historySummary.sentCount} {historySummary.sentCount === 1 ? 'transferencia' : 'transferencias'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryFilter('received')}
            aria-pressed={historyFilter === 'received'}
            id="btn-history-kpi-received"
            className={`custom-bg text-left p-3.5 rounded-xl border transition cursor-pointer ${
              historyFilter === 'received'
                ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200/80'
                : 'bg-emerald-50/60 border-emerald-200/80 hover:border-emerald-300 hover:bg-emerald-50'
            }`}
          >
            <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
              Total recibido ({historyPeriod === 'week' ? 'semana' : historyPeriod === 'month' ? 'mes' : historyPeriod === 'year' ? 'año' : 'total'})
            </span>
            <p className="font-mono tabular-nums text-base font-bold text-emerald-700 mt-1">
              +{formatEur(historySummary.receivedTotal)} €
            </p>
            <span className="text-[11px] text-emerald-700/80">
              {historySummary.receivedCount} {historySummary.receivedCount === 1 ? 'transferencia' : 'transferencias'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryFilter('all')}
            aria-pressed={historyFilter === 'all'}
            id="btn-history-kpi-all"
            className={`custom-bg text-left p-3.5 rounded-xl border transition cursor-pointer ${
              historyFilter === 'all'
                ? 'bg-white border-slate-300 ring-2 ring-slate-200/80'
                : 'bg-slate-50/80 border-slate-200/80 hover:border-slate-300 hover:bg-white'
            }`}
          >
            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-slate-500" />
              Saldo actual en Backoffice
            </span>
            <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-1">
              {formatEur(availableBalance)} €
            </p>
            <span className="text-[11px] text-slate-500">
              {historySummary.totalCount} {historySummary.totalCount === 1 ? 'operación en el periodo' : 'operaciones en el periodo'}
            </span>
          </button>
        </div>

        {userHistory.length === 0 ? (
          <div className="py-10 text-center space-y-2 border-t border-slate-100">
            <Wallet className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              {allTimeSummary.totalCount === 0
                ? 'Sin transferencias registradas todavía'
                : historySummary.totalCount === 0
                  ? `Sin transferencias en ${periodWindow.label.toLowerCase()}`
                  : historyFilter === 'received' && !historySearch.trim() && !selectedHistoryUser
                    ? `No has recibido transferencias en ${periodWindow.label.toLowerCase()}`
                    : historyFilter === 'sent' && !historySearch.trim() && !selectedHistoryUser
                      ? `No has enviado transferencias en ${periodWindow.label.toLowerCase()}`
                      : 'No hay transferencias que coincidan con este filtro'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {allTimeSummary.totalCount === 0
                ? 'Aquí aparecerán todos tus envíos y recepciones de saldo de Backoffice con amigos mutuos.'
                : 'Puedes cambiar entre Semana, Mes, Año o ajustar la búsqueda para consultar otros movimientos.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {historyFilter !== 'all' && historySummary.totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className="custom-bg px-3.5 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#d9006c] text-xs font-semibold transition cursor-pointer"
                >
                  Ver todas ({historySummary.totalCount})
                </button>
              )}
              {historyPeriod !== 'all' && allTimeMatchesForSearchCount > historySummary.totalCount && (
                <button
                  type="button"
                  onClick={() => {
                    setHistoryPeriod('all');
                    setPeriodOffset(0);
                  }}
                  className="custom-bg px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Ver en todo el historial ({allTimeMatchesForSearchCount})
                </button>
              )}
              {(historySearch || selectedHistoryUser) && (
                <button
                  type="button"
                  onClick={() => {
                    setHistorySearch('');
                    setSelectedHistoryUser(null);
                  }}
                  className="custom-bg px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {userHistory.map((item) => {
              const isSent = isSameUserAccount(
                { id: item.senderId, username: item.senderUsername },
                userProfile
              );
              const counterpartyName = isSent ? item.recipientName : item.senderName;
              const counterpartyUsername = isSent ? item.recipientUsername : item.senderUsername;
              const counterpartyAvatar = isSent ? item.recipientAvatar : item.senderAvatar;

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarThumb src={counterpartyAvatar} name={counterpartyName} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isSent
                              ? 'bg-pink-50 text-[#d9006c]'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isSent ? (
                            <ArrowUpRight className="w-3 h-3 shrink-0" />
                          ) : (
                            <ArrowDownLeft className="w-3 h-3 shrink-0" />
                          )}
                          {isSent ? 'Enviada' : 'Recibida'}
                        </span>
                        <span className="truncate">
                          {isSent ? `Para ${counterpartyName}` : `De ${counterpartyName}`}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                        <span className="font-mono">@{counterpartyUsername}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[260px] text-slate-700">{item.concept}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-400">{item.referenceCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTransferDate(item.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pl-13 sm:pl-0">
                    <span
                      className={`font-mono tabular-nums text-sm sm:text-base font-bold ${
                        isSent ? 'text-[#d9006c]' : 'text-emerald-700'
                      }`}
                    >
                      {isSent ? '-' : '+'}
                      {formatEur(item.amount)} €
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Completada
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

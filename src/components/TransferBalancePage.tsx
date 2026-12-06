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
  X,
  Tag,
  Info
} from 'lucide-react';
import { ModelProfile, UserSessionProfile } from '../types';
import transferLuxuryBg from '../assets/images/transfer_panel_luxury_bg_1796554708875.jpg';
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
        className={`${sizeClass} rounded-full bg-pink-50 border border-pink-200 text-[#c2185b] font-semibold text-xs flex items-center justify-center shrink-0 select-none`}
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
      className={`${sizeClass} rounded-full object-cover border border-pink-100 shadow-2xs shrink-0 bg-slate-100`}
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
    <div className="relative w-full overflow-hidden rounded-[28px] bg-gradient-to-b from-[#fae1ee] via-[#fdf4f8] to-[#f8dfec] border border-[#f5d5e5] shadow-[0_24px_60px_-24px_rgba(190,24,93,0.18)] px-4 sm:px-6 lg:px-7 pt-5 sm:pt-6 pb-10 sm:pb-12">
      {/* Top Luxury Pearl-Pink, Crown & Silk Ribbon Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-0 h-[235px] sm:h-[265px] lg:h-[285px] overflow-hidden"
      >
        <img
          src={transferLuxuryBg}
          alt=""
          className="w-full h-[270%] max-w-none object-cover object-top opacity-95"
        />
        {/* Soft left contrast veil so header text stays crisp */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#fdf0f6]/75 via-transparent to-[#fdf0f6]/20" />
        {/* Seamless bottom blend into the pearl canvas */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent via-[#fdf4f8]/65 to-[#fdf4f8]" />
      </div>

      {/* Bottom Champagne-Gold & Rose Silk Ribbon Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[110px] sm:h-[145px] overflow-hidden"
      >
        <img
          src={transferLuxuryBg}
          alt=""
          className="w-full h-[410%] max-w-none object-cover object-bottom opacity-95"
        />
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#fdf4f8] via-[#fdf4f8]/45 to-transparent" />
      </div>

      <div className="relative z-10 space-y-6">
        {/* Floating Header Bar (leaves central crown open and visible) */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5 pb-1">
          {/* Top-left Title, Subtitle & Floating Navigation Pills */}
          <div className="space-y-3.5 min-w-0 max-w-md lg:max-w-[445px]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/92 backdrop-blur-xs border border-[#f3a8cb] text-[#d91a72] flex items-center justify-center shrink-0 shadow-[0_6px_14px_-6px_rgba(217,26,114,0.3)]">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <h2 className="font-serif font-bold text-2xl sm:text-[28px] text-slate-950 tracking-tight leading-none">
                Transferir Saldo
              </h2>
            </div>

            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium">
              Envía saldo directamente desde tu Backoffice a la cuenta de un amigo. Requisito obligatorio: ambos debéis ser amigos mutuos confirmados.
            </p>

            {/* Floating Pill Tabs: Nueva transferencia / Historial de transferencias */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setActivePageView('transfer')}
                id="btn-transfer-tab-new"
                className={`custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer whitespace-nowrap backdrop-blur-sm ${
                  activePageView === 'transfer'
                    ? 'bg-white text-slate-950 border border-[#f59ec5] shadow-[0_8px_20px_-6px_rgba(225,29,116,0.28)] ring-2 ring-pink-200/60'
                    : 'bg-white/88 text-slate-700 border border-white/95 hover:bg-white hover:border-[#f5c2d9] shadow-[0_6px_16px_-6px_rgba(15,23,42,0.1)]'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-[#e11d74]" />
                <span>Nueva transferencia</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePageView('history')}
                id="btn-transfer-tab-history"
                className={`custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer whitespace-nowrap backdrop-blur-sm ${
                  activePageView === 'history'
                    ? 'bg-white text-slate-950 border border-[#f59ec5] shadow-[0_8px_20px_-6px_rgba(225,29,116,0.28)] ring-2 ring-pink-200/60'
                    : 'bg-white/88 text-slate-700 border border-white/95 hover:bg-white hover:border-[#f5c2d9] shadow-[0_6px_16px_-6px_rgba(15,23,42,0.1)]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#e11d74]" />
                <span>Historial de transferencias</span>
                {allTimeSummary.totalCount > 0 && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-pink-50 text-[#be185d] leading-none">
                    {allTimeSummary.totalCount}
                  </span>
                )}
                <ChevronRight className="w-3.5 h-3.5 text-[#e11d74] -ml-0.5" />
              </button>
            </div>
          </div>

          {/* Open Center Space on Desktop so the Royal Crown Shines */}
          <div className="hidden lg:block lg:flex-1" aria-hidden="true" />

          {/* Top-right Floating White Balance Card + Mini Summary Pills */}
          <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-[#f4d7e6] shadow-[0_14px_34px_-12px_rgba(190,24,93,0.2)] px-5 py-3.5 flex items-center justify-between sm:justify-end gap-4">
              <div className="text-left">
                <span className="text-xs text-slate-600 font-medium block">
                  Saldo disponible en tu cuenta
                </span>
                <strong className="font-serif tabular-nums text-2xl sm:text-[26px] font-bold text-slate-950 tracking-tight leading-tight block mt-0.5">
                  {formatEur(availableBalance)} €
                </strong>
              </div>
              {canRecharge && (
                <button
                  type="button"
                  onClick={onOpenAddFunds}
                  className="custom-bg px-4 py-2 rounded-full bg-gradient-to-b from-[#fff5f9] to-[#fce7f3] hover:from-[#fce7f3] hover:to-[#fbcfe8] border border-[#f5a3c7] text-[#d91a72] text-xs font-bold flex items-center gap-1.5 shadow-[0_4px_12px_-4px_rgba(217,26,114,0.28)] transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Recargar</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur-xs border border-[#f4dce8] shadow-[0_4px_12px_-4px_rgba(190,24,93,0.12)] text-slate-600">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#e11d74]" />
                <span>Envíos:</span>
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatEur(allTimeSummary.sentTotal)} €
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur-xs border border-[#d7f3e6] shadow-[0_4px_12px_-4px_rgba(16,185,129,0.12)] text-slate-600">
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                <span>Recibidos:</span>
                <strong className="font-mono tabular-nums text-emerald-700">
                  {formatEur(allTimeSummary.receivedTotal)} €
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace (shown in 'transfer' view) */}
        {activePageView === 'transfer' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Mutual Friend Directory & Eligibility */}
            <div className="xl:col-span-5 relative overflow-hidden bg-white/95 backdrop-blur-xs rounded-[22px] border border-[#f2d8e6] shadow-[0_18px_42px_-16px_rgba(190,24,93,0.16)] p-5 sm:p-6 space-y-4">
              {/* Champagne-Gold Top Trim */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#d4af37] via-[#f4e092] to-[#c99738]"
              />

              <div className="flex items-start justify-between gap-2 pt-0.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fde2ee] to-[#f9c6df] text-[#be185d] text-xs font-extrabold inline-flex items-center justify-center shadow-2xs shrink-0">
                      1
                    </span>
                    <h3 className="font-serif font-bold text-lg text-slate-950 tracking-tight">
                      <span className="text-[#be185d] mr-1">.</span>Selecciona destinatario
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Busca o elige entre tus amigos para enviarles saldo inmediatamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenFriendsModal}
                  className="custom-bg px-3 py-1.5 rounded-xl bg-slate-50/90 hover:bg-pink-50 border border-slate-200/80 hover:border-pink-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5 text-slate-700" />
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
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#e8dce2] bg-white/90 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100 transition"
                />
              </div>

              {/* Soft Blush Segmented Pill Filter */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f5f1f4] border border-[#eee3e9] rounded-full">
                <button
                  type="button"
                  onClick={() => setFriendFilterTab('mutual')}
                  className={`custom-bg py-2 px-3 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
                    friendFilterTab === 'mutual'
                      ? 'bg-white text-[#be185d] font-bold border border-[#f5c0d8] shadow-[0_4px_12px_-4px_rgba(219,39,119,0.22)]'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 font-semibold border border-transparent'
                  }`}
                >
                  Amigos mutuos ({mutualFriends.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFriendFilterTab('ineligible')}
                  className={`custom-bg py-2 px-3 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
                    friendFilterTab === 'ineligible'
                      ? 'bg-white text-[#be185d] font-bold border border-[#f5c0d8] shadow-[0_4px_12px_-4px_rgba(219,39,119,0.22)]'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 font-semibold border border-transparent'
                  }`}
                >
                  No elegibles ({ineligibleContacts.length})
                </button>
              </div>

              {/* Friends List */}
              {friendFilterTab === 'mutual' ? (
                filteredMutualFriends.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-3 border-t border-pink-100/70">
                    <Users className="w-8 h-8 text-pink-200 mx-auto" />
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
                      className="custom-bg px-4 py-2 rounded-full bg-gradient-to-r from-[#f43f8e] to-[#db146c] hover:brightness-105 text-white text-xs font-semibold transition cursor-pointer shadow-xs"
                    >
                      Gestionar amigos
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-pink-100/60 max-h-[420px] overflow-y-auto pr-1">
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
                              ? 'bg-pink-50/85 ring-1 ring-pink-300/80'
                              : 'bg-transparent hover:bg-[#fdf7fa]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarThumb src={friend.avatar} name={friend.name} />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-950 truncate">
                                {friend.name}
                              </p>
                              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                                <span className="font-mono truncate">@{friend.username}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-600 font-semibold whitespace-nowrap">
                                  Amigo mutuo
                                </span>
                              </div>
                            </div>
                          </div>
                          <UserCheck
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? 'text-[#e11d74]' : 'text-emerald-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-amber-800 bg-amber-50/90 border border-amber-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                    Estas cuentas no cumplen la condición de amistad mutua. Hasta que ambos os tengáis como amigos confirmados, no es posible transferirles saldo.
                  </p>
                  <div className="divide-y divide-pink-100/60 max-h-[360px] overflow-y-auto pr-1">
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
            <div className="xl:col-span-7 relative overflow-hidden bg-white/95 backdrop-blur-xs rounded-[22px] border border-[#f2d8e6] shadow-[0_18px_42px_-16px_rgba(190,24,93,0.16)] p-5 sm:p-6 space-y-5">
              {/* Champagne-Gold Top Trim */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#d4af37] via-[#f4e092] to-[#c99738]"
              />

              {step === 'success' && lastReceipt ? (
                <div className="py-3 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-serif text-xl font-bold text-slate-950">
                        Transferencia realizada con éxito
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600">
                        El importe se ha descontado de tu Backoffice y acreditado en la cuenta de{' '}
                        <strong className="text-slate-900">{lastReceipt.recipientName}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-b border-pink-100 divide-y divide-pink-100/70 text-sm">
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
                      <span className="font-mono tabular-nums font-bold text-[#d91a72] text-base">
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
                      className="custom-bg px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#f43f8e] via-[#eb1c79] to-[#db146c] hover:brightness-105 text-white text-xs font-bold shadow-[0_10px_22px_-8px_rgba(235,28,121,0.5)] transition cursor-pointer"
                    >
                      Hacer otra transferencia
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePageView('history');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="custom-bg px-4 py-2.5 rounded-xl bg-white hover:bg-pink-50 border border-[#f2d0e2] text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#e11d74]" />
                      <span>Ver historial ({historySummary.totalCount})</span>
                    </button>
                  </div>
                </div>
              ) : step === 'confirm' && selectedFriend ? (
                <div className="space-y-5 pt-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fde2ee] to-[#f9c6df] text-[#be185d] text-xs font-extrabold inline-flex items-center justify-center shadow-2xs shrink-0">
                          2
                        </span>
                        <h3 className="font-serif font-bold text-lg text-slate-950 tracking-tight">
                          <span className="text-[#be185d] mr-1">.</span>Confirmar transferencia de saldo
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Revisa los detalles antes de ejecutar el movimiento desde tu Backoffice.
                      </p>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  </div>

                  <div className="flex items-center gap-3.5 p-4 rounded-xl bg-[#fdf8fa] border border-[#f1d8e5]">
                    <AvatarThumb src={selectedFriend.avatar} name={selectedFriend.name} sizeClass="w-12 h-12" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-950 truncate">{selectedFriend.name}</p>
                      <p className="text-xs text-slate-600 font-mono truncate">
                        @{selectedFriend.username} ·{' '}
                        <span className="text-emerald-600 font-sans font-semibold">
                          Amistad mutua verificada
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-b border-pink-100 divide-y divide-pink-100/70 text-sm">
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500">Saldo actual</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {formatEur(availableBalance)} €
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500">Importe a transferir</span>
                      <span className="font-mono tabular-nums font-bold text-lg text-[#d91a72]">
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
                      <span className="font-bold text-slate-950">Saldo resultante tras transferir</span>
                      <span className="font-mono tabular-nums font-bold text-slate-950">
                        {formatEur(Math.max(0, remainingBalance))} €
                      </span>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                      <AlertCircle className="w-4 h-4 text-[#e11d74] shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setStep('form')}
                      className="custom-bg flex-1 py-3 px-4 rounded-xl bg-white hover:bg-pink-50 border border-[#e7d4df] text-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      Volver y editar
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleConfirmTransfer}
                      className="custom-bg flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#f43f8e] via-[#eb1c79] to-[#db146c] hover:brightness-105 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-[0_12px_26px_-8px_rgba(235,28,121,0.55)] disabled:opacity-60"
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
                <form onSubmit={handleContinue} className="space-y-5 pt-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fde2ee] to-[#f9c6df] text-[#be185d] text-xs font-extrabold inline-flex items-center justify-center shadow-2xs shrink-0">
                          2
                        </span>
                        <h3 className="font-serif font-bold text-lg text-slate-950 tracking-tight">
                          <span className="text-[#be185d] mr-1">.</span>Detalles de la transferencia
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Transfiere el importe a uno de tus amigos sin comisiones. Introduce los datos para completar el envío.
                      </p>
                    </div>
                    <span
                      title="Transferencia instantánea sin comisiones entre cuentas amigas"
                      className="text-emerald-600 shrink-0 mt-0.5"
                    >
                      <Info className="w-5 h-5" />
                    </span>
                  </div>

                  {/* Selected recipient box */}
                  {selectedFriend ? (
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-pink-50/70 border border-pink-200">
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarThumb src={selectedFriend.avatar} name={selectedFriend.name} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-950 truncate">
                            {selectedFriend.name}
                          </p>
                          <p className="text-xs text-slate-600 font-mono truncate">
                            @{selectedFriend.username} ·{' '}
                            <span className="text-emerald-600 font-sans font-semibold">
                              Amigo mutuo verificado
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedFriend(null)}
                        className="custom-bg px-3 py-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#f2cde0] text-xs font-semibold text-slate-700 cursor-pointer shrink-0 transition"
                      >
                        Cambiar
                      </button>
                    </div>
                  ) : (
                    <div className="px-4 py-3 rounded-xl bg-[#fdf8fa] border border-[#eddce4] text-xs text-slate-600 flex items-center gap-3">
                      <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        Elige un amigo mutuo de la lista de la izquierda para habilitar el envío de saldo.
                      </span>
                    </div>
                  )}

                  {/* Amount Input */}
                  <div className="space-y-2.5">
                    <label htmlFor="transfer-amount-input" className="block text-xs font-bold text-slate-900">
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
                        className="w-full pr-12 pl-4 py-3 rounded-xl border border-[#e6d9e0] bg-[#fcfbfc] focus:bg-white font-mono tabular-nums text-xl font-bold text-slate-900 placeholder:text-slate-400/80 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100 transition"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-600 text-base">
                        €
                      </span>
                    </div>

                    {/* Quick Amount Pill Buttons */}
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
                          className="custom-bg px-3.5 py-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#e8dce2] hover:border-[#f472b6] text-slate-800 hover:text-[#be185d] font-mono tabular-nums text-xs font-bold shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                        className="custom-bg px-3.5 py-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#e8dce2] hover:border-[#f472b6] text-slate-800 hover:text-[#be185d] text-xs font-bold shadow-[0_2px_8px_-3px_rgba(15,23,42,0.08)] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Máximo ({formatEur(availableBalance)} €)
                      </button>
                    </div>
                  </div>

                  {/* Optional Concept */}
                  <div className="space-y-1.5">
                    <label htmlFor="transfer-concept-input" className="block text-xs font-bold text-slate-900">
                      Concepto (opcional)
                    </label>
                    <div className="relative">
                      <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="transfer-concept-input"
                        type="text"
                        maxLength={120}
                        value={conceptInput}
                        onChange={(e) => setConceptInput(e.target.value)}
                        placeholder="Aporte para campaña, regalo o colaboración"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#e6d9e0] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100 transition"
                      />
                    </div>
                  </div>

                  {/* Live Summary Table */}
                  <div className="border-t border-pink-100/80 pt-3.5 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Saldo disponible en el Backoffice:</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {formatEur(availableBalance)} €
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Comisión de operación:</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-700">0,00 €</span>
                    </div>
                    <div className="flex justify-between text-slate-950 font-bold pt-2 border-t border-pink-100/80 text-[13px]">
                      <span>Saldo resultante tras transferir:</span>
                      <span
                        className={`font-mono tabular-nums ${
                          remainingBalance < 0 ? 'text-rose-600' : 'text-slate-950'
                        }`}
                      >
                        {formatEur(remainingBalance)} €
                      </span>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                      <AlertCircle className="w-4 h-4 text-[#e11d74] shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!selectedFriend || !Number.isFinite(validAmount) || validAmount < 1 || validAmount > availableBalance}
                    className="custom-bg w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#f43f8e] via-[#eb1c79] to-[#db146c] hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_26px_-8px_rgba(235,28,121,0.55)] transition cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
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
          className="relative overflow-hidden bg-white/95 backdrop-blur-xs rounded-[22px] border border-[#f2d8e6] shadow-[0_18px_42px_-16px_rgba(190,24,93,0.14)] p-5 sm:p-6 space-y-5"
        >
          {/* Champagne-Gold Top Trim */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#d4af37] via-[#f4e092] to-[#c99738]"
          />

          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pt-0.5">
            <div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#e11d74]" />
                <h3 className="font-serif text-lg font-bold text-slate-950 tracking-tight">
                  Historial de tus transferencias
                </h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200/70 text-[#be185d]">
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
                  className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-[#e8dce2] bg-white/90 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100 transition"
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
                    className="custom-bg absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-pink-50 transition cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}

                {/* Autocomplete User Dropdown */}
                {isHistorySearchFocused && matchingHistoryUsers.length > 0 && (
                  <div
                    className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-[#f2d8e6] rounded-xl shadow-lg py-1.5 max-h-60 overflow-y-auto"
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
                        <span className="text-[10px] font-mono text-[#be185d] bg-pink-50 px-1.5 py-0.5 rounded-full shrink-0">
                          {u.transferCount}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Direction Filter Tabs */}
              <div className="flex items-center gap-1 p-1 bg-[#f5f1f4] border border-[#eee3e9] rounded-full w-fit">
                {([
                  { id: 'all', label: `Todas (${historySummary.totalCount})` },
                  { id: 'sent', label: `Enviadas (${historySummary.sentCount})` },
                  { id: 'received', label: `Recibidas (${historySummary.receivedCount})` }
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryFilter(tab.id)}
                    className={`custom-bg px-3 py-1.5 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
                      historyFilter === tab.id
                        ? 'bg-white text-[#be185d] font-bold border border-[#f5c0d8] shadow-2xs'
                        : 'bg-transparent text-slate-600 hover:text-slate-900 font-semibold border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Period View Selector (Semana / Mes / Año / Todo) + Date Range Navigator */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-pink-100/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-[#e11d74]" />
                Periodo:
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-[#f5f1f4] border border-[#eee3e9] rounded-full">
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
                    className={`custom-bg px-3 py-1.5 rounded-full text-xs transition cursor-pointer whitespace-nowrap ${
                      historyPeriod === p.id
                        ? 'bg-white text-[#be185d] font-bold border border-[#f5c0d8] shadow-2xs'
                        : 'bg-transparent text-slate-600 hover:text-slate-900 font-semibold border border-transparent'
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
                  className="custom-bg p-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#eadbe3] text-slate-700 transition cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="px-3.5 py-1 rounded-full bg-[#fdf8fa] border border-[#f0dce7] text-center min-w-[155px]">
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
                  className="custom-bg p-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#eadbe3] text-slate-700 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {periodOffset < 0 && (
                  <button
                    type="button"
                    onClick={() => setPeriodOffset(0)}
                    className="custom-bg px-3 py-1.5 rounded-full bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#be185d] text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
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
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-pink-50 border border-pink-200 text-[#9b004f] font-semibold">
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
                  className="custom-bg p-0.5 rounded-full hover:bg-pink-200/70 text-[#9b004f] cursor-pointer"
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
              className={`custom-bg text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                historyFilter === 'sent'
                  ? 'bg-pink-50/80 border-pink-300 ring-2 ring-pink-200/70'
                  : 'bg-[#fdf8fa] border-[#f2dce7] hover:border-pink-300 hover:bg-pink-50/40'
              }`}
            >
              <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#e11d74]" />
                Total enviado ({historyPeriod === 'week' ? 'semana' : historyPeriod === 'month' ? 'mes' : historyPeriod === 'year' ? 'año' : 'total'})
              </span>
              <p className="font-mono tabular-nums text-base font-bold text-slate-950 mt-1">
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
              className={`custom-bg text-left p-3.5 rounded-2xl border transition cursor-pointer ${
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
              className={`custom-bg text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                historyFilter === 'all'
                  ? 'bg-white border-[#e5c991] ring-2 ring-[#f3e1b2]/70'
                  : 'bg-[#fdfaf5] border-[#efe3cc] hover:border-[#e5c991] hover:bg-white'
              }`}
            >
              <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#b5892e]" />
                Saldo actual en Backoffice
              </span>
              <p className="font-mono tabular-nums text-base font-bold text-slate-950 mt-1">
                {formatEur(availableBalance)} €
              </p>
              <span className="text-[11px] text-slate-500">
                {historySummary.totalCount} {historySummary.totalCount === 1 ? 'operación en el periodo' : 'operaciones en el periodo'}
              </span>
            </button>
          </div>

          {userHistory.length === 0 ? (
            <div className="py-10 text-center space-y-2 border-t border-pink-100/70">
              <Wallet className="w-7 h-7 text-pink-200 mx-auto" />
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
                    className="custom-bg px-3.5 py-1.5 rounded-full bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#be185d] text-xs font-semibold transition cursor-pointer"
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
                    className="custom-bg px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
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
                    className="custom-bg px-3.5 py-1.5 rounded-full bg-white hover:bg-pink-50 border border-[#eadbe3] text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-pink-100/70 border-t border-pink-100/70">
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
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-950">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isSent
                                ? 'bg-pink-50 text-[#be185d] border border-pink-200/70'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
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
                          isSent ? 'text-[#d91a72]' : 'text-emerald-700'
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
    </div>
  );
}

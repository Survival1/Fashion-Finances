/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  RefreshCw,
  X,
  Wallet,
  Clock,
  CheckCircle2,
  UserCheck,
  Users
} from 'lucide-react';
import { BalanceTransferRecord } from './TransferBalancePage';
import { ManualBalanceUserItem } from './AdminManualBalancePage';

interface AdminTransfersPageProps {
  users: ManualBalanceUserItem[];
  transfers: BalanceTransferRecord[];
  isLoading: boolean;
  onRefresh: () => void;
}

type DirectionFilter = 'all' | 'sent' | 'received';

interface SearchableUserEntry {
  id: string;
  name: string;
  username: string;
  email?: string;
  role?: string;
  balance?: number;
  avatar?: string;
  verified?: boolean;
  sentCount: number;
  receivedCount: number;
  totalCount: number;
}

const normalizeHandle = (value?: string): string =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');

const normalizeText = (value?: string): string =>
  String(value || '')
    .trim()
    .toLowerCase();

const formatEuro = (val: number): string => {
  const safe = Number.isFinite(val) ? val : 0;
  const [intPart, decPart] = safe.toFixed(2).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped},${decPart} €`;
};

const formatDateTime = (iso: string): string => {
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
};

const getRoleLabel = (role?: string): string => {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'model':
      return 'Modelo';
    case 'investor':
      return 'Inversor';
    case 'visitor':
      return 'Visitante';
    default:
      return 'Usuario';
  }
};

function matchesUserParty(
  user: { id?: string; username?: string; name?: string },
  party: { id?: string; username?: string; name?: string }
): boolean {
  const uId = normalizeText(user.id);
  const pId = normalizeText(party.id);
  if (uId && pId && uId === pId) return true;

  const uHandle = normalizeHandle(user.username);
  const pHandle = normalizeHandle(party.username);
  if (uHandle && pHandle && uHandle === pHandle) return true;

  const uName = normalizeText(user.name);
  const pName = normalizeText(party.name);
  if (!uHandle && !pHandle && uName && pName && uName === pName) return true;

  return false;
}

export default function AdminTransfersPage({
  users,
  transfers,
  isLoading,
  onRefresh
}: AdminTransfersPageProps) {
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserKey, setSelectedUserKey] = useState<string>('');
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all');
  const [transferSearch, setTransferSearch] = useState('');

  // Build unified directory from all registered users + any sender/recipient appearing in transfers
  const directoryUsers = useMemo<SearchableUserEntry[]>(() => {
    const map = new Map<string, Omit<SearchableUserEntry, 'sentCount' | 'receivedCount' | 'totalCount'>>();

    const makeKey = (id?: string, username?: string, name?: string) => {
      const h = normalizeHandle(username);
      if (h) return `u:${h}`;
      const cleanId = normalizeText(id);
      if (cleanId) return `id:${cleanId}`;
      return `n:${normalizeText(name)}`;
    };

    for (const u of users) {
      const key = makeKey(u.id, u.username, u.name);
      if (!key || map.has(key)) continue;
      map.set(key, {
        id: u.id,
        name: u.name || u.username || 'Usuario',
        username: normalizeHandle(u.username) || u.id,
        email: u.email,
        role: u.role,
        balance: u.balance,
        avatar: u.avatar,
        verified: u.verified
      });
    }

    for (const t of transfers) {
      const senderKey = makeKey(t.senderId, t.senderUsername, t.senderName);
      if (senderKey && !map.has(senderKey)) {
        map.set(senderKey, {
          id: t.senderId,
          name: t.senderName || t.senderUsername || 'Usuario',
          username: normalizeHandle(t.senderUsername) || t.senderId,
          avatar: t.senderAvatar
        });
      }
      const recipientKey = makeKey(t.recipientId, t.recipientUsername, t.recipientName);
      if (recipientKey && !map.has(recipientKey)) {
        map.set(recipientKey, {
          id: t.recipientId,
          name: t.recipientName || t.recipientUsername || 'Usuario',
          username: normalizeHandle(t.recipientUsername) || t.recipientId,
          avatar: t.recipientAvatar
        });
      }
    }

    const entries: SearchableUserEntry[] = Array.from(map.values()).map((entry) => {
      let sentCount = 0;
      let receivedCount = 0;
      for (const t of transfers) {
        if (matchesUserParty(entry, { id: t.senderId, username: t.senderUsername, name: t.senderName })) {
          sentCount += 1;
        }
        if (matchesUserParty(entry, { id: t.recipientId, username: t.recipientUsername, name: t.recipientName })) {
          receivedCount += 1;
        }
      }
      return {
        ...entry,
        sentCount,
        receivedCount,
        totalCount: sentCount + receivedCount
      };
    });

    return entries.sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.name.localeCompare(b.name, 'es');
    });
  }, [users, transfers]);

  const getUserUniqueKey = (u: { id?: string; username?: string; name?: string }) => {
    const h = normalizeHandle(u.username);
    if (h) return `u:${h}`;
    const cleanId = normalizeText(u.id);
    if (cleanId) return `id:${cleanId}`;
    return `n:${normalizeText(u.name)}`;
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase().replace(/^@/, '');
    if (!q) return directoryUsers;
    return directoryUsers.filter((u) => {
      const name = String(u.name || '').toLowerCase();
      const username = normalizeHandle(u.username);
      const email = String(u.email || '').toLowerCase();
      const role = getRoleLabel(u.role).toLowerCase();
      return name.includes(q) || username.includes(q) || email.includes(q) || role.includes(q);
    });
  }, [directoryUsers, userSearch]);

  const selectedUser = useMemo(() => {
    if (!selectedUserKey) return null;
    return directoryUsers.find((u) => getUserUniqueKey(u) === selectedUserKey) || null;
  }, [directoryUsers, selectedUserKey]);

  const selectedUserTransfers = useMemo(() => {
    if (!selectedUser) return [];
    return transfers
      .map((t) => {
        const isSent = matchesUserParty(selectedUser, {
          id: t.senderId,
          username: t.senderUsername,
          name: t.senderName
        });
        const isReceived = matchesUserParty(selectedUser, {
          id: t.recipientId,
          username: t.recipientUsername,
          name: t.recipientName
        });
        if (!isSent && !isReceived) return null;
        return {
          record: t,
          direction: (isSent ? 'sent' : 'received') as 'sent' | 'received'
        };
      })
      .filter((item): item is { record: BalanceTransferRecord; direction: 'sent' | 'received' } => item !== null)
      .sort((a, b) => new Date(b.record.createdAt).getTime() - new Date(a.record.createdAt).getTime());
  }, [selectedUser, transfers]);

  const selectedUserStats = useMemo(() => {
    let sentCount = 0;
    let sentTotal = 0;
    let receivedCount = 0;
    let receivedTotal = 0;

    for (const item of selectedUserTransfers) {
      const amt = Number(item.record.amount || 0);
      if (item.direction === 'sent') {
        sentCount += 1;
        sentTotal += amt;
      } else {
        receivedCount += 1;
        receivedTotal += amt;
      }
    }

    return {
      sentCount,
      sentTotal: Math.round(sentTotal * 100) / 100,
      receivedCount,
      receivedTotal: Math.round(receivedTotal * 100) / 100,
      netFlow: Math.round((receivedTotal - sentTotal) * 100) / 100,
      totalOperations: sentCount + receivedCount
    };
  }, [selectedUserTransfers]);

  const visibleTransfers = useMemo(() => {
    const q = transferSearch.trim().toLowerCase();
    return selectedUserTransfers.filter((item) => {
      if (directionFilter !== 'all' && item.direction !== directionFilter) {
        return false;
      }
      if (!q) return true;
      const t = item.record;
      const counterpartyName = (item.direction === 'sent' ? t.recipientName : t.senderName).toLowerCase();
      const counterpartyUser = normalizeHandle(item.direction === 'sent' ? t.recipientUsername : t.senderUsername);
      const concept = String(t.concept || '').toLowerCase();
      const ref = String(t.referenceCode || '').toLowerCase();
      return (
        counterpartyName.includes(q) ||
        counterpartyUser.includes(q) ||
        concept.includes(q) ||
        ref.includes(q)
      );
    });
  }, [selectedUserTransfers, directionFilter, transferSearch]);

  const totalPlatformVolume = useMemo(() => {
    return transfers.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }, [transfers]);

  const handleSelectUser = (user: SearchableUserEntry) => {
    setSelectedUserKey(getUserUniqueKey(user));
    setDirectionFilter('all');
    setTransferSearch('');
  };

  const handleJumpToParty = (party: { id?: string; username?: string; name?: string }) => {
    const match = directoryUsers.find((u) => matchesUserParty(u, party));
    if (match) {
      handleSelectUser(match);
    }
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-transfers-page">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-[#fe2c55] text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Transferencias de Saldo
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Busca cualquier usuario de la plataforma para consultar todas las transferencias de saldo realizadas y recibidas en su Backoffice.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-4 px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Operaciones</p>
              <p className="text-sm font-black font-mono text-slate-900 tabular-nums">{transfers.length}</p>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Volumen Total</p>
              <p className="text-sm font-black font-mono text-rose-600 tabular-nums">{formatEuro(totalPlatformVolume)}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="custom-bg inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            id="btn-admin-transfers-refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Main 12-col Grid: Left User Search Directory + Right Selected User Transfer Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Buscador de Usuarios */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-rose-600" />
                <span>Buscador de Usuarios</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Selecciona una cuenta para ver sus envíos y cobros
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {filteredUsers.length}
            </span>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Buscar por nombre, @usuario o correo..."
              aria-label="Buscar usuario"
              id="input-admin-transfers-user-search"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition"
            />
            {userSearch && (
              <button
                type="button"
                onClick={() => setUserSearch('')}
                aria-label="Limpiar búsqueda"
                className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Scrollable User Directory */}
          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredUsers.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                <Search className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">Sin coincidencias</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Prueba con otro nombre, @usuario o correo electrónico.
                </p>
              </div>
            ) : (
              filteredUsers.map((u) => {
                const uKey = getUserUniqueKey(u);
                const isSelected = selectedUserKey === uKey;
                return (
                  <button
                    key={uKey}
                    type="button"
                    onClick={() => handleSelectUser(u)}
                    className={`custom-bg w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-rose-50/90 border-rose-300 shadow-xs'
                        : 'bg-white border-slate-100 hover:border-pink-200 hover:bg-pink-50/20'
                    }`}
                  >
                    <div className="relative shrink-0">
                      {u.avatar ? (
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-black flex items-center justify-center">
                          {(u.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={`text-xs font-extrabold truncate ${isSelected ? 'text-rose-900' : 'text-slate-900'}`}>
                          {u.name}
                        </p>
                        {u.role && (
                          <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                            {getRoleLabel(u.role)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate font-mono">
                        @{u.username}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {u.totalCount > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-600 font-mono">
                              <ArrowUpRight className="w-3 h-3" />
                              {u.sentCount}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 font-mono">
                              <ArrowDownLeft className="w-3 h-3" />
                              {u.receivedCount}
                            </span>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-400">Sin transferencias</span>
                        )}
                        {typeof u.balance === 'number' && (
                          <span className="ml-auto text-[10px] font-mono font-bold text-slate-600 tabular-nums">
                            {formatEuro(u.balance)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Transfers History for Selected User */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {!selectedUser ? (
            <div className="bg-white rounded-3xl border border-pink-100/90 p-8 sm:p-10 shadow-xs text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center">
                <Search className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Elige un usuario para auditar sus transferencias
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Usa el buscador de la izquierda para encontrar y seleccionar cualquier usuario. Aquí verás el detalle completo de todas las transferencias de saldo que realizó y las que recibió.
                </p>
              </div>

              {transfers.length > 0 && (
                <div className="pt-4 border-t border-slate-100 text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Actividad reciente en la plataforma
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Últimas {Math.min(5, transfers.length)} operaciones
                    </span>
                  </div>
                  <div className="space-y-2">
                    {transfers.slice(0, 5).map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-100 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleJumpToParty({ id: t.senderId, username: t.senderUsername, name: t.senderName })}
                            className="custom-bg font-extrabold text-slate-900 hover:text-rose-600 underline decoration-slate-300 underline-offset-2 cursor-pointer"
                          >
                            {t.senderName}
                          </button>
                          <span className="text-slate-400">→</span>
                          <button
                            type="button"
                            onClick={() => handleJumpToParty({ id: t.recipientId, username: t.recipientUsername, name: t.recipientName })}
                            className="custom-bg font-extrabold text-slate-900 hover:text-emerald-600 underline decoration-slate-300 underline-offset-2 cursor-pointer"
                          >
                            {t.recipientName}
                          </button>
                          <span className="text-[11px] text-slate-400 font-mono">({t.referenceCode})</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] text-slate-400">{formatDateTime(t.createdAt)}</span>
                          <span className="font-mono font-black text-slate-900 tabular-nums">
                            {formatEuro(t.amount)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Selected User Summary Card */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {selectedUser.avatar ? (
                      <img
                        src={selectedUser.avatar}
                        alt={selectedUser.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-rose-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-slate-900 text-white text-sm font-black flex items-center justify-center shrink-0">
                        {selectedUser.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                          {selectedUser.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-100">
                          <UserCheck className="w-3 h-3" />
                          {getRoleLabel(selectedUser.role)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono truncate">
                        @{selectedUser.username}
                        {selectedUser.email ? ` · ${selectedUser.email}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {typeof selectedUser.balance === 'number' && (
                      <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/70">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Wallet className="w-3 h-3 text-slate-400" />
                          Saldo Backoffice
                        </p>
                        <p className="text-sm font-black font-mono text-slate-900 tabular-nums">
                          {formatEuro(selectedUser.balance)}
                        </p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedUserKey('')}
                      className="custom-bg px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      Cambiar
                    </button>
                  </div>
                </div>

                {/* 3 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100">
                    <div className="flex items-center justify-between text-rose-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">Enviadas</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                    <p className="text-lg font-black font-mono text-rose-700 mt-1 tabular-nums">
                      {formatEuro(selectedUserStats.sentTotal)}
                    </p>
                    <p className="text-[11px] text-rose-600/80 font-semibold mt-0.5">
                      {selectedUserStats.sentCount} {selectedUserStats.sentCount === 1 ? 'transferencia hecha' : 'transferencias hechas'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <div className="flex items-center justify-between text-emerald-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">Recibidas</span>
                      <ArrowDownLeft className="w-4 h-4" />
                    </div>
                    <p className="text-lg font-black font-mono text-emerald-700 mt-1 tabular-nums">
                      {formatEuro(selectedUserStats.receivedTotal)}
                    </p>
                    <p className="text-[11px] text-emerald-600/80 font-semibold mt-0.5">
                      {selectedUserStats.receivedCount} {selectedUserStats.receivedCount === 1 ? 'transferencia recibida' : 'transferencias recibidas'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">Balance Neto</span>
                      <ArrowLeftRight className="w-4 h-4" />
                    </div>
                    <p
                      className={`text-lg font-black font-mono mt-1 tabular-nums ${
                        selectedUserStats.netFlow > 0
                          ? 'text-emerald-700'
                          : selectedUserStats.netFlow < 0
                            ? 'text-rose-700'
                            : 'text-slate-900'
                      }`}
                    >
                      {selectedUserStats.netFlow > 0 ? '+' : ''}
                      {formatEuro(selectedUserStats.netFlow)}
                    </p>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                      {selectedUserStats.totalOperations} {selectedUserStats.totalOperations === 1 ? 'movimiento total' : 'movimientos totales'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Filter Bar + Transfers Table/List */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Direction Tabs */}
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
                    {(
                      [
                        { id: 'all', label: `Todas (${selectedUserStats.totalOperations})` },
                        { id: 'sent', label: `Enviadas (${selectedUserStats.sentCount})` },
                        { id: 'received', label: `Recibidas (${selectedUserStats.receivedCount})` }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDirectionFilter(tab.id)}
                        className={`custom-bg px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          directionFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Filter inside selected user's transfers */}
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={transferSearch}
                      onChange={(e) => setTransferSearch(e.target.value)}
                      placeholder="Filtrar por usuario, ref. o concepto..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-rose-400 transition"
                    />
                  </div>
                </div>

                {visibleTransfers.length === 0 ? (
                  <div className="py-12 px-4 text-center rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 space-y-2">
                    <ArrowLeftRight className="w-7 h-7 text-slate-300 mx-auto" />
                    <p className="text-sm font-extrabold text-slate-700">
                      {selectedUserStats.totalOperations === 0
                        ? `${selectedUser.name} todavía no tiene transferencias registradas`
                        : 'No hay transferencias que coincidan con este filtro'}
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      {selectedUserStats.totalOperations === 0
                        ? 'Cuando este usuario envíe o reciba saldo desde la sección Transferir Saldo, cada movimiento aparecerá aquí automáticamente.'
                        : 'Prueba cambiando la pestaña de dirección o borrando el texto de búsqueda.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {visibleTransfers.map(({ record, direction }) => {
                      const isSent = direction === 'sent';
                      const counterparty = isSent
                        ? {
                            id: record.recipientId,
                            name: record.recipientName,
                            username: record.recipientUsername,
                            avatar: record.recipientAvatar
                          }
                        : {
                            id: record.senderId,
                            name: record.senderName,
                            username: record.senderUsername,
                            avatar: record.senderAvatar
                          };

                      return (
                        <div
                          key={`${record.id}-${direction}`}
                          className="p-4 rounded-2xl border border-slate-100 hover:border-pink-200/80 bg-slate-50/40 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                                isSent
                                  ? 'bg-rose-50 text-rose-600 border-rose-100'
                                  : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                              }`}
                            >
                              {isSent ? (
                                <ArrowUpRight className="w-5 h-5" />
                              ) : (
                                <ArrowDownLeft className="w-5 h-5" />
                              )}
                            </span>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                    isSent
                                      ? 'bg-rose-100/80 text-rose-700'
                                      : 'bg-emerald-100/80 text-emerald-700'
                                  }`}
                                >
                                  {isSent ? 'Transferencia enviada' : 'Transferencia recibida'}
                                </span>
                                <span className="text-[11px] font-mono text-slate-400">
                                  {record.referenceCode}
                                </span>
                              </div>

                              <div className="text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
                                <span className="text-slate-500">
                                  {isSent ? 'Destinatario:' : 'Remitente:'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleJumpToParty(counterparty)}
                                  className="custom-bg font-extrabold text-slate-900 hover:text-rose-600 underline decoration-slate-300 underline-offset-2 cursor-pointer"
                                  title="Ver transferencias de este usuario"
                                >
                                  {counterparty.name}
                                </button>
                                <span className="text-slate-400 font-mono text-[11px]">
                                  @{normalizeHandle(counterparty.username)}
                                </span>
                              </div>

                              {record.concept && (
                                <p className="text-[11px] text-slate-500 leading-snug">
                                  Concepto: <span className="text-slate-700 font-medium">{record.concept}</span>
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDateTime(record.createdAt)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Completada
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="sm:text-right shrink-0 pl-13 sm:pl-0">
                            <p
                              className={`text-base font-black font-mono tabular-nums ${
                                isSent ? 'text-rose-600' : 'text-emerald-600'
                              }`}
                            >
                              {isSent ? '-' : '+'}
                              {formatEuro(record.amount)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

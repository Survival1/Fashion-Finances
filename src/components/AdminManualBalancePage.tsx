/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Search,
  PlusCircle,
  MinusCircle,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  History,
  RefreshCw,
  ArrowRight,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Coins,
  Trash2,
  X,
  ChevronDown
} from 'lucide-react';

export interface ManualBalanceAdjustmentItem {
  id: string;
  userId: string;
  userName: string;
  username: string;
  userAvatar?: string;
  userRole: string;
  operation: 'add' | 'subtract' | 'set';
  amount: number;
  delta: number;
  previousBalance: number;
  newBalance: number;
  reason: string;
  reference?: string;
  adminUser: string;
  adminRole: string;
  timestamp: string;
}

export interface ManualBalanceUserItem {
  id: string;
  name: string;
  username: string;
  email?: string;
  role?: string;
  status?: string;
  balance?: number;
  avatar?: string;
  verified?: boolean;
}

interface AdminManualBalancePageProps {
  users: ManualBalanceUserItem[];
  adjustments: ManualBalanceAdjustmentItem[];
  stats: {
    totalAdjustments: number;
    totalCredited: number;
    totalDebited: number;
  };
  isLoading: boolean;
  canEditPayments: boolean;
  onRefresh: () => void;
  onApplyBalance: (payload: {
    userId: string;
    operation: 'add' | 'subtract' | 'set';
    amount: number;
    reason: string;
    reference?: string;
  }) => Promise<{ ok: boolean; error?: string; newBalance?: number }>;
}

const PRESET_AMOUNTS = [10, 50, 100, 250, 500, 1000, 5000];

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

export default function AdminManualBalancePage({
  users,
  adjustments,
  stats,
  isLoading,
  canEditPayments,
  onRefresh,
  onApplyBalance
}: AdminManualBalancePageProps) {
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [operation, setOperation] = useState<'add' | 'subtract' | 'set'>('add');
  const [amountInput, setAmountInput] = useState<string>('100');
  const [reason, setReason] = useState<string>('');
  const [reference, setReference] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [historySearch, setHistorySearch] = useState<string>('');

  // In-app Delete Balance Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [deleteTargetUserId, setDeleteTargetUserId] = useState<string>('');
  const [deleteUserSearch, setDeleteUserSearch] = useState<string>('');
  const [deleteUserListOpen, setDeleteUserListOpen] = useState<boolean>(false);
  const [deleteMode, setDeleteMode] = useState<'all' | 'partial'>('all');
  const [deletePartialAmount, setDeletePartialAmount] = useState<string>('');
  const [deleteReason, setDeleteReason] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingBalance, setIsDeletingBalance] = useState<boolean>(false);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const sorted = [...users].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));
    if (!q) return sorted;
    return sorted.filter((u) => {
      const name = String(u.name || '').toLowerCase();
      const username = String(u.username || '').toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const role = String(u.role || '').toLowerCase();
      return name.includes(q) || username.includes(q) || email.includes(q) || role.includes(q);
    });
  }, [users, userSearch]);

  const usersWithPositiveBalance = useMemo(() => {
    return [...users]
      .filter((u) => Number(u.balance || 0) > 0)
      .sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));
  }, [users]);

  const filteredDeleteUsers = useMemo(() => {
    const q = deleteUserSearch.trim().toLowerCase();
    if (!q) return usersWithPositiveBalance;
    return [...users]
      .filter((u) => {
        const name = String(u.name || '').toLowerCase();
        const username = String(u.username || '').toLowerCase();
        const email = String(u.email || '').toLowerCase();
        const role = String(u.role || '').toLowerCase();
        return name.includes(q) || username.includes(q) || email.includes(q) || role.includes(q);
      })
      .sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));
  }, [users, usersWithPositiveBalance, deleteUserSearch]);

  const selectedUser = useMemo(() => {
    if (!selectedUserId) return null;
    return users.find((u) => u.id === selectedUserId) || null;
  }, [users, selectedUserId]);

  const deleteTargetUser = useMemo(() => {
    if (!deleteTargetUserId) return null;
    return users.find((u) => u.id === deleteTargetUserId) || null;
  }, [users, deleteTargetUserId]);

  const deleteTargetBalance = useMemo(() => {
    return Math.round(Number(deleteTargetUser?.balance || 0) * 100) / 100;
  }, [deleteTargetUser]);

  const parsedDeletePartial = useMemo(() => {
    const normalized = deletePartialAmount.replace(',', '.').trim();
    if (!normalized) return NaN;
    return Math.round(Number(normalized) * 100) / 100;
  }, [deletePartialAmount]);

  const effectiveDeleteAmount = useMemo(() => {
    if (!deleteTargetUser) return 0;
    if (deleteMode === 'all') return deleteTargetBalance;
    return Number.isFinite(parsedDeletePartial) ? parsedDeletePartial : 0;
  }, [deleteTargetUser, deleteMode, deleteTargetBalance, parsedDeletePartial]);

  const deletePreviewAfter = useMemo(() => {
    if (!deleteTargetUser) return null;
    if (deleteMode === 'all') return 0;
    if (!Number.isFinite(parsedDeletePartial)) return null;
    return Math.round((deleteTargetBalance - parsedDeletePartial) * 100) / 100;
  }, [deleteTargetUser, deleteMode, deleteTargetBalance, parsedDeletePartial]);

  const isDeleteModalValid = useMemo(() => {
    if (!deleteTargetUser || deleteTargetBalance <= 0) return false;
    if (deleteMode === 'all') return true;
    return (
      Number.isFinite(parsedDeletePartial) &&
      parsedDeletePartial > 0 &&
      parsedDeletePartial <= deleteTargetBalance &&
      parsedDeletePartial <= 10_000_000
    );
  }, [deleteTargetUser, deleteTargetBalance, deleteMode, parsedDeletePartial]);

  const parsedAmount = useMemo(() => {
    const normalized = amountInput.replace(',', '.').trim();
    if (!normalized) return NaN;
    return Number(normalized);
  }, [amountInput]);

  const previewNewBalance = useMemo(() => {
    if (!selectedUser || !Number.isFinite(parsedAmount)) return null;
    const current = Math.round(Number(selectedUser.balance || 0) * 100) / 100;
    const amt = Math.round(parsedAmount * 100) / 100;
    if (operation === 'add') return Math.round((current + amt) * 100) / 100;
    if (operation === 'subtract') return Math.round((current - amt) * 100) / 100;
    return amt;
  }, [selectedUser, parsedAmount, operation]);

  const isAmountValid = useMemo(() => {
    if (!Number.isFinite(parsedAmount)) return false;
    if (operation === 'set') return parsedAmount >= 0 && parsedAmount <= 100_000_000;
    if (operation === 'subtract') {
      return parsedAmount > 0 && parsedAmount <= 10_000_000 && previewNewBalance !== null && previewNewBalance >= 0;
    }
    return parsedAmount > 0 && parsedAmount <= 10_000_000;
  }, [parsedAmount, operation, previewNewBalance]);

  const totalPlatformBalances = useMemo(() => {
    return users.reduce((sum, u) => sum + Number(u.balance || 0), 0);
  }, [users]);

  const usersWithBalanceCount = useMemo(() => {
    return users.filter((u) => Number(u.balance || 0) > 0).length;
  }, [users]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return adjustments;
    return adjustments.filter((item) => {
      return (
        item.userName.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q) ||
        (item.reference || '').toLowerCase().includes(q) ||
        item.adminUser.toLowerCase().includes(q)
      );
    });
  }, [adjustments, historySearch]);

  const openDeleteBalanceModal = (targetUser?: ManualBalanceUserItem | null) => {
    if (!canEditPayments) return;
    const fallbackUser =
      (targetUser && Number(targetUser.balance || 0) > 0 ? targetUser : null) ||
      (selectedUser && Number(selectedUser.balance || 0) > 0 ? selectedUser : null) ||
      usersWithPositiveBalance[0] ||
      null;

    setDeleteTargetUserId(fallbackUser?.id || '');
    setDeleteUserSearch('');
    setDeleteUserListOpen(false);
    setDeleteMode('all');
    setDeletePartialAmount('');
    setDeleteReason('');
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDeleteBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTargetUser || !isDeleteModalValid || isDeletingBalance || !canEditPayments) return;

    setDeleteError(null);
    setIsDeletingBalance(true);
    try {
      const wipingAll = deleteMode === 'all' || deletePreviewAfter === 0;
      const useSetZero = wipingAll && deleteTargetBalance > 10_000_000;
      const result = await onApplyBalance({
        userId: deleteTargetUser.id,
        operation: useSetZero ? 'set' : 'subtract',
        amount: useSetZero ? 0 : Math.round(effectiveDeleteAmount * 100) / 100,
        reason:
          deleteReason.trim() ||
          (wipingAll
            ? 'Eliminación total de saldo por administración'
            : 'Eliminación manual de saldo por administración')
      });

      if (result.ok) {
        setSelectedUserId(deleteTargetUser.id);
        setFeedback({
          type: 'success',
          text: wipingAll
            ? `Saldo eliminado por completo para ${deleteTargetUser.name} (@${deleteTargetUser.username}). Nuevo saldo: ${formatEuro(result.newBalance ?? 0)}.`
            : `Se eliminaron ${formatEuro(effectiveDeleteAmount)} de la cuenta de ${deleteTargetUser.name} (@${deleteTargetUser.username}). Nuevo saldo: ${formatEuro(result.newBalance ?? deletePreviewAfter ?? 0)}.`
        });
        setDeleteModalOpen(false);
      } else {
        setDeleteError(result.error || 'No se pudo eliminar el saldo del usuario.');
      }
    } catch {
      setDeleteError('Error de conexión al intentar eliminar el saldo.');
    } finally {
      setIsDeletingBalance(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !isAmountValid || isSubmitting || !canEditPayments) return;

    setFeedback(null);
    setIsSubmitting(true);
    try {
      const result = await onApplyBalance({
        userId: selectedUser.id,
        operation,
        amount: Math.round(parsedAmount * 100) / 100,
        reason: reason.trim() || (
          operation === 'add'
            ? 'Recarga manual de saldo por administración'
            : operation === 'subtract'
              ? previewNewBalance === 0
                ? 'Eliminación total de saldo por administración'
                : 'Eliminación manual de saldo por administración'
              : 'Ajuste manual de saldo por administración'
        ),
        reference: reference.trim() || undefined
      });

      if (result.ok) {
        setFeedback({
          type: 'success',
          text: `Saldo actualizado para ${selectedUser.name} (@${selectedUser.username}). Nuevo saldo: ${formatEuro(result.newBalance ?? previewNewBalance ?? 0)}.`
        });
        setReason('');
        setReference('');
      } else {
        setFeedback({
          type: 'error',
          text: result.error || 'No se pudo actualizar el saldo del usuario.'
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Error de conexión al intentar actualizar el saldo.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-white via-[#FFF5F9] to-[#FCE7F3]/70 rounded-3xl border border-pink-200/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#ec4899] to-[#be185d] text-white flex items-center justify-center shadow-md shadow-pink-500/20 shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#be185d] font-mono block">
              TESORERÍA Y SALDOS • CONTROL ADMINISTRATIVO
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900 tracking-tight m-0">
              Añadir y Eliminar Saldo a Usuarios
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed m-0">
              Busca cualquier usuario registrado, añade, descuenta o elimina saldo de su cuenta y registra el movimiento de forma auditable e inmediata.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openDeleteBalanceModal(selectedUser)}
            disabled={!canEditPayments || usersWithPositiveBalance.length === 0}
            className={`custom-bg inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition shadow-2xs ${
              canEditPayments && usersWithPositiveBalance.length > 0
                ? 'bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-red-600 text-white border border-rose-600 cursor-pointer shadow-rose-500/20'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Eliminar saldo</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="custom-bg inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#831843] border border-pink-200 text-xs font-black transition cursor-pointer shrink-0 shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar datos</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono block">
            Recargado / Eliminado
          </span>
          <strong className="text-lg sm:text-xl font-black font-mono text-emerald-600 block mt-1">
            +{formatEuro(stats.totalCredited)}
          </strong>
          <span className="text-[11px] font-mono font-bold text-rose-600 block">
            Eliminado: -{formatEuro(stats.totalDebited)}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono block">
            Operaciones Registradas
          </span>
          <strong className="text-lg sm:text-xl font-black font-mono text-slate-900 block mt-1">
            {stats.totalAdjustments}
          </strong>
          <span className="text-[11px] text-slate-500">Movimientos con auditoría</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono block">
            Usuarios con Saldo
          </span>
          <strong className="text-lg sm:text-xl font-black font-mono text-[#be185d] block mt-1">
            {usersWithBalanceCount} / {users.length}
          </strong>
          <span className="text-[11px] text-slate-500">Cuentas activas con fondos</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono block">
            Saldo Total en Cuentas
          </span>
          <strong className="text-lg sm:text-xl font-black font-mono text-slate-900 block mt-1">
            {formatEuro(totalPlatformBalances)}
          </strong>
          <span className="text-[11px] text-slate-500">Suma global de wallets</span>
        </div>
      </div>

      {/* Main Two-Column Interactive Area */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: User Directory Picker */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-pink-100 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 m-0">
              <UserCheck className="w-4 h-4 text-[#db2777]" />
              <span>1. Seleccionar Usuario</span>
            </h3>
            <span className="text-[11px] font-mono font-bold text-[#be185d] bg-pink-50 px-2.5 py-0.5 rounded-full border border-pink-200">
              {filteredUsers.length} usuarios
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Buscar por nombre, @usuario o email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100 transition"
            />
          </div>

          <div className="max-h-[430px] overflow-y-auto space-y-2 pr-1">
            {filteredUsers.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No se encontraron usuarios con ese criterio.
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = u.id === selectedUserId;
                const userBalance = Number(u.balance || 0);
                return (
                  <div
                    key={u.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setFeedback(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedUserId(u.id);
                        setFeedback(null);
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 p-3 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#FFF0F6] to-[#FCE7F3] border-[#ec4899] shadow-sm ring-2 ring-pink-200/70'
                        : 'bg-white hover:bg-[#FFF9FB] border-slate-200/80 hover:border-pink-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {u.avatar ? (
                        <img
                          src={u.avatar}
                          alt={u.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-pink-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#ec4899] to-[#be185d] text-white flex items-center justify-center text-xs font-black shrink-0">
                          {(u.name || u.username || 'U').substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-slate-900 truncate">{u.name}</span>
                          <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-pink-50 text-[#be185d] border border-pink-200/70 shrink-0">
                            {getRoleLabel(u.role)}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono block truncate">
                          @{u.username}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span className="text-[9.5px] font-bold uppercase text-slate-400 block font-mono">
                          Saldo
                        </span>
                        <strong className="text-xs font-black font-mono text-slate-900">
                          {formatEuro(userBalance)}
                        </strong>
                      </div>

                      {canEditPayments && userBalance > 0 && (
                        <button
                          type="button"
                          title={`Eliminar saldo de ${u.name}`}
                          aria-label={`Eliminar saldo de ${u.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openDeleteBalanceModal(u);
                          }}
                          className="custom-bg p-2 rounded-xl bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-500 transition cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Manual Balance Form */}
        <div className="xl:col-span-7 bg-white rounded-3xl border border-pink-100 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 m-0">
              <Coins className="w-4 h-4 text-[#db2777]" />
              <span>2. Configurar Recarga o Eliminación de Saldo</span>
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3 h-3" />
              Auditoría Activa
            </span>
          </div>

          {!canEditPayments && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Tu rol actual no tiene permisos de edición en <strong>Pagos y Transacciones</strong>. Cambia a Superadministrador o Supervisor Financiero para añadir o eliminar saldos manualmente.
              </span>
            </div>
          )}

          {!selectedUser ? (
            <div className="py-14 px-6 rounded-2xl border-2 border-dashed border-pink-200 bg-[#FFF9FB] text-center space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-pink-100 text-[#db2777] flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-slate-800 m-0">
                Selecciona un usuario de la lista de la izquierda
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto m-0">
                Podrás añadirle, descontarle o eliminarle saldo en euros al instante y dejar registrado el motivo de la operación.
              </p>
              {canEditPayments && usersWithPositiveBalance.length > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => openDeleteBalanceModal(null)}
                    className="custom-bg inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-500 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-500 text-xs font-black transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar saldo de una cuenta</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Selected user summary pill */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF5F9] via-white to-[#FCE7F3]/60 border border-pink-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedUser.avatar ? (
                    <img
                      src={selectedUser.avatar}
                      alt={selectedUser.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover border-2 border-pink-300 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#ec4899] to-[#be185d] text-white flex items-center justify-center font-black text-sm shrink-0">
                      {(selectedUser.name || 'U').substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-900 m-0 truncate">{selectedUser.name}</p>
                    <p className="text-xs text-slate-500 font-mono m-0 truncate">
                      @{selectedUser.username} {selectedUser.email ? `· ${selectedUser.email}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] font-black uppercase text-[#be185d] font-mono block">
                      Saldo Actual
                    </span>
                    <strong className="text-lg font-black font-mono text-slate-900">
                      {formatEuro(Number(selectedUser.balance || 0))}
                    </strong>
                  </div>

                  {canEditPayments && Number(selectedUser.balance || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => openDeleteBalanceModal(selectedUser)}
                      className="custom-bg inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-500 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-500 text-[11px] font-black transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Vaciar (0 €)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Operation selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                  Tipo de operación
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setOperation('add')}
                    className={`custom-bg flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      operation === 'add'
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40'
                    }`}
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>Añadir Saldo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOperation('subtract')}
                    className={`custom-bg flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      operation === 'subtract'
                        ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:bg-rose-50/40'
                    }`}
                  >
                    <MinusCircle className="w-4 h-4 shrink-0" />
                    <span>Eliminar Saldo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOperation('set')}
                    className={`custom-bg flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      operation === 'set'
                        ? 'bg-gradient-to-r from-[#ec4899] to-[#be185d] text-white border-[#be185d] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-pink-300 hover:bg-pink-50/40'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span>Fijar Saldo</span>
                  </button>
                </div>
              </div>

              {/* Quick preset buttons */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                  Importes rápidos (EUR)
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_AMOUNTS.map((preset) => {
                    const isActive = Number(amountInput) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountInput(String(preset))}
                        className={`custom-bg px-3 py-1.5 rounded-xl text-xs font-black font-mono border transition cursor-pointer ${
                          isActive
                            ? operation === 'subtract'
                              ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white border-rose-600 shadow-xs'
                              : 'bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white border-[#db2777] shadow-xs'
                            : 'bg-[#FFF9FB] text-[#831843] border-pink-200 hover:bg-pink-100/70'
                        }`}
                      >
                        {operation === 'subtract' ? '-' : operation === 'add' ? '+' : ''}
                        {preset.toLocaleString('es-ES')} €
                      </button>
                    );
                  })}

                  {operation === 'subtract' && Number(selectedUser.balance || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmountInput(String(Math.round(Number(selectedUser.balance || 0) * 100) / 100))}
                      className="custom-bg px-3 py-1.5 rounded-xl text-xs font-black font-mono border bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-500 hover:text-white transition cursor-pointer"
                    >
                      Todo ({formatEuro(Number(selectedUser.balance || 0))})
                    </button>
                  )}
                </div>
              </div>

              {/* Amount & Reference inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                    Importe en Euros (€) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min={operation === 'set' ? '0' : '0.01'}
                      max={operation === 'set' ? '100000000' : '10000000'}
                      required
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="Ej. 100.00"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl bg-[#FFF9FB] border border-pink-200 text-sm font-black font-mono text-slate-900 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-[#be185d] pointer-events-none">
                      €
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                    Referencia (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Ej. SEPA-2026-0041"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100"
                  />
                </div>
              </div>

              {/* Reason input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                  Motivo / Concepto para auditoría
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ej. Ingreso verificado, devolución, corrección o eliminación de saldo"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-pink-100"
                />
              </div>

              {/* Before -> After Live Preview */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-center sm:text-left">
                  <span className="text-[10px] font-bold uppercase text-slate-400 font-mono block">
                    Saldo Actual
                  </span>
                  <strong className="text-base font-black font-mono text-slate-700">
                    {formatEuro(Number(selectedUser.balance || 0))}
                  </strong>
                </div>

                <ArrowRight className="w-5 h-5 text-[#db2777] rotate-90 sm:rotate-0 shrink-0" />

                <div className="text-center sm:text-right">
                  <span className="text-[10px] font-bold uppercase text-[#be185d] font-mono block">
                    Nuevo Saldo Resultante
                  </span>
                  <strong
                    className={`text-lg font-black font-mono ${
                      previewNewBalance !== null && previewNewBalance < 0
                        ? 'text-rose-600'
                        : operation === 'subtract'
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {previewNewBalance !== null ? formatEuro(previewNewBalance) : '---'}
                  </strong>
                </div>
              </div>

              {previewNewBalance !== null && previewNewBalance < 0 && (
                <p className="text-xs font-bold text-rose-600 m-0 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>El saldo resultante no puede ser inferior a 0,00 €.</span>
                </p>
              )}

              {feedback && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  disabled={!canEditPayments || !isAmountValid || isSubmitting}
                  className={`custom-bg flex-1 py-3.5 px-6 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-md ${
                    canEditPayments && isAmountValid && !isSubmitting
                      ? operation === 'subtract'
                        ? 'bg-gradient-to-r from-rose-500 via-rose-600 to-red-600 text-white hover:brightness-105 active:scale-[0.99] cursor-pointer shadow-rose-500/25'
                        : 'bg-gradient-to-r from-[#ec4899] via-[#db2777] to-[#be185d] text-white hover:brightness-105 active:scale-[0.99] cursor-pointer shadow-pink-500/25'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  {operation === 'subtract' ? <Trash2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  <span>
                    {isSubmitting
                      ? 'Aplicando cambio...'
                      : operation === 'add'
                        ? `Añadir ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''} a ${selectedUser.name}`
                        : operation === 'subtract'
                          ? `Eliminar ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''} de ${selectedUser.name}`
                          : `Fijar saldo en ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''}`}
                  </span>
                </button>

                {canEditPayments && Number(selectedUser.balance || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => openDeleteBalanceModal(selectedUser)}
                    className="custom-bg py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-500 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar todo</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-3xl border border-pink-100 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#db2777]" />
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider m-0">
              Historial de Recargas y Eliminaciones de Saldo ({filteredHistory.length})
            </h3>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Filtrar historial..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#ec4899]"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-pink-100 rounded-2xl">
            Todavía no se han registrado recargas, eliminaciones o ajustes manuales de saldo.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-pink-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FFF5F9] border-b border-pink-100 text-[#831843] text-[10.5px] uppercase font-black tracking-wider">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Operación</th>
                  <th className="py-3 px-4 text-right">Saldo Anterior</th>
                  <th className="py-3 px-4 text-right">Cambio</th>
                  <th className="py-3 px-4 text-right">Nuevo Saldo</th>
                  <th className="py-3 px-4">Motivo / Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-50">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FFF9FB] transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(item.timestamp)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-black text-slate-900 block">{item.userName}</span>
                      <span className="text-[10.5px] font-mono text-slate-500">@{item.username}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                          item.operation === 'add'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.operation === 'subtract'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-pink-50 text-[#be185d] border-pink-200'
                        }`}
                      >
                        {item.operation === 'add'
                          ? 'Añadido'
                          : item.operation === 'subtract'
                            ? 'Eliminado'
                            : 'Fijado'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                      {formatEuro(item.previousBalance)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-black whitespace-nowrap ${
                        item.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {item.delta >= 0 ? '+' : ''}
                      {formatEuro(item.delta)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                      {formatEuro(item.newBalance)}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <span className="text-slate-700 block leading-snug">{item.reason}</span>
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        Por {item.adminUser} ({item.adminRole})
                        {item.reference ? ` · Ref: ${item.reference}` : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* In-App Confirmation Modal: Eliminar Saldo */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-balance-modal-title"
          onClick={() => {
            if (!isDeletingBalance) setDeleteModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-rose-200 shadow-2xl text-left animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-50 via-[#FFF5F9] to-white px-6 py-4 border-b border-rose-100 flex items-center justify-between gap-3 sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 to-red-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="delete-balance-modal-title"
                    className="text-base font-black text-slate-900 m-0"
                  >
                    Eliminar Saldo de Cuenta
                  </h3>
                  <p className="text-[11px] text-slate-500 m-0">
                    Acción inmediata con registro automático en auditoría financiera.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingBalance}
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Cerrar"
                className="custom-bg p-2 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteBalance} className="p-6 space-y-4">
              {/* Searchable Target User Picker */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                  Cuenta de usuario *
                </label>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={deleteUserSearch}
                    onFocus={() => setDeleteUserListOpen(true)}
                    onChange={(e) => {
                      setDeleteUserSearch(e.target.value);
                      setDeleteUserListOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const firstMatch = filteredDeleteUsers.find((u) => Number(u.balance || 0) > 0);
                        if (firstMatch) {
                          setDeleteTargetUserId(firstMatch.id);
                          setDeleteUserSearch('');
                          setDeleteUserListOpen(false);
                          setDeletePartialAmount('');
                          setDeleteError(null);
                        }
                      }
                    }}
                    placeholder="Escribe el nombre, @usuario o email..."
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition"
                  />
                  {deleteUserSearch ? (
                    <button
                      type="button"
                      aria-label="Limpiar búsqueda"
                      onClick={() => setDeleteUserSearch('')}
                      className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-transparent hover:bg-rose-50 text-slate-400 hover:text-rose-600 border-0 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Mostrar lista de usuarios"
                      onClick={() => setDeleteUserListOpen((prev) => !prev)}
                      className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-transparent hover:bg-rose-50 text-slate-400 hover:text-rose-600 border-0 transition cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${deleteUserListOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  )}
                </div>

                {/* Live Filtered Results Dropdown */}
                {(deleteUserListOpen || deleteUserSearch.trim().length > 0) && (
                  <div className="max-h-44 overflow-y-auto rounded-2xl border border-pink-200 bg-white divide-y divide-pink-50 shadow-sm">
                    {filteredDeleteUsers.length === 0 ? (
                      <div className="py-5 px-4 text-center text-xs text-slate-400">
                        No se encontraron usuarios con ese nombre.
                      </div>
                    ) : (
                      filteredDeleteUsers.map((u) => {
                        const bal = Number(u.balance || 0);
                        const hasFunds = bal > 0;
                        const isPicked = u.id === deleteTargetUserId;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            disabled={!hasFunds}
                            onClick={() => {
                              if (!hasFunds) return;
                              setDeleteTargetUserId(u.id);
                              setDeleteUserSearch('');
                              setDeleteUserListOpen(false);
                              setDeletePartialAmount('');
                              setDeleteError(null);
                            }}
                            className={`custom-bg w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition ${
                              !hasFunds
                                ? 'bg-slate-50/70 opacity-60 cursor-not-allowed'
                                : isPicked
                                  ? 'bg-[#FFF0F6] cursor-pointer'
                                  : 'bg-white hover:bg-[#FFF9FB] cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {u.avatar ? (
                                <img
                                  src={u.avatar}
                                  alt={u.name}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-full object-cover border border-pink-200 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#ec4899] to-[#be185d] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                                  {(u.name || u.username || 'U').substring(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-black text-slate-900 truncate">{u.name}</span>
                                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-pink-50 text-[#be185d] border border-pink-200/70 shrink-0">
                                    {getRoleLabel(u.role)}
                                  </span>
                                </div>
                                <span className="text-[10.5px] text-slate-500 font-mono block truncate">
                                  @{u.username}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`text-xs font-black font-mono shrink-0 ${
                                hasFunds ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {hasFunds ? formatEuro(bal) : 'Sin saldo'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Currently Selected User Pill */}
                {deleteTargetUser && (
                  <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#FFF5F9] border border-pink-200/90">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {deleteTargetUser.avatar ? (
                        <img
                          src={deleteTargetUser.avatar}
                          alt={deleteTargetUser.name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-pink-300 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#ec4899] to-[#be185d] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                          {(deleteTargetUser.name || 'U').substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-900 block truncate">
                          {deleteTargetUser.name}
                        </span>
                        <span className="text-[10.5px] font-mono text-slate-500 block truncate">
                          @{deleteTargetUser.username}
                        </span>
                      </div>
                    </div>
                    <strong className="text-xs font-black font-mono text-[#be185d] shrink-0">
                      {formatEuro(deleteTargetBalance)}
                    </strong>
                  </div>
                )}
              </div>

              {deleteTargetUser && (
                <>
                  {/* Mode Selector */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteMode('all');
                        setDeleteError(null);
                      }}
                      className={`custom-bg py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                        deleteMode === 'all'
                          ? 'bg-gradient-to-r from-rose-500 to-red-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                      }`}
                    >
                      Eliminar todo (0,00 €)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteMode('partial');
                        setDeleteError(null);
                      }}
                      className={`custom-bg py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                        deleteMode === 'partial'
                          ? 'bg-gradient-to-r from-rose-500 to-red-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                      }`}
                    >
                      Importe específico
                    </button>
                  </div>

                  {deleteMode === 'partial' && (
                    <div className="space-y-2">
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                        Importe a eliminar (€) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={Math.min(deleteTargetBalance, 10_000_000)}
                          required
                          value={deletePartialAmount}
                          onChange={(e) => {
                            setDeletePartialAmount(e.target.value);
                            setDeleteError(null);
                          }}
                          placeholder={`Máx. ${deleteTargetBalance.toFixed(2)}`}
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-[#FFF9FB] border border-rose-200 text-sm font-black font-mono text-slate-900 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-rose-600 pointer-events-none">
                          €
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[0.25, 0.5, 0.75, 1].map((pct) => {
                          const val = Math.round(deleteTargetBalance * pct * 100) / 100;
                          if (val <= 0) return null;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => setDeletePartialAmount(String(val))}
                              className="custom-bg px-2.5 py-1 rounded-lg text-[11px] font-black font-mono bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
                            >
                              {Math.round(pct * 100)}% ({formatEuro(val)})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Reason */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                      Motivo de la eliminación (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder="Ej. Corrección de abono, reembolso o regularización de saldo"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  {/* Preview */}
                  <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 font-mono block">
                        Saldo Actual
                      </span>
                      <strong className="text-sm font-black font-mono text-slate-800">
                        {formatEuro(deleteTargetBalance)}
                      </strong>
                    </div>
                    <ArrowRight className="w-4 h-4 text-rose-500 shrink-0" />
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-rose-600 font-mono block">
                        Saldo Restante
                      </span>
                      <strong className="text-base font-black font-mono text-rose-700">
                        {deletePreviewAfter !== null && deletePreviewAfter >= 0
                          ? formatEuro(deletePreviewAfter)
                          : '---'}
                      </strong>
                    </div>
                  </div>
                </>
              )}

              {deleteError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeletingBalance}
                  onClick={() => setDeleteModalOpen(false)}
                  className="custom-bg px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-black transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!isDeleteModalValid || isDeletingBalance}
                  className={`custom-bg inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition shadow-sm ${
                    isDeleteModalValid && !isDeletingBalance
                      ? 'bg-gradient-to-r from-rose-500 to-red-600 hover:brightness-105 text-white cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {isDeletingBalance
                      ? 'Eliminando...'
                      : deleteMode === 'all'
                        ? `Eliminar ${formatEuro(deleteTargetBalance)}`
                        : `Eliminar ${Number.isFinite(parsedDeletePartial) ? formatEuro(parsedDeletePartial) : 'saldo'}`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

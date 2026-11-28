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
  Coins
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

  const selectedUser = useMemo(() => {
    if (!selectedUserId) return null;
    return users.find((u) => u.id === selectedUserId) || null;
  }, [users, selectedUserId]);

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
              ? 'Deducción manual de saldo por administración'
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
              Añadir Saldo Manual a Usuarios
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed m-0">
              Busca cualquier usuario registrado, selecciona el importe a acreditar o ajustar y registra el movimiento de forma auditable e inmediata.
            </p>
          </div>
        </div>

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

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-pink-100 p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono block">
            Recargado Manualmente
          </span>
          <strong className="text-lg sm:text-xl font-black font-mono text-emerald-600 block mt-1">
            +{formatEuro(stats.totalCredited)}
          </strong>
          <span className="text-[11px] text-slate-500">Créditos aplicados por admin</span>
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
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setFeedback(null);
                    }}
                    className={`custom-bg w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#FFF0F6] to-[#FCE7F3] border-[#ec4899] shadow-sm ring-2 ring-pink-200/70'
                        : 'bg-white hover:bg-[#FFF9FB] border-slate-150 hover:border-pink-200'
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

                    <div className="text-right shrink-0">
                      <span className="text-[9.5px] font-bold uppercase text-slate-400 block font-mono">
                        Saldo
                      </span>
                      <strong className="text-xs font-black font-mono text-slate-900">
                        {formatEuro(Number(u.balance || 0))}
                      </strong>
                    </div>
                  </button>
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
              <span>2. Configurar Recarga o Ajuste de Saldo</span>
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
                Tu rol actual no tiene permisos de edición en <strong>Pagos y Transacciones</strong>. Cambia a Superadministrador o Supervisor Financiero para aplicar saldos manualmente.
              </span>
            </div>
          )}

          {!selectedUser ? (
            <div className="py-14 px-6 rounded-2xl border-2 border-dashed border-pink-200 bg-[#FFF9FB] text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-pink-100 text-[#db2777] flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-slate-800 m-0">
                Selecciona un usuario de la lista de la izquierda
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto m-0">
                Podrás añadirle saldo en euros al instante, elegir montos rápidos y dejar registrado el motivo de la operación.
              </p>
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
                <div className="text-right">
                  <span className="text-[10px] font-black uppercase text-[#be185d] font-mono block">
                    Saldo Actual
                  </span>
                  <strong className="text-lg font-black font-mono text-slate-900">
                    {formatEuro(Number(selectedUser.balance || 0))}
                  </strong>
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
                    <span>Descontar</span>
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
                            ? 'bg-gradient-to-r from-[#ec4899] to-[#db2777] text-white border-[#db2777] shadow-xs'
                            : 'bg-[#FFF9FB] text-[#831843] border-pink-200 hover:bg-pink-100/70'
                        }`}
                      >
                        {operation === 'subtract' ? '-' : operation === 'add' ? '+' : ''}
                        {preset.toLocaleString('es-ES')} €
                      </button>
                    );
                  })}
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
                  placeholder="Ej. Ingreso verificado manualmente, bono promocional o ajuste de wallet"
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

              <button
                type="submit"
                disabled={!canEditPayments || !isAmountValid || isSubmitting}
                className={`custom-bg w-full py-3.5 px-6 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-md ${
                  canEditPayments && isAmountValid && !isSubmitting
                    ? 'bg-gradient-to-r from-[#ec4899] via-[#db2777] to-[#be185d] text-white hover:brightness-105 active:scale-[0.99] cursor-pointer shadow-pink-500/25'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Aplicando saldo...'
                    : operation === 'add'
                      ? `Añadir ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''} a ${selectedUser.name}`
                      : operation === 'subtract'
                        ? `Descontar ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''} a ${selectedUser.name}`
                        : `Fijar saldo en ${Number.isFinite(parsedAmount) ? formatEuro(parsedAmount) : ''}`}
                </span>
              </button>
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
              Historial de Recargas y Ajustes Manuales ({filteredHistory.length})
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
            Todavía no se han registrado recargas o ajustes manuales de saldo.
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
                            ? 'Descontado'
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
    </div>
  );
}

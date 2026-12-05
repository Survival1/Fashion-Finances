/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Users,
  TrendingUp,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  X,
  RefreshCw,
  Trophy,
  FolderKanban,
  AlertTriangle,
  FileText,
  UserCheck,
  UserX,
  Coins,
  BarChart3,
  Clock,
  Heart,
  Trash2,
  CalendarClock
} from 'lucide-react';

export interface UserHistoryEventItem {
  id: string;
  date: string;
  category: 'cuenta' | 'ronda' | 'proyecto' | 'incidencia' | 'auditoria';
  title: string;
  description: string;
  badge?: string;
  amount?: number;
  statusTone?: 'emerald' | 'rose' | 'amber' | 'indigo' | 'slate';
}

export interface RegisteredUserHistoryRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'investor' | 'model' | 'visitor' | string;
  status: 'active' | 'suspended' | 'pending' | string;
  balance: number;
  totalEarnings: number;
  totalInvested: number;
  totalCommissions: number;
  avatar: string;
  verified: boolean;
  registeredAt: string;
  lastLogin: string;
  patrocinadorId?: string;
  city?: string;
  notes?: string;
  suspendedAt?: string | null;
  suspendedUntil?: string | null;
  suspensionReason?: string | null;
  roundsParticipated: number;
  roundsWon: number;
  projectsCount: number;
  votesObtained: number;
  ticketsCount: number;
  eventsCount: number;
  history: UserHistoryEventItem[];
}

export interface RegistrationTimelinePoint {
  id: string;
  date: string;
  userName: string;
  username: string;
  role: string;
  status: string;
  cumulativeUsers: number;
}

export interface UsersHistoryPayload {
  totalUsers: number;
  roleCounts: { model: number; investor: number; admin: number; visitor: number };
  statusCounts: { active: number; suspended: number; pending: number };
  registrationTimeline: RegistrationTimelinePoint[];
  users: RegisteredUserHistoryRecord[];
}

interface AdminRegisteredUsersPageProps {
  data: UsersHistoryPayload | null;
  isLoading: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onSuspendUser: (payload: {
    userId: string;
    status: 'suspended' | 'active';
    suspendedAt?: string | null;
    suspendedUntil?: string | null;
    reason?: string;
  }) => Promise<boolean>;
  onDeleteUser: (userId: string) => Promise<boolean>;
}

function toLocalDateTimeInputValue(dateInput?: string | Date | null): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: '2-digit' });
  } catch {
    return iso;
  }
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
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

function formatEuro(amount: number): string {
  return `${Number(amount || 0).toLocaleString('es-ES', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })} €`;
}

function roleLabel(role: string): string {
  switch (role) {
    case 'model':
      return 'Modelo';
    case 'investor':
      return 'Inversor';
    case 'admin':
      return 'Admin';
    default:
      return 'Visitante';
  }
}

type ComparisonMetric = 'totalEarnings' | 'balance' | 'totalInvested' | 'votesObtained' | 'eventsCount';

const METRIC_META: Record<ComparisonMetric, { label: string; format: (v: number) => string }> = {
  totalEarnings: { label: 'Ganancias (€)', format: (v) => formatEuro(v) },
  balance: { label: 'Saldo Actual (€)', format: (v) => formatEuro(v) },
  totalInvested: { label: 'Invertido (€)', format: (v) => formatEuro(v) },
  votesObtained: { label: 'Votos Obtenidos', format: (v) => `${v} votos` },
  eventsCount: { label: 'Actividad (Eventos)', format: (v) => `${v} eventos` }
};

export const AdminRegisteredUsersPage: React.FC<AdminRegisteredUsersPageProps> = ({
  data,
  isLoading,
  onRefresh,
  onBack,
  onSuspendUser,
  onDeleteUser
}) => {
  const users = data?.users || [];
  const registrationTimeline = data?.registrationTimeline || [];

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'model' | 'investor'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'earnings' | 'activity' | 'name'>('recent');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // User history filter state
  const [historyCategory, setHistoryCategory] = useState<'all' | 'cuenta' | 'ronda' | 'proyecto' | 'incidencia' | 'auditoria'>('all');
  const [historySearch, setHistorySearch] = useState('');

  // Suspend (with dates) & Delete modal state
  const [suspendModalUser, setSuspendModalUser] = useState<RegisteredUserHistoryRecord | null>(null);
  const [suspendStartInput, setSuspendStartInput] = useState<string>('');
  const [suspendEndInput, setSuspendEndInput] = useState<string>('');
  const [isIndefiniteSuspend, setIsIndefiniteSuspend] = useState<boolean>(false);
  const [suspendReasonInput, setSuspendReasonInput] = useState<string>('');
  const [isSubmittingAction, setIsSubmittingAction] = useState<boolean>(false);
  const [deleteModalUser, setDeleteModalUser] = useState<RegisteredUserHistoryRecord | null>(null);

  const openSuspendModal = (user: RegisteredUserHistoryRecord) => {
    setSuspendModalUser(user);
    const now = new Date();
    const defaultEnd = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
    setSuspendStartInput(toLocalDateTimeInputValue(user.suspendedAt || now));
    if (user.status === 'suspended' && !user.suspendedUntil) {
      setIsIndefiniteSuspend(true);
      setSuspendEndInput(toLocalDateTimeInputValue(defaultEnd));
    } else {
      setIsIndefiniteSuspend(false);
      setSuspendEndInput(toLocalDateTimeInputValue(user.suspendedUntil || defaultEnd));
    }
    setSuspendReasonInput(user.suspensionReason || '');
  };

  const applySuspendPresetDays = (days: number | null) => {
    const baseStart = suspendStartInput ? new Date(suspendStartInput) : new Date();
    const validStart = Number.isNaN(baseStart.getTime()) ? new Date() : baseStart;
    if (days === null) {
      setIsIndefiniteSuspend(true);
      return;
    }
    setIsIndefiniteSuspend(false);
    const targetEnd = new Date(validStart.getTime() + days * 24 * 3600 * 1000);
    setSuspendEndInput(toLocalDateTimeInputValue(targetEnd));
  };

  const handleConfirmSuspend = async () => {
    if (!suspendModalUser) return;
    setIsSubmittingAction(true);
    try {
      const startIso = suspendStartInput ? new Date(suspendStartInput).toISOString() : new Date().toISOString();
      const endIso = !isIndefiniteSuspend && suspendEndInput ? new Date(suspendEndInput).toISOString() : null;
      const ok = await onSuspendUser({
        userId: suspendModalUser.id,
        status: 'suspended',
        suspendedAt: startIso,
        suspendedUntil: endIso,
        reason: suspendReasonInput.trim() || 'Suspensión administrativa de cuenta'
      });
      if (ok) {
        setSuspendModalUser(null);
      }
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleReactivateUser = async (user: RegisteredUserHistoryRecord) => {
    setIsSubmittingAction(true);
    try {
      await onSuspendUser({
        userId: user.id,
        status: 'active',
        suspendedAt: null,
        suspendedUntil: null,
        reason: 'Reactivación administrativa de cuenta'
      });
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalUser) return;
    setIsSubmittingAction(true);
    try {
      const targetId = deleteModalUser.id;
      const ok = await onDeleteUser(targetId);
      if (ok) {
        if (selectedUserId === targetId) {
          setSelectedUserId(null);
        }
        setDeleteModalUser(null);
      }
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Global users chart state
  const [chartTab, setChartTab] = useState<'growth' | 'comparison' | 'distribution'>('growth');
  const [growthViewMode, setGrowthViewMode] = useState<'panoramic' | 'detailed'>('panoramic');
  const [comparisonMetric, setComparisonMetric] = useState<ComparisonMetric>('totalEarnings');
  const [comparisonFilter, setComparisonFilter] = useState<string>('');
  const [hoveredRegId, setHoveredRegId] = useState<string | null>(null);
  const [hoveredBarUserId, setHoveredBarUserId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = users.filter((u) => {
      if (statusFilter === 'active' && u.status !== 'active') return false;
      if (statusFilter === 'suspended' && u.status !== 'suspended') return false;
      if (statusFilter === 'model' && u.role !== 'model') return false;
      if (statusFilter === 'investor' && u.role !== 'investor') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.city || '').toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        roleLabel(u.role).toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'es');
      if (sortBy === 'earnings') return (b.totalEarnings || 0) - (a.totalEarnings || 0);
      if (sortBy === 'activity') return (b.eventsCount || 0) - (a.eventsCount || 0);
      return new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime();
    });
  }, [users, searchQuery, statusFilter, sortBy]);

  const selectedUser = useMemo(() => {
    if (!selectedUserId) return null;
    return users.find((u) => u.id === selectedUserId) || null;
  }, [users, selectedUserId]);

  const handleSelectUser = (userId: string) => {
    setSelectedUserId(userId);
    setIsSearchDropdownOpen(false);
    setHistoryCategory('all');
    setHistorySearch('');
  };

  const filteredHistoryEvents = useMemo(() => {
    if (!selectedUser) return [];
    const q = historySearch.trim().toLowerCase();
    return (selectedUser.history || []).filter((ev) => {
      if (historyCategory !== 'all' && ev.category !== historyCategory) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        (ev.badge || '').toLowerCase().includes(q)
      );
    });
  }, [selectedUser, historyCategory, historySearch]);

  // Growth Line Chart Geometry (all registered users over time)
  const growthGeom = useMemo(() => {
    const count = registrationTimeline.length;
    const isDetailed = growthViewMode === 'detailed' && count > 12;
    const width = isDetailed ? Math.max(760, count * 68 + 80) : 760;
    const height = 248;
    const padLeft = 48;
    const padRight = 28;
    const padTop = 26;
    const padBottom = 46;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(4, Math.ceil(count * 1.06));
    const coords = registrationTimeline.map((pt, idx) => {
      const x =
        count <= 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (count - 1)) * plotW;
      const y = padTop + plotH - (pt.cumulativeUsers / maxVal) * plotH;
      return { pt, idx, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
      val: Math.round(maxVal * r),
      y: padTop + plotH - r * plotH
    }));

    // Determine which x-axis ticks render labels without ever colliding
    const labeledIndices = new Set<number>();
    if (isDetailed || count <= 10) {
      for (let i = 0; i < count; i++) labeledIndices.add(i);
    } else {
      const targetTicks = 7;
      for (let t = 0; t < targetTicks; t++) {
        const idx = Math.round((t / (targetTicks - 1)) * (count - 1));
        labeledIndices.add(idx);
      }
    }

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      coords,
      linePath,
      areaPath,
      yTicks,
      isDetailed,
      labeledIndices
    };
  }, [registrationTimeline, growthViewMode]);

  const activeGrowthPoint = useMemo(() => {
    if (growthGeom.coords.length === 0) return null;
    if (hoveredRegId) {
      const found = growthGeom.coords.find((c) => c.pt.id === hoveredRegId);
      if (found) return found;
    }
    return growthGeom.coords[growthGeom.coords.length - 1];
  }, [growthGeom.coords, hoveredRegId]);

  // Comparative Bar Chart Data (all users side by side)
  const comparisonBars = useMemo(() => {
    const q = comparisonFilter.trim().toLowerCase();
    const filtered = q
      ? users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q) ||
            roleLabel(u.role).toLowerCase().includes(q)
        )
      : users;
    const sorted = [...filtered].sort(
      (a, b) => Number((b as any)[comparisonMetric] || 0) - Number((a as any)[comparisonMetric] || 0)
    );
    const maxVal = Math.max(...sorted.map((u) => Number((u as any)[comparisonMetric] || 0)), 1);
    return { sorted, maxVal };
  }, [users, comparisonMetric, comparisonFilter]);

  const totalPlatformEarnings = useMemo(
    () => users.reduce((acc, u) => acc + (u.totalEarnings || 0), 0),
    [users]
  );
  const incomeBreakdown = useMemo(() => {
    const now = Date.now();
    const DAY_MS = 24 * 3600 * 1000;
    let liveDaily = 0;
    let liveWeekly = 0;
    let liveMonthly = 0;
    let earliestTs = now;

    for (const u of users) {
      const regTs = new Date(u.registeredAt).getTime();
      if (!Number.isNaN(regTs) && regTs < earliestTs) {
        earliestTs = regTs;
      }
      for (const ev of u.history || []) {
        if (ev.category === 'ronda' && typeof ev.amount === 'number' && ev.amount > 0) {
          const evTs = new Date(ev.date).getTime();
          if (Number.isNaN(evTs)) continue;
          const ageMs = now - evTs;
          if (ageMs >= 0 && ageMs <= DAY_MS) liveDaily += ev.amount;
          if (ageMs >= 0 && ageMs <= 7 * DAY_MS) liveWeekly += ev.amount;
          if (ageMs >= 0 && ageMs <= 30 * DAY_MS) liveMonthly += ev.amount;
        }
      }
    }

    const elapsedDays = Math.max(1, Math.round((now - earliestTs) / DAY_MS));
    const avgDaily = totalPlatformEarnings > 0 ? totalPlatformEarnings / elapsedDays : 0;
    const avgWeekly = Math.min(totalPlatformEarnings, avgDaily * 7);
    const avgMonthly = Math.min(totalPlatformEarnings, avgDaily * 30);

    const daily = liveDaily > 0 ? liveDaily : Math.round(avgDaily * 100) / 100;
    const weekly = Math.max(
      daily,
      liveWeekly > 0 ? liveWeekly : Math.round(avgWeekly * 100) / 100
    );
    const monthly = Math.max(
      weekly,
      liveMonthly > 0 ? liveMonthly : Math.round(avgMonthly * 100) / 100
    );

    return {
      daily,
      weekly,
      monthly,
      hasLiveDaily: liveDaily > 0,
      hasLiveWeekly: liveWeekly > 0,
      hasLiveMonthly: liveMonthly > 0
    };
  }, [users, totalPlatformEarnings]);
  const totalEventsCount = useMemo(
    () => users.reduce((acc, u) => acc + (u.eventsCount || 0), 0),
    [users]
  );

  const renderEventIcon = (category: UserHistoryEventItem['category']) => {
    switch (category) {
      case 'ronda':
        return <Trophy className="w-4 h-4 text-amber-600" />;
      case 'proyecto':
        return <FolderKanban className="w-4 h-4 text-indigo-600" />;
      case 'incidencia':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'auditoria':
        return <FileText className="w-4 h-4 text-purple-600" />;
      default:
        return <UserCheck className="w-4 h-4 text-[#be185d]" />;
    }
  };

  const badgeToneClass = (tone?: UserHistoryEventItem['statusTone']) => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      case 'rose':
        return 'bg-rose-50 border-rose-200 text-rose-700';
      case 'amber':
        return 'bg-amber-50 border-amber-200 text-amber-800';
      case 'indigo':
        return 'bg-indigo-50 border-indigo-200 text-indigo-700';
      default:
        return 'bg-slate-100 border-slate-200 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-users-history">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onBack}
              className="pearl-pink-btn custom-bg inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Panel Principal</span>
            </button>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#be185d] font-mono inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              DIRECTORIO & HISTORIAL DE CUENTAS
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight">
            Usuarios Registrados
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Visualiza la gráfica global de todos los usuarios registrados y utiliza el buscador para inspeccionar el historial completo de cualquier cuenta.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="pearl-pink-btn custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Total Usuarios</span>
              <Users className="w-4 h-4 text-[#be185d]" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">{users.length.toLocaleString('es-ES')}</p>
            <span className="text-[11px] text-slate-500">Cuentas registradas</span>
          </div>

          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Activos / Susp.</span>
              <UserCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black font-mono text-emerald-700 mt-1">
              {(data?.statusCounts.active ?? 0).toLocaleString('es-ES')}{' '}
              <span className="text-sm text-rose-600 font-bold">/ {(data?.statusCounts.suspended ?? 0).toLocaleString('es-ES')}</span>
            </p>
            <span className="text-[11px] text-slate-500">Estado de cuentas</span>
          </div>

          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ganancias Totales</span>
              <Coins className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">
              {formatEuro(totalPlatformEarnings)}
            </p>
            <span className="text-[11px] text-slate-500">Acumulado entre usuarios</span>
          </div>

          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Eventos Auditados</span>
              <Clock className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">{totalEventsCount.toLocaleString('es-ES')}</p>
            <span className="text-[11px] text-slate-500">Registros en historial</span>
          </div>
        </div>

        {/* Income Breakdown Strip (Daily, Weekly, Monthly) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ingresos Diarios</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">
              {formatEuro(incomeBreakdown.daily)}
            </p>
            <span className="text-[11px] text-slate-500">
              {incomeBreakdown.hasLiveDaily ? 'Últimas 24 horas' : 'Promedio diario (24h)'}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ingresos Semanales</span>
              <CalendarClock className="w-4 h-4 text-[#be185d]" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">
              {formatEuro(incomeBreakdown.weekly)}
            </p>
            <span className="text-[11px] text-slate-500">
              {incomeBreakdown.hasLiveWeekly ? 'Últimos 7 días' : 'Promedio semanal (7d)'}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ingresos Mensuales</span>
              <Calendar className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-950 mt-1">
              {formatEuro(incomeBreakdown.monthly)}
            </p>
            <span className="text-[11px] text-slate-500">
              {incomeBreakdown.hasLiveMonthly ? 'Últimos 30 días' : 'Promedio mensual (30d)'}
            </span>
          </div>
        </div>
      </div>

      {/* GLOBAL CHART OF ALL USERS */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#be185d] flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              ANALÍTICA GLOBAL DE CUENTAS
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-950 mt-0.5">
              Gráfica de Todos los Usuarios ({users.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#FFF5F9] p-1 rounded-2xl border border-pink-100">
            {(
              [
                { key: 'growth', label: 'Evolución de Registros' },
                { key: 'comparison', label: 'Comparativa por Usuario' },
                { key: 'distribution', label: 'Roles y Estados' }
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setChartTab(t.key)}
                className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  chartTab === t.key
                    ? 'pearl-pink-btn'
                    : 'bg-transparent text-slate-600 hover:text-[#831843]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: Cumulative Registration Growth Curve */}
        {chartTab === 'growth' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              {activeGrowthPoint ? (
                <div className="flex-1 p-3 rounded-2xl bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] border border-pink-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                      <Calendar className="w-3 h-3 text-[#be185d]" />
                      {formatDateTime(activeGrowthPoint.pt.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectUser(activeGrowthPoint.pt.id)}
                      className="font-extrabold text-slate-900 hover:text-[#be185d] underline decoration-pink-300 underline-offset-2 cursor-pointer"
                    >
                      {activeGrowthPoint.pt.userName}
                    </button>
                    <span className="font-mono text-slate-500 text-[11px]">@{activeGrowthPoint.pt.username}</span>
                    <span className="px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[#9d174d] text-[10px] font-bold">
                      {roleLabel(activeGrowthPoint.pt.role)}
                    </span>
                  </div>
                  <div className="font-mono font-black text-[#831843] shrink-0">
                    #{activeGrowthPoint.pt.cumulativeUsers.toLocaleString('es-ES')} de {registrationTimeline.length.toLocaleString('es-ES')} usuarios
                  </div>
                </div>
              ) : (
                <div />
              )}

              {registrationTimeline.length > 12 && (
                <div className="flex items-center gap-1 bg-[#FFF5F9] p-1 rounded-2xl border border-pink-100 shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setGrowthViewMode('panoramic')}
                    className={`custom-bg px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      growthViewMode === 'panoramic'
                        ? 'pearl-pink-btn'
                        : 'bg-transparent text-slate-600 hover:text-[#831843]'
                    }`}
                  >
                    Vista Panorámica
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrowthViewMode('detailed')}
                    className={`custom-bg px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      growthViewMode === 'detailed'
                        ? 'pearl-pink-btn'
                        : 'bg-transparent text-slate-600 hover:text-[#831843]'
                    }`}
                  >
                    Ver 1 a 1 ({registrationTimeline.length})
                  </button>
                </div>
              )}
            </div>

            <div className="w-full overflow-x-auto rounded-2xl border border-pink-100 bg-gradient-to-b from-[#FFF9FB] to-white p-2 sm:p-3">
              <svg
                viewBox={`0 0 ${growthGeom.width} ${growthGeom.height}`}
                style={growthGeom.isDetailed ? { width: `${growthGeom.width}px`, minWidth: `${growthGeom.width}px` } : undefined}
                className={`${growthGeom.isDetailed ? 'h-[248px]' : 'w-full h-auto min-w-[500px]'} select-none`}
                role="img"
                aria-label="Gráfica de evolución de todos los usuarios registrados"
              >
                <defs>
                  <linearGradient id="usersGrowthPearlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ec4899" stopOpacity="0.30" />
                    <stop offset="65%" stopColor="#fbcfe8" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {growthGeom.yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={growthGeom.padLeft}
                      y1={tick.y}
                      x2={growthGeom.width - growthGeom.padRight}
                      y2={tick.y}
                      stroke="#fce7f3"
                      strokeWidth="1"
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={growthGeom.padLeft - 8}
                      y={tick.y + 3.5}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                    >
                      {tick.val}
                    </text>
                  </g>
                ))}

                {growthGeom.areaPath && (
                  <path d={growthGeom.areaPath} fill="url(#usersGrowthPearlGrad)" />
                )}

                {growthGeom.coords.length > 1 && (
                  <path
                    d={growthGeom.linePath}
                    fill="none"
                    stroke="#be185d"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Vertical hover/click hit strips so EVERY SINGLE registered user is selectable even with 200+ users */}
                {growthGeom.coords.map((c, idx) => {
                  const prevX = idx > 0 ? growthGeom.coords[idx - 1].x : growthGeom.padLeft;
                  const nextX = idx < growthGeom.coords.length - 1 ? growthGeom.coords[idx + 1].x : growthGeom.width - growthGeom.padRight;
                  const stripLeft = idx === 0 ? growthGeom.padLeft : (prevX + c.x) / 2;
                  const stripRight = idx === growthGeom.coords.length - 1 ? growthGeom.width - growthGeom.padRight : (c.x + nextX) / 2;
                  const stripW = Math.max(2, stripRight - stripLeft);
                  const isActive = activeGrowthPoint?.pt.id === c.pt.id;
                  const showMilestoneLabel = growthGeom.labeledIndices.has(idx);
                  const showDot = growthGeom.isDetailed || registrationTimeline.length <= 30 || showMilestoneLabel || isActive;

                  return (
                    <g
                      key={c.pt.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredRegId(c.pt.id)}
                      onClick={() => {
                        setHoveredRegId(c.pt.id);
                        handleSelectUser(c.pt.id);
                      }}
                    >
                      <rect
                        x={stripLeft}
                        y={growthGeom.padTop}
                        width={stripW}
                        height={growthGeom.plotH + growthGeom.padBottom}
                        fill="transparent"
                      />

                      {isActive && (
                        <line
                          x1={c.x}
                          y1={growthGeom.padTop}
                          x2={c.x}
                          y2={growthGeom.padTop + growthGeom.plotH}
                          stroke="#f472b6"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                      )}

                      {showDot && (
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isActive ? 6.5 : growthGeom.isDetailed || registrationTimeline.length <= 15 ? 4.5 : 3.2}
                          fill={isActive ? '#be185d' : '#ffffff'}
                          stroke={isActive ? '#fbcfe8' : '#be185d'}
                          strokeWidth={isActive ? 3 : 2}
                        />
                      )}

                      {(isActive || showMilestoneLabel) && (
                        <text
                          x={c.x}
                          y={Math.max(14, c.y - 10)}
                          textAnchor="middle"
                          fill={isActive ? '#831843' : '#64748b'}
                          fontSize={isActive ? '11' : '9.5'}
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="800"
                        >
                          {c.pt.cumulativeUsers}
                        </text>
                      )}

                      {showMilestoneLabel && (
                        <>
                          <text
                            x={c.x}
                            y={growthGeom.height - 23}
                            textAnchor="middle"
                            fill={isActive ? '#831843' : '#64748b'}
                            fontSize="9"
                            fontFamily="JetBrains Mono, monospace"
                            fontWeight={isActive ? '800' : '600'}
                          >
                            @{c.pt.username.slice(0, 10)}
                          </text>
                          <text
                            x={c.x}
                            y={growthGeom.height - 9}
                            textAnchor="middle"
                            fill="#94a3b8"
                            fontSize="8.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {formatShortDate(c.pt.date)}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center justify-between gap-2 flex-wrap">
              <span>
                Mostrando los <strong className="text-[#831843]">{registrationTimeline.length.toLocaleString('es-ES')}</strong> usuarios registrados actualmente en la APP. Pasa el cursor por la curva o haz clic en cualquier punto para abrir su ficha.
              </span>
              {growthGeom.isDetailed && (
                <span className="font-mono text-[#be185d] font-bold">Desliza horizontalmente para ver cada nodo →</span>
              )}
            </p>
          </div>
        )}

        {/* TAB 2: All Users Comparative Bar Chart */}
        {chartTab === 'comparison' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={comparisonFilter}
                  onChange={(e) => setComparisonFilter(e.target.value)}
                  placeholder={`Filtrar entre ${users.length} usuarios...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-pink-200 text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(METRIC_META) as ComparisonMetric[]).map((mKey) => (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => setComparisonMetric(mKey)}
                    className={`custom-bg px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      comparisonMetric === mKey
                        ? 'pearl-pink-btn'
                        : 'bg-white text-slate-600 hover:text-[#831843] border border-pink-100 hover:border-pink-300'
                    }`}
                  >
                    {METRIC_META[mKey].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-pink-100 bg-[#FFF9FB]/70 p-3 sm:p-4 max-h-[460px] overflow-y-auto">
              {comparisonBars.sorted.map((u) => {
                const val = Number((u as any)[comparisonMetric] || 0);
                const pct = Math.max(3, Math.round((val / comparisonBars.maxVal) * 100));
                const isSelected = selectedUserId === u.id;
                const isHovered = hoveredBarUserId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onMouseEnter={() => setHoveredBarUserId(u.id)}
                    onMouseLeave={() => setHoveredBarUserId(null)}
                    onClick={() => handleSelectUser(u.id)}
                    className={`custom-bg w-full text-left p-2 rounded-2xl transition cursor-pointer flex items-center gap-3 ${
                      isSelected
                        ? 'bg-[#FCE7F3]/80 border border-[#f472b6]'
                        : isHovered
                        ? 'bg-white border border-pink-200'
                        : 'bg-white/80 border border-transparent'
                    }`}
                  >
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="w-8 h-8 rounded-xl object-cover shrink-0 border border-pink-200"
                    />
                    <div className="w-36 sm:w-44 shrink-0 min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">{u.name}</div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">@{u.username}</div>
                    </div>
                    <div className="flex-1 h-6 bg-pink-50 rounded-full overflow-hidden border border-pink-100/80 relative">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          background: isSelected
                            ? 'linear-gradient(90deg, #be185d 0%, #ec4899 100%)'
                            : 'linear-gradient(90deg, #f472b6 0%, #fbcfe8 100%)'
                        }}
                      />
                    </div>
                    <div className="w-28 text-right font-mono text-xs font-black text-[#831843] shrink-0">
                      {METRIC_META[comparisonMetric].format(val)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Role & Status Distribution */}
        {chartTab === 'distribution' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-pink-100 bg-[#FFF9FB]/70 space-y-3">
              <h4 className="text-xs font-mono font-black uppercase text-[#9d174d]">
                Distribución por Rol ({users.length} usuarios)
              </h4>
              {[
                { label: 'Inversores', count: data?.roleCounts.investor ?? 0, color: 'from-[#be185d] to-[#ec4899]' },
                { label: 'Modelos', count: data?.roleCounts.model ?? 0, color: 'from-[#f472b6] to-[#f9a8d4]' },
                { label: 'Administradores', count: data?.roleCounts.admin ?? 0, color: 'from-slate-700 to-slate-500' },
                { label: 'Visitantes', count: data?.roleCounts.visitor ?? 0, color: 'from-amber-500 to-amber-300' }
              ].map((item) => {
                const pct = users.length > 0 ? Math.round((item.count / users.length) * 100) : 0;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-800">{item.label}</span>
                      <span className="font-mono font-black text-slate-700">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-white border border-pink-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                        style={{ width: `${Math.max(item.count > 0 ? 6 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl border border-pink-100 bg-[#FFF9FB]/70 space-y-3">
              <h4 className="text-xs font-mono font-black uppercase text-[#9d174d]">
                Estado de las Cuentas
              </h4>
              {[
                { label: 'Cuentas Activas', count: data?.statusCounts.active ?? 0, color: 'from-emerald-600 to-emerald-400' },
                { label: 'Cuentas Suspendidas', count: data?.statusCounts.suspended ?? 0, color: 'from-rose-600 to-rose-400' },
                { label: 'Pendientes de Revisión', count: data?.statusCounts.pending ?? 0, color: 'from-amber-500 to-amber-300' }
              ].map((item) => {
                const pct = users.length > 0 ? Math.round((item.count / users.length) * 100) : 0;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-800">{item.label}</span>
                      <span className="font-mono font-black text-slate-700">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-white border border-pink-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                        style={{ width: `${Math.max(item.count > 0 ? 6 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* DIRECTORIO DE USUARIOS (BUSCADOR) + MENÚ DESPLEGABLE DEL USUARIO SELECCIONADO */}
      <div className="space-y-5">
        {/* Buscador / Directorio de Usuarios */}
        <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden flex flex-col">
          <div
            className={`p-4 sm:p-5 bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] space-y-3 ${
              searchQuery.trim().length > 0 && isSearchDropdownOpen ? 'border-b border-pink-100' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-2">
                <Search className="w-4 h-4 text-[#be185d]" />
                Directorio de Usuarios
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                {filteredUsers.length} de {users.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  setIsSearchDropdownOpen(val.trim().length > 0);
                }}
                onFocus={() => {
                  if (searchQuery.trim().length > 0) setIsSearchDropdownOpen(true);
                }}
                placeholder="Buscar usuario por nombre, @usuario o email..."
                className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-white border border-pink-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6] shadow-2xs"
                id="input-search-registered-users"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchDropdownOpen(false);
                  }}
                  className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#be185d] p-0.5 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { key: 'all', label: 'Todos' },
                    { key: 'active', label: 'Activos' },
                    { key: 'suspended', label: 'Suspendidos' },
                    { key: 'model', label: 'Modelos' },
                    { key: 'investor', label: 'Inversores' }
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(f.key);
                      if (searchQuery.trim().length > 0) setIsSearchDropdownOpen(true);
                    }}
                    className={`custom-bg px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      statusFilter === f.key
                        ? 'pearl-pink-btn'
                        : 'bg-white text-slate-600 hover:text-[#831843] border border-pink-100 hover:border-pink-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-pink-200 rounded-xl px-2 py-1 text-[10px] font-bold text-slate-700 focus:outline-none"
                aria-label="Ordenar usuarios"
              >
                <option value="recent">Más recientes</option>
                <option value="earnings">Mayores ganancias</option>
                <option value="activity">Más actividad</option>
                <option value="name">Nombre A-Z</option>
              </select>
            </div>
          </div>

          {/* Search results appear ONLY when the user searches in the input */}
          {searchQuery.trim().length > 0 && isSearchDropdownOpen && (
            <div className="divide-y divide-pink-100/70 max-h-[380px] overflow-y-auto no-scrollbar animate-fade-in">
              {isLoading && users.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <RefreshCw className="w-5 h-5 text-[#be185d] animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Cargando usuarios registrados...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <Users className="w-7 h-7 text-pink-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No se encontraron usuarios</p>
                  <p className="text-[11px] text-slate-400">Prueba con otro término o ajusta los filtros.</p>
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = selectedUser?.id === u.id;
                  const isProtectedAdmin = u.id === 'usr-admin-001';
                  return (
                    <div
                      key={u.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectUser(u.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectUser(u.id);
                        }
                      }}
                      className={`w-full p-3.5 flex items-center justify-between gap-2.5 text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#FFF0F6] via-[#FCE7F3]/75 to-white border-l-4 border-l-[#be185d]'
                          : 'bg-white hover:bg-[#FFF9FB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={u.avatar}
                            alt={u.name}
                            className={`w-10 h-10 rounded-2xl object-cover border-2 ${
                              isSelected ? 'border-[#ec4899]' : 'border-pink-100'
                            }`}
                          />
                          <span
                            className={`w-2.5 h-2.5 rounded-full border-2 border-white absolute -bottom-0.5 -right-0.5 ${
                              u.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 truncate">{u.name}</span>
                            {u.verified && <CheckCircle2 className="w-3.5 h-3.5 text-[#be185d] shrink-0" />}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono truncate">
                            <span>@{u.username}</span>
                            <span>•</span>
                            <span className="text-[#9d174d] font-semibold">{roleLabel(u.role)}</span>
                          </div>
                          {u.status === 'suspended' && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-rose-600 mt-0.5">
                              <CalendarClock className="w-3 h-3" />
                              {u.suspendedUntil
                                ? `Susp. hasta ${formatShortDate(u.suspendedUntil)}`
                                : 'Susp. indefinida'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right mr-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                              isSelected
                                ? 'bg-[#be185d] text-white'
                                : 'bg-[#FFF5F9] border border-[#f9a8d4] text-[#831843]'
                            }`}
                          >
                            {u.eventsCount} ev.
                          </span>
                        </div>

                        {!isProtectedAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openSuspendModal(u);
                              }}
                              title={u.status === 'suspended' ? 'Editar fecha de suspenso' : 'Suspender cuenta'}
                              className="custom-bg p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/80 transition cursor-pointer"
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteModalUser(u);
                              }}
                              title="Eliminar usuario"
                              className="custom-bg p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Unfolded Full Details & History Menu of the Selected User */}
        {selectedUser && (
          <div className="space-y-5 animate-fade-in" id="selected-user-detail-menu">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#9d174d] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#be185d]" />
                Menú del Usuario Seleccionado
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedUserId(null);
                  setHistoryCategory('all');
                  setHistorySearch('');
                }}
                className="custom-bg inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-pink-200 hover:border-[#f472b6] text-[11px] font-bold text-slate-600 hover:text-[#9d174d] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cerrar menú</span>
              </button>
            </div>

            {/* User Summary Dossier Card */}
            <div className="bg-white rounded-3xl border border-pink-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={selectedUser.avatar}
                      alt={selectedUser.name}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#f472b6] shadow-xs shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight truncate">
                          {selectedUser.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            selectedUser.status === 'active'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-rose-50 border-rose-200 text-rose-700'
                          }`}
                        >
                          {selectedUser.status === 'active' ? (
                            <UserCheck className="w-3 h-3" />
                          ) : (
                            <UserX className="w-3 h-3" />
                          )}
                          {selectedUser.status === 'active' ? 'Activo' : 'Suspendido'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[#9d174d] text-[10px] font-mono font-bold uppercase">
                          {roleLabel(selectedUser.role)}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">
                        @{selectedUser.username} • {selectedUser.email}
                        {selectedUser.city ? ` • ${selectedUser.city}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Alta: {formatDateTime(selectedUser.registeredAt)} · Último acceso: {formatDateTime(selectedUser.lastLogin)}
                      </p>
                    </div>
                  </div>

                  {/* Direct Account Moderation Actions: Suspend (with date) / Reactivate / Delete */}
                  {selectedUser.id !== 'usr-admin-001' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {selectedUser.status === 'suspended' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openSuspendModal(selectedUser)}
                            disabled={isSubmittingAction}
                            className="pearl-pink-btn custom-bg inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Fecha de Suspenso</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReactivateUser(selectedUser)}
                            disabled={isSubmittingAction}
                            className="custom-bg inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Reactivar</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openSuspendModal(selectedUser)}
                          disabled={isSubmittingAction}
                          className="custom-bg inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold transition cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>Suspender Cuenta</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteModalUser(selectedUser)}
                        disabled={isSubmittingAction}
                        className="custom-bg inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar Usuario</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Active Suspension Date Banner */}
                {selectedUser.status === 'suspended' && (
                  <div className="p-3.5 rounded-2xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2.5">
                      <CalendarClock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <strong className="text-rose-900 block font-extrabold">
                          Cuenta Suspendida
                        </strong>
                        <p className="text-rose-800 font-mono text-[11px]">
                          Desde: <strong>{selectedUser.suspendedAt ? formatDateTime(selectedUser.suspendedAt) : 'Activa'}</strong>
                          {' · '}
                          Hasta:{' '}
                          <strong>
                            {selectedUser.suspendedUntil
                              ? formatDateTime(selectedUser.suspendedUntil)
                              : 'Suspensión indefinida'}
                          </strong>
                        </p>
                        {selectedUser.suspensionReason && (
                          <p className="text-[11px] text-rose-700">
                            Motivo: {selectedUser.suspensionReason}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openSuspendModal(selectedUser)}
                      className="custom-bg px-3 py-1.5 rounded-xl bg-white hover:bg-rose-100/60 text-rose-700 border border-rose-200 text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      Cambiar fecha
                    </button>
                  </div>
                )}

                {/* User Financial & Activity KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-pink-100/80">
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">Saldo</span>
                    <strong className="text-sm font-black font-mono text-slate-900">
                      {formatEuro(selectedUser.balance)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">Ganancias</span>
                    <strong className="text-sm font-black font-mono text-emerald-700">
                      {formatEuro(selectedUser.totalEarnings)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">Invertido</span>
                    <strong className="text-sm font-black font-mono text-slate-800">
                      {formatEuro(selectedUser.totalInvested)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">Rondas</span>
                    <strong className="text-sm font-black font-mono text-amber-600">
                      {selectedUser.roundsParticipated} ({selectedUser.roundsWon} 🏆)
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">Votos</span>
                    <strong className="text-sm font-black font-mono text-[#be185d] inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-[#be185d]" />
                      {selectedUser.votesObtained}
                    </strong>
                  </div>
                </div>

                {selectedUser.notes && (
                  <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-900">
                    <strong className="font-mono text-[10px] uppercase block text-amber-700 mb-0.5">
                      Nota Administrativa
                    </strong>
                    {selectedUser.notes}
                  </div>
                )}
              </div>

              {/* Chronological User History Timeline */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#be185d] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      HISTORIAL COMPLETO DEL USUARIO
                    </span>
                    <h4 className="text-base font-black text-slate-900 mt-0.5">
                      Actividad Cronológica de {selectedUser.name} ({filteredHistoryEvents.length})
                    </h4>
                  </div>

                  <div className="relative w-full sm:w-60">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Buscar en el historial..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#FFF9FB] border border-pink-200/80 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
                    />
                  </div>
                </div>

                {/* History Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: 'all', label: 'Todo' },
                      { key: 'ronda', label: 'Rondas' },
                      { key: 'proyecto', label: 'Proyectos' },
                      { key: 'cuenta', label: 'Cuenta' },
                      { key: 'incidencia', label: 'Incidencias' },
                      { key: 'auditoria', label: 'Auditoría' }
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setHistoryCategory(cat.key)}
                      className={`custom-bg px-3 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        historyCategory === cat.key
                          ? 'pearl-pink-btn'
                          : 'bg-white text-slate-600 hover:text-[#831843] border border-pink-100 hover:border-pink-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {filteredHistoryEvents.length === 0 ? (
                  <div className="py-10 text-center bg-[#FFF9FB] rounded-2xl border border-pink-100 space-y-1">
                    <Clock className="w-6 h-6 text-pink-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      No hay eventos en esta categoría del historial
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredHistoryEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-4 rounded-2xl border border-pink-100/90 bg-[#FFF9FB]/60 hover:bg-white hover:border-pink-300/80 transition flex items-start gap-3.5"
                      >
                        <div className="w-9 h-9 rounded-2xl bg-white border border-pink-200/80 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                          {renderEventIcon(ev.category)}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-xs sm:text-sm font-black text-slate-900">
                                {ev.title}
                              </strong>
                              {ev.badge && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeToneClass(
                                    ev.statusTone
                                  )}`}
                                >
                                  {ev.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-slate-400 shrink-0">
                              {formatDateTime(ev.date)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>
                          {typeof ev.amount === 'number' && ev.amount > 0 && (
                            <span className="inline-block text-[11px] font-mono font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg mt-1">
                              {formatEuro(ev.amount)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
          </div>
        )}
      </div>

      {/* MODAL: SUSPENDER CUENTA CON FECHA */}
      {suspendModalUser && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-4 bg-[#fdf2f8]/85 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => !isSubmittingAction && setSuspendModalUser(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border-2 border-pink-200/90 shadow-2xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-pink-100 bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={suspendModalUser.avatar}
                  alt={suspendModalUser.name}
                  className="w-11 h-11 rounded-2xl object-cover border-2 border-pink-200 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-black uppercase text-[#be185d] block">
                    SUSPENSIÓN PROGRAMADA DE CUENTA
                  </span>
                  <h3 className="text-base font-black text-slate-950 truncate">
                    {suspendModalUser.name}{' '}
                    <span className="font-mono text-xs text-slate-400 font-normal">@{suspendModalUser.username}</span>
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSuspendModalUser(null)}
                className="custom-bg w-8 h-8 rounded-full bg-white hover:bg-[#FCE7F3] text-[#831843] border border-[#f9a8d4] flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Fecha de inicio del suspenso */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase text-slate-500 block">
                  Fecha y hora de inicio del suspenso
                </label>
                <input
                  type="datetime-local"
                  value={suspendStartInput}
                  onChange={(e) => setSuspendStartInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#f472b6]"
                />
              </div>

              {/* Duración rápida */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase text-slate-500 block">
                  Duración del suspenso (accesos rápidos)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '24 horas', days: 1 },
                    { label: '7 días', days: 7 },
                    { label: '15 días', days: 15 },
                    { label: '30 días', days: 30 },
                    { label: '90 días', days: 90 },
                    { label: 'Indefinida', days: null }
                  ].map((preset) => {
                    const isSelectedIndef = preset.days === null && isIndefiniteSuspend;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applySuspendPresetDays(preset.days)}
                        className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                          isSelectedIndef
                            ? 'pearl-pink-btn'
                            : 'bg-white hover:bg-[#FFF5F9] text-slate-700 hover:text-[#831843] border border-pink-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fecha fin del suspenso */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono font-black uppercase text-slate-500">
                    Fecha y hora de finalización del suspenso
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#831843] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isIndefiniteSuspend}
                      onChange={(e) => setIsIndefiniteSuspend(e.target.checked)}
                      className="accent-[#be185d] rounded"
                    />
                    <span>Indefinida</span>
                  </label>
                </div>
                <input
                  type="datetime-local"
                  value={suspendEndInput}
                  disabled={isIndefiniteSuspend}
                  onChange={(e) => setSuspendEndInput(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none ${
                    isIndefiniteSuspend
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-[#FFF9FB] border-pink-200 text-slate-800 focus:border-[#f472b6]'
                  }`}
                />
              </div>

              {/* Motivo */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase text-slate-500 block">
                  Motivo de la suspensión
                </label>
                <textarea
                  rows={3}
                  value={suspendReasonInput}
                  onChange={(e) => setSuspendReasonInput(e.target.value)}
                  placeholder="Describe brevemente el motivo del suspenso para el registro de auditoría..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FFF9FB] border border-pink-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#FFF9FB] border-t border-pink-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendModalUser(null)}
                disabled={isSubmittingAction}
                className="custom-bg px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmSuspend}
                disabled={isSubmittingAction}
                className="pearl-pink-btn custom-bg px-5 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
              >
                <CalendarClock className="w-4 h-4" />
                <span>{isSubmittingAction ? 'Guardando...' : 'Confirmar Suspensión'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAR ELIMINACIÓN DE USUARIO */}
      {deleteModalUser && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-4 bg-[#fdf2f8]/85 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => !isSubmittingAction && setDeleteModalUser(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border-2 border-rose-200 shadow-2xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-rose-100 bg-rose-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-black uppercase text-rose-600 block">
                    ACCIÓN PERMANENTE
                  </span>
                  <h3 className="text-base font-black text-slate-950">Eliminar Usuario</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalUser(null)}
                className="custom-bg w-8 h-8 rounded-full bg-white text-slate-500 hover:text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                <img
                  src={deleteModalUser.avatar}
                  alt={deleteModalUser.name}
                  className="w-11 h-11 rounded-2xl object-cover border border-pink-200 shrink-0"
                />
                <div className="min-w-0">
                  <strong className="text-sm font-black text-slate-900 block truncate">
                    {deleteModalUser.name}
                  </strong>
                  <span className="text-xs font-mono text-slate-500 block truncate">
                    @{deleteModalUser.username} • {deleteModalUser.email}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ¿Estás seguro de que deseas eliminar permanentemente esta cuenta de la plataforma? Esta acción quedará registrada en auditoría y no se puede deshacer.
              </p>
            </div>

            <div className="p-4 bg-[#FFF9FB] border-t border-pink-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalUser(null)}
                disabled={isSubmittingAction}
                className="custom-bg px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isSubmittingAction}
                className="custom-bg px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isSubmittingAction ? 'Eliminando...' : 'Eliminar Definitivamente'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRegisteredUsersPage;

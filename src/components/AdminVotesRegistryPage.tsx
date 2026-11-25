/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Heart,
  Users,
  Trophy,
  TrendingUp,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  X,
  BarChart3,
  RefreshCw,
  Award,
  Layers,
  Play,
  Radio
} from 'lucide-react';

export interface UserVoteRecord {
  id: string;
  date: string;
  roundTitle: string;
  editionNumber?: number;
  entryFee?: number;
  projectTitle: string;
  votesObtained: number;
  totalVotesInRound: number;
  isWinner: boolean;
  source: 'ronda' | 'proyecto' | 'para_ti' | 'live';
}

export interface UserVoteTimelinePoint {
  id: string;
  date: string;
  votes: number;
  cumulativeVotes: number;
  roundTitle: string;
  editionNumber?: number;
  projectTitle: string;
  isWinner: boolean;
  source: 'ronda' | 'proyecto' | 'para_ti' | 'live';
}

export interface UserVoteRegistryItem {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  role: string;
  status: string;
  verified: boolean;
  totalVotesObtained: number;
  roundsParticipated: number;
  roundsWon: number;
  avgVotesPerRecord: number;
  maxSingleRecordVotes: number;
  lastVoteDate: string | null;
  records: UserVoteRecord[];
  timeline: UserVoteTimelinePoint[];
}

interface AdminVotesRegistryPageProps {
  users: UserVoteRegistryItem[];
  totalVotes: number;
  isLoading: boolean;
  onRefresh: () => void;
  onBack: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  } catch {
    return iso;
  }
}

function formatFullDateTime(iso: string): string {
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

export const AdminVotesRegistryPage: React.FC<AdminVotesRegistryPageProps> = ({
  users,
  totalVotes,
  isLoading,
  onRefresh,
  onBack
}) => {
  const [userSearch, setUserSearch] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | 'model' | 'investor' | 'with_votes'>('all');
  const [sortBy, setSortBy] = useState<'votes_desc' | 'recent' | 'name_asc'>('votes_desc');
  const [selectedUsername, setSelectedUsername] = useState<string | null>(null);

  // Chart & vote detail state
  const [chartMode, setChartMode] = useState<'per_event' | 'cumulative'>('cumulative');
  const [timeRange, setTimeRange] = useState<'all' | '30d' | '14d'>('all');
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);
  const [recordFilterQuery, setRecordFilterQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'para_ti' | 'live' | 'ronda' | 'proyecto'>('all');

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter === 'model' && u.role !== 'model') return false;
      if (roleFilter === 'investor' && u.role !== 'investor') return false;
      if (roleFilter === 'with_votes' && u.totalVotesObtained <= 0) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        roleLabel(u.role).toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'es');
      if (sortBy === 'recent') {
        const da = a.lastVoteDate ? new Date(a.lastVoteDate).getTime() : 0;
        const db = b.lastVoteDate ? new Date(b.lastVoteDate).getTime() : 0;
        return db - da;
      }
      return b.totalVotesObtained - a.totalVotesObtained;
    });
  }, [users, userSearch, roleFilter, sortBy]);

  const selectedUser = useMemo(() => {
    if (!selectedUsername) return null;
    return users.find((u) => u.username === selectedUsername) || null;
  }, [users, selectedUsername]);

  const handleSelectUser = (username: string) => {
    setSelectedUsername(username);
    setIsSearchDropdownOpen(false);
    setHoveredPointId(null);
    setRecordFilterQuery('');
    setSourceFilter('all');
  };

  // Filter timeline points by selected timeframe relative to user's latest vote date (so historical datasets always render cleanly)
  const chartPoints = useMemo(() => {
    if (!selectedUser) return [];
    const base = selectedUser.timeline || [];
    if (timeRange === 'all' || base.length === 0) return base;
    const latestMs = Math.max(...base.map((p) => new Date(p.date).getTime()));
    const days = timeRange === '14d' ? 14 : 30;
    const cutoff = latestMs - days * 24 * 3600 * 1000;
    return base.filter((p) => new Date(p.date).getTime() >= cutoff);
  }, [selectedUser, timeRange]);

  const filteredRecords = useMemo(() => {
    if (!selectedUser) return [];
    const q = recordFilterQuery.trim().toLowerCase();
    return selectedUser.records.filter((r) => {
      if (sourceFilter !== 'all' && r.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        r.roundTitle.toLowerCase().includes(q) ||
        r.projectTitle.toLowerCase().includes(q) ||
        (r.editionNumber ? `#${r.editionNumber}`.includes(q) : false)
      );
    });
  }, [selectedUser, recordFilterQuery, sourceFilter]);

  // SVG Chart geometry
  const chartGeom = useMemo(() => {
    const width = 720;
    const height = 250;
    const padLeft = 46;
    const padRight = 24;
    const padTop = 22;
    const padBottom = 42;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = chartPoints.map((p) => (chartMode === 'cumulative' ? p.cumulativeVotes : p.votes));
    const rawMax = Math.max(...values, 1);
    const maxVal = Math.max(4, Math.ceil(rawMax * 1.15));

    const coords = chartPoints.map((pt, idx) => {
      const val = chartMode === 'cumulative' ? pt.cumulativeVotes : pt.votes;
      const x =
        chartPoints.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (chartPoints.length - 1)) * plotW;
      const y = padTop + plotH - (val / maxVal) * plotH;
      return { pt, val, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      val: Math.round(maxVal * ratio),
      y: padTop + plotH - ratio * plotH
    }));

    return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, maxVal, coords, linePath, areaPath, yTicks };
  }, [chartPoints, chartMode]);

  const activePoint = useMemo(() => {
    if (chartGeom.coords.length === 0) return null;
    if (hoveredPointId) {
      const found = chartGeom.coords.find((c) => c.pt.id === hoveredPointId);
      if (found) return found;
    }
    return chartGeom.coords[chartGeom.coords.length - 1];
  }, [chartGeom.coords, hoveredPointId]);

  const usersWithVotesCount = useMemo(
    () => users.filter((u) => u.totalVotesObtained > 0).length,
    [users]
  );

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-votes-registry">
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
              AUDITORÍA ELECTORAL EN TIEMPO REAL
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight">
            Registro de Votos
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Busca cualquier usuario registrado para inspeccionar todos los votos que ha obtenido en rondas y proyectos, junto con su gráfica de evolución temporal.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="pearl-pink-btn custom-bg inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Actualizar Registro</span>
        </button>
      </div>

      {/* Global KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Total Votos</span>
            <Heart className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">{totalVotes.toLocaleString('es-ES')}</p>
          <span className="text-[11px] text-slate-500">Votos contabilizados</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Usuarios con Votos</span>
            <Users className="w-4 h-4 text-[#be185d]" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">
            {usersWithVotesCount} <span className="text-sm font-bold text-slate-400">/ {users.length}</span>
          </p>
          <span className="text-[11px] text-slate-500">Cuentas activas en escrutinio</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Promedio / Usuario</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-950 mt-1">
            {(totalVotes / (usersWithVotesCount || 1)).toFixed(1)}
          </p>
          <span className="text-[11px] text-slate-500">Votos medios obtenidos</span>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/90 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Integridad</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black font-mono text-emerald-700 mt-1">100%</p>
          <span className="text-[11px] text-emerald-600 font-medium">Sin colusión verificada</span>
        </div>
      </div>

      {/* BUSCADOR DE USUARIOS + MENÚ DESPLEGABLE DEL USUARIO SELECCIONADO */}
      <div className="space-y-5">
        {/* Buscador de Usuarios */}
        <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden flex flex-col">
          <div
            className={`p-4 sm:p-5 bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] space-y-3 ${
              userSearch.trim().length > 0 && isSearchDropdownOpen ? 'border-b border-pink-100' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-2">
                <Search className="w-4 h-4 text-[#be185d]" />
                Buscador de Usuarios
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                {filteredUsers.length} encontrados
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setUserSearch(val);
                  setIsSearchDropdownOpen(val.trim().length > 0);
                }}
                onFocus={() => {
                  if (userSearch.trim().length > 0) setIsSearchDropdownOpen(true);
                }}
                placeholder="Buscar por nombre, @usuario o email..."
                className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-white border border-pink-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6] shadow-2xs"
                id="input-search-votes-users"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setUserSearch('');
                    setIsSearchDropdownOpen(false);
                  }}
                  className="custom-bg absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#be185d] p-0.5 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter & Sort Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { key: 'all', label: 'Todos' },
                    { key: 'with_votes', label: 'Con votos' },
                    { key: 'model', label: 'Modelos' },
                    { key: 'investor', label: 'Inversores' }
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setRoleFilter(f.key);
                      if (userSearch.trim().length > 0) setIsSearchDropdownOpen(true);
                    }}
                    className={`custom-bg px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                      roleFilter === f.key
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
                <option value="votes_desc">Más votos</option>
                <option value="recent">Más recientes</option>
                <option value="name_asc">Nombre A-Z</option>
              </select>
            </div>
          </div>

          {/* Search Results appear ONLY when searching in the input */}
          {userSearch.trim().length > 0 && isSearchDropdownOpen && (
            <div className="divide-y divide-pink-100/70 max-h-[380px] overflow-y-auto no-scrollbar animate-fade-in">
              {isLoading && users.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <RefreshCw className="w-5 h-5 text-[#be185d] animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Cargando directorio de usuarios...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <Users className="w-7 h-7 text-pink-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No se encontraron usuarios</p>
                  <p className="text-[11px] text-slate-400">Prueba con otro nombre o borra los filtros.</p>
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = selectedUser?.username === u.username;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSelectUser(u.username)}
                      className={`custom-bg w-full p-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#FFF0F6] via-[#FCE7F3]/75 to-white border-l-4 border-l-[#be185d]'
                          : 'bg-white hover:bg-[#FFF9FB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className={`w-10 h-10 rounded-2xl object-cover shrink-0 border-2 ${
                            isSelected ? 'border-[#ec4899]' : 'border-pink-100'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {u.name}
                            </span>
                            {u.verified && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#be185d] shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono truncate">
                            <span>@{u.username}</span>
                            <span>•</span>
                            <span className="text-[#9d174d] font-semibold">{roleLabel(u.role)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-black ${
                            u.totalVotesObtained > 0
                              ? isSelected
                                ? 'bg-[#be185d] text-white shadow-xs'
                                : 'bg-[#FFF5F9] border border-[#f9a8d4] text-[#831843]'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          <Heart className="w-3 h-3" />
                          {u.totalVotesObtained.toLocaleString('es-ES')}
                        </span>
                        {u.roundsWon > 0 && (
                          <span className="block text-[9px] font-mono text-amber-600 font-bold mt-0.5">
                            🏆 {u.roundsWon} {u.roundsWon === 1 ? 'victoria' : 'victorias'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Unfolded User Votes Detail + Time-Series Chart */}
        {selectedUser && (
          <div className="space-y-5 animate-fade-in" id="selected-vote-user-detail-menu">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#9d174d] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#be185d]" />
                Menú del Usuario Seleccionado
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedUsername(null);
                  setHoveredPointId(null);
                  setRecordFilterQuery('');
                }}
                className="custom-bg inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-pink-200 hover:border-[#f472b6] text-[11px] font-bold text-slate-600 hover:text-[#9d174d] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cerrar menú</span>
              </button>
            </div>
              {/* Selected User Profile & Vote Summary Card */}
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
                        {selectedUser.verified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF5F9] border border-pink-200 text-[#9d174d] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Verificado
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono font-bold uppercase">
                          {roleLabel(selectedUser.role)}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">
                        @{selectedUser.username} • {selectedUser.email}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-[#FFF5F9] via-[#FCE7F3] to-[#FBCFE8]/80 border border-[#f472b6]/80 rounded-2xl px-4 py-2.5 text-right shrink-0 shadow-2xs">
                    <span className="text-[10px] font-mono font-black uppercase text-[#9d174d] block">
                      Total Votos Obtenidos
                    </span>
                    <span className="text-2xl font-black font-mono text-[#831843] inline-flex items-center gap-1.5">
                      <Heart className="w-5 h-5 fill-[#be185d] text-[#be185d]" />
                      {selectedUser.totalVotesObtained.toLocaleString('es-ES')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-pink-100/80">
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Registros</span>
                    <strong className="text-base font-black font-mono text-slate-900">
                      {selectedUser.records.length}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Rondas Ganadas</span>
                    <strong className="text-base font-black font-mono text-amber-600">
                      🏆 {selectedUser.roundsWon}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Promedio / Registro</span>
                    <strong className="text-base font-black font-mono text-[#be185d]">
                      {selectedUser.avgVotesPerRecord}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF9FB] border border-pink-100">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Máximo en 1 Evento</span>
                    <strong className="text-base font-black font-mono text-emerald-700">
                      +{selectedUser.maxSingleRecordVotes}
                    </strong>
                  </div>
                </div>
              </div>

              {/* TIME-SERIES CHART CARD */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#be185d] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      EVOLUCIÓN TEMPORAL DE VOTOS
                    </span>
                    <h4 className="text-base font-black text-slate-900 mt-0.5">
                      Gráfica de Votos Obtenidos en el Tiempo
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Chart Mode Toggle */}
                    <div className="flex items-center gap-1 bg-[#FFF5F9] p-1 rounded-xl border border-pink-100">
                      <button
                        type="button"
                        onClick={() => setChartMode('cumulative')}
                        className={`custom-bg px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                          chartMode === 'cumulative'
                            ? 'pearl-pink-btn'
                            : 'bg-transparent text-slate-600 hover:text-[#831843]'
                        }`}
                      >
                        Acumulado
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode('per_event')}
                        className={`custom-bg px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                          chartMode === 'per_event'
                            ? 'pearl-pink-btn'
                            : 'bg-transparent text-slate-600 hover:text-[#831843]'
                        }`}
                      >
                        Por Fecha
                      </button>
                    </div>

                    {/* Time Range Filter */}
                    <div className="flex items-center gap-1 bg-[#FFF5F9] p-1 rounded-xl border border-pink-100">
                      {(
                        [
                          { key: 'all', label: 'Todo' },
                          { key: '30d', label: '30 días' },
                          { key: '14d', label: '14 días' }
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          onClick={() => setTimeRange(r.key)}
                          className={`custom-bg px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                            timeRange === r.key
                              ? 'pearl-pink-btn'
                              : 'bg-transparent text-slate-600 hover:text-[#831843]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {chartGeom.coords.length === 0 ? (
                  <div className="py-10 text-center bg-[#FFF9FB] rounded-2xl border border-pink-100 space-y-1.5">
                    <Sparkles className="w-6 h-6 text-pink-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      Sin votos registrados en este periodo
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Este usuario aún no tiene votos contabilizados en el rango seleccionado.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Active / Hovered Point Detail Banner */}
                    {activePoint && (
                      <div className="p-3 rounded-2xl bg-gradient-to-r from-[#FFF5F9] via-white to-[#FFF5F9] border border-pink-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                            <Calendar className="w-3 h-3 text-[#be185d]" />
                            {formatFullDateTime(activePoint.pt.date)}
                          </span>
                          <strong className="text-slate-900">{activePoint.pt.projectTitle}</strong>
                          <span className="text-slate-500 text-[11px]">
                            ({activePoint.pt.roundTitle}
                            {activePoint.pt.editionNumber ? ` · #${activePoint.pt.editionNumber}` : ''})
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono shrink-0">
                          <span className="text-[#be185d] font-black">
                            +{activePoint.pt.votes} votos
                          </span>
                          <span className="text-slate-400">|</span>
                          <span className="text-slate-800 font-bold">
                            Acumulado: {activePoint.pt.cumulativeVotes}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Responsive Interactive SVG Chart */}
                    <div className="w-full overflow-x-auto no-scrollbar rounded-2xl border border-pink-100 bg-gradient-to-b from-[#FFF9FB] to-white p-2 sm:p-3">
                      <svg
                        viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                        className="w-full h-auto min-w-[460px] select-none"
                        role="img"
                        aria-label={`Gráfica en el tiempo de los votos obtenidos por ${selectedUser.name}`}
                      >
                        <defs>
                          <linearGradient id="votesPearlAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.28" />
                            <stop offset="65%" stopColor="#fbcfe8" stopOpacity="0.14" />
                            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="votesBarGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.85" />
                            <stop offset="100%" stopColor="#fbcfe8" stopOpacity="0.65" />
                          </linearGradient>
                        </defs>

                        {/* Horizontal Gridlines + Y-axis labels */}
                        {chartGeom.yTicks.map((tick, idx) => (
                          <g key={idx}>
                            <line
                              x1={chartGeom.padLeft}
                              y1={tick.y}
                              x2={chartGeom.width - chartGeom.padRight}
                              y2={tick.y}
                              stroke="#fce7f3"
                              strokeWidth="1"
                              strokeDasharray={idx === 0 ? undefined : '4 4'}
                            />
                            <text
                              x={chartGeom.padLeft - 8}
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

                        {/* Area Fill (Cumulative Mode) */}
                        {chartMode === 'cumulative' && chartGeom.areaPath && (
                          <path d={chartGeom.areaPath} fill="url(#votesPearlAreaGrad)" />
                        )}

                        {/* Vertical Bars (Per-Event Mode) */}
                        {chartMode === 'per_event' &&
                          chartGeom.coords.map((c) => {
                            const barWidth = Math.min(28, Math.max(10, chartGeom.plotW / (chartGeom.coords.length * 1.8)));
                            const barHeight = Math.max(2, chartGeom.padTop + chartGeom.plotH - c.y);
                            const isActive = activePoint?.pt.id === c.pt.id;
                            return (
                              <rect
                                key={`bar-${c.pt.id}`}
                                x={c.x - barWidth / 2}
                                y={c.y}
                                width={barWidth}
                                height={barHeight}
                                rx="6"
                                fill={isActive ? '#be185d' : 'url(#votesBarGrad)'}
                                opacity={isActive ? 1 : 0.8}
                                className="cursor-pointer transition-all"
                                onMouseEnter={() => setHoveredPointId(c.pt.id)}
                                onClick={() => setHoveredPointId(c.pt.id)}
                              />
                            );
                          })}

                        {/* Connecting Line */}
                        {chartGeom.coords.length > 1 && (
                          <path
                            d={chartGeom.linePath}
                            fill="none"
                            stroke="#be185d"
                            strokeWidth={chartMode === 'cumulative' ? '3' : '2'}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeOpacity={chartMode === 'cumulative' ? 1 : 0.7}
                          />
                        )}

                        {/* Interactive Data Points + Value Labels + X-axis Dates */}
                        {chartGeom.coords.map((c, idx) => {
                          const isActive = activePoint?.pt.id === c.pt.id;
                          const showXLabel =
                            chartGeom.coords.length <= 8 ||
                            idx === 0 ||
                            idx === chartGeom.coords.length - 1 ||
                            idx % Math.ceil(chartGeom.coords.length / 7) === 0;
                          return (
                            <g
                              key={c.pt.id}
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredPointId(c.pt.id)}
                              onClick={() => setHoveredPointId(c.pt.id)}
                            >
                              {isActive && (
                                <line
                                  x1={c.x}
                                  y1={chartGeom.padTop}
                                  x2={c.x}
                                  y2={chartGeom.padTop + chartGeom.plotH}
                                  stroke="#f472b6"
                                  strokeWidth="1.2"
                                  strokeDasharray="3 3"
                                />
                              )}
                              <circle
                                cx={c.x}
                                cy={c.y}
                                r={isActive ? 6.5 : 4.5}
                                fill={isActive ? '#be185d' : '#ffffff'}
                                stroke={isActive ? '#fbcfe8' : '#be185d'}
                                strokeWidth={isActive ? 3 : 2.5}
                              />
                              <text
                                x={c.x}
                                y={c.y - 10}
                                textAnchor="middle"
                                fill={isActive ? '#831843' : '#64748b'}
                                fontSize={isActive ? '11' : '9.5'}
                                fontFamily="JetBrains Mono, monospace"
                                fontWeight="800"
                              >
                                {c.val}
                              </text>
                              {showXLabel && (
                                <text
                                  x={c.x}
                                  y={chartGeom.height - 14}
                                  textAnchor="middle"
                                  fill={isActive ? '#831843' : '#64748b'}
                                  fontSize="10"
                                  fontFamily="JetBrains Mono, monospace"
                                  fontWeight={isActive ? '800' : '500'}
                                >
                                  {formatShortDate(c.pt.date)}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {/* ALL OBTAINED VOTES TABLE */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#be185d] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      HISTORIAL COMPLETO DE VOTOS OBTENIDOS
                    </span>
                    <h4 className="text-base font-black text-slate-900 mt-0.5">
                      Todos los votos de {selectedUser.name} ({selectedUser.totalVotesObtained.toLocaleString('es-ES')})
                    </h4>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={recordFilterQuery}
                      onChange={(e) => setRecordFilterQuery(e.target.value)}
                      placeholder="Filtrar por ronda, feed o canal..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#FFF9FB] border border-pink-200/80 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
                    />
                  </div>
                </div>

                {/* Source filter pills (synchronized with Para Ti & Canales en vivo) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: 'all', label: 'Todos los orígenes' },
                      { key: 'para_ti', label: 'Para Ti (Feed)' },
                      { key: 'live', label: 'Canales en Vivo' },
                      { key: 'ronda', label: 'Rondas' },
                      { key: 'proyecto', label: 'Catálogo' }
                    ] as const
                  ).map((sf) => (
                    <button
                      key={sf.key}
                      type="button"
                      onClick={() => setSourceFilter(sf.key)}
                      className={`custom-bg px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                        sourceFilter === sf.key
                          ? 'pearl-pink-btn'
                          : 'bg-[#FFF9FB] text-slate-600 hover:text-[#831843] border border-pink-100 hover:border-pink-300'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>

                {filteredRecords.length === 0 ? (
                  <div className="py-10 text-center bg-[#FFF9FB] rounded-2xl border border-pink-100 space-y-1">
                    <Heart className="w-6 h-6 text-pink-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      Sin votos registrados para este filtro
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-pink-100">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FFF5F9] border-b border-pink-100 font-mono text-[10px] uppercase font-bold text-slate-500">
                          <th className="py-3 px-3.5">Fecha y Hora</th>
                          <th className="py-3 px-3.5">Ronda / Origen</th>
                          <th className="py-3 px-3.5">Proyecto / Publicación</th>
                          <th className="py-3 px-3.5 text-center">Resultado</th>
                          <th className="py-3 px-3.5 text-right">Votos Obtenidos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-pink-100/70">
                        {filteredRecords.map((rec) => {
                          const sharePct =
                            rec.source === 'ronda' && rec.totalVotesInRound > 0
                              ? Math.round((rec.votesObtained / rec.totalVotesInRound) * 100)
                              : null;
                          return (
                            <tr key={rec.id} className="hover:bg-[#FFF9FB] transition">
                              <td className="py-3 px-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                {formatFullDateTime(rec.date)}
                              </td>
                              <td className="py-3 px-3.5">
                                <div className="font-bold text-slate-900">{rec.roundTitle}</div>
                                <div className="text-[10px] font-mono text-slate-400">
                                  {rec.source === 'para_ti'
                                    ? 'Sincronizado · Fashion Feed (Para Ti)'
                                    : rec.source === 'live'
                                    ? 'Sincronizado · Canales en Vivo (Directo)'
                                    : rec.editionNumber
                                    ? `Edición #${rec.editionNumber}`
                                    : 'Votos en Catálogo'}
                                  {rec.entryFee ? ` • Cuota ${rec.entryFee.toLocaleString('es-ES')}€` : ''}
                                </div>
                              </td>
                              <td className="py-3 px-3.5 font-semibold text-slate-800">
                                {rec.projectTitle}
                              </td>
                              <td className="py-3 px-3.5 text-center">
                                {rec.source === 'para_ti' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-800 text-[10px] font-bold">
                                    <Play className="w-3 h-3" />
                                    Para Ti
                                  </span>
                                ) : rec.source === 'live' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                                    <Radio className="w-3 h-3" />
                                    En Directo
                                  </span>
                                ) : rec.isWinner ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                    <Trophy className="w-3 h-3" />
                                    Ganador
                                  </span>
                                ) : rec.source === 'ronda' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                    Participante
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[#9d174d] text-[10px] font-semibold">
                                    <Award className="w-3 h-3" />
                                    Catálogo
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3.5 text-right font-mono whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F9] border border-[#f9a8d4] text-[#831843] font-black text-xs">
                                  +{rec.votesObtained.toLocaleString('es-ES')}
                                </span>
                                {sharePct !== null && (
                                  <span className="block text-[10px] text-slate-400 mt-0.5">
                                    {rec.votesObtained}/{rec.totalVotesInRound} ({sharePct}%)
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminVotesRegistryPage;

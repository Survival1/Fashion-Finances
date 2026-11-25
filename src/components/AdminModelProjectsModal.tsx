/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  History,
  Trophy,
  Users,
  Calendar,
  Search,
  ChevronDown,
  ChevronUp,
  Coins,
  Award,
  Sparkles,
  CheckCircle2,
  Scale,
  RefreshCw,
  Crown
} from 'lucide-react';
import { ModelProfile } from '../types';
import { RoundHistoryItem, RoundSessionSummary } from './AdminRoundHistoryModal';

interface AdminModelProjectsModalProps {
  isOpen: boolean;
  selectedModelName?: string;
  selectedModelUsername?: string;
  models: ModelProfile[];
  adminUsers: any[];
  sessions: RoundSessionSummary[];
  roundHistory: RoundHistoryItem[];
  isLoading?: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

interface ModelRoundEntry {
  id: string;
  sessionId: string;
  roundTitle: string;
  entryFee: number;
  editionNumber: number;
  completedAt: string;
  status: 'completada' | 'empate_repartido';
  isTie?: boolean;
  totalPool: number;
  winnerPrize: number;
  sponsorReward: number;
  platformCommission: number;
  participantsCount: number;
  maxParticipants: number;
  totalVotesCast: number;
  sponsorName: string;
  displayModelName: string;
  displayModelUsername: string;
  displayModelAvatar: string;
  displayProjectTitle: string;
  displayVotes: number;
  wonByModel: boolean;
  modelParticipants: Array<{
    name: string;
    username: string;
    projectTitle: string;
    votes: number;
    isWinner?: boolean;
    avatar?: string;
  }>;
}

const DEFAULT_ROUNDS: RoundSessionSummary[] = [
  { id: 'sess-workers-1', title: 'Round STREETWEAR & URBAN', entryFee: 10, participantsCount: 10, maxParticipants: 10, status: 'active', totalPoolGathered: 100 },
  { id: 'sess-entrepreneurs-1', title: 'Round CASUAL & LIFESTYLE', entryFee: 100, participantsCount: 10, maxParticipants: 10, status: 'active', totalPoolGathered: 1000 },
  { id: 'sess-businessmen-1', title: 'Ronda Glamour ✨', entryFee: 1000, participantsCount: 8, maxParticipants: 10, status: 'scheduled', totalPoolGathered: 8000 },
  { id: 'sess-topmodels-1', title: 'Ronda Elegant & Classic 🤍', entryFee: 10000, participantsCount: 6, maxParticipants: 10, status: 'scheduled', totalPoolGathered: 60000 },
  { id: 'sess-investors-1', title: 'Ronda High Fashion 👠 (100k)', entryFee: 100000, participantsCount: 4, maxParticipants: 10, status: 'scheduled', totalPoolGathered: 400000 },
  { id: 'sess-millionaires-1', title: 'Ronda Elite Millionaires 💎 (1M)', entryFee: 1000000, participantsCount: 2, maxParticipants: 10, status: 'scheduled', totalPoolGathered: 2000000 }
];

function formatEuro(amount: number): string {
  return `${Number(amount || 0).toLocaleString('es-ES', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })} €`;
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

export const AdminModelProjectsModal: React.FC<AdminModelProjectsModalProps> = ({
  isOpen,
  selectedModelName,
  selectedModelUsername,
  models,
  adminUsers,
  sessions,
  roundHistory,
  isLoading = false,
  onRefresh,
  onClose
}) => {
  const effectiveSessions = useMemo(
    () => (sessions && sessions.length > 0 ? sessions : DEFAULT_ROUNDS),
    [sessions]
  );

  const [activeSessionId, setActiveSessionId] = useState<string>(effectiveSessions[0]?.id || 'sess-workers-1');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'won' | 'participated'>('all');
  const [modelScope, setModelScope] = useState<'all_models' | 'selected_model'>('all_models');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setActiveSessionId(effectiveSessions[0]?.id || 'sess-workers-1');
      setSearchQuery('');
      setStatusFilter('all');
      setModelScope('all_models');
      setExpandedId(null);
    }
  }, [isOpen, effectiveSessions]);

  // Build strict model identity lookup (exclusively registered models — zero investors)
  const modelLookup = useMemo(() => {
    const byUsername = new Map<string, { name: string; username: string; avatar: string }>();
    const byName = new Map<string, { name: string; username: string; avatar: string }>();

    for (const m of models || []) {
      const u = (m.username || '').toLowerCase().trim().replace(/^@/, '');
      const n = (m.name || '').toLowerCase().trim();
      const entry = {
        name: m.name,
        username: u || m.id,
        avatar: m.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
      };
      if (u) byUsername.set(u, entry);
      if (n) byName.set(n, entry);
    }

    for (const u of adminUsers || []) {
      if (u.role !== 'model') continue;
      const uname = String(u.username || '').toLowerCase().trim().replace(/^@/, '');
      const name = String(u.name || '').toLowerCase().trim();
      const entry = {
        name: u.name || uname,
        username: uname,
        avatar: u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
      };
      if (uname && !byUsername.has(uname)) byUsername.set(uname, entry);
      if (name && !byName.has(name)) byName.set(name, entry);
    }

    const findModel = (username?: string, name?: string) => {
      const u = (username || '').toLowerCase().trim().replace(/^@/, '');
      const n = (name || '').toLowerCase().trim();
      return (u && byUsername.get(u)) || (n && byName.get(n)) || null;
    };

    return { findModel };
  }, [models, adminUsers]);

  // Transform roundHistory into strictly Model-only entries
  const allModelRoundEntries = useMemo<ModelRoundEntry[]>(() => {
    const results: ModelRoundEntry[] = [];

    for (const item of roundHistory || []) {
      const rawParts = Array.isArray(item.participants) ? item.participants : [];
      const modelParticipants = rawParts
        .map((p) => {
          const found = modelLookup.findModel(p.username, p.name);
          if (!found) return null;
          return {
            name: p.name || found.name,
            username: (p.username || found.username).replace(/^@/, ''),
            projectTitle: p.projectTitle || item.winningProject,
            votes: Number(p.votes || 0),
            isWinner: Boolean(p.isWinner),
            avatar: found.avatar
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null)
        .sort((a, b) => b.votes - a.votes);

      const winnerModel = modelLookup.findModel(item.winnerUsername, item.winnerName);
      const wonByModel = Boolean(winnerModel);

      // Include round ONLY if at least one model won or participated
      if (!wonByModel && modelParticipants.length === 0) continue;

      const leadModel = wonByModel
        ? {
            name: item.winnerName || winnerModel!.name,
            username: (item.winnerUsername || winnerModel!.username).replace(/^@/, ''),
            avatar: item.winnerAvatar || winnerModel!.avatar,
            projectTitle: item.winningProject,
            votes: Number(item.votesReceived || 0)
          }
        : {
            name: modelParticipants[0].name,
            username: modelParticipants[0].username,
            avatar: modelParticipants[0].avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
            projectTitle: modelParticipants[0].projectTitle,
            votes: modelParticipants[0].votes
          };

      const totalPool = Number(item.totalPool || 0);
      const platformCommission = Number((totalPool * 0.10).toFixed(2));

      results.push({
        id: item.id,
        sessionId: item.sessionId,
        roundTitle: item.roundTitle,
        entryFee: Number(item.entryFee || 0),
        editionNumber: Number(item.editionNumber || 1),
        completedAt: item.completedAt || item.heldAt,
        status: item.status,
        isTie: item.isTie,
        totalPool,
        winnerPrize: Number(item.winnerPrize || 0),
        sponsorReward: Number(item.sponsorReward || 0),
        platformCommission,
        participantsCount: item.participantsCount,
        maxParticipants: item.maxParticipants,
        totalVotesCast: item.totalVotesCast,
        sponsorName: item.sponsorName,
        displayModelName: leadModel.name,
        displayModelUsername: leadModel.username,
        displayModelAvatar: leadModel.avatar,
        displayProjectTitle: leadModel.projectTitle,
        displayVotes: leadModel.votes,
        wonByModel,
        modelParticipants
      });
    }

    return results.sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
  }, [roundHistory, modelLookup]);

  // Scope by all models vs selected model
  const scopedEntries = useMemo(() => {
    if (modelScope !== 'selected_model' || (!selectedModelUsername && !selectedModelName)) {
      return allModelRoundEntries;
    }
    const normU = (selectedModelUsername || '').toLowerCase().trim().replace(/^@/, '');
    const normN = (selectedModelName || '').toLowerCase().trim();
    return allModelRoundEntries.filter((entry) => {
      if (
        (normU && entry.displayModelUsername.toLowerCase() === normU) ||
        (normN && entry.displayModelName.toLowerCase() === normN)
      ) {
        return true;
      }
      return entry.modelParticipants.some(
        (p) =>
          (normU && p.username.toLowerCase() === normU) ||
          (normN && p.name.toLowerCase() === normN)
      );
    });
  }, [allModelRoundEntries, modelScope, selectedModelUsername, selectedModelName]);

  // Count per session for the horizontal tabs
  const countsBySession = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of scopedEntries) {
      map[e.sessionId] = (map[e.sessionId] || 0) + 1;
    }
    return map;
  }, [scopedEntries]);

  const activeSession = useMemo(
    () => effectiveSessions.find((s) => s.id === activeSessionId) || effectiveSessions[0],
    [effectiveSessions, activeSessionId]
  );

  const sessionEntries = useMemo(() => {
    if (activeSessionId === 'ALL') return scopedEntries;
    return scopedEntries.filter((e) => e.sessionId === activeSessionId);
  }, [scopedEntries, activeSessionId]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessionEntries.filter((item) => {
      if (statusFilter === 'won' && !item.wonByModel) return false;
      if (statusFilter === 'participated' && item.wonByModel) return false;
      if (!q) return true;
      return (
        `#${item.editionNumber}`.includes(q) ||
        String(item.editionNumber).includes(q) ||
        item.displayModelName.toLowerCase().includes(q) ||
        item.displayModelUsername.toLowerCase().includes(q) ||
        item.displayProjectTitle.toLowerCase().includes(q) ||
        item.sponsorName.toLowerCase().includes(q) ||
        item.modelParticipants.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.username.toLowerCase().includes(q) ||
            p.projectTitle.toLowerCase().includes(q)
        ) ||
        formatDateTime(item.completedAt).toLowerCase().includes(q)
      );
    });
  }, [sessionEntries, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    return {
      totalEditions: sessionEntries.length,
      totalPool: sessionEntries.reduce((acc, i) => acc + (i.totalPool || 0), 0),
      totalPrizes: sessionEntries.reduce((acc, i) => acc + (i.wonByModel ? i.winnerPrize || 0 : 0), 0),
      totalCommissions: sessionEntries.reduce((acc, i) => acc + (i.platformCommission || 0), 0)
    };
  }, [sessionEntries]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-4 bg-[#fdf2f8]/85 backdrop-blur-xl animate-fade-in font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Historial de Proyectos Participados de Modelos"
      onClick={onClose}
      id="modal-admin-model-projects-history"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-[32px] border-2 border-pink-200/90 shadow-[0_25px_80px_rgba(219,39,119,0.20)] flex flex-col overflow-hidden text-slate-800 bg-gradient-to-br from-[#FFF5F8] via-[#FFFFFF] to-[#FFF0F5]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-pink-200/80 bg-gradient-to-r from-[#FFF0F5] via-white to-[#FFF0F5] flex items-start sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-white via-[#FCE7F3] to-[#FBCFE8] border border-[#f472b6]/80 text-[#9d174d] flex items-center justify-center shrink-0 shadow-sm">
              <Crown className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="text-left min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#be185d] font-mono">
                  HISTORIAL DE PROYECTOS · SOLO MODELOS
                </span>
                {activeSessionId !== 'ALL' && activeSession && (
                  <span className="px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                    CUOTA: {activeSession.entryFee.toLocaleString('es-ES')} €
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-2xl font-serif font-black text-slate-900 tracking-tight truncate mt-0.5">
                {activeSessionId === 'ALL'
                  ? 'Todas las Rondas de Modelos'
                  : activeSession?.title || 'Proyectos de Modelos'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="custom-bg w-9 h-9 rounded-full bg-white hover:bg-[#FCE7F3] text-[#831843] border border-[#f9a8d4] flex items-center justify-center transition cursor-pointer shadow-2xs"
              title="Actualizar historial"
              aria-label="Actualizar historial"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="custom-bg w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-white via-[#FFF5F9] to-[#FCE7F3] hover:to-[#FBCFE8] active:scale-95 text-[#831843] flex items-center justify-center transition cursor-pointer border border-[#f9a8d4] shadow-xs"
              title="Cerrar Historial"
              aria-label="Cerrar Historial"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Round Tabs (mirrors z.png) */}
        <div className="px-4 py-2.5 bg-[#FFF9FB] border-b border-pink-100 overflow-x-auto no-scrollbar shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {effectiveSessions.map((sess) => {
              const isSelected = activeSessionId === sess.id;
              const count = countsBySession[sess.id] ?? 0;
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => {
                    setActiveSessionId(sess.id);
                    setExpandedId(null);
                  }}
                  className={`custom-bg flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'pearl-pink-btn'
                      : 'bg-white hover:bg-[#FFF5F9] text-slate-600 hover:text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6]'
                  }`}
                >
                  <span>{sess.title}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black ${
                      isSelected ? 'bg-white/80 text-[#831843]' : 'bg-pink-50 text-[#be185d]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setActiveSessionId('ALL');
                setExpandedId(null);
              }}
              className={`custom-bg flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                activeSessionId === 'ALL'
                  ? 'pearl-pink-btn'
                  : 'bg-white hover:bg-[#FFF5F9] text-slate-600 hover:text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6]'
              }`}
            >
              <span>Todas las Rondas</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black ${
                  activeSessionId === 'ALL' ? 'bg-white/80 text-[#831843]' : 'bg-pink-50 text-[#be185d]'
                }`}
              >
                {scopedEntries.length}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-left no-scrollbar">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ediciones</span>
                <History className="w-4 h-4 text-[#be185d]" />
              </div>
              <p className="text-xl font-black text-slate-900 font-mono mt-1">
                {summary.totalEditions}
              </p>
              <span className="text-[10px] text-slate-500">Rondas con modelos</span>
            </div>

            <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Bolsa Total</span>
                <Coins className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-xl font-black text-slate-900 font-mono mt-1">
                {formatEuro(summary.totalPool)}
              </p>
              <span className="text-[10px] text-slate-500">Capital acumulado</span>
            </div>

            <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Premios (80%)</span>
                <Trophy className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xl font-black text-emerald-700 font-mono mt-1">
                {formatEuro(summary.totalPrizes)}
              </p>
              <span className="text-[10px] text-slate-500">Entregados a modelos</span>
            </div>

            <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Comisión (10%)</span>
                <Award className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-xl font-black text-purple-700 font-mono mt-1">
                {formatEuro(summary.totalCommissions)}
              </p>
              <span className="text-[10px] text-slate-500">Escrow plataforma</span>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por edición (#), modelo, proyecto o patrocinador..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-pink-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'all', label: 'Todas' },
                  { key: 'won', label: 'Ganadas' },
                  { key: 'participated', label: 'Participadas' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`custom-bg px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    statusFilter === tab.key
                      ? 'pearl-pink-btn'
                      : 'bg-white text-slate-600 hover:text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              {selectedModelName && (
                <>
                  <span className="w-px h-5 bg-pink-200 mx-0.5 hidden sm:inline-block" />
                  <button
                    type="button"
                    onClick={() =>
                      setModelScope((prev) =>
                        prev === 'all_models' ? 'selected_model' : 'all_models'
                      )
                    }
                    className={`custom-bg inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                      modelScope === 'selected_model'
                        ? 'pearl-pink-btn'
                        : 'bg-white text-slate-600 hover:text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6]'
                    }`}
                  >
                    <Crown className="w-3 h-3" />
                    <span>
                      {modelScope === 'selected_model'
                        ? `Solo ${selectedModelName}`
                        : `Filtrar: ${selectedModelName}`}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Model Editions List */}
          {isLoading ? (
            <div className="py-12 text-center space-y-2 bg-white rounded-2xl border border-pink-100">
              <RefreshCw className="w-6 h-6 text-[#be185d] animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Cargando proyectos de modelos...</p>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-12 text-center space-y-2 bg-white rounded-2xl border border-pink-100">
              <Crown className="w-8 h-8 text-pink-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                {modelScope === 'selected_model' && selectedModelName
                  ? `${selectedModelName} no tiene proyectos registrados en esta ronda`
                  : 'No hay rondas con participación de modelos que coincidan'}
              </p>
              <p className="text-xs text-slate-500">
                {modelScope === 'selected_model'
                  ? 'Prueba cambiando de ronda o selecciona "Todos los Modelos" para ver el historial general de modelos.'
                  : 'Prueba seleccionando otra categoría de ronda o ajustando los filtros.'}
              </p>
              {modelScope === 'selected_model' && (
                <button
                  type="button"
                  onClick={() => setModelScope('all_models')}
                  className="pearl-pink-btn custom-bg mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Ver todos los modelos
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((item) => {
                const isExpanded = expandedId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-pink-100/90 hover:border-pink-300/90 shadow-2xs transition overflow-hidden"
                  >
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Left: Edition + Model + Project */}
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={item.displayModelAvatar}
                            alt={item.displayModelName}
                            className="w-12 h-12 rounded-2xl object-cover border-2 border-pink-200 shadow-2xs"
                          />
                          <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFF5F9] to-[#FBCFE8] border border-[#f472b6] text-[#831843] text-[9px] font-mono font-black shadow-2xs">
                            #{item.editionNumber}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-black text-[#831843] bg-[#FFF5F9] border border-pink-200 px-2 py-0.5 rounded-full">
                              Edición #{item.editionNumber}
                            </span>
                            {activeSessionId === 'ALL' && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {item.roundTitle}
                              </span>
                            )}
                            {item.wonByModel ? (
                              item.status === 'empate_repartido' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                  <Scale className="w-3 h-3" />
                                  Empate Repartido
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Ganada por Modelo
                                </span>
                              )
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[#9d174d] text-[10px] font-bold">
                                <Crown className="w-3 h-3" />
                                Participación Modelo
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                              <Calendar className="w-3 h-3 text-pink-400" />
                              {formatDateTime(item.completedAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {item.wonByModel ? (
                              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                            ) : (
                              <Crown className="w-4 h-4 text-[#be185d] shrink-0" />
                            )}
                            <h4 className="text-sm font-black text-slate-900 truncate">
                              {item.displayProjectTitle}
                            </h4>
                            <span className="text-xs text-slate-500">
                              por <strong className="text-slate-800">{item.displayModelName}</strong>{' '}
                              <span className="font-mono text-[11px] text-slate-400">@{item.displayModelUsername}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              <strong className="text-slate-700">{item.modelParticipants.length}</strong>{' '}
                              {item.modelParticipants.length === 1 ? 'modelo participante' : 'modelos participantes'}
                            </span>
                            <span>
                              Votos modelo:{' '}
                              <strong className="text-[#be185d] font-mono">
                                {item.displayVotes}/{item.totalVotesCast}
                              </strong>
                            </span>
                            <span>
                              Patrocinador: <strong className="text-slate-700">{item.sponsorName}</strong> (
                              {formatEuro(item.sponsorReward)})
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Financial Metrics + Expand Acta */}
                      <div className="flex items-center justify-between lg:justify-end gap-3 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                        <div className="flex items-center gap-3 text-right font-mono">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Bolsa</span>
                            <strong className="text-xs sm:text-sm font-black text-slate-900">
                              {formatEuro(item.totalPool)}
                            </strong>
                          </div>
                          <div className="w-px h-7 bg-slate-100" />
                          <div>
                            <span className="text-[9px] uppercase font-bold text-emerald-600 block">Premio 80%</span>
                            <strong className="text-xs sm:text-sm font-black text-emerald-700">
                              {formatEuro(item.winnerPrize)}
                            </strong>
                          </div>
                          <div className="w-px h-7 bg-slate-100" />
                          <div>
                            <span className="text-[9px] uppercase font-bold text-purple-600 block">Comisión</span>
                            <strong className="text-xs sm:text-sm font-black text-purple-700">
                              {formatEuro(item.platformCommission)}
                            </strong>
                          </div>
                        </div>

                        {item.modelParticipants.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="custom-bg flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFF5F9] text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6] text-[11px] font-bold transition cursor-pointer shrink-0"
                          >
                            <span>Acta</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Voting Breakdown — ONLY Models */}
                    {isExpanded && item.modelParticipants.length > 0 && (
                      <div className="px-4 pb-4 pt-3 bg-[#FFF9FB]/90 border-t border-pink-100 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-black uppercase text-[#9d174d] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Acta de Modelos Participantes — Edición #{item.editionNumber}
                          </span>
                          <span className="font-mono text-slate-500">
                            Modelos en esta edición: <strong>{item.modelParticipants.length}</strong>
                          </span>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-pink-100 bg-white">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-pink-50/50 border-b border-pink-100 font-mono text-[10px] uppercase font-bold text-slate-500">
                                <th className="py-2 px-3">Pos.</th>
                                <th className="py-2 px-3">Modelo</th>
                                <th className="py-2 px-3">Proyecto Presentado</th>
                                <th className="py-2 px-3 text-right">Votos</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {item.modelParticipants.map((p, pIdx) => {
                                const pct =
                                  item.totalVotesCast > 0
                                    ? Math.round((p.votes / item.totalVotesCast) * 100)
                                    : 0;
                                return (
                                  <tr
                                    key={`${item.id}-${p.username}-${pIdx}`}
                                    className={p.isWinner ? 'bg-[#FFF5F9]/70' : ''}
                                  >
                                    <td className="py-2 px-3 font-mono font-black text-slate-700">
                                      {p.isWinner ? '🏆 1º' : `${pIdx + 1}º`}
                                    </td>
                                    <td className="py-2 px-3">
                                      <span className="font-bold text-slate-900">{p.name}</span>{' '}
                                      <span className="font-mono text-[10px] text-slate-400">@{p.username}</span>
                                    </td>
                                    <td className="py-2 px-3 font-medium text-slate-700">
                                      {p.projectTitle}
                                      {p.isWinner && (
                                        <span className="ml-2 px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-bold">
                                          Ganador
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono">
                                      <span className="font-black text-[#be185d]">{p.votes}</span>
                                      <span className="text-[10px] text-slate-400 ml-1">({pct}%)</span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:px-6 bg-gradient-to-r from-[#FFF7F9] via-white to-[#FFF7F9] border-t border-pink-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            Mostrando <strong className="text-slate-800">{filteredEntries.length}</strong> de{' '}
            <strong className="text-slate-800">{sessionEntries.length}</strong> rondas de modelos en{' '}
            <strong className="text-[#831843]">
              {activeSessionId === 'ALL' ? 'Todas las Rondas' : activeSession?.title}
            </strong>
            .
          </span>

          <button
            type="button"
            onClick={onClose}
            className="pearl-pink-btn custom-bg w-full sm:w-auto px-7 py-2.5 rounded-full active:scale-95 font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Cerrar Historial
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminModelProjectsModal;

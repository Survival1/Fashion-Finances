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
  RefreshCw
} from 'lucide-react';

export interface RoundHistoryParticipant {
  name: string;
  username: string;
  projectTitle: string;
  votes: number;
  isWinner?: boolean;
}

export interface RoundHistoryItem {
  id: string;
  sessionId: string;
  editionNumber: number;
  roundTitle: string;
  entryFee: number;
  heldAt: string;
  completedAt: string;
  participantsCount: number;
  maxParticipants: number;
  totalPool: number;
  winnerPrize: number;
  sponsorReward: number;
  platformCommission: number;
  winnerName: string;
  winnerUsername: string;
  winnerAvatar: string;
  winningProject: string;
  votesReceived: number;
  totalVotesCast: number;
  sponsorName: string;
  isTie?: boolean;
  coWinners?: string[];
  status: 'completada' | 'empate_repartido';
  participants: RoundHistoryParticipant[];
}

export interface RoundSessionSummary {
  id: string;
  title: string;
  entryFee: number;
  participantsCount: number;
  maxParticipants: number;
  status: string;
  votingPhaseActive?: boolean;
  totalPoolGathered: number;
  commissionRate?: number;
}

interface AdminRoundHistoryModalProps {
  isOpen: boolean;
  selectedSession: RoundSessionSummary | null;
  allSessions: RoundSessionSummary[];
  historyItems: RoundHistoryItem[];
  allHistoryCounts: Record<string, number>;
  isLoading: boolean;
  onSelectSession: (session: RoundSessionSummary) => void;
  onRefresh: () => void;
  onClose: () => void;
}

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

export const AdminRoundHistoryModal: React.FC<AdminRoundHistoryModalProps> = ({
  isOpen,
  selectedSession,
  allSessions,
  historyItems,
  allHistoryCounts,
  isLoading,
  onSelectSession,
  onRefresh,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completada' | 'empate_repartido'>('all');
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
    setSearchQuery('');
    setStatusFilter('all');
    setExpandedId(null);
  }, [selectedSession?.id]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return historyItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `#${item.editionNumber}`.includes(q) ||
        String(item.editionNumber).includes(q) ||
        item.winnerName.toLowerCase().includes(q) ||
        item.winnerUsername.toLowerCase().includes(q) ||
        item.winningProject.toLowerCase().includes(q) ||
        item.sponsorName.toLowerCase().includes(q) ||
        formatDateTime(item.completedAt).toLowerCase().includes(q)
      );
    });
  }, [historyItems, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    return {
      totalEditions: historyItems.length,
      totalPool: historyItems.reduce((acc, i) => acc + (i.totalPool || 0), 0),
      totalPrizes: historyItems.reduce((acc, i) => acc + (i.winnerPrize || 0), 0),
      totalCommissions: historyItems.reduce((acc, i) => acc + Number(((i.totalPool || 0) * 0.10).toFixed(2)), 0)
    };
  }, [historyItems]);

  if (!isOpen || !selectedSession) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-4 bg-[#fdf2f8]/85 backdrop-blur-xl animate-fade-in font-sans"
      role="dialog"
      aria-modal="true"
      aria-label={`Historial de ${selectedSession.title}`}
      onClick={onClose}
      id="modal-admin-round-history"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-[32px] border-2 border-pink-200/90 shadow-[0_25px_80px_rgba(219,39,119,0.20)] flex flex-col overflow-hidden text-slate-800 bg-gradient-to-br from-[#FFF5F8] via-[#FFFFFF] to-[#FFF0F5]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-pink-200/80 bg-gradient-to-r from-[#FFF0F5] via-white to-[#FFF0F5] flex items-start sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-white via-[#FCE7F3] to-[#FBCFE8] border border-[#f472b6]/80 text-[#9d174d] flex items-center justify-center shrink-0 shadow-sm">
              <History className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="text-left min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#be185d] font-mono">
                  HISTORIAL DE RONDAS CELEBRADAS
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-pink-200 text-[10px] font-mono font-bold text-[#831843]">
                  CUOTA: {selectedSession.entryFee.toLocaleString('es-ES')} €
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-serif font-black text-slate-900 tracking-tight truncate mt-0.5">
                {selectedSession.title}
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

        {/* Quick Switch Between the 6 Rounds */}
        <div className="px-4 py-2.5 bg-[#FFF9FB] border-b border-pink-100 overflow-x-auto no-scrollbar shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {allSessions.map((sess) => {
              const isSelected = sess.id === selectedSession.id;
              const count = allHistoryCounts[sess.id] ?? 0;
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => onSelectSession(sess)}
                  className={`custom-bg flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'pearl-pink-btn'
                      : 'bg-white hover:bg-[#FFF5F9] text-slate-600 hover:text-[#831843] border border-[#fbcfe8] hover:border-[#f472b6]'
                  }`}
                >
                  <span>{sess.title}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black ${
                    isSelected ? 'bg-white/80 text-[#831843]' : 'bg-pink-50 text-[#be185d]'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-left no-scrollbar">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ediciones</span>
                <History className="w-4 h-4 text-[#be185d]" />
              </div>
              <p className="text-xl font-black text-slate-900 font-mono mt-1">
                {summary.totalEditions}
              </p>
              <span className="text-[10px] text-slate-500">Rondas celebradas</span>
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
              <span className="text-[10px] text-slate-500">Entregados a ganadores</span>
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
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por edición (#), ganador, proyecto o patrocinador..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-pink-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#f472b6]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { key: 'all', label: 'Todas' },
                  { key: 'completada', label: 'Completadas' },
                  { key: 'empate_repartido', label: 'Con Empate' }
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
            </div>
          </div>

          {/* Editions List */}
          {isLoading ? (
            <div className="py-12 text-center space-y-2 bg-white rounded-2xl border border-pink-100">
              <RefreshCw className="w-6 h-6 text-[#be185d] animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Cargando historial de rondas celebradas...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-2 bg-white rounded-2xl border border-pink-100">
              <History className="w-8 h-8 text-pink-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No hay rondas celebradas que coincidan</p>
              <p className="text-xs text-slate-500">
                Prueba con otro filtro o completa una nueva mesa en esta categoría.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const isExpanded = expandedId === item.id;
                const sortedParticipants = [...(item.participants || [])].sort((a, b) => b.votes - a.votes);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-pink-100/90 hover:border-pink-300/90 shadow-2xs transition overflow-hidden"
                  >
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Left: Edition + Winner + Project */}
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={item.winnerAvatar}
                            alt={item.winnerName}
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
                            {item.status === 'empate_repartido' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                <Scale className="w-3 h-3" />
                                Empate Repartido
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                Completada
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                              <Calendar className="w-3 h-3 text-pink-400" />
                              {formatDateTime(item.completedAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                            <h4 className="text-sm font-black text-slate-900 truncate">
                              {item.winningProject}
                            </h4>
                            <span className="text-xs text-slate-500">
                              por <strong className="text-slate-800">{item.winnerName}</strong>{' '}
                              <span className="font-mono text-[11px] text-slate-400">@{item.winnerUsername}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              <strong className="text-slate-700">{item.participantsCount}/{item.maxParticipants}</strong> participantes
                            </span>
                            <span>
                              Votos ganador: <strong className="text-[#be185d] font-mono">{item.votesReceived}/{item.totalVotesCast}</strong>
                            </span>
                            <span>
                              Patrocinador: <strong className="text-slate-700">{item.sponsorName}</strong> ({formatEuro(item.sponsorReward)})
                            </span>
                            {item.isTie && item.coWinners && item.coWinners.length > 0 && (
                              <span className="text-amber-700 font-semibold">
                                Co-ganador: {item.coWinners.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Financial Metrics + Expand Button */}
                      <div className="flex items-center justify-between lg:justify-end gap-3 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                        <div className="flex items-center gap-3 text-right font-mono">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Bolsa</span>
                            <strong className="text-xs sm:text-sm font-black text-slate-900">{formatEuro(item.totalPool)}</strong>
                          </div>
                          <div className="w-px h-7 bg-slate-100" />
                          <div>
                            <span className="text-[9px] uppercase font-bold text-emerald-600 block">Premio 80%</span>
                            <strong className="text-xs sm:text-sm font-black text-emerald-700">{formatEuro(item.winnerPrize)}</strong>
                          </div>
                          <div className="w-px h-7 bg-slate-100" />
                          <div>
                            <span className="text-[9px] uppercase font-bold text-purple-600 block">Comisión</span>
                            <strong className="text-xs sm:text-sm font-black text-purple-700">{formatEuro(item.platformCommission)}</strong>
                          </div>
                        </div>

                        {sortedParticipants.length > 0 && (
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

                    {/* Expanded Voting Breakdown */}
                    {isExpanded && sortedParticipants.length > 0 && (
                      <div className="px-4 pb-4 pt-3 bg-[#FFF9FB]/90 border-t border-pink-100 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-black uppercase text-[#9d174d] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Acta de Votación y Proyectos Participantes — Edición #{item.editionNumber}
                          </span>
                          <span className="font-mono text-slate-500">
                            Total votos emitidos: <strong>{item.totalVotesCast}</strong>
                          </span>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-pink-100 bg-white">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-pink-50/50 border-b border-pink-100 font-mono text-[10px] uppercase font-bold text-slate-500">
                                <th className="py-2 px-3">Pos.</th>
                                <th className="py-2 px-3">Participante</th>
                                <th className="py-2 px-3">Proyecto Presentado</th>
                                <th className="py-2 px-3 text-right">Votos</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {sortedParticipants.map((p, pIdx) => {
                                const pct = item.totalVotesCast > 0 ? Math.round((p.votes / item.totalVotesCast) * 100) : 0;
                                return (
                                  <tr key={`${item.id}-${p.username}-${pIdx}`} className={p.isWinner ? 'bg-[#FFF5F9]/70' : ''}>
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
            Mostrando <strong className="text-slate-800">{filteredItems.length}</strong> de{' '}
            <strong className="text-slate-800">{historyItems.length}</strong> rondas celebradas en{' '}
            <strong className="text-[#831843]">{selectedSession.title}</strong>.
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

export default AdminRoundHistoryModal;

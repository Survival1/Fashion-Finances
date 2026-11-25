/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Video,
  Play,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Clock,
  Calendar,
  Flag,
  History,
  Trash2,
  RefreshCw,
  Shield,
  Crown,
  FolderKanban,
  User,
  X,
  RotateCcw,
  Ban
} from 'lucide-react';
import { resolveProjectVideoUrl } from '../utils/projectVideoStorage';
import { sanitizeClientMediaUrl } from '../utils/adminContentSync';

export type AdminVideoStatus = 'pending_review' | 'published' | 'rejected' | 'reported' | 'withdrawn';

export interface AdminVideoItem {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  uploaderId: string;
  uploaderName: string;
  uploaderUsername: string;
  uploaderAvatar?: string;
  modelId?: string;
  modelName?: string;
  projectId?: string;
  projectTitle?: string;
  category: string;
  publishedAt: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  status: AdminVideoStatus;
  reportsCount: number;
  reportReasons?: Array<{
    id: string;
    reportedBy: string;
    reason: string;
    createdAt: string;
  }>;
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  source?: string;
}

export interface AdminVideoModerationItem {
  id: string;
  videoId: string;
  videoTitle: string;
  uploaderUsername: string;
  previousStatus: AdminVideoStatus;
  newStatus: AdminVideoStatus;
  action: string;
  reason: string;
  operatorName: string;
  operatorRole: 'admin' | 'moderator';
  timestamp: string;
}

export interface AdminVideosPayload {
  operatorRole: 'admin' | 'moderator';
  stats: {
    total: number;
    published: number;
    pendingReview: number;
    reported: number;
    rejected: number;
    withdrawn: number;
  };
  categories: string[];
  videos: AdminVideoItem[];
  moderationHistory: AdminVideoModerationItem[];
}

interface AdminVideosManagementPageProps {
  data: AdminVideosPayload | null;
  isLoading: boolean;
  operatorRole: 'admin' | 'moderator';
  onChangeOperatorRole: (role: 'admin' | 'moderator') => void;
  onRefresh: () => void;
  onUpdateVideoStatus: (
    videoId: string,
    status: AdminVideoStatus,
    reason?: string,
    dismissReports?: boolean
  ) => Promise<boolean>;
  onReportVideo: (videoId: string, reason: string) => Promise<boolean>;
}

const STATUS_META: Record<
  AdminVideoStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pending_review: {
    label: 'Pendiente de revisión',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    dotClass: 'bg-amber-500'
  },
  published: {
    label: 'Publicado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    dotClass: 'bg-emerald-500'
  },
  rejected: {
    label: 'Rechazado',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
    dotClass: 'bg-rose-500'
  },
  reported: {
    label: 'Denunciado',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200/80',
    dotClass: 'bg-orange-500'
  },
  withdrawn: {
    label: 'Retirado',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200/80',
    dotClass: 'bg-slate-500'
  }
};

function formatDateEs(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function AdminVideosManagementPage({
  data,
  isLoading,
  operatorRole,
  onChangeOperatorRole,
  onRefresh,
  onUpdateVideoStatus,
  onReportVideo
}: AdminVideosManagementPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'reported' | 'history'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminVideoStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');

  // Video Player & Detail Modal
  const [playingVideo, setPlayingVideo] = useState<AdminVideoItem | null>(null);
  const [resolvedPlayUrl, setResolvedPlayUrl] = useState<string>('');
  const [isResolvingVideo, setIsResolvingVideo] = useState(false);

  // Moderation Action Modal (Reject / Withdraw / Report / Pending)
  const [actionModal, setActionModal] = useState<{
    video: AdminVideoItem;
    type: 'reject' | 'withdraw' | 'report' | 'pending_review';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resolve video URL (supports IndexedDB idb-project-video:// and standard MP4 URLs)
  useEffect(() => {
    let cancelled = false;
    if (!playingVideo) {
      setResolvedPlayUrl('');
      return;
    }
    const safeUrl = sanitizeClientMediaUrl(playingVideo.videoUrl);
    if (!safeUrl) {
      setResolvedPlayUrl('');
      return;
    }
    setIsResolvingVideo(true);
    resolveProjectVideoUrl(safeUrl)
      .then((resolved) => {
        if (!cancelled) {
          setResolvedPlayUrl(sanitizeClientMediaUrl(resolved || safeUrl));
        }
      })
      .finally(() => {
        if (!cancelled) setIsResolvingVideo(false);
      });
    return () => {
      cancelled = true;
    };
  }, [playingVideo]);

  const videos = data?.videos || [];
  const categories = data?.categories || [];
  const moderationHistory = data?.moderationHistory || [];
  const stats = data?.stats || {
    total: videos.length,
    published: videos.filter((v) => v.status === 'published').length,
    pendingReview: videos.filter((v) => v.status === 'pending_review').length,
    reported: videos.filter((v) => v.status === 'reported').length,
    rejected: videos.filter((v) => v.status === 'rejected').length,
    withdrawn: videos.filter((v) => v.status === 'withdrawn').length
  };

  // Filtered video list
  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    return videos.filter((v) => {
      if (activeSubTab === 'reported' && v.status !== 'reported' && (v.reportsCount || 0) === 0) {
        return false;
      }
      if (activeSubTab === 'catalog' && statusFilter !== 'all' && v.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && v.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      const pubMs = new Date(v.publishedAt).getTime();
      if (dateRangeFilter === 'today') {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        if (pubMs < startOfDay.getTime()) return false;
      } else if (dateRangeFilter === '7d') {
        if (now - pubMs > 7 * 86400000) return false;
      } else if (dateRangeFilter === '30d') {
        if (now - pubMs > 30 * 86400000) return false;
      } else if (dateRangeFilter === 'custom') {
        if (customDateFrom) {
          const fromMs = new Date(customDateFrom).getTime();
          if (!Number.isNaN(fromMs) && pubMs < fromMs) return false;
        }
        if (customDateTo) {
          const toMs = new Date(customDateTo).getTime() + 86400000 - 1;
          if (!Number.isNaN(toMs) && pubMs > toMs) return false;
        }
      }

      if (q) {
        const hay = `${v.title} ${v.description} ${v.uploaderName} ${v.uploaderUsername} ${v.modelName || ''} ${v.projectTitle || ''} ${v.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    videos,
    activeSubTab,
    statusFilter,
    categoryFilter,
    dateRangeFilter,
    customDateFrom,
    customDateTo,
    searchQuery
  ]);

  // Keep playingVideo synced after moderation mutations
  useEffect(() => {
    if (!playingVideo) return;
    const fresh = videos.find((v) => v.id === playingVideo.id);
    if (fresh && fresh !== playingVideo) {
      setPlayingVideo(fresh);
    }
  }, [videos, playingVideo]);

  const handleQuickApprove = async (video: AdminVideoItem, dismissReports = false) => {
    setIsSubmitting(true);
    try {
      await onUpdateVideoStatus(
        video.id,
        'published',
        dismissReports ? 'Denuncia revisada y publicación aprobada.' : 'Publicación verificada y aprobada.',
        dismissReports
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmActionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    const cleanReason = actionReason.trim();
    if ((actionModal.type === 'reject' || actionModal.type === 'withdraw' || actionModal.type === 'report') && !cleanReason) {
      return;
    }

    setIsSubmitting(true);
    try {
      let ok = false;
      if (actionModal.type === 'report') {
        ok = await onReportVideo(actionModal.video.id, cleanReason);
      } else if (actionModal.type === 'reject') {
        ok = await onUpdateVideoStatus(actionModal.video.id, 'rejected', cleanReason);
      } else if (actionModal.type === 'withdraw') {
        ok = await onUpdateVideoStatus(actionModal.video.id, 'withdrawn', cleanReason);
      } else if (actionModal.type === 'pending_review') {
        ok = await onUpdateVideoStatus(
          actionModal.video.id,
          'pending_review',
          cleanReason || 'Enviado a cola de revisión editorial.'
        );
      }
      if (ok) {
        setActionModal(null);
        setActionReason('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-videos">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono inline-flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5" />
            MODERACIÓN MULTIMEDIA Y AUDITORÍA
          </span>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
            Gestión de Vídeos ({stats.total})
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl mt-0.5 leading-relaxed">
            Supervisión, reproducción directa y control editorial de todos los vídeos subidos por usuarios, modelos y proyectos en Fashion Finances. Cada intervención queda registrada en auditoría.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Access Selector */}
          <div className="flex items-center gap-1.5 bg-[#FFF5F8] border border-pink-200/80 rounded-xl px-2.5 py-1.5">
            <Shield className="w-3.5 h-3.5 text-rose-600" />
            <span className="text-[10px] font-mono font-bold uppercase text-slate-500">Permiso activo:</span>
            <select
              value={operatorRole}
              onChange={(e) => onChangeOperatorRole(e.target.value as 'admin' | 'moderator')}
              className="bg-white border border-pink-200 rounded-lg px-2 py-0.5 text-[11px] font-extrabold text-slate-800 focus:outline-none focus:border-rose-500 cursor-pointer"
            >
              <option value="admin">Administrador</option>
              <option value="moderator">Moderador</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl border border-pink-200 bg-white hover:bg-rose-50/60 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-rose-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('catalog');
            setStatusFilter('all');
          }}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Total de Vídeos
            </span>
            <div className="p-2 rounded-xl bg-pink-50 text-[#fe2c55]">
              <Video className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-slate-950">{stats.total}</div>
          <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
            {stats.rejected} rechazados · {stats.withdrawn} retirados
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('catalog');
            setStatusFilter('published');
          }}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Vídeos Publicados
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-emerald-700">{stats.published}</div>
          <p className="text-[11px] text-emerald-600 mt-1.5 font-semibold">
            Activos y visibles en la plataforma
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('catalog');
            setStatusFilter('pending_review');
          }}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Pendientes de Revisión
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-amber-700">{stats.pendingReview}</div>
          <p className="text-[11px] text-amber-600 mt-1.5 font-semibold">
            En espera de validación editorial
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('reported')}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Vídeos Denunciados
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-rose-600">{stats.reported}</div>
          <p className="text-[11px] text-rose-600 mt-1.5 font-semibold">
            Requieren revisión de moderación
          </p>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('catalog')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'catalog'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>Catálogo de Vídeos ({videos.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('reported')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'reported'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Vídeos Denunciados ({stats.reported})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('history')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'history'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Historial de Moderación ({moderationHistory.length})</span>
        </button>
      </div>

      {/* CATALOG / REPORTED VIEW */}
      {(activeSubTab === 'catalog' || activeSubTab === 'reported') && (
        <div className="space-y-4">
          {/* Search & Multi-Filters Bar */}
          <div className="bg-white rounded-3xl border border-pink-100/90 p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {/* Search by user, model or project */}
              <div className="relative xl:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por usuario, @handle, modelo, proyecto o título..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Category Filter */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-transparent py-2 text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="all">Todas las categorías</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Filter */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={dateRangeFilter}
                  onChange={(e) => setDateRangeFilter(e.target.value as any)}
                  className="w-full bg-transparent py-2 text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="all">Cualquier fecha</option>
                  <option value="today">Publicados hoy</option>
                  <option value="7d">Últimos 7 días</option>
                  <option value="30d">Últimos 30 días</option>
                  <option value="custom">Rango personalizado</option>
                </select>
              </div>
            </div>

            {dateRangeFilter === 'custom' && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="text-[11px] font-bold text-slate-600 flex items-center gap-2">
                  <span>Desde:</span>
                  <input
                    type="date"
                    value={customDateFrom}
                    onChange={(e) => setCustomDateFrom(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600 flex items-center gap-2">
                  <span>Hasta:</span>
                  <input
                    type="date"
                    value={customDateTo}
                    onChange={(e) => setCustomDateTo(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
                  />
                </label>
              </div>
            )}

            {/* Status Filter Pills */}
            {activeSubTab === 'catalog' && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                {(
                  [
                    { id: 'all', label: `Todos (${stats.total})` },
                    { id: 'pending_review', label: `Pendiente de revisión (${stats.pendingReview})` },
                    { id: 'published', label: `Publicado (${stats.published})` },
                    { id: 'rejected', label: `Rechazado (${stats.rejected})` },
                    { id: 'reported', label: `Denunciado (${stats.reported})` },
                    { id: 'withdrawn', label: `Retirado (${stats.withdrawn})` }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                      statusFilter === tab.id
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-pink-50 hover:text-rose-700 border border-slate-200/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Videos Grid */}
          {filteredVideos.length === 0 ? (
            <div className="bg-white rounded-3xl border border-pink-100/90 p-12 text-center shadow-xs">
              <Video className="w-10 h-10 text-pink-300 mx-auto mb-3" />
              <p className="text-sm font-extrabold text-slate-800">
                {activeSubTab === 'reported'
                  ? 'No hay vídeos denunciados actualmente'
                  : 'No se encontraron vídeos con los filtros aplicados'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Los vídeos publicados desde Casting Live, Perfiles de Modelos y Proyectos se sincronizan automáticamente aquí.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredVideos.map((video) => {
                const statusInfo = STATUS_META[video.status] || STATUS_META.published;
                const safeThumb = sanitizeClientMediaUrl(video.thumbnailUrl || video.uploaderAvatar);
                return (
                  <div
                    key={video.id}
                    className="bg-white rounded-3xl border border-pink-100/90 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                  >
                    {/* Thumbnail & Direct Play Trigger */}
                    <div
                      onClick={() => setPlayingVideo(video)}
                      className="relative h-48 bg-slate-900 cursor-pointer group overflow-hidden"
                    >
                      {safeThumb ? (
                        <img
                          src={safeThumb}
                          alt={video.title}
                          className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
                          <Video className="w-10 h-10 text-rose-400/70" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                      {/* Status Badge */}
                      <span
                        className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold border backdrop-blur-xs ${statusInfo.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                        {statusInfo.label}
                      </span>

                      {/* Category Badge */}
                      <span className="absolute top-3 right-3 bg-slate-950/75 text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-white/15">
                        {video.category}
                      </span>

                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-white/95 text-[#fe2c55] flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Bottom Stats Overlay */}
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px] font-mono font-bold">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-pink-300" />
                          {video.viewsCount.toLocaleString('es-ES')}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 text-rose-400" />
                            {video.likesCount.toLocaleString('es-ES')}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="w-3 h-3 text-pink-200" />
                            {video.commentsCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Share2 className="w-3 h-3 text-pink-200" />
                            {video.sharesCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Metadata Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <h3 className="text-sm font-black text-slate-950 line-clamp-1" title={video.title}>
                          {video.title}
                        </h3>
                        {video.description && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                            {video.description}
                          </p>
                        )}

                        {/* Uploader + Model / Project Identity */}
                        <div className="space-y-1.5 pt-1 text-[11px]">
                          <div className="flex items-center gap-2 text-slate-700">
                            <User className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="font-bold truncate">{video.uploaderName}</span>
                            <span className="font-mono text-slate-400 truncate">@{video.uploaderUsername}</span>
                          </div>

                          {video.modelName && (
                            <div className="flex items-center gap-2 text-slate-600">
                              <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="truncate">
                                Modelo: <strong className="text-slate-800">{video.modelName}</strong>
                              </span>
                            </div>
                          )}

                          {video.projectTitle && (
                            <div className="flex items-center gap-2 text-slate-600">
                              <FolderKanban className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="truncate">
                                Proyecto: <strong className="text-slate-800">{video.projectTitle}</strong>
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-slate-400 font-mono text-[10px]">
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span>Publicado: {formatDateEs(video.publishedAt)}</span>
                          </div>
                        </div>

                        {/* Report / Moderation Notice */}
                        {video.reportsCount > 0 && (
                          <div className="bg-orange-50 border border-orange-200/80 rounded-xl p-2.5 text-[11px] text-orange-800">
                            <p className="font-extrabold flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              {video.reportsCount} denuncia(s) registrada(s)
                            </p>
                            {video.reportReasons?.[0] && (
                              <p className="text-[10px] text-orange-700 mt-0.5 line-clamp-2">
                                Última: {video.reportReasons[0].reason} ({video.reportReasons[0].reportedBy})
                              </p>
                            )}
                          </div>
                        )}

                        {video.moderationReason && (
                          <div className="bg-[#FFF5F8] border border-pink-200/70 rounded-xl p-2 text-[10.5px] text-slate-700">
                            <span className="font-bold text-rose-700">Nota moderación:</span> {video.moderationReason}
                          </div>
                        )}
                      </div>

                      {/* Direct Moderation Controls */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPlayingVideo(video)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Reproducir</span>
                        </button>

                        {video.status !== 'published' && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleQuickApprove(video, video.status === 'reported')}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle className="w-3 h-3" />
                            <span>{video.status === 'reported' ? 'Aprobar y Limpiar' : 'Aprobar'}</span>
                          </button>
                        )}

                        {video.status !== 'pending_review' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionModal({ video, type: 'pending_review' });
                              setActionReason('');
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                            title="Pasar a Pendiente de revisión"
                          >
                            <Clock className="w-3 h-3" />
                            <span>Revisión</span>
                          </button>
                        )}

                        {video.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionModal({ video, type: 'reject' });
                              setActionReason('');
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Rechazar</span>
                          </button>
                        )}

                        {video.status !== 'withdrawn' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionModal({ video, type: 'withdraw' });
                              setActionReason('');
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Ban className="w-3 h-3" />
                            <span>Retirar</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setActionModal({ video, type: 'report' });
                            setActionReason('');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          title="Registrar denuncia sobre este vídeo"
                        >
                          <Flag className="w-3 h-3" />
                          <span>Denunciar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODERATION HISTORY TAB */}
      {activeSubTab === 'history' && (
        <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase font-mono text-slate-900">
                Historial Completo de Moderación de Vídeos
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Registro auditable de aprobaciones, rechazos, retiradas y gestión de denuncias.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold bg-pink-50 text-rose-700 px-3 py-1 rounded-full border border-pink-200/70">
              {moderationHistory.length} registros
            </span>
          </div>

          {moderationHistory.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              Todavía no se han registrado intervenciones de moderación sobre vídeos.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-pink-100 text-[10px] font-mono uppercase text-slate-400">
                    <th className="py-2.5 px-3">Fecha y Hora</th>
                    <th className="py-2.5 px-3">Vídeo / Usuario</th>
                    <th className="py-2.5 px-3">Transición de Estado</th>
                    <th className="py-2.5 px-3">Motivo</th>
                    <th className="py-2.5 px-3">Operador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {moderationHistory.map((item) => {
                    const prevMeta = STATUS_META[item.previousStatus] || STATUS_META.published;
                    const nextMeta = STATUS_META[item.newStatus] || STATUS_META.published;
                    return (
                      <tr key={item.id} className="hover:bg-[#FFF9FB] transition">
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {formatDateEs(item.timestamp)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{item.videoTitle}</div>
                          <div className="text-[10.5px] font-mono text-slate-400">@{item.uploaderUsername}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${prevMeta.badgeClass}`}>
                              {prevMeta.label}
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${nextMeta.badgeClass}`}>
                              {nextMeta.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs">{item.reason}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-bold text-slate-800">{item.operatorName}</div>
                          <span className="text-[10px] font-mono uppercase text-rose-600">
                            {item.operatorRole === 'admin' ? 'Administrador' : 'Moderador'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* IN-PANEL VIDEO PLAYER & DETAILS MODAL */}
      {playingVideo && (
        <div className="fixed inset-0 z-[160] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-pink-200 max-w-4xl w-full overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-pink-100 flex items-center justify-between bg-[#FFF9FB]">
              <div className="min-w-0">
                <span className="text-[10px] font-mono font-black uppercase text-[#fe2c55]">
                  REPRODUCTOR DE SUPERVISIÓN · {playingVideo.category}
                </span>
                <h3 className="text-base font-black text-slate-950 truncate">{playingVideo.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPlayingVideo(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Native Player */}
              <div className="lg:col-span-3 bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center min-h-[280px] max-h-[460px]">
                {isResolvingVideo ? (
                  <div className="text-white text-xs font-mono">Cargando vídeo...</div>
                ) : resolvedPlayUrl ? (
                  <video
                    key={resolvedPlayUrl}
                    src={resolvedPlayUrl}
                    poster={sanitizeClientMediaUrl(playingVideo.thumbnailUrl)}
                    controls
                    playsInline
                    className="w-full h-full max-h-[460px] object-contain"
                  />
                ) : (
                  <div className="text-slate-400 text-xs p-6 text-center">
                    No se pudo cargar la fuente de vídeo local o externa.
                  </div>
                )}
              </div>

              {/* Metadata & Status Controls */}
              <div className="lg:col-span-2 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase font-bold text-slate-400">Estado actual</span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                        (STATUS_META[playingVideo.status] || STATUS_META.published).badgeClass
                      }`}
                    >
                      {(STATUS_META[playingVideo.status] || STATUS_META.published).label}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 text-xs border border-slate-100">
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono uppercase block">Usuario que subió el vídeo</span>
                      <strong className="text-slate-900">{playingVideo.uploaderName}</strong>{' '}
                      <span className="font-mono text-slate-500">@{playingVideo.uploaderUsername}</span>
                    </div>
                    {playingVideo.modelName && (
                      <div>
                        <span className="text-slate-400 text-[10px] font-mono uppercase block">Modelo asociado</span>
                        <strong className="text-slate-900">{playingVideo.modelName}</strong>
                      </div>
                    )}
                    {playingVideo.projectTitle && (
                      <div>
                        <span className="text-slate-400 text-[10px] font-mono uppercase block">Proyecto asociado</span>
                        <strong className="text-slate-900">{playingVideo.projectTitle}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400 text-[10px] font-mono uppercase block">Fecha de publicación</span>
                      <span className="font-mono text-slate-700">{formatDateEs(playingVideo.publishedAt)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="bg-[#FFF5F8] border border-pink-100 rounded-xl p-2.5">
                      <div className="text-sm font-black font-mono text-slate-900">
                        {playingVideo.viewsCount.toLocaleString('es-ES')}
                      </div>
                      <div className="text-[10px] text-slate-500">Visualizaciones</div>
                    </div>
                    <div className="bg-[#FFF5F8] border border-pink-100 rounded-xl p-2.5">
                      <div className="text-sm font-black font-mono text-rose-600">
                        {playingVideo.likesCount.toLocaleString('es-ES')}
                      </div>
                      <div className="text-[10px] text-slate-500">Likes</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      <div className="text-sm font-black font-mono text-slate-900">{playingVideo.commentsCount}</div>
                      <div className="text-[10px] text-slate-500">Comentarios</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      <div className="text-sm font-black font-mono text-orange-600">{playingVideo.reportsCount}</div>
                      <div className="text-[10px] text-slate-500">Denuncias</div>
                    </div>
                  </div>

                  {playingVideo.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">{playingVideo.description}</p>
                  )}
                </div>

                {/* Direct Status Actions */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block">
                    Establecer Estado de Moderación
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleQuickApprove(playingVideo, true)}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Publicar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionModal({ video: playingVideo, type: 'pending_review' });
                        setActionReason('');
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Pendiente</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionModal({ video: playingVideo, type: 'reject' });
                        setActionReason('');
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Rechazar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionModal({ video: playingVideo, type: 'withdraw' });
                        setActionReason('');
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Retirar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODERATION REASON MODAL */}
      {actionModal && (
        <div className="fixed inset-0 z-[170] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmActionModal}
            className="bg-white rounded-3xl border border-pink-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono font-black uppercase text-[#fe2c55]">
                  ACCIÓN DE MODERACIÓN AUDITADA
                </span>
                <h4 className="text-base font-black text-slate-950 mt-0.5">
                  {actionModal.type === 'reject' && 'Rechazar Publicación de Vídeo'}
                  {actionModal.type === 'withdraw' && 'Retirar Vídeo Publicado'}
                  {actionModal.type === 'report' && 'Registrar Denuncia de Vídeo'}
                  {actionModal.type === 'pending_review' && 'Mover a Pendiente de Revisión'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFF5F8] border border-pink-100 rounded-2xl p-3 text-xs">
              <div className="font-bold text-slate-900">{actionModal.video.title}</div>
              <div className="text-slate-500 font-mono text-[11px]">@{actionModal.video.uploaderUsername}</div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Motivo / Justificación ({actionModal.type === 'pending_review' ? 'opcional' : 'obligatorio'}):
              </label>
              <textarea
                rows={3}
                required={actionModal.type !== 'pending_review'}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Describe el motivo editorial o normativo que quedará registrado en auditoría..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-extrabold shadow-xs hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                Confirmar Acción
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

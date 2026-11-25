/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  MessageSquare,
  Search,
  Shield,
  ShieldAlert,
  Lock,
  Unlock,
  EyeOff,
  Trash2,
  RotateCcw,
  Flag,
  UserX,
  UserCheck,
  AlertTriangle,
  CheckCircle,
  History,
  RefreshCw,
  Clock,
  FileText,
  X,
  Check
} from 'lucide-react';
import { sanitizeClientMediaUrl } from '../utils/adminContentSync';

export interface AdminChatParticipant {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  role: string;
}

export interface AdminChatMessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar?: string;
  senderRole?: string;
  receiverId: string;
  receiverName: string;
  receiverUsername: string;
  receiverAvatar?: string;
  receiverRole?: string;
  text: string;
  imageUrl?: string;
  timestamp: string;
  moderationStatus: 'active' | 'hidden' | 'removed';
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  reported: boolean;
  reportCount: number;
  reportReasons?: Array<{
    id: string;
    reportedBy: string;
    reason: string;
    createdAt: string;
  }>;
  suspicious: boolean;
  suspiciousFlags: string[];
  privacyMasked?: boolean;
}

export interface AdminChatConversationItem {
  id: string;
  participants: AdminChatParticipant[];
  messageCount: number;
  reportedCount: number;
  suspiciousCount: number;
  hiddenCount: number;
  lastMessageAt: string;
  hasRisk: boolean;
  messages: AdminChatMessageItem[];
}

export interface AdminChatRestrictionItem {
  id: string;
  userId: string;
  username: string;
  userName: string;
  userRole: string;
  restrictionType: 'muted' | 'restricted' | 'blocked';
  reason: string;
  createdAt: string;
  expiresAt?: string | null;
  active: boolean;
  appliedBy: string;
  appliedByRole: 'admin' | 'moderator';
  liftedAt?: string;
  liftedBy?: string;
}

export interface AdminChatIncidentItem {
  id: string;
  conversationId?: string;
  messageId?: string;
  reportedBy: string;
  targetUserId: string;
  targetUsername: string;
  targetName: string;
  category: 'denuncia_mensaje' | 'mensaje_sospechoso' | 'acoso_spam' | 'bloqueo_chat';
  reason: string;
  status: 'abierta' | 'en_revision' | 'resuelta';
  severity: 'baja' | 'media' | 'alta';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface AdminChatInterventionItem {
  id: string;
  timestamp: string;
  operatorName: string;
  operatorRole: 'admin' | 'moderator';
  action: string;
  targetType: 'message' | 'conversation' | 'user' | 'incident';
  targetId: string;
  details: string;
}

export interface AdminChatPayload {
  operatorRole: 'admin' | 'moderator';
  permissions: {
    canUnlockPrivateConversations: boolean;
    canHideOrRemoveMessages: boolean;
    canRestoreRemovedMessages: boolean;
    canApplyTemporaryRestrictions: boolean;
    canApplyPermanentChatBan: boolean;
  };
  stats: {
    totalConversations: number;
    totalMessages: number;
    reportedMessages: number;
    suspiciousMessages: number;
    hiddenOrRemovedMessages: number;
    activeRestrictions: number;
    openIncidents: number;
  };
  conversations: AdminChatConversationItem[];
  reportedAndSuspicious: AdminChatMessageItem[];
  restrictions: AdminChatRestrictionItem[];
  incidents: AdminChatIncidentItem[];
  interventions: AdminChatInterventionItem[];
}

interface AdminChatManagementPageProps {
  data: AdminChatPayload | null;
  usersList: Array<{ id: string; name: string; username: string; role: string }>;
  isLoading: boolean;
  operatorRole: 'admin' | 'moderator';
  onChangeOperatorRole: (role: 'admin' | 'moderator') => void;
  onRefresh: () => void;
  onUnlockConversationPrivacy: (
    conversationId: string,
    reason: string
  ) => Promise<AdminChatMessageItem[] | null>;
  onModerateMessage: (
    messageId: string,
    action: 'hide' | 'remove' | 'restore' | 'dismiss_report',
    reason: string
  ) => Promise<boolean>;
  onReportMessage: (messageId: string, reason: string) => Promise<boolean>;
  onApplyRestriction: (payload: {
    userId: string;
    username: string;
    userName: string;
    userRole: string;
    restrictionType: 'muted' | 'restricted' | 'blocked';
    reason: string;
    durationHours: number | null;
  }) => Promise<boolean>;
  onLiftRestriction: (restrictionId: string) => Promise<boolean>;
  onUpdateIncident: (
    incidentId: string,
    status: 'abierta' | 'en_revision' | 'resuelta',
    resolutionNote: string
  ) => Promise<boolean>;
}

function formatDateEs(iso?: string | null): string {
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

export default function AdminChatManagementPage({
  data,
  usersList,
  isLoading,
  operatorRole,
  onChangeOperatorRole,
  onRefresh,
  onUnlockConversationPrivacy,
  onModerateMessage,
  onReportMessage,
  onApplyRestriction,
  onLiftRestriction,
  onUpdateIncident
}: AdminChatManagementPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<'conversations' | 'flagged' | 'restrictions' | 'incidents'>(
    'conversations'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyRiskConversations, setOnlyRiskConversations] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [unlockedMessagesByConv, setUnlockedMessagesByConv] = useState<Record<string, AdminChatMessageItem[]>>({});

  // Privacy unlock modal
  const [unlockModalConvId, setUnlockModalConvId] = useState<string | null>(null);
  const [unlockReason, setUnlockReason] = useState('');

  // Message moderation / report modal
  const [msgModal, setMsgModal] = useState<{
    message: AdminChatMessageItem;
    action: 'hide' | 'remove' | 'restore' | 'dismiss_report' | 'report';
  } | null>(null);
  const [msgReason, setMsgReason] = useState('');

  // Restriction creation form
  const [restrictionUserId, setRestrictionUserId] = useState('');
  const [restrictionType, setRestrictionType] = useState<'muted' | 'restricted' | 'blocked'>('muted');
  const [restrictionHours, setRestrictionHours] = useState<string>('24');
  const [restrictionReason, setRestrictionReason] = useState('');

  // Incident resolution modal
  const [incidentModal, setIncidentModal] = useState<AdminChatIncidentItem | null>(null);
  const [incidentNote, setIncidentNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const conversations = data?.conversations || [];
  const reportedAndSuspicious = data?.reportedAndSuspicious || [];
  const restrictions = data?.restrictions || [];
  const incidents = data?.incidents || [];
  const interventions = data?.interventions || [];
  const permissions = data?.permissions || {
    canUnlockPrivateConversations: true,
    canHideOrRemoveMessages: true,
    canRestoreRemovedMessages: operatorRole === 'admin',
    canApplyTemporaryRestrictions: true,
    canApplyPermanentChatBan: operatorRole === 'admin'
  };
  const stats = data?.stats || {
    totalConversations: conversations.length,
    totalMessages: 0,
    reportedMessages: 0,
    suspiciousMessages: 0,
    hiddenOrRemovedMessages: 0,
    activeRestrictions: 0,
    openIncidents: 0
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (onlyRiskConversations && !conv.hasRisk) return false;
      if (!q) return true;
      return conv.participants.some(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery, onlyRiskConversations]);

  const activeConversation = useMemo(() => {
    if (!filteredConversations.length) return null;
    return (
      filteredConversations.find((c) => c.id === selectedConversationId) ||
      filteredConversations[0]
    );
  }, [filteredConversations, selectedConversationId]);

  const activeConversationMessages = useMemo(() => {
    if (!activeConversation) return [];
    const unlocked = unlockedMessagesByConv[activeConversation.id];
    if (!unlocked) return activeConversation.messages;
    // Merge latest moderation state from activeConversation onto unlocked unmasked text
    const latestMap = new Map<string, AdminChatMessageItem>(
      activeConversation.messages.map((m) => [m.id, m])
    );
    return unlocked.map((u): AdminChatMessageItem => {
      const latest = latestMap.get(u.id);
      return latest
        ? { ...latest, text: u.text, imageUrl: u.imageUrl, privacyMasked: false }
        : u;
    });
  }, [activeConversation, unlockedMessagesByConv]);

  const isActiveConvUnlocked = Boolean(activeConversation && unlockedMessagesByConv[activeConversation.id]);

  const handleConfirmUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockModalConvId || unlockReason.trim().length < 5) return;
    setIsSubmitting(true);
    try {
      const unmasked = await onUnlockConversationPrivacy(unlockModalConvId, unlockReason.trim());
      if (unmasked) {
        setUnlockedMessagesByConv((prev) => ({ ...prev, [unlockModalConvId]: unmasked }));
        setUnlockModalConvId(null);
        setUnlockReason('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmMessageAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgModal) return;
    const reason = msgReason.trim();
    if ((msgModal.action === 'report' || msgModal.action === 'hide' || msgModal.action === 'remove') && !reason) {
      return;
    }
    setIsSubmitting(true);
    try {
      let ok = false;
      if (msgModal.action === 'report') {
        ok = await onReportMessage(msgModal.message.id, reason);
      } else {
        ok = await onModerateMessage(
          msgModal.message.id,
          msgModal.action,
          reason || 'Acción ejecutada desde Gestión de Chat'
        );
      }
      if (ok) {
        setMsgModal(null);
        setMsgReason('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitRestriction = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = usersList.find((u) => u.id === restrictionUserId);
    if (!user || !restrictionReason.trim()) return;
    setIsSubmitting(true);
    try {
      const ok = await onApplyRestriction({
        userId: user.id,
        username: user.username,
        userName: user.name,
        userRole: user.role,
        restrictionType,
        reason: restrictionReason.trim(),
        durationHours: restrictionType === 'blocked' ? null : Number(restrictionHours) || 24
      });
      if (ok) {
        setRestrictionReason('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickRestrictParticipant = (participant: AdminChatParticipant) => {
    setActiveSubTab('restrictions');
    const matched = usersList.find(
      (u) => u.id === participant.id || u.username.toLowerCase() === participant.username.toLowerCase()
    );
    if (matched) {
      setRestrictionUserId(matched.id);
    }
  };

  const handleConfirmIncidentResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentModal) return;
    setIsSubmitting(true);
    try {
      const ok = await onUpdateIncident(
        incidentModal.id,
        'resuelta',
        incidentNote.trim() || 'Incidencia verificada y cerrada por moderación.'
      );
      if (ok) {
        setIncidentModal(null);
        setIncidentNote('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-chat">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono inline-flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            SUPERVISIÓN DE MENSAJERÍA, PRIVACIDAD Y SEGURIDAD
          </span>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
            Gestión de Chat ({stats.totalConversations} conversaciones)
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl mt-0.5 leading-relaxed">
            Administración del sistema de mensajería de Fashion Finances con protección de privacidad por defecto, control de denuncias, detección de mensajes sospechosos, bloqueos y registro de intervenciones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Operator Role Access Control */}
          <div className="flex items-center gap-1.5 bg-[#FFF5F8] border border-pink-200/80 rounded-xl px-2.5 py-1.5">
            <Shield className="w-3.5 h-3.5 text-rose-600" />
            <span className="text-[10px] font-mono font-bold uppercase text-slate-500">Acceso:</span>
            <select
              value={operatorRole}
              onChange={(e) => {
                const nextRole = e.target.value as 'admin' | 'moderator';
                onChangeOperatorRole(nextRole);
                if (nextRole === 'moderator' && restrictionType === 'blocked') {
                  setRestrictionType('restricted');
                }
              }}
              className="bg-white border border-pink-200 rounded-lg px-2 py-0.5 text-[11px] font-extrabold text-slate-800 focus:outline-none focus:border-rose-500 cursor-pointer"
            >
              <option value="admin">Administrador (Control Total)</option>
              <option value="moderator">Moderador (Acceso Restringido)</option>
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

      {/* Privacy & Permissions Notice Strip */}
      <div className="bg-[#FFF5F8] border border-pink-200/80 rounded-2xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 text-slate-700">
          <Lock className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            <strong className="text-slate-900">Privacidad Protegida:</strong> Los mensajes privados permanecen cifrados visualmente hasta solicitar una inspección auditada con justificación. Los mensajes denunciados o sospechosos se muestran automáticamente para intervención inmediata.
          </span>
        </div>
        <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-white border border-pink-200 text-rose-700 shrink-0">
          {operatorRole === 'admin'
            ? 'Permisos: Admin · Restauración y Bloqueo Permanente Habilitados'
            : 'Permisos: Moderador · Solo Restricciones Temporales y Ocultación'}
        </span>
      </div>

      {/* Top 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveSubTab('conversations')}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Conversaciones Activas
            </span>
            <div className="p-2 rounded-xl bg-pink-50 text-[#fe2c55]">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-slate-950">{stats.totalConversations}</div>
          <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
            {stats.totalMessages} mensajes sincronizados
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('flagged')}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Mensajes Denunciados
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <Flag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-rose-600">{stats.reportedMessages}</div>
          <p className="text-[11px] text-rose-600 mt-1.5 font-semibold">
            {stats.hiddenOrRemovedMessages} ocultos o retirados
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('flagged')}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Alertas Sospechosas
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-amber-700">{stats.suspiciousMessages}</div>
          <p className="text-[11px] text-amber-600 mt-1.5 font-semibold">
            Detección de enlaces, spam o fraude
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('restrictions')}
          className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs hover:shadow-md transition text-left cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-400">
              Bloqueos y Restricciones
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-slate-900">{stats.activeRestrictions}</div>
          <p className="text-[11px] text-slate-500 mt-1.5 font-semibold">
            {stats.openIncidents} incidencia(s) abierta(s)
          </p>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('conversations')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'conversations'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Conversaciones ({conversations.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('flagged')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'flagged'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Denunciados y Sospechosos ({reportedAndSuspicious.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('restrictions')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'restrictions'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <UserX className="w-3.5 h-3.5" />
          <span>Bloqueos y Restricciones ({stats.activeRestrictions})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('incidents')}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'incidents'
              ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm'
              : 'bg-white border border-pink-100 text-slate-700 hover:bg-rose-50/60'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Incidencias e Intervenciones ({incidents.length + interventions.length})</span>
        </button>
      </div>

      {/* TAB 1: CONVERSATIONS EXPLORER WITH PRIVACY CONTROLS */}
      {activeSubTab === 'conversations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Conversations Directory */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-pink-100/90 p-4 shadow-xs space-y-3">
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre de usuario, @handle o modelo..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={onlyRiskConversations}
                  onChange={(e) => setOnlyRiskConversations(e.target.checked)}
                  className="w-3.5 h-3.5 text-rose-600 rounded"
                />
                <span>Mostrar solo conversaciones con denuncias o alertas sospechosas</span>
              </label>
            </div>

            {filteredConversations.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No se encontraron conversaciones con ese criterio.
              </div>
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {filteredConversations.map((conv) => {
                  const isSelected = activeConversation?.id === conv.id;
                  const p1 = conv.participants[0];
                  const p2 = conv.participants[1];
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedConversationId(conv.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#FFF0F5] border-rose-300 shadow-xs'
                          : 'bg-white border-pink-100/80 hover:bg-[#FFF9FB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-extrabold text-xs text-slate-900 truncate">
                          {p1?.name} ↔ {p2?.name}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {conv.messageCount} msgs
                        </span>
                      </div>

                      <div className="text-[10.5px] font-mono text-slate-500 mt-0.5 truncate">
                        @{p1?.username} ({p1?.role}) · @{p2?.username} ({p2?.role})
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                        <span className="text-[10px] text-slate-400 font-mono">
                          Último: {formatDateEs(conv.lastMessageAt)}
                        </span>
                        <div className="flex items-center gap-1">
                          {conv.reportedCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9.5px] font-extrabold">
                              {conv.reportedCount} denuncia(s)
                            </span>
                          )}
                          {conv.suspiciousCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-extrabold">
                              {conv.suspiciousCount} sospechoso(s)
                            </span>
                          )}
                          {!conv.hasRisk && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9.5px] font-bold">
                              Sin alertas
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Conversation Inspector */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs flex flex-col justify-between min-h-[540px]">
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs">
                <MessageSquare className="w-9 h-9 text-pink-200 mb-2" />
                Selecciona una conversación para supervisar mensajes o aplicar medidas.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Conversation Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-black text-slate-950">
                      {activeConversation.participants.map((p) => p.name).join(' ↔ ')}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {activeConversation.participants.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleQuickRestrictParticipant(p)}
                          className="text-[10.5px] font-mono bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-700 px-2 py-0.5 rounded-lg transition cursor-pointer"
                          title="Aplicar restricción o bloqueo de mensajería a este usuario"
                        >
                          @{p.username} · Restringir
                        </button>
                      ))}
                    </div>
                  </div>

                  {!isActiveConvUnlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockModalConvId(activeConversation.id);
                        setUnlockReason('');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5 text-rose-400" />
                      <span>Autorizar Inspección Auditada</span>
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Inspección Auditada Activa
                    </span>
                  )}
                </div>

                {/* Message Thread */}
                <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                  {activeConversationMessages.map((msg) => {
                    const isHidden = msg.moderationStatus === 'hidden';
                    const isRemoved = msg.moderationStatus === 'removed';
                    const safeImg = sanitizeClientMediaUrl(msg.imageUrl);

                    return (
                      <div
                        key={msg.id}
                        className={`rounded-2xl border p-3.5 space-y-2 ${
                          msg.reported || msg.suspicious
                            ? 'bg-rose-50/50 border-rose-200'
                            : isHidden || isRemoved
                            ? 'bg-slate-50 border-slate-200 opacity-85'
                            : 'bg-[#FFFDFD] border-pink-100/80'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <strong className="text-slate-900">{msg.senderName}</strong>
                            <span className="font-mono text-[10.5px] text-slate-400">@{msg.senderUsername}</span>
                            <span className="text-slate-300">→</span>
                            <span className="text-slate-600 text-[11px]">@{msg.receiverUsername}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">{formatDateEs(msg.timestamp)}</span>
                        </div>

                        {/* Status / Risk Badges */}
                        {(msg.reported || msg.suspicious || isHidden || isRemoved || msg.privacyMasked) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {msg.privacyMasked && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                <Lock className="w-2.5 h-2.5" /> Privacidad protegida
                              </span>
                            )}
                            {msg.reported && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                                <Flag className="w-2.5 h-2.5" /> Denunciado ({msg.reportCount})
                              </span>
                            )}
                            {msg.suspicious && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                                <ShieldAlert className="w-2.5 h-2.5" /> Sospechoso: {msg.suspiciousFlags.join(' · ')}
                              </span>
                            )}
                            {isHidden && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                                Ocultado por moderación
                              </span>
                            )}
                            {isRemoved && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold">
                                Retirado permanentemente
                              </span>
                            )}
                          </div>
                        )}

                        <p
                          className={`text-xs leading-relaxed ${
                            msg.privacyMasked ? 'italic text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {msg.text}
                        </p>

                        {safeImg && !msg.privacyMasked && (
                          <img
                            src={safeImg}
                            alt="Adjunto de chat"
                            className="max-h-36 rounded-xl border border-pink-100 object-cover"
                          />
                        )}

                        {/* Message Moderation Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                          {msg.moderationStatus === 'active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setMsgModal({ message: msg, action: 'hide' });
                                  setMsgReason('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <EyeOff className="w-3 h-3" />
                                <span>Ocultar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMsgModal({ message: msg, action: 'remove' });
                                  setMsgReason('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Retirar</span>
                              </button>
                            </>
                          )}

                          {msg.moderationStatus !== 'active' && permissions.canRestoreRemovedMessages && (
                            <button
                              type="button"
                              onClick={() => {
                                setMsgModal({ message: msg, action: 'restore' });
                                setMsgReason('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restaurar</span>
                            </button>
                          )}

                          {(msg.reported || msg.suspicious) && (
                            <button
                              type="button"
                              onClick={() => {
                                setMsgModal({ message: msg, action: 'dismiss_report' });
                                setMsgReason('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Desestimar alerta</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setMsgModal({ message: msg, action: 'report' });
                              setMsgReason('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Flag className="w-3 h-3" />
                            <span>Registrar denuncia</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REPORTED & SUSPICIOUS MESSAGES QUEUE */}
      {activeSubTab === 'flagged' && (
        <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black uppercase font-mono text-slate-900">
                Cola de Mensajes Denunciados, Sospechosos y Moderados
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Identificación automática de enlaces sospechosos, pagos fuera de Escrow, phishing, spam y denuncias de usuarios.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold bg-rose-50 text-rose-700 px-3 py-1 rounded-full border border-rose-200">
              {reportedAndSuspicious.length} elementos
            </span>
          </div>

          {reportedAndSuspicious.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle className="w-9 h-9 text-emerald-400 mx-auto" />
              <p className="text-sm font-extrabold text-slate-800">Sin mensajes denunciados ni alertas sospechosas</p>
              <p className="text-xs text-slate-500">
                Todas las conversaciones monitoreadas cumplen con las normas comunitarias de Fashion Finances.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reportedAndSuspicious.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-2xl border border-pink-200/80 bg-[#FFF9FB] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <strong className="text-slate-950">{msg.senderName}</strong>
                      <span className="font-mono text-slate-500">@{msg.senderUsername}</span>
                      <span className="text-slate-300">→</span>
                      <span className="font-semibold text-slate-700">
                        {msg.receiverName} (@{msg.receiverUsername})
                      </span>
                    </div>
                    <span className="text-[10.5px] font-mono text-slate-400">{formatDateEs(msg.timestamp)}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {msg.reported && (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                        Denunciado ({msg.reportCount})
                      </span>
                    )}
                    {msg.suspiciousFlags.map((flag) => (
                      <span
                        key={flag}
                        className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold"
                      >
                        {flag}
                      </span>
                    ))}
                    {msg.moderationStatus !== 'active' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase">
                        {msg.moderationStatus === 'hidden' ? 'Ocultado' : 'Retirado'}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-800 bg-white border border-pink-100 rounded-xl p-3 leading-relaxed">
                    {msg.text}
                  </p>

                  {msg.reportReasons && msg.reportReasons.length > 0 && (
                    <div className="text-[11px] text-rose-700 bg-rose-50/70 border border-rose-100 rounded-xl px-3 py-2">
                      <strong>Motivo de denuncia:</strong> {msg.reportReasons[0].reason} (por{' '}
                      {msg.reportReasons[0].reportedBy})
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {msg.moderationStatus === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMsgModal({ message: msg, action: 'hide' });
                            setMsgReason('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ocultar Mensaje</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMsgModal({ message: msg, action: 'remove' });
                            setMsgReason('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Retirar Mensaje</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMsgModal({ message: msg, action: 'dismiss_report' });
                        setMsgReason('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Desestimar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickRestrictParticipant({
                          id: msg.senderId,
                          name: msg.senderName,
                          username: msg.senderUsername,
                          role: msg.senderRole || 'investor'
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Restringir Remitente</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MESSAGING BLOCKS & RESTRICTIONS */}
      {activeSubTab === 'restrictions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Apply New Restriction Form */}
          <form
            onSubmit={handleSubmitRestriction}
            className="lg:col-span-5 bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4 h-fit"
          >
            <div className="border-b border-slate-100 pb-2.5">
              <span className="text-[10px] font-mono uppercase font-black text-[#fe2c55]">
                MEDIDAS DE SEGURIDAD EN CHAT
              </span>
              <h3 className="text-sm font-black text-slate-950 mt-0.5">
                Aplicar Bloqueo o Restricción de Mensajería
              </h3>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Usuario Objetivo:
              </label>
              <select
                required
                value={restrictionUserId}
                onChange={(e) => setRestrictionUserId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
              >
                <option value="">Selecciona un usuario registrado...</option>
                {usersList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (@{u.username}) · {u.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                  Tipo de Medida:
                </label>
                <select
                  value={restrictionType}
                  onChange={(e) => setRestrictionType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                >
                  <option value="muted">Silenciado temporal</option>
                  <option value="restricted">Mensajería restringida</option>
                  <option value="blocked" disabled={!permissions.canApplyPermanentChatBan}>
                    Bloqueo permanente {!permissions.canApplyPermanentChatBan ? '(Solo Admin)' : ''}
                  </option>
                </select>
              </div>

              {restrictionType !== 'blocked' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                    Duración (Horas):
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={restrictionHours}
                    onChange={(e) => setRestrictionHours(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Motivo Normativo (obligatorio):
              </label>
              <textarea
                rows={3}
                required
                value={restrictionReason}
                onChange={(e) => setRestrictionReason(e.target.value)}
                placeholder="Ej: Envío reiterado de enlaces externos o incumplimiento de las normas del chat..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !restrictionUserId}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-[#fe2c55] hover:brightness-105 text-white font-extrabold text-xs tracking-wide transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              Aplicar Restricción y Registrar Auditoría
            </button>
          </form>

          {/* Active & Historical Restrictions List */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-black uppercase font-mono text-slate-900">
                Restricciones y Bloqueos Registrados ({restrictions.length})
              </h3>
              <span className="text-[10.5px] font-mono font-bold bg-pink-50 text-rose-700 px-2.5 py-1 rounded-full">
                {stats.activeRestrictions} activos
              </span>
            </div>

            {restrictions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No hay usuarios con restricciones o bloqueos de mensajería actualmente.
              </div>
            ) : (
              <div className="space-y-2.5">
                {restrictions.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      r.active ? 'bg-[#FFF5F8] border-pink-200' : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-xs text-slate-950">{r.userName}</strong>
                        <span className="font-mono text-[11px] text-slate-500">@{r.username}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            r.restrictionType === 'blocked'
                              ? 'bg-rose-600 text-white'
                              : r.restrictionType === 'restricted'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {r.restrictionType === 'blocked'
                            ? 'Bloqueado'
                            : r.restrictionType === 'restricted'
                            ? 'Restringido'
                            : 'Silenciado'}
                        </span>
                        {!r.active && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            Levantada
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-700">{r.reason}</p>
                      <div className="text-[10px] font-mono text-slate-400 flex flex-wrap gap-3">
                        <span>Aplicada: {formatDateEs(r.createdAt)} por {r.appliedBy}</span>
                        <span>Expira: {r.expiresAt ? formatDateEs(r.expiresAt) : 'Indefinida'}</span>
                      </div>
                    </div>

                    {r.active && (
                      <button
                        type="button"
                        disabled={r.restrictionType === 'blocked' && !permissions.canApplyPermanentChatBan}
                        onClick={() => onLiftRestriction(r.id)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer disabled:opacity-40"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Levantar</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: INCIDENTS & ADMIN INTERVENTIONS LOG */}
      {activeSubTab === 'incidents' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Incidents History */}
          <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black uppercase font-mono text-slate-900">
                  Historial de Incidencias ({incidents.length})
                </h3>
                <p className="text-[11px] text-slate-500">Denuncias de usuarios y detecciones automáticas.</p>
              </div>
              <span className="text-[10.5px] font-mono font-bold bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full">
                {stats.openIncidents} abiertas
              </span>
            </div>

            {incidents.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No hay incidencias de mensajería registradas.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-2xl border border-pink-100 bg-[#FFFDFD] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        @{inc.targetUsername} · {inc.targetName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          inc.status === 'resuelta'
                            ? 'bg-emerald-50 text-emerald-700'
                            : inc.status === 'en_revision'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {inc.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{inc.reason}</p>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>Reportado por: {inc.reportedBy}</span>
                      <span>{formatDateEs(inc.createdAt)}</span>
                    </div>
                    {inc.resolutionNote && (
                      <div className="text-[10.5px] text-emerald-700 bg-emerald-50/70 rounded-lg px-2.5 py-1.5">
                        <strong>Resolución:</strong> {inc.resolutionNote}
                      </div>
                    )}
                    {inc.status !== 'resuelta' && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIncidentModal(inc);
                            setIncidentNote('');
                          }}
                          className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10.5px] font-bold cursor-pointer"
                        >
                          Gestionar y Resolver
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Administrator & Moderator Interventions Log */}
          <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-black uppercase font-mono text-slate-900">
                  Registro de Intervenciones ({interventions.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Trazabilidad completa de acciones de administradores y moderadores.
                </p>
              </div>
              <FileText className="w-4 h-4 text-rose-500" />
            </div>

            {interventions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Todavía no se han registrado intervenciones en el módulo de chat.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {interventions.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">{ev.action}</span>
                      <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDateEs(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{ev.details}</p>
                    <div className="text-[10px] font-mono text-rose-700 font-bold">
                      Operador: {ev.operatorName} ({ev.operatorRole === 'admin' ? 'Administrador' : 'Moderador'})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRIVACY UNLOCK MODAL */}
      {unlockModalConvId && (
        <div className="fixed inset-0 z-[170] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmUnlock}
            className="bg-white rounded-3xl border border-pink-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase font-black text-[#fe2c55]">
                  CONTROL DE PRIVACIDAD AUDITADO
                </span>
                <h4 className="text-base font-black text-slate-950 mt-0.5">
                  Autorizar Inspección de Conversación Privada
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setUnlockModalConvId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Por política de privacidad de Fashion Finances, el acceso al contenido íntegro de una conversación privada requiere una justificación que quedará registrada permanentemente en la auditoría.
            </p>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Justificación de Auditoría (mín. 5 caracteres):
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                placeholder="Ej: Revisión por denuncia de posible suplantación o incumplimiento de Escrow..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnlockModalConvId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || unlockReason.trim().length < 5}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Confirmar y Registrar Acceso
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MESSAGE MODERATION / REPORT MODAL */}
      {msgModal && (
        <div className="fixed inset-0 z-[170] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmMessageAction}
            className="bg-white rounded-3xl border border-pink-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase font-black text-[#fe2c55]">
                  INTERVENCIÓN EN MENSAJE
                </span>
                <h4 className="text-base font-black text-slate-950 mt-0.5">
                  {msgModal.action === 'hide' && 'Ocultar Mensaje en Chat'}
                  {msgModal.action === 'remove' && 'Retirar Mensaje Permanentemente'}
                  {msgModal.action === 'restore' && 'Restaurar Mensaje'}
                  {msgModal.action === 'dismiss_report' && 'Desestimar Denuncia / Alerta'}
                  {msgModal.action === 'report' && 'Registrar Denuncia de Mensaje'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setMsgModal(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFF5F8] border border-pink-100 rounded-2xl p-3 text-xs text-slate-700">
              <div className="font-bold text-slate-900 mb-1">@{msgModal.message.senderUsername}:</div>
              <div className="line-clamp-3">{msgModal.message.text}</div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Motivo de la intervención:
              </label>
              <textarea
                rows={3}
                required={msgModal.action === 'hide' || msgModal.action === 'remove' || msgModal.action === 'report'}
                value={msgReason}
                onChange={(e) => setMsgReason(e.target.value)}
                placeholder="Especifica la razón que se guardará en el registro de intervenciones..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Ejecutar Intervención
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INCIDENT RESOLUTION MODAL */}
      {incidentModal && (
        <div className="fixed inset-0 z-[170] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmIncidentResolve}
            className="bg-white rounded-3xl border border-pink-200 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase font-black text-[#fe2c55]">
                  RESOLUCIÓN DE INCIDENCIA
                </span>
                <h4 className="text-base font-black text-slate-950 mt-0.5">
                  Cerrar Incidencia · @{incidentModal.targetUsername}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIncidentModal(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3">
              {incidentModal.reason}
            </p>

            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                Nota de resolución:
              </label>
              <textarea
                rows={3}
                required
                value={incidentNote}
                onChange={(e) => setIncidentNote(e.target.value)}
                placeholder="Describe las medidas aplicadas para cerrar esta incidencia..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIncidentModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Marcar como Resuelta
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

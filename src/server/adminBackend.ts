/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';

export interface AdminUserIpEntry {
  ip: string;
  firstSeenAt: string;
  lastSeenAt: string;
  count: number;
  events: Array<'register' | 'login'>;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'investor' | 'model' | 'visitor';
  status: 'active' | 'suspended' | 'pending';
  balance: number;
  totalEarnings: number;
  totalInvested: number;
  totalCommissions: number;
  avatar: string;
  verified: boolean;
  registeredAt: string;
  lastLogin: string;
  patrocinadorId: string;
  phone?: string;
  city?: string;
  notes?: string;
  suspendedAt?: string | null;
  suspendedUntil?: string | null;
  suspensionReason?: string | null;
  registrationIp?: string;
  lastIp?: string;
  ipHistory?: AdminUserIpEntry[];
}

export interface AdminManualBalanceAdjustment {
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

export interface AdminBalanceTransferRecord {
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

export interface AdminAmbassadorApplication {
  id: string;
  userId: string;
  name: string;
  username: string;
  email: string;
  avatar?: string;
  role: 'model' | 'investor' | 'admin' | 'visitor';
  titlePreference: 'Embajadora' | 'Embajador';
  instagram: string;
  tiktok?: string;
  city: string;
  motivation: string;
  status: 'pending' | 'approved' | 'rejected';
  slotNumber?: 1 | 2 | 3;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface AdminProjectRecord {
  id: string;
  title: string;
  userId: string;
  authorName: string;
  category: string;
  budget: number;
  fundingGoal: number;
  objective: string;
  status: 'draft' | 'pending' | 'active' | 'rejected' | 'completed';
  votesReceived: number;
  createdAt: string;
  updatedAt: string;
  rejectionReason?: string;
  reviewedBy?: string;
}

export interface AdminSessionRecord {
  id: string;
  title: string;
  entryFee: number;
  participantsCount: number;
  maxParticipants: number;
  status: 'active' | 'voting' | 'completed' | 'scheduled';
  startDate: string;
  endDate: string;
  votingPhaseActive: boolean;
  totalPoolGathered: number;
  commissionRate: number; // 10%
}

export interface AdminRoundHistoryParticipant {
  name: string;
  username: string;
  projectTitle: string;
  votes: number;
  isWinner?: boolean;
}

export interface AdminRoundHistoryRecord {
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
  participants: AdminRoundHistoryParticipant[];
}

export interface AdminCastingVoteRecord {
  id: string;
  source: 'para_ti' | 'live';
  targetUsername: string;
  targetName: string;
  targetAvatar?: string;
  channelLabel: string;
  contentTitle: string;
  votesObtained: number;
  updatedAt: string;
}

export interface AdminTicketRecord {
  id: string;
  type: 'incidencia' | 'denuncia' | 'reclamacion' | 'soporte';
  title: string;
  description: string;
  reportedBy: string;
  reportedItem?: string;
  priority: 'alta' | 'media' | 'baja';
  status: 'abierta' | 'en_progreso' | 'resuelta';
  createdAt: string;
  resolvedAt?: string;
  responseNote?: string;
}

export interface AdminNotificationRecord {
  id: string;
  title: string;
  message: string;
  targetRole: 'all' | 'investor' | 'model' | 'visitor';
  type: 'info' | 'alerta' | 'exito' | 'urgente';
  active: boolean;
  createdAt: string;
}

export interface AdminRoundEntryFeeConfig {
  sessionId: string;
  roundTitle: string;
  entryFee: number;
}

export const DEFAULT_ROUND_ENTRY_FEES: AdminRoundEntryFeeConfig[] = [
  { sessionId: 'sess-workers-1', roundTitle: 'Round STREETWEAR & URBAN', entryFee: 10 },
  { sessionId: 'sess-entrepreneurs-1', roundTitle: 'Round CASUAL & LIFESTYLE', entryFee: 100 },
  { sessionId: 'sess-businessmen-1', roundTitle: 'Ronda Glamour ✨', entryFee: 1000 },
  { sessionId: 'sess-topmodels-1', roundTitle: 'Ronda Elegant & Classic 🤍', entryFee: 10000 },
  { sessionId: 'sess-investors-1', roundTitle: 'Ronda High Fashion 👠 (100k)', entryFee: 100000 },
  { sessionId: 'sess-millionaires-1', roundTitle: 'Ronda Elite Millionaires 💎 (1M)', entryFee: 1000000 }
];

export interface AdminPlatformConfig {
  platformName: string;
  slogan: string;
  contactEmail: string;
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  minEntryFee: number;
  votingDurationMinutes: number;
  platformCommissionPercent: number;
  modelsCommissionPercent: number;
  winnersCommissionPercent: number;
  roundEntryFees: AdminRoundEntryFeeConfig[];
  escrowCustodyEnabled: boolean;
  activeAnnouncementBanner: string;
  showAnnouncementBanner: boolean;
}

export type AdminVideoStatus = 'pending_review' | 'published' | 'rejected' | 'reported' | 'withdrawn';

export interface AdminVideoRecord {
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
  reportReasons: Array<{
    id: string;
    reportedBy: string;
    reason: string;
    createdAt: string;
  }>;
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  source?: 'casting_live' | 'project' | 'model_profile' | 'upload';
}

export interface AdminVideoModerationEntry {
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

export interface AdminChatMessageRecord {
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
  reportReasons: Array<{
    id: string;
    reportedBy: string;
    reason: string;
    createdAt: string;
  }>;
  suspicious: boolean;
  suspiciousFlags: string[];
}

export interface AdminChatRestrictionRecord {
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

export interface AdminChatIncidentRecord {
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

export interface AdminChatInterventionRecord {
  id: string;
  timestamp: string;
  operatorName: string;
  operatorRole: 'admin' | 'moderator';
  action: string;
  targetType: 'message' | 'conversation' | 'user' | 'incident';
  targetId: string;
  details: string;
}

export function analyzeMessageForSuspicion(text: string): { suspicious: boolean; flags: string[] } {
  const flags: string[] = [];
  const raw = String(text || '').trim();
  if (!raw) return { suspicious: false, flags };
  const lower = raw.toLowerCase();

  if (/(https?:\/\/[^\s]+|www\.[^\s]+|bit\.ly|t\.me\/|wa\.me\/)/i.test(raw)) {
    flags.push('Enlace externo detectado');
  }
  if (/(bizum|western union|crypto|usdt|binance|transferencia directa|fuera de la plataforma|iban|cuenta privada|envía dinero|envia dinero)/i.test(lower)) {
    flags.push('Solicitud de pago fuera de Escrow');
  }
  if (/(contraseña|clave bancaria|pin|código de verificación|codigo de verificacion|datos de tarjeta)/i.test(lower)) {
    flags.push('Posible phishing / solicitud de credenciales');
  }
  if (/(estafa|idiota|imbécil|imbecil|insulto|amenaza|fraude|spam masivo|gana dinero rápido)/i.test(lower)) {
    flags.push('Lenguaje inapropiado o spam');
  }
  if (raw.length > 24 && raw === raw.toUpperCase() && /[A-ZÁÉÍÓÚ]{10,}/.test(raw)) {
    flags.push('Uso excesivo de mayúsculas (posible spam)');
  }

  return { suspicious: flags.length > 0, flags };
}

export function sanitizeAdminMediaUrl(url?: string): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('idb-project-video://') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed.slice(0, 1200);
  }
  return '';
}

export type AdminPermissionAction = 'read' | 'create' | 'edit' | 'delete';

export type AdminModuleKey =
  | 'dashboard'
  | 'users'
  | 'models'
  | 'projects_rounds'
  | 'videos'
  | 'chat'
  | 'content'
  | 'moderation'
  | 'payments'
  | 'commissions_profits'
  | 'votes'
  | 'first100'
  | 'config'
  | 'audit'
  | 'roles_permissions';

export type AdminPermissionMatrix = Record<AdminModuleKey, Record<AdminPermissionAction, boolean>>;

export interface AdminModuleCatalogItem {
  key: AdminModuleKey;
  label: string;
  group: 'Operaciones' | 'Finanzas' | 'Sistema';
  description: string;
  critical?: boolean;
}

export const ADMIN_MODULE_CATALOG: AdminModuleCatalogItem[] = [
  { key: 'dashboard', label: 'Panel Principal', group: 'Operaciones', description: 'Vista general de actividad y métricas de plataforma.' },
  { key: 'users', label: 'Gestión de Usuarios', group: 'Operaciones', description: 'Directorio, perfiles, edición, suspensiones y altas.' },
  { key: 'models', label: 'Gestión de Modelos', group: 'Operaciones', description: 'Directorio y verificación de modelos registrados.' },
  { key: 'projects_rounds', label: 'Proyectos y Rondas', group: 'Operaciones', description: 'Revisión de propuestas, estados y rondas de financiación.' },
  { key: 'videos', label: 'Gestión de Vídeos', group: 'Operaciones', description: 'Reproducción, aprobación, rechazo y retirada de vídeos.' },
  { key: 'chat', label: 'Gestión de Chat', group: 'Operaciones', description: 'Supervisión de conversaciones, denuncias y bloqueos de chat.' },
  { key: 'content', label: 'Contenido y Avisos', group: 'Operaciones', description: 'Publicación de avisos masivos, incidencias y soporte.' },
  { key: 'moderation', label: 'Moderación General', group: 'Operaciones', description: 'Gestión de reportes, alertas y control de abuso.' },
  { key: 'payments', label: 'Gestión de Pagos y Transacciones', group: 'Finanzas', description: 'Custodia Escrow, flujos de pago y movimientos económicos.', critical: true },
  { key: 'commissions_profits', label: 'Comisiones y Beneficios', group: 'Finanzas', description: 'Reparto 10%/10%/80%, ingresos y estadísticas económicas.', critical: true },
  { key: 'votes', label: 'Registro de Votos', group: 'Operaciones', description: 'Votos sincronizados de Para Ti, Live y Rondas.' },
  { key: 'first100', label: 'The First 100', group: 'Finanzas', description: 'Plazas de fundadores, reservas y liberaciones Escrow.', critical: true },
  { key: 'config', label: 'Configuración Crítica', group: 'Sistema', description: 'Reglas globales, modo mantenimiento y cuotas de rondas.', critical: true },
  { key: 'audit', label: 'Auditoría (Logs)', group: 'Sistema', description: 'Consulta de pista forense e historial de acciones.' },
  { key: 'roles_permissions', label: 'Roles y Permisos', group: 'Sistema', description: 'Administración de roles, cuentas admin y privilegios.', critical: true }
];

export const ADMIN_MODULE_KEYS: AdminModuleKey[] = ADMIN_MODULE_CATALOG.map((m) => m.key);
export const ADMIN_PERMISSION_ACTIONS: AdminPermissionAction[] = ['read', 'create', 'edit', 'delete'];

export function createEmptyPermissionMatrix(): AdminPermissionMatrix {
  const matrix = {} as AdminPermissionMatrix;
  for (const mod of ADMIN_MODULE_KEYS) {
    matrix[mod] = { read: false, create: false, edit: false, delete: false };
  }
  return matrix;
}

export function createFullPermissionMatrix(): AdminPermissionMatrix {
  const matrix = {} as AdminPermissionMatrix;
  for (const mod of ADMIN_MODULE_KEYS) {
    matrix[mod] = { read: true, create: true, edit: true, delete: true };
  }
  return matrix;
}

export function sanitizePermissionMatrix(
  input: any,
  fallback?: AdminPermissionMatrix
): AdminPermissionMatrix {
  const base = fallback ? JSON.parse(JSON.stringify(fallback)) : createEmptyPermissionMatrix();
  if (!input || typeof input !== 'object') return base;
  for (const mod of ADMIN_MODULE_KEYS) {
    if (input[mod] && typeof input[mod] === 'object') {
      for (const act of ADMIN_PERMISSION_ACTIONS) {
        if (typeof input[mod][act] === 'boolean') {
          base[mod][act] = input[mod][act];
        }
      }
    }
  }
  return base;
}

export type AdminCustomPermissionOverrides = Partial<
  Record<AdminModuleKey, Partial<Record<AdminPermissionAction, boolean>>>
>;

export function sanitizeCustomPermissionOverrides(input: any): AdminCustomPermissionOverrides {
  const out: AdminCustomPermissionOverrides = {};
  if (!input || typeof input !== 'object') return out;
  for (const mod of ADMIN_MODULE_KEYS) {
    if (input[mod] && typeof input[mod] === 'object') {
      const modOverrides: Partial<Record<AdminPermissionAction, boolean>> = {};
      let hasAny = false;
      for (const act of ADMIN_PERMISSION_ACTIONS) {
        if (typeof input[mod][act] === 'boolean') {
          modOverrides[act] = input[mod][act];
          hasAny = true;
        }
      }
      if (hasAny) out[mod] = modOverrides;
    }
  }
  return out;
}

export interface AdminRoleRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
  accentColor: 'rose' | 'indigo' | 'emerald' | 'amber' | 'slate';
  permissions: AdminPermissionMatrix;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAccountRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  roleId: string;
  roleSlug: string;
  active: boolean;
  customPermissions?: AdminCustomPermissionOverrides;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  lastAccessAt: string;
  notes?: string;
}

export interface AdminAccessLogRecord {
  id: string;
  adminId: string;
  adminName: string;
  adminUsername: string;
  roleSlug: string;
  roleName: string;
  module: string;
  action: string;
  endpoint: string;
  status: 'granted' | 'denied';
  reason?: string;
  timestamp: string;
}

export interface AdminPermissionChangeLogRecord {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorUsername: string;
  actorRole: string;
  targetType: 'admin_account' | 'role';
  targetId: string;
  targetLabel: string;
  changeType:
    | 'create_admin'
    | 'assign_role'
    | 'update_permissions'
    | 'revoke_permissions'
    | 'toggle_status'
    | 'delete_admin'
    | 'create_role'
    | 'update_role'
    | 'delete_role';
  summary: string;
}

export function getDefaultAdminRoles(): AdminRoleRecord[] {
  const now = '2026-01-10T08:00:00.000Z';

  const superPerms = createFullPermissionMatrix();

  const modPerms = createEmptyPermissionMatrix();
  modPerms.dashboard = { read: true, create: false, edit: false, delete: false };
  modPerms.users = { read: true, create: true, edit: true, delete: false };
  modPerms.models = { read: true, create: true, edit: true, delete: false };
  modPerms.projects_rounds = { read: true, create: true, edit: true, delete: false };
  modPerms.videos = { read: true, create: true, edit: true, delete: true };
  modPerms.chat = { read: true, create: true, edit: true, delete: false };
  modPerms.content = { read: true, create: true, edit: true, delete: true };
  modPerms.moderation = { read: true, create: true, edit: true, delete: false };
  modPerms.votes = { read: true, create: false, edit: false, delete: false };
  modPerms.first100 = { read: true, create: false, edit: false, delete: false };
  modPerms.audit = { read: true, create: false, edit: false, delete: false };
  // Explicit zero access to payments, commissions_profits, config, roles_permissions

  const finPerms = createEmptyPermissionMatrix();
  finPerms.dashboard = { read: true, create: false, edit: false, delete: false };
  finPerms.payments = { read: true, create: true, edit: true, delete: false };
  finPerms.commissions_profits = { read: true, create: true, edit: true, delete: false };
  finPerms.first100 = { read: true, create: false, edit: true, delete: false };
  finPerms.projects_rounds = { read: true, create: false, edit: false, delete: false };
  finPerms.users = { read: true, create: false, edit: false, delete: false };
  finPerms.models = { read: true, create: false, edit: false, delete: false };
  finPerms.content = { read: true, create: false, edit: false, delete: false };
  finPerms.votes = { read: true, create: false, edit: false, delete: false };
  finPerms.config = { read: true, create: false, edit: false, delete: false };
  finPerms.audit = { read: true, create: false, edit: false, delete: false };
  // Cannot modify users, videos, conversations, critical config or roles_permissions

  return [
    {
      id: 'role-superadmin',
      slug: 'superadmin',
      name: 'Superadministrador',
      description:
        'Acceso completo a todos los módulos, configuraciones, usuarios, datos, operaciones financieras y permisos. Es el único rol autorizado para crear, modificar o eliminar roles y asignar privilegios administrativos.',
      isSystem: true,
      accentColor: 'rose',
      permissions: superPerms,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'role-moderator',
      slug: 'moderator',
      name: 'Moderador',
      description:
        'Acceso a Gestión de Usuarios, Gestión de Modelos, Gestión de Vídeos, Gestión de Chat, Proyectos y Rondas, Contenido y Avisos, y Moderación. Sin acceso a pagos, comisiones, beneficios ni configuraciones críticas.',
      isSystem: true,
      accentColor: 'indigo',
      permissions: modPerms,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'role-financial-supervisor',
      slug: 'financial_supervisor',
      name: 'Supervisor Financiero',
      description:
        'Acceso a Gestión de Pagos, Transacciones, Comisiones, Beneficios y estadísticas económicas. Puede consultar información general, pero no modificar usuarios, vídeos ni conversaciones.',
      isSystem: true,
      accentColor: 'emerald',
      permissions: finPerms,
      createdAt: now,
      updatedAt: now
    }
  ];
}

export function getDefaultAdminAccounts(): AdminAccountRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'adm-super-001',
      name: 'Adriana Lima',
      username: 'adrianalima',
      email: 'vs.ernesto@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      roleId: 'role-superadmin',
      roleSlug: 'superadmin',
      active: true,
      customPermissions: {},
      createdAt: '2025-01-10T08:00:00.000Z',
      createdBy: 'Sistema Fashion Finances',
      updatedAt: now,
      lastAccessAt: now,
      notes: 'Titular principal de la plataforma con control total de gobierno y seguridad.'
    },
    {
      id: 'adm-mod-001',
      name: 'Elena Navarro',
      username: 'elena_mod',
      email: 'moderacion@fashionfinances.com',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
      roleId: 'role-moderator',
      roleSlug: 'moderator',
      active: true,
      customPermissions: {},
      createdAt: '2026-02-01T10:30:00.000Z',
      createdBy: 'Adriana Lima',
      updatedAt: now,
      lastAccessAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      notes: 'Responsable de moderación de vídeos, chat, comunidad y validación de modelos.'
    },
    {
      id: 'adm-fin-001',
      name: 'Carlos Mendoza',
      username: 'carlos_finanzas',
      email: 'finanzas@fashionfinances.com',
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
      roleId: 'role-financial-supervisor',
      roleSlug: 'financial_supervisor',
      active: true,
      customPermissions: {},
      createdAt: '2026-02-12T09:00:00.000Z',
      createdBy: 'Adriana Lima',
      updatedAt: now,
      lastAccessAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
      notes: 'Auditoría de custodia Escrow, liquidaciones de rondas y comisiones 10%/10%/80%.'
    }
  ];
}

export function computeEffectivePermissions(
  account: AdminAccountRecord | null | undefined,
  role: AdminRoleRecord | null | undefined
): AdminPermissionMatrix {
  if (!account || !account.active || !role) {
    return createEmptyPermissionMatrix();
  }
  if (role.slug === 'superadmin') {
    return createFullPermissionMatrix();
  }
  const effective = sanitizePermissionMatrix(role.permissions);
  const overrides = account.customPermissions || {};
  for (const mod of ADMIN_MODULE_KEYS) {
    // Non-superadmins can NEVER gain write/create/edit/delete privileges on roles_permissions
    if (mod === 'roles_permissions') {
      effective.roles_permissions = {
        read: Boolean(role.permissions?.roles_permissions?.read && overrides.roles_permissions?.read !== false),
        create: false,
        edit: false,
        delete: false
      };
      continue;
    }
    const modOverride = overrides[mod];
    if (modOverride && typeof modOverride === 'object') {
      for (const act of ADMIN_PERMISSION_ACTIONS) {
        if (typeof modOverride[act] === 'boolean') {
          effective[mod][act] = modOverride[act] as boolean;
        }
      }
    }
  }
  return effective;
}

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  adminUser: string;
  action: string;
  module: 'usuarios' | 'proyectos' | 'financiacion' | 'modelos' | 'contenido' | 'configuracion' | 'seguridad' | 'videos' | 'chat' | 'roles_permisos';
  targetId: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}

const DB_PATH = path.join(process.cwd(), 'admin_database.json');
const AUDIT_PATH = path.join(process.cwd(), 'admin_audit_logs.json');

// Initial seed data based on Fashion Finances actual ecosystem
function getInitialDatabase() {
  const users: AdminUserRecord[] = [
    {
      id: 'usr-admin-001',
      name: 'Super Admin',
      username: 'admin',
      email: 'admin@fashionfinances.com',
      role: 'admin',
      status: 'active',
      balance: 50000.00,
      totalEarnings: 15200.00,
      totalInvested: 10000.00,
      totalCommissions: 4500.00,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      verified: true,
      registeredAt: '2025-01-10T08:00:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1',
      notes: 'Administrador central de la plataforma Fashion Finances con acceso a auditoría y balances.'
    },
    {
      id: 'usr-investor-001',
      name: 'Ernesto V. S.',
      username: 'ernesto',
      email: 'ernesto.vs@inversorprivado.es',
      role: 'investor',
      status: 'active',
      balance: 1250.00,
      totalEarnings: 840.00,
      totalInvested: 2400.00,
      totalCommissions: 120.00,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      verified: true,
      registeredAt: '2026-02-15T12:00:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1',
      city: 'Madrid, España'
    },
    {
      id: 'usr-model-001',
      name: 'Adriana Lima',
      username: 'adrianalima',
      email: 'adriana@victoriassecret.com',
      role: 'model',
      status: 'active',
      balance: 14500.00,
      totalEarnings: 68500.00,
      totalInvested: 5000.00,
      totalCommissions: 3400.00,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=650',
      verified: true,
      registeredAt: '2025-03-01T10:00:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-2',
      notes: 'Top Model Oficial y Patrocinadora de Honor en Fashion Finances.'
    },
    {
      id: 'usr-model-002',
      name: 'Sophia Loren',
      username: 'sophialoren',
      email: 'sophia@fashionfinances.com',
      role: 'model',
      status: 'active',
      balance: 3200.00,
      totalEarnings: 12400.00,
      totalInvested: 1200.00,
      totalCommissions: 890.00,
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=600',
      verified: true,
      registeredAt: '2025-06-12T14:30:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1'
    },
    {
      id: 'usr-investor-002',
      name: 'Marcos Inversor',
      username: 'marcos_inv',
      email: 'marcos@venturesfashion.es',
      role: 'investor',
      status: 'active',
      balance: 4800.00,
      totalEarnings: 2100.00,
      totalInvested: 7500.00,
      totalCommissions: 310.00,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      verified: true,
      registeredAt: '2026-03-20T16:00:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1'
    },
    {
      id: 'usr-investor-003',
      name: 'Clara Domínguez',
      username: 'clara_d',
      email: 'clara@domingueztextil.com',
      role: 'investor',
      status: 'active',
      balance: 850.00,
      totalEarnings: 420.00,
      totalInvested: 1600.00,
      totalCommissions: 80.00,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
      verified: true,
      registeredAt: '2026-04-05T09:15:00Z',
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1'
    },
    {
      id: 'usr-investor-004',
      name: 'Usuario Sospechoso (Cuenta de Prueba)',
      username: 'bot_test_23',
      email: 'spammer@tempmail.org',
      role: 'visitor',
      status: 'suspended',
      balance: 0.00,
      totalEarnings: 0.00,
      totalInvested: 0.00,
      totalCommissions: 0.00,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
      verified: false,
      registeredAt: '2026-05-01T22:10:00Z',
      lastLogin: '2026-05-01T22:15:00Z',
      patrocinadorId: 'model-1',
      notes: 'Suspendido automáticamente por intento de duplicación de peticiones.'
    }
  ];

  const projects: AdminProjectRecord[] = [
    {
      id: 'proj-1',
      title: 'Milano Vintage Denim',
      userId: 'usr-investor-001',
      authorName: 'Ernesto V. S.',
      category: 'Streetwear & Denim',
      budget: 15000,
      fundingGoal: 25000,
      objective: 'Colección cápsula de denim reciclado de alta costura confeccionado éticamente.',
      status: 'active',
      votesReceived: 18,
      createdAt: '2026-04-10T11:00:00Z',
      updatedAt: '2026-05-18T14:00:00Z',
      reviewedBy: 'Super Admin'
    },
    {
      id: 'proj-2',
      title: 'Silk & Shadows Runway',
      userId: 'usr-model-001',
      authorName: 'Adriana Lima',
      category: 'Haute Couture',
      budget: 85000,
      fundingGoal: 100000,
      objective: 'Pasarela exclusiva de vestidos de seda italiana con proyección inmersiva 3D.',
      status: 'active',
      votesReceived: 42,
      createdAt: '2026-04-15T16:20:00Z',
      updatedAt: '2026-05-19T10:15:00Z',
      reviewedBy: 'Super Admin'
    },
    {
      id: 'proj-3',
      title: 'Neo-Tokyo Techwear Capsule',
      userId: 'usr-investor-002',
      authorName: 'Marcos Inversor',
      category: 'Casual & Lifestyle',
      budget: 18000,
      fundingGoal: 30000,
      objective: 'Prendas impermeables con tejidos termosensibles y corte modular para entornos urbanos.',
      status: 'pending',
      votesReceived: 6,
      createdAt: '2026-05-14T09:30:00Z',
      updatedAt: '2026-05-14T09:30:00Z'
    },
    {
      id: 'proj-4',
      title: 'Ecoluxe Botanical Leather',
      userId: 'usr-investor-003',
      authorName: 'Clara Domínguez',
      category: 'Calzado & Marroquinería',
      budget: 12000,
      fundingGoal: 20000,
      objective: 'Marroquinería vegana a base de residuos de manzana y cáñamo con acabados de lujo.',
      status: 'pending',
      votesReceived: 11,
      createdAt: '2026-05-16T12:00:00Z',
      updatedAt: '2026-05-16T12:00:00Z'
    },
    {
      id: 'proj-5',
      title: 'Campaña Ilícita Sin Licencia',
      userId: 'usr-investor-004',
      authorName: 'bot_test_23',
      category: 'Varios',
      budget: 50000,
      fundingGoal: 50000,
      objective: 'Campaña no autorizada con marcas registradas de terceros.',
      status: 'rejected',
      votesReceived: 0,
      createdAt: '2026-05-01T22:12:00Z',
      updatedAt: '2026-05-01T22:14:00Z',
      rejectionReason: 'Violación flagrante de derechos de autor y términos de marca de Fashion Finances.',
      reviewedBy: 'Super Admin'
    }
  ];

  const sessions: AdminSessionRecord[] = [
    {
      id: 'sess-workers-1',
      title: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      participantsCount: 10,
      maxParticipants: 10,
      status: 'active',
      startDate: '2026-05-20T08:00:00Z',
      endDate: '2026-05-20T20:00:00Z',
      votingPhaseActive: false,
      totalPoolGathered: 100,
      commissionRate: 0.10
    },
    {
      id: 'sess-entrepreneurs-1',
      title: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      participantsCount: 10,
      maxParticipants: 10,
      status: 'active',
      startDate: '2026-05-20T09:00:00Z',
      endDate: '2026-05-20T21:00:00Z',
      votingPhaseActive: true,
      totalPoolGathered: 1000,
      commissionRate: 0.10
    },
    {
      id: 'sess-businessmen-1',
      title: 'Ronda Glamour ✨',
      entryFee: 1000,
      participantsCount: 8,
      maxParticipants: 10,
      status: 'scheduled',
      startDate: '2026-05-21T10:00:00Z',
      endDate: '2026-05-21T22:00:00Z',
      votingPhaseActive: false,
      totalPoolGathered: 8000,
      commissionRate: 0.10
    },
    {
      id: 'sess-topmodels-1',
      title: 'Ronda Elegant & Classic 🤍',
      entryFee: 10000,
      participantsCount: 6,
      maxParticipants: 10,
      status: 'scheduled',
      startDate: '2026-05-22T10:00:00Z',
      endDate: '2026-05-22T22:00:00Z',
      votingPhaseActive: false,
      totalPoolGathered: 60000,
      commissionRate: 0.10
    },
    {
      id: 'sess-investors-1',
      title: 'Ronda High Fashion 👠 (100k)',
      entryFee: 100000,
      participantsCount: 4,
      maxParticipants: 10,
      status: 'scheduled',
      startDate: '2026-05-25T12:00:00Z',
      endDate: '2026-05-25T23:59:00Z',
      votingPhaseActive: false,
      totalPoolGathered: 400000,
      commissionRate: 0.10
    },
    {
      id: 'sess-millionaires-1',
      title: 'Ronda Elite Millionaires 💎 (1M)',
      entryFee: 1000000,
      participantsCount: 2,
      maxParticipants: 10,
      status: 'scheduled',
      startDate: '2026-06-01T12:00:00Z',
      endDate: '2026-06-01T23:59:00Z',
      votingPhaseActive: false,
      totalPoolGathered: 2000000,
      commissionRate: 0.10
    }
  ];

  const tickets: AdminTicketRecord[] = [
    {
      id: 'tkt-101',
      type: 'incidencia',
      title: 'Retraso en acreditación de saldo por pasarela SEPA',
      description: 'El inversor Marcos indicó que una transferencia bancaria tardó más de 24h en reflejarse en Backoffice.',
      reportedBy: 'marcos_inv',
      priority: 'media',
      status: 'resuelta',
      createdAt: '2026-05-18T10:30:00Z',
      resolvedAt: '2026-05-18T14:20:00Z',
      responseNote: 'Saldo verificado y acreditado manualmente en balance seguro.'
    },
    {
      id: 'tkt-102',
      type: 'denuncia',
      title: 'Reporte de bot publicitario en comentarios de Casting Live',
      description: 'Detección de mensajes repetidos con enlaces externos no autorizados.',
      reportedBy: 'adrianalima',
      reportedItem: 'Comentarios de transmisión en vivo',
      priority: 'alta',
      status: 'resuelta',
      createdAt: '2026-05-19T18:00:00Z',
      resolvedAt: '2026-05-19T18:15:00Z',
      responseNote: 'Cuenta de origen bloqueada y comentarios purgados.'
    }
  ];

  const notifications: AdminNotificationRecord[] = [
    {
      id: 'notif-1',
      title: 'Apertura de la Ronda CASUAL & LIFESTYLE (100€)',
      message: 'La mesa de votación financiera se encuentra activa durante los próximos 10 minutos. Revisa las propuestas.',
      targetRole: 'all',
      type: 'info',
      active: true,
      createdAt: '2026-05-20T08:00:00Z'
    },
    {
      id: 'notif-2',
      title: 'Verificación de Saldo en Custodia Escrow',
      message: 'Todos los pagos de cuotas de inscripción han sido asegurados bajo custodia contractual de Backoffice.',
      targetRole: 'investor',
      type: 'exito',
      active: true,
      createdAt: '2026-05-19T15:00:00Z'
    }
  ];

  const config: AdminPlatformConfig = {
    platformName: 'Fashion Finances',
    slogan: 'Casting Live & Fashion Models Crowdfunding Ecosystem',
    contactEmail: 'soporte@fashionfinances.com',
    maintenanceMode: false,
    allowRegistrations: true,
    minEntryFee: 10,
    votingDurationMinutes: 10,
    platformCommissionPercent: 10.0,
    modelsCommissionPercent: 10.0,
    winnersCommissionPercent: 80.0,
    roundEntryFees: DEFAULT_ROUND_ENTRY_FEES.map((item) => ({ ...item })),
    escrowCustodyEnabled: true,
    activeAnnouncementBanner: '✨ ¡Bienvenido a Fashion Finances! Rondas de financiación de moda abiertas con garantía Escrow.',
    showAnnouncementBanner: true
  };

  const roundHistory = getInitialRoundHistory();

  return {
    users,
    projects,
    sessions,
    roundHistory,
    tickets,
    notifications,
    config,
    castingVotes: [],
    deletedUsernames: [],
    balanceTransfers: [] as AdminBalanceTransferRecord[],
    ambassadorApplications: [] as AdminAmbassadorApplication[],
    videos: [] as AdminVideoRecord[],
    videoModerationHistory: [] as AdminVideoModerationEntry[],
    chatMessages: [] as AdminChatMessageRecord[],
    chatRestrictions: [] as AdminChatRestrictionRecord[],
    chatIncidents: [] as AdminChatIncidentRecord[],
    chatInterventions: [] as AdminChatInterventionRecord[],
    adminRoles: getDefaultAdminRoles(),
    adminAccounts: getDefaultAdminAccounts(),
    adminAccessLogs: [
      {
        id: 'alog-init-1',
        adminId: 'adm-super-001',
        adminName: 'Adriana Lima',
        adminUsername: 'adrianalima',
        roleSlug: 'superadmin',
        roleName: 'Superadministrador',
        module: 'roles_permissions',
        action: 'Inicialización de Gobierno RBAC',
        endpoint: '/api/admin/rbac/overview',
        status: 'granted',
        timestamp: new Date().toISOString()
      }
    ] as AdminAccessLogRecord[],
    adminPermissionLogs: [
      {
        id: 'plog-init-1',
        timestamp: new Date().toISOString(),
        actorId: 'adm-super-001',
        actorName: 'Adriana Lima',
        actorUsername: 'adrianalima',
        actorRole: 'Superadministrador',
        targetType: 'role',
        targetId: 'role-superadmin',
        targetLabel: 'Superadministrador / Moderador / Supervisor Financiero',
        changeType: 'create_role',
        summary: 'Estructura inicial de 3 roles base configurada con control granular por módulo y acción.'
      }
    ] as AdminPermissionChangeLogRecord[]
  };
}

export function getInitialRoundHistory(): AdminRoundHistoryRecord[] {
  return [
    // 1. Round STREETWEAR & URBAN (10€) — sess-workers-1
    {
      id: 'hist-street-6',
      sessionId: 'sess-workers-1',
      editionNumber: 6,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-19T18:00:00Z',
      completedAt: '2026-05-19T19:05:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Eco-Fashion Runway',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Eco-Fashion Runway', votes: 6, isWinner: true },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Milano Vintage Denim', votes: 2 },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Raw Canvas Street', votes: 1 },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Urban Knit 26', votes: 1 },
        { name: 'Mateo Ruiz', username: 'mruiz_design', projectTitle: 'Concrete Sneakers', votes: 0 }
      ]
    },
    {
      id: 'hist-street-5',
      sessionId: 'sess-workers-1',
      editionNumber: 5,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-17T16:30:00Z',
      completedAt: '2026-05-17T17:35:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Ernesto V. S.',
      winnerUsername: 'ernesto',
      winnerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Milano Vintage Denim',
      votesReceived: 5,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Milano Vintage Denim', votes: 5, isWinner: true },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Velvet Bomber Drop', votes: 3 },
        { name: 'Lucas Vidal', username: 'lvidal', projectTitle: 'Upcycled Cargo Lab', votes: 2 },
        { name: 'Elena Costa', username: 'elenacosta', projectTitle: 'Solar Dye Tees', votes: 0 }
      ]
    },
    {
      id: 'hist-street-4',
      sessionId: 'sess-workers-1',
      editionNumber: 4,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-14T15:00:00Z',
      completedAt: '2026-05-14T16:08:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Clara Domínguez',
      winnerUsername: 'clara_d',
      winnerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Hemp & Denim Capsule',
      votesReceived: 4,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      isTie: true,
      coWinners: ['Marcos Inversor'],
      status: 'empate_repartido',
      participants: [
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Hemp & Denim Capsule', votes: 4, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Neon Skate Archive', votes: 4, isWinner: true },
        { name: 'Valeria Cruz', username: 'valeriacruz', projectTitle: 'Soho Patchwork', votes: 2 },
        { name: 'Diego Sanz', username: 'diegosanz', projectTitle: 'Mono Street Studio', votes: 0 }
      ]
    },
    {
      id: 'hist-street-3',
      sessionId: 'sess-workers-1',
      editionNumber: 3,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-10T11:00:00Z',
      completedAt: '2026-05-10T12:04:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Marcos Inversor',
      winnerUsername: 'marcos_inv',
      winnerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Subway Utility Wear',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Subway Utility Wear', votes: 6, isWinner: true },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Pink District Hoodie', votes: 3 },
        { name: 'Sofía Mendoza', username: 'sofiam', projectTitle: 'Recycled Nylon Drop', votes: 1 }
      ]
    },
    {
      id: 'hist-street-2',
      sessionId: 'sess-workers-1',
      editionNumber: 2,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-05T17:15:00Z',
      completedAt: '2026-05-05T18:20:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Sophia Loren',
      winnerUsername: 'sophialoren',
      winnerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Roma Street Couture',
      votesReceived: 7,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Roma Street Couture', votes: 7, isWinner: true },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Urban Selvedge 01', votes: 2 },
        { name: 'Camila Vega', username: 'camilavega', projectTitle: 'Berlin Raw Fleece', votes: 1 }
      ]
    },
    {
      id: 'hist-street-1',
      sessionId: 'sess-workers-1',
      editionNumber: 1,
      roundTitle: 'Round STREETWEAR & URBAN',
      entryFee: 10,
      heldAt: '2026-05-01T14:00:00Z',
      completedAt: '2026-05-01T15:02:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100,
      winnerPrize: 80,
      sponsorReward: 10,
      platformCommission: 10,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Genesis Streetwear Capsule',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Genesis Streetwear Capsule', votes: 6, isWinner: true },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Organic Tee Atelier', votes: 3 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Denim Lab Alpha', votes: 1 }
      ]
    },

    // 2. Round CASUAL & LIFESTYLE (100€) — sess-entrepreneurs-1
    {
      id: 'hist-casual-5',
      sessionId: 'sess-entrepreneurs-1',
      editionNumber: 5,
      roundTitle: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      heldAt: '2026-05-19T12:00:00Z',
      completedAt: '2026-05-19T13:05:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000,
      winnerPrize: 800,
      sponsorReward: 100,
      platformCommission: 100,
      winnerName: 'Marcos Inversor',
      winnerUsername: 'marcos_inv',
      winnerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Neo-Tokyo Techwear Capsule',
      votesReceived: 5,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Neo-Tokyo Techwear Capsule', votes: 5, isWinner: true },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Ecoluxe Botanical Leather', votes: 3 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Mediterranean Linen Line', votes: 2 }
      ]
    },
    {
      id: 'hist-casual-4',
      sessionId: 'sess-entrepreneurs-1',
      editionNumber: 4,
      roundTitle: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      heldAt: '2026-05-15T17:00:00Z',
      completedAt: '2026-05-15T18:06:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000,
      winnerPrize: 800,
      sponsorReward: 100,
      platformCommission: 100,
      winnerName: 'Clara Domínguez',
      winnerUsername: 'clara_d',
      winnerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Ecoluxe Botanical Leather',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Ecoluxe Botanical Leather', votes: 6, isWinner: true },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Riviera Resort Knit', votes: 2 },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Linen & Pearl Everyday', votes: 2 }
      ]
    },
    {
      id: 'hist-casual-3',
      sessionId: 'sess-entrepreneurs-1',
      editionNumber: 3,
      roundTitle: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      heldAt: '2026-05-11T10:30:00Z',
      completedAt: '2026-05-11T11:34:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000,
      winnerPrize: 800,
      sponsorReward: 100,
      platformCommission: 100,
      winnerName: 'Ernesto V. S.',
      winnerUsername: 'ernesto',
      winnerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Nordic Cashmere Essentials',
      votesReceived: 4,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      isTie: true,
      coWinners: ['Sophia Loren'],
      status: 'empate_repartido',
      participants: [
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Nordic Cashmere Essentials', votes: 4, isWinner: true },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Amalfi Silk Shirts', votes: 4, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Modular Travel Suit', votes: 2 }
      ]
    },
    {
      id: 'hist-casual-2',
      sessionId: 'sess-entrepreneurs-1',
      editionNumber: 2,
      roundTitle: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      heldAt: '2026-05-06T16:00:00Z',
      completedAt: '2026-05-06T17:04:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000,
      winnerPrize: 800,
      sponsorReward: 100,
      platformCommission: 100,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Satin Lounge Collection',
      votesReceived: 7,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Satin Lounge Collection', votes: 7, isWinner: true },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Botanical Bags S26', votes: 2 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Casual Tailored Denim', votes: 1 }
      ]
    },
    {
      id: 'hist-casual-1',
      sessionId: 'sess-entrepreneurs-1',
      editionNumber: 1,
      roundTitle: 'Round CASUAL & LIFESTYLE',
      entryFee: 100,
      heldAt: '2026-04-29T18:00:00Z',
      completedAt: '2026-04-29T19:03:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000,
      winnerPrize: 800,
      sponsorReward: 100,
      platformCommission: 100,
      winnerName: 'Sophia Loren',
      winnerUsername: 'sophialoren',
      winnerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Prêt-à-Porter Milano',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Prêt-à-Porter Milano', votes: 6, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Urban Minimalist Core', votes: 3 },
        { name: 'Elena Costa', username: 'elenacosta', projectTitle: 'Coastline Linen', votes: 1 }
      ]
    },

    // 3. Ronda Glamour ✨ (1.000€) — sess-businessmen-1
    {
      id: 'hist-glamour-4',
      sessionId: 'sess-businessmen-1',
      editionNumber: 4,
      roundTitle: 'Ronda Glamour ✨',
      entryFee: 1000,
      heldAt: '2026-05-18T20:00:00Z',
      completedAt: '2026-05-18T21:08:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000,
      winnerPrize: 8000,
      sponsorReward: 1000,
      platformCommission: 1000,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Silk & Shadows Runway',
      votesReceived: 7,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Silk & Shadows Runway', votes: 7, isWinner: true },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Cannes Velvet Gala', votes: 2 },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Noir Tuxedo Atelier', votes: 1 }
      ]
    },
    {
      id: 'hist-glamour-3',
      sessionId: 'sess-businessmen-1',
      editionNumber: 3,
      roundTitle: 'Ronda Glamour ✨',
      entryFee: 1000,
      heldAt: '2026-05-12T19:00:00Z',
      completedAt: '2026-05-12T20:06:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000,
      winnerPrize: 8000,
      sponsorReward: 1000,
      platformCommission: 1000,
      winnerName: 'Sophia Loren',
      winnerUsername: 'sophialoren',
      winnerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Venezia Red Carpet Gowns',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Venezia Red Carpet Gowns', votes: 6, isWinner: true },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Crystal Clutch Capsule', votes: 3 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Midnight Satin Edition', votes: 1 }
      ]
    },
    {
      id: 'hist-glamour-2',
      sessionId: 'sess-businessmen-1',
      editionNumber: 2,
      roundTitle: 'Ronda Glamour ✨',
      entryFee: 1000,
      heldAt: '2026-05-04T18:30:00Z',
      completedAt: '2026-05-04T19:35:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000,
      winnerPrize: 8000,
      sponsorReward: 1000,
      platformCommission: 1000,
      winnerName: 'Ernesto V. S.',
      winnerUsername: 'ernesto',
      winnerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Pearl Atelier Eveningwear',
      votesReceived: 5,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Pearl Atelier Eveningwear', votes: 5, isWinner: true },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Rose Gold Corsetry', votes: 3 },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Velvet Evening Line', votes: 2 }
      ]
    },
    {
      id: 'hist-glamour-1',
      sessionId: 'sess-businessmen-1',
      editionNumber: 1,
      roundTitle: 'Ronda Glamour ✨',
      entryFee: 1000,
      heldAt: '2026-04-24T20:00:00Z',
      completedAt: '2026-04-24T21:05:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000,
      winnerPrize: 8000,
      sponsorReward: 1000,
      platformCommission: 1000,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Angel Wings Couture Show',
      votesReceived: 8,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Angel Wings Couture Show', votes: 8, isWinner: true },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Diamond Silk Scarves', votes: 2 }
      ]
    },

    // 4. Ronda Elegant & Classic 🤍 (10.000€) — sess-topmodels-1
    {
      id: 'hist-elegant-3',
      sessionId: 'sess-topmodels-1',
      editionNumber: 3,
      roundTitle: 'Ronda Elegant & Classic 🤍',
      entryFee: 10000,
      heldAt: '2026-05-16T19:00:00Z',
      completedAt: '2026-05-16T20:10:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100000,
      winnerPrize: 80000,
      sponsorReward: 10000,
      platformCommission: 10000,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Maison Perla Haute Joaillerie',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Maison Perla Haute Joaillerie', votes: 6, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Savile Row Bespoke Wool', votes: 3 },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Classic Ivory Tailoring', votes: 1 }
      ]
    },
    {
      id: 'hist-elegant-2',
      sessionId: 'sess-topmodels-1',
      editionNumber: 2,
      roundTitle: 'Ronda Elegant & Classic 🤍',
      entryFee: 10000,
      heldAt: '2026-05-03T18:00:00Z',
      completedAt: '2026-05-03T19:08:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100000,
      winnerPrize: 80000,
      sponsorReward: 10000,
      platformCommission: 10000,
      winnerName: 'Marcos Inversor',
      winnerUsername: 'marcos_inv',
      winnerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Atelier Florentino Shoes',
      votesReceived: 5,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Atelier Florentino Shoes', votes: 5, isWinner: true },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Heritage Cashmere Coats', votes: 3 },
        { name: 'Clara Domínguez', username: 'clara_d', projectTitle: 'Artisan Leather Trunks', votes: 2 }
      ]
    },
    {
      id: 'hist-elegant-1',
      sessionId: 'sess-topmodels-1',
      editionNumber: 1,
      roundTitle: 'Ronda Elegant & Classic 🤍',
      entryFee: 10000,
      heldAt: '2026-04-18T17:00:00Z',
      completedAt: '2026-04-18T18:05:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 100000,
      winnerPrize: 80000,
      sponsorReward: 10000,
      platformCommission: 10000,
      winnerName: 'Sophia Loren',
      winnerUsername: 'sophialoren',
      winnerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Roma Timeless Silks',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Roma Timeless Silks', votes: 6, isWinner: true },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'White Diamond Couture', votes: 4 }
      ]
    },

    // 5. Ronda High Fashion 👠 (100k) — sess-investors-1
    {
      id: 'hist-high-3',
      sessionId: 'sess-investors-1',
      editionNumber: 3,
      roundTitle: 'Ronda High Fashion 👠 (100k)',
      entryFee: 100000,
      heldAt: '2026-05-14T20:00:00Z',
      completedAt: '2026-05-14T21:12:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000000,
      winnerPrize: 800000,
      sponsorReward: 100000,
      platformCommission: 100000,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Paris Haute Couture Week Pavilion',
      votesReceived: 7,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Paris Haute Couture Week Pavilion', votes: 7, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Bio-Silk Smart Textiles Lab', votes: 2 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Milan Flagship Atelier', votes: 1 }
      ]
    },
    {
      id: 'hist-high-2',
      sessionId: 'sess-investors-1',
      editionNumber: 2,
      roundTitle: 'Ronda High Fashion 👠 (100k)',
      entryFee: 100000,
      heldAt: '2026-04-28T19:00:00Z',
      completedAt: '2026-04-28T20:09:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000000,
      winnerPrize: 800000,
      sponsorReward: 100000,
      platformCommission: 100000,
      winnerName: 'Ernesto V. S.',
      winnerUsername: 'ernesto',
      winnerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Global Runway Streaming House',
      votesReceived: 5,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Global Runway Streaming House', votes: 5, isWinner: true },
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Maison Loren Fragrance & Silk', votes: 3 },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Carbon-Zero Luxury Tannery', votes: 2 }
      ]
    },
    {
      id: 'hist-high-1',
      sessionId: 'sess-investors-1',
      editionNumber: 1,
      roundTitle: 'Ronda High Fashion 👠 (100k)',
      entryFee: 100000,
      heldAt: '2026-04-10T18:00:00Z',
      completedAt: '2026-04-10T19:06:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 1000000,
      winnerPrize: 800000,
      sponsorReward: 100000,
      platformCommission: 100000,
      winnerName: 'Sophia Loren',
      winnerUsername: 'sophialoren',
      winnerAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Grand Palais Bridal Couture',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Sophia Loren', username: 'sophialoren', projectTitle: 'Grand Palais Bridal Couture', votes: 6, isWinner: true },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'New York Couture Gala', votes: 4 }
      ]
    },

    // 6. Ronda Elite Millionaires 💎 (1M) — sess-millionaires-1
    {
      id: 'hist-elite-2',
      sessionId: 'sess-millionaires-1',
      editionNumber: 2,
      roundTitle: 'Ronda Elite Millionaires 💎 (1M)',
      entryFee: 1000000,
      heldAt: '2026-05-08T21:00:00Z',
      completedAt: '2026-05-08T22:15:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000000,
      winnerPrize: 8000000,
      sponsorReward: 1000000,
      platformCommission: 1000000,
      winnerName: 'Adriana Lima',
      winnerUsername: 'adrianalima',
      winnerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Maison Lumière Global Holding',
      votesReceived: 7,
      totalVotesCast: 10,
      sponsorName: 'Sophia Loren',
      status: 'completada',
      participants: [
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Maison Lumière Global Holding', votes: 7, isWinner: true },
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'European Luxury Textile Group', votes: 2 },
        { name: 'Ernesto V. S.', username: 'ernesto', projectTitle: 'Fashion Finances Flagship Tower', votes: 1 }
      ]
    },
    {
      id: 'hist-elite-1',
      sessionId: 'sess-millionaires-1',
      editionNumber: 1,
      roundTitle: 'Ronda Elite Millionaires 💎 (1M)',
      entryFee: 1000000,
      heldAt: '2026-04-02T20:00:00Z',
      completedAt: '2026-04-02T21:10:00Z',
      participantsCount: 10,
      maxParticipants: 10,
      totalPool: 10000000,
      winnerPrize: 8000000,
      sponsorReward: 1000000,
      platformCommission: 1000000,
      winnerName: 'Marcos Inversor',
      winnerUsername: 'marcos_inv',
      winnerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      winningProject: 'Milano-Paris Couture Consortium',
      votesReceived: 6,
      totalVotesCast: 10,
      sponsorName: 'Adriana Lima',
      status: 'completada',
      participants: [
        { name: 'Marcos Inversor', username: 'marcos_inv', projectTitle: 'Milano-Paris Couture Consortium', votes: 6, isWinner: true },
        { name: 'Adriana Lima', username: 'adrianalima', projectTitle: 'Imperial Diamond Runway', votes: 4 }
      ]
    }
  ];
}

function getInitialAuditLogs(): AdminAuditLog[] {
  return [
    {
      id: 'log-seed-1',
      timestamp: '2026-05-19T14:00:00Z',
      adminUser: 'Super Admin',
      action: 'Aprobación de Proyecto',
      module: 'proyectos',
      targetId: 'proj-2',
      details: 'Proyecto "Silk & Shadows Runway" aprobado y publicado para rondas de inversión.',
      severity: 'info'
    },
    {
      id: 'log-seed-2',
      timestamp: '2026-05-19T18:15:00Z',
      adminUser: 'Super Admin',
      action: 'Suspensión de Cuenta',
      module: 'usuarios',
      targetId: 'usr-investor-004',
      details: 'Suspensión preventiva del usuario bot_test_23 por spam en feed.',
      severity: 'warning'
    },
    {
      id: 'log-seed-3',
      timestamp: '2026-05-20T08:00:00Z',
      adminUser: 'Super Admin',
      action: 'Activación de Ronda',
      module: 'financiacion',
      targetId: 'sess-entrepreneurs-1',
      details: 'Inicio oficial de la ronda CASUAL & LIFESTYLE 100€ con 10 participantes.',
      severity: 'info'
    }
  ];
}

export function loadAdminDatabase() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(content);
      let modified = false;
      if (!Array.isArray(parsed.roundHistory) || parsed.roundHistory.length === 0) {
        parsed.roundHistory = getInitialRoundHistory();
        modified = true;
      }
      if (Array.isArray(parsed.sessions)) {
        for (const s of parsed.sessions) {
          if (s.commissionRate !== 0.10) {
            s.commissionRate = 0.10;
            modified = true;
          }
        }
      }
      if (Array.isArray(parsed.roundHistory)) {
        for (const h of parsed.roundHistory) {
          const expectedCommission = Number(((Number(h.totalPool) || 0) * 0.10).toFixed(2));
          if (h.platformCommission !== expectedCommission) {
            h.platformCommission = expectedCommission;
            modified = true;
          }
        }
      }
      if (parsed.config) {
        if (parsed.config.platformCommissionPercent === 5 || typeof parsed.config.platformCommissionPercent !== 'number') {
          parsed.config.platformCommissionPercent = 10.0;
          modified = true;
        }
        if (typeof parsed.config.modelsCommissionPercent !== 'number') {
          parsed.config.modelsCommissionPercent = 10.0;
          modified = true;
        }
        if (typeof parsed.config.winnersCommissionPercent !== 'number') {
          parsed.config.winnersCommissionPercent = 80.0;
          modified = true;
        }
        if (!Array.isArray(parsed.config.roundEntryFees) || parsed.config.roundEntryFees.length < 6) {
          const sessionsById = new Map<string, any>(
            Array.isArray(parsed.sessions) ? parsed.sessions.map((s: any) => [s.id, s]) : []
          );
          parsed.config.roundEntryFees = DEFAULT_ROUND_ENTRY_FEES.map((def) => {
            const matchedSession = sessionsById.get(def.sessionId);
            return {
              sessionId: def.sessionId,
              roundTitle: matchedSession?.title || def.roundTitle,
              entryFee: typeof matchedSession?.entryFee === 'number' ? matchedSession.entryFee : def.entryFee
            };
          });
          modified = true;
        }
      }
      if (Array.isArray(parsed.users)) {
        for (const u of parsed.users) {
          if (
            (u.id === 'usr-investor-001' || u.username === 'ernesto') &&
            typeof u.email === 'string' &&
            u.email.toLowerCase().includes('fashionfinance')
          ) {
            u.email = 'ernesto.vs@inversorprivado.es';
            modified = true;
          }
        }
        // Unify duplicate @marcos auto-synced account into canonical Marcos Inversor (usr-investor-002 / @marcos_inv)
        const canonicalMarcosIdx = parsed.users.findIndex(
          (u: any) => u && (u.id === 'usr-investor-002' || String(u.username || '').toLowerCase() === 'marcos_inv')
        );
        const dupMarcosIdx = parsed.users.findIndex(
          (u: any, idx: number) =>
            idx !== canonicalMarcosIdx &&
            u &&
            String(u.username || '').toLowerCase().replace(/^@+/, '') === 'marcos'
        );
        if (canonicalMarcosIdx !== -1 && dupMarcosIdx !== -1) {
          const canonicalMarcos = parsed.users[canonicalMarcosIdx];
          const dupMarcos = parsed.users[dupMarcosIdx];
          const adjList: any[] = Array.isArray(parsed.manualBalanceAdjustments)
            ? parsed.manualBalanceAdjustments
            : [];
          const latestCanonicalAdj = adjList.find((a) => a && a.userId === canonicalMarcos.id);
          const latestDupAdj = adjList.find((a) => a && a.userId === dupMarcos.id);
          if (
            latestDupAdj &&
            (!latestCanonicalAdj ||
              new Date(latestDupAdj.timestamp).getTime() > new Date(latestCanonicalAdj.timestamp).getTime())
          ) {
            canonicalMarcos.balance = Number(dupMarcos.balance || 0);
          }
          // Re-point any historical adjustments on the duplicate to canonical Marcos
          for (const a of adjList) {
            if (a && a.userId === dupMarcos.id) {
              a.userId = canonicalMarcos.id;
              a.username = canonicalMarcos.username;
              a.userName = canonicalMarcos.name;
            }
          }
          parsed.users.splice(dupMarcosIdx, 1);
          modified = true;
        }
      }
      if (Array.isArray(parsed.tickets)) {
        const beforeCount = parsed.tickets.length;
        parsed.tickets = parsed.tickets.filter((t: any) => {
          if (!t) return false;
          const id = String(t.id || '').toLowerCase();
          const title = String(t.title || '').toLowerCase();
          const desc = String(t.description || '').toLowerCase();
          if (
            id === 'tkt-103' ||
            desc.includes('10 marcas') ||
            desc.includes('marca solicitó') ||
            title.includes('exclusividad de patrocinio')
          ) {
            return false;
          }
          return true;
        });
        if (parsed.tickets.length !== beforeCount) {
          modified = true;
        }
      }
      if (!Array.isArray(parsed.castingVotes)) {
        parsed.castingVotes = [];
        modified = true;
      }
      if (!Array.isArray(parsed.deletedUsernames)) {
        parsed.deletedUsernames = [];
        modified = true;
      }
      if (!Array.isArray(parsed.videos)) {
        parsed.videos = [];
        modified = true;
      }
      if (!Array.isArray(parsed.videoModerationHistory)) {
        parsed.videoModerationHistory = [];
        modified = true;
      }
      if (!Array.isArray(parsed.chatMessages)) {
        parsed.chatMessages = [];
        modified = true;
      }
      if (!Array.isArray(parsed.chatRestrictions)) {
        parsed.chatRestrictions = [];
        modified = true;
      }
      if (!Array.isArray(parsed.chatIncidents)) {
        parsed.chatIncidents = [];
        modified = true;
      }
      if (!Array.isArray(parsed.chatInterventions)) {
        parsed.chatInterventions = [];
        modified = true;
      }
      if (!Array.isArray(parsed.adminRoles) || parsed.adminRoles.length === 0) {
        parsed.adminRoles = getDefaultAdminRoles();
        modified = true;
      } else {
        // Ensure all 3 core system roles exist
        const defaultRoles = getDefaultAdminRoles();
        for (const defRole of defaultRoles) {
          if (!parsed.adminRoles.some((r: AdminRoleRecord) => r.slug === defRole.slug)) {
            parsed.adminRoles.push(defRole);
            modified = true;
          }
        }
      }
      if (!Array.isArray(parsed.adminAccounts) || parsed.adminAccounts.length === 0) {
        parsed.adminAccounts = getDefaultAdminAccounts();
        modified = true;
      }
      if (!Array.isArray(parsed.adminAccessLogs)) {
        parsed.adminAccessLogs = [
          {
            id: 'alog-init-1',
            adminId: 'adm-super-001',
            adminName: 'Adriana Lima',
            adminUsername: 'adrianalima',
            roleSlug: 'superadmin',
            roleName: 'Superadministrador',
            module: 'roles_permissions',
            action: 'Inicialización de Gobierno RBAC',
            endpoint: '/api/admin/rbac/overview',
            status: 'granted',
            timestamp: new Date().toISOString()
          }
        ];
        modified = true;
      }
      if (!Array.isArray(parsed.adminPermissionLogs)) {
        parsed.adminPermissionLogs = [
          {
            id: 'plog-init-1',
            timestamp: new Date().toISOString(),
            actorId: 'adm-super-001',
            actorName: 'Adriana Lima',
            actorUsername: 'adrianalima',
            actorRole: 'Superadministrador',
            targetType: 'role',
            targetId: 'role-superadmin',
            targetLabel: 'Superadministrador / Moderador / Supervisor Financiero',
            changeType: 'create_role',
            summary: 'Estructura inicial de 3 roles base configurada con control granular por módulo y acción.'
          }
        ];
        modified = true;
      }
      if (!Array.isArray(parsed.manualBalanceAdjustments)) {
        parsed.manualBalanceAdjustments = [];
        modified = true;
      }
      if (!Array.isArray(parsed.balanceTransfers)) {
        parsed.balanceTransfers = [];
        modified = true;
      }
      if (!Array.isArray(parsed.ambassadorApplications)) {
        parsed.ambassadorApplications = [];
        modified = true;
      }
      if (modified) {
        saveAdminDatabase(parsed);
      }
      return parsed;
    }
  } catch (err) {
    console.error('Error reading admin_database.json:', err);
  }
  const initDb = getInitialDatabase();
  saveAdminDatabase(initDb);
  return initDb;
}

export function resolveSessionIdByFee(entryFee: number): string {
  if (entryFee >= 1000000) return 'sess-millionaires-1';
  if (entryFee >= 100000) return 'sess-investors-1';
  if (entryFee >= 10000) return 'sess-topmodels-1';
  if (entryFee >= 1000) return 'sess-businessmen-1';
  if (entryFee >= 100) return 'sess-entrepreneurs-1';
  return 'sess-workers-1';
}

export function recordCompletedRoundHistory(input: {
  sessionId?: string;
  roundTitle?: string;
  entryFee: number;
  participantsCount?: number;
  maxParticipants?: number;
  totalPool?: number;
  winnerPrize?: number;
  winnerName: string;
  winnerUsername?: string;
  winnerAvatar?: string;
  winningProject: string;
  votesReceived?: number;
  totalVotesCast?: number;
  sponsorName?: string;
  isTie?: boolean;
  coWinners?: string[];
  participants?: AdminRoundHistoryParticipant[];
}): AdminRoundHistoryRecord {
  const db = loadAdminDatabase();
  const history: AdminRoundHistoryRecord[] = Array.isArray(db.roundHistory) ? db.roundHistory : [];
  const fee = Number(input.entryFee) || 10;
  const targetSessionId = input.sessionId && db.sessions?.some((s: AdminSessionRecord) => s.id === input.sessionId)
    ? input.sessionId
    : resolveSessionIdByFee(fee);
  const matchedSession = (db.sessions || []).find((s: AdminSessionRecord) => s.id === targetSessionId);

  const sameSessionEntries = history.filter(h => h.sessionId === targetSessionId);
  const nextEdition = sameSessionEntries.reduce((max, item) => Math.max(max, item.editionNumber || 0), 0) + 1;

  const pCount = Number(input.participantsCount) || 10;
  const maxP = Number(input.maxParticipants) || 10;
  const totalPool = Number(input.totalPool) || fee * pCount;
  const commissionRate = 0.10;
  const nowIso = new Date().toISOString();

  const record: AdminRoundHistoryRecord = {
    id: `hist-${targetSessionId}-${nextEdition}-${Date.now()}`,
    sessionId: targetSessionId,
    editionNumber: nextEdition,
    roundTitle: matchedSession?.title || input.roundTitle || `Ronda ${fee}€`,
    entryFee: fee,
    heldAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    completedAt: nowIso,
    participantsCount: pCount,
    maxParticipants: maxP,
    totalPool,
    winnerPrize: Number(input.winnerPrize) || Number((totalPool * 0.8).toFixed(2)),
    sponsorReward: Number((totalPool * 0.1).toFixed(2)),
    platformCommission: Number((totalPool * commissionRate).toFixed(2)),
    winnerName: input.winnerName || 'Participante Ganador',
    winnerUsername: input.winnerUsername || (input.winnerName || 'ganador').toLowerCase().replace(/[^a-z0-9_]/g, ''),
    winnerAvatar: input.winnerAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    winningProject: input.winningProject || 'Colección Ganadora',
    votesReceived: Number(input.votesReceived) || 5,
    totalVotesCast: Number(input.totalVotesCast) || pCount,
    sponsorName: input.sponsorName || 'Adriana Lima',
    isTie: Boolean(input.isTie),
    coWinners: Array.isArray(input.coWinners) ? input.coWinners : [],
    status: input.isTie ? 'empate_repartido' : 'completada',
    participants: Array.isArray(input.participants) ? input.participants : []
  };

  history.unshift(record);
  db.roundHistory = history;
  saveAdminDatabase(db);
  return record;
}

export function saveAdminDatabase(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving admin_database.json:', err);
  }
}

function normalizeIdentityText(value?: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeIdentityHandle(value?: string): string {
  return normalizeIdentityText(value).replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
}

/**
 * Ensures any user who participated in rounds, authored projects, or received
 * Casting Live votes is present in db.users (unless explicitly deleted by an admin).
 */
export function ensureDerivedUsersInDatabase(db: any): boolean {
  if (!db || typeof db !== 'object') return false;
  if (!Array.isArray(db.users)) db.users = [];
  const deletedSet = new Set<string>(
    (Array.isArray(db.deletedUsernames) ? db.deletedUsernames : []).map((v: any) => normalizeIdentityText(String(v)))
  );

  const existingHandles = new Set<string>();
  const existingNames = new Set<string>();
  for (const u of db.users as AdminUserRecord[]) {
    const h = normalizeIdentityHandle(u.username);
    const n = normalizeIdentityText(u.name);
    if (h) existingHandles.add(h);
    if (n.length >= 4) existingNames.add(n);
  }

  let changed = false;

  const maybeAdd = (candidate: {
    name?: string;
    username?: string;
    avatar?: string;
    role: 'investor' | 'model' | 'visitor';
    registeredAt?: string;
    notes?: string;
  }) => {
    const cleanName = String(candidate.name || '').trim().slice(0, 120);
    const handle = normalizeIdentityHandle(candidate.username || cleanName);
    const normName = normalizeIdentityText(cleanName);
    if (!handle || handle === 'admin') return;
    if (deletedSet.has(handle) || (normName && deletedSet.has(normName))) return;
    if (existingHandles.has(handle) || (normName.length >= 4 && existingNames.has(normName))) return;

    const validRegAt =
      candidate.registeredAt && !Number.isNaN(new Date(candidate.registeredAt).getTime())
        ? new Date(candidate.registeredAt).toISOString()
        : '2026-03-15T12:00:00.000Z';

    const safeAvatar =
      typeof candidate.avatar === 'string' && /^https?:\/\//i.test(candidate.avatar.trim())
        ? candidate.avatar.trim().slice(0, 500)
        : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200';

    const newUser: AdminUserRecord = {
      id: `usr-derived-${handle}`,
      name: cleanName || handle,
      username: handle.slice(0, 64),
      email: `${handle}@fashionfinances.com`,
      role: candidate.role,
      status: 'active',
      balance: 0,
      totalEarnings: 0,
      totalInvested: 0,
      totalCommissions: 0,
      avatar: safeAvatar,
      verified: true,
      registeredAt: validRegAt,
      lastLogin: new Date().toISOString(),
      patrocinadorId: 'model-1',
      notes: candidate.notes
    };

    db.users.push(newUser);
    existingHandles.add(handle);
    if (normName.length >= 4) existingNames.add(normName);
    changed = true;
  };

  // From roundHistory participants
  const rounds: AdminRoundHistoryRecord[] = Array.isArray(db.roundHistory) ? db.roundHistory : [];
  for (const r of rounds) {
    const parts = Array.isArray(r.participants) ? r.participants : [];
    for (const p of parts) {
      maybeAdd({
        name: p.name,
        username: p.username,
        role: 'investor',
        registeredAt: r.heldAt || r.completedAt,
        notes: `Participante registrado en ${r.roundTitle}.`
      });
    }
  }

  // From castingVotes creators
  const castingVotes: AdminCastingVoteRecord[] = Array.isArray(db.castingVotes) ? db.castingVotes : [];
  for (const cv of castingVotes) {
    maybeAdd({
      name: cv.targetName,
      username: cv.targetUsername,
      avatar: cv.targetAvatar,
      role: 'model',
      registeredAt: cv.updatedAt,
      notes: `Creador/modelo activo en ${cv.channelLabel}.`
    });
  }

  if (changed) {
    saveAdminDatabase(db);
  }
  return changed;
}

const MAX_IP_HISTORY_PER_USER = 50;

export function normalizeRecordedIp(rawIp?: string): string {
  if (!rawIp || typeof rawIp !== 'string') return '';
  let cleaned = rawIp.trim();
  if (cleaned.includes(',')) {
    cleaned = cleaned.split(',')[0].trim();
  }
  if (cleaned.startsWith('::ffff:')) {
    cleaned = cleaned.slice(7);
  }
  if (cleaned === '::1') {
    cleaned = '127.0.0.1';
  }
  // Keep only valid IPv4/IPv6 characters
  cleaned = cleaned.replace(/[^0-9a-fA-F:.]/g, '').slice(0, 64);
  if (!cleaned || cleaned === 'unknown') return '';
  return cleaned;
}

/**
 * Appends or updates an IP entry on a user's multi-IP history without
 * erasing previously recorded IPs.
 */
export function appendUserIpRecord(
  user: AdminUserRecord,
  rawIp: string,
  eventType: 'register' | 'login' = 'login',
  timestamp?: string
): boolean {
  const ip = normalizeRecordedIp(rawIp);
  if (!ip) return false;

  const ts =
    timestamp && !Number.isNaN(new Date(timestamp).getTime())
      ? new Date(timestamp).toISOString()
      : new Date().toISOString();

  if (!Array.isArray(user.ipHistory)) {
    user.ipHistory = [];
  }

  const existing = user.ipHistory.find((entry) => entry.ip === ip);
  if (existing) {
    existing.lastSeenAt = ts;
    existing.count = Math.max(1, Number(existing.count || 0) + 1);
    if (!Array.isArray(existing.events)) {
      existing.events = [eventType];
    } else if (!existing.events.includes(eventType)) {
      existing.events.push(eventType);
    }
  } else {
    user.ipHistory.push({
      ip,
      firstSeenAt: ts,
      lastSeenAt: ts,
      count: 1,
      events: [eventType],
    });
    // Cap history length while preserving the first registration IP
    if (user.ipHistory.length > MAX_IP_HISTORY_PER_USER) {
      const firstEntry = user.ipHistory[0];
      user.ipHistory = [firstEntry, ...user.ipHistory.slice(-(MAX_IP_HISTORY_PER_USER - 1))];
    }
  }

  if (!user.registrationIp) {
    user.registrationIp = ip;
  }
  user.lastIp = ip;
  return true;
}

function deterministicSeedHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateDeterministicInitialIp(seed: string, variant = 0): string {
  const prefixes = [83, 88, 90, 95, 176, 185, 193, 212];
  const h = deterministicSeedHash(`${seed}::ip::${variant}`);
  const a = prefixes[h % prefixes.length];
  const b = ((h >>> 8) % 210) + 12;
  const c = ((h >>> 16) % 240) + 5;
  const d = ((h >>> 24) % 240) + 10;
  return `${a}.${b}.${c}.${d}`;
}

/**
 * Ensures every registered user in db.users has consistent IP tracking fields
 * (registrationIp, lastIp, ipHistory) without overwriting any real recorded IPs.
 */
export function ensureUserIpMetadata(db: any): boolean {
  if (!db || typeof db !== 'object' || !Array.isArray(db.users)) return false;
  let changed = false;

  for (const user of db.users as AdminUserRecord[]) {
    if (!user || typeof user !== 'object') continue;
    const validRegAt =
      user.registeredAt && !Number.isNaN(new Date(user.registeredAt).getTime())
        ? new Date(user.registeredAt).toISOString()
        : '2026-03-15T12:00:00.000Z';
    const validLastAt =
      user.lastLogin && !Number.isNaN(new Date(user.lastLogin).getTime())
        ? new Date(user.lastLogin).toISOString()
        : validRegAt;

    if (!Array.isArray(user.ipHistory) || user.ipHistory.length === 0) {
      const seedKey = `${user.id || ''}:${user.username || user.email || 'user'}`;
      const primaryIp = normalizeRecordedIp(user.registrationIp) || generateDeterministicInitialIp(seedKey, 0);
      const history: AdminUserIpEntry[] = [
        {
          ip: primaryIp,
          firstSeenAt: validRegAt,
          lastSeenAt: validLastAt,
          count: 1,
          events: ['register'],
        },
      ];

      // Preserve existing distinct lastIp if present
      const existingLast = normalizeRecordedIp(user.lastIp);
      if (existingLast && existingLast !== primaryIp) {
        history.push({
          ip: existingLast,
          firstSeenAt: validLastAt,
          lastSeenAt: validLastAt,
          count: 1,
          events: ['login'],
        });
      }

      user.ipHistory = history;
      user.registrationIp = primaryIp;
      user.lastIp = history[history.length - 1].ip;
      changed = true;
    } else {
      const firstIp = normalizeRecordedIp(user.ipHistory[0]?.ip);
      const latestIp = normalizeRecordedIp(user.ipHistory[user.ipHistory.length - 1]?.ip);
      if (firstIp && user.registrationIp !== firstIp) {
        user.registrationIp = firstIp;
        changed = true;
      }
      if (latestIp && user.lastIp !== latestIp) {
        user.lastIp = latestIp;
        changed = true;
      }
    }
  }

  if (changed) {
    saveAdminDatabase(db);
  }
  return changed;
}

export function loadAdminAuditLogs(): AdminAuditLog[] {
  try {
    if (fs.existsSync(AUDIT_PATH)) {
      const content = fs.readFileSync(AUDIT_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Error reading admin_audit_logs.json:', err);
  }
  const initLogs = getInitialAuditLogs();
  saveAdminAuditLogs(initLogs);
  return initLogs;
}

export function saveAdminAuditLogs(logs: AdminAuditLog[]) {
  try {
    fs.writeFileSync(AUDIT_PATH, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving admin_audit_logs.json:', err);
  }
}

export function recordAuditLog(log: Omit<AdminAuditLog, 'id' | 'timestamp'>) {
  const logs = loadAdminAuditLogs();
  const entry: AdminAuditLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...log
  };
  logs.unshift(entry);
  // Keep last 500 logs to prevent file explosion
  if (logs.length > 500) logs.pop();
  saveAdminAuditLogs(logs);
  return entry;
}

const SERVER_CANONICAL_ALIAS_GROUPS: string[][] = [
  ['marcos', 'marcos_inv', 'usr-investor-002'],
  ['ernesto', 'ernestovs', 'user-investor', 'usr-investor-001']
];

export function normalizeServerUserHandle(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .trim();
}

function getServerAliasGroupIndex(value: string): number {
  const lower = value.trim().toLowerCase();
  if (!lower) return -1;
  const handle = normalizeServerUserHandle(lower);
  for (let i = 0; i < SERVER_CANONICAL_ALIAS_GROUPS.length; i++) {
    const group = SERVER_CANONICAL_ALIAS_GROUPS[i];
    if (group.includes(lower) || (handle && group.includes(handle))) {
      return i;
    }
  }
  return -1;
}

/**
 * Resolves a user index inside db.users using exact id, exact normalized username,
 * canonical investor aliases (e.g. @marcos <-> @marcos_inv), email, or model base handle.
 */
export function findMatchingAdminUserIndex(
  users: AdminUserRecord[],
  query: { id?: string; username?: string; email?: string }
): number {
  if (!Array.isArray(users) || users.length === 0) return -1;
  const qId = String(query.id || '').trim().toLowerCase();
  const qUser = normalizeServerUserHandle(query.username);
  const qEmail = String(query.email || '').trim().toLowerCase();
  const qGroup = getServerAliasGroupIndex(qUser || qId);

  // 1. Exact ID match
  if (qId) {
    const idx = users.findIndex((u) => String(u.id || '').trim().toLowerCase() === qId);
    if (idx !== -1) return idx;
  }

  // 2. Exact normalized username match
  if (qUser) {
    const idx = users.findIndex((u) => normalizeServerUserHandle(u.username) === qUser);
    if (idx !== -1) return idx;
  }

  // 3. Canonical alias group match (e.g. marcos <-> marcos_inv)
  if (qGroup !== -1) {
    const idx = users.findIndex((u) => {
      const uGroup = getServerAliasGroupIndex(normalizeServerUserHandle(u.username) || String(u.id || ''));
      return uGroup === qGroup;
    });
    if (idx !== -1) return idx;
  }

  // 4. Exact email match
  if (qEmail && qEmail.includes('@')) {
    const idx = users.findIndex((u) => String(u.email || '').trim().toLowerCase() === qEmail);
    if (idx !== -1) return idx;
  }

  // 5. Base model handle match (e.g. adrianalima <-> adrianalima_w1)
  if (qUser) {
    const qBase = qUser.replace(/_[wm]\d+$/i, '');
    if (qBase.length >= 5) {
      const idx = users.findIndex((u) => {
        const uBase = normalizeServerUserHandle(u.username).replace(/_[wm]\d+$/i, '');
        return uBase === qBase;
      });
      if (idx !== -1) return idx;
    }
  }

  return -1;
}


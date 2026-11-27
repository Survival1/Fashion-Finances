/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Lock,
  Unlock,
  Check,
  X,
  Plus,
  Trash2,
  Sliders,
  History,
  FileText,
  Search,
  RefreshCw,
  AlertTriangle,
  Crown,
  CheckCircle2,
  XCircle,
  Eye,
  Edit3,
  RotateCcw
} from 'lucide-react';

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

export type AdminCustomPermissionOverrides = Partial<
  Record<AdminModuleKey, Partial<Record<AdminPermissionAction, boolean>>>
>;

export interface AdminModuleCatalogItem {
  key: AdminModuleKey;
  label: string;
  group: 'Operaciones' | 'Finanzas' | 'Sistema';
  description: string;
  critical?: boolean;
}

export interface AdminRoleItem {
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

export interface AdminAccountItem {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  roleId: string;
  roleSlug: string;
  roleName: string;
  roleAccent: string;
  active: boolean;
  customPermissions?: AdminCustomPermissionOverrides;
  effectivePermissions: AdminPermissionMatrix;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  lastAccessAt: string;
  notes?: string;
}

export interface AdminAccessLogItem {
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

export interface AdminPermissionLogItem {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorUsername: string;
  actorRole: string;
  targetType: 'admin_account' | 'role';
  targetId: string;
  targetLabel: string;
  changeType: string;
  summary: string;
}

export interface AdminRbacOverviewPayload {
  activeAccount: {
    id: string;
    name: string;
    username: string;
    roleSlug: string;
    roleName: string;
    active: boolean;
  } | null;
  isSuperAdmin: boolean;
  moduleCatalog: AdminModuleCatalogItem[];
  roles: AdminRoleItem[];
  accounts: AdminAccountItem[];
  accessLogs: AdminAccessLogItem[];
  permissionLogs: AdminPermissionLogItem[];
  stats: {
    totalAdmins: number;
    activeAdmins: number;
    inactiveAdmins: number;
    totalRoles: number;
    permissionChanges: number;
    accessEvents: number;
    deniedAccesses: number;
  };
}

interface AdminRolesPermissionsPageProps {
  data: AdminRbacOverviewPayload | null;
  isLoading: boolean;
  accessDeniedMessage?: string | null;
  activeSessionRoleName?: string;
  onRefresh: () => void;
  onCreateAdmin: (payload: {
    name: string;
    username: string;
    email: string;
    roleId: string;
    notes?: string;
    active?: boolean;
  }) => Promise<boolean>;
  onUpdateAdmin: (
    adminId: string,
    payload: {
      roleId?: string;
      active?: boolean;
      customPermissions?: AdminCustomPermissionOverrides;
      revokeAllCustomPermissions?: boolean;
      revokeAllAccess?: boolean;
      notes?: string;
      reason?: string;
    }
  ) => Promise<boolean>;
  onDeleteAdmin: (adminId: string) => Promise<boolean>;
  onCreateRole: (payload: {
    name: string;
    description: string;
    accentColor: 'rose' | 'indigo' | 'emerald' | 'amber' | 'slate';
    permissions: AdminPermissionMatrix;
  }) => Promise<boolean>;
  onUpdateRole: (
    roleId: string,
    payload: {
      name?: string;
      description?: string;
      permissions?: AdminPermissionMatrix;
    }
  ) => Promise<boolean>;
  onDeleteRole: (roleId: string) => Promise<boolean>;
}

const ACTION_META: Array<{ key: AdminPermissionAction; label: string; short: string }> = [
  { key: 'read', label: 'Consultar', short: 'Ver' },
  { key: 'create', label: 'Crear', short: 'Crear' },
  { key: 'edit', label: 'Editar', short: 'Editar' },
  { key: 'delete', label: 'Eliminar', short: 'Elim.' }
];

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-ES', {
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

function getRoleBadgeClasses(slugOrAccent: string): string {
  if (slugOrAccent === 'superadmin' || slugOrAccent === 'rose') {
    return 'bg-rose-50 text-[#fe2c55] border-rose-200';
  }
  if (slugOrAccent === 'moderator' || slugOrAccent === 'indigo') {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
  if (slugOrAccent === 'financial_supervisor' || slugOrAccent === 'emerald') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (slugOrAccent === 'amber') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function getChangeTypeBadge(type: string): { label: string; classes: string } {
  switch (type) {
    case 'create_admin':
      return { label: 'Alta Admin', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'assign_role':
      return { label: 'Cambio de Rol', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'update_permissions':
      return { label: 'Permisos Editados', classes: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'revoke_permissions':
      return { label: 'Revocación', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'toggle_status':
      return { label: 'Estado Cuenta', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'delete_admin':
      return { label: 'Baja Admin', classes: 'bg-rose-100 text-rose-800 border-rose-300' };
    case 'create_role':
      return { label: 'Nuevo Rol', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'update_role':
      return { label: 'Matriz Rol', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'delete_role':
      return { label: 'Rol Eliminado', classes: 'bg-rose-100 text-rose-800 border-rose-300' };
    default:
      return { label: 'Auditoría', classes: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

export default function AdminRolesPermissionsPage({
  data,
  isLoading,
  accessDeniedMessage,
  activeSessionRoleName,
  onRefresh,
  onCreateAdmin,
  onUpdateAdmin,
  onDeleteAdmin,
  onCreateRole,
  onUpdateRole,
  onDeleteRole
}: AdminRolesPermissionsPageProps) {
  const [subTab, setSubTab] = useState<'admins' | 'roles' | 'access_logs' | 'permission_logs'>('admins');

  // Search & filters
  const [adminSearch, setAdminSearch] = useState('');
  const [adminRoleFilter, setAdminRoleFilter] = useState('all');
  const [adminStatusFilter, setAdminStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [accessStatusFilter, setAccessStatusFilter] = useState<'all' | 'granted' | 'denied'>('all');
  const [accessSearch, setAccessSearch] = useState('');
  const [permLogSearch, setPermLogSearch] = useState('');
  const [permLogTargetFilter, setPermLogTargetFilter] = useState<'all' | 'admin_account' | 'role'>('all');

  // Create Admin Modal
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({
    name: '',
    username: '',
    email: '',
    roleId: 'role-moderator',
    notes: '',
    active: true
  });

  // Edit Individual Permissions Modal for an Admin Account
  const [editingAdminForPerms, setEditingAdminForPerms] = useState<AdminAccountItem | null>(null);
  const [draftAdminMatrix, setDraftAdminMatrix] = useState<AdminPermissionMatrix | null>(null);
  const [draftAdminRoleId, setDraftAdminRoleId] = useState<string>('');

  // Selected Role in Roles & Matrix tab
  const [selectedRoleId, setSelectedRoleId] = useState<string>('role-superadmin');
  const [draftRoleMatrix, setDraftRoleMatrix] = useState<AdminPermissionMatrix | null>(null);
  const [draftRoleDesc, setDraftRoleDesc] = useState<string>('');
  const [roleMatrixDirty, setRoleMatrixDirty] = useState<boolean>(false);

  // Create Custom Role Modal
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState<{
    name: string;
    description: string;
    accentColor: 'rose' | 'indigo' | 'emerald' | 'amber' | 'slate';
    permissions: AdminPermissionMatrix | null;
  }>({
    name: '',
    description: '',
    accentColor: 'amber',
    permissions: null
  });

  // Explicit Sensitive Action Confirmation Modal
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    tone: 'danger' | 'warning' | 'primary';
    confirmLabel: string;
    requireReason?: boolean;
    onConfirm: (reason: string) => Promise<void>;
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState('');
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState(false);

  const roles = data?.roles || [];
  const accounts = data?.accounts || [];
  const moduleCatalog = data?.moduleCatalog || [];
  const accessLogs = data?.accessLogs || [];
  const permissionLogs = data?.permissionLogs || [];

  const activeSelectedRole = useMemo(() => {
    const found = roles.find((r) => r.id === selectedRoleId) || roles[0] || null;
    return found;
  }, [roles, selectedRoleId]);

  const displayedRoleMatrix: AdminPermissionMatrix | null = useMemo(() => {
    if (roleMatrixDirty && draftRoleMatrix) return draftRoleMatrix;
    return activeSelectedRole?.permissions || null;
  }, [roleMatrixDirty, draftRoleMatrix, activeSelectedRole]);

  const filteredAccounts = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (adminRoleFilter !== 'all' && acc.roleId !== adminRoleFilter && acc.roleSlug !== adminRoleFilter) return false;
      if (adminStatusFilter === 'active' && !acc.active) return false;
      if (adminStatusFilter === 'inactive' && acc.active) return false;
      if (q) {
        const hay = `${acc.name} ${acc.username} ${acc.email} ${acc.roleName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, adminSearch, adminRoleFilter, adminStatusFilter]);

  const filteredAccessLogs = useMemo(() => {
    const q = accessSearch.trim().toLowerCase();
    return accessLogs.filter((log) => {
      if (accessStatusFilter !== 'all' && log.status !== accessStatusFilter) return false;
      if (q) {
        const hay = `${log.adminName} ${log.adminUsername} ${log.roleName} ${log.module} ${log.action} ${log.endpoint} ${log.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accessLogs, accessStatusFilter, accessSearch]);

  const filteredPermissionLogs = useMemo(() => {
    const q = permLogSearch.trim().toLowerCase();
    return permissionLogs.filter((log) => {
      if (permLogTargetFilter !== 'all' && log.targetType !== permLogTargetFilter) return false;
      if (q) {
        const hay = `${log.actorName} ${log.actorUsername} ${log.targetLabel} ${log.summary} ${log.changeType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [permissionLogs, permLogSearch, permLogTargetFilter]);

  const buildEmptyMatrix = (): AdminPermissionMatrix => {
    const m = {} as AdminPermissionMatrix;
    for (const item of moduleCatalog) {
      m[item.key] = { read: false, create: false, edit: false, delete: false };
    }
    return m;
  };

  const countPermissionsEnabled = (matrix?: AdminPermissionMatrix | null): number => {
    if (!matrix) return 0;
    let total = 0;
    for (const item of moduleCatalog) {
      const row = matrix[item.key];
      if (!row) continue;
      if (row.read) total += 1;
      if (row.create) total += 1;
      if (row.edit) total += 1;
      if (row.delete) total += 1;
    }
    return total;
  };

  const openConfirmation = (config: {
    title: string;
    description: string;
    tone: 'danger' | 'warning' | 'primary';
    confirmLabel: string;
    requireReason?: boolean;
    onConfirm: (reason: string) => Promise<void>;
  }) => {
    setConfirmReason('');
    setPendingConfirm(config);
  };

  const handleRunConfirm = async () => {
    if (!pendingConfirm) return;
    setIsSubmittingConfirm(true);
    try {
      await pendingConfirm.onConfirm(confirmReason.trim());
      setPendingConfirm(null);
      setConfirmReason('');
    } finally {
      setIsSubmittingConfirm(false);
    }
  };

  const handleSelectRoleCard = (role: AdminRoleItem) => {
    setSelectedRoleId(role.id);
    setDraftRoleMatrix(JSON.parse(JSON.stringify(role.permissions)));
    setDraftRoleDesc(role.description);
    setRoleMatrixDirty(false);
  };

  const handleToggleRoleCell = (modKey: AdminModuleKey, action: AdminPermissionAction) => {
    if (!activeSelectedRole) return;
    if (activeSelectedRole.slug === 'superadmin') return;
    if (modKey === 'roles_permissions' && action !== 'read') return;

    const current = roleMatrixDirty && draftRoleMatrix
      ? JSON.parse(JSON.stringify(draftRoleMatrix))
      : JSON.parse(JSON.stringify(activeSelectedRole.permissions));

    if (!current[modKey]) {
      current[modKey] = { read: false, create: false, edit: false, delete: false };
    }
    current[modKey][action] = !current[modKey][action];
    // If enabling create/edit/delete, automatically ensure read is enabled
    if (action !== 'read' && current[modKey][action]) {
      current[modKey].read = true;
    }
    // If disabling read, disable write actions on that module
    if (action === 'read' && !current[modKey].read) {
      current[modKey].create = false;
      current[modKey].edit = false;
      current[modKey].delete = false;
    }

    setDraftRoleMatrix(current);
    if (!roleMatrixDirty) setDraftRoleDesc(activeSelectedRole.description);
    setRoleMatrixDirty(true);
  };

  const openAdminPermsModal = (acc: AdminAccountItem) => {
    setEditingAdminForPerms(acc);
    setDraftAdminRoleId(acc.roleId);
    setDraftAdminMatrix(JSON.parse(JSON.stringify(acc.effectivePermissions)));
  };

  const handleToggleAdminPermCell = (modKey: AdminModuleKey, action: AdminPermissionAction) => {
    if (!editingAdminForPerms || !draftAdminMatrix) return;
    const targetRole = roles.find((r) => r.id === draftAdminRoleId);
    if (targetRole?.slug === 'superadmin') return;
    if (modKey === 'roles_permissions' && action !== 'read') return;

    const next = JSON.parse(JSON.stringify(draftAdminMatrix)) as AdminPermissionMatrix;
    if (!next[modKey]) next[modKey] = { read: false, create: false, edit: false, delete: false };
    next[modKey][action] = !next[modKey][action];
    if (action !== 'read' && next[modKey][action]) next[modKey].read = true;
    if (action === 'read' && !next[modKey].read) {
      next[modKey].create = false;
      next[modKey].edit = false;
      next[modKey].delete = false;
    }
    setDraftAdminMatrix(next);
  };

  // Restricted access view when a non-Superadministrador tries to open Roles y Permisos
  if (accessDeniedMessage) {
    return (
      <div className="space-y-6 text-left animate-fade-in" id="admin-module-roles-permissions-denied">
        <div className="bg-white rounded-3xl border border-rose-200 p-8 sm:p-10 shadow-xs text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-[#fe2c55] flex items-center justify-center mx-auto shadow-xs">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-xl mx-auto">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
              CONTROL DE ACCESO ESTRICTO · SISTEMA
            </span>
            <h2 className="text-2xl font-black text-slate-950 tracking-tight">
              Acceso exclusivo del Superadministrador
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {accessDeniedMessage}
            </p>
            {activeSessionRoleName && (
              <p className="text-[11px] font-mono text-slate-500 pt-1">
                Rol activo en sesión: <strong className="text-slate-900">{activeSessionRoleName}</strong> · Ningún Moderador ni Supervisor Financiero puede modificar roles o elevar privilegios.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left animate-fade-in" id="admin-module-roles-permissions">
      {/* TOP HEADER BANNER */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
              SISTEMA · GOBIERNO Y SEGURIDAD RBAC
            </span>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-50 text-[#fe2c55] border border-rose-200 font-mono">
              Exclusivo Superadministrador
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1 flex items-center gap-2.5">
            <KeyRound className="w-6 h-6 text-[#fe2c55]" />
            <span>Roles y Permisos</span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl mt-0.5 leading-relaxed">
            Administra cuentas del equipo, asigna roles predefinidos o personalizados, configura la matriz granular por módulo y acción (consultar, crear, editar, eliminar) y audita cada acceso o modificación de privilegios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#fe2c55]' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewRoleForm({
                name: '',
                description: '',
                accentColor: 'amber',
                permissions: buildEmptyMatrix()
              });
              setShowCreateRoleModal(true);
            }}
            className="px-3.5 py-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-[#fe2c55] text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>+ Nuevo Rol</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewAdminForm({
                name: '',
                username: '',
                email: '',
                roleId: roles.find((r) => r.slug === 'moderator')?.id || roles[0]?.id || 'role-moderator',
                notes: '',
                active: true
              });
              setShowCreateAdminModal(true);
            }}
            id="btn-create-new-admin"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] hover:opacity-95 text-white text-xs font-black flex items-center gap-1.5 transition shadow-md shadow-rose-200/70 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Nuevo Administrador</span>
          </button>
        </div>
      </div>

      {/* 4 KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              ADMINISTRADORES
            </span>
            <div className="text-2xl font-black text-slate-950 font-mono mt-1">
              {data?.stats?.activeAdmins ?? 0}
              <span className="text-xs font-bold text-slate-400 ml-1">/ {data?.stats?.totalAdmins ?? 0}</span>
            </div>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
              {data?.stats?.inactiveAdmins ?? 0} cuentas desactivadas
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-[#fe2c55] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              ROLES DEL SISTEMA
            </span>
            <div className="text-2xl font-black text-slate-950 font-mono mt-1">
              {data?.stats?.totalRoles ?? 3}
            </div>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">
              3 roles base + personalizados
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              CAMBIOS DE PERMISOS
            </span>
            <div className="text-2xl font-black text-slate-950 font-mono mt-1">
              {data?.stats?.permissionChanges ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
              Trazabilidad inmutable activa
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-pink-100/90 p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
              HISTORIAL DE ACCESOS
            </span>
            <div className="text-2xl font-black text-slate-950 font-mono mt-1">
              {data?.stats?.accessEvents ?? 0}
            </div>
            <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
              {data?.stats?.deniedAccesses ?? 0} bloqueos por falta de permiso
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* SUB-NAVIGATION TABS */}
      <div className="bg-white rounded-2xl border border-pink-100/90 p-1.5 shadow-xs flex flex-wrap gap-1.5">
        {[
          { id: 'admins', label: 'Administradores', count: accounts.length, icon: Users },
          { id: 'roles', label: 'Roles y Matriz de Permisos', count: roles.length, icon: ShieldCheck },
          { id: 'access_logs', label: 'Historial de Accesos', count: accessLogs.length, icon: History },
          { id: 'permission_logs', label: 'Registro de Modificaciones', count: permissionLogs.length, icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-sm shadow-rose-200/70'
                  : 'text-slate-600 hover:bg-rose-50/50 hover:text-[#fe2c55]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: ADMINISTRADORES                                               */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === 'admins' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white rounded-3xl border border-pink-100/90 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Buscar administrador por nombre, @usuario o correo..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-800 focus:outline-none focus:border-rose-300 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={adminRoleFilter}
                onChange={(e) => setAdminRoleFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-rose-300"
              >
                <option value="all">Todos los Roles</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <select
                value={adminStatusFilter}
                onChange={(e) => setAdminStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-rose-300"
              >
                <option value="all">Todos los Estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Desactivados</option>
              </select>
            </div>
          </div>

          {/* Administrators List */}
          <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                    <th className="py-3.5 px-4">Administrador</th>
                    <th className="py-3.5 px-4">Rol Asignado</th>
                    <th className="py-3.5 px-4">Permisos Activos</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-4">Último Acceso</th>
                    <th className="py-3.5 px-4 text-right">Acciones de Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.map((acc) => {
                    const enabledCount = countPermissionsEnabled(acc.effectivePermissions);
                    const maxCount = moduleCatalog.length * 4;
                    const hasCustomOverrides =
                      acc.customPermissions && Object.keys(acc.customPermissions).length > 0;

                    return (
                      <tr key={acc.id} className="hover:bg-rose-50/20 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={acc.avatar}
                              alt={acc.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-pink-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                                <span className="truncate">{acc.name}</span>
                                {acc.roleSlug === 'superadmin' && (
                                  <Crown className="w-3.5 h-3.5 text-[#fe2c55] shrink-0" />
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 truncate">
                                @{acc.username} · {acc.email}
                              </div>
                              {acc.notes && (
                                <p className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">
                                  {acc.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase ${getRoleBadgeClasses(
                                acc.roleSlug === 'superadmin' || acc.roleSlug === 'moderator' || acc.roleSlug === 'financial_supervisor'
                                  ? acc.roleSlug
                                  : acc.roleAccent
                              )}`}
                            >
                              {acc.roleName}
                            </span>
                            {hasCustomOverrides && (
                              <div className="text-[10px] font-mono text-amber-600 font-bold">
                                + Ajustes individuales activos
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-800">
                            {enabledCount} / {maxCount}
                          </div>
                          <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-gradient-to-r from-rose-500 to-[#fe2c55] rounded-full"
                              style={{ width: `${maxCount > 0 ? Math.round((enabledCount / maxCount) * 100) : 0}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                              acc.active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                acc.active ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {acc.active ? 'Activa' : 'Desactivada'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {formatDateTime(acc.lastAccessAt)}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openAdminPermsModal(acc)}
                              className="px-2.5 py-1.5 rounded-xl border border-pink-200 bg-pink-50/70 hover:bg-pink-100 text-[#fe2c55] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title="Gestionar rol y matriz individual de permisos"
                            >
                              <Sliders className="w-3 h-3" />
                              <span>Permisos / Rol</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openConfirmation({
                                  title: acc.active
                                    ? 'Confirmar desactivación de cuenta administrativa'
                                    : 'Confirmar reactivación de cuenta administrativa',
                                  description: acc.active
                                    ? `Al desactivar a ${acc.name} (@${acc.username}), perderá el acceso inmediato a todos los endpoints y módulos administrativos.`
                                    : `Al reactivar a ${acc.name} (@${acc.username}), recuperará los permisos correspondientes a su rol (${acc.roleName}).`,
                                  tone: acc.active ? 'danger' : 'primary',
                                  confirmLabel: acc.active ? 'Desactivar Cuenta' : 'Activar Cuenta',
                                  requireReason: true,
                                  onConfirm: async (reason) => {
                                    await onUpdateAdmin(acc.id, { active: !acc.active, reason });
                                  }
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                                acc.active
                                  ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                                  : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                              title={acc.active ? 'Desactivar cuenta' : 'Activar cuenta'}
                            >
                              {acc.active ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                              <span>{acc.active ? 'Desactivar' : 'Activar'}</span>
                            </button>

                            {acc.roleSlug !== 'superadmin' && (
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmation({
                                    title: 'Revocar todos los permisos operativos',
                                    description: `Se revocarán de inmediato todos los permisos individuales de ${acc.name} (@${acc.username}) dejándolo sin acceso operativo hasta nueva asignación.`,
                                    tone: 'danger',
                                    confirmLabel: 'Revocar Permisos',
                                    requireReason: true,
                                    onConfirm: async (reason) => {
                                      await onUpdateAdmin(acc.id, { revokeAllAccess: true, reason });
                                    }
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                title="Revocar todos los permisos operativos"
                              >
                                <Lock className="w-3 h-3" />
                                <span>Revocar</span>
                              </button>
                            )}

                            {acc.id !== data?.activeAccount?.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmation({
                                    title: 'Eliminar cuenta administrativa',
                                    description: `Esta acción eliminará permanentemente a ${acc.name} (@${acc.username}) del directorio administrativo y quedará registrada en auditoría.`,
                                    tone: 'danger',
                                    confirmLabel: 'Eliminar Administrador',
                                    onConfirm: async () => {
                                      await onDeleteAdmin(acc.id);
                                    }
                                  })
                                }
                                className="p-1.5 rounded-xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                                title="Eliminar cuenta administrativa"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                        No se encontraron cuentas administrativas con los filtros aplicados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: ROLES Y MATRIZ DE PERMISOS                                    */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === 'roles' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left column: Role selector cards */}
          <div className="xl:col-span-4 space-y-3">
            {roles.map((role) => {
              const isSelected = activeSelectedRole?.id === role.id;
              const membersCount = accounts.filter((a) => a.roleId === role.id).length;
              const permsCount = countPermissionsEnabled(role.permissions);

              return (
                <div
                  key={role.id}
                  onClick={() => handleSelectRoleCard(role)}
                  className={`rounded-3xl border p-5 transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-br from-white to-rose-50/60 border-[#fe2c55] shadow-md shadow-rose-100/70'
                      : 'bg-white border-pink-100/90 hover:border-rose-200 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${getRoleBadgeClasses(
                          role.slug === 'superadmin' || role.slug === 'moderator' || role.slug === 'financial_supervisor'
                            ? role.slug
                            : role.accentColor
                        )}`}
                      >
                        {role.name}
                      </span>
                      {role.isSystem && (
                        <span className="text-[9px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                          Rol Base
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                      {membersCount} admin{membersCount === 1 ? '' : 's'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mt-3">{role.description}</p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-500">
                      Permisos activos: <strong className="text-slate-900">{permsCount}</strong>
                    </span>

                    {!role.isSystem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openConfirmation({
                            title: `Eliminar rol personalizado "${role.name}"`,
                            description: 'Esta acción eliminará el rol del sistema. Solo es posible si no tiene administradores asignados.',
                            tone: 'danger',
                            confirmLabel: 'Eliminar Rol',
                            onConfirm: async () => {
                              const ok = await onDeleteRole(role.id);
                              if (ok) setSelectedRoleId('role-superadmin');
                            }
                          });
                        }}
                        className="text-rose-600 hover:text-rose-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right column: Granular Module x Action Permission Matrix */}
          <div className="xl:col-span-8 bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
            {activeSelectedRole && displayedRoleMatrix ? (
              <>
                <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-white to-rose-50/30">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                        MATRIZ GRANULAR DE PERMISOS
                      </span>
                      {activeSelectedRole.slug === 'superadmin' && (
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-100 text-[#fe2c55]">
                          Acceso Total Protegido
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-black text-slate-950 mt-0.5">
                      {activeSelectedRole.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                      Configura permisos individuales por módulo y acción: Consultar, Crear, Editar y Eliminar.
                    </p>
                  </div>

                  {activeSelectedRole.slug !== 'superadmin' && (
                    <div className="flex items-center gap-2">
                      {roleMatrixDirty && (
                        <button
                          type="button"
                          onClick={() => {
                            setDraftRoleMatrix(JSON.parse(JSON.stringify(activeSelectedRole.permissions)));
                            setDraftRoleDesc(activeSelectedRole.description);
                            setRoleMatrixDirty(false);
                          }}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Descartar</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!roleMatrixDirty}
                        onClick={() =>
                          openConfirmation({
                            title: `Guardar matriz de permisos para "${activeSelectedRole.name}"`,
                            description:
                              'Los cambios se aplicarán de inmediato en el servidor a todos los administradores asignados a este rol y quedarán auditados.',
                            tone: 'warning',
                            confirmLabel: 'Confirmar y Guardar Matriz',
                            onConfirm: async () => {
                              const ok = await onUpdateRole(activeSelectedRole.id, {
                                description: draftRoleDesc || activeSelectedRole.description,
                                permissions: displayedRoleMatrix
                              });
                              if (ok) setRoleMatrixDirty(false);
                            }
                          })
                        }
                        className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition ${
                          roleMatrixDirty
                            ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/70 cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Guardar Cambios</span>
                      </button>
                    </div>
                  )}
                </div>

                {activeSelectedRole.slug !== 'superadmin' && (
                  <div className="px-6 py-3 bg-amber-50/70 border-b border-amber-100 flex items-center gap-2 text-[11px] text-amber-900 font-medium">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Por seguridad, las acciones de creación, edición y eliminación en <strong>Roles y Permisos</strong> están bloqueadas exclusivamente para el rol <strong>Superadministrador</strong>.
                    </span>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                        <th className="py-3 px-5">Módulo</th>
                        {ACTION_META.map((act) => (
                          <th key={act.key} className="py-3 px-3 text-center">
                            {act.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {moduleCatalog.map((mod) => {
                        const row = displayedRoleMatrix[mod.key] || {
                          read: false,
                          create: false,
                          edit: false,
                          delete: false
                        };
                        return (
                          <tr key={mod.key} className="hover:bg-rose-50/20 transition">
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900">{mod.label}</span>
                                <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500">
                                  {mod.group}
                                </span>
                                {mod.critical && (
                                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-md bg-rose-50 text-[#fe2c55] border border-rose-200/80 font-bold">
                                    Crítico
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">{mod.description}</p>
                            </td>

                            {ACTION_META.map((act) => {
                              const checked = Boolean(row[act.key]);
                              const locked =
                                activeSelectedRole.slug === 'superadmin' ||
                                (mod.key === 'roles_permissions' && act.key !== 'read');

                              return (
                                <td key={act.key} className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    disabled={locked}
                                    onClick={() => handleToggleRoleCell(mod.key, act.key)}
                                    className={`w-8 h-8 rounded-xl border inline-flex items-center justify-center transition ${
                                      checked
                                        ? 'bg-[#fe2c55] border-[#fe2c55] text-white shadow-xs'
                                        : 'bg-white border-slate-200 text-slate-300 hover:border-rose-300'
                                    } ${locked ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
                                    title={`${act.label} en ${mod.label}`}
                                  >
                                    {checked ? <Check className="w-4 h-4 stroke-[2.5]" /> : <X className="w-3.5 h-3.5" />}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-10 text-center text-slate-400 text-xs">
                Selecciona un rol para inspeccionar su matriz de permisos.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: HISTORIAL DE ACCESOS                                          */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === 'access_logs' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-pink-100/90 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={accessSearch}
                onChange={(e) => setAccessSearch(e.target.value)}
                placeholder="Buscar por administrador, rol, módulo o endpoint..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-800 focus:outline-none focus:border-rose-300 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              {(['all', 'granted', 'denied'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAccessStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    accessStatusFilter === st
                      ? 'bg-[#fe2c55] text-white border-[#fe2c55]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50/40'
                  }`}
                >
                  {st === 'all' ? 'Todos' : st === 'granted' ? 'Concedidos' : 'Denegados'}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                    <th className="py-3.5 px-4">Fecha / Hora</th>
                    <th className="py-3.5 px-4">Administrador</th>
                    <th className="py-3.5 px-4">Rol</th>
                    <th className="py-3.5 px-4">Módulo / Acción</th>
                    <th className="py-3.5 px-4">Resultado</th>
                    <th className="py-3.5 px-4">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccessLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-rose-50/20 transition">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{log.adminName}</div>
                        <div className="text-[10px] font-mono text-slate-400">@{log.adminUsername}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeClasses(log.roleSlug)}`}>
                          {log.roleName}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{log.action}</div>
                        <div className="text-[10px] font-mono text-slate-400">{log.endpoint}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                            log.status === 'granted'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {log.status === 'granted' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          {log.status === 'granted' ? 'Concedido' : 'Denegado'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-600 max-w-xs">
                        {log.reason || 'Acceso verificado por matriz RBAC.'}
                      </td>
                    </tr>
                  ))}

                  {filteredAccessLogs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                        No hay registros de acceso que coincidan con el filtro seleccionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: REGISTRO DE MODIFICACIONES DE PERMISOS                        */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === 'permission_logs' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-pink-100/90 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={permLogSearch}
                onChange={(e) => setPermLogSearch(e.target.value)}
                placeholder="Buscar en el registro de modificaciones de permisos..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-800 focus:outline-none focus:border-rose-300 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              {(['all', 'admin_account', 'role'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setPermLogTargetFilter(tp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    permLogTargetFilter === tp
                      ? 'bg-[#fe2c55] text-white border-[#fe2c55]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50/40'
                  }`}
                >
                  {tp === 'all' ? 'Todos' : tp === 'admin_account' ? 'Cuentas Admin' : 'Roles'}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                    <th className="py-3.5 px-4">Fecha / Hora</th>
                    <th className="py-3.5 px-4">Ejecutado Por</th>
                    <th className="py-3.5 px-4">Tipo de Cambio</th>
                    <th className="py-3.5 px-4">Objetivo</th>
                    <th className="py-3.5 px-4">Detalle de la Modificación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPermissionLogs.map((log) => {
                    const badge = getChangeTypeBadge(log.changeType);
                    return (
                      <tr key={log.id} className="hover:bg-rose-50/20 transition">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{log.actorName}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            @{log.actorUsername} · {log.actorRole}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.classes}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">{log.targetLabel}</td>
                        <td className="py-3 px-4 text-slate-600 leading-relaxed max-w-md">{log.summary}</td>
                      </tr>
                    );
                  })}

                  {filteredPermissionLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 font-medium">
                        No hay modificaciones registradas con este filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: CREAR NUEVO ADMINISTRADOR                                   */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {showCreateAdminModal && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-2xl bg-rose-50 text-[#fe2c55] border border-rose-100">
                  <UserPlus className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-950">Crear Nuevo Administrador</h3>
                  <p className="text-[11px] text-slate-500">Asigna credenciales, rol y nivel de acceso inicial.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateAdminModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  value={newAdminForm.name}
                  onChange={(e) => setNewAdminForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ej. Laura Serrano"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Usuario (@alias) *</label>
                  <input
                    type="text"
                    value={newAdminForm.username}
                    onChange={(e) => setNewAdminForm((p) => ({ ...p, username: e.target.value }))}
                    placeholder="laura_admin"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Correo electrónico *</label>
                  <input
                    type="email"
                    value={newAdminForm.email}
                    onChange={(e) => setNewAdminForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="laura@fashionfinances.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rol administrativo *</label>
                <select
                  value={newAdminForm.roleId}
                  onChange={(e) => setNewAdminForm((p) => ({ ...p, roleId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:border-rose-400"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {roles.find((r) => r.id === newAdminForm.roleId)?.description}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notas / Responsabilidades (opcional)</label>
                <input
                  type="text"
                  value={newAdminForm.notes}
                  onChange={(e) => setNewAdminForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Ej. Supervisión de contenido y moderación turno tarde"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newAdminForm.active}
                  onChange={(e) => setNewAdminForm((p) => ({ ...p, active: e.target.checked }))}
                  className="rounded border-slate-300 text-[#fe2c55] focus:ring-rose-400"
                />
                <span className="font-bold text-slate-700">Activar cuenta inmediatamente tras el alta</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCreateAdminModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!newAdminForm.name.trim() || !newAdminForm.username.trim() || !newAdminForm.email.includes('@')}
                onClick={() => {
                  const chosenRole = roles.find((r) => r.id === newAdminForm.roleId);
                  openConfirmation({
                    title: 'Confirmar alta de nuevo administrador',
                    description: `Se creará la cuenta administrativa de ${newAdminForm.name.trim()} (@${newAdminForm.username.trim().replace(/^@+/, '')}) con el rol "${chosenRole?.name || ''}".`,
                    tone: chosenRole?.slug === 'superadmin' ? 'danger' : 'warning',
                    confirmLabel: 'Confirmar Alta',
                    onConfirm: async () => {
                      const ok = await onCreateAdmin(newAdminForm);
                      if (ok) setShowCreateAdminModal(false);
                    }
                  });
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-black shadow-md shadow-rose-200/70 disabled:opacity-45 cursor-pointer"
              >
                Crear Administrador
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: GESTIONAR ROL Y PERMISOS INDIVIDUALES DE UN ADMINISTRADOR   */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {editingAdminForPerms && draftAdminMatrix && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between gap-4 bg-gradient-to-r from-white to-rose-50/40">
              <div className="flex items-center gap-3">
                <img
                  src={editingAdminForPerms.avatar}
                  alt={editingAdminForPerms.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-2xl object-cover border border-pink-200"
                />
                <div>
                  <h3 className="text-base font-black text-slate-950">
                    Permisos Individuales · {editingAdminForPerms.name}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    @{editingAdminForPerms.username} · {editingAdminForPerms.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAdminForPerms(null);
                  setDraftAdminMatrix(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Role assignment bar */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                    ROL ASIGNADO
                  </span>
                  <p className="text-xs text-slate-600">
                    Cambiar el rol actualiza la base de permisos antes de aplicar ajustes individuales.
                  </p>
                </div>
                <select
                  value={draftAdminRoleId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setDraftAdminRoleId(nextId);
                    const foundRole = roles.find((r) => r.id === nextId);
                    if (foundRole) {
                      setDraftAdminMatrix(JSON.parse(JSON.stringify(foundRole.permissions)));
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-900 focus:outline-none focus:border-rose-400"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Granular module x action table */}
              <div className="border border-pink-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                      <th className="py-2.5 px-4">Módulo</th>
                      {ACTION_META.map((act) => (
                        <th key={act.key} className="py-2.5 px-2 text-center">
                          {act.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {moduleCatalog.map((mod) => {
                      const row = draftAdminMatrix[mod.key] || {
                        read: false,
                        create: false,
                        edit: false,
                        delete: false
                      };
                      const selectedRoleObj = roles.find((r) => r.id === draftAdminRoleId);
                      const isSuperSelected = selectedRoleObj?.slug === 'superadmin';

                      return (
                        <tr key={mod.key} className="hover:bg-rose-50/20">
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-slate-900">{mod.label}</div>
                            <div className="text-[10px] text-slate-400">{mod.group}</div>
                          </td>
                          {ACTION_META.map((act) => {
                            const checked = isSuperSelected ? true : Boolean(row[act.key]);
                            const locked =
                              isSuperSelected || (mod.key === 'roles_permissions' && act.key !== 'read');
                            return (
                              <td key={act.key} className="py-2.5 px-2 text-center">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => handleToggleAdminPermCell(mod.key, act.key)}
                                  className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition ${
                                    checked
                                      ? 'bg-[#fe2c55] border-[#fe2c55] text-white'
                                      : 'bg-white border-slate-200 text-slate-300 hover:border-rose-300'
                                  } ${locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                  {checked ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <X className="w-3 h-3" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  openConfirmation({
                    title: 'Restablecer permisos al rol base',
                    description: `Se eliminarán las excepciones individuales de ${editingAdminForPerms.name} y heredará exactamente los permisos del rol seleccionado.`,
                    tone: 'warning',
                    confirmLabel: 'Restablecer al Rol',
                    onConfirm: async () => {
                      const ok = await onUpdateAdmin(editingAdminForPerms.id, {
                        roleId: draftAdminRoleId,
                        revokeAllCustomPermissions: true
                      });
                      if (ok) {
                        setEditingAdminForPerms(null);
                        setDraftAdminMatrix(null);
                      }
                    }
                  });
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer al Rol Base</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAdminForPerms(null);
                    setDraftAdminMatrix(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextRoleObj = roles.find((r) => r.id === draftAdminRoleId);
                    openConfirmation({
                      title: `Confirmar actualización de privilegios de ${editingAdminForPerms.name}`,
                      description: `Rol asignado: "${nextRoleObj?.name || ''}". Los cambios en permisos por módulo y acción se aplicarán inmediatamente en el servidor.`,
                      tone: 'warning',
                      confirmLabel: 'Guardar Privilegios',
                      requireReason: true,
                      onConfirm: async (reason) => {
                        const ok = await onUpdateAdmin(editingAdminForPerms.id, {
                          roleId: draftAdminRoleId,
                          customPermissions: nextRoleObj?.slug === 'superadmin' ? {} : draftAdminMatrix,
                          reason
                        });
                        if (ok) {
                          setEditingAdminForPerms(null);
                          setDraftAdminMatrix(null);
                        }
                      }
                    });
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-black shadow-md shadow-rose-200/70 cursor-pointer"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: CREAR NUEVO ROL PERSONALIZADO                               */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {showCreateRoleModal && newRoleForm.permissions && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-2xl bg-pink-50 text-[#fe2c55] border border-pink-100">
                  <Shield className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-950">Crear Nuevo Rol Administrativo</h3>
                  <p className="text-[11px] text-slate-500">Define el nombre, alcance y matriz granular de permisos.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateRoleModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Nombre del rol *</label>
                  <input
                    type="text"
                    value={newRoleForm.name}
                    onChange={(e) => setNewRoleForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ej. Auditor de Cumplimiento"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Color identificador</label>
                  <select
                    value={newRoleForm.accentColor}
                    onChange={(e) => setNewRoleForm((p) => ({ ...p, accentColor: e.target.value as any }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                  >
                    <option value="amber">Ámbar</option>
                    <option value="indigo">Índigo</option>
                    <option value="emerald">Esmeralda</option>
                    <option value="slate">Pizarra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción de responsabilidades</label>
                <textarea
                  rows={2}
                  value={newRoleForm.description}
                  onChange={(e) => setNewRoleForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe qué módulos puede gestionar y qué restricciones aplica este rol..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="border border-pink-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] uppercase font-bold text-slate-500">
                      <th className="py-2.5 px-4">Módulo</th>
                      {ACTION_META.map((act) => (
                        <th key={act.key} className="py-2.5 px-2 text-center">
                          {act.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {moduleCatalog.map((mod) => {
                      const row = newRoleForm.permissions?.[mod.key] || {
                        read: false,
                        create: false,
                        edit: false,
                        delete: false
                      };
                      return (
                        <tr key={mod.key}>
                          <td className="py-2 px-4 font-bold text-slate-800">{mod.label}</td>
                          {ACTION_META.map((act) => {
                            const locked = mod.key === 'roles_permissions';
                            const checked = !locked && Boolean(row[act.key]);
                            return (
                              <td key={act.key} className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => {
                                    if (!newRoleForm.permissions) return;
                                    const next = JSON.parse(JSON.stringify(newRoleForm.permissions)) as AdminPermissionMatrix;
                                    next[mod.key][act.key] = !next[mod.key][act.key];
                                    if (act.key !== 'read' && next[mod.key][act.key]) next[mod.key].read = true;
                                    if (act.key === 'read' && !next[mod.key].read) {
                                      next[mod.key].create = false;
                                      next[mod.key].edit = false;
                                      next[mod.key].delete = false;
                                    }
                                    setNewRoleForm((p) => ({ ...p, permissions: next }));
                                  }}
                                  className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition ${
                                    checked
                                      ? 'bg-[#fe2c55] border-[#fe2c55] text-white'
                                      : 'bg-white border-slate-200 text-slate-300'
                                  } ${locked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                  {checked ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <X className="w-3 h-3" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50/60">
              <button
                type="button"
                onClick={() => setShowCreateRoleModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={newRoleForm.name.trim().length < 2}
                onClick={() =>
                  openConfirmation({
                    title: `Confirmar creación del rol "${newRoleForm.name.trim()}"`,
                    description: 'El nuevo rol quedará disponible para ser asignado a cuentas administrativas desde este panel.',
                    tone: 'primary',
                    confirmLabel: 'Crear Rol',
                    onConfirm: async () => {
                      if (!newRoleForm.permissions) return;
                      const ok = await onCreateRole({
                        name: newRoleForm.name.trim(),
                        description: newRoleForm.description.trim(),
                        accentColor: newRoleForm.accentColor,
                        permissions: newRoleForm.permissions
                      });
                      if (ok) setShowCreateRoleModal(false);
                    }
                  })
                }
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white text-xs font-black shadow-md shadow-rose-200/70 disabled:opacity-45 cursor-pointer"
              >
                Guardar Nuevo Rol
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: CONFIRMACIÓN EXPLÍCITA DE ACCIÓN SENSIBLE                   */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-md w-full p-6 text-left space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <span
                className={`p-2.5 rounded-2xl shrink-0 ${
                  pendingConfirm.tone === 'danger'
                    ? 'bg-rose-100 text-[#fe2c55]'
                    : pendingConfirm.tone === 'warning'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-pink-50 text-[#fe2c55]'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-sm font-black text-slate-950">{pendingConfirm.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {pendingConfirm.description}
                </p>
              </div>
            </div>

            {pendingConfirm.requireReason && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Motivo de auditoría (opcional)
                </label>
                <input
                  type="text"
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                  placeholder="Ej. Ajuste de responsabilidades del equipo..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-400"
                />
              </div>
            )}

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-[11px] text-slate-500">
              Esta operación sensible quedará registrada permanentemente en el historial de modificaciones de permisos y en la pista de auditoría.
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSubmittingConfirm}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmittingConfirm}
                onClick={handleRunConfirm}
                className={`px-4 py-2 rounded-xl text-white text-xs font-black transition cursor-pointer shadow-sm ${
                  pendingConfirm.tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-gradient-to-r from-rose-500 to-[#fe2c55] hover:opacity-95'
                }`}
              >
                {isSubmittingConfirm ? 'Aplicando...' : pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

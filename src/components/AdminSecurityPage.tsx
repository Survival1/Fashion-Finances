/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Search,
  UserX,
  FileText,
  Sliders,
  Check,
  Globe,
  ChevronDown,
  ChevronUp,
  Ban,
  ChevronLeft,
  ChevronRight,
  Network
} from 'lucide-react';
import {
  checkClientLoginThrottle,
  resetClientLoginThrottle,
  sanitizeUserText
} from '../utils/securityProtection';

const SECURITY_POLICIES_STORAGE_KEY = 'ff_admin_security_policies_v1';
const SECURITY_BLOCKLIST_STORAGE_KEY = 'ff_admin_security_blocklist_v1';
const IPS_PAGE_SIZE = 15;

export interface AdminSecurityPolicyState {
  csrfProtection: boolean;
  xssSanitization: boolean;
  sqliNoSqlFilter: boolean;
  bruteForceThrottle: boolean;
  maliciousBotWaf: boolean;
  financialDoubleCheck: boolean;
  maxLoginAttempts: number;
  sessionTimeoutHours: number;
}

export interface SecurityBlockEntry {
  id: string;
  target: string;
  type: 'ip' | 'username' | 'email';
  reason: string;
  createdAt: string;
  createdBy: string;
}

export interface SecurityAuditLogPreview {
  id: string;
  action: string;
  target?: string;
  operator?: string;
  reason?: string;
  timestamp?: string;
  createdAt?: string;
}

export interface SecurityUserIpHistoryEntry {
  ip: string;
  firstSeenAt: string;
  lastSeenAt: string;
  count: number;
  events: Array<'register' | 'login'>;
}

export interface SecurityUserIpRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'investor' | 'model' | 'visitor' | string;
  status: string;
  avatar?: string;
  registeredAt?: string;
  lastLogin?: string;
  registrationIp?: string;
  lastIp?: string;
  ipHistory?: SecurityUserIpHistoryEntry[];
  distinctIpCount?: number;
  sharedIps?: Array<{ ip: string; accountCount: number }>;
}

export interface SecurityUserIpsResponse {
  users: SecurityUserIpRecord[];
  stats?: {
    totalUsers: number;
    multiIpUsers: number;
    sharedIpUsers: number;
    totalDistinctIps: number;
  };
}

interface AdminSecurityPageProps {
  suspendedUsersCount: number;
  totalUsersCount: number;
  activeAdminsCount: number;
  auditLogs: SecurityAuditLogPreview[];
  operatorName: string;
  users?: SecurityUserIpRecord[];
  onFetchUserIps?: () => Promise<SecurityUserIpsResponse | null>;
  onOpenFullAudit?: () => void;
}

const DEFAULT_POLICIES: AdminSecurityPolicyState = {
  csrfProtection: true,
  xssSanitization: true,
  sqliNoSqlFilter: true,
  bruteForceThrottle: true,
  maliciousBotWaf: true,
  financialDoubleCheck: true,
  maxLoginAttempts: 5,
  sessionTimeoutHours: 12
};

function loadPolicies(): AdminSecurityPolicyState {
  try {
    const raw = localStorage.getItem(SECURITY_POLICIES_STORAGE_KEY);
    if (!raw) return DEFAULT_POLICIES;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_POLICIES, ...parsed };
    }
  } catch {}
  return DEFAULT_POLICIES;
}

function loadBlocklist(): SecurityBlockEntry[] {
  try {
    const raw = localStorage.getItem(SECURITY_BLOCKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getActiveSecurityPoliciesCount(): number {
  const p = loadPolicies();
  return [
    p.csrfProtection,
    p.xssSanitization,
    p.sqliNoSqlFilter,
    p.bruteForceThrottle,
    p.maliciousBotWaf,
    p.financialDoubleCheck
  ].filter(Boolean).length;
}

function formatDateTimeEs(iso?: string): string {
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

function formatRoleLabel(role?: string): string {
  switch (role) {
    case 'model':
      return 'Modelo';
    case 'investor':
      return 'Inversor';
    case 'admin':
      return 'Admin';
    case 'visitor':
      return 'Visitante';
    default:
      return role || 'Usuario';
  }
}

export default function AdminSecurityPage({
  suspendedUsersCount,
  totalUsersCount,
  activeAdminsCount,
  auditLogs,
  operatorName,
  users = [],
  onFetchUserIps,
  onOpenFullAudit
}: AdminSecurityPageProps) {
  const [policies, setPolicies] = useState<AdminSecurityPolicyState>(loadPolicies);
  const [blocklist, setBlocklist] = useState<SecurityBlockEntry[]>(loadBlocklist);
  const [newTarget, setNewTarget] = useState('');
  const [newTargetType, setNewTargetType] = useState<'ip' | 'username' | 'email'>('ip');
  const [newReason, setNewReason] = useState('');
  const [blockSearch, setBlockSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [csrfCheckStatus, setCsrfCheckStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [csrfCheckedAt, setCsrfCheckedAt] = useState<string | null>(null);
  const [throttleInfo, setThrottleInfo] = useState(() => checkClientLoginThrottle());

  // Registered user IPs state
  const [serverUserIps, setServerUserIps] = useState<SecurityUserIpRecord[] | null>(null);
  const [loadingUserIps, setLoadingUserIps] = useState(false);
  const [ipSearch, setIpSearch] = useState('');
  const [ipFilter, setIpFilter] = useState<'all' | 'multi' | 'shared' | 'model' | 'investor'>('all');
  const [expandedUserIds, setExpandedUserIds] = useState<Record<string, boolean>>({});
  const [ipPage, setIpPage] = useState(1);

  useEffect(() => {
    try {
      localStorage.setItem(SECURITY_POLICIES_STORAGE_KEY, JSON.stringify(policies));
    } catch {}
  }, [policies]);

  useEffect(() => {
    try {
      localStorage.setItem(SECURITY_BLOCKLIST_STORAGE_KEY, JSON.stringify(blocklist));
    } catch {}
  }, [blocklist]);

  const onFetchUserIpsRef = useRef(onFetchUserIps);
  onFetchUserIpsRef.current = onFetchUserIps;

  const refreshUserIps = useCallback(async () => {
    const fetcher = onFetchUserIpsRef.current;
    if (!fetcher) return;
    setLoadingUserIps(true);
    try {
      const result = await fetcher();
      if (result && Array.isArray(result.users)) {
        setServerUserIps(result.users);
      }
    } finally {
      setLoadingUserIps(false);
    }
  }, []);

  useEffect(() => {
    void refreshUserIps();
  }, [refreshUserIps]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const activeRulesCount = useMemo(
    () =>
      [
        policies.csrfProtection,
        policies.xssSanitization,
        policies.sqliNoSqlFilter,
        policies.bruteForceThrottle,
        policies.maliciousBotWaf,
        policies.financialDoubleCheck
      ].filter(Boolean).length,
    [policies]
  );

  const togglePolicy = (
    key:
      | 'csrfProtection'
      | 'xssSanitization'
      | 'sqliNoSqlFilter'
      | 'bruteForceThrottle'
      | 'maliciousBotWaf'
      | 'financialDoubleCheck'
  ) => {
    setPolicies((prev) => ({ ...prev, [key]: !prev[key] }));
    showToast('Política de seguridad actualizada correctamente.');
  };

  const handleVerifyCsrf = async () => {
    setCsrfCheckStatus('checking');
    try {
      const resp = await fetch('/api/security/csrf-token', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data && typeof data.csrfToken === 'string') {
        setCsrfCheckStatus('ok');
        setCsrfCheckedAt(
          new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        );
        showToast('Token CSRF firmado verificado y operativo.');
      } else {
        setCsrfCheckStatus('error');
        showToast('No se pudo validar el token CSRF del servidor.');
      }
    } catch {
      setCsrfCheckStatus('error');
      showToast('Error de red al comprobar el endpoint de seguridad.');
    }
  };

  const handleResetLoginThrottle = () => {
    resetClientLoginThrottle();
    setThrottleInfo(checkClientLoginThrottle());
    showToast('Contadores locales de bloqueo por intentos fallidos restablecidos.');
  };

  const handleAddBlockEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTarget = sanitizeUserText(newTarget, 120);
    const cleanedReason = sanitizeUserText(newReason, 220);
    if (!cleanedTarget) return;

    const entry: SecurityBlockEntry = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      target: cleanedTarget,
      type: newTargetType,
      reason: cleanedReason || 'Bloqueo preventivo administrativo',
      createdAt: new Date().toISOString(),
      createdBy: operatorName || 'Super Admin'
    };

    setBlocklist((prev) => [entry, ...prev]);
    setNewTarget('');
    setNewReason('');
    showToast(`Regla de bloqueo añadida para ${cleanedTarget}.`);
  };

  const handleQuickBlockIp = (ip: string, username: string) => {
    const cleanedIp = sanitizeUserText(ip, 64);
    if (!cleanedIp) return;
    const alreadyBlocked = blocklist.some(
      (b) => b.type === 'ip' && b.target.toLowerCase() === cleanedIp.toLowerCase()
    );
    if (alreadyBlocked) {
      showToast(`La IP ${cleanedIp} ya está en la lista de bloqueos preventivos.`);
      return;
    }
    const entry: SecurityBlockEntry = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      target: cleanedIp,
      type: 'ip',
      reason: `Bloqueo desde historial de IP de @${sanitizeUserText(username, 64)}`,
      createdAt: new Date().toISOString(),
      createdBy: operatorName || 'Super Admin'
    };
    setBlocklist((prev) => [entry, ...prev]);
    showToast(`IP ${cleanedIp} añadida a bloqueos preventivos.`);
  };

  const handleRemoveBlockEntry = (id: string) => {
    setBlocklist((prev) => prev.filter((item) => item.id !== id));
    showToast('Regla eliminada de la lista de bloqueo.');
  };

  const blockedIpSet = useMemo(() => {
    const set = new Set<string>();
    for (const entry of blocklist) {
      if (entry.type === 'ip' && entry.target) {
        set.add(entry.target.trim().toLowerCase());
      }
    }
    return set;
  }, [blocklist]);

  // Normalized user IP list combining authoritative server endpoint & fallback users prop
  const normalizedUserIps = useMemo(() => {
    const source = serverUserIps && serverUserIps.length > 0 ? serverUserIps : users;
    const ipAccountsMap = new Map<string, Set<string>>();

    const prepared = source.map((u) => {
      const history: SecurityUserIpHistoryEntry[] =
        Array.isArray(u.ipHistory) && u.ipHistory.length > 0
          ? u.ipHistory
          : u.registrationIp || u.lastIp
            ? [
                {
                  ip: u.registrationIp || u.lastIp || '',
                  firstSeenAt: u.registeredAt || new Date().toISOString(),
                  lastSeenAt: u.lastLogin || u.registeredAt || new Date().toISOString(),
                  count: 1,
                  events: ['register' as const]
                }
              ].filter((e) => Boolean(e.ip))
            : [];

      for (const h of history) {
        if (!h.ip) continue;
        if (!ipAccountsMap.has(h.ip)) ipAccountsMap.set(h.ip, new Set());
        ipAccountsMap.get(h.ip)!.add(u.id);
      }

      return {
        ...u,
        registrationIp: u.registrationIp || history[0]?.ip || '—',
        lastIp: u.lastIp || history[history.length - 1]?.ip || '—',
        ipHistory: history,
        distinctIpCount: history.length
      };
    });

    return {
      list: prepared.map((u) => {
        const sharedIps = u.ipHistory
          .filter((h) => (ipAccountsMap.get(h.ip)?.size || 0) > 1)
          .map((h) => ({
            ip: h.ip,
            accountCount: ipAccountsMap.get(h.ip)?.size || 1
          }));
        return {
          ...u,
          sharedIps
        };
      }),
      ipAccountsMap
    };
  }, [serverUserIps, users]);

  const userIpStats = useMemo(() => {
    const list = normalizedUserIps.list;
    const multiIpUsers = list.filter((u) => u.distinctIpCount > 1).length;
    const sharedIpUsers = list.filter((u) => u.sharedIps.length > 0).length;
    return {
      totalUsers: list.length,
      multiIpUsers,
      sharedIpUsers,
      totalDistinctIps: normalizedUserIps.ipAccountsMap.size
    };
  }, [normalizedUserIps]);

  const filteredUserIps = useMemo(() => {
    const q = ipSearch.trim().toLowerCase();
    return normalizedUserIps.list
      .filter((u) => {
        if (ipFilter === 'multi' && u.distinctIpCount <= 1) return false;
        if (ipFilter === 'shared' && u.sharedIps.length === 0) return false;
        if (ipFilter === 'model' && u.role !== 'model') return false;
        if (ipFilter === 'investor' && u.role !== 'investor') return false;
        if (!q) return true;
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.registrationIp || '').toLowerCase().includes(q) ||
          (u.lastIp || '').toLowerCase().includes(q) ||
          u.ipHistory.some((entry) => entry.ip.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        // Prioritize users with multiple IPs first when filtering by multi, otherwise newest activity
        if (ipFilter === 'multi' && b.distinctIpCount !== a.distinctIpCount) {
          return b.distinctIpCount - a.distinctIpCount;
        }
        const aTime = new Date(a.lastLogin || a.registeredAt || 0).getTime();
        const bTime = new Date(b.lastLogin || b.registeredAt || 0).getTime();
        return bTime - aTime;
      });
  }, [normalizedUserIps.list, ipSearch, ipFilter]);

  const totalIpPages = Math.max(1, Math.ceil(filteredUserIps.length / IPS_PAGE_SIZE));
  const safeIpPage = Math.min(ipPage, totalIpPages);

  useEffect(() => {
    setIpPage(1);
  }, [ipSearch, ipFilter]);

  const paginatedUserIps = useMemo(() => {
    const start = (safeIpPage - 1) * IPS_PAGE_SIZE;
    return filteredUserIps.slice(start, start + IPS_PAGE_SIZE);
  }, [filteredUserIps, safeIpPage]);

  const toggleExpandUserIps = (userId: string) => {
    setExpandedUserIds((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const filteredBlocklist = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    if (!q) return blocklist;
    return blocklist.filter(
      (item) =>
        item.target.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
    );
  }, [blocklist, blockSearch]);

  const filteredAuditEvents = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    const list = Array.isArray(auditLogs) ? auditLogs : [];
    const matched = q
      ? list.filter((log) =>
          [log.action, log.target, log.operator, log.reason]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : list;
    return matched.slice(0, 8);
  }, [auditLogs, auditSearch]);

  const policyItems: Array<{
    key:
      | 'csrfProtection'
      | 'xssSanitization'
      | 'sqliNoSqlFilter'
      | 'bruteForceThrottle'
      | 'maliciousBotWaf'
      | 'financialDoubleCheck';
    title: string;
    description: string;
    scope: string;
  }> = [
    {
      key: 'csrfProtection',
      title: 'Protección CSRF con firma criptográfica',
      description: 'Exige cabecera X-CSRF-Token y validación Same-Origin en todas las peticiones mutantes.',
      scope: 'API · Sesiones'
    },
    {
      key: 'xssSanitization',
      title: 'Sanitización anti-XSS y URLs seguras',
      description: 'Neutraliza etiquetas ejecutables, atributos de eventos y protocolos peligrosos en formularios.',
      scope: 'Frontend · Backend'
    },
    {
      key: 'sqliNoSqlFilter',
      title: 'Inspección anti-SQLi y operadores NoSQL',
      description: 'Bloquea patrones de inyección SQL, contaminación de prototipos y operadores de consulta no permitidos.',
      scope: 'WAF · Payloads'
    },
    {
      key: 'bruteForceThrottle',
      title: 'Bloqueo progresivo contra fuerza bruta',
      description: 'Limita intentos consecutivos fallidos de inicio de sesión con enfriamiento automático.',
      scope: 'Autenticación'
    },
    {
      key: 'maliciousBotWaf',
      title: 'Bloqueo de escáneres y bots maliciosos',
      description: 'Rechaza automáticamente firmas de herramientas automatizadas de escaneo y explotación.',
      scope: 'Perímetro HTTP'
    },
    {
      key: 'financialDoubleCheck',
      title: 'Doble confirmación en operaciones de saldo',
      description: 'Requiere justificación registrada en auditoría para ajustes manuales y transferencias.',
      scope: 'Finanzas · Escrow'
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Cabecera del Centro de Seguridad */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-[#fe2c55] text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-200/70">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Seguridad del Sistema
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
              Gestiona las protecciones activas de la plataforma, controla la lista de bloqueos preventivos y supervisa el historial de direcciones IP de todos los usuarios registrados.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleVerifyCsrf}
            disabled={csrfCheckStatus === 'checking'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${csrfCheckStatus === 'checking' ? 'animate-spin' : ''}`} />
            <span>Verificar CSRF</span>
          </button>
          <button
            type="button"
            onClick={handleResetLoginThrottle}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-xs font-bold transition cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Limpiar bloqueos locales</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Métricas rápidas de seguridad */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-pink-100/80 p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Reglas activas
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {activeRulesCount} / 6
            </span>
            <span className="text-xs font-semibold text-emerald-700">Protección activa</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/80 p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Cuentas suspendidas
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {suspendedUsersCount}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              de {userIpStats.totalUsers || totalUsersCount} usuarios
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/80 p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Operadores con acceso
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 tabular-nums">
              {activeAdminsCount}
            </span>
            <span className="text-xs font-medium text-slate-500">RBAC activo</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100/80 p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Estado CSRF & Sesión
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-black text-slate-900">
              {csrfCheckStatus === 'error'
                ? 'Revisar'
                : throttleInfo.blocked
                  ? `Bloqueado (${throttleInfo.retryAfterSec}s)`
                  : 'Verificado'}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {csrfCheckedAt || `${policies.sessionTimeoutHours}h TTL`}
            </span>
          </div>
        </div>
      </div>

      {/* Controles de políticas de seguridad + Parámetros */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Políticas de Protección Activas
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {activeRulesCount} habilitadas
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {policyItems.map((item) => {
              const enabled = policies[item.key];
              return (
                <div
                  key={item.key}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-[13px] font-extrabold text-slate-900">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        · {item.scope}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => togglePolicy(item.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      enabled ? 'bg-rose-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Parámetros numéricos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Máx. intentos fallidos de acceso
              </span>
              <select
                value={policies.maxLoginAttempts}
                onChange={(e) => {
                  setPolicies((prev) => ({
                    ...prev,
                    maxLoginAttempts: Number(e.target.value) || 5
                  }));
                  showToast('Límite de intentos actualizado.');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-rose-400"
              >
                <option value={3}>3 intentos (Estricto)</option>
                <option value={5}>5 intentos (Recomendado)</option>
                <option value={8}>8 intentos (Estándar)</option>
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Duración máxima de token de sesión
              </span>
              <select
                value={policies.sessionTimeoutHours}
                onChange={(e) => {
                  setPolicies((prev) => ({
                    ...prev,
                    sessionTimeoutHours: Number(e.target.value) || 12
                  }));
                  showToast('Duración de sesión actualizada.');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-rose-400"
              >
                <option value={4}>4 horas</option>
                <option value={12}>12 horas (Recomendado)</option>
                <option value={24}>24 horas</option>
              </select>
            </label>
          </div>
        </div>

        {/* Lista de bloqueos preventivos (IP / Usuario / Email) */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Bloqueos Preventivos
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {blocklist.length} registros
            </span>
          </div>

          <form onSubmit={handleAddBlockEntry} className="space-y-2.5">
            <div className="flex gap-2">
              <select
                value={newTargetType}
                onChange={(e) => setNewTargetType(e.target.value as 'ip' | 'username' | 'email')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-rose-400 shrink-0"
              >
                <option value="ip">IP</option>
                <option value="username">Usuario</option>
                <option value="email">Email</option>
              </select>
              <input
                type="text"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                placeholder={
                  newTargetType === 'ip'
                    ? 'Ej. 192.168.1.45'
                    : newTargetType === 'username'
                      ? 'Ej. @usuario_sospechoso'
                      : 'Ej. alerta@dominio.com'
                }
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Motivo del bloqueo preventivo..."
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-rose-400"
              />
              <button
                type="submit"
                disabled={!newTarget.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Bloquear</span>
              </button>
            </div>
          </form>

          {blocklist.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={blockSearch}
                onChange={(e) => setBlockSearch(e.target.value)}
                placeholder="Filtrar lista de bloqueos..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-rose-400"
              />
            </div>
          )}

          <div className="flex-1 space-y-2 max-h-[290px] overflow-y-auto pr-0.5">
            {filteredBlocklist.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-1.5">
                <Lock className="w-5 h-5 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Sin reglas de bloqueo manuales</p>
                <p className="text-[11px] text-slate-500">
                  Añade una IP, usuario o correo si necesitas restringir un origen específico.
                </p>
              </div>
            ) : (
              filteredBlocklist.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-extrabold text-slate-900 truncate">
                        {entry.target}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-rose-600">
                        · {entry.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{entry.reason}</p>
                    <p className="text-[10px] text-slate-400">
                      {entry.createdBy} ·{' '}
                      {new Date(entry.createdAt).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBlockEntry(entry.id)}
                    title="Eliminar regla"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* REGISTRO DE IPS DE USUARIOS REGISTRADOS (HISTORIAL MULTI-IP)      */}
      {/* ================================================================= */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-rose-600 shrink-0" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                IPs de Usuarios Registrados
              </h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Consulta la dirección IP inicial y el historial completo de cada usuario. Si un usuario se registra o inicia sesión desde varias IPs, todas quedan almacenadas sin sobrescribirse.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshUserIps()}
            disabled={loadingUserIps}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-60 self-start lg:self-auto whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingUserIps ? 'animate-spin' : ''}`} />
            <span>Actualizar IPs</span>
          </button>
        </div>

        {/* Resumen rápido del registro de IPs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Usuarios registrados
            </span>
            <span className="text-lg font-black text-slate-900 tabular-nums">
              {userIpStats.totalUsers}
            </span>
          </div>

          <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
              Con varias IPs
            </span>
            <span className="text-lg font-black text-amber-900 tabular-nums">
              {userIpStats.multiIpUsers}
            </span>
          </div>

          <div className="rounded-2xl bg-rose-50/60 border border-rose-200/70 px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
              Con IP compartida
            </span>
            <span className="text-lg font-black text-rose-900 tabular-nums">
              {userIpStats.sharedIpUsers}
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              IPs únicas totales
            </span>
            <span className="text-lg font-black text-slate-900 tabular-nums">
              {userIpStats.totalDistinctIps}
            </span>
          </div>
        </div>

        {/* Buscador y filtros */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={ipSearch}
              onChange={(e) => setIpSearch(e.target.value)}
              placeholder="Buscar por usuario, @handle, email o dirección IP..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-rose-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: 'Todos' },
                { key: 'multi', label: `Varias IPs (${userIpStats.multiIpUsers})` },
                { key: 'shared', label: `IP compartida (${userIpStats.sharedIpUsers})` },
                { key: 'model', label: 'Modelos' },
                { key: 'investor', label: 'Inversores' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setIpFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  ipFilter === tab.key
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabla de usuarios y sus IPs */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Usuario</th>
                <th className="py-3 px-3">IP de Registro</th>
                <th className="py-3 px-3">Última IP</th>
                <th className="py-3 px-3">Historial Multi-IP</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedUserIps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No se encontraron usuarios registrados que coincidan con el filtro aplicado.
                  </td>
                </tr>
              ) : (
                paginatedUserIps.map((user) => {
                  const isMultiIp = user.distinctIpCount > 1;
                  const hasSharedIp = user.sharedIps.length > 0;
                  const isExpanded = Boolean(expandedUserIds[user.id]);
                  const latestBlocked = blockedIpSet.has((user.lastIp || '').toLowerCase());

                  return (
                    <React.Fragment key={user.id}>
                      <tr className="hover:bg-rose-50/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt={user.name}
                                className="w-8 h-8 rounded-full object-cover border border-pink-100 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-black text-xs flex items-center justify-center shrink-0">
                                {(user.name || user.username || 'U').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-slate-900 truncate max-w-[170px]">
                                  {user.name}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                  · {formatRoleLabel(user.role)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate max-w-[220px]">
                                @{user.username} · {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 align-middle">
                          <div className="font-mono font-bold text-slate-800 tabular-nums">
                            {user.registrationIp}
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            {formatDateTimeEs(user.ipHistory[0]?.firstSeenAt || user.registeredAt)}
                          </div>
                        </td>

                        <td className="py-3 px-3 align-middle">
                          <div className="font-mono font-bold text-slate-900 tabular-nums">
                            {user.lastIp}
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            {formatDateTimeEs(
                              user.ipHistory[user.ipHistory.length - 1]?.lastSeenAt || user.lastLogin
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 align-middle">
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => toggleExpandUserIps(user.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                                isMultiIp
                                  ? 'bg-amber-100 text-amber-900 hover:bg-amber-200/80'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              <Network className="w-3 h-3 shrink-0" />
                              <span className="tabular-nums">
                                {user.distinctIpCount}{' '}
                                {user.distinctIpCount === 1 ? 'IP registrada' : 'IPs registradas'}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                            {hasSharedIp && (
                              <div className="text-[10px] font-bold text-rose-600">
                                IP compartida con otras cuentas
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right align-middle">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => toggleExpandUserIps(user.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                            >
                              {isExpanded ? 'Ocultar' : 'Ver historial'}
                            </button>
                            {user.lastIp && user.lastIp !== '—' && (
                              <button
                                type="button"
                                onClick={() => handleQuickBlockIp(user.lastIp!, user.username)}
                                disabled={latestBlocked}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                                  latestBlocked
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/70'
                                }`}
                              >
                                <Ban className="w-3 h-3 shrink-0" />
                                <span>{latestBlocked ? 'Bloqueada' : 'Bloquear IP'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={5} className="px-4 py-3.5">
                            <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                                  Historial completo de IPs · @{user.username} ({user.ipHistory.length})
                                </span>
                                {isMultiIp && (
                                  <span className="text-[11px] font-bold text-amber-700">
                                    Múltiples direcciones IP detectadas en esta cuenta
                                  </span>
                                )}
                              </div>

                              <div className="divide-y divide-slate-100">
                                {user.ipHistory.map((ipEntry, idx) => {
                                  const sharedMatch = user.sharedIps.find((s) => s.ip === ipEntry.ip);
                                  const entryBlocked = blockedIpSet.has(ipEntry.ip.toLowerCase());
                                  const eventLabels = (ipEntry.events || []).map((ev) =>
                                    ev === 'register' ? 'Registro' : 'Inicio de sesión'
                                  );

                                  return (
                                    <div
                                      key={`${user.id}-${ipEntry.ip}-${idx}`}
                                      className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                                    >
                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                                          {ipEntry.ip}
                                        </span>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                          {eventLabels.length > 0 ? eventLabels.join(' · ') : 'Registro'}
                                        </span>
                                        <span className="text-[11px] text-slate-400 tabular-nums">
                                          {ipEntry.count} {ipEntry.count === 1 ? 'vez' : 'veces'}
                                        </span>
                                        {sharedMatch && (
                                          <span className="text-[11px] font-bold text-rose-600">
                                            · Compartida por {sharedMatch.accountCount} cuentas
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-[11px] text-slate-400 tabular-nums">
                                          Primera: {formatDateTimeEs(ipEntry.firstSeenAt)} · Última:{' '}
                                          {formatDateTimeEs(ipEntry.lastSeenAt)}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleQuickBlockIp(ipEntry.ip, user.username)}
                                          disabled={entryBlocked}
                                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                                            entryBlocked
                                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/70'
                                          }`}
                                        >
                                          <Ban className="w-3 h-3 shrink-0" />
                                          <span>{entryBlocked ? 'Bloqueada' : 'Bloquear'}</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {filteredUserIps.length > IPS_PAGE_SIZE && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs text-slate-500">
            <span className="tabular-nums">
              Mostrando {(safeIpPage - 1) * IPS_PAGE_SIZE + 1}–
              {Math.min(safeIpPage * IPS_PAGE_SIZE, filteredUserIps.length)} de{' '}
              {filteredUserIps.length} usuarios
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIpPage((p) => Math.max(1, p - 1))}
                disabled={safeIpPage <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
              <span className="px-2.5 font-bold text-slate-700 tabular-nums">
                {safeIpPage} / {totalIpPages}
              </span>
              <button
                type="button"
                onClick={() => setIpPage((p) => Math.min(totalIpPages, p + 1))}
                disabled={safeIpPage >= totalIpPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold disabled:opacity-40 transition cursor-pointer"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Últimos eventos de seguridad y auditoría */}
      <div className="bg-white rounded-3xl border border-pink-100/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
              Actividad Reciente de Seguridad y Auditoría
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Buscar evento..."
                className="rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-rose-400 w-44 sm:w-56"
              />
            </div>
            {onOpenFullAudit && (
              <button
                type="button"
                onClick={onOpenFullAudit}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer whitespace-nowrap"
              >
                Ver logs completos
              </button>
            )}
          </div>
        </div>

        {filteredAuditEvents.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No se encontraron eventos de auditoría que coincidan con el filtro.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAuditEvents.map((ev) => (
              <div
                key={ev.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-0.5 text-rose-600 shrink-0">
                    {ev.action?.toLowerCase().includes('suspend') ||
                    ev.action?.toLowerCase().includes('ban') ? (
                      <UserX className="w-3.5 h-3.5" />
                    ) : ev.action?.toLowerCase().includes('alert') ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {ev.action || 'Evento administrativo'}
                      {ev.target ? (
                        <span className="font-normal text-slate-500"> · {ev.target}</span>
                      ) : null}
                    </p>
                    {ev.reason && (
                      <p className="text-[11px] text-slate-500 truncate">{ev.reason}</p>
                    )}
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 sm:text-right shrink-0 tabular-nums">
                  <span>{ev.operator || 'Sistema'}</span>
                  {(ev.timestamp || ev.createdAt) && (
                    <>
                      <span> · </span>
                      <span>
                        {new Date(ev.timestamp || ev.createdAt || '').toLocaleString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

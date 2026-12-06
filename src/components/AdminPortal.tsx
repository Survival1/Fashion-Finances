/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Shield, 
  ShieldCheck, 
  Users, 
  FolderKanban, 
  Layers, 
  Award, 
  TrendingUp, 
  DollarSign, 
  Bell, 
  Settings, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  ArrowLeft, 
  Edit3, 
  UserX, 
  UserCheck, 
  Trash2, 
  Plus, 
  Eye, 
  Lock, 
  RefreshCw, 
  Sparkles, 
  Check, 
  X, 
  Briefcase, 
  Crown, 
  Video, 
  Heart, 
  ExternalLink,
  Info,
  Clock,
  HelpCircle,
  Megaphone,
  Radio,
  Sliders,
  Database,
  BarChart3,
  PieChart,
  Activity,
  History,
  MessageSquare,
  KeyRound,
  Wallet,
  ArrowLeftRight
} from 'lucide-react';
import { UserSessionProfile, InvestmentSession, ProjectData, ModelProfile, ChatMessage } from '../types';
import FashionsFinanceLogo from './FashionsFinanceLogo';
import LanguageTranslatorDropdown from './LanguageTranslatorDropdown';
import FoundingModelBadge from './FoundingModelBadge';
import { FoundersAdminResponse } from '../types/founders';
import AdminRoundHistoryModal, { RoundHistoryItem, RoundSessionSummary } from './AdminRoundHistoryModal';
import AdminVotesRegistryPage, { UserVoteRegistryItem } from './AdminVotesRegistryPage';
import AdminRegisteredUsersPage, { UsersHistoryPayload } from './AdminRegisteredUsersPage';
import AdminRegisteredModelsPage from './AdminRegisteredModelsPage';
import AdminVideosManagementPage, { AdminVideosPayload, AdminVideoStatus } from './AdminVideosManagementPage';
import AdminChatManagementPage, { AdminChatPayload, AdminChatMessageItem } from './AdminChatManagementPage';
import AdminManualBalancePage, { ManualBalanceAdjustmentItem } from './AdminManualBalancePage';
import AdminTransfersPage from './AdminTransfersPage';
import AdminSecurityPage, { getActiveSecurityPoliciesCount } from './AdminSecurityPage';
import {
  BALANCE_TRANSFERS_STORAGE_KEY,
  BALANCE_TRANSFERS_SYNC_EVENT,
  BalanceTransferRecord
} from './TransferBalancePage';
import AdminRolesPermissionsPage, {
  AdminRbacOverviewPayload,
  AdminCustomPermissionOverrides,
  AdminPermissionMatrix,
  AdminModuleKey
} from './AdminRolesPermissionsPage';
import { pushAllLocalCastingVotesToServer, CASTING_VOTES_SYNC_EVENT } from '../utils/castingVotesSync';
import { syncAllAppUsersToServer, REGISTERED_USERS_SYNC_EVENT } from '../utils/registeredUsersSync';
import {
  syncAppVideosToServer,
  syncAppChatToServer,
  refreshChatEnforcementFromServer
} from '../utils/adminContentSync';
import {
  BALANCE_SYNC_EVENT,
  BALANCE_SYNC_STORAGE_KEY,
  broadcastAdminBalanceUpdate,
  isSameUserAccount,
  BalanceSyncBroadcastPayload
} from '../utils/balanceSync';

interface AdminPortalProps {
  currentUser: UserSessionProfile;
  onExitAdmin: () => void;
  onNavigateToTab?: (tab: any) => void;
  sessions?: InvestmentSession[];
  models?: ModelProfile[];
  projects?: ProjectData[];
  messages?: ChatMessage[];
  onManualBalanceUpdated?: (payload: {
    userId: string;
    username: string;
    email?: string;
    name: string;
    newBalance: number;
    delta: number;
    reason: string;
  }) => void;
}

export const ADMIN_TOKEN = 'ff-admin-master-token-v2026';

export default function AdminPortal({ 
  currentUser, 
  onExitAdmin, 
  onNavigateToTab,
  sessions: initialSessions = [],
  models: initialModels = [],
  projects: initialProjects = [],
  messages: initialMessages = [],
  onManualBalanceUpdated
}: AdminPortalProps) {
  // Navigation Modules
  const [activeModule, setActiveModule] = useState<'dashboard' | 'users' | 'projects' | 'models_registered' | 'videos' | 'chat' | 'content' | 'config' | 'audit' | 'first100' | 'votes' | 'users_history' | 'roles_permissions' | 'manual_balance' | 'transfers' | 'security'>('dashboard');
  const [operatorRole, setOperatorRole] = useState<'admin' | 'moderator'>('admin');
  const [activeAdminAccountId, setActiveAdminAccountId] = useState<string>('adm-super-001');
  const [rbacSession, setRbacSession] = useState<{
    activeAccount: {
      id: string;
      name: string;
      username: string;
      email: string;
      avatar: string;
      roleId: string;
      roleSlug: string;
      roleName: string;
      active: boolean;
      lastAccessAt: string;
    } | null;
    isSuperAdmin: boolean;
    effectivePermissions: AdminPermissionMatrix | null;
    accountsSummary: Array<{
      id: string;
      name: string;
      username: string;
      roleId: string;
      roleSlug: string;
      roleName: string;
      active: boolean;
      avatar: string;
    }>;
  } | null>(null);
  const [rbacData, setRbacData] = useState<AdminRbacOverviewPayload | null>(null);
  const [isLoadingRbac, setIsLoadingRbac] = useState<boolean>(false);
  const [rbacDeniedMsg, setRbacDeniedMsg] = useState<string | null>(null);
  const [videosData, setVideosData] = useState<AdminVideosPayload | null>(null);
  const [isLoadingVideos, setIsLoadingVideos] = useState<boolean>(false);
  const [chatData, setChatData] = useState<AdminChatPayload | null>(null);
  const [isLoadingChat, setIsLoadingChat] = useState<boolean>(false);
  const [manualBalanceHistory, setManualBalanceHistory] = useState<ManualBalanceAdjustmentItem[]>([]);
  const [manualBalanceStats, setManualBalanceStats] = useState<{
    totalAdjustments: number;
    totalCredited: number;
    totalDebited: number;
  }>({ totalAdjustments: 0, totalCredited: 0, totalDebited: 0 });
  const [isLoadingManualBalance, setIsLoadingManualBalance] = useState<boolean>(false);
  const [balanceTransfers, setBalanceTransfers] = useState<BalanceTransferRecord[]>(() => {
    try {
      const raw = localStorage.getItem(BALANCE_TRANSFERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isLoadingTransfers, setIsLoadingTransfers] = useState<boolean>(false);

  // The First 100 Admin State
  const [first100Data, setFirst100Data] = useState<FoundersAdminResponse | null>(null);
  const [f100OpeningDate, setF100OpeningDate] = useState('');
  const [f100LaunchDate, setF100LaunchDate] = useState('');
  const [f100Closed, setF100Closed] = useState(false);
  const [f100ClosedReason, setF100ClosedReason] = useState('');
  const [f100Filter, setF100Filter] = useState<'ALL' | 'AVAILABLE' | 'RESERVED' | 'CONFIRMED'>('ALL');

  // Loading & sync state
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Real Database state from backend
  const [overviewData, setOverviewData] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [allRoundHistory, setAllRoundHistory] = useState<RoundHistoryItem[]>([]);
  const [selectedRoundForHistory, setSelectedRoundForHistory] = useState<RoundSessionSummary | null>(null);
  const [selectedRoundHistoryItems, setSelectedRoundHistoryItems] = useState<RoundHistoryItem[]>([]);
  const [isLoadingRoundHistory, setIsLoadingRoundHistory] = useState<boolean>(false);
  const [votesRegistryUsers, setVotesRegistryUsers] = useState<UserVoteRegistryItem[]>([]);
  const [votesRegistryTotal, setVotesRegistryTotal] = useState<number>(0);
  const [isLoadingVotesRegistry, setIsLoadingVotesRegistry] = useState<boolean>(false);
  const [usersHistoryData, setUsersHistoryData] = useState<UsersHistoryPayload | null>(null);
  const [isLoadingUsersHistory, setIsLoadingUsersHistory] = useState<boolean>(false);
  const [ticketsList, setTicketsList] = useState<any[]>([]);
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [auditLogsList, setAuditLogsList] = useState<any[]>([]);
  const DEFAULT_ROUND_FEES = [
    { sessionId: 'sess-workers-1', roundTitle: 'Round STREETWEAR & URBAN', entryFee: 10 },
    { sessionId: 'sess-entrepreneurs-1', roundTitle: 'Round CASUAL & LIFESTYLE', entryFee: 100 },
    { sessionId: 'sess-businessmen-1', roundTitle: 'Ronda Glamour ✨', entryFee: 1000 },
    { sessionId: 'sess-topmodels-1', roundTitle: 'Ronda Elegant & Classic 🤍', entryFee: 10000 },
    { sessionId: 'sess-investors-1', roundTitle: 'Ronda High Fashion 👠 (100k)', entryFee: 100000 },
    { sessionId: 'sess-millionaires-1', roundTitle: 'Ronda Elite Millionaires 💎 (1M)', entryFee: 1000000 }
  ];

  const [platformConfig, setPlatformConfig] = useState<any>({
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
    roundEntryFees: DEFAULT_ROUND_FEES,
    escrowCustodyEnabled: true,
    activeAnnouncementBanner: '✨ ¡Bienvenido a Fashion Finances! Rondas de financiación de moda abiertas con garantía Escrow.',
    showAnnouncementBanner: true
  });

  // Global filters
  const [dateFilter, setDateFilter] = useState<'all' | '7days' | '30days'>('all');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Module specific filters
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('all');
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>('all');
  const [projectCategoryFilter, setProjectCategoryFilter] = useState<string>('all');
  const [auditModuleFilter, setAuditModuleFilter] = useState<string>('all');

  // Modals & Drawers
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<any | null>(null);
  const [selectedUserForAction, setSelectedUserForAction] = useState<{ user: any; action: 'suspend' | 'reactivate' } | null>(null);
  const [actionReason, setActionReason] = useState<string>('');
  
  const [selectedProjectForReview, setSelectedProjectForReview] = useState<any | null>(null);
  const [projectActionModal, setProjectActionModal] = useState<{ project: any; action: 'approve' | 'reject' | 'delete' } | null>(null);
  const [projectRejectionReason, setProjectRejectionReason] = useState<string>('');

  const [showCreateProjectModal, setShowCreateProjectModal] = useState<boolean>(false);
  const [newProjectForm, setNewProjectForm] = useState({
    title: '',
    category: 'Casual & Lifestyle',
    budget: 15000,
    fundingGoal: 25000,
    objective: '',
    authorName: 'Ernesto V. S.'
  });

  const [showCreateNotificationModal, setShowCreateNotificationModal] = useState<boolean>(false);
  const [newNotificationForm, setNewNotificationForm] = useState({
    title: '',
    message: '',
    targetRole: 'all',
    type: 'info'
  });

  const [selectedTicketForResolution, setSelectedTicketForResolution] = useState<any | null>(null);
  const [ticketResolutionNote, setTicketResolutionNote] = useState<string>('');

  // Helper for API calls with real headers & role permissions
  const adminFetch = async (
    endpoint: string,
    options: RequestInit = {},
    roleOverride?: 'admin' | 'moderator',
    accountIdOverride?: string
  ) => {
    const resolvedAccountId = accountIdOverride || activeAdminAccountId;
    const summaryMatch = rbacSession?.accountsSummary?.find((a) => a.id === resolvedAccountId);
    const activeRole = roleOverride || summaryMatch?.roleSlug || (operatorRole === 'moderator' ? 'moderator' : 'superadmin');
    const activeActorName = summaryMatch?.name || currentUser.name || 'Super Admin';
    const headers = {
      'Content-Type': 'application/json',
      'x-admin-token': ADMIN_TOKEN,
      'x-admin-account-id': resolvedAccountId,
      'x-user-role': activeRole,
      'x-admin-role': activeRole,
      'x-admin-user': activeActorName,
      ...(options.headers || {})
    };
    const res = await fetch(endpoint, { ...options, headers });
    return res;
  };

  const hasModuleReadAccess = (moduleKey: AdminModuleKey): boolean => {
    if (!rbacSession?.effectivePermissions) return true;
    return Boolean(rbacSession.effectivePermissions[moduleKey]?.read);
  };

  // Fetch real data on mount or refresh
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      setIsLoading(true);
      try {
        // Sync ALL currently registered app users before fetching overview, users & users-history
        await Promise.race([
          syncAllAppUsersToServer({ models: initialModels, currentUser, dispatchEvent: false }),
          new Promise((resolve) => setTimeout(resolve, 4000))
        ]).catch(() => {});

        // Fetch overview
        const ovRes = await adminFetch('/api/admin/overview');
        if (ovRes.ok) {
          const ovData = await ovRes.json();
          if (isMounted) {
            setOverviewData(ovData.stats);
            if (ovData.config) {
              setPlatformConfig((prev: any) => ({
                ...prev,
                ...ovData.config,
                platformCommissionPercent: typeof ovData.config.platformCommissionPercent === 'number' ? ovData.config.platformCommissionPercent : 10,
                modelsCommissionPercent: typeof ovData.config.modelsCommissionPercent === 'number' ? ovData.config.modelsCommissionPercent : 10,
                winnersCommissionPercent: typeof ovData.config.winnersCommissionPercent === 'number' ? ovData.config.winnersCommissionPercent : 80,
                roundEntryFees:
                  Array.isArray(ovData.config.roundEntryFees) && ovData.config.roundEntryFees.length === 6
                    ? ovData.config.roundEntryFees
                    : DEFAULT_ROUND_FEES
              }));
            }
          }
        }

        // Fetch users
        const uRes = await adminFetch('/api/admin/users');
        if (uRes.ok) {
          const uData = await uRes.json();
          if (isMounted) setUsersList(uData);
        }

        // Fetch projects
        const pRes = await adminFetch('/api/admin/projects');
        if (pRes.ok) {
          const pData = await pRes.json();
          if (isMounted) setProjectsList(pData);
        }

        // Fetch sessions / rounds
        const sRes = await adminFetch('/api/admin/sessions');
        if (sRes.ok) {
          const sData = await sRes.json();
          if (isMounted) setSessionsList(sData);
        }

        // Fetch full celebrated rounds history
        const hRes = await adminFetch('/api/admin/sessions/history');
        if (hRes.ok) {
          const hData = await hRes.json();
          if (isMounted && Array.isArray(hData)) setAllRoundHistory(hData);
        }

        // Sync Para Ti & Canales en vivo votes before fetching votes registry
        await Promise.race([
          pushAllLocalCastingVotesToServer(),
          new Promise((resolve) => setTimeout(resolve, 4000))
        ]).catch(() => {});

        // Fetch per-user votes registry
        const vRes = await adminFetch('/api/admin/votes');
        if (vRes.ok) {
          const vData = await vRes.json();
          if (isMounted && Array.isArray(vData.users)) {
            setVotesRegistryUsers(vData.users);
            setVotesRegistryTotal(Number(vData.totalVotes) || 0);
          }
        }

        // Fetch registered users history & global charts
        const uhRes = await adminFetch('/api/admin/users-history');
        if (uhRes.ok) {
          const uhData = await uhRes.json();
          if (isMounted && Array.isArray(uhData.users)) {
            setUsersHistoryData(uhData);
          }
        }

        // Fetch tickets / issues
        const tRes = await adminFetch('/api/admin/tickets');
        if (tRes.ok) {
          const tData = await tRes.json();
          if (isMounted) setTicketsList(tData);
        }

        // Fetch notifications
        const nRes = await adminFetch('/api/admin/notifications');
        if (nRes.ok) {
          const nData = await nRes.json();
          if (isMounted) setNotificationsList(nData);
        }

        // Fetch audit logs
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) {
          const aData = await aRes.json();
          if (isMounted) setAuditLogsList(aData);
        }

        // Sync real app videos & chat conversations with backend
        await Promise.race([
          Promise.all([
            syncAppVideosToServer({ models: initialModels, projects: initialProjects, currentUser }),
            syncAppChatToServer({ messages: initialMessages, models: initialModels, currentUser })
          ]),
          new Promise((resolve) => setTimeout(resolve, 4000))
        ]).catch(() => {});

        // Fetch Videos Management data
        const vidRes = await adminFetch('/api/admin/videos');
        if (vidRes.ok) {
          const vidJson = await vidRes.json();
          if (isMounted) setVideosData(vidJson);
        }

        // Fetch Chat Management data
        const chatRes = await adminFetch('/api/admin/chat');
        if (chatRes.ok) {
          const chatJson = await chatRes.json();
          if (isMounted) setChatData(chatJson);
        } else if (isMounted && chatRes.status === 403) {
          setChatData(null);
        }

        // Fetch RBAC Session & Roles/Permissions overview
        const rbacSessRes = await adminFetch('/api/admin/rbac/session');
        if (rbacSessRes.ok) {
          const rbacSessJson = await rbacSessRes.json();
          if (isMounted) {
            setRbacSession(rbacSessJson);
          }
        }
        const rbacOvRes = await adminFetch('/api/admin/rbac/overview');
        if (rbacOvRes.ok) {
          const rbacOvJson = await rbacOvRes.json();
          if (isMounted) {
            setRbacData(rbacOvJson);
            setRbacDeniedMsg(null);
          }
        } else if (isMounted && rbacOvRes.status === 403) {
          const err = await rbacOvRes.json().catch(() => ({}));
          setRbacData(null);
          setRbacDeniedMsg(
            err.error || 'Solo el Superadministrador puede consultar y gestionar el módulo de Roles y Permisos.'
          );
        }

        // Fetch Manual Balance Adjustments history
        const balRes = await adminFetch('/api/admin/balance/history');
        if (balRes.ok) {
          const balJson = await balRes.json();
          if (isMounted) {
            if (Array.isArray(balJson.adjustments)) {
              setManualBalanceHistory(balJson.adjustments);
            }
            if (balJson.stats) {
              setManualBalanceStats({
                totalAdjustments: Number(balJson.stats.totalAdjustments) || 0,
                totalCredited: Number(balJson.stats.totalCredited) || 0,
                totalDebited: Number(balJson.stats.totalDebited) || 0
              });
            }
          }
        }

        // Sync any local user-to-user transfers up to server and fetch full transfers history
        let localTransfers: BalanceTransferRecord[] = [];
        try {
          const rawLocal = localStorage.getItem(BALANCE_TRANSFERS_STORAGE_KEY);
          if (rawLocal) {
            const parsedLocal = JSON.parse(rawLocal);
            if (Array.isArray(parsedLocal)) localTransfers = parsedLocal;
          }
        } catch {}

        if (localTransfers.length > 0) {
          await fetch('/api/admin/transfers/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transfers: localTransfers })
          }).catch(() => {});
        }

        const trfRes = await adminFetch('/api/admin/transfers');
        if (trfRes.ok) {
          const trfJson = await trfRes.json();
          const serverTransfers: BalanceTransferRecord[] = Array.isArray(trfJson.transfers) ? trfJson.transfers : [];
          const mergedMap = new Map<string, BalanceTransferRecord>();
          for (const item of [...serverTransfers, ...localTransfers]) {
            const key = String(item.id || item.referenceCode || '').trim();
            if (key && !mergedMap.has(key)) mergedMap.set(key, item);
          }
          const merged = Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          if (isMounted) setBalanceTransfers(merged);
        } else if (isMounted && localTransfers.length > 0) {
          setBalanceTransfers(localTransfers);
        }

        // Fetch The First 100 admin overview
        const f100Res = await adminFetch('/api/founders/admin/overview');
        if (f100Res.ok) {
          const f100Json: FoundersAdminResponse = await f100Res.json();
          if (isMounted) {
            setFirst100Data(f100Json);
            const toLocal = (iso?: string) => {
              if (!iso) return '';
              const d = new Date(iso);
              if (isNaN(d.getTime())) return '';
              return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            };
            setF100OpeningDate(toLocal(f100Json.config?.openingDate));
            setF100LaunchDate(toLocal(f100Json.config?.launchDate));
            setF100Closed(Boolean(f100Json.config?.programClosed));
            setF100ClosedReason(f100Json.config?.closedReason || '');
          }
        }
      } catch (err) {
        console.error('Error loading admin portal data:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchData();
    return () => { isMounted = false; };
  }, [refreshKey, operatorRole, activeAdminAccountId]);

  // Independent module fetch & action handlers: GESTIÓN DE VÍDEOS
  const fetchVideosData = async (roleOverride?: 'admin' | 'moderator') => {
    setIsLoadingVideos(true);
    try {
      await Promise.race([
        syncAppVideosToServer({ models: initialModels, projects: initialProjects, currentUser }),
        new Promise((resolve) => setTimeout(resolve, 3500))
      ]).catch(() => {});
      const res = await adminFetch('/api/admin/videos', {}, roleOverride);
      if (res.ok) {
        const json = await res.json();
        setVideosData(json);
      }
    } finally {
      setIsLoadingVideos(false);
    }
  };

  const handleOpenVideosModule = () => {
    setActiveModule('videos');
    fetchVideosData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateVideoStatus = async (
    videoId: string,
    status: AdminVideoStatus,
    reason?: string,
    dismissReports?: boolean
  ): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/videos/${encodeURIComponent(videoId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason, dismissReports })
      });
      if (res.ok) {
        setStatusMessage({ text: 'Estado del vídeo actualizado y registrado en auditoría.', type: 'success' });
        await fetchVideosData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo actualizar el estado del vídeo.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al moderar el vídeo.', type: 'error' });
      return false;
    }
  };

  const handleReportVideo = async (videoId: string, reason: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/videos/${encodeURIComponent(videoId)}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason, reportedBy: currentUser.name || 'Super Admin' })
      });
      if (res.ok) {
        setStatusMessage({ text: 'Denuncia de vídeo registrada en el historial de moderación.', type: 'info' });
        await fetchVideosData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo registrar la denuncia.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al denunciar el vídeo.', type: 'error' });
      return false;
    }
  };

  // Independent module fetch & action handlers: GESTIÓN DE CHAT
  const fetchChatData = async (roleOverride?: 'admin' | 'moderator') => {
    setIsLoadingChat(true);
    try {
      await Promise.race([
        syncAppChatToServer({ messages: initialMessages, models: initialModels, currentUser }),
        new Promise((resolve) => setTimeout(resolve, 3500))
      ]).catch(() => {});
      const res = await adminFetch('/api/admin/chat', {}, roleOverride);
      if (res.ok) {
        const json = await res.json();
        setChatData(json);
      }
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleOpenChatModule = () => {
    setActiveModule('chat');
    fetchChatData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlockConversationPrivacy = async (
    conversationId: string,
    reason: string
  ): Promise<AdminChatMessageItem[] | null> => {
    try {
      const res = await adminFetch(`/api/admin/chat/conversations/${encodeURIComponent(conversationId)}/unlock-privacy`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      if (res.ok) {
        const data = await res.json();
        setStatusMessage({ text: 'Acceso supervisado concedido y registrado en auditoría de privacidad.', type: 'info' });
        await fetchChatData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return Array.isArray(data.messages) ? data.messages : null;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo autorizar la inspección.', type: 'error' });
      return null;
    } catch {
      setStatusMessage({ text: 'Error de conexión al solicitar acceso supervisado.', type: 'error' });
      return null;
    }
  };

  const handleModerateChatMessage = async (
    messageId: string,
    action: 'hide' | 'remove' | 'restore' | 'dismiss_report',
    reason: string
  ): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/chat/messages/${encodeURIComponent(messageId)}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason })
      });
      if (res.ok) {
        setStatusMessage({ text: 'Intervención de moderación aplicada y auditada.', type: 'success' });
        await Promise.all([fetchChatData(), refreshChatEnforcementFromServer()]);
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo moderar el mensaje.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al moderar el mensaje.', type: 'error' });
      return false;
    }
  };

  const handleReportChatMessage = async (messageId: string, reason: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/chat/messages/${encodeURIComponent(messageId)}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason, reportedBy: currentUser.name || 'Super Admin' })
      });
      if (res.ok) {
        setStatusMessage({ text: 'Denuncia registrada e incidencia creada.', type: 'info' });
        await fetchChatData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo registrar la denuncia.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al registrar denuncia.', type: 'error' });
      return false;
    }
  };

  const handleApplyChatRestriction = async (payload: {
    userId: string;
    username: string;
    userName: string;
    userRole: string;
    restrictionType: 'muted' | 'restricted' | 'blocked';
    reason: string;
    durationHours: number | null;
  }): Promise<boolean> => {
    try {
      const res = await adminFetch('/api/admin/chat/restrictions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: `Restricción de mensajería aplicada a @${payload.username}.`, type: 'success' });
        await Promise.all([fetchChatData(), refreshChatEnforcementFromServer()]);
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo aplicar la restricción.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al aplicar restricción.', type: 'error' });
      return false;
    }
  };

  const handleLiftChatRestriction = async (restrictionId: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/chat/restrictions/${encodeURIComponent(restrictionId)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatusMessage({ text: 'Restricción de mensajería levantada correctamente.', type: 'success' });
        await Promise.all([fetchChatData(), refreshChatEnforcementFromServer()]);
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo levantar la restricción.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al levantar restricción.', type: 'error' });
      return false;
    }
  };

  const handleUpdateChatIncident = async (
    incidentId: string,
    status: 'abierta' | 'en_revision' | 'resuelta',
    resolutionNote: string
  ): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/chat/incidents/${encodeURIComponent(incidentId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNote })
      });
      if (res.ok) {
        setStatusMessage({ text: 'Incidencia de chat actualizada y auditada.', type: 'success' });
        await fetchChatData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo actualizar la incidencia.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al actualizar incidencia.', type: 'error' });
      return false;
    }
  };

  // Independent module fetch & action handlers: ROLES Y PERMISOS (RBAC)
  const fetchRbacSession = async (accountIdOverride?: string) => {
    try {
      const res = await adminFetch('/api/admin/rbac/session', {}, undefined, accountIdOverride);
      if (res.ok) {
        const json = await res.json();
        setRbacSession(json);
      }
    } catch {
      // ignore transient network errors
    }
  };

  const fetchRbacData = async (accountIdOverride?: string) => {
    setIsLoadingRbac(true);
    try {
      await fetchRbacSession(accountIdOverride);
      const res = await adminFetch('/api/admin/rbac/overview', {}, undefined, accountIdOverride);
      if (res.ok) {
        const json = await res.json();
        setRbacData(json);
        setRbacDeniedMsg(null);
      } else {
        const err = await res.json().catch(() => ({}));
        setRbacData(null);
        setRbacDeniedMsg(
          err.error || 'Solo el Superadministrador puede acceder y gestionar Roles y Permisos.'
        );
      }
    } catch {
      setStatusMessage({ text: 'Error de conexión al cargar Roles y Permisos.', type: 'error' });
    } finally {
      setIsLoadingRbac(false);
    }
  };

  const handleOpenRolesPermissions = () => {
    setActiveModule('roles_permissions');
    fetchRbacData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Independent module fetch & action handlers: AÑADIR SALDO MANUAL
  const fetchManualBalanceHistory = async () => {
    setIsLoadingManualBalance(true);
    try {
      const [uRes, balRes] = await Promise.all([
        adminFetch('/api/admin/users'),
        adminFetch('/api/admin/balance/history')
      ]);
      if (uRes.ok) {
        const uData = await uRes.json();
        if (Array.isArray(uData)) setUsersList(uData);
      }
      if (balRes.ok) {
        const balJson = await balRes.json();
        if (Array.isArray(balJson.adjustments)) {
          setManualBalanceHistory(balJson.adjustments);
        }
        if (balJson.stats) {
          setManualBalanceStats({
            totalAdjustments: Number(balJson.stats.totalAdjustments) || 0,
            totalCredited: Number(balJson.stats.totalCredited) || 0,
            totalDebited: Number(balJson.stats.totalDebited) || 0
          });
        }
      }
    } catch {
      setStatusMessage({ text: 'Error de conexión al cargar el historial de saldo manual.', type: 'error' });
    } finally {
      setIsLoadingManualBalance(false);
    }
  };

  const handleOpenManualBalance = () => {
    setActiveModule('manual_balance');
    fetchManualBalanceHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Independent module fetch & action handlers: TRANSFERENCIAS DE SALDO
  const fetchTransfersHistory = async () => {
    setIsLoadingTransfers(true);
    try {
      let localTransfers: BalanceTransferRecord[] = [];
      try {
        const rawLocal = localStorage.getItem(BALANCE_TRANSFERS_STORAGE_KEY);
        if (rawLocal) {
          const parsedLocal = JSON.parse(rawLocal);
          if (Array.isArray(parsedLocal)) localTransfers = parsedLocal;
        }
      } catch {}

      if (localTransfers.length > 0) {
        await fetch('/api/admin/transfers/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transfers: localTransfers })
        }).catch(() => {});
      }

      const [uRes, trfRes] = await Promise.all([
        adminFetch('/api/admin/users'),
        adminFetch('/api/admin/transfers')
      ]);

      if (uRes.ok) {
        const uData = await uRes.json();
        if (Array.isArray(uData)) setUsersList(uData);
      }

      const serverTransfers: BalanceTransferRecord[] = trfRes.ok
        ? (await trfRes.json().then((j) => (Array.isArray(j.transfers) ? j.transfers : [])).catch(() => []))
        : [];

      const mergedMap = new Map<string, BalanceTransferRecord>();
      for (const item of [...serverTransfers, ...localTransfers]) {
        const key = String(item.id || item.referenceCode || '').trim();
        if (key && !mergedMap.has(key)) mergedMap.set(key, item);
      }
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setBalanceTransfers(merged);
    } catch {
      setStatusMessage({ text: 'Error de conexión al cargar las transferencias de saldo.', type: 'error' });
    } finally {
      setIsLoadingTransfers(false);
    }
  };

  useEffect(() => {
    const handleSync = () => {
      try {
        const rawLocal = localStorage.getItem(BALANCE_TRANSFERS_STORAGE_KEY);
        const localTransfers: BalanceTransferRecord[] = rawLocal ? JSON.parse(rawLocal) : [];
        if (!Array.isArray(localTransfers)) return;
        setBalanceTransfers((prev) => {
          const mergedMap = new Map<string, BalanceTransferRecord>();
          for (const item of [...localTransfers, ...prev]) {
            const key = String(item.id || item.referenceCode || '').trim();
            if (key && !mergedMap.has(key)) mergedMap.set(key, item);
          }
          return Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      } catch {}
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === BALANCE_TRANSFERS_STORAGE_KEY) handleSync();
    };
    window.addEventListener(BALANCE_TRANSFERS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(BALANCE_TRANSFERS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleOpenTransfers = () => {
    setActiveModule('transfers');
    fetchTransfersHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSecurity = () => {
    setActiveModule('security');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyManualBalance = async (payload: {
    userId: string;
    operation: 'add' | 'subtract' | 'set';
    amount: number;
    reason: string;
    reference?: string;
  }): Promise<{ ok: boolean; error?: string; newBalance?: number }> => {
    try {
      const res = await adminFetch(`/api/admin/users/${encodeURIComponent(payload.userId)}/balance`, {
        method: 'POST',
        body: JSON.stringify({
          operation: payload.operation,
          amount: payload.amount,
          reason: payload.reason,
          reference: payload.reference
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = json.error || 'No se pudo actualizar el saldo del usuario.';
        setStatusMessage({ text: errMsg, type: 'error' });
        return { ok: false, error: errMsg };
      }

      if (json.user) {
        setUsersList((prev) =>
          prev.map((u) => (u.id === json.user.id ? { ...u, balance: json.user.balance } : u))
        );
      }

      if (Array.isArray(json.adjustments)) {
        setManualBalanceHistory(json.adjustments);
      } else if (json.adjustment) {
        setManualBalanceHistory((prev) => [json.adjustment, ...prev]);
      }

      if (json.stats && typeof json.stats === 'object') {
        setManualBalanceStats({
          totalAdjustments: Number(json.stats.totalAdjustments || 0),
          totalCredited: Number(json.stats.totalCredited || 0),
          totalDebited: Number(json.stats.totalDebited || 0)
        });
      } else if (json.adjustment) {
        setManualBalanceStats((prev) => ({
          totalAdjustments: prev.totalAdjustments + 1,
          totalCredited:
            json.adjustment.delta > 0
              ? Number((prev.totalCredited + json.adjustment.delta).toFixed(2))
              : prev.totalCredited,
          totalDebited:
            json.adjustment.delta < 0
              ? Number((prev.totalDebited + Math.abs(json.adjustment.delta)).toFixed(2))
              : prev.totalDebited
        }));
      }

      if (json.user && json.adjustment) {
        broadcastAdminBalanceUpdate({
          userId: json.user.id,
          username: json.user.username,
          email: json.user.email,
          name: json.user.name,
          newBalance: Number(json.user.balance),
          delta: Number(json.adjustment.delta),
          reason: json.adjustment.reason
        });

        if (onManualBalanceUpdated) {
          onManualBalanceUpdated({
            userId: json.user.id,
            username: json.user.username,
            email: json.user.email,
            name: json.user.name,
            newBalance: Number(json.user.balance),
            delta: Number(json.adjustment.delta),
            reason: json.adjustment.reason
          });
        }
      }

      setStatusMessage({
        text: `Saldo de ${json.user?.name || 'usuario'} actualizado correctamente y registrado en auditoría.`,
        type: 'success'
      });

      const aRes = await adminFetch('/api/admin/audit-logs');
      if (aRes.ok) {
        setAuditLogsList(await aRes.json());
      }

      return { ok: true, newBalance: json.user?.balance };
    } catch {
      const errMsg = 'Error de conexión al aplicar el ajuste de saldo.';
      setStatusMessage({ text: errMsg, type: 'error' });
      return { ok: false, error: errMsg };
    }
  };

  const handleSwitchActiveAdmin = async (accountId: string) => {
    const selected = rbacSession?.accountsSummary?.find((a) => a.id === accountId);
    setActiveAdminAccountId(accountId);
    if (selected) {
      setOperatorRole(selected.roleSlug === 'moderator' ? 'moderator' : 'admin');
      setStatusMessage({
        text: `Sesión administrativa activa cambiada a ${selected.name} (${selected.roleName}).`,
        type: 'info'
      });
    }
    await adminFetch(
      '/api/admin/rbac/access-log',
      {
        method: 'POST',
        body: JSON.stringify({
          module: 'roles_permissions',
          action: 'Cambio de sesión administrativa activa'
        })
      },
      undefined,
      accountId
    ).catch(() => {});
  };

  const handleCreateAdminAccount = async (payload: {
    name: string;
    username: string;
    email: string;
    roleId: string;
    notes?: string;
    active?: boolean;
  }): Promise<boolean> => {
    try {
      const res = await adminFetch('/api/admin/rbac/admins', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: `Administrador "${payload.name}" creado y registrado en auditoría.`, type: 'success' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo crear el administrador.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al crear el administrador.', type: 'error' });
      return false;
    }
  };

  const handleUpdateAdminAccount = async (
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
  ): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/rbac/admins/${encodeURIComponent(adminId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: 'Permisos y estado de cuenta administrativa actualizados con éxito.', type: 'success' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo actualizar la cuenta administrativa.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al actualizar la cuenta administrativa.', type: 'error' });
      return false;
    }
  };

  const handleDeleteAdminAccount = async (adminId: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/rbac/admins/${encodeURIComponent(adminId)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatusMessage({ text: 'Cuenta administrativa eliminada y registrada en el historial de seguridad.', type: 'info' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo eliminar la cuenta administrativa.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al eliminar el administrador.', type: 'error' });
      return false;
    }
  };

  const handleCreateRole = async (payload: {
    name: string;
    description: string;
    accentColor: 'rose' | 'indigo' | 'emerald' | 'amber' | 'slate';
    permissions: AdminPermissionMatrix;
  }): Promise<boolean> => {
    try {
      const res = await adminFetch('/api/admin/rbac/roles', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: `Rol "${payload.name}" creado correctamente.`, type: 'success' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo crear el rol.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al crear el rol.', type: 'error' });
      return false;
    }
  };

  const handleUpdateRole = async (
    roleId: string,
    payload: {
      name?: string;
      description?: string;
      permissions?: AdminPermissionMatrix;
    }
  ): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/rbac/roles/${encodeURIComponent(roleId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: 'Matriz de permisos del rol guardada y auditada.', type: 'success' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo actualizar el rol.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al actualizar el rol.', type: 'error' });
      return false;
    }
  };

  const handleDeleteRole = async (roleId: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/rbac/roles/${encodeURIComponent(roleId)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatusMessage({ text: 'Rol personalizado eliminado correctamente.', type: 'info' });
        await fetchRbacData();
        const aRes = await adminFetch('/api/admin/audit-logs');
        if (aRes.ok) setAuditLogsList(await aRes.json());
        return true;
      }
      const err = await res.json().catch(() => ({}));
      setStatusMessage({ text: err.error || 'No se pudo eliminar el rol.', type: 'error' });
      return false;
    } catch {
      setStatusMessage({ text: 'Error de conexión al eliminar el rol.', type: 'error' });
      return false;
    }
  };

  const roundHistoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allRoundHistory) {
      counts[item.sessionId] = (counts[item.sessionId] || 0) + 1;
    }
    return counts;
  }, [allRoundHistory]);

  const roundHistoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const item of allRoundHistory) {
      totals[item.sessionId] = (totals[item.sessionId] || 0) + (Number(item.totalPool) || 0);
    }
    return totals;
  }, [allRoundHistory]);

  const registeredModelsSummary = useMemo(() => {
    const normalize = (v?: string) => (v || '').trim().toLowerCase().replace(/^@/, '');
    const seen = new Set<string>();
    let verifiedCount = 0;
    let liveCount = 0;

    for (const m of initialModels) {
      const key = normalize(m.username) || m.id;
      if (seen.has(key)) continue;
      seen.add(key);
      if (m.verified) verifiedCount++;
      if (m.isCastingLive || m.isOnline) liveCount++;
    }

    for (const u of usersList) {
      if (u.role !== 'model') continue;
      const key = normalize(u.username) || u.id;
      if (seen.has(key)) continue;
      seen.add(key);
      if (u.verified) verifiedCount++;
    }

    return {
      total: seen.size,
      verifiedCount,
      liveCount,
    };
  }, [initialModels, usersList]);

  const handleOpenRoundHistory = async (session: RoundSessionSummary) => {
    setSelectedRoundForHistory(session);
    const cached = allRoundHistory
      .filter((item) => item.sessionId === session.id)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    setSelectedRoundHistoryItems(cached);
    setIsLoadingRoundHistory(true);
    try {
      const res = await adminFetch(`/api/admin/sessions/${session.id}/history`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.history)) {
          setSelectedRoundHistoryItems(data.history);
          setAllRoundHistory((prev) => {
            const others = prev.filter((item) => item.sessionId !== session.id);
            return [...data.history, ...others];
          });
        }
      }
    } catch (err) {
      console.error('Error loading round history:', err);
    } finally {
      setIsLoadingRoundHistory(false);
    }
  };

  const fetchVotesRegistry = async () => {
    setIsLoadingVotesRegistry(true);
    try {
      await pushAllLocalCastingVotesToServer();
      const res = await adminFetch('/api/admin/votes');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.users)) {
          setVotesRegistryUsers(data.users);
          setVotesRegistryTotal(Number(data.totalVotes) || 0);
        }
      }
    } catch (err) {
      console.error('Error loading votes registry:', err);
    } finally {
      setIsLoadingVotesRegistry(false);
    }
  };

  useEffect(() => {
    const handleLiveVotesSync = () => {
      fetchVotesRegistry();
    };
    const handleStorageVotesSync = (ev: StorageEvent) => {
      if (
        ev.key === 'ff_synced_casting_votes_v1' ||
        ev.key === 'coll_casting_live_likes_map' ||
        ev.key === 'coll_hero_video_liked' ||
        ev.key === 'ff_hero_live_likes_count' ||
        ev.key === 'ff_live_channels_likes_map'
      ) {
        fetchVotesRegistry();
      }
    };
    window.addEventListener(CASTING_VOTES_SYNC_EVENT, handleLiveVotesSync);
    window.addEventListener('ranking_likes_updated', handleLiveVotesSync);
    window.addEventListener('storage', handleStorageVotesSync);
    return () => {
      window.removeEventListener(CASTING_VOTES_SYNC_EVENT, handleLiveVotesSync);
      window.removeEventListener('ranking_likes_updated', handleLiveVotesSync);
      window.removeEventListener('storage', handleStorageVotesSync);
    };
  }, []);

  const handleOpenVotesRegistry = () => {
    setActiveModule('votes');
    fetchVotesRegistry();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchUsersHistory = async () => {
    setIsLoadingUsersHistory(true);
    try {
      await syncAllAppUsersToServer({ models: initialModels, currentUser, dispatchEvent: false });
      const [res, uRes] = await Promise.all([
        adminFetch('/api/admin/users-history'),
        adminFetch('/api/admin/users')
      ]);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.users)) {
          setUsersHistoryData(data);
        }
      }
      if (uRes.ok) {
        const uData = await uRes.json();
        if (Array.isArray(uData)) {
          setUsersList(uData);
        }
      }
    } catch (err) {
      console.error('Error loading users history:', err);
    } finally {
      setIsLoadingUsersHistory(false);
    }
  };

  useEffect(() => {
    const handleUsersSync = () => {
      fetchUsersHistory();
    };
    const handleUsersStorageSync = (ev: StorageEvent) => {
      if (ev.key === 'coll_registered_users' || ev.key === 'coll_models' || ev.key === 'coll_userProfile') {
        fetchUsersHistory();
      }
      if (ev.key === BALANCE_SYNC_STORAGE_KEY && ev.newValue) {
        try {
          const payload = JSON.parse(ev.newValue) as BalanceSyncBroadcastPayload;
          if (payload && typeof payload.newBalance === 'number') {
            setUsersList((prev) =>
              prev.map((u) =>
                isSameUserAccount(u, { id: payload.userId, username: payload.username, email: payload.email })
                  ? { ...u, balance: payload.newBalance }
                  : u
              )
            );
            fetchManualBalanceHistory();
          }
        } catch {}
      }
    };
    const handleLiveBalanceSync = (ev: Event) => {
      const detail = (ev as CustomEvent<BalanceSyncBroadcastPayload>).detail;
      if (!detail || typeof detail.newBalance !== 'number') return;
      setUsersList((prev) =>
        prev.map((u) =>
          isSameUserAccount(u, { id: detail.userId, username: detail.username, email: detail.email })
            ? { ...u, balance: detail.newBalance }
            : u
        )
      );
    };
    window.addEventListener(REGISTERED_USERS_SYNC_EVENT, handleUsersSync);
    window.addEventListener(BALANCE_SYNC_EVENT, handleLiveBalanceSync);
    window.addEventListener('storage', handleUsersStorageSync);
    return () => {
      window.removeEventListener(REGISTERED_USERS_SYNC_EVENT, handleUsersSync);
      window.removeEventListener(BALANCE_SYNC_EVENT, handleLiveBalanceSync);
      window.removeEventListener('storage', handleUsersStorageSync);
    };
  }, []);

  const handleOpenUsersHistory = () => {
    setActiveModule('users_history');
    fetchUsersHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRegisteredModels = () => {
    setActiveModule('models_registered');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSuspendUserWithDates = async (payload: {
    userId: string;
    status: 'suspended' | 'active';
    suspendedAt?: string | null;
    suspendedUntil?: string | null;
    reason?: string;
  }): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/users/${payload.userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: payload.status,
          suspendedAt: payload.suspendedAt ?? null,
          suspendedUntil: payload.suspendedUntil ?? null,
          reason: payload.reason || ''
        })
      });
      if (res.ok) {
        const result = await res.json();
        setUsersList(prev => prev.map(u => u.id === payload.userId ? result.user : u));
        await fetchUsersHistory();
        const untilInfo =
          payload.status === 'suspended' && payload.suspendedUntil
            ? ` hasta el ${new Date(payload.suspendedUntil).toLocaleString('es-ES')}`
            : payload.status === 'suspended'
            ? ' de forma indefinida'
            : '';
        setStatusMessage({
          text:
            payload.status === 'suspended'
              ? `Usuario @${result.user.username} suspendido${untilInfo}.`
              : `Usuario @${result.user.username} reactivado correctamente.`,
          type: payload.status === 'suspended' ? 'info' : 'success'
        });
        setRefreshKey(k => k + 1);
        return true;
      } else {
        const errData = await res.json().catch(() => ({}));
        setStatusMessage({ text: errData.error || 'No se pudo actualizar el estado del usuario.', type: 'error' });
        return false;
      }
    } catch {
      setStatusMessage({ text: 'Error de conexión al actualizar la suspensión del usuario.', type: 'error' });
      return false;
    }
  };

  const handleDeleteRegisteredUser = async (userId: string): Promise<boolean> => {
    try {
      const res = await adminFetch(`/api/admin/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const result = await res.json();
        setUsersList(prev => prev.filter(u => u.id !== userId));
        await fetchUsersHistory();
        setStatusMessage({
          text: `Usuario @${result.user?.username || userId} eliminado permanentemente.`,
          type: 'info'
        });
        setRefreshKey(k => k + 1);
        return true;
      } else {
        const errData = await res.json().catch(() => ({}));
        setStatusMessage({ text: errData.error || 'No se pudo eliminar el usuario.', type: 'error' });
        return false;
      }
    } catch {
      setStatusMessage({ text: 'Error de conexión al eliminar el usuario.', type: 'error' });
      return false;
    }
  };

  // Toast status auto-dismiss
  useEffect(() => {
    if (statusMessage) {
      const timer = setTimeout(() => setStatusMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [statusMessage]);

  // Handler: Suspend or Reactivate user with server audit
  const handleConfirmUserStatusChange = async () => {
    if (!selectedUserForAction) return;
    const { user, action } = selectedUserForAction;
    const newStatus = action === 'suspend' ? 'suspended' : 'active';

    try {
      const res = await adminFetch(`/api/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          reason: actionReason || (action === 'suspend' ? 'Suspensión administrativa por infracción de normas' : 'Reactivación tras revisión de apelación')
        })
      });

      if (res.ok) {
        const result = await res.json();
        setUsersList(prev => prev.map(u => u.id === user.id ? result.user : u));
        setStatusMessage({
          text: `Usuario @${user.username} ha sido ${newStatus === 'suspended' ? 'suspendido' : 'reactivado'} con éxito. Acción registrada en auditoría.`,
          type: newStatus === 'suspended' ? 'info' : 'success'
        });
        setSelectedUserForAction(null);
        setActionReason('');
        setRefreshKey(k => k + 1);
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || 'No se pudo actualizar el usuario.'}`);
      }
    } catch (e) {
      alert('Error de conexión al servidor administrativo.');
    }
  };

  // Handler: Edit user fields
  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit) return;

    try {
      const res = await adminFetch(`/api/admin/users/${selectedUserForEdit.id}`, {
        method: 'PUT',
        body: JSON.stringify(selectedUserForEdit)
      });

      if (res.ok) {
        const result = await res.json();
        setUsersList(prev => prev.map(u => u.id === selectedUserForEdit.id ? result.user : u));
        setStatusMessage({ text: `Perfil de @${selectedUserForEdit.username} actualizado correctamente.`, type: 'success' });
        setSelectedUserForEdit(null);
        setRefreshKey(k => k + 1);
      } else {
        alert('Error al actualizar datos del usuario.');
      }
    } catch (e) {
      alert('Error de red al actualizar usuario.');
    }
  };

  // Handler: Change Project Status (Approve / Reject)
  const handleConfirmProjectStatus = async () => {
    if (!projectActionModal) return;
    const { project, action } = projectActionModal;

    try {
      if (action === 'delete') {
        const res = await adminFetch(`/api/admin/projects/${project.id}`, { method: 'DELETE' });
        if (res.ok) {
          setProjectsList(prev => prev.filter(p => p.id !== project.id));
          setStatusMessage({ text: `Proyecto "${project.title}" retirado permanentemente.`, type: 'info' });
          setProjectActionModal(null);
          setRefreshKey(k => k + 1);
        }
        return;
      }

      const targetStatus = action === 'approve' ? 'active' : 'rejected';
      const res = await adminFetch(`/api/admin/projects/${project.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: targetStatus,
          reason: projectRejectionReason
        })
      });

      if (res.ok) {
        const result = await res.json();
        setProjectsList(prev => prev.map(p => p.id === project.id ? result.project : p));
        setStatusMessage({
          text: `Proyecto "${project.title}" marcado como ${targetStatus === 'active' ? 'APROBADO & PUBLICADO' : 'RECHAZADO'}.`,
          type: targetStatus === 'active' ? 'success' : 'info'
        });
        setProjectActionModal(null);
        setProjectRejectionReason('');
        setRefreshKey(k => k + 1);
      }
    } catch (e) {
      alert('Error al actualizar el estado del proyecto.');
    }
  };

  // Handler: Create New Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/projects', {
        method: 'POST',
        body: JSON.stringify(newProjectForm)
      });
      if (res.ok) {
        const result = await res.json();
        setProjectsList(prev => [result.project, ...prev]);
        setStatusMessage({ text: `Proyecto "${newProjectForm.title}" creado con éxito.`, type: 'success' });
        setShowCreateProjectModal(false);
        setNewProjectForm({ title: '', category: 'Casual & Lifestyle', budget: 15000, fundingGoal: 25000, objective: '', authorName: 'Ernesto V. S.' });
        setRefreshKey(k => k + 1);
      }
    } catch (e) {
      alert('Error al registrar nuevo proyecto.');
    }
  };

  // Handler: Create Broadcast Notification
  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(newNotificationForm)
      });
      if (res.ok) {
        const result = await res.json();
        setNotificationsList(prev => [result.notification, ...prev]);
        setStatusMessage({ text: 'Notificación masiva emitida con éxito a los usuarios.', type: 'success' });
        setShowCreateNotificationModal(false);
        setNewNotificationForm({ title: '', message: '', targetRole: 'all', type: 'info' });
        setRefreshKey(k => k + 1);
      }
    } catch (e) {
      alert('Error al emitir notificación.');
    }
  };

  // Handler: Delete Broadcast Notification
  const handleDeleteNotification = async (notifId: string) => {
    if (!confirm('¿Eliminar esta notificación del panel de avisos?')) return;
    try {
      const res = await adminFetch(`/api/admin/notifications/${notifId}`, { method: 'DELETE' });
      if (res.ok) {
        setNotificationsList(prev => prev.filter(n => n.id !== notifId));
        setStatusMessage({ text: 'Notificación eliminada.', type: 'info' });
      }
    } catch (e) {}
  };

  // Handler: Resolve Support Ticket
  const handleResolveTicket = async () => {
    if (!selectedTicketForResolution) return;
    try {
      const res = await adminFetch(`/api/admin/tickets/${selectedTicketForResolution.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'resuelta',
          responseNote: ticketResolutionNote || 'Incidencia resuelta satisfactoriamente por el equipo administrativo.'
        })
      });
      if (res.ok) {
        const result = await res.json();
        setTicketsList(prev => prev.map(t => t.id === selectedTicketForResolution.id ? result.ticket : t));
        setStatusMessage({ text: `Incidencia "${selectedTicketForResolution.title}" marcada como resuelta.`, type: 'success' });
        setSelectedTicketForResolution(null);
        setTicketResolutionNote('');
        setRefreshKey(k => k + 1);
      }
    } catch (e) {
      alert('Error al actualizar la incidencia.');
    }
  };

  // Handler: Save General Platform Configuration
  const handleSavePlatformConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalCommission =
      Number(platformConfig.platformCommissionPercent || 0) +
      Number(platformConfig.modelsCommissionPercent || 0) +
      Number(platformConfig.winnersCommissionPercent || 0);
    if (Math.abs(totalCommission - 100) > 0.01) {
      setStatusMessage({
        text: `El reparto de comisiones debe sumar 100% (actualmente suma ${totalCommission.toFixed(1)}%).`,
        type: 'error'
      });
      return;
    }
    try {
      const roundFees = Array.isArray(platformConfig.roundEntryFees) && platformConfig.roundEntryFees.length > 0
        ? platformConfig.roundEntryFees
        : DEFAULT_ROUND_FEES;
      const computedMin = Math.min(...roundFees.map((r: any) => Number(r.entryFee) || 10));
      const payload = {
        ...platformConfig,
        roundEntryFees: roundFees,
        minEntryFee: computedMin
      };
      const res = await adminFetch('/api/admin/config', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setStatusMessage({ text: 'Configuración general de Fashion Finances guardada con éxito.', type: 'success' });
        setRefreshKey(k => k + 1);
      } else {
        setStatusMessage({ text: 'No se pudo guardar la configuración oficial.', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'Error de conexión al guardar configuración.', type: 'error' });
    }
  };

  // Real KPI calculations
  const totalBalanceInEscrow = useMemo(() => {
    return sessionsList.reduce((acc, s) => acc + (roundHistoryTotals[s.id] ?? 0) + (s.totalPoolGathered || 0), 0);
  }, [sessionsList, roundHistoryTotals]);

  const totalCommissions = useMemo(() => {
    return sessionsList.reduce((acc, s) => {
      const totalForType = (roundHistoryTotals[s.id] ?? 0) + (s.totalPoolGathered || 0);
      return acc + totalForType * 0.10;
    }, 0);
  }, [sessionsList, roundHistoryTotals]);

  const totalVotesAcrossAll = useMemo(() => {
    return projectsList.reduce((acc, p) => acc + (p.votesReceived || 0), 0);
  }, [projectsList]);

  return (
    <div className="min-h-screen bg-[#FFF9FB] text-slate-900 font-sans flex flex-col antialiased select-none" id="admin-portal-suite">
      
      {/* 👑 TOP HEADER BAR - FASHION FINANCES ADMIN SUITE */}
      <header className="bg-white border-b border-pink-100/90 py-3 px-4 sm:px-6 sticky top-0 z-[120] shadow-xs">
        <div className="max-w-[1780px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Brand & Badge */}
          <div className="flex items-center gap-3.5 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-3">
              <div className="relative">
                <FashionsFinanceLogo mode="light" className="w-9 h-9" />
                <span className="absolute -bottom-1 -right-1 bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white p-0.5 rounded-full shadow-xs">
                  <ShieldCheck className="w-3 h-3" />
                </span>
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <h1 className="font-extrabold text-base sm:text-lg text-slate-950 tracking-tight leading-tight">
                    Fashion Finances
                  </h1>
                </div>
                <p className="text-[10.5px] text-slate-400 font-medium">
                  Supervisión de Inversiones, Rondas de Financiación, Modelos y Auditoría
                </p>
              </div>
            </div>

            {/* Quick exit to app on mobile */}
            <button
              onClick={onExitAdmin}
              className="md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver</span>
            </button>
          </div>

          {/* Quick Actions & Admin Profile */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <LanguageTranslatorDropdown compact />
            
            {/* Live refresh */}
            <button
              type="button"
              onClick={() => setRefreshKey(k => k + 1)}
              className="p-2 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="Sincronizar datos reales del servidor"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoading ? 'animate-spin text-[#fe2c55]' : ''}`} />
              <span className="hidden xl:inline">Sincronizar</span>
            </button>

            {/* Incident Alert Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActiveModule('content')}
                className="p-2 rounded-xl border border-pink-200 bg-pink-50/50 hover:bg-pink-100 text-rose-600 transition cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                title="Incidencias pendientes"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                <span>{ticketsList.filter(t => t.status !== 'resuelta').length}</span>
              </button>
            </div>

            {/* Admin identity pill & Active RBAC Role Switcher */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
              <img
                src={
                  rbacSession?.activeAccount?.avatar ||
                  currentUser.avatar ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
                }
                alt={rbacSession?.activeAccount?.name || currentUser.name}
                className="w-7 h-7 rounded-lg object-cover border border-slate-200"
              />
              <div className="text-left hidden sm:block">
                <span className="text-[9px] uppercase font-mono font-black text-rose-600 block leading-tight">
                  {(rbacSession?.activeAccount?.roleName || 'SUPERADMINISTRADOR').toUpperCase()}
                </span>
                {rbacSession?.accountsSummary && rbacSession.accountsSummary.length > 1 ? (
                  <select
                    aria-label="Seleccionar cuenta administrativa activa"
                    value={activeAdminAccountId}
                    onChange={(e) => handleSwitchActiveAdmin(e.target.value)}
                    className="text-xs text-slate-900 font-bold bg-transparent focus:outline-none cursor-pointer pr-1 max-w-[175px] truncate"
                    title="Cambiar perfil administrativo activo para validar permisos en tiempo real"
                  >
                    {rbacSession.accountsSummary.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} · {acc.roleName}{!acc.active ? ' (Inactivo)' : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <strong className="text-xs text-slate-900 font-bold block leading-tight">
                    {rbacSession?.activeAccount?.name || currentUser.name}
                  </strong>
                )}
              </div>
            </div>

            {/* Back to App button */}
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-850 text-white font-bold text-xs tracking-wide transition shadow-sm hover:shadow-md cursor-pointer active:scale-95"
              id="btn-admin-exit-to-app"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-rose-400" />
              <span>Volver a la App</span>
            </button>
          </div>

        </div>
      </header>

      {/* STATUS TOAST NOTIFICATION */}
      {statusMessage && (
        <div className={`fixed top-18 right-6 z-[200] max-w-md p-4 rounded-2xl shadow-xl flex items-start gap-3 animate-fade-in border ${
          statusMessage.type === 'success' 
            ? 'bg-slate-900 border-emerald-500/80 text-white' 
            : statusMessage.type === 'error'
            ? 'bg-slate-900 border-rose-500/80 text-white'
            : 'bg-slate-900 border-indigo-500/80 text-white'
        }`}>
          <div className="pt-0.5">
            {statusMessage.type === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-400" /> : <Info className="w-5 h-5 text-rose-400" />}
          </div>
          <div className="flex-1 text-left text-xs font-medium leading-relaxed">
            {statusMessage.text}
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 🚀 MAIN SUITE BODY: SIDEBAR + CONTENT AREA */}
      <div className="max-w-[1780px] w-full mx-auto flex-1 flex flex-col lg:flex-row p-3 sm:p-6 gap-6 min-h-0">
        
        {/* 🧭 LEFT ADMIN NAVIGATION MENU */}
        <aside className="lg:w-68 shrink-0 flex flex-col gap-3">
          
          <div className="bg-white rounded-3xl border border-pink-100/80 p-3 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-wider px-3 py-1 block text-left">
              Módulos del Sistema
            </span>

            {/* 1. Panel Principal (Dashboard) */}
            <button
              type="button"
              onClick={() => setActiveModule('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'dashboard'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Panel Principal</span>
            </button>

            {/* 2. Gestión de Usuarios */}
            <button
              type="button"
              onClick={handleOpenUsersHistory}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'users_history' || activeModule === 'users'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Gestión de Usuarios</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeModule === 'users_history' || activeModule === 'users' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {usersList.length}
              </span>
            </button>

            {/* 2b. Gestión de Modelos */}
            <button
              type="button"
              onClick={handleOpenRegisteredModels}
              id="btn-admin-sidebar-gestion-modelos"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'models_registered'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Crown className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Gestión de Modelos</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                {registeredModelsSummary.total}
              </span>
            </button>

            {/* 3. Proyectos & Financiación */}
            <button
              type="button"
              onClick={() => setActiveModule('projects')}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'projects'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <FolderKanban className="w-4 h-4" />
                <span>Proyectos & Rondas</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeModule === 'projects' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {projectsList.length}
              </span>
            </button>

            {/* 5. Contenido & Comunicación */}
            <button
              type="button"
              onClick={() => setActiveModule('content')}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'content'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <Megaphone className="w-4 h-4" />
                <span>Contenido & Avisos</span>
              </div>
              {ticketsList.filter(t => t.status !== 'resuelta').length > 0 && (
                <span className="bg-rose-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                  {ticketsList.filter(t => t.status !== 'resuelta').length}
                </span>
              )}
            </button>

            {/* 6. Configuración General */}
            <button
              type="button"
              onClick={() => setActiveModule('config')}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'config'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Configuración</span>
            </button>

            {/* 7. Registro de Auditoría */}
            <button
              type="button"
              onClick={() => setActiveModule('audit')}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'audit'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4" />
                <span>Auditoría (Logs)</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeModule === 'audit' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {auditLogsList.length}
              </span>
            </button>

            {/* 8. The First 100 Founders */}
            <button
              type="button"
              onClick={() => setActiveModule('first100')}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'first100'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <Award className="w-4 h-4" />
                <span>The First 100</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeModule === 'first100' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {first100Data?.stats?.confirmedCount ?? 0}/100
              </span>
            </button>

            {/* 9. Registro de Votos */}
            <button
              type="button"
              onClick={handleOpenVotesRegistry}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'votes'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4" />
                <span>Registro de Votos</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                activeModule === 'votes' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {votesRegistryTotal || totalVotesAcrossAll}
              </span>
            </button>

            {/* 10. Gestión de Vídeos (Módulo Independiente) */}
            <button
              type="button"
              onClick={handleOpenVideosModule}
              id="btn-admin-sidebar-gestion-videos"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'videos'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Video className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Gestión de Vídeos</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                activeModule === 'videos' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {videosData?.stats?.total ?? 0}
              </span>
            </button>

            {/* 11. Gestión de Chat (Módulo Independiente) */}
            <button
              type="button"
              onClick={handleOpenChatModule}
              id="btn-admin-sidebar-gestion-chat"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'chat'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Gestión de Chat</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                activeModule === 'chat' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {chatData?.stats?.totalConversations ?? 0}
              </span>
            </button>

            {/* 12. Roles y Permisos (Módulo Independiente del Sistema) */}
            <button
              type="button"
              onClick={handleOpenRolesPermissions}
              id="btn-admin-sidebar-roles-permisos"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'roles_permissions'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Roles y Permisos</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                activeModule === 'roles_permissions' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {!hasModuleReadAccess('roles_permissions') ? (
                  <Lock className="w-2.5 h-2.5" />
                ) : (
                  rbacData?.stats?.activeAdmins ?? rbacSession?.accountsSummary?.filter((a) => a.active).length ?? 3
                )}
              </span>
            </button>

            {/* 13. Añadir Saldo Manual (Ajuste directo de carteras de usuarios) */}
            <button
              type="button"
              onClick={handleOpenManualBalance}
              id="btn-admin-sidebar-saldo-manual"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'manual_balance'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Wallet className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Añadir y Eliminar Saldo</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                activeModule === 'manual_balance' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {!hasModuleReadAccess('payments') ? (
                  <Lock className="w-2.5 h-2.5" />
                ) : (
                  manualBalanceStats.totalAdjustments
                )}
              </span>
            </button>

            {/* 14. Transferencias (Buscador de usuarios y auditoría de transferencias de saldo) */}
            <button
              type="button"
              onClick={handleOpenTransfers}
              id="btn-admin-sidebar-transferencias"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'transfers'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Transferencias</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                activeModule === 'transfers' ? 'bg-white/20 text-white' : 'bg-pink-50 text-rose-700'
              }`}>
                {!hasModuleReadAccess('payments') ? (
                  <Lock className="w-2.5 h-2.5" />
                ) : (
                  balanceTransfers.length
                )}
              </span>
            </button>

            {/* 15. Seguridad (Centro de Seguridad, WAF, CSRF y Bloqueos Preventivos) */}
            <button
              type="button"
              onClick={handleOpenSecurity}
              id="btn-admin-sidebar-seguridad"
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-extrabold tracking-wide transition cursor-pointer text-left ${
                activeModule === 'security'
                  ? 'bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white shadow-md shadow-rose-200/60'
                  : 'text-slate-700 hover:bg-rose-50/40 hover:text-rose-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap truncate">Seguridad</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                activeModule === 'security' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {!hasModuleReadAccess('config') ? (
                  <Lock className="w-2.5 h-2.5" />
                ) : (
                  `${getActiveSecurityPoliciesCount()}/6`
                )}
              </span>
            </button>

          </div>

          {/* Quick System Integrity Card */}
          <div className="bg-white rounded-3xl border border-pink-100/80 p-4 shadow-xs text-left space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                SEGURIDAD BACKEND
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                ONLINE
              </span>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Custodia Escrow:</span>
                <strong className="text-slate-900 font-mono">Activa (10%)</strong>
              </div>
              <div className="flex justify-between">
                <span>Restricción Roles:</span>
                <strong className="text-slate-900 font-mono">Estricta</strong>
              </div>
              <div className="flex justify-between">
                <span>Persistencia JSON:</span>
                <strong className="text-slate-900 font-mono">Sincronizada</strong>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 leading-tight">
              Todas las operaciones críticas se auditan con firma de administrador.
            </div>
          </div>

        </aside>

        {/* 💻 MAIN CONTENT VIEWPORT */}
        <section className="flex-1 min-w-0 flex flex-col gap-6">

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 1. MÓDULO: PANEL PRINCIPAL (DASHBOARD) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'dashboard' && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-dashboard">
              
              {/* Top Banner and Filter Bar */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    PANEL DE CONTROL GENERAL
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    Métricas Globales de Fashion Finances
                  </h2>
                  <p className="text-xs text-slate-500 max-w-2xl mt-0.5 leading-relaxed">
                    Visualización en tiempo real de usuarios registrados, proyectos de moda en pasarela, estado de las rondas de financiación y fondos en custodia contractual.
                  </p>
                </div>

                {/* Filter buttons */}
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 p-1.5 rounded-2xl">
                  <span className="text-[10px] text-slate-500 font-bold px-2 uppercase font-mono">Filtro:</span>
                  <button
                    type="button"
                    onClick={() => setDateFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      dateFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Histórico Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateFilter('30days')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      dateFilter === '30days' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Este Mes
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateFilter('7days')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      dateFilter === '7days' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Últimos 7 Días
                  </button>
                </div>
              </div>

              {/* 8 Primary Real KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Usuarios */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={handleOpenUsersHistory}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenUsersHistory();
                    }
                  }}
                  title="Abrir buscador de usuarios, historial individual y gráfica global"
                  id="card-admin-usuarios-registrados"
                  className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-[#f472b6] hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-pink-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 group-hover:text-[#9d174d] font-mono tracking-wider transition-colors">
                      USUARIOS REGISTRADOS
                    </span>
                    <span className="p-2 rounded-xl bg-pink-50 text-rose-500 group-hover:bg-[#FCE7F3] transition-colors">
                      <Users className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {usersList.length}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-emerald-600">● {usersList.filter(u => u.status === 'active').length} Activos</span>
                      <span>•</span>
                      <span className="text-rose-600">● {usersList.filter(u => u.status === 'suspended').length} Suspendidos</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Nuevos esta semana:</span>
                    <strong className="text-slate-800 font-mono">+{usersList.filter(u => Date.now() - new Date(u.registeredAt).getTime() < 7 * 86400000).length}</strong>
                  </div>
                </div>

                {/* 2. Modelos Registrados */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={handleOpenRegisteredModels}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenRegisteredModels();
                    }
                  }}
                  title="Abrir directorio de Modelos Registrados, detalles individuales y gráfica de registros"
                  id="card-admin-modelos-registrados"
                  className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-[#f472b6] hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-pink-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 group-hover:text-[#9d174d] font-mono tracking-wider transition-colors">
                      MODELOS REGISTRADOS
                    </span>
                    <span className="p-2 rounded-xl bg-pink-50 text-pink-600 group-hover:bg-[#FCE7F3] transition-colors">
                      <Crown className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {registeredModelsSummary.total}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-emerald-600">● {registeredModelsSummary.verifiedCount} Verificados</span>
                      <span>•</span>
                      <span className="text-pink-600">● {registeredModelsSummary.liveCount} En Vivo</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Detalles e historial:</span>
                    <strong className="text-[#be185d] font-mono group-hover:underline">Ver gráfica →</strong>
                  </div>
                </div>

                {/* 3. Proyectos */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActiveModule('projects');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveModule('projects');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  title="Abrir gestión de Proyectos y Rondas"
                  id="card-admin-proyectos-propuestas"
                  className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-[#f472b6] hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-pink-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 group-hover:text-[#9d174d] font-mono tracking-wider transition-colors">
                      PROYECTOS Y RONDAS
                    </span>
                    <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-[#FCE7F3] group-hover:text-[#be185d] transition-colors">
                      <FolderKanban className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {projectsList.length}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-emerald-600">● {projectsList.filter(p => p.status === 'active').length} Aprobados</span>
                      <span>•</span>
                      <span className="text-amber-600">● {projectsList.filter(p => p.status === 'pending').length} En Revisión</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Rechazados:</span>
                    <strong className="text-rose-600 font-mono">{projectsList.filter(p => p.status === 'rejected').length}</strong>
                  </div>
                </div>

                {/* 3. Rondas de Financiación */}
                <div className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-pink-300 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                      RONDAS ACTIVAS
                    </span>
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                      <Award className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {sessionsList.filter(s => s.status === 'active').length} / {sessionsList.length}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-indigo-600">● {sessionsList.filter(s => s.votingPhaseActive).length} En Votación (10 min)</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Rondas programadas:</span>
                    <strong className="text-slate-800 font-mono">{sessionsList.filter(s => s.status === 'scheduled').length}</strong>
                  </div>
                </div>

                {/* 4. Registro de Votos */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={handleOpenVotesRegistry}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenVotesRegistry();
                    }
                  }}
                  title="Abrir Registro de Votos y gráfica temporal por usuario"
                  id="card-admin-registro-de-votos"
                  className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-[#f472b6] hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-pink-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 group-hover:text-[#9d174d] font-mono tracking-wider transition-colors">
                      REGISTRO DE VOTOS
                    </span>
                    <span className="p-2 rounded-xl bg-rose-50 text-rose-600 group-hover:bg-[#FCE7F3] transition-colors">
                      <Heart className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {totalVotesAcrossAll}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-emerald-600 font-mono">100% Sin colusión verificada</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
                    <span>Promedio por proyecto:</span>
                    <strong className="text-slate-800 font-mono">{(totalVotesAcrossAll / (projectsList.length || 1)).toFixed(1)}</strong>
                  </div>
                </div>

                {/* 6. Fondos en Custodia Escrow */}
                <div className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-pink-300 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                      CUSTODIA ESCROW
                    </span>
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <DollarSign className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {totalBalanceInEscrow.toLocaleString()}€
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-emerald-700 font-mono">Retención segura hasta votación</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Garantía:</span>
                    <strong className="text-slate-800 font-mono">100% Saldo Backoffice</strong>
                  </div>
                </div>

                {/* 7. Comisiones Ganadas (10%) */}
                <div className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-pink-300 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                      COMISIONES FASHION FINANCES
                    </span>
                    <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
                      <TrendingUp className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {totalCommissions.toLocaleString('es-ES')}€
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-purple-700 font-mono">10.0% fijado en contrato</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Liquidación:</span>
                    <strong className="text-slate-800 font-mono">Instantánea al cierre</strong>
                  </div>
                </div>

                {/* 8. Incidencias & Soporte */}
                <div className="bg-white rounded-3xl border border-pink-100/80 p-5 shadow-xs space-y-3 relative overflow-hidden group hover:border-pink-300 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-400 font-mono tracking-wider">
                      INCIDENCIAS Y REPORTES
                    </span>
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                      <AlertTriangle className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-950 font-mono">
                      {ticketsList.filter(t => t.status !== 'resuelta').length}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                      <span className="text-amber-600 font-mono">Pendientes de resolución</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                    <span>Resueltas históricas:</span>
                    <strong className="text-emerald-600 font-mono">{ticketsList.filter(t => t.status === 'resuelta').length}</strong>
                  </div>
                </div>

              </div>

              {/* Activity Feed Widget */}
              <div className="grid grid-cols-1 gap-6">
                <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4 flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-extrabold text-slate-950 uppercase tracking-wide font-display">
                      Actividad Administrativa Reciente
                    </h3>
                    <button
                      onClick={() => setActiveModule('audit')}
                      className="text-xs text-rose-600 hover:underline font-bold cursor-pointer"
                    >
                      Ver todo
                    </button>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
                    {auditLogsList.slice(0, 6).map((log) => (
                      <div key={log.id} className="p-2.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-1 text-left text-xs">
                        <div className="flex items-center justify-between">
                          <strong className="text-slate-900 font-bold">{log.action}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-tight">
                          {log.details}
                        </p>
                        <div className="text-[9.5px] text-slate-400 font-mono">
                          Por: <strong className="text-slate-700">{log.adminUser}</strong> • Módulo: {log.module}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 2. MÓDULO: GESTIÓN DE USUARIOS */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'users' && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-users">
              
              {/* Header & Controls */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                    CONTROL DE IDENTIDADES Y PERMISOS
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    Gestión Integral de Usuarios ({usersList.length})
                  </h2>
                  <p className="text-xs text-slate-500 max-w-xl mt-0.5 leading-relaxed">
                    Búsqueda, auditoría de balances, edición de campos de perfil, asignación de roles y suspensión / reactivación segura de cuentas.
                  </p>
                </div>

                {/* Filter and search controls */}
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, @username o email..."
                      value={globalSearch}
                      onChange={(e) => setGlobalSearch(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-rose-500 font-sans"
                    />
                  </div>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
                  >
                    <option value="all">Todos los Roles</option>
                    <option value="admin">Administrador</option>
                    <option value="investor">Inversor</option>
                    <option value="model">Modelo</option>
                    <option value="visitor">Visitante</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
                  >
                    <option value="all">Todos los Estados</option>
                    <option value="active">Activo</option>
                    <option value="suspended">Suspendido</option>
                  </select>
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 font-mono text-[10px] uppercase font-bold text-slate-500">
                        <th className="py-3.5 px-4">Usuario</th>
                        <th className="py-3.5 px-4">Email</th>
                        <th className="py-3.5 px-4">Rol</th>
                        <th className="py-3.5 px-4">Estado</th>
                        <th className="py-3.5 px-4">Saldo Backoffice</th>
                        <th className="py-3.5 px-4">Registro</th>
                        <th className="py-3.5 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {usersList
                        .filter(u => {
                          if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
                          if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;
                          if (globalSearch) {
                            const q = globalSearch.toLowerCase();
                            return u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || (u.email && u.email.toLowerCase().includes(q));
                          }
                          return true;
                        })
                        .map(user => (
                          <tr key={user.id} className="hover:bg-rose-50/20 transition group">
                            
                            {/* User & Avatar */}
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}
                                  alt={user.name}
                                  className="w-8 h-8 rounded-xl object-cover border border-slate-200"
                                />
                                <div>
                                  <strong className="text-slate-900 font-bold block">{user.name}</strong>
                                  <span className="text-[10px] text-slate-400 font-mono">@{user.username}</span>
                                </div>
                              </div>
                            </td>

                            {/* Email */}
                            <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                              {user.email || 'No especificado'}
                            </td>

                            {/* Role Badge */}
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase font-mono tracking-wider ${
                                user.role === 'admin' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                user.role === 'model' ? 'bg-pink-100 text-pink-700 border border-pink-200' :
                                user.role === 'investor' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {user.role}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                user.status === 'active' 
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                {user.status === 'active' ? 'Activo' : 'Suspendido'}
                              </span>
                            </td>

                            {/* Balance */}
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">
                              {(user.balance || 0).toFixed(2)}€
                            </td>

                            {/* Registered date */}
                            <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                              {new Date(user.registeredAt).toLocaleDateString()}
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Edit */}
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserForEdit({ ...user })}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                                  title="Editar perfil"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                {/* Suspend / Reactivate */}
                                {user.status === 'active' ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedUserForAction({ user, action: 'suspend' })}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                                    title="Suspender cuenta"
                                  >
                                    <UserX className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedUserForAction({ user, action: 'reactivate' })}
                                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 transition cursor-pointer"
                                    title="Reactivar cuenta"
                                  >
                                    <UserCheck className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>

                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 3. MÓDULO: GESTIÓN DE PROYECTOS & FINANCIACIÓN */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'projects' && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-projects">
              
              {/* Header and New Project trigger */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                    SUPERVISIÓN DE PROPUESTAS & RONDAS
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    Gestión Integral de Proyectos y Financiación
                  </h2>
                  <p className="text-xs text-slate-500 max-w-xl mt-0.5 leading-relaxed">
                    Aprobación y publicación de propuestas de moda, revisión de objetivos presupuestarios, control de rondas y distribución de comisiones según las reglas oficiales de Fashion Finances.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateProjectModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-[#fe2c55] hover:brightness-105 text-white font-bold text-xs tracking-wide transition shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Registrar Nuevo Proyecto</span>
                  </button>
                </div>
              </div>

              {/* Financing Rounds Grid (6 Oficiales) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider">
                    🏛️ Rondas de Financiación Oficiales ({sessionsList.length})
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    Comisión Oficial de Plataforma: <strong>10% Escrow</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sessionsList.map((session) => {
                    const celebratedCount = roundHistoryCounts[session.id] ?? 0;
                    const totalRaisedForType = (roundHistoryTotals[session.id] ?? 0) + (Number(session.totalPoolGathered) || 0);
                    const totalCommissionForType = Number((totalRaisedForType * 0.10).toFixed(2));
                    return (
                      <div 
                        key={session.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenRoundHistory(session)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenRoundHistory(session);
                          }
                        }}
                        className={`group rounded-3xl border p-5 bg-[#FDE8F2] hover:bg-[#FCE0EE] shadow-xs space-y-3 relative overflow-hidden transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-[#f472b6] focus:outline-none focus:ring-2 focus:ring-pink-300 ${
                          session.votingPhaseActive ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-pink-200/90'
                        }`}
                        title={`Ver historial de rondas celebradas de ${session.title}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold font-mono text-slate-600 uppercase">
                            CUOTA: {session.entryFee.toLocaleString('es-ES')}€
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase font-mono ${
                            session.votingPhaseActive ? 'bg-indigo-600 text-white animate-pulse' :
                            session.status === 'active' ? 'bg-emerald-100/90 text-emerald-800' : 'bg-white/80 text-slate-700'
                          }`}>
                            {session.votingPhaseActive ? 'Votando (10 min)' : session.status}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-extrabold text-slate-900 tracking-tight group-hover:text-[#831843] transition-colors">
                            {session.title}
                          </h4>
                          <p className="text-xs text-slate-600 font-mono mt-0.5">
                            Participantes: <strong className="text-slate-900">{session.participantsCount}</strong> / {session.maxParticipants}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-pink-200/70 flex justify-between items-center text-xs">
                          <div>
                            <span className="text-[10px] text-slate-600 uppercase block font-mono">Bolsa Reunida:</span>
                            <strong className="text-slate-900 font-mono text-sm">{totalRaisedForType.toLocaleString('es-ES')}€</strong>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-600 uppercase block font-mono">Comisión (10%):</span>
                            <strong className="text-purple-800 font-mono text-sm">{totalCommissionForType.toLocaleString('es-ES')}€</strong>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-pink-200/70 flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#9d174d]">
                            <History className="w-3.5 h-3.5 text-[#be185d]" />
                            <span>Ver historial ({celebratedCount} {celebratedCount === 1 ? 'celebrada' : 'celebradas'})</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-pink-500 group-hover:text-[#be185d] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 5. MÓDULO: CONTENIDO Y COMUNICACIÓN */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'content' && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-content">
              
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                    CANALES, BANNERS E INCIDENCIAS
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    Contenido, Avisos y Moderación
                  </h2>
                  <p className="text-xs text-slate-500 max-w-xl mt-0.5 leading-relaxed">
                    Emisión de notificaciones push broadcast a usuarios, resolución de denuncias de contenido y gestión de avisos legales.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateNotificationModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white font-bold text-xs tracking-wide transition shadow-sm cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Emitir Notificación Masiva</span>
                </button>
              </div>

              {/* Incidencias & Denuncias Queue */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-950 uppercase tracking-wide font-display">
                    Cola de Reclamaciones, Denuncias & Soporte ({ticketsList.length})
                  </h3>
                  <span className="text-xs text-rose-600 font-bold">
                    {ticketsList.filter(t => t.status !== 'resuelta').length} Pendientes
                  </span>
                </div>

                <div className="space-y-3">
                  {ticketsList.map(ticket => (
                    <div key={ticket.id} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase font-mono ${
                            ticket.type === 'denuncia' ? 'bg-rose-100 text-rose-700' :
                            ticket.type === 'reclamacion' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {ticket.type}
                          </span>
                          <strong className="text-slate-900 text-sm font-bold">{ticket.title}</strong>
                        </div>
                        <p className="text-slate-600 leading-relaxed max-w-2xl">
                          {ticket.description}
                        </p>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Reportado por: <strong>@{ticket.reportedBy}</strong> • {new Date(ticket.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ticket.status !== 'resuelta' ? (
                          <button
                            type="button"
                            onClick={() => setSelectedTicketForResolution(ticket)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                          >
                            Resolver Incidencia
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                            <Check className="w-3.5 h-3.5" />
                            Resuelta
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Broadcast Notifications List */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-slate-950 uppercase tracking-wide font-display border-b border-slate-100 pb-3">
                  Notificaciones Emitidas a Usuarios ({notificationsList.length})
                </h3>

                <div className="space-y-3">
                  {notificationsList.map(notif => (
                    <div key={notif.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/50 flex justify-between items-start gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="bg-rose-50 text-rose-600 font-mono text-[9px] font-bold px-2 py-0.5 rounded-md uppercase">
                            Para: {notif.targetRole}
                          </span>
                          <strong className="text-slate-900 text-xs font-bold">{notif.title}</strong>
                        </div>
                        <p className="text-xs text-slate-600">{notif.message}</p>
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {new Date(notif.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotification(notif.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                        title="Eliminar notificación"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 6. MÓDULO: CONFIGURACIÓN GENERAL & SEGURIDAD */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'config' && (
            !hasModuleReadAccess('config') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3 animate-fade-in">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Configuración del Sistema</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no tiene autorización para consultar ni modificar configuraciones críticas de Fashion Finances.
                </p>
              </div>
            ) : (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-config">
              
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                  PARÁMETROS DEL SISTEMA & SEGURIDAD
                </span>
                <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                  Configuración General de Fashion Finances
                </h2>
                <p className="text-xs text-slate-500 max-w-xl mt-0.5 leading-relaxed">
                  Ajustes de marca, parámetros de rondas de inversión, custodia contractual y directivas de seguridad backend.
                </p>
              </div>

              <form onSubmit={handleSavePlatformConfig} className="space-y-6">
                
                {/* Visual Identity */}
                <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider border-b border-slate-100 pb-2">
                    Identidad & Marca
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                        Nombre de la Plataforma:
                      </label>
                      <input
                        type="text"
                        value={platformConfig.platformName}
                        onChange={(e) => setPlatformConfig({ ...platformConfig, platformName: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                        Email de Contacto Oficial:
                      </label>
                      <input
                        type="email"
                        value={platformConfig.contactEmail}
                        onChange={(e) => setPlatformConfig({ ...platformConfig, contactEmail: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                      Texto del Banner de Aviso Público:
                    </label>
                    <input
                      type="text"
                      value={platformConfig.activeAnnouncementBanner}
                      onChange={(e) => setPlatformConfig({ ...platformConfig, activeAnnouncementBanner: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                {/* Economic & Voting Rules */}
                {(() => {
                  const platformPct = Number(platformConfig.platformCommissionPercent ?? 10);
                  const modelsPct = Number(platformConfig.modelsCommissionPercent ?? 10);
                  const winnersPct = Number(platformConfig.winnersCommissionPercent ?? 80);
                  const totalDistribution = Number((platformPct + modelsPct + winnersPct).toFixed(1));
                  const isDistributionBalanced = Math.abs(totalDistribution - 100) < 0.01;
                  const configuredRoundFees: Array<{ sessionId: string; roundTitle: string; entryFee: number }> =
                    Array.isArray(platformConfig.roundEntryFees) && platformConfig.roundEntryFees.length === 6
                      ? platformConfig.roundEntryFees
                      : DEFAULT_ROUND_FEES;

                  return (
                    <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <h3 className="text-sm font-extrabold text-slate-900 uppercase font-mono tracking-wider">
                          Reglas Económicas y Rondas
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-mono font-extrabold uppercase tracking-wider border ${
                            isDistributionBalanced
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          Reparto Total: {totalDistribution}%
                        </span>
                      </div>

                      {/* 3 Commissions + Voting Duration */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                            Comisión de Plataforma (%):
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            value={platformPct}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, platformCommissionPercent: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                          />
                          <p className="text-[10px] text-slate-500">Comisión oficial de la plataforma.</p>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                            Comisión para Modelos (%):
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            value={modelsPct}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, modelsCommissionPercent: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                          />
                          <p className="text-[10px] text-slate-500">Modelos que patrocinan a los ganadores.</p>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                            Comisión Proyectos en Ronda (%):
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            value={winnersPct}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, winnersCommissionPercent: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                          />
                          <p className="text-[10px] text-slate-500">Usuarios con proyectos participantes en ronda.</p>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                            Duración de Votación (Minutos):
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={platformConfig.votingDurationMinutes}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, votingDurationMinutes: Number(e.target.value) })
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                          />
                          <p className="text-[10px] text-slate-500">Ventana de votación por ronda.</p>
                        </div>
                      </div>

                      {/* Visual Distribution & Multi-Winner Split Rule */}
                      <div className="bg-[#FFF5F8] border border-pink-200/80 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 font-mono">
                            Distribución Oficial de la Bolsa de Cada Ronda
                          </span>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-700">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                              Usuarios Proyectos en Ronda: <strong className="font-mono text-slate-950">{winnersPct}%</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-pink-400" />
                              Modelos Patrocinadores: <strong className="font-mono text-slate-950">{modelsPct}%</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                              Plataforma: <strong className="font-mono text-slate-950">{platformPct}%</strong>
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2.5 rounded-full bg-white border border-pink-200/70 overflow-hidden flex">
                          <div
                            className="h-full bg-rose-500 transition-all duration-300"
                            style={{ width: `${Math.max(0, Math.min(100, winnersPct))}%` }}
                            title={`Usuarios proyectos en ronda: ${winnersPct}%`}
                          />
                          <div
                            className="h-full bg-pink-400 transition-all duration-300"
                            style={{ width: `${Math.max(0, Math.min(100, modelsPct))}%` }}
                            title={`Modelos patrocinadores: ${modelsPct}%`}
                          />
                          <div
                            className="h-full bg-slate-800 transition-all duration-300"
                            style={{ width: `${Math.max(0, Math.min(100, platformPct))}%` }}
                            title={`Plataforma: ${platformPct}%`}
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs text-slate-700 leading-relaxed">
                          <div className="bg-white/90 border border-pink-100 rounded-xl p-3">
                            <p className="font-extrabold text-slate-900 mb-1">
                              Reparto de Comisiones ({platformPct}% / {modelsPct}% / {winnersPct}%)
                            </p>
                            <p className="text-[11px] text-slate-600">
                              De cada ronda celebrada, el <strong className="text-slate-900">{platformPct}%</strong> corresponde a la comisión de la plataforma, el <strong className="text-slate-900">{modelsPct}%</strong> a la comisión para los modelos y el <strong className="text-slate-900">{winnersPct}%</strong> a los usuarios que participaron con sus proyectos en la ronda.
                            </p>
                          </div>

                          <div className="bg-white/90 border border-pink-100 rounded-xl p-3">
                            <p className="font-extrabold text-slate-900 mb-1">
                              Regla en Caso de Varios Ganadores
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Si hay varios ganadores en una ronda, se reparte entre ellos la comisión del <strong className="text-slate-900">{winnersPct}%</strong> correspondiente a los proyectos ganadores y también se reparte la comisión del <strong className="text-slate-900">{modelsPct}%</strong> de los modelos entre todos los modelos que han patrocinado a estos usuarios ganadores.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 6 Official Round Types - Individual Minimum Entry Fees */}
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[10px] uppercase font-extrabold text-slate-700 font-mono tracking-wider block">
                            Cuotas Mínimas de Entrada por Tipo de Ronda (6 Rondas Oficiales):
                          </label>
                          <span className="text-[10px] font-mono text-slate-500">
                            Cada tipo de ronda tiene su propia cuota oficial de entrada
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {configuredRoundFees.map((roundFee, idx) => (
                            <div
                              key={roundFee.sessionId}
                              className="bg-[#FFF0F5]/80 border border-pink-200/75 rounded-2xl p-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono font-bold uppercase text-rose-700">
                                  Ronda #{idx + 1}
                                </span>
                                <span className="text-[10px] font-mono font-extrabold text-slate-800 bg-white/90 border border-pink-200/70 px-2 py-0.5 rounded-lg">
                                  Cuota: {Number(roundFee.entryFee || 0).toLocaleString('es-ES')}€
                                </span>
                              </div>

                              <p className="text-xs font-black text-slate-900 leading-snug truncate" title={roundFee.roundTitle}>
                                {roundFee.roundTitle}
                              </p>

                              <div className="relative">
                                <input
                                  type="number"
                                  min="1"
                                  value={roundFee.entryFee}
                                  onChange={(e) => {
                                    const nextValue = Math.max(1, Number(e.target.value) || 0);
                                    const updatedFees = configuredRoundFees.map((item) =>
                                      item.sessionId === roundFee.sessionId ? { ...item, entryFee: nextValue } : item
                                    );
                                    const minFee = Math.min(...updatedFees.map((r) => Number(r.entryFee) || 10));
                                    setPlatformConfig({
                                      ...platformConfig,
                                      roundEntryFees: updatedFees,
                                      minEntryFee: minFee
                                    });
                                  }}
                                  className="w-full bg-white border border-pink-200/80 rounded-xl pl-3 pr-8 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400 pointer-events-none">
                                  €
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-100">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={platformConfig.allowRegistrations}
                            onChange={(e) => setPlatformConfig({ ...platformConfig, allowRegistrations: e.target.checked })}
                            className="w-4 h-4 text-rose-600 rounded"
                          />
                          <span>Permitir nuevos registros de inversores y modelos</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={platformConfig.escrowCustodyEnabled}
                            onChange={(e) => setPlatformConfig({ ...platformConfig, escrowCustodyEnabled: e.target.checked })}
                            className="w-4 h-4 text-rose-600 rounded"
                          />
                          <span>Garantía Escrow de Saldo obligatoria en rondas</span>
                        </label>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-[#fe2c55] hover:brightness-105 text-white font-extrabold text-xs tracking-wider transition shadow-md cursor-pointer"
                  >
                    Guardar Configuración Oficial
                  </button>
                </div>

              </form>

            </div>
            )
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 7. MÓDULO: REGISTRO DE AUDITORÍA (AUDIT LOGS) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'audit' && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-audit">
              
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                    REGISTRO INMUTABLE DE EVENTOS
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    Pista de Auditoría Forense ({auditLogsList.length})
                  </h2>
                  <p className="text-xs text-slate-500 max-w-xl mt-0.5 leading-relaxed">
                    Historial exhaustivo de cada cambio administrativo, suspensiones de cuentas, aprobaciones de presupuestos y accesos al panel con firma del operador.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-mono">Filtrar Módulo:</span>
                  <select
                    value={auditModuleFilter}
                    onChange={(e) => setAuditModuleFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none"
                  >
                    <option value="all">Todos los Módulos</option>
                    <option value="usuarios">Usuarios</option>
                    <option value="proyectos">Proyectos</option>
                    <option value="financiacion">Financiación</option>
                    <option value="contenido">Contenido</option>
                    <option value="videos">Vídeos</option>
                    <option value="chat">Chat</option>
                    <option value="roles_permisos">Roles y Permisos</option>
                    <option value="configuracion">Configuración</option>
                    <option value="seguridad">Seguridad</option>
                  </select>
                </div>
              </div>

              {/* Audit Table */}
              <div className="bg-white rounded-3xl border border-pink-100/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 font-mono text-[10px] uppercase font-bold text-slate-500">
                        <th className="py-3.5 px-4">Fecha / Hora</th>
                        <th className="py-3.5 px-4">Operador</th>
                        <th className="py-3.5 px-4">Acción</th>
                        <th className="py-3.5 px-4">Módulo</th>
                        <th className="py-3.5 px-4">Detalles</th>
                        <th className="py-3.5 px-4">Severidad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogsList
                        .filter(l => auditModuleFilter === 'all' || l.module === auditModuleFilter)
                        .map(log => (
                          <tr key={log.id} className="hover:bg-rose-50/20 transition">
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900">
                              {log.adminUser}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800">
                              {log.action}
                            </td>
                            <td className="py-3 px-4">
                              <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[10px] font-mono">
                                {log.module}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-600 max-w-md text-[11px] leading-relaxed">
                              {log.details}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                                log.severity === 'critical' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                                log.severity === 'warning' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {log.severity}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {activeModule === 'first100' && first100Data && (
            <div className="space-y-6 text-left animate-fade-in" id="admin-module-first100">
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe2c55] font-mono">
                    PROGRAMA INTERNACIONAL DE FUNDADORES
                  </span>
                  <h2 className="text-2xl font-black text-slate-950 tracking-tight mt-1">
                    THE FIRST 100 — Gestión Ejecutiva ({(first100Data.config?.packagePriceEur || 100000).toLocaleString('es-ES')} €)
                  </h2>
                  <p className="text-xs text-slate-500 max-w-2xl mt-0.5 leading-relaxed">
                    Control de fechas de apertura y lanzamiento (90 días), reservas pendientes, compras confirmadas, progreso individual, insignias Founding Model, incidencias de pago y liberación de plazas.
                  </p>
                </div>
                {onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('first_100')}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  >
                    Abrir página The First 100
                  </button>
                )}
              </div>

              {/* KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Confirmadas', value: `${first100Data.stats.confirmedCount} / 100` },
                  { label: 'En reserva (RESERVED)', value: `${first100Data.stats.reservedCount}` },
                  { label: 'Disponibles', value: `${first100Data.stats.availableCount}` },
                  { label: 'Ingresos Confirmados', value: `${first100Data.stats.totalConfirmedRevenueEur.toLocaleString('es-ES')} €` },
                  { label: 'Conversión', value: `${first100Data.stats.conversionRatePercent}%` }
                ].map((k) => (
                  <div key={k.label} className="bg-white rounded-2xl border border-pink-100 p-4 shadow-xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400 font-mono block">{k.label}</span>
                    <strong className="text-xl font-black text-slate-900 font-mono mt-1 block">{k.value}</strong>
                  </div>
                ))}
              </div>

              {/* Config Form */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Fechas del Programa y Cierre
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                  <div className="md:col-span-4 min-w-0">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Apertura del programa</label>
                    <input
                      type="datetime-local"
                      value={f100OpeningDate}
                      onChange={(e) => setF100OpeningDate(e.target.value)}
                      className="w-full min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="md:col-span-5 min-w-0">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Lanzamiento Internacional</label>
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="datetime-local"
                        value={f100LaunchDate}
                        onChange={(e) => setF100LaunchDate(e.target.value)}
                        className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const base = f100OpeningDate ? new Date(f100OpeningDate) : new Date();
                          const d90 = new Date(base.getTime() + 90 * 24 * 60 * 60 * 1000);
                          setF100LaunchDate(new Date(d90.getTime() - d90.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
                        }}
                        className="pearl-pink-btn px-2.5 py-2 rounded-xl text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        +90d
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-3 min-w-0">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Estado del Programa</label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-rose-50/40 border border-rose-100 rounded-xl px-3 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={f100Closed}
                        onChange={(e) => setF100Closed(e.target.checked)}
                        className="accent-rose-600 w-4 h-4 shrink-0"
                      />
                      <span className="leading-snug">Cerrar programa manualmente</span>
                    </label>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 items-center justify-between pt-2">
                  <input
                    type="text"
                    placeholder="Motivo de cierre opcional..."
                    value={f100ClosedReason}
                    onChange={(e) => setF100ClosedReason(e.target.value)}
                    className="flex-1 min-w-[240px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await adminFetch('/api/founders/admin/config', {
                        method: 'PUT',
                        body: JSON.stringify({
                          openingDate: f100OpeningDate ? new Date(f100OpeningDate).toISOString() : undefined,
                          launchDate: f100LaunchDate ? new Date(f100LaunchDate).toISOString() : undefined,
                          programClosed: f100Closed,
                          closedReason: f100ClosedReason
                        })
                      });
                      if (res.ok) {
                        setStatusMessage({ text: 'Configuración de The First 100 actualizada.', type: 'success' });
                        setRefreshKey((k) => k + 1);
                      }
                    }}
                    className="custom-bg px-5 py-2.5 bg-[#fe2c55] hover:bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Guardar Configuración First 100
                  </button>
                </div>
              </div>

              {/* All 100 Positions Table */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                    Registro de Posiciones 001–100
                  </h3>
                  <div className="flex gap-1.5">
                    {(['ALL', 'CONFIRMED', 'RESERVED', 'AVAILABLE'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setF100Filter(st)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer border ${
                          f100Filter === st
                            ? 'custom-bg bg-[#fe2c55] text-white border-[#fe2c55]'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-mono uppercase text-slate-500">
                        <th className="py-2.5 px-3">Nº</th>
                        <th className="py-2.5 px-3">Estado</th>
                        <th className="py-2.5 px-3">Modelo</th>
                        <th className="py-2.5 px-3">Pago</th>
                        <th className="py-2.5 px-3">Preparación</th>
                        <th className="py-2.5 px-3">Insignia</th>
                        <th className="py-2.5 px-3">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {first100Data.positions
                        .filter((p) => f100Filter === 'ALL' || p.status === f100Filter)
                        .map((pos) => (
                          <tr key={pos.code} className="hover:bg-rose-50/20">
                            <td className="py-2.5 px-3 font-mono font-bold">#{pos.code}</td>
                            <td className="py-2.5 px-3">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                pos.status === 'CONFIRMED'
                                  ? 'bg-pink-100 text-rose-800'
                                  : pos.status === 'RESERVED'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}>
                                {pos.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              {pos.professionalName ? (
                                <div>
                                  <span className="font-bold text-slate-900 block">{pos.professionalName}</span>
                                  <span className="text-[10px] font-mono text-slate-400">@{pos.username}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[10px]">
                              {pos.paymentStatus || '—'}
                            </td>
                            <td className="py-2.5 px-3 font-mono">
                              {pos.status === 'CONFIRMED' ? `${pos.completionPercent ?? 0}%` : '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              {pos.status === 'CONFIRMED' ? (
                                <FoundingModelBadge founderNumber={pos.code} variant="inline" />
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex flex-wrap gap-2">
                                {pos.status === 'CONFIRMED' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await adminFetch('/api/founders/admin/badge', {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          positionCode: pos.code,
                                          badgeActive: pos.badgeActive === false
                                        })
                                      });
                                      if (res.ok) setRefreshKey((k) => k + 1);
                                    }}
                                    className="text-[10px] font-bold text-rose-700 underline bg-transparent cursor-pointer"
                                  >
                                    {pos.badgeActive === false ? 'Activar insignia' : 'Suspender'}
                                  </button>
                                )}
                                {pos.status !== 'AVAILABLE' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await adminFetch('/api/founders/admin/release-or-refund', {
                                        method: 'POST',
                                        body: JSON.stringify({
                                          positionCode: pos.code,
                                          actionType: pos.status === 'CONFIRMED' ? 'refund' : 'cancel'
                                        })
                                      });
                                      if (res.ok) {
                                        setStatusMessage({
                                          text: `Posición #${pos.code} liberada a AVAILABLE.`,
                                          type: 'info'
                                        });
                                        setRefreshKey((k) => k + 1);
                                      }
                                    }}
                                    className="text-[10px] font-bold text-slate-600 hover:text-rose-600 underline bg-transparent cursor-pointer"
                                  >
                                    {pos.status === 'CONFIRMED' ? 'Devolver & Liberar' : 'Liberar'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Incidents */}
              <div className="bg-white rounded-3xl border border-pink-100/90 p-6 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Incidencias de Pago y Reservas ({first100Data.incidents.length})
                </h3>
                {first100Data.incidents.length === 0 ? (
                  <p className="text-xs text-slate-400">Sin incidencias registradas.</p>
                ) : (
                  <div className="space-y-2">
                    {first100Data.incidents.map((inc) => (
                      <div key={inc.id} className="border border-pink-100 rounded-xl p-3 flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-rose-700 font-mono">
                            {inc.type} · #{inc.positionCode || '---'} ({inc.status})
                          </span>
                          <p className="text-xs text-slate-700 mt-0.5">{inc.description}</p>
                        </div>
                        {inc.status === 'open' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await adminFetch(`/api/founders/admin/incidents/${inc.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'resolved', resolutionNotes: 'Revisado por administrador' })
                              });
                              if (res.ok) setRefreshKey((k) => k + 1);
                            }}
                            className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer"
                          >
                            Marcar Resuelta
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 9. MÓDULO: REGISTRO DE VOTOS (BUSCADOR DE USUARIOS & GRÁFICA TEMPORAL) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'votes' && (
            <AdminVotesRegistryPage
              users={votesRegistryUsers}
              totalVotes={votesRegistryTotal}
              isLoading={isLoadingVotesRegistry}
              onRefresh={fetchVotesRegistry}
              onBack={() => setActiveModule('dashboard')}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 10. MÓDULO: USUARIOS REGISTRADOS (HISTORIAL & GRÁFICA GLOBAL) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'users_history' && (
            <AdminRegisteredUsersPage
              data={usersHistoryData}
              isLoading={isLoadingUsersHistory}
              onRefresh={fetchUsersHistory}
              onBack={() => setActiveModule('dashboard')}
              onSuspendUser={handleSuspendUserWithDates}
              onDeleteUser={handleDeleteRegisteredUser}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 11. MÓDULO: MODELOS REGISTRADOS (DETALLES & GRÁFICA DE REGISTROS) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'models_registered' && (
            <AdminRegisteredModelsPage
              models={initialModels}
              adminUsers={usersList}
              projects={projectsList}
              appProjects={initialProjects}
              currentUser={currentUser}
              sessions={sessionsList}
              roundHistory={allRoundHistory}
              isLoading={isLoading}
              onRefresh={() => setRefreshKey((k) => k + 1)}
              onBack={() => setActiveModule('dashboard')}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 12. MÓDULO INDEPENDIENTE: GESTIÓN DE VÍDEOS */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'videos' && (
            !hasModuleReadAccess('videos') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Gestión de Vídeos</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no dispone de permisos para consultar ni moderar vídeos.
                </p>
              </div>
            ) : (
              <AdminVideosManagementPage
                data={videosData}
                isLoading={isLoadingVideos}
                operatorRole={operatorRole}
                onChangeOperatorRole={(role) => {
                  setOperatorRole(role);
                  setActiveAdminAccountId(role === 'moderator' ? 'adm-mod-001' : 'adm-super-001');
                }}
                onRefresh={() => fetchVideosData()}
                onUpdateVideoStatus={handleUpdateVideoStatus}
                onReportVideo={handleReportVideo}
                directoryPeople={[
                  ...(currentUser
                    ? [{
                        id: currentUser.id,
                        name: currentUser.name,
                        username: currentUser.username,
                        avatar: currentUser.avatar
                      }]
                    : []),
                  ...initialModels.map((m) => ({
                    id: m.id,
                    name: m.name,
                    username: m.username,
                    avatar: m.avatar
                  })),
                  ...usersList.map((u: any) => ({
                    id: u.id,
                    name: u.name || u.fullName || u.username || '',
                    username: u.username || u.handle || '',
                    avatar: u.avatar || u.photoUrl
                  }))
                ]}
              />
            )
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 13. MÓDULO INDEPENDIENTE: GESTIÓN DE CHAT */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'chat' && (
            !hasModuleReadAccess('chat') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Gestión de Chat</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no dispone de permisos para acceder ni moderar conversaciones.
                </p>
              </div>
            ) : (
              <AdminChatManagementPage
                data={chatData}
                usersList={usersList}
                isLoading={isLoadingChat}
                operatorRole={operatorRole}
                onChangeOperatorRole={(role) => {
                  setOperatorRole(role);
                  setActiveAdminAccountId(role === 'moderator' ? 'adm-mod-001' : 'adm-super-001');
                }}
                onRefresh={() => fetchChatData()}
                onUnlockConversationPrivacy={handleUnlockConversationPrivacy}
                onModerateMessage={handleModerateChatMessage}
                onReportMessage={handleReportChatMessage}
                onApplyRestriction={handleApplyChatRestriction}
                onLiftRestriction={handleLiftChatRestriction}
                onUpdateIncident={handleUpdateChatIncident}
              />
            )
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 14. MÓDULO INDEPENDIENTE: ROLES Y PERMISOS (CONTROL RBAC) */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'roles_permissions' && (
            <AdminRolesPermissionsPage
              data={rbacData}
              isLoading={isLoadingRbac}
              accessDeniedMessage={rbacDeniedMsg}
              activeSessionRoleName={rbacSession?.activeAccount?.roleName}
              onRefresh={() => fetchRbacData()}
              onCreateAdmin={handleCreateAdminAccount}
              onUpdateAdmin={handleUpdateAdminAccount}
              onDeleteAdmin={handleDeleteAdminAccount}
              onCreateRole={handleCreateRole}
              onUpdateRole={handleUpdateRole}
              onDeleteRole={handleDeleteRole}
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 15. MÓDULO INDEPENDIENTE: AÑADIR SALDO MANUAL A USUARIOS */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'manual_balance' && (
            !hasModuleReadAccess('payments') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Gestión de Saldos</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no dispone de permisos en el módulo de Pagos para consultar ni ajustar saldos de usuarios.
                </p>
              </div>
            ) : (
              <AdminManualBalancePage
                users={usersList}
                adjustments={manualBalanceHistory}
                stats={manualBalanceStats}
                isLoading={isLoadingManualBalance}
                canEditPayments={Boolean(
                  rbacSession?.isSuperAdmin ||
                  rbacSession?.effectivePermissions?.payments?.edit ||
                  (!rbacSession?.effectivePermissions && operatorRole === 'admin')
                )}
                onRefresh={fetchManualBalanceHistory}
                onApplyBalance={handleApplyManualBalance}
              />
            )
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 16. MÓDULO INDEPENDIENTE: TRANSFERENCIAS DE SALDO ENTRE USUARIOS */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'transfers' && (
            !hasModuleReadAccess('payments') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Transferencias</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no dispone de permisos en el módulo de Pagos para consultar las transferencias de saldo entre usuarios.
                </p>
              </div>
            ) : (
              <AdminTransfersPage
                users={usersList}
                transfers={balanceTransfers}
                isLoading={isLoadingTransfers}
                onRefresh={fetchTransfersHistory}
              />
            )
          )}

          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {/* 17. MÓDULO INDEPENDIENTE: SEGURIDAD DEL SISTEMA */}
          {/* ═════════════════════════════════════════════════════════════════════════ */}
          {activeModule === 'security' && (
            !hasModuleReadAccess('config') ? (
              <div className="bg-white rounded-3xl border border-pink-100/90 p-10 text-center shadow-xs space-y-3">
                <span className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                  <Lock className="w-6 h-6" />
                </span>
                <h3 className="text-lg font-black text-slate-900">Acceso restringido a Seguridad</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tu rol actual ({rbacSession?.activeAccount?.roleName || 'Operador'}) no dispone de permisos de configuración para administrar las reglas de seguridad de la plataforma.
                </p>
              </div>
            ) : (
              <AdminSecurityPage
                suspendedUsersCount={usersList.filter((u: any) => u?.suspended || u?.status === 'suspended').length}
                totalUsersCount={usersList.length}
                activeAdminsCount={
                  rbacData?.stats?.activeAdmins ??
                  rbacSession?.accountsSummary?.filter((a) => a.active).length ??
                  3
                }
                auditLogs={auditLogsList}
                operatorName={rbacSession?.activeAccount?.name || currentUser?.name || 'Super Admin'}
                users={usersList}
                onFetchUserIps={async () => {
                  const res = await adminFetch('/api/admin/security/user-ips');
                  if (!res.ok) return null;
                  return res.json().catch(() => null);
                }}
                onOpenFullAudit={() => setActiveModule('audit')}
              />
            )
          )}

        </section>

      </div>

      {/* ═════════════════════════════════════════════════════════════════════════ */}
      {/* MODALES ADMINISTRATIVOS DE ACCIONES SENSIBLES */}
      {/* ═════════════════════════════════════════════════════════════════════════ */}

      {/* Modal: Confirmar Suspensión / Reactivación */}
      {selectedUserForAction && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className={`p-2.5 rounded-2xl ${
                selectedUserForAction.action === 'suspend' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {selectedUserForAction.action === 'suspend' ? <AlertTriangle className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  {selectedUserForAction.action === 'suspend' ? 'Confirmar Suspensión de Cuenta' : 'Confirmar Reactivación de Cuenta'}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Usuario: @{selectedUserForAction.user.username} ({selectedUserForAction.user.name})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedUserForAction.action === 'suspend' 
                ? 'Esta acción impedirá que el usuario inicie sesión, vote proyectos o mueva fondos en Fashion Finances. Se registrará en la auditoría con tu firma.'
                : 'Esta acción restaurará el acceso completo del usuario a la plataforma.'
              }
            </p>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">
                Motivo / Justificación Administrativa *
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Especifica el motivo de la acción para el registro de auditoría..."
                rows={2}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => { setSelectedUserForAction(null); setActionReason(''); }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUserStatusChange}
                className={`flex-1 py-2.5 text-white font-bold text-xs rounded-xl transition cursor-pointer ${
                  selectedUserForAction.action === 'suspend'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {selectedUserForAction.action === 'suspend' ? 'Suspender Definitivamente' : 'Reactivar Cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar Usuario */}
      {selectedUserForEdit && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Editar Datos de Usuario @{selectedUserForEdit.username}
              </h3>
              <button onClick={() => setSelectedUserForEdit(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Nombre Completo:</label>
                <input
                  type="text"
                  value={selectedUserForEdit.name}
                  onChange={(e) => setSelectedUserForEdit({ ...selectedUserForEdit, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Correo Electrónico:</label>
                <input
                  type="email"
                  value={selectedUserForEdit.email || ''}
                  onChange={(e) => setSelectedUserForEdit({ ...selectedUserForEdit, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Rol Asignado:</label>
                  <select
                    value={selectedUserForEdit.role}
                    onChange={(e) => setSelectedUserForEdit({ ...selectedUserForEdit, role: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-bold"
                  >
                    <option value="investor">Inversor</option>
                    <option value="model">Modelo</option>
                    <option value="admin">Administrador</option>
                    <option value="visitor">Visitante</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Saldo Backoffice (€):</label>
                  <input
                    type="number"
                    step="0.01"
                    value={selectedUserForEdit.balance}
                    onChange={(e) => setSelectedUserForEdit({ ...selectedUserForEdit, balance: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedUserForEdit(null)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Acción sobre Proyecto (Aprobar / Rechazar / Eliminar) */}
      {projectActionModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              {projectActionModal.action === 'approve' ? 'Aprobar y Publicar Proyecto' : 
               projectActionModal.action === 'reject' ? 'Rechazar Propuesta de Proyecto' : 'Retirar Proyecto de la Plataforma'}
            </h3>
            <p className="text-xs text-slate-600">
              Proyecto: <strong>"{projectActionModal.project.title}"</strong> ({projectActionModal.project.budget.toLocaleString()}€)
            </p>

            {projectActionModal.action === 'reject' && (
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Motivo del Rechazo:</label>
                <textarea
                  value={projectRejectionReason}
                  onChange={(e) => setProjectRejectionReason(e.target.value)}
                  placeholder="Explica al autor el motivo de la no aprobación..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProjectActionModal(null)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmProjectStatus}
                className={`flex-1 py-2.5 text-white font-bold text-xs rounded-xl ${
                  projectActionModal.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar Nuevo Proyecto */}
      {showCreateProjectModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Registrar Proyecto de Moda</h3>
              <button onClick={() => setShowCreateProjectModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Título del Proyecto *</label>
                <input
                  type="text"
                  required
                  value={newProjectForm.title}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Categoría *</label>
                  <select
                    value={newProjectForm.category}
                    onChange={(e) => setNewProjectForm({ ...newProjectForm, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                  >
                    <option value="Casual & Lifestyle">Casual & Lifestyle</option>
                    <option value="Streetwear & Urban">Streetwear & Urban</option>
                    <option value="Haute Couture">Haute Couture</option>
                    <option value="Calzado & Accesorios">Calzado & Accesorios</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Presupuesto (€) *</label>
                  <input
                    type="number"
                    required
                    value={newProjectForm.budget}
                    onChange={(e) => setNewProjectForm({ ...newProjectForm, budget: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Objetivo y Descripción Breve</label>
                <textarea
                  rows={3}
                  value={newProjectForm.objective}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, objective: e.target.value })}
                  placeholder="Detalla la propuesta de valor para la pasarela y las mesas de votación..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateProjectModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Publicar Proyecto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Emitir Notificación Masiva */}
      {showCreateNotificationModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Emitir Aviso Masivo a Usuarios</h3>
              <button onClick={() => setShowCreateNotificationModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNotification} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Título del Aviso *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Apertura de nueva ronda de inversión"
                  value={newNotificationForm.title}
                  onChange={(e) => setNewNotificationForm({ ...newNotificationForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Destinatarios *</label>
                <select
                  value={newNotificationForm.targetRole}
                  onChange={(e) => setNewNotificationForm({ ...newNotificationForm, targetRole: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-bold"
                >
                  <option value="all">Todos los Usuarios Registrados</option>
                  <option value="investor">Sólo Inversores</option>
                  <option value="model">Sólo Modelos</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Mensaje Completo *</label>
                <textarea
                  required
                  rows={3}
                  value={newNotificationForm.message}
                  onChange={(e) => setNewNotificationForm({ ...newNotificationForm, message: e.target.value })}
                  placeholder="Escribe el texto de la notificación..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateNotificationModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-rose-500 to-[#fe2c55] text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Emitir Aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Resolver Incidencia */}
      {selectedTicketForResolution && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-pink-100 max-w-lg w-full p-6 text-left space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Resolver Incidencia #{selectedTicketForResolution.id}
            </h3>
            <p className="text-xs text-slate-600">
              "{selectedTicketForResolution.title}" reportado por @{selectedTicketForResolution.reportedBy}.
            </p>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-slate-500 font-mono block">Nota de Resolución *</label>
              <textarea
                rows={3}
                value={ticketResolutionNote}
                onChange={(e) => setTicketResolutionNote(e.target.value)}
                placeholder="Indica la solución aplicada para archivar la incidencia..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTicketForResolution(null)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleResolveTicket}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                Marcar como Resuelta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Historial de Rondas Celebradas */}
      <AdminRoundHistoryModal
        isOpen={Boolean(selectedRoundForHistory)}
        selectedSession={selectedRoundForHistory}
        allSessions={sessionsList}
        historyItems={selectedRoundHistoryItems}
        allHistoryCounts={roundHistoryCounts}
        isLoading={isLoadingRoundHistory}
        onSelectSession={(sess) => handleOpenRoundHistory(sess)}
        onRefresh={() => {
          if (selectedRoundForHistory) {
            handleOpenRoundHistory(selectedRoundForHistory);
          }
        }}
        onClose={() => setSelectedRoundForHistory(null)}
      />

    </div>
  );
}

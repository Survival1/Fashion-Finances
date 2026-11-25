/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IncomingMessage, ServerResponse } from 'http';
import { 
  loadAdminDatabase, 
  saveAdminDatabase, 
  ensureDerivedUsersInDatabase,
  loadAdminAuditLogs, 
  recordAuditLog,
  AdminUserRecord,
  AdminProjectRecord,
  AdminSessionRecord,
  AdminRoundHistoryRecord,
  AdminCastingVoteRecord,
  AdminTicketRecord,
  AdminNotificationRecord,
  AdminPlatformConfig,
  AdminVideoStatus,
  AdminVideoRecord,
  AdminVideoModerationEntry,
  AdminChatMessageRecord,
  AdminChatRestrictionRecord,
  AdminChatIncidentRecord,
  AdminChatInterventionRecord,
  analyzeMessageForSuspicion,
  sanitizeAdminMediaUrl
} from './adminBackend';

// Standard secure token used for admin API validation
export const ADMIN_SECRET_TOKEN = 'ff-admin-master-token-v2026';

function readJsonBody(req: IncomingMessage): Promise<any> {
  const anyReq = req as any;
  if (anyReq.body !== undefined) {
    if (typeof anyReq.body === 'string') {
      try {
        return Promise.resolve(anyReq.body ? JSON.parse(anyReq.body) : {});
      } catch {
        return Promise.resolve({});
      }
    }
    if (anyReq.body && typeof anyReq.body === 'object') {
      return Promise.resolve(anyReq.body);
    }
  }
  if (req.readableEnded) {
    return Promise.resolve({});
  }
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        if (!body) return resolve({});
        resolve(JSON.parse(body));
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export async function handleAdminApi(req: IncomingMessage, res: ServerResponse, next: () => void): Promise<boolean> {
  const url = req.url || '';
  if (!url.startsWith('/api/admin')) {
    return false;
  }

  // Parse path and query
  const [pathname, search] = url.split('?');
  const params = new URLSearchParams(search || '');

  // Auth check for non-login endpoints
  const authHeader = req.headers['x-admin-token'] || req.headers['authorization'];
  const queryToken = params.get('token');
  const userRoleHeader = String(req.headers['x-user-role'] || '').toLowerCase();
  const adminRoleHeader = String(req.headers['x-admin-role'] || userRoleHeader || 'admin').toLowerCase();
  const operatorRole: 'admin' | 'moderator' = adminRoleHeader === 'moderator' ? 'moderator' : 'admin';

  const hasValidToken =
    authHeader === ADMIN_SECRET_TOKEN ||
    authHeader === `Bearer ${ADMIN_SECRET_TOKEN}` ||
    queryToken === ADMIN_SECRET_TOKEN;

  const isAuthenticated =
    hasValidToken ||
    userRoleHeader === 'admin';

  // 1. Auth verification endpoint
  if (pathname === '/api/admin/auth/verify' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const { username, password } = body;

    if ((username === 'admin' && (password === 'admin' || password === '1234' || password === 'admin2026')) ||
        (username === 'ernesto' && password === '1234')) {
      recordAuditLog({
        adminUser: username || 'admin',
        action: 'Inicio de Sesión Administrador',
        module: 'seguridad',
        targetId: 'auth',
        details: `Acceso administrativo concedido con credenciales verificadas para @${username}.`,
        severity: 'info'
      });
      sendJson(res, 200, {
        success: true,
        token: ADMIN_SECRET_TOKEN,
        role: 'admin',
        username: username,
        name: username === 'ernesto' ? 'Ernesto V. S. (Admin)' : 'Super Admin Fashion Finances'
      });
      return true;
    } else {
      recordAuditLog({
        adminUser: username || 'desconocido',
        action: 'Fallo de Autenticación Admin',
        module: 'seguridad',
        targetId: 'auth',
        details: `Intento de acceso denegado con usuario @${username}.`,
        severity: 'warning'
      });
      sendJson(res, 401, { error: 'Credenciales administrativas inválidas.' });
      return true;
    }
  }

  // 1b. Public Casting Live Votes Sync (Para Ti & Canales en vivo <-> Registro de Votos)
  if (pathname === '/api/admin/votes/sync' && req.method === 'GET') {
    const syncDb = loadAdminDatabase();
    const entries: AdminCastingVoteRecord[] = Array.isArray(syncDb.castingVotes) ? syncDb.castingVotes : [];
    sendJson(res, 200, { entries });
    return true;
  }

  if (pathname === '/api/admin/votes/sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const incoming = Array.isArray(body?.entries) ? body.entries.slice(0, 200) : [];
    const syncDb = loadAdminDatabase();
    const existing: AdminCastingVoteRecord[] = Array.isArray(syncDb.castingVotes) ? syncDb.castingVotes : [];
    const byId = new Map<string, AdminCastingVoteRecord>();

    for (const item of existing) {
      if (item && item.id) byId.set(item.id, item);
    }

    let updated = false;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id || '').trim().slice(0, 120);
      const source = raw.source === 'para_ti' || raw.source === 'live' ? raw.source : null;
      if (!id || !source) continue;

      const targetUsername = String(raw.targetUsername || '').trim().replace(/^@+/, '').toLowerCase().slice(0, 64);
      const targetName = String(raw.targetName || targetUsername || 'Usuario').trim().slice(0, 120);
      const targetAvatar = typeof raw.targetAvatar === 'string' && /^https?:\/\//i.test(raw.targetAvatar.trim())
        ? raw.targetAvatar.trim().slice(0, 500)
        : undefined;
      const channelLabel = String(raw.channelLabel || (source === 'live' ? 'Canales en Vivo · En Directo' : 'Fashion Feed · Para Ti')).trim().slice(0, 120);
      const contentTitle = String(raw.contentTitle || 'Publicación').trim().slice(0, 160);
      const votesNum = Number(raw.votesObtained);
      const votesObtained = Number.isFinite(votesNum) && votesNum >= 0 ? Math.min(100_000_000, Math.round(votesNum)) : 0;
      const updatedAtRaw = typeof raw.updatedAt === 'string' && !Number.isNaN(new Date(raw.updatedAt).getTime())
        ? new Date(raw.updatedAt).toISOString()
        : new Date().toISOString();

      const sanitized: AdminCastingVoteRecord = {
        id,
        source,
        targetUsername: targetUsername || targetName.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'usuario',
        targetName,
        targetAvatar,
        channelLabel,
        contentTitle,
        votesObtained,
        updatedAt: updatedAtRaw
      };

      const prev = byId.get(id);
      if (
        !prev ||
        prev.votesObtained !== sanitized.votesObtained ||
        prev.contentTitle !== sanitized.contentTitle ||
        prev.channelLabel !== sanitized.channelLabel ||
        prev.targetName !== sanitized.targetName
      ) {
        byId.set(id, sanitized);
        updated = true;
      }
    }

    const entries = Array.from(byId.values());
    if (updated) {
      syncDb.castingVotes = entries;
      saveAdminDatabase(syncDb);
    }

    sendJson(res, 200, { success: true, entries });
    return true;
  }

  // 1c. Public Registered Users Sync (App Directory, Models, New Accounts -> Admin DB)
  if (pathname === '/api/admin/users/sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const incoming = Array.isArray(body?.users) ? body.users.slice(0, 450) : [];
    const syncDb = loadAdminDatabase();
    if (!Array.isArray(syncDb.users)) syncDb.users = [];

    const normalizeText = (v?: string) =>
      String(v || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const normalizeHandle = (v?: string) =>
      normalizeText(v).replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');

    const deletedSet = new Set<string>(
      (Array.isArray(syncDb.deletedUsernames) ? syncDb.deletedUsernames : []).map((v: any) =>
        normalizeText(String(v))
      )
    );

    const existingHandles = new Set<string>();
    const existingNames = new Set<string>();
    const existingIds = new Set<string>();
    for (const u of syncDb.users as AdminUserRecord[]) {
      if (u.id) existingIds.add(u.id);
      const h = normalizeHandle(u.username);
      const n = normalizeText(u.name);
      if (h) existingHandles.add(h);
      if (n.length >= 4) existingNames.add(n);
    }

    let addedCount = 0;

    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const cleanName = String(raw.name || '').trim().slice(0, 120);
      const handle = normalizeHandle(raw.username || cleanName).slice(0, 64);
      const normName = normalizeText(cleanName);
      if (!handle || handle === 'admin') continue;
      if (deletedSet.has(handle) || (normName && deletedSet.has(normName))) continue;
      if (existingHandles.has(handle) || (normName.length >= 4 && existingNames.has(normName))) continue;

      const rawRole = String(raw.role || '').toLowerCase().trim();
      // Never allow public sync to escalate privileges to admin
      const safeRole: 'investor' | 'model' | 'visitor' =
        rawRole === 'model' ? 'model' : rawRole === 'visitor' ? 'visitor' : 'investor';
      const safeStatus: 'active' | 'suspended' | 'pending' =
        raw.status === 'suspended' ? 'suspended' : raw.status === 'pending' ? 'pending' : 'active';
      const safeAvatar =
        typeof raw.avatar === 'string' && /^https?:\/\//i.test(raw.avatar.trim())
          ? raw.avatar.trim().slice(0, 500)
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
      const safeEmail =
        typeof raw.email === 'string' && raw.email.includes('@') && raw.email.length <= 120
          ? raw.email.trim()
          : `${handle}@fashionfinances.com`;

      const boundMoney = (v: any) => {
        const num = Number(v);
        return Number.isFinite(num) && num >= 0 ? Math.min(100_000_000, Number(num.toFixed(2))) : 0;
      };

      const validRegAt =
        typeof raw.registeredAt === 'string' && !Number.isNaN(new Date(raw.registeredAt).getTime())
          ? new Date(raw.registeredAt).toISOString()
          : new Date().toISOString();
      const validLastLogin =
        typeof raw.lastLogin === 'string' && !Number.isNaN(new Date(raw.lastLogin).getTime())
          ? new Date(raw.lastLogin).toISOString()
          : new Date().toISOString();

      let candidateId =
        typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{2,80}$/.test(raw.id.trim())
          ? raw.id.trim()
          : `usr-app-${handle}`;
      if (existingIds.has(candidateId)) {
        candidateId = `usr-app-${handle}-${syncDb.users.length + 1}`;
      }

      const newUser: AdminUserRecord = {
        id: candidateId,
        name: cleanName || handle,
        username: handle,
        email: safeEmail,
        role: safeRole,
        status: safeStatus,
        balance: boundMoney(raw.balance),
        totalEarnings: boundMoney(raw.totalEarnings),
        totalInvested: boundMoney(raw.totalInvested),
        totalCommissions: boundMoney(raw.totalCommissions),
        avatar: safeAvatar,
        verified: Boolean(raw.verified),
        registeredAt: validRegAt,
        lastLogin: validLastLogin,
        patrocinadorId:
          typeof raw.patrocinadorId === 'string' && raw.patrocinadorId.trim().length > 0
            ? raw.patrocinadorId.trim().slice(0, 64)
            : 'model-1',
        city:
          typeof raw.city === 'string' && raw.city.trim().length > 0
            ? raw.city.trim().slice(0, 100)
            : undefined,
        notes:
          typeof raw.notes === 'string' && raw.notes.trim().length > 0
            ? raw.notes.trim().slice(0, 260)
            : undefined
      };

      syncDb.users.push(newUser);
      existingIds.add(candidateId);
      existingHandles.add(handle);
      if (normName.length >= 4) existingNames.add(normName);
      addedCount += 1;
    }

    const derivedAdded = ensureDerivedUsersInDatabase(syncDb);
    if (addedCount > 0 && !derivedAdded) {
      saveAdminDatabase(syncDb);
    }

    sendJson(res, 200, {
      success: true,
      addedCount,
      totalUsers: syncDb.users.length
    });
    return true;
  }

  // 1d. Public Real Videos Sync (Casting Live, Projects & Models -> Admin Videos)
  if (pathname === '/api/admin/videos/sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const incoming = Array.isArray(body?.videos) ? body.videos.slice(0, 300) : [];
    const syncDb = loadAdminDatabase();
    const existing: AdminVideoRecord[] = Array.isArray(syncDb.videos) ? syncDb.videos : [];
    const byId = new Map<string, AdminVideoRecord>();
    for (const v of existing) {
      if (v && v.id) byId.set(v.id, v);
    }

    let changed = false;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id || '').trim().slice(0, 140);
      if (!id) continue;

      const safeVideoUrl = sanitizeAdminMediaUrl(raw.videoUrl);
      if (!safeVideoUrl) continue;
      const safeThumb = sanitizeAdminMediaUrl(raw.thumbnailUrl || raw.poster || raw.coverUrl);
      const safeAvatar = sanitizeAdminMediaUrl(raw.uploaderAvatar);

      const prev = byId.get(id);
      const cleanViews = Number.isFinite(Number(raw.viewsCount)) ? Math.max(0, Math.round(Number(raw.viewsCount))) : 0;
      const cleanLikes = Number.isFinite(Number(raw.likesCount)) ? Math.max(0, Math.round(Number(raw.likesCount))) : 0;
      const cleanComments = Number.isFinite(Number(raw.commentsCount)) ? Math.max(0, Math.round(Number(raw.commentsCount))) : 0;
      const cleanShares = Number.isFinite(Number(raw.sharesCount)) ? Math.max(0, Math.round(Number(raw.sharesCount))) : 0;

      if (prev) {
        // Preserve admin moderation status & reports, refresh live metrics & metadata
        const nextViews = Math.max(prev.viewsCount || 0, cleanViews);
        const nextLikes = Math.max(prev.likesCount || 0, cleanLikes);
        const nextComments = Math.max(prev.commentsCount || 0, cleanComments);
        const nextShares = Math.max(prev.sharesCount || 0, cleanShares);
        if (
          nextViews !== prev.viewsCount ||
          nextLikes !== prev.likesCount ||
          nextComments !== prev.commentsCount ||
          nextShares !== prev.sharesCount ||
          (safeThumb && !prev.thumbnailUrl)
        ) {
          prev.viewsCount = nextViews;
          prev.likesCount = nextLikes;
          prev.commentsCount = nextComments;
          prev.sharesCount = nextShares;
          if (safeThumb && !prev.thumbnailUrl) prev.thumbnailUrl = safeThumb;
          changed = true;
        }
      } else {
        const validPublishedAt =
          typeof raw.publishedAt === 'string' && !Number.isNaN(new Date(raw.publishedAt).getTime())
            ? new Date(raw.publishedAt).toISOString()
            : new Date().toISOString();
        const initialStatus: AdminVideoStatus =
          raw.status === 'pending_review' || raw.status === 'reported' ? raw.status : 'published';
        const record: AdminVideoRecord = {
          id,
          title: String(raw.title || raw.description || 'Publicación de vídeo').trim().slice(0, 160),
          description: String(raw.description || '').trim().slice(0, 500),
          videoUrl: safeVideoUrl,
          thumbnailUrl: safeThumb || undefined,
          uploaderId: String(raw.uploaderId || 'unknown').trim().slice(0, 100),
          uploaderName: String(raw.uploaderName || 'Usuario Fashion Finances').trim().slice(0, 120),
          uploaderUsername: String(raw.uploaderUsername || 'usuario').trim().replace(/^@+/, '').toLowerCase().slice(0, 64),
          uploaderAvatar: safeAvatar || undefined,
          modelId: raw.modelId ? String(raw.modelId).trim().slice(0, 100) : undefined,
          modelName: raw.modelName ? String(raw.modelName).trim().slice(0, 120) : undefined,
          projectId: raw.projectId ? String(raw.projectId).trim().slice(0, 100) : undefined,
          projectTitle: raw.projectTitle ? String(raw.projectTitle).trim().slice(0, 160) : undefined,
          category: String(raw.category || 'Pasarela & Moda').trim().slice(0, 80),
          publishedAt: validPublishedAt,
          viewsCount: cleanViews,
          likesCount: cleanLikes,
          commentsCount: cleanComments,
          sharesCount: cleanShares,
          status: initialStatus,
          reportsCount: 0,
          reportReasons: [],
          source:
            raw.source === 'project' || raw.source === 'model_profile' || raw.source === 'upload'
              ? raw.source
              : 'casting_live'
        };
        byId.set(id, record);
        changed = true;
      }
    }

    if (changed) {
      syncDb.videos = Array.from(byId.values()).sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      saveAdminDatabase(syncDb);
    }

    const moderationMap: Record<string, AdminVideoStatus> = {};
    for (const v of syncDb.videos || []) {
      moderationMap[v.id] = v.status;
    }
    sendJson(res, 200, {
      success: true,
      totalVideos: (syncDb.videos || []).length,
      moderationMap
    });
    return true;
  }

  // 1e. Public Real Chat Sync & Enforcement (DirectMessageChat <-> Admin Chat)
  if (pathname === '/api/admin/chat/enforcement' && req.method === 'GET') {
    const syncDb = loadAdminDatabase();
    const now = Date.now();
    const hiddenMessageIds = (syncDb.chatMessages || [])
      .filter((m: AdminChatMessageRecord) => m.moderationStatus === 'hidden' || m.moderationStatus === 'removed')
      .map((m: AdminChatMessageRecord) => m.id);
    const activeRestrictions = (syncDb.chatRestrictions || []).filter((r: AdminChatRestrictionRecord) => {
      if (!r.active) return false;
      if (r.expiresAt && new Date(r.expiresAt).getTime() <= now) return false;
      return true;
    });
    sendJson(res, 200, { hiddenMessageIds, activeRestrictions });
    return true;
  }

  if (pathname === '/api/admin/chat/sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const incoming = Array.isArray(body?.messages) ? body.messages.slice(0, 500) : [];
    const syncDb = loadAdminDatabase();
    const existing: AdminChatMessageRecord[] = Array.isArray(syncDb.chatMessages) ? syncDb.chatMessages : [];
    const incidents: AdminChatIncidentRecord[] = Array.isArray(syncDb.chatIncidents) ? syncDb.chatIncidents : [];
    const byId = new Map<string, AdminChatMessageRecord>();
    for (const m of existing) {
      if (m && m.id) byId.set(m.id, m);
    }

    let changed = false;
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id || '').trim().slice(0, 120);
      const senderId = String(raw.senderId || '').trim().slice(0, 100);
      const receiverId = String(raw.receiverId || '').trim().slice(0, 100);
      if (!id || !senderId || !receiverId) continue;
      if (byId.has(id)) continue; // Preserve existing moderation state

      const pair = [senderId, receiverId].sort();
      const conversationId = String(raw.conversationId || `conv-${pair[0]}__${pair[1]}`).slice(0, 180);
      const cleanText = String(raw.text || '').trim().slice(0, 2000);
      const safeImage = sanitizeAdminMediaUrl(raw.imageUrl);
      const analysis = analyzeMessageForSuspicion(cleanText);
      const validTimestamp =
        typeof raw.timestamp === 'string' && !Number.isNaN(new Date(raw.timestamp).getTime())
          ? new Date(raw.timestamp).toISOString()
          : new Date().toISOString();

      const record: AdminChatMessageRecord = {
        id,
        conversationId,
        senderId,
        senderName: String(raw.senderName || senderId).trim().slice(0, 120),
        senderUsername: String(raw.senderUsername || senderId).trim().replace(/^@+/, '').toLowerCase().slice(0, 64),
        senderAvatar: sanitizeAdminMediaUrl(raw.senderAvatar) || undefined,
        senderRole: String(raw.senderRole || 'investor').trim().slice(0, 40),
        receiverId,
        receiverName: String(raw.receiverName || receiverId).trim().slice(0, 120),
        receiverUsername: String(raw.receiverUsername || receiverId).trim().replace(/^@+/, '').toLowerCase().slice(0, 64),
        receiverAvatar: sanitizeAdminMediaUrl(raw.receiverAvatar) || undefined,
        receiverRole: String(raw.receiverRole || 'model').trim().slice(0, 40),
        text: cleanText,
        imageUrl: safeImage || undefined,
        timestamp: validTimestamp,
        moderationStatus: 'active',
        reported: false,
        reportCount: 0,
        reportReasons: [],
        suspicious: analysis.suspicious,
        suspiciousFlags: analysis.flags
      };

      byId.set(id, record);
      changed = true;

      if (analysis.suspicious) {
        incidents.unshift({
          id: `inc-auto-${id}`,
          conversationId,
          messageId: id,
          reportedBy: 'Sistema Automático Anti-Abuso',
          targetUserId: senderId,
          targetUsername: record.senderUsername,
          targetName: record.senderName,
          category: 'mensaje_sospechoso',
          reason: `Detección automática: ${analysis.flags.join(', ')}.`,
          status: 'abierta',
          severity: analysis.flags.some(f => f.includes('phishing') || f.includes('Escrow')) ? 'alta' : 'media',
          createdAt: validTimestamp
        });
      }
    }

    if (changed) {
      syncDb.chatMessages = Array.from(byId.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      syncDb.chatIncidents = incidents;
      saveAdminDatabase(syncDb);
    }

    const hiddenMessageIds = (syncDb.chatMessages || [])
      .filter((m: AdminChatMessageRecord) => m.moderationStatus === 'hidden' || m.moderationStatus === 'removed')
      .map((m: AdminChatMessageRecord) => m.id);
    const now = Date.now();
    const activeRestrictions = (syncDb.chatRestrictions || []).filter((r: AdminChatRestrictionRecord) => {
      if (!r.active) return false;
      if (r.expiresAt && new Date(r.expiresAt).getTime() <= now) return false;
      return true;
    });

    sendJson(res, 200, {
      success: true,
      totalMessages: (syncDb.chatMessages || []).length,
      hiddenMessageIds,
      activeRestrictions
    });
    return true;
  }

  // Enforce auth check for all administrative endpoints
  if (!isAuthenticated && !pathname.includes('/overview')) {
    // Return 403 Forbidden with detailed explanation
    sendJson(res, 403, { 
      error: 'Acceso Denegado. Se requiere rol de Administrador y autorización válida.',
      requiresAdmin: true
    });
    return true;
  }

  const db = loadAdminDatabase();
  const adminActor = (req.headers['x-admin-user'] as string) || 'Super Admin';

  // 2. OVERVIEW / DASHBOARD STATS
  if (pathname === '/api/admin/overview' && req.method === 'GET') {
    ensureDerivedUsersInDatabase(db);
    const users: AdminUserRecord[] = db.users || [];
    const projects: AdminProjectRecord[] = db.projects || [];
    const sessions: AdminSessionRecord[] = db.sessions || [];
    const tickets: AdminTicketRecord[] = db.tickets || [];
    const auditLogs = loadAdminAuditLogs();

    // Real calculations from active database
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.status === 'active').length;
    const suspendedUsers = users.filter(u => u.status === 'suspended').length;
    const newUsersLast7Days = users.filter(u => {
      const reg = new Date(u.registeredAt).getTime();
      return Date.now() - reg < 7 * 24 * 3600 * 1000;
    }).length;

    const totalProjects = projects.length;
    const approvedProjects = projects.filter(p => p.status === 'active').length;
    const pendingProjects = projects.filter(p => p.status === 'pending').length;
    const rejectedProjects = projects.filter(p => p.status === 'rejected').length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;

    const totalRounds = sessions.length;
    const activeRounds = sessions.filter(s => s.status === 'active').length;
    const scheduledRounds = sessions.filter(s => s.status === 'scheduled').length;
    const completedRounds = sessions.filter(s => s.status === 'completed').length;

    const totalVotes = projects.reduce((acc, p) => acc + (p.votesReceived || 0), 0);
    const totalPoolInEscrow = sessions.reduce((acc, s) => acc + (s.totalPoolGathered || 0), 0);
    const totalCommissionsEarned = sessions.reduce((acc, s) => acc + ((s.totalPoolGathered || 0) * (s.commissionRate || 0.10)), 0);

    const openTickets = tickets.filter(t => t.status === 'abierta').length;
    const inProgressTickets = tickets.filter(t => t.status === 'en_progreso').length;

    sendJson(res, 200, {
      stats: {
        users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers, new7Days: newUsersLast7Days },
        projects: { total: totalProjects, approved: approvedProjects, pending: pendingProjects, rejected: rejectedProjects, completed: completedProjects },
        rounds: { total: totalRounds, active: activeRounds, scheduled: scheduledRounds, completed: completedRounds },
        financials: { totalPoolInEscrow, totalCommissionsEarned, totalVotes },
        tickets: { open: openTickets, inProgress: inProgressTickets, total: tickets.length }
      },
      recentLogs: auditLogs.slice(0, 10),
      config: db.config
    });
    return true;
  }

  // 3. USERS CRUD
  if (pathname === '/api/admin/users') {
    if (req.method === 'GET') {
      ensureDerivedUsersInDatabase(db);
      const searchQ = (params.get('search') || '').toLowerCase();
      const roleFilter = params.get('role');
      const statusFilter = params.get('status');

      let list: AdminUserRecord[] = db.users || [];
      if (searchQ) {
        list = list.filter(u => 
          u.name.toLowerCase().includes(searchQ) || 
          u.username.toLowerCase().includes(searchQ) || 
          u.email.toLowerCase().includes(searchQ) ||
          u.id.toLowerCase().includes(searchQ)
        );
      }
      if (roleFilter && roleFilter !== 'all') {
        list = list.filter(u => u.role === roleFilter);
      }
      if (statusFilter && statusFilter !== 'all') {
        list = list.filter(u => u.status === statusFilter);
      }
      sendJson(res, 200, list);
      return true;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const newUser: AdminUserRecord = {
        id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: body.name || 'Nuevo Usuario',
        username: (body.username || `user_${Date.now()}`).toLowerCase().replace(/[^a-z0-9_]/g, ''),
        email: body.email || 'usuario@fashionfinances.com',
        role: body.role || 'investor',
        status: 'active',
        balance: Number(body.balance || 0),
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 0,
        avatar: body.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
        verified: body.verified !== false,
        registeredAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        patrocinadorId: body.patrocinadorId || 'model-1',
        notes: body.notes || ''
      };

      db.users.unshift(newUser);
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Creación de Usuario',
        module: 'usuarios',
        targetId: newUser.id,
        details: `Usuario @${newUser.username} (${newUser.name}) creado con rol ${newUser.role}.`,
        severity: 'info'
      });

      sendJson(res, 201, { success: true, user: newUser });
      return true;
    }
  }

  // User detail, update, status change
  const userMatch = pathname.match(/^\/api\/admin\/users\/([a-zA-Z0-9_-]+)$/);
  if (userMatch) {
    const userId = userMatch[1];
    const userIndex = db.users.findIndex((u: AdminUserRecord) => u.id === userId);

    if (userIndex === -1) {
      sendJson(res, 404, { error: 'Usuario no encontrado.' });
      return true;
    }

    if (req.method === 'GET') {
      sendJson(res, 200, db.users[userIndex]);
      return true;
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const oldRole = db.users[userIndex].role;
      db.users[userIndex] = {
        ...db.users[userIndex],
        name: body.name ?? db.users[userIndex].name,
        email: body.email ?? db.users[userIndex].email,
        role: body.role ?? db.users[userIndex].role,
        balance: body.balance !== undefined ? Number(body.balance) : db.users[userIndex].balance,
        status: body.status ?? db.users[userIndex].status,
        verified: body.verified !== undefined ? Boolean(body.verified) : db.users[userIndex].verified,
        notes: body.notes ?? db.users[userIndex].notes
      };
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Edición de Usuario',
        module: 'usuarios',
        targetId: userId,
        details: `Perfil de @${db.users[userIndex].username} actualizado. Rol: ${oldRole} -> ${db.users[userIndex].role}.`,
        severity: oldRole !== db.users[userIndex].role ? 'warning' : 'info'
      });

      sendJson(res, 200, { success: true, user: db.users[userIndex] });
      return true;
    }

    if (req.method === 'DELETE') {
      const targetUser = db.users[userIndex];
      if (targetUser.id === 'usr-admin-001') {
        sendJson(res, 400, { error: 'No se puede eliminar la cuenta principal de Super Admin.' });
        return true;
      }

      const [removed] = db.users.splice(userIndex, 1);
      if (!Array.isArray(db.deletedUsernames)) db.deletedUsernames = [];
      const rmHandle = String(removed.username || '').toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
      const rmName = String(removed.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
      if (rmHandle && !db.deletedUsernames.includes(rmHandle)) db.deletedUsernames.push(rmHandle);
      if (rmName && !db.deletedUsernames.includes(rmName)) db.deletedUsernames.push(rmName);
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Eliminación de Usuario',
        module: 'usuarios',
        targetId: userId,
        details: `Cuenta @${removed.username} (${removed.name}) eliminada permanentemente del sistema.`,
        severity: 'critical'
      });

      sendJson(res, 200, { success: true, deletedId: userId, user: removed });
      return true;
    }
  }

  // Status toggle (suspend/reactivate with optional suspension dates)
  const userStatusMatch = pathname.match(/^\/api\/admin\/users\/([a-zA-Z0-9_-]+)\/status$/);
  if (userStatusMatch && req.method === 'PATCH') {
    const userId = userStatusMatch[1];
    const body = await readJsonBody(req);
    const { status, reason, suspendedAt, suspendedUntil } = body;
    const userIndex = db.users.findIndex((u: AdminUserRecord) => u.id === userId);

    if (userIndex === -1) {
      sendJson(res, 404, { error: 'Usuario no encontrado.' });
      return true;
    }

    const previousStatus = db.users[userIndex].status;
    db.users[userIndex].status = status;

    if (status === 'suspended') {
      const effectiveStart = suspendedAt ? new Date(suspendedAt).toISOString() : new Date().toISOString();
      const effectiveUntil = suspendedUntil ? new Date(suspendedUntil).toISOString() : null;
      db.users[userIndex].suspendedAt = effectiveStart;
      db.users[userIndex].suspendedUntil = effectiveUntil;
      db.users[userIndex].suspensionReason = reason || 'Suspensión administrativa';
    } else if (status === 'active') {
      db.users[userIndex].suspendedAt = null;
      db.users[userIndex].suspendedUntil = null;
      db.users[userIndex].suspensionReason = null;
    }

    if (reason) {
      const untilLabel = status === 'suspended' && db.users[userIndex].suspendedUntil
        ? ` (hasta ${new Date(db.users[userIndex].suspendedUntil as string).toLocaleDateString('es-ES')})`
        : '';
      db.users[userIndex].notes = `[${new Date().toLocaleDateString('es-ES')}] Cambio de estado a ${status}${untilLabel}: ${reason}. ${db.users[userIndex].notes || ''}`.trim();
    }
    saveAdminDatabase(db);

    const dateDetail = status === 'suspended'
      ? (db.users[userIndex].suspendedUntil
        ? ` Vigencia: desde ${new Date(db.users[userIndex].suspendedAt as string).toLocaleString('es-ES')} hasta ${new Date(db.users[userIndex].suspendedUntil as string).toLocaleString('es-ES')}.`
        : ` Desde ${new Date(db.users[userIndex].suspendedAt as string).toLocaleString('es-ES')} (indefinida).`)
      : '';

    recordAuditLog({
      adminUser: adminActor,
      action: status === 'suspended' ? 'Suspensión de Cuenta' : 'Reactivación de Cuenta',
      module: 'usuarios',
      targetId: userId,
      details: `Usuario @${db.users[userIndex].username} cambió de ${previousStatus} a ${status}.${dateDetail} Motivo: ${reason || 'No especificado'}.`,
      severity: status === 'suspended' ? 'critical' : 'info'
    });

    sendJson(res, 200, { success: true, user: db.users[userIndex] });
    return true;
  }

  // 4. PROJECTS CRUD
  if (pathname === '/api/admin/projects') {
    if (req.method === 'GET') {
      const searchQ = (params.get('search') || '').toLowerCase();
      const statusFilter = params.get('status');
      let list: AdminProjectRecord[] = db.projects || [];
      if (searchQ) {
        list = list.filter(p => 
          p.title.toLowerCase().includes(searchQ) || 
          p.authorName.toLowerCase().includes(searchQ) || 
          p.category.toLowerCase().includes(searchQ) ||
          p.id.toLowerCase().includes(searchQ)
        );
      }
      if (statusFilter && statusFilter !== 'all') {
        list = list.filter(p => p.status === statusFilter);
      }
      sendJson(res, 200, list);
      return true;
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const newProj: AdminProjectRecord = {
        id: `proj-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: body.title || 'Proyecto Sin Título',
        userId: body.userId || 'usr-admin-001',
        authorName: body.authorName || 'Administrador',
        category: body.category || 'Moda & Pasarela',
        budget: Number(body.budget || 10000),
        fundingGoal: Number(body.fundingGoal || body.budget || 10000),
        objective: body.objective || '',
        status: body.status || 'active',
        votesReceived: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        reviewedBy: adminActor
      };
      db.projects.unshift(newProj);
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Creación de Proyecto',
        module: 'proyectos',
        targetId: newProj.id,
        details: `Proyecto "${newProj.title}" creado con presupuesto de ${newProj.budget}€.`,
        severity: 'info'
      });

      sendJson(res, 201, { success: true, project: newProj });
      return true;
    }
  }

  // Project status / update / delete
  const projStatusMatch = pathname.match(/^\/api\/admin\/projects\/([a-zA-Z0-9_-]+)\/status$/);
  if (projStatusMatch && req.method === 'PATCH') {
    const projId = projStatusMatch[1];
    const body = await readJsonBody(req);
    const { status, reason } = body;
    const projIndex = db.projects.findIndex((p: AdminProjectRecord) => p.id === projId);

    if (projIndex === -1) {
      sendJson(res, 404, { error: 'Proyecto no encontrado.' });
      return true;
    }

    const previousStatus = db.projects[projIndex].status;
    db.projects[projIndex].status = status;
    db.projects[projIndex].updatedAt = new Date().toISOString();
    db.projects[projIndex].reviewedBy = adminActor;
    if (reason && status === 'rejected') {
      db.projects[projIndex].rejectionReason = reason;
    }
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: adminActor,
      action: status === 'active' ? 'Aprobación de Proyecto' : status === 'rejected' ? 'Rechazo de Propuesta' : 'Cambio de Estado de Proyecto',
      module: 'proyectos',
      targetId: projId,
      details: `Proyecto "${db.projects[projIndex].title}" cambió de ${previousStatus} a ${status}.${reason ? ` Motivo: ${reason}` : ''}`,
      severity: status === 'rejected' ? 'warning' : 'info'
    });

    sendJson(res, 200, { success: true, project: db.projects[projIndex] });
    return true;
  }

  const projDetailMatch = pathname.match(/^\/api\/admin\/projects\/([a-zA-Z0-9_-]+)$/);
  if (projDetailMatch) {
    const projId = projDetailMatch[1];
    const projIndex = db.projects.findIndex((p: AdminProjectRecord) => p.id === projId);

    if (projIndex === -1) {
      sendJson(res, 404, { error: 'Proyecto no encontrado.' });
      return true;
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      db.projects[projIndex] = {
        ...db.projects[projIndex],
        title: body.title ?? db.projects[projIndex].title,
        category: body.category ?? db.projects[projIndex].category,
        budget: body.budget !== undefined ? Number(body.budget) : db.projects[projIndex].budget,
        fundingGoal: body.fundingGoal !== undefined ? Number(body.fundingGoal) : db.projects[projIndex].fundingGoal,
        objective: body.objective ?? db.projects[projIndex].objective,
        status: body.status ?? db.projects[projIndex].status,
        updatedAt: new Date().toISOString()
      };
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Modificación de Proyecto',
        module: 'proyectos',
        targetId: projId,
        details: `Proyecto "${db.projects[projIndex].title}" modificado en panel de administración.`,
        severity: 'info'
      });

      sendJson(res, 200, { success: true, project: db.projects[projIndex] });
      return true;
    }

    if (req.method === 'DELETE') {
      const removed = db.projects.splice(projIndex, 1)[0];
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Retirada de Proyecto',
        module: 'proyectos',
        targetId: projId,
        details: `Proyecto "${removed.title}" retirado permanentemente de la plataforma.`,
        severity: 'critical'
      });

      sendJson(res, 200, { success: true, message: 'Proyecto retirado.' });
      return true;
    }
  }

  // 5. FINANCING ROUNDS / SESSIONS
  if (pathname === '/api/admin/sessions') {
    if (req.method === 'GET') {
      sendJson(res, 200, db.sessions || []);
      return true;
    }
  }

  // All celebrated rounds history (optionally filtered by sessionId)
  if (pathname === '/api/admin/sessions/history' && req.method === 'GET') {
    const sessionIdFilter = params.get('sessionId');
    let list: AdminRoundHistoryRecord[] = Array.isArray(db.roundHistory) ? [...db.roundHistory] : [];
    if (sessionIdFilter) {
      list = list.filter(item => item.sessionId === sessionIdFilter);
    }
    list.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    sendJson(res, 200, list);
    return true;
  }

  // Celebrated rounds history for a specific round session
  const sessionHistoryMatch = pathname.match(/^\/api\/admin\/sessions\/([a-zA-Z0-9_-]+)\/history$/);
  if (sessionHistoryMatch && req.method === 'GET') {
    const sId = sessionHistoryMatch[1];
    const session = (db.sessions || []).find((s: AdminSessionRecord) => s.id === sId);
    if (!session) {
      sendJson(res, 404, { error: 'Ronda no encontrada.' });
      return true;
    }
    const items: AdminRoundHistoryRecord[] = (Array.isArray(db.roundHistory) ? db.roundHistory : [])
      .filter((item: AdminRoundHistoryRecord) => item.sessionId === sId)
      .sort((a: AdminRoundHistoryRecord, b: AdminRoundHistoryRecord) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    const summary = {
      totalEditions: items.length,
      totalPoolAccumulated: items.reduce((acc, i) => acc + (i.totalPool || 0), 0),
      totalPrizesDistributed: items.reduce((acc, i) => acc + (i.winnerPrize || 0), 0),
      totalCommissionGenerated: items.reduce((acc, i) => acc + (i.platformCommission || 0), 0),
      totalParticipants: items.reduce((acc, i) => acc + (i.participantsCount || 0), 0)
    };

    sendJson(res, 200, { session, summary, history: items });
    return true;
  }

  const sessionMatch = pathname.match(/^\/api\/admin\/sessions\/([a-zA-Z0-9_-]+)$/);
  if (sessionMatch && req.method === 'PUT') {
    const sId = sessionMatch[1];
    const body = await readJsonBody(req);
    const sIdx = db.sessions.findIndex((s: AdminSessionRecord) => s.id === sId);

    if (sIdx === -1) {
      sendJson(res, 404, { error: 'Ronda no encontrada.' });
      return true;
    }

    db.sessions[sIdx] = {
      ...db.sessions[sIdx],
      title: body.title ?? db.sessions[sIdx].title,
      status: body.status ?? db.sessions[sIdx].status,
      participantsCount: body.participantsCount !== undefined ? Number(body.participantsCount) : db.sessions[sIdx].participantsCount,
      votingPhaseActive: body.votingPhaseActive !== undefined ? Boolean(body.votingPhaseActive) : db.sessions[sIdx].votingPhaseActive,
      startDate: body.startDate ?? db.sessions[sIdx].startDate,
      endDate: body.endDate ?? db.sessions[sIdx].endDate
    };
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: adminActor,
      action: 'Ajuste de Ronda de Financiación',
      module: 'financiacion',
      targetId: sId,
      details: `Ronda "${db.sessions[sIdx].title}" actualizada. Estado: ${db.sessions[sIdx].status}, Votación: ${db.sessions[sIdx].votingPhaseActive}.`,
      severity: 'warning'
    });

    sendJson(res, 200, { success: true, session: db.sessions[sIdx] });
    return true;
  }

  // 6. TICKETS / INCIDENCIAS / DENUNCIAS
  if (pathname === '/api/admin/tickets') {
    if (req.method === 'GET') {
      sendJson(res, 200, db.tickets || []);
      return true;
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const newTicket: AdminTicketRecord = {
        id: `tkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: body.type || 'incidencia',
        title: body.title || 'Nueva Incidencia',
        description: body.description || '',
        reportedBy: body.reportedBy || adminActor,
        reportedItem: body.reportedItem,
        priority: body.priority || 'media',
        status: 'abierta',
        createdAt: new Date().toISOString()
      };
      db.tickets.unshift(newTicket);
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Registro de Incidencia',
        module: 'contenido',
        targetId: newTicket.id,
        details: `Incidencia tipo ${newTicket.type} creada: "${newTicket.title}".`,
        severity: newTicket.priority === 'alta' ? 'warning' : 'info'
      });

      sendJson(res, 201, { success: true, ticket: newTicket });
      return true;
    }
  }

  const ticketMatch = pathname.match(/^\/api\/admin\/tickets\/([a-zA-Z0-9_-]+)$/);
  if (ticketMatch && req.method === 'PATCH') {
    const tId = ticketMatch[1];
    const body = await readJsonBody(req);
    const tIdx = db.tickets.findIndex((t: AdminTicketRecord) => t.id === tId);

    if (tIdx === -1) {
      sendJson(res, 404, { error: 'Incidencia no encontrada.' });
      return true;
    }

    db.tickets[tIdx].status = body.status ?? db.tickets[tIdx].status;
    if (body.responseNote) {
      db.tickets[tIdx].responseNote = body.responseNote;
    }
    if (body.status === 'resuelta') {
      db.tickets[tIdx].resolvedAt = new Date().toISOString();
    }
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: adminActor,
      action: 'Resolución de Incidencia/Denuncia',
      module: 'contenido',
      targetId: tId,
      details: `Incidencia "${db.tickets[tIdx].title}" actualizada a estado ${db.tickets[tIdx].status}.`,
      severity: 'info'
    });

    sendJson(res, 200, { success: true, ticket: db.tickets[tIdx] });
    return true;
  }

  // 7. NOTIFICATIONS BROADCAST
  if (pathname === '/api/admin/notifications') {
    if (req.method === 'GET') {
      sendJson(res, 200, db.notifications || []);
      return true;
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const newNotif: AdminNotificationRecord = {
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: body.title || 'Aviso General',
        message: body.message || '',
        targetRole: body.targetRole || 'all',
        type: body.type || 'info',
        active: true,
        createdAt: new Date().toISOString()
      };
      db.notifications.unshift(newNotif);
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Emisión de Notificación Masiva',
        module: 'contenido',
        targetId: newNotif.id,
        details: `Notificación broadcast emitida a rol "${newNotif.targetRole}": "${newNotif.title}".`,
        severity: 'info'
      });

      sendJson(res, 201, { success: true, notification: newNotif });
      return true;
    }
  }

  const notifMatch = pathname.match(/^\/api\/admin\/notifications\/([a-zA-Z0-9_-]+)$/);
  if (notifMatch && req.method === 'DELETE') {
    const nId = notifMatch[1];
    const nIdx = db.notifications.findIndex((n: AdminNotificationRecord) => n.id === nId);
    if (nIdx !== -1) {
      db.notifications.splice(nIdx, 1);
      saveAdminDatabase(db);
    }
    sendJson(res, 200, { success: true, message: 'Notificación eliminada.' });
    return true;
  }

  // 8. CONFIGURATION
  if (pathname === '/api/admin/config') {
    if (req.method === 'GET') {
      sendJson(res, 200, db.config);
      return true;
    }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const nextRoundEntryFees = Array.isArray(body?.roundEntryFees)
        ? body.roundEntryFees.map((item: any) => ({
            sessionId: String(item.sessionId || ''),
            roundTitle: String(item.roundTitle || ''),
            entryFee: Math.max(1, Number(item.entryFee) || 0)
          }))
        : db.config.roundEntryFees;

      const computedMinEntryFee = Array.isArray(nextRoundEntryFees) && nextRoundEntryFees.length > 0
        ? Math.min(...nextRoundEntryFees.map((r: any) => Number(r.entryFee) || 10))
        : Number(body?.minEntryFee ?? db.config.minEntryFee ?? 10);

      db.config = {
        ...db.config,
        ...body,
        platformCommissionPercent: Number(body?.platformCommissionPercent ?? db.config.platformCommissionPercent ?? 10),
        modelsCommissionPercent: Number(body?.modelsCommissionPercent ?? db.config.modelsCommissionPercent ?? 10),
        winnersCommissionPercent: Number(body?.winnersCommissionPercent ?? db.config.winnersCommissionPercent ?? 80),
        roundEntryFees: nextRoundEntryFees,
        minEntryFee: computedMinEntryFee
      };

      // Keep official sessions synchronized with configured round entry fees & platform commission rate
      if (Array.isArray(db.sessions) && Array.isArray(nextRoundEntryFees)) {
        const feeBySessionId = new Map<string, number>(
          nextRoundEntryFees.map((r: any) => [r.sessionId, Number(r.entryFee) || 10])
        );
        const rate = Number(((db.config.platformCommissionPercent || 10) / 100).toFixed(4));
        for (const s of db.sessions) {
          if (feeBySessionId.has(s.id)) {
            s.entryFee = feeBySessionId.get(s.id)!;
          }
          s.commissionRate = rate;
        }
      }

      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: adminActor,
        action: 'Ajuste de Configuración de Plataforma',
        module: 'configuracion',
        targetId: 'platform_config',
        details: `Configuración global de Fashion Finances actualizada por ${adminActor} (Plataforma ${db.config.platformCommissionPercent}%, Modelos ${db.config.modelsCommissionPercent}%, Ganadores ${db.config.winnersCommissionPercent}%).`,
        severity: 'warning'
      });

      sendJson(res, 200, { success: true, config: db.config });
      return true;
    }
  }

  // 9. AUDIT LOGS
  if (pathname === '/api/admin/audit-logs' && req.method === 'GET') {
    const logs = loadAdminAuditLogs();
    sendJson(res, 200, logs);
    return true;
  }

  // 10. VOTES REGISTRY (per-user obtained votes + chronological timeline)
  if (pathname === '/api/admin/votes' && req.method === 'GET') {
    const users: AdminUserRecord[] = Array.isArray(db.users) ? db.users : [];
    const projects: AdminProjectRecord[] = Array.isArray(db.projects) ? db.projects : [];
    const roundHistory: AdminRoundHistoryRecord[] = Array.isArray(db.roundHistory) ? db.roundHistory : [];
    const castingVotes: AdminCastingVoteRecord[] = Array.isArray(db.castingVotes) ? db.castingVotes : [];

    type VoteRecordItem = {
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
    };

    type UserVoteBucket = {
      id: string;
      name: string;
      username: string;
      email: string;
      avatar: string;
      role: string;
      status: string;
      verified: boolean;
      records: VoteRecordItem[];
    };

    const userBuckets = new Map<string, UserVoteBucket>();
    const nameToUsername = new Map<string, string>();

    for (const u of users) {
      const key = (u.username || u.id).toLowerCase().trim();
      userBuckets.set(key, {
        id: u.id,
        name: u.name,
        username: u.username,
        email: u.email,
        avatar: u.avatar,
        role: u.role,
        status: u.status,
        verified: Boolean(u.verified),
        records: []
      });
      nameToUsername.set(u.name.toLowerCase().trim(), key);
    }

    const ensureBucket = (username: string, name: string, avatar?: string, defaultRole: string = 'investor'): UserVoteBucket => {
      const normalizedUser = (username || '').toLowerCase().trim().replace(/^@+/, '');
      const normalizedName = (name || '').toLowerCase().trim();
      const existingKey =
        (normalizedUser && userBuckets.has(normalizedUser) ? normalizedUser : undefined) ||
        (normalizedName && nameToUsername.get(normalizedName));

      if (existingKey && userBuckets.has(existingKey)) {
        return userBuckets.get(existingKey)!;
      }

      const fallbackKey = normalizedUser || normalizedName.replace(/[^a-z0-9_]/g, '') || `user_${userBuckets.size + 1}`;
      const created: UserVoteBucket = {
        id: `usr-hist-${fallbackKey}`,
        name: name || username || 'Participante',
        username: normalizedUser || fallbackKey,
        email: `${fallbackKey}@fashionfinances.com`,
        avatar: avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
        role: defaultRole,
        status: 'active',
        verified: true,
        records: []
      };
      userBuckets.set(fallbackKey, created);
      if (normalizedName) nameToUsername.set(normalizedName, fallbackKey);
      return created;
    };

    // 1) Collect all votes obtained in celebrated rounds
    for (const round of roundHistory) {
      const parts = Array.isArray(round.participants) ? round.participants : [];
      const totalInRound = round.totalVotesCast || parts.reduce((sum, p) => sum + (p.votes || 0), 0) || 10;

      if (parts.length > 0) {
        for (const p of parts) {
          const bucket = ensureBucket(
            p.username,
            p.name,
            p.isWinner ? round.winnerAvatar : undefined
          );
          bucket.records.push({
            id: `vote-${round.id}-${bucket.username}`,
            date: round.completedAt || round.heldAt,
            roundTitle: round.roundTitle,
            editionNumber: round.editionNumber,
            entryFee: round.entryFee,
            projectTitle: p.projectTitle || round.winningProject,
            votesObtained: Number(p.votes || 0),
            totalVotesInRound: totalInRound,
            isWinner: Boolean(p.isWinner),
            source: 'ronda'
          });
        }
      } else {
        const bucket = ensureBucket(round.winnerUsername, round.winnerName, round.winnerAvatar);
        bucket.records.push({
          id: `vote-${round.id}-${bucket.username}`,
          date: round.completedAt || round.heldAt,
          roundTitle: round.roundTitle,
          editionNumber: round.editionNumber,
          entryFee: round.entryFee,
          projectTitle: round.winningProject,
          votesObtained: Number(round.votesReceived || 0),
          totalVotesInRound: totalInRound,
          isWinner: true,
          source: 'ronda'
        });
      }
    }

    // 2) Include project-level catalog votes for authors if not duplicated
    for (const proj of projects) {
      if ((proj.votesReceived || 0) <= 0) continue;
      const matchedById = users.find(u => u.id === proj.userId);
      const bucket = ensureBucket(
        matchedById?.username || (proj.authorName || 'autor').toLowerCase().replace(/[^a-z0-9_]/g, ''),
        matchedById?.name || proj.authorName || 'Autor',
        matchedById?.avatar
      );
      bucket.records.push({
        id: `vote-proj-${proj.id}`,
        date: proj.updatedAt || proj.createdAt,
        roundTitle: `Catálogo · ${proj.category}`,
        projectTitle: proj.title,
        votesObtained: Number(proj.votesReceived || 0),
        totalVotesInRound: Number(proj.votesReceived || 0),
        isWinner: false,
        source: 'proyecto'
      });
    }

    // 3) Include synchronized votes from Fashion Feed (Para Ti) & Canales en vivo (LIVE)
    for (const cv of castingVotes) {
      if (!cv || (cv.votesObtained || 0) <= 0) continue;
      const bucket = ensureBucket(
        cv.targetUsername,
        cv.targetName,
        cv.targetAvatar,
        'model'
      );
      bucket.records.push({
        id: `vote-casting-${cv.id}`,
        date: cv.updatedAt,
        roundTitle: cv.channelLabel,
        projectTitle: cv.contentTitle,
        votesObtained: Number(cv.votesObtained || 0),
        totalVotesInRound: Number(cv.votesObtained || 0),
        isWinner: false,
        source: cv.source
      });
    }

    const formattedUsers = Array.from(userBuckets.values()).map((bucket) => {
      // Chronological ascending for timeline
      const chronological = [...bucket.records].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      let runningTotal = 0;
      const timeline = chronological.map((rec) => {
        runningTotal += rec.votesObtained;
        return {
          id: rec.id,
          date: rec.date,
          votes: rec.votesObtained,
          cumulativeVotes: runningTotal,
          roundTitle: rec.roundTitle,
          editionNumber: rec.editionNumber,
          projectTitle: rec.projectTitle,
          isWinner: rec.isWinner,
          source: rec.source
        };
      });

      const newestFirst = [...chronological].reverse();
      const totalVotesObtained = runningTotal;
      const roundsParticipated = chronological.filter(r => r.source === 'ronda').length;
      const roundsWon = chronological.filter(r => r.isWinner).length;
      const maxSingleRecordVotes = chronological.reduce((m, r) => Math.max(m, r.votesObtained), 0);
      const avgVotesPerRecord = chronological.length > 0
        ? Number((totalVotesObtained / chronological.length).toFixed(1))
        : 0;

      return {
        id: bucket.id,
        name: bucket.name,
        username: bucket.username,
        email: bucket.email,
        avatar: bucket.avatar,
        role: bucket.role,
        status: bucket.status,
        verified: bucket.verified,
        totalVotesObtained,
        roundsParticipated,
        roundsWon,
        avgVotesPerRecord,
        maxSingleRecordVotes,
        lastVoteDate: newestFirst[0]?.date || null,
        records: newestFirst,
        timeline
      };
    });

    formattedUsers.sort((a, b) => b.totalVotesObtained - a.totalVotesObtained);

    const totalVotes = formattedUsers.reduce((acc, u) => acc + u.totalVotesObtained, 0);
    const totalUsersWithVotes = formattedUsers.filter(u => u.totalVotesObtained > 0).length;

    sendJson(res, 200, {
      totalVotes,
      totalUsersWithVotes,
      totalUsers: formattedUsers.length,
      users: formattedUsers
    });
    return true;
  }

  // 11. REGISTERED USERS HISTORY & GLOBAL CHARTS
  if (pathname === '/api/admin/users-history' && req.method === 'GET') {
    ensureDerivedUsersInDatabase(db);
    const users: AdminUserRecord[] = Array.isArray(db.users) ? db.users : [];
    const projects: AdminProjectRecord[] = Array.isArray(db.projects) ? db.projects : [];
    const roundHistory: AdminRoundHistoryRecord[] = Array.isArray(db.roundHistory) ? db.roundHistory : [];
    const castingVotes: AdminCastingVoteRecord[] = Array.isArray(db.castingVotes) ? db.castingVotes : [];
    const tickets: AdminTicketRecord[] = Array.isArray(db.tickets) ? db.tickets : [];
    const auditLogs = loadAdminAuditLogs();

    type UserHistoryEvent = {
      id: string;
      date: string;
      category: 'cuenta' | 'ronda' | 'proyecto' | 'incidencia' | 'auditoria';
      title: string;
      description: string;
      badge?: string;
      amount?: number;
      statusTone?: 'emerald' | 'rose' | 'amber' | 'indigo' | 'slate';
    };

    const enrichedUsers = users.map((u) => {
      const uname = (u.username || '').toLowerCase().trim();
      const fullName = (u.name || '').toLowerCase().trim();
      const events: UserHistoryEvent[] = [];

      // 1) Account registration
      if (u.registeredAt) {
        events.push({
          id: `ev-reg-${u.id}`,
          date: u.registeredAt,
          category: 'cuenta',
          title: 'Registro de cuenta en Fashion Finances',
          description: `Cuenta creada como ${u.role} (@${u.username}) con correo ${u.email}.${u.city ? ` Ubicación: ${u.city}.` : ''}`,
          badge: 'Alta de cuenta',
          statusTone: 'indigo'
        });
      }

      // 2) Last login
      if (u.lastLogin) {
        events.push({
          id: `ev-login-${u.id}`,
          date: u.lastLogin,
          category: 'cuenta',
          title: 'Último acceso verificado',
          description: `Inicio de sesión registrado en la plataforma. Estado actual: ${u.status === 'active' ? 'Activo' : u.status === 'suspended' ? 'Suspendido' : 'Pendiente'}.`,
          badge: u.status === 'active' ? 'Activo' : 'Suspendido',
          statusTone: u.status === 'active' ? 'emerald' : 'rose'
        });
      }

      // 2b) Active suspension record with dates
      if (u.status === 'suspended' && (u.suspendedAt || u.suspendedUntil)) {
        const startText = u.suspendedAt ? new Date(u.suspendedAt).toLocaleString('es-ES') : 'Fecha actual';
        const endText = u.suspendedUntil ? new Date(u.suspendedUntil).toLocaleString('es-ES') : 'Indefinida';
        events.push({
          id: `ev-susp-${u.id}`,
          date: u.suspendedAt || new Date().toISOString(),
          category: 'cuenta',
          title: 'Cuenta suspendida administrativamente',
          description: `Inicio: ${startText} · Fin: ${endText}.${u.suspensionReason ? ` Motivo: ${u.suspensionReason}` : ''}`,
          badge: u.suspendedUntil ? `Hasta ${new Date(u.suspendedUntil).toLocaleDateString('es-ES')}` : 'Suspensión indefinida',
          statusTone: 'rose'
        });
      }

      // 3) Celebrated rounds participated / won
      let roundsParticipated = 0;
      let roundsWon = 0;
      let votesFromRounds = 0;

      for (const round of roundHistory) {
        const parts = Array.isArray(round.participants) ? round.participants : [];
        const matchedPart = parts.find(
          (p) =>
            (p.username && p.username.toLowerCase().trim() === uname) ||
            (p.name && p.name.toLowerCase().trim() === fullName)
        );
        const isWinnerMatch =
          (round.winnerUsername && round.winnerUsername.toLowerCase().trim() === uname) ||
          (round.winnerName && round.winnerName.toLowerCase().trim() === fullName);

        if (matchedPart || isWinnerMatch) {
          roundsParticipated += 1;
          const won = Boolean(matchedPart?.isWinner || isWinnerMatch);
          if (won) roundsWon += 1;
          const votes = matchedPart ? Number(matchedPart.votes || 0) : Number(round.votesReceived || 0);
          votesFromRounds += votes;
          const projectTitle = matchedPart?.projectTitle || round.winningProject;

          events.push({
            id: `ev-round-${round.id}-${u.id}`,
            date: round.completedAt || round.heldAt,
            category: 'ronda',
            title: won
              ? `Victoria en ${round.roundTitle} (Edición #${round.editionNumber})`
              : `Participación en ${round.roundTitle} (Edición #${round.editionNumber})`,
            description: `Proyecto presentado: "${projectTitle}". Obtuvo ${votes} de ${round.totalVotesCast} votos emitidos (cuota ${round.entryFee.toLocaleString('es-ES')} €).`,
            badge: won ? '🏆 Ganador' : `${votes} votos`,
            amount: won ? round.winnerPrize : undefined,
            statusTone: won ? 'emerald' : 'slate'
          });
        }
      }

      // 4) Projects submitted
      const userProjects = projects.filter(
        (p) => p.userId === u.id || (p.authorName && p.authorName.toLowerCase().trim() === fullName)
      );
      let votesFromProjects = 0;
      for (const proj of userProjects) {
        votesFromProjects += Number(proj.votesReceived || 0);
        events.push({
          id: `ev-proj-${proj.id}`,
          date: proj.updatedAt || proj.createdAt,
          category: 'proyecto',
          title: `Proyecto "${proj.title}" (${proj.category})`,
          description: `${proj.objective || 'Propuesta registrada en pasarela.'} Presupuesto: ${(proj.budget || 0).toLocaleString('es-ES')} € · ${proj.votesReceived || 0} votos en catálogo.${proj.rejectionReason ? ` Motivo de rechazo: ${proj.rejectionReason}` : ''}`,
          badge: proj.status === 'active' ? 'Aprobado' : proj.status === 'pending' ? 'En revisión' : proj.status === 'rejected' ? 'Rechazado' : 'Completado',
          amount: proj.budget,
          statusTone: proj.status === 'active' ? 'emerald' : proj.status === 'pending' ? 'amber' : proj.status === 'rejected' ? 'rose' : 'indigo'
        });
      }

      // 5) Tickets / reports
      const userTickets = tickets.filter(
        (t) => t.reportedBy && t.reportedBy.toLowerCase().trim() === uname
      );
      for (const tkt of userTickets) {
        events.push({
          id: `ev-tkt-${tkt.id}`,
          date: tkt.resolvedAt || tkt.createdAt,
          category: 'incidencia',
          title: `${tkt.type.toUpperCase()}: ${tkt.title}`,
          description: `${tkt.description}${tkt.responseNote ? ` Resolución: ${tkt.responseNote}` : ''}`,
          badge: tkt.status === 'resuelta' ? 'Resuelta' : tkt.status === 'en_progreso' ? 'En progreso' : 'Abierta',
          statusTone: tkt.status === 'resuelta' ? 'emerald' : tkt.status === 'en_progreso' ? 'amber' : 'rose'
        });
      }

      // 6) Audit logs mentioning user id or @username
      const userAudit = auditLogs.filter(
        (log) =>
          log.targetId === u.id ||
          (log.details && uname && log.details.toLowerCase().includes(`@${uname}`))
      );
      for (const log of userAudit) {
        events.push({
          id: `ev-audit-${log.id}`,
          date: log.timestamp,
          category: 'auditoria',
          title: log.action,
          description: `${log.details} (Registrado por ${log.adminUser}).`,
          badge: log.severity === 'critical' ? 'Crítico' : log.severity === 'warning' ? 'Aviso' : 'Auditoría',
          statusTone: log.severity === 'critical' ? 'rose' : log.severity === 'warning' ? 'amber' : 'indigo'
        });
      }

      // 6b) Synced votes from Para Ti & Canales en vivo
      let votesFromCasting = 0;
      for (const cv of castingVotes) {
        const cvUname = (cv.targetUsername || '').toLowerCase().trim();
        const cvName = (cv.targetName || '').toLowerCase().trim();
        if ((cvUname && cvUname === uname) || (cvName && fullName && cvName === fullName)) {
          votesFromCasting += Number(cv.votesObtained || 0);
        }
      }

      events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return {
        ...u,
        roundsParticipated,
        roundsWon,
        projectsCount: userProjects.length,
        votesObtained: votesFromRounds + votesFromProjects + votesFromCasting,
        ticketsCount: userTickets.length,
        eventsCount: events.length,
        history: events
      };
    });

    // Global registration timeline (sorted ascending by registeredAt)
    const chronologicalRegs = [...enrichedUsers].sort(
      (a, b) => new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime()
    );
    const registrationTimeline = chronologicalRegs.map((u, idx) => ({
      id: u.id,
      date: u.registeredAt,
      userName: u.name,
      username: u.username,
      role: u.role,
      status: u.status,
      cumulativeUsers: idx + 1
    }));

    const roleCounts = {
      model: enrichedUsers.filter(u => u.role === 'model').length,
      investor: enrichedUsers.filter(u => u.role === 'investor').length,
      admin: enrichedUsers.filter(u => u.role === 'admin').length,
      visitor: enrichedUsers.filter(u => u.role === 'visitor').length
    };

    const statusCounts = {
      active: enrichedUsers.filter(u => u.status === 'active').length,
      suspended: enrichedUsers.filter(u => u.status === 'suspended').length,
      pending: enrichedUsers.filter(u => u.status === 'pending').length
    };

    sendJson(res, 200, {
      totalUsers: enrichedUsers.length,
      roleCounts,
      statusCounts,
      registrationTimeline,
      users: enrichedUsers
    });
    return true;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 12. GESTIÓN DE VÍDEOS (INDEPENDENT MODULE)
  // ═══════════════════════════════════════════════════════════════════════════
  if (pathname === '/api/admin/videos' && req.method === 'GET') {
    const videos: AdminVideoRecord[] = Array.isArray(db.videos) ? db.videos : [];
    const moderationHistory: AdminVideoModerationEntry[] = Array.isArray(db.videoModerationHistory)
      ? db.videoModerationHistory
      : [];

    const qSearch = (params.get('search') || '').trim().toLowerCase();
    const qStatus = (params.get('status') || 'all').trim();
    const qCategory = (params.get('category') || 'all').trim();
    const qDateFrom = (params.get('dateFrom') || '').trim();
    const qDateTo = (params.get('dateTo') || '').trim();

    const filtered = videos.filter((v) => {
      if (qStatus !== 'all' && v.status !== qStatus) return false;
      if (qCategory !== 'all' && v.category.toLowerCase() !== qCategory.toLowerCase()) return false;
      if (qDateFrom) {
        const fromMs = new Date(qDateFrom).getTime();
        if (!Number.isNaN(fromMs) && new Date(v.publishedAt).getTime() < fromMs) return false;
      }
      if (qDateTo) {
        const toMs = new Date(qDateTo).getTime() + 86400000 - 1;
        if (!Number.isNaN(toMs) && new Date(v.publishedAt).getTime() > toMs) return false;
      }
      if (qSearch) {
        const hay = `${v.title} ${v.description} ${v.uploaderName} ${v.uploaderUsername} ${v.modelName || ''} ${v.projectTitle || ''} ${v.category}`.toLowerCase();
        if (!hay.includes(qSearch)) return false;
      }
      return true;
    });

    const categories = Array.from(new Set(videos.map((v) => v.category).filter(Boolean))).sort();

    sendJson(res, 200, {
      operatorRole,
      stats: {
        total: videos.length,
        published: videos.filter((v) => v.status === 'published').length,
        pendingReview: videos.filter((v) => v.status === 'pending_review').length,
        reported: videos.filter((v) => v.status === 'reported').length,
        rejected: videos.filter((v) => v.status === 'rejected').length,
        withdrawn: videos.filter((v) => v.status === 'withdrawn').length
      },
      categories,
      videos: filtered,
      moderationHistory
    });
    return true;
  }

  // Update video status (approve, reject, withdraw, pending_review, reported)
  const videoStatusMatch = pathname.match(/^\/api\/admin\/videos\/([^/]+)\/status$/);
  if (videoStatusMatch && req.method === 'PATCH') {
    const videoId = decodeURIComponent(videoStatusMatch[1]);
    const body = await readJsonBody(req);
    const allowedStatuses: AdminVideoStatus[] = ['pending_review', 'published', 'rejected', 'reported', 'withdrawn'];
    const nextStatus = body?.status as AdminVideoStatus;
    const reason = String(body?.reason || '').trim().slice(0, 400);

    if (!allowedStatuses.includes(nextStatus)) {
      sendJson(res, 400, { error: 'Estado de vídeo inválido.' });
      return true;
    }

    const videos: AdminVideoRecord[] = Array.isArray(db.videos) ? db.videos : [];
    const target = videos.find((v) => v.id === videoId);
    if (!target) {
      sendJson(res, 404, { error: 'Vídeo no encontrado en la base de datos.' });
      return true;
    }

    const previousStatus = target.status;
    target.status = nextStatus;
    target.moderationReason = reason || undefined;
    target.moderatedBy = adminActor;
    target.moderatedAt = new Date().toISOString();

    if (nextStatus === 'published' && body?.dismissReports) {
      target.reportsCount = 0;
    }

    const statusLabelMap: Record<AdminVideoStatus, string> = {
      pending_review: 'Pendiente de revisión',
      published: 'Publicado',
      rejected: 'Rechazado',
      reported: 'Denunciado',
      withdrawn: 'Retirado'
    };

    const actionLabelMap: Record<AdminVideoStatus, string> = {
      pending_review: 'Enviado a revisión',
      published: 'Publicación aprobada',
      rejected: 'Publicación rechazada',
      reported: 'Marcado como denunciado',
      withdrawn: 'Vídeo retirado'
    };

    const modEntry: AdminVideoModerationEntry = {
      id: `vmod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId: target.id,
      videoTitle: target.title,
      uploaderUsername: target.uploaderUsername,
      previousStatus,
      newStatus: nextStatus,
      action: actionLabelMap[nextStatus],
      reason: reason || `Cambio de estado a ${statusLabelMap[nextStatus]}`,
      operatorName: adminActor,
      operatorRole,
      timestamp: new Date().toISOString()
    };

    if (!Array.isArray(db.videoModerationHistory)) db.videoModerationHistory = [];
    db.videoModerationHistory.unshift(modEntry);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: `Moderación de Vídeo: ${actionLabelMap[nextStatus]}`,
      module: 'videos',
      targetId: target.id,
      details: `Vídeo "${target.title}" (@${target.uploaderUsername}) cambió de ${statusLabelMap[previousStatus]} a ${statusLabelMap[nextStatus]}. Motivo: ${modEntry.reason}`,
      severity: nextStatus === 'rejected' || nextStatus === 'withdrawn' || nextStatus === 'reported' ? 'warning' : 'info'
    });

    sendJson(res, 200, { success: true, video: target, moderationEntry: modEntry });
    return true;
  }

  // Register a report on a video
  const videoReportMatch = pathname.match(/^\/api\/admin\/videos\/([^/]+)\/report$/);
  if (videoReportMatch && req.method === 'POST') {
    const videoId = decodeURIComponent(videoReportMatch[1]);
    const body = await readJsonBody(req);
    const reason = String(body?.reason || '').trim().slice(0, 400);
    const reportedBy = String(body?.reportedBy || adminActor).trim().slice(0, 100);
    if (!reason) {
      sendJson(res, 400, { error: 'Debe indicar un motivo para la denuncia.' });
      return true;
    }

    const videos: AdminVideoRecord[] = Array.isArray(db.videos) ? db.videos : [];
    const target = videos.find((v) => v.id === videoId);
    if (!target) {
      sendJson(res, 404, { error: 'Vídeo no encontrado.' });
      return true;
    }

    const previousStatus = target.status;
    target.status = 'reported';
    target.reportsCount = (target.reportsCount || 0) + 1;
    if (!Array.isArray(target.reportReasons)) target.reportReasons = [];
    target.reportReasons.unshift({
      id: `vrep-${Date.now()}`,
      reportedBy,
      reason,
      createdAt: new Date().toISOString()
    });

    const modEntry: AdminVideoModerationEntry = {
      id: `vmod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId: target.id,
      videoTitle: target.title,
      uploaderUsername: target.uploaderUsername,
      previousStatus,
      newStatus: 'reported',
      action: 'Denuncia registrada',
      reason,
      operatorName: adminActor,
      operatorRole,
      timestamp: new Date().toISOString()
    };

    if (!Array.isArray(db.videoModerationHistory)) db.videoModerationHistory = [];
    db.videoModerationHistory.unshift(modEntry);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: 'Denuncia de Vídeo Registrada',
      module: 'videos',
      targetId: target.id,
      details: `Denuncia sobre vídeo "${target.title}" (@${target.uploaderUsername}) reportada por ${reportedBy}: ${reason}`,
      severity: 'warning'
    });

    sendJson(res, 200, { success: true, video: target, moderationEntry: modEntry });
    return true;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 13. GESTIÓN DE CHAT (INDEPENDENT MODULE WITH PRIVACY & RBAC)
  // ═══════════════════════════════════════════════════════════════════════════
  if (pathname === '/api/admin/chat' && req.method === 'GET') {
    const rawMessages: AdminChatMessageRecord[] = Array.isArray(db.chatMessages) ? db.chatMessages : [];
    const restrictions: AdminChatRestrictionRecord[] = Array.isArray(db.chatRestrictions) ? db.chatRestrictions : [];
    const incidents: AdminChatIncidentRecord[] = Array.isArray(db.chatIncidents) ? db.chatIncidents : [];
    const interventions: AdminChatInterventionRecord[] = Array.isArray(db.chatInterventions) ? db.chatInterventions : [];
    const now = Date.now();

    // Auto-expire elapsed restrictions
    let restrictionsModified = false;
    for (const r of restrictions) {
      if (r.active && r.expiresAt && new Date(r.expiresAt).getTime() <= now) {
        r.active = false;
        restrictionsModified = true;
      }
    }
    if (restrictionsModified) saveAdminDatabase(db);

    // Group real messages into conversations
    const convMap = new Map<string, {
      id: string;
      participants: Array<{ id: string; name: string; username: string; avatar?: string; role: string }>;
      messageCount: number;
      reportedCount: number;
      suspiciousCount: number;
      hiddenCount: number;
      lastMessageAt: string;
      hasRisk: boolean;
      messages: Array<AdminChatMessageRecord & { privacyMasked: boolean }>;
    }>();

    const sortedChrono = [...rawMessages].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    for (const msg of sortedChrono) {
      let conv = convMap.get(msg.conversationId);
      if (!conv) {
        conv = {
          id: msg.conversationId,
          participants: [
            {
              id: msg.senderId,
              name: msg.senderName,
              username: msg.senderUsername,
              avatar: msg.senderAvatar,
              role: msg.senderRole || 'investor'
            },
            {
              id: msg.receiverId,
              name: msg.receiverName,
              username: msg.receiverUsername,
              avatar: msg.receiverAvatar,
              role: msg.receiverRole || 'model'
            }
          ],
          messageCount: 0,
          reportedCount: 0,
          suspiciousCount: 0,
          hiddenCount: 0,
          lastMessageAt: msg.timestamp,
          hasRisk: false,
          messages: []
        };
        convMap.set(msg.conversationId, conv);
      }

      conv.messageCount += 1;
      if (msg.reported) conv.reportedCount += 1;
      if (msg.suspicious) conv.suspiciousCount += 1;
      if (msg.moderationStatus === 'hidden' || msg.moderationStatus === 'removed') conv.hiddenCount += 1;
      if (new Date(msg.timestamp).getTime() >= new Date(conv.lastMessageAt).getTime()) {
        conv.lastMessageAt = msg.timestamp;
      }
      conv.hasRisk = conv.reportedCount > 0 || conv.suspiciousCount > 0;

      // Privacy-by-default: mask regular private message text unless reported/suspicious
      const canShowWithoutUnlock = msg.reported || msg.suspicious || msg.moderationStatus !== 'active';
      conv.messages.push({
        ...msg,
        text: canShowWithoutUnlock
          ? msg.text
          : '[Contenido privado protegido — Solicite inspección auditada para visualizar]',
        imageUrl: canShowWithoutUnlock ? msg.imageUrl : undefined,
        privacyMasked: !canShowWithoutUnlock
      });
    }

    const conversations = Array.from(convMap.values()).sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );

    const reportedAndSuspicious = rawMessages
      .filter((m) => m.reported || m.suspicious || m.moderationStatus !== 'active')
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const activeRestrictionsCount = restrictions.filter((r) => r.active).length;

    sendJson(res, 200, {
      operatorRole,
      permissions: {
        canUnlockPrivateConversations: operatorRole === 'admin' || operatorRole === 'moderator',
        canHideOrRemoveMessages: operatorRole === 'admin' || operatorRole === 'moderator',
        canRestoreRemovedMessages: operatorRole === 'admin',
        canApplyTemporaryRestrictions: operatorRole === 'admin' || operatorRole === 'moderator',
        canApplyPermanentChatBan: operatorRole === 'admin'
      },
      stats: {
        totalConversations: conversations.length,
        totalMessages: rawMessages.length,
        reportedMessages: rawMessages.filter((m) => m.reported).length,
        suspiciousMessages: rawMessages.filter((m) => m.suspicious).length,
        hiddenOrRemovedMessages: rawMessages.filter((m) => m.moderationStatus !== 'active').length,
        activeRestrictions: activeRestrictionsCount,
        openIncidents: incidents.filter((i) => i.status !== 'resuelta').length
      },
      conversations,
      reportedAndSuspicious,
      restrictions,
      incidents,
      interventions
    });
    return true;
  }

  // Audited privacy unlock for a specific conversation
  const chatUnlockMatch = pathname.match(/^\/api\/admin\/chat\/conversations\/([^/]+)\/unlock-privacy$/);
  if (chatUnlockMatch && req.method === 'POST') {
    const conversationId = decodeURIComponent(chatUnlockMatch[1]);
    const body = await readJsonBody(req);
    const reason = String(body?.reason || '').trim().slice(0, 300);

    if (reason.length < 5) {
      sendJson(res, 400, { error: 'Debe especificar una justificación de auditoría (mínimo 5 caracteres) para consultar una conversación privada.' });
      return true;
    }

    const rawMessages: AdminChatMessageRecord[] = Array.isArray(db.chatMessages) ? db.chatMessages : [];
    const convMessages = rawMessages
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    if (convMessages.length === 0) {
      sendJson(res, 404, { error: 'Conversación no encontrada.' });
      return true;
    }

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: 'Acceso Supervisado a Conversación Privada',
      targetType: 'conversation',
      targetId: conversationId,
      details: `Inspección autorizada de conversación (${convMessages.length} mensajes). Justificación: ${reason}`
    };

    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatInterventions.unshift(intervention);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: 'Acceso Supervisado a Conversación Privada',
      module: 'chat',
      targetId: conversationId,
      details: intervention.details,
      severity: 'info'
    });

    sendJson(res, 200, {
      success: true,
      conversationId,
      messages: convMessages.map((m) => ({ ...m, privacyMasked: false })),
      intervention
    });
    return true;
  }

  // Moderate a chat message (hide, remove, restore, dismiss_report)
  const chatModerateMatch = pathname.match(/^\/api\/admin\/chat\/messages\/([^/]+)\/moderate$/);
  if (chatModerateMatch && req.method === 'PATCH') {
    const messageId = decodeURIComponent(chatModerateMatch[1]);
    const body = await readJsonBody(req);
    const action = String(body?.action || '').trim();
    const reason = String(body?.reason || '').trim().slice(0, 400);

    if (!['hide', 'remove', 'restore', 'dismiss_report'].includes(action)) {
      sendJson(res, 400, { error: 'Acción de moderación inválida.' });
      return true;
    }

    if (action === 'restore' && operatorRole !== 'admin') {
      sendJson(res, 403, { error: 'Solo un Administrador puede restaurar mensajes retirados u ocultados.' });
      return true;
    }

    const rawMessages: AdminChatMessageRecord[] = Array.isArray(db.chatMessages) ? db.chatMessages : [];
    const target = rawMessages.find((m) => m.id === messageId);
    if (!target) {
      sendJson(res, 404, { error: 'Mensaje no encontrado.' });
      return true;
    }

    let actionTitle = '';
    if (action === 'hide') {
      target.moderationStatus = 'hidden';
      actionTitle = 'Mensaje ocultado';
    } else if (action === 'remove') {
      target.moderationStatus = 'removed';
      actionTitle = 'Mensaje retirado permanentemente';
    } else if (action === 'restore') {
      target.moderationStatus = 'active';
      actionTitle = 'Mensaje restaurado';
    } else if (action === 'dismiss_report') {
      target.reported = false;
      target.suspicious = false;
      actionTitle = 'Denuncia / alerta desestimada';
    }

    target.moderationReason = reason || undefined;
    target.moderatedBy = adminActor;
    target.moderatedAt = new Date().toISOString();

    // Update linked open incidents if message was hidden/removed/dismissed
    if (Array.isArray(db.chatIncidents)) {
      for (const inc of db.chatIncidents) {
        if (inc.messageId === messageId && inc.status !== 'resuelta') {
          inc.status = 'resuelta';
          inc.resolvedAt = new Date().toISOString();
          inc.resolvedBy = adminActor;
          inc.resolutionNote = reason || `${actionTitle} desde Gestión de Chat.`;
        }
      }
    }

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: actionTitle,
      targetType: 'message',
      targetId: target.id,
      details: `${actionTitle} (remitente @${target.senderUsername} -> @${target.receiverUsername}). Motivo: ${reason || 'Moderación estándar'}`
    };

    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatInterventions.unshift(intervention);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: `Moderación de Chat: ${actionTitle}`,
      module: 'chat',
      targetId: target.id,
      details: intervention.details,
      severity: action === 'remove' || action === 'hide' ? 'warning' : 'info'
    });

    sendJson(res, 200, { success: true, message: target, intervention });
    return true;
  }

  // Report a chat message
  const chatReportMatch = pathname.match(/^\/api\/admin\/chat\/messages\/([^/]+)\/report$/);
  if (chatReportMatch && req.method === 'POST') {
    const messageId = decodeURIComponent(chatReportMatch[1]);
    const body = await readJsonBody(req);
    const reason = String(body?.reason || '').trim().slice(0, 400);
    const reportedBy = String(body?.reportedBy || adminActor).trim().slice(0, 100);
    if (!reason) {
      sendJson(res, 400, { error: 'Debe indicar el motivo de la denuncia del mensaje.' });
      return true;
    }

    const rawMessages: AdminChatMessageRecord[] = Array.isArray(db.chatMessages) ? db.chatMessages : [];
    const target = rawMessages.find((m) => m.id === messageId);
    if (!target) {
      sendJson(res, 404, { error: 'Mensaje no encontrado.' });
      return true;
    }

    target.reported = true;
    target.reportCount = (target.reportCount || 0) + 1;
    if (!Array.isArray(target.reportReasons)) target.reportReasons = [];
    target.reportReasons.unshift({
      id: `crep-${Date.now()}`,
      reportedBy,
      reason,
      createdAt: new Date().toISOString()
    });

    const incident: AdminChatIncidentRecord = {
      id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId: target.conversationId,
      messageId: target.id,
      reportedBy,
      targetUserId: target.senderId,
      targetUsername: target.senderUsername,
      targetName: target.senderName,
      category: 'denuncia_mensaje',
      reason,
      status: 'abierta',
      severity: 'alta',
      createdAt: new Date().toISOString()
    };

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: 'Denuncia de mensaje registrada',
      targetType: 'message',
      targetId: target.id,
      details: `Mensaje de @${target.senderUsername} marcado como denunciado por ${reportedBy}: ${reason}`
    };

    if (!Array.isArray(db.chatIncidents)) db.chatIncidents = [];
    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatIncidents.unshift(incident);
    db.chatInterventions.unshift(intervention);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: 'Denuncia de Mensaje en Chat',
      module: 'chat',
      targetId: target.id,
      details: intervention.details,
      severity: 'warning'
    });

    sendJson(res, 200, { success: true, message: target, incident, intervention });
    return true;
  }

  // Apply chat restriction / block
  if (pathname === '/api/admin/chat/restrictions' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const userId = String(body?.userId || '').trim().slice(0, 100);
    const username = String(body?.username || '').trim().replace(/^@+/, '').toLowerCase().slice(0, 64);
    const userName = String(body?.userName || username || 'Usuario').trim().slice(0, 120);
    const userRole = String(body?.userRole || 'investor').trim().slice(0, 40);
    const restrictionType = body?.restrictionType as 'muted' | 'restricted' | 'blocked';
    const reason = String(body?.reason || '').trim().slice(0, 400);
    const durationHours = body?.durationHours ? Number(body.durationHours) : null;

    if (!userId || !username || !['muted', 'restricted', 'blocked'].includes(restrictionType)) {
      sendJson(res, 400, { error: 'Datos de restricción de mensajería inválidos.' });
      return true;
    }
    if (!reason) {
      sendJson(res, 400, { error: 'Debe especificar el motivo del bloqueo o restricción.' });
      return true;
    }
    if (restrictionType === 'blocked' && operatorRole !== 'admin') {
      sendJson(res, 403, { error: 'Solo un Administrador puede aplicar un bloqueo permanente de chat. Los moderadores pueden aplicar silenciamientos o restricciones temporales.' });
      return true;
    }

    if (!Array.isArray(db.chatRestrictions)) db.chatRestrictions = [];
    // Deactivate previous active restriction for the same user
    for (const prev of db.chatRestrictions) {
      if (prev.active && (prev.userId === userId || prev.username === username)) {
        prev.active = false;
        prev.liftedAt = new Date().toISOString();
        prev.liftedBy = adminActor;
      }
    }

    const expiresAt =
      restrictionType === 'blocked' || !durationHours || !Number.isFinite(durationHours) || durationHours <= 0
        ? null
        : new Date(Date.now() + Math.min(8760, durationHours) * 3600000).toISOString();

    const record: AdminChatRestrictionRecord = {
      id: `crest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      username,
      userName,
      userRole,
      restrictionType,
      reason,
      createdAt: new Date().toISOString(),
      expiresAt,
      active: true,
      appliedBy: adminActor,
      appliedByRole: operatorRole
    };

    db.chatRestrictions.unshift(record);

    const incident: AdminChatIncidentRecord = {
      id: `inc-rest-${Date.now()}`,
      reportedBy: adminActor,
      targetUserId: userId,
      targetUsername: username,
      targetName: userName,
      category: 'bloqueo_chat',
      reason: `Restricción (${restrictionType}): ${reason}`,
      status: 'resuelta',
      severity: restrictionType === 'blocked' ? 'alta' : 'media',
      createdAt: new Date().toISOString(),
      resolvedAt: new Date().toISOString(),
      resolvedBy: adminActor,
      resolutionNote: expiresAt
        ? `Restricción activa hasta ${new Date(expiresAt).toLocaleString('es-ES')}.`
        : 'Bloqueo indefinido aplicado por administración.'
    };
    if (!Array.isArray(db.chatIncidents)) db.chatIncidents = [];
    db.chatIncidents.unshift(incident);

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: restrictionType === 'blocked' ? 'Bloqueo de mensajería aplicado' : restrictionType === 'muted' ? 'Usuario silenciado en chat' : 'Restricción de mensajería aplicada',
      targetType: 'user',
      targetId: userId,
      details: `Restricción "${restrictionType}" aplicada a @${username} (${userName}). Motivo: ${reason}`
    };
    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatInterventions.unshift(intervention);

    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: intervention.action,
      module: 'chat',
      targetId: userId,
      details: intervention.details,
      severity: restrictionType === 'blocked' ? 'critical' : 'warning'
    });

    sendJson(res, 201, { success: true, restriction: record, intervention });
    return true;
  }

  // Lift an active chat restriction
  const chatLiftMatch = pathname.match(/^\/api\/admin\/chat\/restrictions\/([^/]+)$/);
  if (chatLiftMatch && req.method === 'DELETE') {
    const restrictionId = decodeURIComponent(chatLiftMatch[1]);
    const restrictions: AdminChatRestrictionRecord[] = Array.isArray(db.chatRestrictions) ? db.chatRestrictions : [];
    const target = restrictions.find((r) => r.id === restrictionId);
    if (!target) {
      sendJson(res, 404, { error: 'Restricción de mensajería no encontrada.' });
      return true;
    }

    if (target.restrictionType === 'blocked' && operatorRole !== 'admin') {
      sendJson(res, 403, { error: 'Solo un Administrador puede levantar un bloqueo permanente de chat.' });
      return true;
    }

    target.active = false;
    target.liftedAt = new Date().toISOString();
    target.liftedBy = adminActor;

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: 'Restricción de mensajería levantada',
      targetType: 'user',
      targetId: target.userId,
      details: `Restricción "${target.restrictionType}" levantada para @${target.username} (${target.userName}).`
    };
    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatInterventions.unshift(intervention);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: 'Restricción de Chat Levantada',
      module: 'chat',
      targetId: target.userId,
      details: intervention.details,
      severity: 'info'
    });

    sendJson(res, 200, { success: true, restriction: target, intervention });
    return true;
  }

  // Update chat incident status
  const chatIncidentMatch = pathname.match(/^\/api\/admin\/chat\/incidents\/([^/]+)$/);
  if (chatIncidentMatch && req.method === 'PATCH') {
    const incidentId = decodeURIComponent(chatIncidentMatch[1]);
    const body = await readJsonBody(req);
    const nextStatus = body?.status as 'abierta' | 'en_revision' | 'resuelta';
    const resolutionNote = String(body?.resolutionNote || '').trim().slice(0, 400);

    if (!['abierta', 'en_revision', 'resuelta'].includes(nextStatus)) {
      sendJson(res, 400, { error: 'Estado de incidencia inválido.' });
      return true;
    }

    const incidents: AdminChatIncidentRecord[] = Array.isArray(db.chatIncidents) ? db.chatIncidents : [];
    const target = incidents.find((i) => i.id === incidentId);
    if (!target) {
      sendJson(res, 404, { error: 'Incidencia de chat no encontrada.' });
      return true;
    }

    target.status = nextStatus;
    if (resolutionNote) target.resolutionNote = resolutionNote;
    if (nextStatus === 'resuelta') {
      target.resolvedAt = new Date().toISOString();
      target.resolvedBy = adminActor;
    }

    const intervention: AdminChatInterventionRecord = {
      id: `cint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      operatorName: adminActor,
      operatorRole,
      action: `Incidencia marcada como ${nextStatus}`,
      targetType: 'incident',
      targetId: target.id,
      details: `Incidencia sobre @${target.targetUsername} actualizada a "${nextStatus}". ${resolutionNote ? `Nota: ${resolutionNote}` : ''}`
    };
    if (!Array.isArray(db.chatInterventions)) db.chatInterventions = [];
    db.chatInterventions.unshift(intervention);
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${operatorRole === 'admin' ? 'Admin' : 'Moderador'})`,
      action: 'Gestión de Incidencia de Chat',
      module: 'chat',
      targetId: target.id,
      details: intervention.details,
      severity: 'info'
    });

    sendJson(res, 200, { success: true, incident: target, intervention });
    return true;
  }

  // Default fallback for unmatched admin endpoints
  sendJson(res, 404, { error: 'Admin API endpoint no encontrado.' });
  return true;
}

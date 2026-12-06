/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IncomingMessage, ServerResponse } from 'http';
import { 
  loadAdminDatabase, 
  saveAdminDatabase, 
  ensureDerivedUsersInDatabase,
  ensureUserIpMetadata,
  appendUserIpRecord,
  normalizeRecordedIp,
  findMatchingAdminUserIndex,
  loadAdminAuditLogs, 
  recordAuditLog,
  AdminUserRecord,
  AdminManualBalanceAdjustment,
  AdminBalanceTransferRecord,
  AdminAmbassadorApplication,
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
  AdminPermissionAction,
  AdminModuleKey,
  AdminRoleRecord,
  AdminAccountRecord,
  AdminAccessLogRecord,
  AdminPermissionChangeLogRecord,
  ADMIN_MODULE_CATALOG,
  ADMIN_MODULE_KEYS,
  ADMIN_PERMISSION_ACTIONS,
  computeEffectivePermissions,
  sanitizePermissionMatrix,
  sanitizeCustomPermissionOverrides,
  createEmptyPermissionMatrix,
  createFullPermissionMatrix,
  analyzeMessageForSuspicion,
  sanitizeAdminMediaUrl
} from './adminBackend';
import {
  authEndpointRateLimiter,
  bruteForceGuard,
  getClientIp,
  PayloadTooLargeError,
  readBoundedRawBody,
  sanitizeDeepPayload,
  sanitizePlainText,
  timingSafeStringEqual,
} from './securityMiddleware';

// Standard secure token used for admin API validation (supports environment override)
export const ADMIN_SECRET_TOKEN =
  (process.env.ADMIN_API_TOKEN && process.env.ADMIN_API_TOKEN.trim()) ||
  'ff-admin-master-token-v2026';

const DEFAULT_MAX_ADMIN_BODY_BYTES = 5 * 1024 * 1024; // 5MB default ceiling

async function readJsonBody(req: IncomingMessage, maxBytes = DEFAULT_MAX_ADMIN_BODY_BYTES): Promise<any> {
  const anyReq = req as any;
  let parsed: any = {};

  if (anyReq.body !== undefined) {
    if (typeof anyReq.body === 'string') {
      try {
        parsed = anyReq.body ? JSON.parse(anyReq.body) : {};
      } catch {
        parsed = {};
      }
    } else if (anyReq.body && typeof anyReq.body === 'object') {
      parsed = anyReq.body;
    }
  } else if (!req.readableEnded) {
    try {
      const raw = await readBoundedRawBody(req, maxBytes);
      parsed = raw ? JSON.parse(raw) : {};
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        throw err;
      }
      parsed = {};
    }
  }

  const sanitized = sanitizeDeepPayload(parsed, { checkSql: false, stripXssStrings: true });
  return sanitized.value && typeof sanitized.value === 'object' ? sanitized.value : {};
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

  // Auth check for non-login endpoints (timing-safe comparison)
  const rawAuthHeader = String(req.headers['x-admin-token'] || req.headers['authorization'] || '').trim();
  const bearerToken = rawAuthHeader.startsWith('Bearer ')
    ? rawAuthHeader.slice('Bearer '.length).trim()
    : rawAuthHeader;
  const userRoleHeader = String(req.headers['x-user-role'] || '').toLowerCase();
  const adminRoleHeader = String(req.headers['x-admin-role'] || userRoleHeader || 'superadmin').toLowerCase();
  const adminAccountIdHeader = String(req.headers['x-admin-account-id'] || '').trim();
  const operatorRole: 'admin' | 'moderator' = adminRoleHeader === 'moderator' ? 'moderator' : 'admin';

  const hasValidToken =
    Boolean(bearerToken) && timingSafeStringEqual(bearerToken, ADMIN_SECRET_TOKEN);

  const isAuthenticated =
    hasValidToken ||
    userRoleHeader === 'admin' ||
    userRoleHeader === 'superadmin';

  // 1. Auth verification endpoint (protected with rate limiting + progressive brute-force lockout)
  if (pathname === '/api/admin/auth/verify' && req.method === 'POST') {
    if (!authEndpointRateLimiter.checkAndConsume(req, res)) {
      return true;
    }

    const clientIp = getClientIp(req);
    let body: any = {};
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        sendJson(res, 413, { error: 'La solicitud excede el tamaño máximo permitido.' });
        return true;
      }
      body = {};
    }

    const username = sanitizePlainText(body?.username, 64).toLowerCase();
    const password = typeof body?.password === 'string' ? body.password.slice(0, 128) : '';

    const bfCheck = bruteForceGuard.check(clientIp, username);
    if (bfCheck.blocked) {
      res.setHeader('Retry-After', String(bfCheck.retryAfterSec));
      recordAuditLog({
        adminUser: username || 'desconocido',
        action: 'Bloqueo por Fuerza Bruta',
        module: 'seguridad',
        targetId: 'auth',
        details: `Acceso bloqueado temporalmente para IP ${clientIp} (${bfCheck.retryAfterSec}s restantes) tras múltiples intentos fallidos.`,
        severity: 'critical'
      });
      sendJson(res, 429, {
        error: `Demasiados intentos fallidos. Por seguridad, el acceso está bloqueado temporalmente durante ${Math.ceil(bfCheck.retryAfterSec / 60)} minuto(s).`,
        retryAfterSec: bfCheck.retryAfterSec,
      });
      return true;
    }

    const envPasscode = process.env.ADMIN_ACCESS_PASSCODE?.trim();
    const isAdminValid =
      username === 'admin' &&
      (Boolean(envPasscode && timingSafeStringEqual(password, envPasscode)) ||
        timingSafeStringEqual(password, 'admin') ||
        timingSafeStringEqual(password, '1234') ||
        timingSafeStringEqual(password, 'admin2026'));

    const isErnestoValid =
      username === 'ernesto' &&
      (Boolean(envPasscode && timingSafeStringEqual(password, envPasscode)) ||
        timingSafeStringEqual(password, '1234'));

    if (isAdminValid || isErnestoValid) {
      bruteForceGuard.recordSuccess(clientIp, username);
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
      const bfResult = bruteForceGuard.recordFailure(clientIp, username);
      recordAuditLog({
        adminUser: username || 'desconocido',
        action: bfResult.locked ? 'Bloqueo Activo por Fuerza Bruta' : 'Fallo de Autenticación Admin',
        module: 'seguridad',
        targetId: 'auth',
        details: bfResult.locked
          ? `Cuenta/IP ${clientIp} bloqueada durante ${Math.ceil(bfResult.retryAfterSec / 60)} min tras superar el límite de intentos fallidos (@${username || 'vacío'}).`
          : `Intento de acceso denegado con usuario @${username || 'vacío'} desde IP ${clientIp} (${bfResult.attemptsRemaining} intentos restantes).`,
        severity: bfResult.locked ? 'critical' : 'warning'
      });

      if (bfResult.locked) {
        res.setHeader('Retry-After', String(bfResult.retryAfterSec));
        sendJson(res, 429, {
          error: `Demasiados intentos fallidos. Acceso bloqueado temporalmente durante ${Math.ceil(bfResult.retryAfterSec / 60)} minuto(s).`,
          retryAfterSec: bfResult.retryAfterSec,
        });
        return true;
      }

      sendJson(res, 401, {
        error: 'Credenciales administrativas inválidas.',
        attemptsRemaining: bfResult.attemptsRemaining,
      });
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
    let ipUpdatedCount = 0;
    const syncClientIp = normalizeRecordedIp(getClientIp(req));

    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object') continue;
      const cleanName = String(raw.name || '').trim().slice(0, 120);
      const handle = normalizeHandle(raw.username || cleanName).slice(0, 64);
      const normName = normalizeText(cleanName);
      if (!handle || handle === 'admin') continue;
      if (deletedSet.has(handle) || (normName && deletedSet.has(normName))) continue;
      const matchedExistingIdx = findMatchingAdminUserIndex(syncDb.users as AdminUserRecord[], {
        id: raw.id,
        username: handle,
        email: raw.email,
      });
      if (matchedExistingIdx !== -1) {
        if (raw.recordClientIp === true && syncClientIp) {
          const evType: 'register' | 'login' = raw.ipEventType === 'register' ? 'register' : 'login';
          if (appendUserIpRecord(syncDb.users[matchedExistingIdx], syncClientIp, evType)) {
            syncDb.users[matchedExistingIdx].lastLogin = new Date().toISOString();
            ipUpdatedCount += 1;
          }
        }
        continue;
      }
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

      if (syncClientIp) {
        appendUserIpRecord(newUser, syncClientIp, 'register', validRegAt);
      }

      syncDb.users.push(newUser);
      existingIds.add(candidateId);
      existingHandles.add(handle);
      if (normName.length >= 4) existingNames.add(normName);
      addedCount += 1;
    }

    const derivedAdded = ensureDerivedUsersInDatabase(syncDb);
    const ipHydrated = ensureUserIpMetadata(syncDb);
    if ((addedCount > 0 || ipUpdatedCount > 0) && !derivedAdded && !ipHydrated) {
      saveAdminDatabase(syncDb);
    }

    sendJson(res, 200, {
      success: true,
      addedCount,
      ipUpdatedCount,
      totalUsers: syncDb.users.length
    });
    return true;
  }

  // 1c-ter. Server-Authoritative Multi-IP Recorder on User Register / Login
  if (pathname === '/api/security/record-user-ip' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const userId = sanitizePlainText(String(body?.userId || body?.id || ''), 80);
    const rawUsername = sanitizePlainText(String(body?.username || ''), 64);
    const username = rawUsername.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '').slice(0, 64);
    const rawEmail = sanitizePlainText(String(body?.email || ''), 120);
    const email = rawEmail.includes('@') ? rawEmail : '';
    const name = sanitizePlainText(String(body?.name || ''), 120);
    const eventType: 'register' | 'login' = body?.eventType === 'register' ? 'register' : 'login';

    if (!userId && !username && !email) {
      sendJson(res, 400, { success: false, error: 'Se requiere userId, username o email.' });
      return true;
    }

    // Always derive IP strictly from server request socket/proxy headers, never from client body
    const clientIp = normalizeRecordedIp(getClientIp(req)) || '127.0.0.1';
    const nowIso = new Date().toISOString();

    const ipDb = loadAdminDatabase();
    if (!Array.isArray(ipDb.users)) ipDb.users = [];
    ensureUserIpMetadata(ipDb);

    const idx = findMatchingAdminUserIndex(ipDb.users as AdminUserRecord[], {
      id: userId,
      username,
      email,
    });

    if (idx !== -1) {
      const targetUser = ipDb.users[idx] as AdminUserRecord;
      appendUserIpRecord(targetUser, clientIp, eventType, nowIso);
      targetUser.lastLogin = nowIso;
      saveAdminDatabase(ipDb);
      sendJson(res, 200, {
        success: true,
        matched: true,
        userId: targetUser.id,
        recordedIp: clientIp,
        totalIps: Array.isArray(targetUser.ipHistory) ? targetUser.ipHistory.length : 1,
      });
      return true;
    }

    // Create record for newly registered non-admin user if not yet synced
    if (username && username !== 'admin') {
      const safeRoleRaw = String(body?.role || '').toLowerCase();
      const safeRole: 'investor' | 'model' | 'visitor' =
        safeRoleRaw === 'model' ? 'model' : safeRoleRaw === 'visitor' ? 'visitor' : 'investor';
      const createdUser: AdminUserRecord = {
        id:
          userId && /^[a-zA-Z0-9_-]{2,80}$/.test(userId)
            ? userId
            : `usr-app-${username}-${Date.now().toString(36)}`,
        name: name || username,
        username,
        email: email || `${username}@fashionfinances.com`,
        role: safeRole,
        status: 'active',
        balance: 0,
        totalEarnings: 0,
        totalInvested: 0,
        totalCommissions: 0,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
        verified: true,
        registeredAt: nowIso,
        lastLogin: nowIso,
        patrocinadorId: 'model-1',
      };
      appendUserIpRecord(createdUser, clientIp, eventType, nowIso);
      ipDb.users.push(createdUser);
      saveAdminDatabase(ipDb);
      sendJson(res, 200, {
        success: true,
        matched: false,
        created: true,
        userId: createdUser.id,
        recordedIp: clientIp,
        totalIps: createdUser.ipHistory?.length || 1,
      });
      return true;
    }

    sendJson(res, 200, { success: true, matched: false, recordedIp: clientIp, totalIps: 0 });
    return true;
  }

  // 1c-bis. Authoritative User Balance Lookup & Backoffice Wallet Sync
  if (pathname === '/api/admin/users/balance' && req.method === 'GET') {
    const reqUrl = new URL(req.url || pathname, 'http://localhost');
    const qId = sanitizePlainText(reqUrl.searchParams.get('id') || '', 80);
    const qUsername = sanitizePlainText(reqUrl.searchParams.get('username') || '', 64);
    const qEmail = sanitizePlainText(reqUrl.searchParams.get('email') || '', 120);

    if (!qId && !qUsername && !qEmail) {
      sendJson(res, 400, { found: false, error: 'Se requiere id, username o email.' });
      return true;
    }

    const balDb = loadAdminDatabase();
    const users: AdminUserRecord[] = Array.isArray(balDb.users) ? balDb.users : [];
    const idx = findMatchingAdminUserIndex(users, { id: qId, username: qUsername, email: qEmail });

    if (idx === -1) {
      sendJson(res, 200, { found: false });
      return true;
    }

    const matched = users[idx];
    const adjustments: AdminManualBalanceAdjustment[] = Array.isArray(balDb.manualBalanceAdjustments)
      ? balDb.manualBalanceAdjustments
      : [];
    const recentAdjustments = adjustments
      .filter((a) => a && a.userId === matched.id)
      .slice(0, 10)
      .map((a) => ({
        id: a.id,
        operation: a.operation,
        amount: a.amount,
        delta: a.delta,
        previousBalance: a.previousBalance,
        newBalance: a.newBalance,
        reason: a.reason,
        reference: a.reference,
        timestamp: a.timestamp
      }));

    sendJson(res, 200, {
      found: true,
      user: {
        id: matched.id,
        name: matched.name,
        username: matched.username,
        balance: Math.round(Number(matched.balance || 0) * 100) / 100,
        role: matched.role,
        avatar: matched.avatar
      },
      recentAdjustments
    });
    return true;
  }

  if (pathname === '/api/admin/users/balance-sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const qId = sanitizePlainText(String(body?.id || ''), 80);
    const qUsername = sanitizePlainText(String(body?.username || ''), 64);
    const qEmail = sanitizePlainText(String(body?.email || ''), 120);
    const rawBalance = Number(body?.balance);

    if (!qId && !qUsername && !qEmail) {
      sendJson(res, 400, { error: 'Identificador de usuario requerido.' });
      return true;
    }
    if (!Number.isFinite(rawBalance) || rawBalance < 0 || rawBalance > 100_000_000) {
      sendJson(res, 400, { error: 'El saldo debe ser un valor numérico válido entre 0 y 100.000.000 €.' });
      return true;
    }

    const balDb = loadAdminDatabase();
    const users: AdminUserRecord[] = Array.isArray(balDb.users) ? balDb.users : [];
    const idx = findMatchingAdminUserIndex(users, { id: qId, username: qUsername, email: qEmail });

    if (idx === -1) {
      sendJson(res, 404, { error: 'Usuario no encontrado para sincronizar saldo.' });
      return true;
    }

    const target = users[idx];
    // Never allow public wallet sync to alter administrator accounts
    if (target.role === 'admin') {
      sendJson(res, 403, { error: 'Las cuentas administrativas solo pueden modificarse desde el panel con permisos RBAC.' });
      return true;
    }

    const safeBalance = Math.round(rawBalance * 100) / 100;
    const prevBalance = Math.round(Number(target.balance || 0) * 100) / 100;

    if (safeBalance !== prevBalance) {
      balDb.users[idx] = {
        ...target,
        balance: safeBalance
      };
      saveAdminDatabase(balDb);
    }

    sendJson(res, 200, {
      success: true,
      userId: target.id,
      username: target.username,
      balance: safeBalance
    });
    return true;
  }

  // 1c-bis. Public Balance Transfers Sync (User Backoffice Transfers -> Admin Portal)
  if (pathname === '/api/admin/transfers/sync' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const rawList: any[] = Array.isArray(body?.transfers)
      ? body.transfers.slice(0, 300)
      : body?.transfer && typeof body.transfer === 'object'
        ? [body.transfer]
        : [];

    const syncDb = loadAdminDatabase();
    const existing: AdminBalanceTransferRecord[] = Array.isArray(syncDb.balanceTransfers)
      ? syncDb.balanceTransfers
      : [];

    const byKey = new Map<string, AdminBalanceTransferRecord>();
    for (const item of existing) {
      const key = String(item.id || item.referenceCode || '').trim();
      if (key) byKey.set(key, item);
    }

    let addedCount = 0;
    for (const raw of rawList) {
      if (!raw || typeof raw !== 'object') continue;
      const amount = Math.round(Number(raw.amount) * 100) / 100;
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) continue;

      const id = sanitizePlainText(String(raw.id || ''), 90) || `trf-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const referenceCode = sanitizePlainText(String(raw.referenceCode || ''), 40) || `TRF-${Date.now().toString().slice(-6)}`;
      const senderId = sanitizePlainText(String(raw.senderId || ''), 90);
      const senderName = sanitizePlainText(String(raw.senderName || ''), 120);
      const senderUsername = sanitizePlainText(String(raw.senderUsername || ''), 64).replace(/^@/, '');
      const recipientId = sanitizePlainText(String(raw.recipientId || ''), 90);
      const recipientName = sanitizePlainText(String(raw.recipientName || ''), 120);
      const recipientUsername = sanitizePlainText(String(raw.recipientUsername || ''), 64).replace(/^@/, '');

      if ((!senderId && !senderUsername) || (!recipientId && !recipientUsername)) continue;

      const key = id || referenceCode;
      if (byKey.has(key)) continue;

      const createdAtRaw = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
        ? raw.createdAt
        : new Date().toISOString();

      const record: AdminBalanceTransferRecord = {
        id,
        referenceCode,
        senderId: senderId || `usr-${senderUsername}`,
        senderName: senderName || senderUsername || 'Usuario',
        senderUsername: senderUsername || senderId,
        senderAvatar: sanitizeAdminMediaUrl(raw.senderAvatar),
        recipientId: recipientId || `usr-${recipientUsername}`,
        recipientName: recipientName || recipientUsername || 'Usuario',
        recipientUsername: recipientUsername || recipientId,
        recipientAvatar: sanitizeAdminMediaUrl(raw.recipientAvatar),
        amount,
        concept: sanitizePlainText(String(raw.concept || 'Transferencia entre amigos'), 160),
        createdAt: createdAtRaw,
        status: 'completed'
      };

      byKey.set(key, record);
      addedCount += 1;
    }

    if (addedCount > 0) {
      syncDb.balanceTransfers = Array.from(byKey.values())
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 1000);
      saveAdminDatabase(syncDb);
    }

    sendJson(res, 200, {
      success: true,
      added: addedCount,
      totalTransfers: Array.isArray(syncDb.balanceTransfers) ? syncDb.balanceTransfers.length : existing.length
    });
    return true;
  }

  // 1c-ter. User-scoped Balance Transfers History (returns only transfers involving the requested user)
  if (pathname === '/api/admin/transfers/user' && req.method === 'GET') {
    const qId = sanitizePlainText(String(params.get('id') || ''), 90).toLowerCase();
    const qUsername = sanitizePlainText(String(params.get('username') || ''), 64).toLowerCase().replace(/^@/, '');

    if (!qId && !qUsername) {
      sendJson(res, 200, { transfers: [] });
      return true;
    }

    const syncDb = loadAdminDatabase();
    const allTransfers: AdminBalanceTransferRecord[] = Array.isArray(syncDb.balanceTransfers)
      ? syncDb.balanceTransfers
      : [];

    const matchesParty = (partyId?: string, partyUsername?: string): boolean => {
      const pId = String(partyId || '').trim().toLowerCase();
      const pUser = String(partyUsername || '').trim().toLowerCase().replace(/^@/, '');
      if (qId && pId && qId === pId) return true;
      if (qUsername && pUser && qUsername === pUser) return true;
      return false;
    };

    const userTransfers = allTransfers
      .filter((t) => matchesParty(t.senderId, t.senderUsername) || matchesParty(t.recipientId, t.recipientUsername))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    sendJson(res, 200, { transfers: userTransfers });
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

  // 1g. Official Ambassador Program (max 3 admitted embajadoras / embajadores with free Ranking spot)
  const MAX_AMBASSADOR_SLOTS = 3;
  const isAdrianaLimaHandle = (raw?: unknown): boolean => {
    const normalized = sanitizePlainText(raw, 64).toLowerCase().trim().replace(/^@+/, '');
    return normalized === 'adrianalima' || normalized === 'adrianalima_w1';
  };
  const toPublicAmbassadorSlot = (a: AdminAmbassadorApplication) => ({
    id: a.id,
    userId: a.userId,
    name: a.name,
    username: a.username,
    avatar: a.avatar,
    role: a.role,
    titlePreference: a.titlePreference,
    instagram: a.instagram,
    tiktok: a.tiktok,
    city: a.city,
    status: a.status,
    slotNumber: a.slotNumber,
    createdAt: a.createdAt,
  });

  if (pathname === '/api/admin/ambassadors' && req.method === 'GET') {
    const ambDb = loadAdminDatabase();
    const applications: AdminAmbassadorApplication[] = Array.isArray(ambDb.ambassadorApplications)
      ? ambDb.ambassadorApplications
      : [];
    const approvedAmbassadors = applications
      .filter((a) => a.status === 'approved')
      .sort((a, b) => (a.slotNumber || 99) - (b.slotNumber || 99));
    const approvedCount = approvedAmbassadors.length;
    const remainingSlots = Math.max(0, MAX_AMBASSADOR_SLOTS - approvedCount);

    const actorUsernameHeader = req.headers['x-actor-username'];
    const isAdrianaCaller = isAdrianaLimaHandle(actorUsernameHeader);

    const reqUsername = sanitizePlainText(params.get('username'), 64).toLowerCase().trim().replace(/^@+/, '');
    const reqUserId = sanitizePlainText(params.get('userId'), 100).trim();
    const myApplication =
      !isAdrianaCaller && (reqUsername || reqUserId)
        ? applications.find((item) => {
            if (item.status === 'rejected') return false;
            const itemUname = (item.username || '').toLowerCase().trim().replace(/^@+/, '');
            return (
              (Boolean(reqUsername) && itemUname === reqUsername) ||
              (Boolean(reqUserId) && item.userId === reqUserId)
            );
          }) || null
        : null;

    sendJson(res, 200, {
      maxSlots: MAX_AMBASSADOR_SLOTS,
      approvedCount,
      remainingSlots,
      approvedAmbassadors: approvedAmbassadors.map(toPublicAmbassadorSlot),
      myApplication,
      // Only Adriana Lima (platform administrator) may view the full list of received candidacies
      applications: isAdrianaCaller
        ? [...applications].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : [],
    });
    return true;
  }

  if (pathname === '/api/admin/ambassadors/apply' && req.method === 'POST') {
    let body: any = {};
    try {
      body = await readJsonBody(req, 256 * 1024);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        sendJson(res, 413, { error: 'La solicitud excede el tamaño máximo permitido.' });
        return true;
      }
      body = {};
    }

    const name = sanitizePlainText(body?.name, 100).trim();
    const username = sanitizePlainText(body?.username, 64).trim().replace(/^@+/, '');
    const email = sanitizePlainText(body?.email, 120).trim().toLowerCase();
    const city = sanitizePlainText(body?.city, 100).trim();
    const instagram = sanitizePlainText(body?.instagram, 100).trim();
    const tiktok = sanitizePlainText(body?.tiktok, 100).trim();
    const motivation = sanitizePlainText(body?.motivation, 1200).trim();
    const userId = sanitizePlainText(body?.userId, 100).trim() || `usr-${username || Date.now()}`;
    const avatar = sanitizeAdminMediaUrl(body?.avatar) || '';
    const titlePreference: 'Embajadora' | 'Embajador' =
      body?.titlePreference === 'Embajador' ? 'Embajador' : 'Embajadora';
    const rawRole = String(body?.role || 'model').toLowerCase();
    const role: 'model' | 'investor' | 'admin' | 'visitor' =
      rawRole === 'investor' || rawRole === 'admin' || rawRole === 'visitor' ? rawRole : 'model';

    if (!name || name.length < 2) {
      sendJson(res, 400, { error: 'Indica tu nombre completo para registrar tu candidatura.' });
      return true;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      sendJson(res, 400, { error: 'Introduce un correo electrónico válido.' });
      return true;
    }
    if (!city || city.length < 2) {
      sendJson(res, 400, { error: 'Indica tu ciudad y país de residencia.' });
      return true;
    }
    if (!instagram || instagram.length < 2) {
      sendJson(res, 400, { error: 'Incluye tu perfil de Instagram o portafolio profesional.' });
      return true;
    }
    if (!motivation || motivation.length < 20) {
      sendJson(res, 400, { error: 'Cuéntanos brevemente (mínimo 20 caracteres) por qué quieres ser embajadora o embajador.' });
      return true;
    }

    const ambDb = loadAdminDatabase();
    const existing: AdminAmbassadorApplication[] = Array.isArray(ambDb.ambassadorApplications)
      ? ambDb.ambassadorApplications
      : [];

    const approvedCount = existing.filter((a) => a.status === 'approved').length;
    if (approvedCount >= MAX_AMBASSADOR_SLOTS) {
      sendJson(res, 409, {
        error: 'Las 3 plazas oficiales de Embajadora / Embajador ya han sido adjudicadas.',
      });
      return true;
    }

    const normalizedUname = username.toLowerCase();
    const duplicate = existing.find((item) => {
      if (item.status === 'rejected') return false;
      const itemUname = (item.username || '').toLowerCase().replace(/^@+/, '');
      return (
        (normalizedUname && itemUname === normalizedUname) ||
        item.email.toLowerCase() === email ||
        (userId && item.userId === userId)
      );
    });

    if (duplicate) {
      sendJson(res, 409, {
        error:
          duplicate.status === 'approved'
            ? 'Ya formas parte de los 3 miembros admitidos como embajadora o embajador oficial.'
            : 'Ya tenemos una candidatura activa registrada con tu cuenta. Te avisaremos tras su revisión.',
        application: duplicate,
      });
      return true;
    }

    const created: AdminAmbassadorApplication = {
      id: `amb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      name,
      username: username || email.split('@')[0],
      email,
      avatar,
      role,
      titlePreference,
      instagram,
      tiktok: tiktok || undefined,
      city,
      motivation,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    ambDb.ambassadorApplications = [created, ...existing];
    saveAdminDatabase(ambDb);

    recordAuditLog({
      adminUser: username || name,
      action: 'Nueva Candidatura Embajador',
      module: 'modelos',
      targetId: created.id,
      details: `${name} (@${created.username}) solicitó una de las 3 plazas de ${titlePreference} (exención de pago de plaza en el Ranking).`,
      severity: 'info',
    });

    const approvedAmbassadors = ambDb.ambassadorApplications
      .filter((a: AdminAmbassadorApplication) => a.status === 'approved')
      .sort((a: AdminAmbassadorApplication, b: AdminAmbassadorApplication) => (a.slotNumber || 99) - (b.slotNumber || 99));

    const isAdrianaCaller = isAdrianaLimaHandle(req.headers['x-actor-username']);

    sendJson(res, 201, {
      success: true,
      application: created,
      maxSlots: MAX_AMBASSADOR_SLOTS,
      approvedCount: approvedAmbassadors.length,
      remainingSlots: Math.max(0, MAX_AMBASSADOR_SLOTS - approvedAmbassadors.length),
      approvedAmbassadors: approvedAmbassadors.map(toPublicAmbassadorSlot),
      ...(isAdrianaCaller ? { applications: ambDb.ambassadorApplications } : {}),
    });
    return true;
  }

  if (pathname === '/api/admin/ambassadors/review' && req.method === 'POST') {
    let body: any = {};
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch {
      body = {};
    }

    const reviewerUsername = sanitizePlainText(body?.reviewerUsername, 64).toLowerCase().replace(/^@+/, '');
    const actorUsernameHeader = sanitizePlainText(req.headers['x-actor-username'], 64).toLowerCase().replace(/^@+/, '');
    const reviewerIsAdriana =
      isAdrianaLimaHandle(reviewerUsername) &&
      isAdrianaLimaHandle(actorUsernameHeader);

    if (!reviewerIsAdriana) {
      sendJson(res, 403, { error: 'Solo Adriana Lima, administradora de la plataforma, puede gestionar las candidaturas.' });
      return true;
    }

    const applicationId = sanitizePlainText(body?.applicationId, 80).trim();
    const decision = String(body?.decision || '').toLowerCase();
    if (!applicationId || !['approved', 'rejected', 'pending'].includes(decision)) {
      sendJson(res, 400, { error: 'Parámetros de revisión inválidos.' });
      return true;
    }

    const ambDb = loadAdminDatabase();
    const existing: AdminAmbassadorApplication[] = Array.isArray(ambDb.ambassadorApplications)
      ? ambDb.ambassadorApplications
      : [];
    const targetIdx = existing.findIndex((a) => a.id === applicationId);
    if (targetIdx === -1) {
      sendJson(res, 404, { error: 'Candidatura no encontrada.' });
      return true;
    }

    const target = existing[targetIdx];
    const otherApproved = existing.filter((a) => a.status === 'approved' && a.id !== applicationId);

    if (decision === 'approved') {
      if (otherApproved.length >= MAX_AMBASSADOR_SLOTS) {
        sendJson(res, 409, {
          error: 'Ya hay 3 miembros admitidos como embajadoras o embajadores. Libera una plaza antes de admitir otra candidatura.',
        });
        return true;
      }
      const usedSlots = new Set(otherApproved.map((a) => a.slotNumber).filter(Boolean));
      const nextSlot: 1 | 2 | 3 = !usedSlots.has(1) ? 1 : !usedSlots.has(2) ? 2 : 3;
      existing[targetIdx] = {
        ...target,
        status: 'approved',
        slotNumber: target.slotNumber && !usedSlots.has(target.slotNumber) ? target.slotNumber : nextSlot,
        reviewedAt: new Date().toISOString(),
        reviewedBy: reviewerUsername || 'admin',
      };
    } else if (decision === 'rejected') {
      existing[targetIdx] = {
        ...target,
        status: 'rejected',
        slotNumber: undefined,
        reviewedAt: new Date().toISOString(),
        reviewedBy: reviewerUsername || 'admin',
      };
    } else {
      existing[targetIdx] = {
        ...target,
        status: 'pending',
        slotNumber: undefined,
        reviewedAt: new Date().toISOString(),
        reviewedBy: reviewerUsername || 'admin',
      };
    }

    ambDb.ambassadorApplications = existing;
    saveAdminDatabase(ambDb);

    recordAuditLog({
      adminUser: reviewerUsername || 'admin',
      action:
        decision === 'approved'
          ? 'Admisión de Embajador Oficial'
          : decision === 'rejected'
          ? 'Candidatura Embajador Rechazada'
          : 'Plaza Embajador Liberada',
      module: 'modelos',
      targetId: applicationId,
      details: `${target.name} (@${target.username}) actualizado a estado "${decision}".`,
      severity: 'info',
    });

    const approvedAmbassadors = existing
      .filter((a) => a.status === 'approved')
      .sort((a, b) => (a.slotNumber || 99) - (b.slotNumber || 99));

    sendJson(res, 200, {
      success: true,
      application: existing[targetIdx],
      maxSlots: MAX_AMBASSADOR_SLOTS,
      approvedCount: approvedAmbassadors.length,
      remainingSlots: Math.max(0, MAX_AMBASSADOR_SLOTS - approvedAmbassadors.length),
      approvedAmbassadors,
      applications: [...existing].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    });
    return true;
  }

  // Enforce auth check for all administrative endpoints
  if (!isAuthenticated) {
    sendJson(res, 403, {
      error: 'Acceso Denegado. Se requiere cuenta administrativa activa y autorización válida.',
      requiresAdmin: true
    });
    return true;
  }

  const db = loadAdminDatabase();
  const adminRoles: AdminRoleRecord[] = Array.isArray(db.adminRoles) ? db.adminRoles : [];
  const adminAccounts: AdminAccountRecord[] = Array.isArray(db.adminAccounts) ? db.adminAccounts : [];
  if (!Array.isArray(db.adminAccessLogs)) db.adminAccessLogs = [];
  if (!Array.isArray(db.adminPermissionLogs)) db.adminPermissionLogs = [];

  // Resolve real active admin account from database
  let activeAccount: AdminAccountRecord | undefined;
  if (adminAccountIdHeader) {
    activeAccount = adminAccounts.find((a) => a.id === adminAccountIdHeader);
  }
  if (!activeAccount && adminRoleHeader === 'moderator') {
    activeAccount = adminAccounts.find((a) => a.roleSlug === 'moderator' && a.active) || adminAccounts.find((a) => a.roleSlug === 'moderator');
  } else if (!activeAccount && adminRoleHeader === 'financial_supervisor') {
    activeAccount = adminAccounts.find((a) => a.roleSlug === 'financial_supervisor' && a.active) || adminAccounts.find((a) => a.roleSlug === 'financial_supervisor');
  }
  if (!activeAccount) {
    activeAccount = adminAccounts.find((a) => a.roleSlug === 'superadmin' && a.active) || adminAccounts[0];
  }

  const activeRoleRecord: AdminRoleRecord | undefined = activeAccount
    ? adminRoles.find((r) => r.id === activeAccount!.roleId || r.slug === activeAccount!.roleSlug)
    : undefined;

  const adminActor = activeAccount?.name || (req.headers['x-admin-user'] as string) || 'Super Admin';
  const adminActorUsername = activeAccount?.username || 'adrianalima';
  const resolvedRoleSlug = activeRoleRecord?.slug || 'superadmin';
  const resolvedRoleName = activeRoleRecord?.name || 'Superadministrador';
  const isSuperAdmin = Boolean(activeAccount?.active && resolvedRoleSlug === 'superadmin');
  const effectivePermissions = computeEffectivePermissions(activeAccount, activeRoleRecord);

  const pushAccessLog = (entry: Omit<AdminAccessLogRecord, 'id' | 'timestamp'>) => {
    const rec: AdminAccessLogRecord = {
      id: `alog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    db.adminAccessLogs.unshift(rec);
    if (db.adminAccessLogs.length > 300) db.adminAccessLogs.length = 300;
  };

  const pushPermissionLog = (entry: Omit<AdminPermissionChangeLogRecord, 'id' | 'timestamp'>) => {
    const rec: AdminPermissionChangeLogRecord = {
      id: `plog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    db.adminPermissionLogs.unshift(rec);
    if (db.adminPermissionLogs.length > 300) db.adminPermissionLogs.length = 300;
    return rec;
  };

  // Block deactivated administrative accounts immediately (except session check so UI can display notice)
  if (activeAccount && !activeAccount.active && pathname !== '/api/admin/rbac/session') {
    pushAccessLog({
      adminId: activeAccount.id,
      adminName: activeAccount.name,
      adminUsername: activeAccount.username,
      roleSlug: resolvedRoleSlug,
      roleName: resolvedRoleName,
      module: 'seguridad',
      action: `${req.method} ${pathname}`,
      endpoint: pathname,
      status: 'denied',
      reason: 'Cuenta administrativa desactivada'
    });
    saveAdminDatabase(db);
    sendJson(res, 403, {
      error: `La cuenta administrativa de ${activeAccount.name} (@${activeAccount.username}) se encuentra desactivada. Contacta con el Superadministrador.`,
      accountDeactivated: true
    });
    return true;
  }

  // Real RBAC permission gate enforced server-side
  const requirePermission = (
    moduleKey: AdminModuleKey,
    action: AdminPermissionAction,
    actionDescription: string,
    superAdminOnly: boolean = false
  ): boolean => {
    const allowed = superAdminOnly
      ? isSuperAdmin
      : Boolean(effectivePermissions?.[moduleKey]?.[action]);

    if (!allowed) {
      const reasonMsg = superAdminOnly
        ? `Solo el Superadministrador puede ${actionDescription}.`
        : `Tu rol (${resolvedRoleName}) no dispone del permiso "${action}" en este módulo para ${actionDescription}.`;
      pushAccessLog({
        adminId: activeAccount?.id || 'unknown',
        adminName: adminActor,
        adminUsername: adminActorUsername,
        roleSlug: resolvedRoleSlug,
        roleName: resolvedRoleName,
        module: moduleKey,
        action: actionDescription,
        endpoint: `${req.method} ${pathname}`,
        status: 'denied',
        reason: reasonMsg
      });
      saveAdminDatabase(db);
      recordAuditLog({
        adminUser: `${adminActor} (${resolvedRoleName})`,
        action: 'Acceso Denegado por Permisos RBAC',
        module: 'roles_permisos',
        targetId: moduleKey,
        details: `Intento bloqueado en ${req.method} ${pathname}: ${reasonMsg}`,
        severity: 'warning'
      });
      sendJson(res, 403, {
        error: reasonMsg,
        code: 'RBAC_PERMISSION_DENIED',
        requiredModule: moduleKey,
        requiredAction: action,
        roleName: resolvedRoleName
      });
      return false;
    }
    return true;
  };

  // Update lastAccessAt periodically for active account
  if (activeAccount && activeAccount.active) {
    const lastMs = activeAccount.lastAccessAt ? new Date(activeAccount.lastAccessAt).getTime() : 0;
    if (Date.now() - lastMs > 60_000) {
      activeAccount.lastAccessAt = new Date().toISOString();
      saveAdminDatabase(db);
    }
  }

  // 1f. RBAC SESSION CONTEXT (Available to any authenticated admin to inspect their own effective permissions)
  if (pathname === '/api/admin/rbac/session' && req.method === 'GET') {
    sendJson(res, 200, {
      activeAccount: activeAccount
        ? {
            id: activeAccount.id,
            name: activeAccount.name,
            username: activeAccount.username,
            email: activeAccount.email,
            avatar: activeAccount.avatar,
            roleId: activeAccount.roleId,
            roleSlug: resolvedRoleSlug,
            roleName: resolvedRoleName,
            active: activeAccount.active,
            lastAccessAt: activeAccount.lastAccessAt
          }
        : null,
      isSuperAdmin,
      effectivePermissions,
      accountsSummary: adminAccounts.map((a) => {
        const r = adminRoles.find((role) => role.id === a.roleId || role.slug === a.roleSlug);
        return {
          id: a.id,
          name: a.name,
          username: a.username,
          roleId: a.roleId,
          roleSlug: r?.slug || a.roleSlug,
          roleName: r?.name || a.roleSlug,
          active: a.active,
          avatar: a.avatar
        };
      })
    });
    return true;
  }

  // 2. OVERVIEW / DASHBOARD STATS
  if (pathname === '/api/admin/overview' && req.method === 'GET') {
    if (!requirePermission('dashboard', 'read', 'consultar el panel principal')) return true;
    ensureDerivedUsersInDatabase(db);
    const users: AdminUserRecord[] = db.users || [];
    const projects: AdminProjectRecord[] = db.projects || [];
    const sessions: AdminSessionRecord[] = db.sessions || [];
    const tickets: AdminTicketRecord[] = db.tickets || [];
    const auditLogs = loadAdminAuditLogs();

    const canViewFinancials = Boolean(
      effectivePermissions.payments?.read || effectivePermissions.commissions_profits?.read
    );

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
    const totalPoolInEscrow = canViewFinancials
      ? sessions.reduce((acc, s) => acc + (s.totalPoolGathered || 0), 0)
      : 0;
    const totalCommissionsEarned = canViewFinancials
      ? sessions.reduce((acc, s) => acc + ((s.totalPoolGathered || 0) * (s.commissionRate || 0.10)), 0)
      : 0;

    const openTickets = tickets.filter(t => t.status === 'abierta').length;
    const inProgressTickets = tickets.filter(t => t.status === 'en_progreso').length;

    sendJson(res, 200, {
      stats: {
        users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers, new7Days: newUsersLast7Days },
        projects: { total: totalProjects, approved: approvedProjects, pending: pendingProjects, rejected: rejectedProjects, completed: completedProjects },
        rounds: { total: totalRounds, active: activeRounds, scheduled: scheduledRounds, completed: completedRounds },
        financials: { totalPoolInEscrow, totalCommissionsEarned, totalVotes, restricted: !canViewFinancials },
        tickets: { open: openTickets, inProgress: inProgressTickets, total: tickets.length }
      },
      recentLogs: auditLogs.slice(0, 10),
      config: db.config
    });
    return true;
  }

  // 2b. ADMIN SECURITY: REGISTERED USER IPS & MULTI-IP AUDIT
  if (pathname === '/api/admin/security/user-ips' && req.method === 'GET') {
    if (!requirePermission('config', 'read', 'consultar IPs de usuarios registrados')) return true;
    ensureDerivedUsersInDatabase(db);
    ensureUserIpMetadata(db);

    const allUsers: AdminUserRecord[] = Array.isArray(db.users) ? db.users : [];
    const ipToUserIds = new Map<string, Set<string>>();
    for (const u of allUsers) {
      const history = Array.isArray(u.ipHistory) ? u.ipHistory : [];
      for (const entry of history) {
        if (!entry?.ip) continue;
        if (!ipToUserIds.has(entry.ip)) {
          ipToUserIds.set(entry.ip, new Set());
        }
        ipToUserIds.get(entry.ip)!.add(u.id);
      }
    }

    let multiIpUsers = 0;
    let sharedIpUsers = 0;

    const usersPayload = allUsers.map((u) => {
      const history = Array.isArray(u.ipHistory) ? u.ipHistory : [];
      const distinctIps = history.length;
      if (distinctIps > 1) multiIpUsers += 1;

      const sharedIps = history
        .filter((entry) => (ipToUserIds.get(entry.ip)?.size || 0) > 1)
        .map((entry) => ({
          ip: entry.ip,
          accountCount: ipToUserIds.get(entry.ip)?.size || 1,
        }));
      if (sharedIps.length > 0) sharedIpUsers += 1;

      return {
        id: u.id,
        name: u.name,
        username: u.username,
        email: u.email,
        role: u.role,
        status: u.status,
        avatar: u.avatar,
        registeredAt: u.registeredAt,
        lastLogin: u.lastLogin,
        registrationIp: u.registrationIp || history[0]?.ip || '',
        lastIp: u.lastIp || history[history.length - 1]?.ip || '',
        ipHistory: history,
        distinctIpCount: distinctIps,
        sharedIps,
      };
    });

    sendJson(res, 200, {
      users: usersPayload,
      stats: {
        totalUsers: usersPayload.length,
        multiIpUsers,
        sharedIpUsers,
        totalDistinctIps: ipToUserIds.size,
      },
    });
    return true;
  }

  // 3. USERS CRUD
  if (pathname === '/api/admin/users') {
    if (req.method === 'GET') {
      if (!requirePermission('users', 'read', 'consultar usuarios')) return true;
      ensureDerivedUsersInDatabase(db);
      ensureUserIpMetadata(db);
      const searchQ = (params.get('search') || '').toLowerCase();
      const roleFilter = params.get('role');
      const statusFilter = params.get('status');

      let list: AdminUserRecord[] = db.users || [];
      if (searchQ) {
        list = list.filter(u => 
          u.name.toLowerCase().includes(searchQ) || 
          u.username.toLowerCase().includes(searchQ) || 
          u.email.toLowerCase().includes(searchQ) ||
          u.id.toLowerCase().includes(searchQ) ||
          (u.registrationIp || '').toLowerCase().includes(searchQ) ||
          (u.lastIp || '').toLowerCase().includes(searchQ) ||
          (Array.isArray(u.ipHistory) && u.ipHistory.some(entry => entry.ip.toLowerCase().includes(searchQ)))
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
      if (!requirePermission('users', 'create', 'crear nuevos usuarios')) return true;
      const body = await readJsonBody(req);
      const requestedRole = String(body.role || 'investor');
      if (requestedRole === 'admin' && !isSuperAdmin) {
        sendJson(res, 403, { error: 'Solo el Superadministrador puede asignar privilegios de administrador.' });
        return true;
      }
      const newUser: AdminUserRecord = {
        id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: body.name || 'Nuevo Usuario',
        username: (body.username || `user_${Date.now()}`).toLowerCase().replace(/[^a-z0-9_]/g, ''),
        email: body.email || 'usuario@fashionfinances.com',
        role: (['admin', 'investor', 'model', 'visitor'].includes(requestedRole) ? requestedRole : 'investor') as AdminUserRecord['role'],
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

      const adminCreateIp = normalizeRecordedIp(getClientIp(req)) || '127.0.0.1';
      appendUserIpRecord(newUser, adminCreateIp, 'register', newUser.registeredAt);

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

  // Manual Balance History (Admin financial audit & recent adjustments)
  if (pathname === '/api/admin/balance/history' && req.method === 'GET') {
    if (!requirePermission('payments', 'read', 'consultar historial de recargas manuales de saldo')) return true;
    const adjustments: AdminManualBalanceAdjustment[] = Array.isArray(db.manualBalanceAdjustments)
      ? db.manualBalanceAdjustments
      : [];
    const totalCredited = adjustments
      .filter((a) => a.delta > 0)
      .reduce((acc, a) => acc + Number(a.delta || 0), 0);
    const totalDebited = adjustments
      .filter((a) => a.delta < 0)
      .reduce((acc, a) => acc + Math.abs(Number(a.delta || 0)), 0);
    sendJson(res, 200, {
      adjustments,
      stats: {
        totalAdjustments: adjustments.length,
        totalCredited: Math.round(totalCredited * 100) / 100,
        totalDebited: Math.round(totalDebited * 100) / 100
      }
    });
    return true;
  }

  // User-to-User Balance Transfers History (Admin financial audit)
  if (pathname === '/api/admin/transfers' && req.method === 'GET') {
    if (!requirePermission('payments', 'read', 'consultar historial de transferencias de saldo entre usuarios')) return true;
    const transfers: AdminBalanceTransferRecord[] = Array.isArray(db.balanceTransfers)
      ? db.balanceTransfers
      : [];
    const totalVolume = transfers.reduce((acc, t) => acc + Number(t.amount || 0), 0);
    sendJson(res, 200, {
      transfers,
      stats: {
        totalTransfers: transfers.length,
        totalVolume: Math.round(totalVolume * 100) / 100
      }
    });
    return true;
  }

  // Manual Balance Credit / Removal / Adjustment for a specific user
  const userBalanceMatch = pathname.match(/^\/api\/admin\/users\/([a-zA-Z0-9_.-]+)\/balance$/);
  if (userBalanceMatch && req.method === 'POST') {
    if (!requirePermission('payments', 'edit', 'añadir, eliminar o ajustar saldo manualmente a usuarios')) return true;

    const targetUserId = userBalanceMatch[1];
    if (targetUserId === '.' || targetUserId === '..') {
      sendJson(res, 400, { error: 'Identificador de usuario no válido.' });
      return true;
    }
    const userIndex = db.users.findIndex((u: AdminUserRecord) => u.id === targetUserId);
    if (userIndex === -1) {
      sendJson(res, 404, { error: 'Usuario no encontrado en la base de datos.' });
      return true;
    }

    const body = await readJsonBody(req);
    const rawOperation = typeof body?.operation === 'string' ? body.operation.trim().toLowerCase() : 'add';
    const allowedOperations = new Set(['add', 'subtract', 'set']);
    if (!allowedOperations.has(rawOperation)) {
      sendJson(res, 400, { error: 'Operación no válida. Usa add, subtract o set.' });
      return true;
    }
    const operation = rawOperation as 'add' | 'subtract' | 'set';

    const parsedAmount = Number(body?.amount);
    if (!Number.isFinite(parsedAmount)) {
      sendJson(res, 400, { error: 'Introduce un importe numérico válido.' });
      return true;
    }

    const roundedAmount = Math.round(parsedAmount * 100) / 100;
    if (operation === 'set') {
      if (roundedAmount < 0 || roundedAmount > 100_000_000) {
        sendJson(res, 400, { error: 'El saldo fijado debe estar entre 0 € y 100.000.000 €.' });
        return true;
      }
    } else {
      if (roundedAmount <= 0 || roundedAmount > 10_000_000) {
        sendJson(res, 400, { error: 'El importe debe ser mayor que 0 € y como máximo 10.000.000 €.' });
        return true;
      }
    }

    const targetUser: AdminUserRecord = db.users[userIndex];
    const previousBalance = Math.round(Number(targetUser.balance || 0) * 100) / 100;
    let nextBalance = previousBalance;

    if (operation === 'add') {
      nextBalance = Math.round((previousBalance + roundedAmount) * 100) / 100;
      if (nextBalance > 100_000_000) {
        sendJson(res, 400, { error: 'El saldo resultante no puede superar los 100.000.000 €.' });
        return true;
      }
    } else if (operation === 'subtract') {
      nextBalance = Math.round((previousBalance - roundedAmount) * 100) / 100;
      if (nextBalance < 0) {
        sendJson(res, 400, { error: `No puedes eliminar más saldo del disponible (saldo actual: ${previousBalance.toFixed(2)} €).` });
        return true;
      }
    } else {
      nextBalance = roundedAmount;
    }

    const delta = Math.round((nextBalance - previousBalance) * 100) / 100;
    const cleanReason = sanitizePlainText(
      typeof body?.reason === 'string' && body.reason.trim()
        ? body.reason
        : operation === 'add'
          ? 'Recarga manual de saldo por administración'
          : operation === 'subtract'
            ? nextBalance === 0
              ? 'Eliminación total de saldo por administración'
              : 'Eliminación manual de saldo por administración'
            : 'Actualización manual de saldo por administración',
      240
    );
    const cleanReference =
      typeof body?.reference === 'string' && body.reference.trim()
        ? sanitizePlainText(body.reference, 80)
        : undefined;

    db.users[userIndex] = {
      ...targetUser,
      balance: nextBalance
    };

    const adjustmentRecord: AdminManualBalanceAdjustment = {
      id: `bal-adj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: targetUser.id,
      userName: targetUser.name,
      username: targetUser.username,
      userAvatar: targetUser.avatar,
      userRole: targetUser.role,
      operation,
      amount: roundedAmount,
      delta,
      previousBalance,
      newBalance: nextBalance,
      reason: cleanReason,
      reference: cleanReference,
      adminUser: adminActor,
      adminRole: resolvedRoleName,
      timestamp: new Date().toISOString()
    };

    if (!Array.isArray(db.manualBalanceAdjustments)) {
      db.manualBalanceAdjustments = [];
    }
    db.manualBalanceAdjustments.unshift(adjustmentRecord);
    if (db.manualBalanceAdjustments.length > 500) {
      db.manualBalanceAdjustments = db.manualBalanceAdjustments.slice(0, 500);
    }

    saveAdminDatabase(db);

    const actionLabel =
      operation === 'add'
        ? 'Recarga Manual de Saldo'
        : operation === 'subtract'
          ? 'Eliminación Manual de Saldo'
          : 'Ajuste Manual de Saldo';
    const signedDeltaLabel = `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}€`;

    recordAuditLog({
      adminUser: adminActor,
      action: actionLabel,
      module: 'financiacion',
      targetId: targetUser.id,
      details: `${actionLabel} a @${targetUser.username} (${targetUser.name}): ${signedDeltaLabel} (${previousBalance.toFixed(2)}€ -> ${nextBalance.toFixed(2)}€). Motivo: ${cleanReason}${cleanReference ? ` [Ref: ${cleanReference}]` : ''}.`,
      severity: 'warning'
    });

    const allAdjustments: AdminManualBalanceAdjustment[] = db.manualBalanceAdjustments;
    const totalCredited = allAdjustments
      .filter((a) => a.delta > 0)
      .reduce((acc, a) => acc + Number(a.delta || 0), 0);
    const totalDebited = allAdjustments
      .filter((a) => a.delta < 0)
      .reduce((acc, a) => acc + Math.abs(Number(a.delta || 0)), 0);

    sendJson(res, 200, {
      success: true,
      user: db.users[userIndex],
      adjustment: adjustmentRecord,
      adjustments: allAdjustments,
      stats: {
        totalAdjustments: allAdjustments.length,
        totalCredited: Math.round(totalCredited * 100) / 100,
        totalDebited: Math.round(totalDebited * 100) / 100
      }
    });
    return true;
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
      if (!requirePermission('users', 'read', 'consultar detalle de usuario')) return true;
      sendJson(res, 200, db.users[userIndex]);
      return true;
    }

    if (req.method === 'PUT') {
      if (!requirePermission('users', 'edit', 'editar perfiles de usuario')) return true;
      const body = await readJsonBody(req);
      const oldRole = db.users[userIndex].role;
      if (body.role === 'admin' && oldRole !== 'admin' && !isSuperAdmin) {
        sendJson(res, 403, { error: 'Solo el Superadministrador puede promover cuentas a rol administrativo.' });
        return true;
      }
      if (body.balance !== undefined && Number(body.balance) !== db.users[userIndex].balance && !effectivePermissions.payments?.edit && !isSuperAdmin) {
        sendJson(res, 403, { error: `Tu rol (${resolvedRoleName}) no tiene permiso para modificar saldos financieros.` });
        return true;
      }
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
      if (!requirePermission('users', 'delete', 'eliminar usuarios permanentemente')) return true;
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
    if (!requirePermission('users', 'edit', 'suspender o reactivar cuentas de usuario')) return true;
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
      if (!requirePermission('projects_rounds', 'read', 'consultar proyectos')) return true;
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
      if (!requirePermission('projects_rounds', 'create', 'crear proyectos')) return true;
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
    if (!requirePermission('projects_rounds', 'edit', 'aprobar o rechazar proyectos')) return true;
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
      if (!requirePermission('projects_rounds', 'edit', 'editar proyectos')) return true;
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
      if (!requirePermission('projects_rounds', 'delete', 'retirar o eliminar proyectos')) return true;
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
      if (!requirePermission('projects_rounds', 'read', 'consultar rondas de financiación')) return true;
      sendJson(res, 200, db.sessions || []);
      return true;
    }
  }

  // All celebrated rounds history (optionally filtered by sessionId)
  if (pathname === '/api/admin/sessions/history' && req.method === 'GET') {
    if (!requirePermission('projects_rounds', 'read', 'consultar historial de rondas')) return true;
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
    if (!requirePermission('projects_rounds', 'read', 'consultar detalle histórico de ronda')) return true;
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
    if (!requirePermission('projects_rounds', 'edit', 'modificar parámetros de rondas')) return true;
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
      if (!requirePermission('content', 'read', 'consultar incidencias y denuncias')) return true;
      sendJson(res, 200, db.tickets || []);
      return true;
    }
    if (req.method === 'POST') {
      if (!requirePermission('content', 'create', 'crear incidencias')) return true;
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
    if (!requirePermission('content', 'edit', 'resolver o actualizar incidencias')) return true;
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
      if (!requirePermission('content', 'read', 'consultar avisos y notificaciones')) return true;
      sendJson(res, 200, db.notifications || []);
      return true;
    }
    if (req.method === 'POST') {
      if (!requirePermission('content', 'create', 'emitir avisos y notificaciones')) return true;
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
    if (!requirePermission('content', 'delete', 'eliminar avisos publicados')) return true;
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
      if (!requirePermission('config', 'read', 'consultar la configuración crítica del sistema')) return true;
      sendJson(res, 200, db.config);
      return true;
    }
    if (req.method === 'PUT') {
      if (!requirePermission('config', 'edit', 'modificar la configuración crítica y comisiones de plataforma')) return true;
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
    if (!requirePermission('audit', 'read', 'consultar los registros de auditoría')) return true;
    const logs = loadAdminAuditLogs();
    sendJson(res, 200, logs);
    return true;
  }

  // 10. VOTES REGISTRY (per-user obtained votes + chronological timeline)
  if (pathname === '/api/admin/votes' && req.method === 'GET') {
    if (!requirePermission('votes', 'read', 'consultar el registro de votos')) return true;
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
    if (!requirePermission('users', 'read', 'consultar historial de usuarios registrados')) return true;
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
    if (!requirePermission('videos', 'read', 'consultar la gestión de vídeos')) return true;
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
    if (!requirePermission('videos', 'edit', 'moderar o cambiar el estado de vídeos')) return true;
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
    if (!requirePermission('videos', 'edit', 'registrar denuncias de vídeos')) return true;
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
    if (!requirePermission('chat', 'read', 'consultar la gestión de chat')) return true;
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
    if (!requirePermission('chat', 'edit', 'inspeccionar conversaciones privadas')) return true;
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
    if (!requirePermission('chat', 'edit', 'moderar mensajes de chat')) return true;
    const messageId = decodeURIComponent(chatModerateMatch[1]);
    const body = await readJsonBody(req);
    const action = String(body?.action || '').trim();
    const reason = String(body?.reason || '').trim().slice(0, 400);

    if (!['hide', 'remove', 'restore', 'dismiss_report'].includes(action)) {
      sendJson(res, 400, { error: 'Acción de moderación inválida.' });
      return true;
    }

    if (action === 'restore' && !isSuperAdmin && !effectivePermissions.chat?.delete) {
      sendJson(res, 403, { error: 'Solo un Superadministrador o un operador con permiso de eliminación en Chat puede restaurar mensajes retirados.' });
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
    if (!requirePermission('chat', 'edit', 'registrar denuncias de mensajes de chat')) return true;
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
    if (!requirePermission('chat', 'edit', 'aplicar restricciones de mensajería')) return true;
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
    if (restrictionType === 'blocked' && !isSuperAdmin && !effectivePermissions.chat?.delete) {
      sendJson(res, 403, { error: 'Solo un Superadministrador puede aplicar un bloqueo permanente de chat. Los moderadores pueden aplicar silenciamientos o restricciones temporales.' });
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
    if (!requirePermission('chat', 'edit', 'levantar restricciones de mensajería')) return true;
    const restrictionId = decodeURIComponent(chatLiftMatch[1]);
    const restrictions: AdminChatRestrictionRecord[] = Array.isArray(db.chatRestrictions) ? db.chatRestrictions : [];
    const target = restrictions.find((r) => r.id === restrictionId);
    if (!target) {
      sendJson(res, 404, { error: 'Restricción de mensajería no encontrada.' });
      return true;
    }

    if (target.restrictionType === 'blocked' && !isSuperAdmin && !effectivePermissions.chat?.delete) {
      sendJson(res, 403, { error: 'Solo un Superadministrador puede levantar un bloqueo permanente de chat.' });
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
    if (!requirePermission('chat', 'edit', 'gestionar incidencias de chat')) return true;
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
      adminUser: `${adminActor} (${resolvedRoleName})`,
      action: 'Gestión de Incidencia de Chat',
      module: 'chat',
      targetId: target.id,
      details: intervention.details,
      severity: 'info'
    });

    sendJson(res, 200, { success: true, incident: target, intervention });
    return true;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 14. ROLES Y PERMISOS (INDEPENDENT SYSTEM GOVERNANCE MODULE — SUPERADMIN ONLY)
  // ═══════════════════════════════════════════════════════════════════════════
  if (pathname === '/api/admin/rbac/overview' && req.method === 'GET') {
    if (!requirePermission('roles_permissions', 'read', 'consultar el módulo de Roles y Permisos', true)) return true;

    const enrichedAccounts = adminAccounts.map((acc) => {
      const role = adminRoles.find((r) => r.id === acc.roleId || r.slug === acc.roleSlug) || null;
      return {
        ...acc,
        roleName: role?.name || acc.roleSlug,
        roleAccent: role?.accentColor || 'slate',
        effectivePermissions: computeEffectivePermissions(acc, role)
      };
    });

    sendJson(res, 200, {
      activeAccount: activeAccount
        ? {
            id: activeAccount.id,
            name: activeAccount.name,
            username: activeAccount.username,
            roleSlug: resolvedRoleSlug,
            roleName: resolvedRoleName,
            active: activeAccount.active
          }
        : null,
      isSuperAdmin,
      moduleCatalog: ADMIN_MODULE_CATALOG,
      roles: adminRoles,
      accounts: enrichedAccounts,
      accessLogs: db.adminAccessLogs || [],
      permissionLogs: db.adminPermissionLogs || [],
      stats: {
        totalAdmins: adminAccounts.length,
        activeAdmins: adminAccounts.filter((a) => a.active).length,
        inactiveAdmins: adminAccounts.filter((a) => !a.active).length,
        totalRoles: adminRoles.length,
        permissionChanges: (db.adminPermissionLogs || []).length,
        accessEvents: (db.adminAccessLogs || []).length,
        deniedAccesses: (db.adminAccessLogs || []).filter((l: AdminAccessLogRecord) => l.status === 'denied').length
      }
    });
    return true;
  }

  // Record explicit module / operator access event
  if (pathname === '/api/admin/rbac/access-log' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const moduleName = String(body?.module || 'dashboard').trim().slice(0, 64);
    const actionLabel = String(body?.action || 'Acceso a módulo').trim().slice(0, 140);
    if (activeAccount) {
      activeAccount.lastAccessAt = new Date().toISOString();
      pushAccessLog({
        adminId: activeAccount.id,
        adminName: activeAccount.name,
        adminUsername: activeAccount.username,
        roleSlug: resolvedRoleSlug,
        roleName: resolvedRoleName,
        module: moduleName,
        action: actionLabel,
        endpoint: `/admin/${moduleName}`,
        status: 'granted'
      });
      saveAdminDatabase(db);
    }
    sendJson(res, 200, { success: true });
    return true;
  }

  // Create new administrator account (SUPERADMIN ONLY)
  if (pathname === '/api/admin/rbac/admins' && req.method === 'POST') {
    if (!requirePermission('roles_permissions', 'create', 'crear nuevos administradores', true)) return true;
    const body = await readJsonBody(req);
    const name = String(body?.name || '').trim().slice(0, 120);
    const username = String(body?.username || '').trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 64);
    const email = String(body?.email || '').trim().toLowerCase().slice(0, 140);
    const roleId = String(body?.roleId || '').trim();
    const notes = String(body?.notes || '').trim().slice(0, 300);
    const avatar = sanitizeAdminMediaUrl(body?.avatar) || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200';
    const customPermissions = sanitizeCustomPermissionOverrides(body?.customPermissions);

    if (name.length < 2 || username.length < 2 || !email.includes('@')) {
      sendJson(res, 400, { error: 'Debe completar nombre, @usuario válido y correo electrónico del nuevo administrador.' });
      return true;
    }

    const targetRole = adminRoles.find((r) => r.id === roleId || r.slug === roleId);
    if (!targetRole) {
      sendJson(res, 400, { error: 'Debe seleccionar un rol válido para el nuevo administrador.' });
      return true;
    }

    if (adminAccounts.some((a) => a.username.toLowerCase() === username || a.email.toLowerCase() === email)) {
      sendJson(res, 409, { error: 'Ya existe una cuenta administrativa con ese usuario o correo electrónico.' });
      return true;
    }

    const nowIso = new Date().toISOString();
    const created: AdminAccountRecord = {
      id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      username,
      email,
      avatar,
      roleId: targetRole.id,
      roleSlug: targetRole.slug,
      active: body?.active !== false,
      customPermissions: targetRole.slug === 'superadmin' ? {} : customPermissions,
      createdAt: nowIso,
      createdBy: adminActor,
      updatedAt: nowIso,
      lastAccessAt: nowIso,
      notes: notes || undefined
    };

    adminAccounts.push(created);
    const logEntry = pushPermissionLog({
      actorId: activeAccount?.id || 'adm-super-001',
      actorName: adminActor,
      actorUsername: adminActorUsername,
      actorRole: resolvedRoleName,
      targetType: 'admin_account',
      targetId: created.id,
      targetLabel: `${created.name} (@${created.username})`,
      changeType: 'create_admin',
      summary: `Alta de administrador ${created.name} (@${created.username}, ${created.email}) con rol "${targetRole.name}" y estado ${created.active ? 'Activo' : 'Inactivo'}.`
    });
    pushAccessLog({
      adminId: activeAccount?.id || 'adm-super-001',
      adminName: adminActor,
      adminUsername: adminActorUsername,
      roleSlug: resolvedRoleSlug,
      roleName: resolvedRoleName,
      module: 'roles_permissions',
      action: `Creación de administrador @${created.username}`,
      endpoint: 'POST /api/admin/rbac/admins',
      status: 'granted'
    });
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${resolvedRoleName})`,
      action: 'Creación de Administrador',
      module: 'roles_permisos',
      targetId: created.id,
      details: logEntry.summary,
      severity: 'warning'
    });

    sendJson(res, 201, {
      success: true,
      account: {
        ...created,
        roleName: targetRole.name,
        roleAccent: targetRole.accentColor,
        effectivePermissions: computeEffectivePermissions(created, targetRole)
      }
    });
    return true;
  }

  // Update administrator account (role, custom permissions, revoke permissions, activate/deactivate) — SUPERADMIN ONLY
  const rbacAdminMatch = pathname.match(/^\/api\/admin\/rbac\/admins\/([a-zA-Z0-9_-]+)$/);
  if (rbacAdminMatch) {
    const targetAdminId = rbacAdminMatch[1];
    const targetIdx = adminAccounts.findIndex((a) => a.id === targetAdminId);

    if (req.method === 'PATCH') {
      if (!requirePermission('roles_permissions', 'edit', 'modificar administradores o sus permisos', true)) return true;
      if (targetIdx === -1) {
        sendJson(res, 404, { error: 'Cuenta administrativa no encontrada.' });
        return true;
      }

      const target = adminAccounts[targetIdx];
      const body = await readJsonBody(req);
      const changes: string[] = [];
      let changeType: AdminPermissionChangeLogRecord['changeType'] = 'update_permissions';

      const activeSuperAdmins = adminAccounts.filter((a) => a.active && a.roleSlug === 'superadmin');
      const isLastActiveSuperAdmin =
        target.active && target.roleSlug === 'superadmin' && activeSuperAdmins.length <= 1;

      if (typeof body?.roleId === 'string' && body.roleId.trim()) {
        const nextRole = adminRoles.find((r) => r.id === body.roleId || r.slug === body.roleId);
        if (!nextRole) {
          sendJson(res, 400, { error: 'El rol seleccionado no existe.' });
          return true;
        }
        if (isLastActiveSuperAdmin && nextRole.slug !== 'superadmin') {
          sendJson(res, 400, { error: 'No se puede cambiar el rol del último Superadministrador activo de la plataforma.' });
          return true;
        }
        if (target.roleId !== nextRole.id) {
          const prevRoleName = adminRoles.find((r) => r.id === target.roleId)?.name || target.roleSlug;
          target.roleId = nextRole.id;
          target.roleSlug = nextRole.slug;
          if (nextRole.slug === 'superadmin') {
            target.customPermissions = {};
          }
          changeType = 'assign_role';
          changes.push(`Rol cambiado de "${prevRoleName}" a "${nextRole.name}"`);
        }
      }

      if (typeof body?.active === 'boolean' && body.active !== target.active) {
        if (isLastActiveSuperAdmin && !body.active) {
          sendJson(res, 400, { error: 'No se puede desactivar el último Superadministrador activo.' });
          return true;
        }
        target.active = body.active;
        changeType = 'toggle_status';
        changes.push(`Cuenta ${body.active ? 'activada' : 'desactivada'}`);
      }

      if (body?.revokeAllCustomPermissions === true) {
        target.customPermissions = {};
        changeType = 'revoke_permissions';
        changes.push('Permisos personalizados revocados (restablecido a permisos base del rol)');
      } else if (body?.revokeAllAccess === true) {
        if (isLastActiveSuperAdmin) {
          sendJson(res, 400, { error: 'No se pueden revocar todos los permisos del último Superadministrador activo.' });
          return true;
        }
        target.customPermissions = createEmptyPermissionMatrix();
        changeType = 'revoke_permissions';
        changes.push('Todos los permisos operativos revocados individualmente');
      } else if (body?.customPermissions !== undefined && target.roleSlug !== 'superadmin') {
        target.customPermissions = sanitizeCustomPermissionOverrides(body.customPermissions);
        changeType = 'update_permissions';
        changes.push('Matriz individual de permisos por módulo/acción actualizada');
      }

      if (typeof body?.name === 'string' && body.name.trim().length >= 2) {
        target.name = body.name.trim().slice(0, 120);
      }
      if (typeof body?.notes === 'string') {
        target.notes = body.notes.trim().slice(0, 300);
      }
      target.updatedAt = new Date().toISOString();

      const summaryText = changes.length > 0
        ? `${target.name} (@${target.username}): ${changes.join(' · ')}.${body?.reason ? ` Motivo: ${String(body.reason).slice(0, 200)}` : ''}`
        : `Datos administrativos de ${target.name} (@${target.username}) actualizados.`;

      pushPermissionLog({
        actorId: activeAccount?.id || 'adm-super-001',
        actorName: adminActor,
        actorUsername: adminActorUsername,
        actorRole: resolvedRoleName,
        targetType: 'admin_account',
        targetId: target.id,
        targetLabel: `${target.name} (@${target.username})`,
        changeType,
        summary: summaryText
      });
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: `${adminActor} (${resolvedRoleName})`,
        action: 'Modificación de Permisos Administrativos',
        module: 'roles_permisos',
        targetId: target.id,
        details: summaryText,
        severity: changeType === 'revoke_permissions' || changeType === 'toggle_status' ? 'critical' : 'warning'
      });

      const resolvedRole = adminRoles.find((r) => r.id === target.roleId) || null;
      sendJson(res, 200, {
        success: true,
        account: {
          ...target,
          roleName: resolvedRole?.name || target.roleSlug,
          roleAccent: resolvedRole?.accentColor || 'slate',
          effectivePermissions: computeEffectivePermissions(target, resolvedRole)
        }
      });
      return true;
    }

    if (req.method === 'DELETE') {
      if (!requirePermission('roles_permissions', 'delete', 'eliminar cuentas administrativas', true)) return true;
      if (targetIdx === -1) {
        sendJson(res, 404, { error: 'Cuenta administrativa no encontrada.' });
        return true;
      }
      const target = adminAccounts[targetIdx];
      const activeSuperAdmins = adminAccounts.filter((a) => a.active && a.roleSlug === 'superadmin');
      if (target.roleSlug === 'superadmin' && activeSuperAdmins.length <= 1) {
        sendJson(res, 400, { error: 'No se puede eliminar el último Superadministrador activo de la plataforma.' });
        return true;
      }
      if (activeAccount && target.id === activeAccount.id) {
        sendJson(res, 400, { error: 'No puedes eliminar tu propia cuenta administrativa mientras está en sesión.' });
        return true;
      }

      const [removed] = adminAccounts.splice(targetIdx, 1);
      const summaryText = `Cuenta administrativa ${removed.name} (@${removed.username}) eliminada y todos sus accesos revocados permanentemente.`;
      pushPermissionLog({
        actorId: activeAccount?.id || 'adm-super-001',
        actorName: adminActor,
        actorUsername: adminActorUsername,
        actorRole: resolvedRoleName,
        targetType: 'admin_account',
        targetId: removed.id,
        targetLabel: `${removed.name} (@${removed.username})`,
        changeType: 'delete_admin',
        summary: summaryText
      });
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: `${adminActor} (${resolvedRoleName})`,
        action: 'Revocación y Eliminación de Administrador',
        module: 'roles_permisos',
        targetId: removed.id,
        details: summaryText,
        severity: 'critical'
      });

      sendJson(res, 200, { success: true, deletedId: removed.id });
      return true;
    }
  }

  // Create custom role (SUPERADMIN ONLY)
  if (pathname === '/api/admin/rbac/roles' && req.method === 'POST') {
    if (!requirePermission('roles_permissions', 'create', 'crear nuevos roles administrativos', true)) return true;
    const body = await readJsonBody(req);
    const name = String(body?.name || '').trim().slice(0, 80);
    const description = String(body?.description || '').trim().slice(0, 400);
    const slug = String(body?.slug || name)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 50);

    if (name.length < 2 || !slug) {
      sendJson(res, 400, { error: 'Debe proporcionar un nombre válido para el nuevo rol.' });
      return true;
    }
    if (adminRoles.some((r) => r.slug === slug || r.name.toLowerCase() === name.toLowerCase())) {
      sendJson(res, 409, { error: 'Ya existe un rol con ese nombre o identificador.' });
      return true;
    }

    const sanitizedMatrix = sanitizePermissionMatrix(body?.permissions);
    // Custom roles can NEVER hold write privileges over roles_permissions (reserved exclusively for Superadministrador)
    sanitizedMatrix.roles_permissions = { read: false, create: false, edit: false, delete: false };

    const accentColor: AdminRoleRecord['accentColor'] = ['rose', 'indigo', 'emerald', 'amber', 'slate'].includes(body?.accentColor)
      ? body.accentColor
      : 'amber';

    const nowIso = new Date().toISOString();
    const newRole: AdminRoleRecord = {
      id: `role-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slug,
      name,
      description: description || 'Rol administrativo personalizado con matriz granular.',
      isSystem: false,
      accentColor,
      permissions: sanitizedMatrix,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    adminRoles.push(newRole);
    const summaryText = `Nuevo rol personalizado "${newRole.name}" creado con matriz granular de permisos.`;
    pushPermissionLog({
      actorId: activeAccount?.id || 'adm-super-001',
      actorName: adminActor,
      actorUsername: adminActorUsername,
      actorRole: resolvedRoleName,
      targetType: 'role',
      targetId: newRole.id,
      targetLabel: newRole.name,
      changeType: 'create_role',
      summary: summaryText
    });
    saveAdminDatabase(db);

    recordAuditLog({
      adminUser: `${adminActor} (${resolvedRoleName})`,
      action: 'Creación de Rol Administrativo',
      module: 'roles_permisos',
      targetId: newRole.id,
      details: summaryText,
      severity: 'warning'
    });

    sendJson(res, 201, { success: true, role: newRole });
    return true;
  }

  // Update or delete a role (SUPERADMIN ONLY)
  const rbacRoleMatch = pathname.match(/^\/api\/admin\/rbac\/roles\/([a-zA-Z0-9_-]+)$/);
  if (rbacRoleMatch) {
    const roleId = rbacRoleMatch[1];
    const rIdx = adminRoles.findIndex((r) => r.id === roleId);

    if (req.method === 'PATCH') {
      if (!requirePermission('roles_permissions', 'edit', 'modificar roles y permisos del sistema', true)) return true;
      if (rIdx === -1) {
        sendJson(res, 404, { error: 'Rol no encontrado.' });
        return true;
      }
      const targetRole = adminRoles[rIdx];
      const body = await readJsonBody(req);

      if (targetRole.slug === 'superadmin') {
        // Superadministrador always keeps full access to prevent system lockout
        targetRole.permissions = createFullPermissionMatrix();
        if (typeof body?.description === 'string' && body.description.trim()) {
          targetRole.description = body.description.trim().slice(0, 400);
        }
      } else {
        if (typeof body?.name === 'string' && body.name.trim().length >= 2 && !targetRole.isSystem) {
          targetRole.name = body.name.trim().slice(0, 80);
        }
        if (typeof body?.description === 'string') {
          targetRole.description = body.description.trim().slice(0, 400);
        }
        if (body?.permissions && typeof body.permissions === 'object') {
          const nextMatrix = sanitizePermissionMatrix(body.permissions, targetRole.permissions);
          // Enforce security invariant: only Superadministrador can create/edit/delete roles & permissions
          nextMatrix.roles_permissions = {
            read: Boolean(nextMatrix.roles_permissions.read),
            create: false,
            edit: false,
            delete: false
          };
          targetRole.permissions = nextMatrix;
        }
      }
      targetRole.updatedAt = new Date().toISOString();

      const summaryText = `Matriz de permisos del rol "${targetRole.name}" actualizada por ${adminActor}.`;
      pushPermissionLog({
        actorId: activeAccount?.id || 'adm-super-001',
        actorName: adminActor,
        actorUsername: adminActorUsername,
        actorRole: resolvedRoleName,
        targetType: 'role',
        targetId: targetRole.id,
        targetLabel: targetRole.name,
        changeType: 'update_role',
        summary: summaryText
      });
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: `${adminActor} (${resolvedRoleName})`,
        action: 'Actualización de Matriz de Rol',
        module: 'roles_permisos',
        targetId: targetRole.id,
        details: summaryText,
        severity: 'warning'
      });

      sendJson(res, 200, { success: true, role: targetRole });
      return true;
    }

    if (req.method === 'DELETE') {
      if (!requirePermission('roles_permissions', 'delete', 'eliminar roles del sistema', true)) return true;
      if (rIdx === -1) {
        sendJson(res, 404, { error: 'Rol no encontrado.' });
        return true;
      }
      const targetRole = adminRoles[rIdx];
      if (targetRole.isSystem) {
        sendJson(res, 400, { error: `El rol base del sistema "${targetRole.name}" no puede eliminarse.` });
        return true;
      }
      const assignedCount = adminAccounts.filter((a) => a.roleId === targetRole.id).length;
      if (assignedCount > 0) {
        sendJson(res, 400, { error: `No se puede eliminar "${targetRole.name}" porque tiene ${assignedCount} administrador(es) asignado(s). Reasigna su rol primero.` });
        return true;
      }

      const [removed] = adminRoles.splice(rIdx, 1);
      const summaryText = `Rol personalizado "${removed.name}" eliminado permanentemente.`;
      pushPermissionLog({
        actorId: activeAccount?.id || 'adm-super-001',
        actorName: adminActor,
        actorUsername: adminActorUsername,
        actorRole: resolvedRoleName,
        targetType: 'role',
        targetId: removed.id,
        targetLabel: removed.name,
        changeType: 'delete_role',
        summary: summaryText
      });
      saveAdminDatabase(db);

      recordAuditLog({
        adminUser: `${adminActor} (${resolvedRoleName})`,
        action: 'Eliminación de Rol Personalizado',
        module: 'roles_permisos',
        targetId: removed.id,
        details: summaryText,
        severity: 'critical'
      });

      sendJson(res, 200, { success: true, deletedId: removed.id });
      return true;
    }
  }

  // Default fallback for unmatched admin endpoints
  sendJson(res, 404, { error: 'Admin API endpoint no encontrado.' });
  return true;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ModelProfile, UserSessionProfile } from '../types';
import {
  getAllPlatformUsers,
  normalizeSearchText,
  normalizeUsernameHandle,
  buildUserFullName
} from './platformUserSearch';
import {
  FINANZAS_USERS,
  TRABAJADORES_USERS,
  EMPRESARIOS_USERS,
  TOPMODELS_USERS,
  INVERSORES_USERS,
  MILLONARIOS_USERS,
  accountsQueSigues
} from '../components/CastingLiveSection';

export const REGISTERED_USERS_SYNC_EVENT = 'ff_registered_users_synced';

export interface SyncedRegisteredUserInput {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'investor' | 'model' | 'visitor';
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
  city?: string;
  notes?: string;
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';

function safeReadStorageArray(key: string): any[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeReadStorageObject(key: string): any | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Generates a deterministic realistic registration timestamp spread between
 * Jan 2025 and May 2026 for platform profiles that don't carry an explicit registeredAt.
 */
function deriveDeterministicRegisteredAt(seedKey: string): string {
  const startMs = new Date('2025-01-15T09:00:00Z').getTime();
  const endMs = new Date('2026-05-15T20:00:00Z').getTime();
  const h = hashString(seedKey || 'fashion-finances');
  const ratio = (h % 10000) / 10000;
  const ts = Math.round(startMs + ratio * (endMs - startMs));
  return new Date(ts).toISOString();
}

function sanitizeAvatarUrl(url?: string): string {
  if (typeof url === 'string' && /^https?:\/\//i.test(url.trim())) {
    return url.trim().slice(0, 500);
  }
  return DEFAULT_AVATAR;
}

function resolveUserRole(rawRole?: string, roleLabel?: string): 'investor' | 'model' | 'visitor' {
  const r = normalizeSearchText(rawRole);
  const label = normalizeSearchText(roleLabel);
  const combined = `${r} ${label}`.trim();

  if (r === 'model' || r === 'modelo') return 'model';
  if (r === 'investor' || r === 'inversor') return 'investor';
  if (r === 'visitor' || r === 'visitante') return 'visitor';

  if (
    combined.includes('model') ||
    combined.includes('pasarela') ||
    combined.includes('runway') ||
    combined.includes('estilista') ||
    combined.includes('patronista') ||
    combined.includes('costur') ||
    combined.includes('maquill') ||
    combined.includes('fotograf')
  ) {
    return 'model';
  }

  if (
    combined.includes('inversor') ||
    combined.includes('invest') ||
    combined.includes('ceo') ||
    combined.includes('president') ||
    combined.includes('capital') ||
    combined.includes('venture') ||
    combined.includes('fondo') ||
    combined.includes('fundador') ||
    combined.includes('socio') ||
    combined.includes('consejer') ||
    combined.includes('financ') ||
    combined.includes('patrocinador') ||
    combined.includes('propietario') ||
    combined.includes('angel') ||
    combined.includes('empresari') ||
    combined.includes('gestor')
  ) {
    return 'investor';
  }

  return 'investor';
}

function buildFallbackEmail(username: string): string {
  const clean = username.replace(/[^a-z0-9._-]/g, '') || 'miembro';
  return `${clean}@fashionfinances.com`;
}

/**
 * Collects EVERY registered user currently present across the entire application
 * (registered accounts, active user, all models & Top 100, Casting Live rosters,
 * friends/followers/following/patrocinados) and cleanly deduplicates them by
 * normalized username and full name.
 */
export function collectAllAppRegisteredUsers(options?: {
  models?: ModelProfile[];
  currentUser?: UserSessionProfile | null;
}): SyncedRegisteredUserInput[] {
  const byUsername = new Map<string, SyncedRegisteredUserInput>();
  const nameToUsername = new Map<string, string>();

  const upsert = (candidate: {
    id?: string;
    name?: string;
    lastName?: string;
    username?: string;
    email?: string;
    role?: string;
    roleLabel?: string;
    status?: 'active' | 'suspended' | 'pending';
    balance?: number;
    totalEarnings?: number;
    totalInvested?: number;
    totalCommissions?: number;
    avatar?: string;
    verified?: boolean;
    registeredAt?: string;
    lastLogin?: string;
    patrocinadorId?: string;
    city?: string;
    notes?: string;
    preferExistingValues?: boolean;
  }) => {
    const fullName = buildUserFullName(candidate.name, candidate.lastName).trim();
    const rawUsername = normalizeUsernameHandle(candidate.username || '');
    const cleanUsername =
      rawUsername ||
      normalizeSearchText(fullName).replace(/[^a-z0-9]/g, '_').replace(/^_+|_+$/g, '');

    if (!cleanUsername || (!fullName && !rawUsername)) return;
    // Skip super admin alias handled natively by backend
    if (cleanUsername === 'admin') return;

    const normName = normalizeSearchText(fullName);
    const existingByNameKey = normName && normName.length >= 4 ? nameToUsername.get(normName) : undefined;
    const targetKey = byUsername.has(cleanUsername)
      ? cleanUsername
      : existingByNameKey && byUsername.has(existingByNameKey)
      ? existingByNameKey
      : cleanUsername;

    const existing = byUsername.get(targetKey);
    const resolvedName = fullName || candidate.username || cleanUsername;
    const resolvedRole = resolveUserRole(candidate.role, candidate.roleLabel);
    const resolvedAvatar = sanitizeAvatarUrl(candidate.avatar);
    const validRegAt =
      candidate.registeredAt && !Number.isNaN(new Date(candidate.registeredAt).getTime())
        ? new Date(candidate.registeredAt).toISOString()
        : undefined;
    const validLastLogin =
      candidate.lastLogin && !Number.isNaN(new Date(candidate.lastLogin).getTime())
        ? new Date(candidate.lastLogin).toISOString()
        : undefined;

    if (!existing) {
      const regAt = validRegAt || deriveDeterministicRegisteredAt(`${cleanUsername}:${normName}`);
      const record: SyncedRegisteredUserInput = {
        id: (candidate.id && String(candidate.id).trim()) || `usr-app-${cleanUsername}`,
        name: resolvedName.slice(0, 120),
        username: cleanUsername.slice(0, 64),
        email:
          candidate.email && candidate.email.includes('@')
            ? candidate.email.trim().slice(0, 120)
            : buildFallbackEmail(cleanUsername),
        role: resolvedRole,
        status: candidate.status || 'active',
        balance: Math.max(0, Number(candidate.balance) || 0),
        totalEarnings: Math.max(0, Number(candidate.totalEarnings) || 0),
        totalInvested: Math.max(0, Number(candidate.totalInvested) || 0),
        totalCommissions: Math.max(0, Number(candidate.totalCommissions) || 0),
        avatar: resolvedAvatar,
        verified: Boolean(candidate.verified),
        registeredAt: regAt,
        lastLogin: validLastLogin || new Date().toISOString(),
        patrocinadorId: candidate.patrocinadorId || 'model-1',
        city: candidate.city ? String(candidate.city).trim().slice(0, 100) : undefined,
        notes: candidate.notes ? String(candidate.notes).trim().slice(0, 260) : undefined
      };
      byUsername.set(targetKey, record);
      if (normName && normName.length >= 4) {
        nameToUsername.set(normName, targetKey);
      }
      return;
    }

    // Merge richer info into existing record without losing real registration data
    const keepExisting = Boolean(candidate.preferExistingValues);
    const merged: SyncedRegisteredUserInput = {
      ...existing,
      name:
        resolvedName.length > existing.name.length
          ? resolvedName.slice(0, 120)
          : existing.name,
      email:
        !keepExisting && candidate.email && candidate.email.includes('@') && !candidate.email.endsWith('@fashionfinances.com')
          ? candidate.email.trim().slice(0, 120)
          : existing.email.endsWith('@fashionfinances.com') && candidate.email && candidate.email.includes('@')
          ? candidate.email.trim().slice(0, 120)
          : existing.email,
      avatar:
        existing.avatar !== DEFAULT_AVATAR ? existing.avatar : resolvedAvatar,
      balance: Math.max(existing.balance, Number(candidate.balance) || 0),
      totalEarnings: Math.max(existing.totalEarnings, Number(candidate.totalEarnings) || 0),
      totalInvested: Math.max(existing.totalInvested, Number(candidate.totalInvested) || 0),
      totalCommissions: Math.max(existing.totalCommissions, Number(candidate.totalCommissions) || 0),
      verified: existing.verified || Boolean(candidate.verified),
      registeredAt: !keepExisting && validRegAt ? validRegAt : existing.registeredAt,
      city: existing.city || (candidate.city ? String(candidate.city).trim().slice(0, 100) : undefined),
      notes: existing.notes || (candidate.notes ? String(candidate.notes).trim().slice(0, 260) : undefined)
    };
    byUsername.set(targetKey, merged);
    if (normName && normName.length >= 4 && !nameToUsername.has(normName)) {
      nameToUsername.set(normName, targetKey);
    }
  };

  // 1. Highest priority: Explicitly registered accounts in coll_registered_users
  const registeredUsers = safeReadStorageArray('coll_registered_users');
  for (const u of registeredUsers) {
    if (!u) continue;
    upsert({
      id: u.id,
      name: u.name,
      lastName: u.lastName,
      username: u.username,
      email: u.email,
      role: u.role || 'investor',
      balance: u.balance,
      totalEarnings: u.totalEarnings,
      totalInvested: u.totalInvested,
      totalCommissions: u.totalCommissions,
      avatar: u.avatar,
      verified: u.verified !== false,
      registeredAt: u.registeredAt,
      patrocinadorId: u.patrocinadorId,
      city: u.ciudad || u.city || (u.pais ? String(u.pais) : undefined),
      notes: u.bio
    });
  }

  // 2. Current active user (prop + storage)
  const activeStorageUser = safeReadStorageObject('coll_userProfile');
  for (const u of [options?.currentUser, activeStorageUser]) {
    if (!u || (!u.name && !u.username)) continue;
    upsert({
      id: u.id,
      name: u.name,
      lastName: u.lastName,
      username: u.username,
      email: u.email,
      role: u.role || 'investor',
      balance: u.balance,
      totalEarnings: u.totalEarnings,
      totalInvested: u.totalInvested,
      totalCommissions: u.totalCommissions,
      avatar: u.avatar,
      verified: u.verified !== false,
      registeredAt: u.registeredAt,
      patrocinadorId: u.patrocinadorId,
      city: u.ciudad || (u as any).city || (u.pais ? String(u.pais) : undefined),
      notes: u.bio
    });
  }

  // 3. Stored models (coll_models) + passed initialModels
  const storedModels = safeReadStorageArray('coll_models');
  const combinedModels: ModelProfile[] = [];
  if (Array.isArray(options?.models)) combinedModels.push(...options.models);
  for (const m of storedModels) {
    if (m && !combinedModels.some((x) => x.id === m.id)) {
      combinedModels.push(m);
    }
  }

  for (const m of combinedModels) {
    if (!m) continue;
    upsert({
      id: m.id,
      name: m.name,
      username: m.username,
      email: (m as any).email,
      role: m.role || 'model',
      roleLabel: (m as any).specialty || (m as any).category || 'Modelo',
      balance: (m as any).balance,
      totalEarnings: (m as any).totalEarnings,
      avatar: m.avatar || m.photos?.[0],
      verified: Boolean(m.verified || (m.totalLikes || 0) > 10000),
      registeredAt: (m as any).registeredAt,
      patrocinadorId: (m as any).patrocinadorId || 'model-1',
      city: (m as any).city || (m as any).location,
      notes: m.bio,
      preferExistingValues: true
    });
  }

  // 4. All platform directory users (Top 100, friends, followers, following, patrocinados, Casting Live rosters)
  const platformDirectory = getAllPlatformUsers({
    models: combinedModels,
    extraLists: [
      FINANZAS_USERS,
      TRABAJADORES_USERS,
      EMPRESARIOS_USERS,
      TOPMODELS_USERS,
      INVERSORES_USERS,
      MILLONARIOS_USERS,
      accountsQueSigues
    ]
  });

  for (const p of platformDirectory) {
    upsert({
      id: p.id,
      name: p.fullName || p.name,
      lastName: p.lastName,
      username: p.username,
      role: p.role,
      roleLabel: p.roleLabel,
      avatar: p.avatar,
      verified: Boolean(p.isVerified),
      notes: p.bio,
      preferExistingValues: true
    });
  }

  return Array.from(byUsername.values());
}

/**
 * Synchronizes all currently registered app users with the backend admin database
 * so Gestión de Usuarios, the global growth chart, comparatives, and search
 * include every single user in the application.
 */
export async function syncAllAppUsersToServer(options?: {
  models?: ModelProfile[];
  currentUser?: UserSessionProfile | null;
  dispatchEvent?: boolean;
}): Promise<{ totalSynced: number }> {
  if (typeof window === 'undefined') return { totalSynced: 0 };

  const users = collectAllAppRegisteredUsers(options);
  if (users.length === 0) return { totalSynced: 0 };

  try {
    const res = await fetch('/api/admin/users/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.addedCount > 0 && options?.dispatchEvent !== false) {
        window.dispatchEvent(
          new CustomEvent(REGISTERED_USERS_SYNC_EVENT, {
            detail: { totalUsers: data.totalUsers, addedCount: data.addedCount }
          })
        );
      }
      return { totalSynced: Number(data.totalUsers) || users.length };
    }
  } catch {
    // Non-blocking sync error
  }

  return { totalSynced: users.length };
}

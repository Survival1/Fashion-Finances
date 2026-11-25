import { ModelProfile } from '../types';
import { generateInitialModels, generateTop100Ranking } from './seedData';
import { DEFAULT_FRIENDS } from './friendsService';
import { DEFAULT_FOLLOWED_USERS } from './followingService';

export interface PlatformDirectoryUser {
  id: string;
  name: string;
  lastName?: string;
  fullName: string;
  username: string;
  avatar: string;
  bio: string;
  role?: string;
  roleLabel: string;
  isVerified?: boolean;
  isOnline?: boolean;
  isCastingLive?: boolean;
  isNew?: boolean;
  rawModel?: ModelProfile;
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260';

export const normalizeSearchText = (value?: string | null): string =>
  (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const normalizeUsernameHandle = (value?: string | null): string =>
  normalizeSearchText(value).replace(/^@+/, '').replace(/\s+/g, '');

export const buildUserFullName = (name?: string | null, lastName?: string | null): string => {
  const cleanName = (name || '').trim();
  const cleanLast = (lastName || '').trim();
  if (!cleanName && !cleanLast) return '';
  if (!cleanLast) return cleanName;
  if (!cleanName) return cleanLast;

  const normName = normalizeSearchText(cleanName);
  const normLast = normalizeSearchText(cleanLast);
  if (normName === normLast || normName.endsWith(` ${normLast}`) || normName.includes(normLast)) {
    return cleanName;
  }
  return `${cleanName} ${cleanLast}`.trim();
};

const safeReadStorageArray = (key: string): any[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const safeReadStorageObject = (key: string): any | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

export interface SearchableUserCandidate {
  name?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  username?: string | null;
}

export const matchesPlatformUserQuery = (
  user: SearchableUserCandidate | null | undefined,
  rawQuery: string
): boolean => {
  if (!user) return false;
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;

  const qNorm = normalizeSearchText(trimmed);
  const qNoAt = normalizeSearchText(trimmed.replace(/^@+/, ''));
  const qHandle = normalizeUsernameHandle(trimmed);
  if (!qNorm && !qHandle) return true;

  const fullName = user.fullName || buildUserFullName(user.name, user.lastName);
  const fullNameNorm = normalizeSearchText(fullName);
  const firstNameNorm = normalizeSearchText(user.name);
  const lastNameNorm = normalizeSearchText(
    user.lastName ||
      (fullName.includes(' ') ? fullName.split(/\s+/).slice(1).join(' ') : '')
  );
  const usernameNorm = normalizeUsernameHandle(user.username);
  const compactFullName = fullNameNorm.replace(/\s+/g, '');

  // 1. Direct match on full name, first name, last name, or username (with or without @)
  if (qNorm && (fullNameNorm.includes(qNorm) || firstNameNorm.includes(qNorm) || lastNameNorm.includes(qNorm))) {
    return true;
  }
  if (qNoAt && (fullNameNorm.includes(qNoAt) || firstNameNorm.includes(qNoAt) || lastNameNorm.includes(qNoAt))) {
    return true;
  }
  if (qHandle && (usernameNorm.includes(qHandle) || compactFullName.includes(qHandle))) {
    return true;
  }

  // 2. Multi-word match (e.g. "Nombre Apellidos", "Apellidos Nombre", "Nombre SegundoApellido")
  const tokens = qNoAt.split(' ').filter(Boolean);
  if (tokens.length > 1) {
    const nameWords = fullNameNorm.split(' ').filter(Boolean);
    const allTokensMatch = tokens.every((token) => {
      const cleanToken = token.replace(/^@+/, '');
      if (!cleanToken) return true;
      return (
        nameWords.some((word) => word.includes(cleanToken)) ||
        fullNameNorm.includes(cleanToken) ||
        lastNameNorm.includes(cleanToken) ||
        usernameNorm.includes(cleanToken)
      );
    });
    if (allTokensMatch) return true;
  }

  return false;
};

export const getPlatformUserMatchScore = (
  user: SearchableUserCandidate,
  rawQuery: string
): number => {
  const qNorm = normalizeSearchText(rawQuery.replace(/^@+/, ''));
  const qHandle = normalizeUsernameHandle(rawQuery);
  const fullName = user.fullName || buildUserFullName(user.name, user.lastName);
  const fullNameNorm = normalizeSearchText(fullName);
  const firstNameNorm = normalizeSearchText(user.name);
  const usernameNorm = normalizeUsernameHandle(user.username);

  if (qHandle && usernameNorm === qHandle) return 100;
  if (qNorm && fullNameNorm === qNorm) return 95;
  if (qNorm && firstNameNorm === qNorm) return 90;
  if (qHandle && usernameNorm.startsWith(qHandle)) return 85;
  if (qNorm && fullNameNorm.startsWith(qNorm)) return 80;
  if (qNorm && fullNameNorm.split(' ').some((w) => w.startsWith(qNorm))) return 70;
  return 50;
};

export const searchPlatformUsers = <T extends SearchableUserCandidate>(
  users: T[],
  rawQuery: string
): T[] => {
  const trimmed = rawQuery.trim();
  if (!trimmed) return users;

  return users
    .filter((u) => matchesPlatformUserQuery(u, trimmed))
    .sort((a, b) => getPlatformUserMatchScore(b, trimmed) - getPlatformUserMatchScore(a, trimmed));
};

export const getAllPlatformUsers = (options?: {
  models?: ModelProfile[];
  extraLists?: any[][];
}): PlatformDirectoryUser[] => {
  const byKey = new Map<string, PlatformDirectoryUser>();

  const upsert = (entry: {
    id?: string;
    name?: string;
    lastName?: string;
    username?: string;
    avatar?: string;
    bio?: string;
    role?: string;
    roleLabel?: string;
    isVerified?: boolean;
    isOnline?: boolean;
    isCastingLive?: boolean;
    isNew?: boolean;
    rawModel?: ModelProfile;
  }) => {
    const fullName = buildUserFullName(entry.name, entry.lastName);
    const cleanUsername = (entry.username || '')
      .replace(/^@+/, '')
      .trim();
    const fallbackHandle = cleanUsername
      ? normalizeUsernameHandle(cleanUsername)
      : normalizeSearchText(fullName).replace(/[^a-z0-9]/g, '_');

    if (!fullName && !fallbackHandle) return;

    const dedupeKey = fallbackHandle || normalizeSearchText(entry.id || fullName);
    if (!dedupeKey) return;

    const existing = byKey.get(dedupeKey);
    const resolvedName = fullName || cleanUsername || fallbackHandle;
    const resolvedLastName =
      (entry.lastName || '').trim() ||
      (resolvedName.includes(' ') ? resolvedName.split(/\s+/).slice(1).join(' ') : '');
    const resolvedUsername = cleanUsername || fallbackHandle;
    const resolvedRoleLabel =
      entry.roleLabel ||
      (entry.role === 'investor'
        ? 'Inversor'
        : entry.role === 'model'
        ? 'Modelo'
        : 'Usuario');

    if (!existing) {
      byKey.set(dedupeKey, {
        id: entry.id || `user-${dedupeKey}`,
        name: resolvedName,
        lastName: resolvedLastName || undefined,
        fullName: resolvedName,
        username: resolvedUsername,
        avatar: entry.avatar || DEFAULT_AVATAR,
        bio: entry.bio || 'Miembro oficial en Fashion Finances.',
        role: entry.role,
        roleLabel: resolvedRoleLabel,
        isVerified: entry.isVerified,
        isOnline: entry.isOnline,
        isCastingLive: entry.isCastingLive,
        isNew: entry.isNew,
        rawModel: entry.rawModel
      });
    } else {
      // Enrich existing entry with richer full name, lastName, avatar, bio, or model reference
      const betterFullName =
        resolvedName.length > existing.fullName.length ? resolvedName : existing.fullName;
      byKey.set(dedupeKey, {
        ...existing,
        name: betterFullName,
        fullName: betterFullName,
        lastName: existing.lastName || resolvedLastName || undefined,
        avatar: existing.avatar && existing.avatar !== DEFAULT_AVATAR ? existing.avatar : (entry.avatar || existing.avatar),
        bio:
          existing.bio && existing.bio !== 'Miembro oficial en Fashion Finances.'
            ? existing.bio
            : (entry.bio || existing.bio),
        role: existing.role || entry.role,
        roleLabel: existing.roleLabel !== 'Usuario' ? existing.roleLabel : resolvedRoleLabel,
        isVerified: existing.isVerified || entry.isVerified,
        isOnline: existing.isOnline || entry.isOnline,
        isCastingLive: existing.isCastingLive || entry.isCastingLive,
        isNew: existing.isNew || entry.isNew,
        rawModel: existing.rawModel || entry.rawModel
      });
    }
  };

  // 1. Models passed from state (or seeded initial models)
  const baseModels = options?.models && options.models.length > 0 ? options.models : generateInitialModels();
  for (const m of baseModels) {
    upsert({
      id: m.id,
      name: m.name,
      username: m.username,
      avatar: m.avatar || m.photos?.[0],
      bio: m.bio,
      role: m.role || 'model',
      roleLabel: m.role === 'investor' ? 'Inversor' : ((m as any).specialty || (m as any).category || 'Modelo'),
      isVerified: Boolean(m.verified || (m.totalLikes || 0) > 50000),
      isOnline: m.isOnline !== false,
      isCastingLive: Boolean(m.isCastingLive),
      rawModel: m
    });
  }

  // 2. Full Top 100 official ranking models (females + males)
  try {
    const ranking = generateTop100Ranking();
    for (const m of [...ranking.females, ...ranking.males]) {
      upsert({
        id: m.id,
        name: m.name,
        username: m.username,
        avatar: m.avatar || m.photos?.[0],
        bio: m.bio,
        role: m.role || 'model',
        roleLabel: 'Modelo Top 100',
        isVerified: Boolean(m.verified || (m.totalLikes || 0) > 10000),
        isOnline: m.isOnline !== false,
        isCastingLive: Boolean(m.isCastingLive),
        rawModel: m
      });
    }
  } catch {}

  // 3. All registered users stored in coll_registered_users (supports name + lastName + username)
  const registeredUsers = safeReadStorageArray('coll_registered_users');
  for (const u of registeredUsers) {
    if (!u) continue;
    upsert({
      id: u.id,
      name: u.name,
      lastName: u.lastName,
      username: u.username,
      avatar: u.avatar,
      bio: u.bio || (u.role === 'model' ? 'Modelo registrado en Fashion Finances.' : 'Inversor registrado en Fashion Finances.'),
      role: u.role || 'investor',
      roleLabel: u.role === 'model' ? 'Modelo' : 'Inversor',
      isVerified: Boolean(u.verified),
      isOnline: true
    });
  }

  // 4. Current active user profile in storage
  const activeProfile = safeReadStorageObject('coll_userProfile');
  if (activeProfile && (activeProfile.name || activeProfile.username)) {
    upsert({
      id: activeProfile.id,
      name: activeProfile.name,
      lastName: activeProfile.lastName,
      username: activeProfile.username,
      avatar: activeProfile.avatar,
      bio: activeProfile.bio,
      role: activeProfile.role || 'investor',
      roleLabel: activeProfile.role === 'model' ? 'Modelo' : 'Inversor',
      isVerified: Boolean(activeProfile.verified),
      isOnline: true
    });
  }

  // 5. Patrocinados / Sponsors
  const patrocinados = safeReadStorageArray('coll_patrocinados');
  for (const pat of patrocinados) {
    if (!pat) continue;
    upsert({
      id: pat.id,
      name: pat.name,
      lastName: pat.lastName,
      username: pat.username,
      avatar: pat.avatar,
      bio: pat.bio || `Perfil oficial de ${pat.name || pat.username} en Fashion Finances.`,
      role: pat.role || 'model',
      roleLabel: pat.role === 'investor' ? 'Inversor' : 'Modelo',
      isVerified: true,
      isOnline: pat.status === 'active'
    });
  }

  // 6. Friends, Following, Followers & Friend Requests across storage + defaults
  const socialCollections = [
    DEFAULT_FRIENDS,
    safeReadStorageArray('coll_friends'),
    safeReadStorageArray('ff_accepted_extra_friends'),
    DEFAULT_FOLLOWED_USERS,
    safeReadStorageArray('coll_following'),
    safeReadStorageArray('coll_followers'),
    safeReadStorageArray('ff_pending_received_requests'),
    safeReadStorageArray('ff_sent_friend_requests'),
    ...(options?.extraLists || [])
  ];

  for (const collection of socialCollections) {
    if (!Array.isArray(collection)) continue;
    for (const item of collection) {
      if (!item) continue;
      upsert({
        id: item.id,
        name: item.name,
        lastName: item.lastName,
        username: item.username,
        avatar: item.avatar,
        bio: item.bio || item.category,
        role: item.role,
        roleLabel: item.role === 'investor' ? 'Inversor' : (item.category || 'Modelo'),
        isVerified: Boolean(item.isVerified),
        isOnline: Boolean(item.isOnline ?? item.online),
        isCastingLive: Boolean(item.isCastingLive),
        isNew: Boolean(item.isNew),
        rawModel: item.rawModel
      });
    }
  }

  return Array.from(byKey.values());
};

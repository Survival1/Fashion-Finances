/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CastingVoteSource = 'para_ti' | 'live';

export interface SyncedCastingVoteEntry {
  id: string;
  source: CastingVoteSource;
  targetUsername: string;
  targetName: string;
  targetAvatar?: string;
  channelLabel: string;
  contentTitle: string;
  votesObtained: number;
  updatedAt: string;
}

export const SYNCED_CASTING_VOTES_STORAGE_KEY = 'ff_synced_casting_votes_v1';
export const CASTING_VOTES_SYNC_EVENT = 'ff_casting_votes_synced';

const DEFAULT_LIVE_CHANNELS_BASELINE: Array<{
  channelId: string;
  username: string;
  name: string;
  avatar: string;
  categoryLabel: string;
  title: string;
  defaultLikes: number;
  isHeroDefault?: boolean;
}> = [
  {
    channelId: 'live-adriana',
    username: 'adrianalima',
    name: 'Adriana Lima',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    categoryLabel: 'Canal Todos en Directo',
    title: "🌟 Pasarela Internacional Victoria's Secret & Alta Costura 2026",
    defaultLikes: 1200,
    isHeroDefault: true
  },
  {
    channelId: 'live-candice-runway',
    username: 'candiceswanepoel',
    name: 'Candice Swanepoel',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
    categoryLabel: 'Runway Model',
    title: '✨ Desfile Catwalk Oficial en París Fashion Week LIVE',
    defaultLikes: 24500
  },
  {
    channelId: 'live-isabella-atelier',
    username: 'isabelladubois',
    name: 'Isabella Dubois',
    avatar: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&q=80&w=200',
    categoryLabel: 'Atelier',
    title: '✂️ Taller de Patronaje, Corte y Confección Artesanal en Vivo',
    defaultLikes: 14200
  }
];

function normalizeUsername(raw?: string, fallbackName?: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
  if (cleaned) return cleaned;
  return String(fallbackName || 'usuario')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '') || 'usuario';
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Builds an entry for a Para Ti (Fashion Feed) video.
 */
export function buildParaTiVoteEntry(video: {
  id: string;
  username?: string;
  name?: string;
  avatar?: string;
  description?: string;
  title?: string;
  videoCategory?: string;
  likes?: number;
}, overrideVotes?: number): SyncedCastingVoteEntry {
  const username = normalizeUsername(video.username, video.name);
  const name = (video.name || video.username || 'Creador Fashion').trim();
  const category = (video.videoCategory || 'Todos').trim();
  const contentTitle = (video.title || video.description || `Vídeo de @${username}`).trim().slice(0, 140);
  const votes = Math.max(0, Math.round(Number(overrideVotes !== undefined ? overrideVotes : video.likes) || 0));

  return {
    id: `para-ti-${video.id}`,
    source: 'para_ti',
    targetUsername: username,
    targetName: name,
    targetAvatar: video.avatar,
    channelLabel: `Fashion Feed · Para Ti (${category})`,
    contentTitle,
    votesObtained: votes,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Builds an entry for a Canales en vivo (LIVE) broadcast.
 */
export function buildLiveChannelVoteEntry(channel: {
  id: string;
  username?: string;
  name?: string;
  avatar?: string;
  categoryLabel?: string;
  title?: string;
  likes?: number;
}, overrideVotes?: number): SyncedCastingVoteEntry {
  const username = normalizeUsername(channel.username, channel.name);
  const name = (channel.name || channel.username || 'Canal en Vivo').replace(/\s*\(TÚ\)\s*/i, '').trim();
  const categoryLabel = (channel.categoryLabel || 'Canal Todos en Directo').trim();
  const contentTitle = (channel.title || `Directo de @${username}`).trim().slice(0, 140);
  const votes = Math.max(0, Math.round(Number(overrideVotes !== undefined ? overrideVotes : channel.likes) || 0));

  return {
    id: `live-${channel.id}`,
    source: 'live',
    targetUsername: username,
    targetName: name,
    targetAvatar: channel.avatar,
    channelLabel: `Canales en Vivo · ${categoryLabel}`,
    contentTitle,
    votesObtained: votes,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Reads all synchronized Casting Live votes (Para Ti + Canales en vivo)
 * directly from localStorage, merging existing stored videos and live channels
 * so votes are always captured even before opening every tab.
 */
export function readSyncedCastingVotes(): SyncedCastingVoteEntry[] {
  if (typeof window === 'undefined') return [];

  const byId = new Map<string, SyncedCastingVoteEntry>();

  // 1. Existing synced store
  const storedList = safeParseJson<SyncedCastingVoteEntry[]>(
    localStorage.getItem(SYNCED_CASTING_VOTES_STORAGE_KEY),
    []
  );
  if (Array.isArray(storedList)) {
    for (const item of storedList) {
      if (item && item.id && (item.source === 'para_ti' || item.source === 'live')) {
        byId.set(item.id, item);
      }
    }
  }

  // 2. Hydrate from Para Ti uploaded videos & likes map (z.png)
  const likesMap = safeParseJson<Record<string, { count: number; userLiked: boolean }>>(
    localStorage.getItem('coll_casting_live_likes_map'),
    {}
  );
  const storedVideos = safeParseJson<any[]>(
    localStorage.getItem('coll_casting_live_videos'),
    []
  );
  const lastPublished = safeParseJson<any | null>(
    localStorage.getItem('last_published_video'),
    null
  );

  const candidateVideos: any[] = [];
  if (Array.isArray(storedVideos)) candidateVideos.push(...storedVideos);
  if (lastPublished && lastPublished.id) {
    if (!candidateVideos.some((v) => v && v.id === lastPublished.id)) {
      candidateVideos.unshift(lastPublished);
    }
  }

  for (const vid of candidateVideos) {
    if (!vid || !vid.id) continue;
    const mapped = likesMap[vid.id];
    const currentVotes = mapped ? Number(mapped.count) : Number(vid.likes || 0);
    const entryId = `para-ti-${vid.id}`;
    const existing = byId.get(entryId);
    if (!existing || existing.votesObtained !== currentVotes) {
      byId.set(entryId, buildParaTiVoteEntry(vid, currentVotes));
    }
  }

  // 3. Hydrate from Canales en vivo hero & live channels (z1.png)
  const heroLiked = localStorage.getItem('coll_hero_video_liked') === 'true';
  const storedHeroLikesRaw = localStorage.getItem('ff_hero_live_likes_count');
  const heroLikesCount = storedHeroLikesRaw
    ? Math.max(0, Number(storedHeroLikesRaw) || 1200)
    : heroLiked
    ? 1201
    : 1200;
  const liveChannelsLikesMap = safeParseJson<Record<string, number>>(
    localStorage.getItem('ff_live_channels_likes_map'),
    {}
  );

  for (const ch of DEFAULT_LIVE_CHANNELS_BASELINE) {
    const entryId = `live-${ch.channelId}`;
    const liveCount = ch.isHeroDefault
      ? heroLikesCount
      : liveChannelsLikesMap[ch.channelId] !== undefined
      ? Number(liveChannelsLikesMap[ch.channelId])
      : ch.defaultLikes;
    const existing = byId.get(entryId);
    if (!existing || existing.votesObtained !== liveCount) {
      byId.set(
        entryId,
        buildLiveChannelVoteEntry(
          {
            id: ch.channelId,
            username: ch.username,
            name: ch.name,
            avatar: ch.avatar,
            categoryLabel: ch.categoryLabel,
            title: ch.title,
            likes: liveCount
          },
          liveCount
        )
      );
    }
  }

  return Array.from(byId.values());
}

/**
 * Persists synced casting vote entries to localStorage, notifies all open
 * views via window event, and pushes to the backend API for permanent sync.
 */
export async function upsertSyncedCastingVotes(
  entries: SyncedCastingVoteEntry[],
  options: { pushToServer?: boolean } = {}
): Promise<SyncedCastingVoteEntry[]> {
  if (typeof window === 'undefined' || !Array.isArray(entries) || entries.length === 0) {
    return [];
  }

  const current = readSyncedCastingVotes();
  const byId = new Map<string, SyncedCastingVoteEntry>();
  for (const item of current) {
    byId.set(item.id, item);
  }

  let changed = false;
  for (const incoming of entries) {
    if (!incoming || !incoming.id) continue;
    const prev = byId.get(incoming.id);
    if (
      !prev ||
      prev.votesObtained !== incoming.votesObtained ||
      prev.contentTitle !== incoming.contentTitle ||
      prev.targetName !== incoming.targetName ||
      prev.channelLabel !== incoming.channelLabel
    ) {
      byId.set(incoming.id, incoming);
      changed = true;
    }
  }

  const merged = Array.from(byId.values());

  try {
    localStorage.setItem(SYNCED_CASTING_VOTES_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }

  if (changed) {
    window.dispatchEvent(new CustomEvent(CASTING_VOTES_SYNC_EVENT, { detail: merged }));
  }

  if (options.pushToServer !== false) {
    try {
      await fetch('/api/admin/votes/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries })
      });
    } catch {
      // network errors shouldn't break UI interaction
    }
  }

  return merged;
}

/**
 * Pushes all locally-known Para Ti + Canales en vivo votes to the backend
 * so /api/admin/votes immediately reflects every vote from z.png and z1.png.
 */
export async function pushAllLocalCastingVotesToServer(): Promise<SyncedCastingVoteEntry[]> {
  const allLocal = readSyncedCastingVotes();
  if (allLocal.length === 0) return [];
  try {
    localStorage.setItem(SYNCED_CASTING_VOTES_STORAGE_KEY, JSON.stringify(allLocal));
  } catch {
    // ignore
  }
  try {
    const res = await fetch('/api/admin/votes/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries: allLocal })
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries)) {
        try {
          localStorage.setItem(SYNCED_CASTING_VOTES_STORAGE_KEY, JSON.stringify(data.entries));
        } catch {
          // ignore
        }
        return data.entries;
      }
    }
  } catch {
    // fallback to local list
  }
  return allLocal;
}

/**
 * Pulls the latest synchronized votes from the backend and merges them into localStorage.
 */
export async function fetchSyncedCastingVotesFromServer(): Promise<SyncedCastingVoteEntry[]> {
  const local = readSyncedCastingVotes();
  try {
    const res = await fetch('/api/admin/votes/sync');
    if (!res.ok) return local;
    const data = await res.json();
    if (!Array.isArray(data.entries)) return local;

    const byId = new Map<string, SyncedCastingVoteEntry>();
    for (const item of local) byId.set(item.id, item);

    for (const serverItem of data.entries as SyncedCastingVoteEntry[]) {
      if (!serverItem || !serverItem.id) continue;
      const existing = byId.get(serverItem.id);
      if (!existing) {
        byId.set(serverItem.id, serverItem);
      } else {
        const serverTs = new Date(serverItem.updatedAt || 0).getTime();
        const localTs = new Date(existing.updatedAt || 0).getTime();
        if (serverTs >= localTs) {
          byId.set(serverItem.id, serverItem);
        }
      }
    }

    const merged = Array.from(byId.values());
    try {
      localStorage.setItem(SYNCED_CASTING_VOTES_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    return merged;
  } catch {
    return local;
  }
}

function normalizeBaseHandle(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/(_w\d+|_m\d+)$/, '')
    .trim();
}

function normalizeDisplayName(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes total likes accumulated by a model/user across Para Ti (Fashion Feed)
 * and Canales en Vivo (LIVE), matching exact username, base handle (_w1/_m1),
 * or full display name.
 */
export function getAccumulatedLikesForUser(
  identity: { username?: string; name?: string },
  entries?: SyncedCastingVoteEntry[]
): { paraTiLikes: number; liveLikes: number; totalLikes: number } {
  const sourceEntries = Array.isArray(entries) ? entries : readSyncedCastingVotes();
  const targetHandle = normalizeUsername(identity.username, '');
  const targetBaseHandle = normalizeBaseHandle(identity.username);
  const targetName = normalizeDisplayName(identity.name);

  if (!targetHandle && !targetBaseHandle && !targetName) {
    return { paraTiLikes: 0, liveLikes: 0, totalLikes: 0 };
  }

  let paraTiLikes = 0;
  let liveLikes = 0;

  for (const item of sourceEntries) {
    if (!item || (item.source !== 'para_ti' && item.source !== 'live')) continue;
    const itemHandle = normalizeUsername(item.targetUsername, '');
    const itemBaseHandle = normalizeBaseHandle(item.targetUsername);
    const itemName = normalizeDisplayName(item.targetName);

    const matched =
      (targetHandle && itemHandle && targetHandle === itemHandle) ||
      (targetBaseHandle.length >= 4 && itemBaseHandle && targetBaseHandle === itemBaseHandle) ||
      (targetName.length >= 4 && itemName && targetName === itemName);

    if (!matched) continue;

    const votes = Math.max(0, Math.round(Number(item.votesObtained) || 0));
    if (item.source === 'para_ti') {
      paraTiLikes += votes;
    } else if (item.source === 'live') {
      liveLikes += votes;
    }
  }

  return {
    paraTiLikes,
    liveLikes,
    totalLikes: paraTiLikes + liveLikes
  };
}


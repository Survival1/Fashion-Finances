import { useEffect, useState } from 'react';
import { ModelProfile } from '../types';
import {
  CASTING_VOTES_SYNC_EVENT,
  fetchSyncedCastingVotesFromServer,
  getAccumulatedLikesForUser,
  SyncedCastingVoteEntry,
} from './castingVotesSync';

export interface SyncedLikesSummary {
  paraTiLikes: number;
  liveLikes: number;
  totalLikes: number;
}

/**
 * Shared real-time hook that keeps "LIKES ACUMULADOS" (Profile),
 * "CONTADOR DE LIKES" (Ranking -> Reglas de Likes), and "TOTAL DE LIKES"
 * (Mis Finanzas) strictly synchronized with the exact same accumulated likes count.
 */
export function useSyncedAccumulatedLikes(
  identity: { username?: string; name?: string },
  disabled = false
): SyncedLikesSummary {
  const username = identity.username || '';
  const name = identity.name || '';

  const [summary, setSummary] = useState<SyncedLikesSummary>(() =>
    disabled
      ? { paraTiLikes: 0, liveLikes: 0, totalLikes: 0 }
      : getAccumulatedLikesForUser({ username, name })
  );

  useEffect(() => {
    if (disabled) {
      setSummary({ paraTiLikes: 0, liveLikes: 0, totalLikes: 0 });
      return;
    }

    let active = true;
    const currentIdentity = { username, name };
    const refreshLocal = (entries?: SyncedCastingVoteEntry[]) => {
      if (!active) return;
      setSummary(getAccumulatedLikesForUser(currentIdentity, entries));
    };

    refreshLocal();
    fetchSyncedCastingVotesFromServer()
      .then((entries) => refreshLocal(entries))
      .catch(() => {});

    const onSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      refreshLocal(Array.isArray(detail) ? detail : undefined);
    };

    const onStorageChange = (ev: StorageEvent) => {
      if (
        !ev.key ||
        ev.key === 'ff_synced_casting_votes_v1' ||
        ev.key === 'coll_casting_live_likes_map' ||
        ev.key === 'coll_hero_video_liked' ||
        ev.key === 'ff_hero_live_likes_count' ||
        ev.key === 'ff_live_channels_likes_map' ||
        ev.key === 'coll_casting_live_videos' ||
        ev.key === 'last_published_video' ||
        ev.key.startsWith('saved_videos_')
      ) {
        refreshLocal();
      }
    };

    window.addEventListener(CASTING_VOTES_SYNC_EVENT, onSyncEvent);
    window.addEventListener('ranking_likes_updated', onSyncEvent);
    window.addEventListener('saved_videos_updated', onSyncEvent);
    window.addEventListener('coll_casting_live_videos_updated', onSyncEvent);
    window.addEventListener('storage', onStorageChange);

    return () => {
      active = false;
      window.removeEventListener(CASTING_VOTES_SYNC_EVENT, onSyncEvent);
      window.removeEventListener('ranking_likes_updated', onSyncEvent);
      window.removeEventListener('saved_videos_updated', onSyncEvent);
      window.removeEventListener('coll_casting_live_videos_updated', onSyncEvent);
      window.removeEventListener('storage', onStorageChange);
    };
  }, [username, name, disabled]);

  return summary;
}

/**
 * Shared computation for the official ranking + video Likes counter
 * so every container displaying the global total stays strictly synchronized.
 */
export function computeTotalRankingAndVideoLikes(models: ModelProfile[]): number {
  const list = [...models].sort((a, b) => (b.totalLikes || 0) - (a.totalLikes || 0));
  let lastLikes = list[list.length - 1]?.totalLikes || 500;
  let rankingLikes = list.reduce((sum, m) => sum + (Number(m.totalLikes) || 0), 0);
  let count = list.length;

  while (count < 100) {
    const i = count;
    const likes = Math.max(100, Math.floor((lastLikes || 500) * 0.985) - (i % 5));
    rankingLikes += likes;
    lastLikes = likes;
    count++;
  }

  let videoLikes = 0;
  const seenVideoIds = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('saved_videos_')) {
        const raw = localStorage.getItem(key);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            arr.forEach((v: any) => {
              if (v?.id && !seenVideoIds.has(v.id)) {
                seenVideoIds.add(v.id);
                videoLikes += Number(v.likes) || 0;
              }
            });
          }
        }
      }
    }

    const liveRaw = localStorage.getItem('coll_casting_live_videos');
    if (liveRaw) {
      const liveList = JSON.parse(liveRaw);
      if (Array.isArray(liveList)) {
        liveList.forEach((v: any) => {
          if (v?.id && !seenVideoIds.has(v.id)) {
            seenVideoIds.add(v.id);
            videoLikes += Number(v.likes) || 0;
          }
        });
      }
    }
  } catch (_) {}

  let extraLiveLikes = 0;
  try {
    extraLiveLikes = Number(localStorage.getItem('coll_casting_live_likes_extra') || '0') || 0;
  } catch (_) {}

  return rankingLikes + videoLikes + extraLiveLikes;
}

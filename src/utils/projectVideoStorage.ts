export const IDB_VIDEO_PREFIX = 'idb-project-video://';
export const PROJECT_VIDEOS_UPDATED_EVENT = 'ff-project-videos-updated';
export const DEFAULT_SAMPLE_VIDEO_URL =
  'https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40483-large.mp4';

const DB_NAME = 'fashion_finances_project_videos_db';
const DB_VERSION = 1;
const STORE_NAME = 'videos';
const LATEST_UPLOADED_KEY = 'ff_uploaded_project_videos_latest';

export interface StoredProjectVideoEntry {
  key: string;
  name?: string;
  sizeMB?: string;
  uploadedAt?: number;
}

const objectUrlCache = new Map<string, string>();
const metaCache = new Map<string, { name?: string; sizeMB?: string }>();

export const isIdbProjectVideoKey = (src?: string): boolean =>
  typeof src === 'string' && src.startsWith(IDB_VIDEO_PREFIX);

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function storeProjectVideoFile(file: File): Promise<{
  key: string;
  playbackUrl: string;
  name: string;
  sizeMB: string;
}> {
  const key = `${IDB_VIDEO_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
  const playbackUrl = URL.createObjectURL(file);

  objectUrlCache.set(key, playbackUrl);
  metaCache.set(key, { name: file.name, sizeMB });

  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id: key,
        blob: file,
        name: file.name,
        sizeMB,
        createdAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not persist video in IndexedDB, keeping in-memory object URL:', err);
  }

  return { key, playbackUrl, name: file.name, sizeMB };
}

export async function resolveProjectVideoUrl(src: string): Promise<string> {
  if (!src) return '';
  if (!isIdbProjectVideoKey(src)) return src;

  const cached = objectUrlCache.get(src);
  if (cached) return cached;

  try {
    const db = await openVideoDb();
    const record = await new Promise<{ blob?: Blob; name?: string; sizeMB?: string } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(src);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );

    if (record?.blob) {
      const url = URL.createObjectURL(record.blob);
      objectUrlCache.set(src, url);
      metaCache.set(src, { name: record.name, sizeMB: record.sizeMB });
      return url;
    }
  } catch (err) {
    console.warn('Failed to resolve project video from IndexedDB:', err);
  }

  return '';
}

export function getCachedProjectVideoUrl(src: string): string {
  if (!src) return '';
  if (!isIdbProjectVideoKey(src)) return src;
  return objectUrlCache.get(src) || '';
}

export function getProjectVideoMeta(key: string): { name?: string; sizeMB?: string } | null {
  return metaCache.get(key) || null;
}

const getUserKey = (userId?: string) => `ff_uploaded_project_videos_${userId || 'default'}`;

export function saveUserUploadedProjectVideos(
  userId: string | undefined,
  entries: StoredProjectVideoEntry[]
): void {
  const sanitized = entries.filter((e) => e && typeof e.key === 'string' && e.key.trim().length > 0);
  sanitized.forEach((e) => {
    if (e.name || e.sizeMB) {
      metaCache.set(e.key, { name: e.name, sizeMB: e.sizeMB });
    }
  });
  try {
    const serialized = JSON.stringify(sanitized);
    localStorage.setItem(getUserKey(userId), serialized);
    localStorage.setItem(LATEST_UPLOADED_KEY, serialized);
  } catch (err) {
    console.warn('Could not save uploaded project video list:', err);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROJECT_VIDEOS_UPDATED_EVENT, { detail: sanitized }));
  }
}

export function getUserUploadedProjectVideos(userId?: string): StoredProjectVideoEntry[] {
  const tryRead = (storageKey: string): StoredProjectVideoEntry[] => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => item && typeof item.key === 'string' && item.key.trim().length > 0);
      }
    } catch (_) {}
    return [];
  };

  if (userId) {
    const userEntries = tryRead(getUserKey(userId));
    if (userEntries.length > 0) return userEntries;
  }
  return tryRead(LATEST_UPLOADED_KEY);
}

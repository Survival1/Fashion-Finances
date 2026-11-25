/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChatMessage, ModelProfile, ProjectData, UserSessionProfile } from '../types';
import { getUserUploadedProjectVideos } from './projectVideoStorage';

export const ADMIN_VIDEO_MODERATION_KEY = 'ff_admin_video_moderation';
export const ADMIN_HIDDEN_MESSAGES_KEY = 'ff_admin_hidden_messages';
export const ADMIN_CHAT_RESTRICTIONS_KEY = 'ff_admin_chat_restrictions';
export const ADMIN_CHAT_ENFORCEMENT_EVENT = 'ff_admin_chat_enforcement_updated';

export function sanitizeClientMediaUrl(url?: string): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('idb-project-video://') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  return '';
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export interface SyncVideoPayload {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  uploaderId: string;
  uploaderName: string;
  uploaderUsername: string;
  uploaderAvatar?: string;
  modelId?: string;
  modelName?: string;
  projectId?: string;
  projectTitle?: string;
  category: string;
  publishedAt: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  source: 'casting_live' | 'project' | 'model_profile' | 'upload';
}

export function collectRealAppVideos(params: {
  models?: ModelProfile[];
  projects?: ProjectData[];
  currentUser?: UserSessionProfile | null;
}): SyncVideoPayload[] {
  const { models = [], projects = [], currentUser } = params;
  const collected = new Map<string, SyncVideoPayload>();

  const modelsById = new Map<string, ModelProfile>();
  const modelsByUsername = new Map<string, ModelProfile>();
  for (const m of models) {
    if (m.id) modelsById.set(m.id, m);
    if (m.username) modelsByUsername.set(m.username.toLowerCase().replace(/^@+/, ''), m);
  }

  // 1. Casting Live / Para Ti uploaded & feed videos (coll_casting_live_videos + last_published_video)
  const castingVideos = safeReadJson<any[]>('coll_casting_live_videos', []);
  const lastPublished = safeReadJson<any | null>('last_published_video', null);
  const allCasting = [...(lastPublished ? [lastPublished] : []), ...(Array.isArray(castingVideos) ? castingVideos : [])];

  for (const v of allCasting) {
    if (!v || typeof v !== 'object') continue;
    const id = String(v.id || '').trim();
    const videoUrl = sanitizeClientMediaUrl(v.videoUrl);
    if (!id || !videoUrl || collected.has(id)) continue;

    const cleanUsername = String(v.username || currentUser?.username || 'usuario')
      .replace(/^@+/, '')
      .trim()
      .toLowerCase();
    const matchedModel = (v.modelId && modelsById.get(v.modelId)) || modelsByUsername.get(cleanUsername);
    const likes = Math.max(0, Number(v.likes) || 0);
    const commentsLen = Array.isArray(v.comments) ? v.comments.length : Math.max(0, Number(v.commentsCount) || 0);
    const shares = Math.max(0, Number(v.shares) || 0);
    const views = Math.max(
      Number(v.views) || Number(v.viewsCount) || 0,
      likes * 14 + commentsLen * 8 + shares * 20
    );

    const parsedTsFromId = /^uploaded-(\d{13})/.exec(id)?.[1];
    const publishedAt =
      (typeof v.publishedAt === 'string' && !Number.isNaN(new Date(v.publishedAt).getTime()) && v.publishedAt) ||
      (typeof v.createdAt === 'string' && !Number.isNaN(new Date(v.createdAt).getTime()) && v.createdAt) ||
      (parsedTsFromId ? new Date(Number(parsedTsFromId)).toISOString() : new Date().toISOString());

    collected.set(id, {
      id,
      title: String(v.title || v.description || `Vídeo de @${cleanUsername}`).trim().slice(0, 140),
      description: String(v.description || '').trim(),
      videoUrl,
      thumbnailUrl: sanitizeClientMediaUrl(v.thumbnailUrl || v.coverUrl || v.poster || matchedModel?.avatar || v.avatar) || undefined,
      uploaderId: String(v.uploaderId || matchedModel?.id || currentUser?.id || `user-${cleanUsername}`),
      uploaderName: String(v.name || matchedModel?.name || currentUser?.name || cleanUsername),
      uploaderUsername: cleanUsername,
      uploaderAvatar: sanitizeClientMediaUrl(v.avatar || matchedModel?.avatar || currentUser?.avatar) || undefined,
      modelId: matchedModel?.id || v.modelId || undefined,
      modelName: matchedModel?.name || (v.modelId ? v.name : undefined),
      category: String(v.videoCategory || v.category || 'Casting Live').trim(),
      publishedAt,
      viewsCount: views,
      likesCount: likes,
      commentsCount: commentsLen,
      sharesCount: shares,
      source: id.startsWith('uploaded-') ? 'upload' : 'casting_live'
    });
  }

  // 2. Project Videos (real videos attached to registered projects)
  const storedProjects = safeReadJson<ProjectData[]>('coll_projects', []);
  const allProjects = projects.length > 0 ? projects : storedProjects;
  for (const proj of allProjects) {
    if (!proj || !Array.isArray(proj.videos)) continue;
    proj.videos.forEach((vidSrc, idx) => {
      const safeUrl = sanitizeClientMediaUrl(vidSrc);
      if (!safeUrl) return;
      const vidId = `proj-video-${proj.id}-${idx}`;
      if (collected.has(vidId)) return;

      const isOwnerCurrent = currentUser && proj.userId === currentUser.id;
      const ownerModel = modelsById.get(proj.userId);
      const uploaderName = isOwnerCurrent
        ? currentUser.name
        : ownerModel?.name || proj.team?.[0]?.name || 'Autor de Proyecto';
      const uploaderUsername = isOwnerCurrent
        ? currentUser.username
        : ownerModel?.username || proj.userId;

      collected.set(vidId, {
        id: vidId,
        title: `${proj.title} — Vídeo #${idx + 1}`,
        description: proj.descriptionShort || proj.objective || `Vídeo oficial del proyecto ${proj.title}`,
        videoUrl: safeUrl,
        thumbnailUrl: sanitizeClientMediaUrl(proj.images?.[0] || ownerModel?.avatar || currentUser?.avatar) || undefined,
        uploaderId: proj.userId,
        uploaderName,
        uploaderUsername: String(uploaderUsername).replace(/^@+/, '').toLowerCase(),
        uploaderAvatar: sanitizeClientMediaUrl(ownerModel?.avatar || (isOwnerCurrent ? currentUser?.avatar : undefined)) || undefined,
        modelId: ownerModel?.id,
        modelName: ownerModel?.name,
        projectId: proj.id,
        projectTitle: proj.title,
        category: proj.category || 'Proyecto de Ronda',
        publishedAt: new Date().toISOString(),
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        source: 'project'
      });
    });
  }

  // 3. IndexedDB user-uploaded project videos not yet linked
  const uploadedProjectEntries = getUserUploadedProjectVideos(currentUser?.id);
  for (const entry of uploadedProjectEntries) {
    const safeUrl = sanitizeClientMediaUrl(entry.key);
    if (!safeUrl) continue;
    const vidId = `idb-vid-${entry.key.replace(/[^a-zA-Z0-9_-]/g, '').slice(-32)}`;
    if (collected.has(vidId)) continue;
    collected.set(vidId, {
      id: vidId,
      title: entry.name || 'Vídeo de Proyecto Subido',
      description: `Archivo subido (${entry.sizeMB || '0'} MB)`,
      videoUrl: safeUrl,
      thumbnailUrl: sanitizeClientMediaUrl(currentUser?.avatar) || undefined,
      uploaderId: currentUser?.id || 'user-investor',
      uploaderName: currentUser?.name || 'Usuario Registrado',
      uploaderUsername: (currentUser?.username || 'usuario').replace(/^@+/, '').toLowerCase(),
      uploaderAvatar: sanitizeClientMediaUrl(currentUser?.avatar) || undefined,
      category: 'Proyecto de Ronda',
      publishedAt: entry.uploadedAt ? new Date(entry.uploadedAt).toISOString() : new Date().toISOString(),
      viewsCount: 0,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      source: 'upload'
    });
  }

  // 4. Registered Model Profile showcase videos (real videoUrl on ModelProfile)
  const storedModels = safeReadJson<ModelProfile[]>('coll_models', []);
  const allModels = models.length > 0 ? models : storedModels;
  for (const m of allModels) {
    if (!m || !m.videoUrl) continue;
    const safeUrl = sanitizeClientMediaUrl(m.videoUrl);
    if (!safeUrl) continue;
    const vidId = `model-video-${m.id}`;
    if (collected.has(vidId)) continue;
    const likes = Math.max(0, Number(m.totalLikes) || 0);
    collected.set(vidId, {
      id: vidId,
      title: `Reel Oficial · ${m.name}`,
      description: m.bio || `Vídeo de presentación de pasarela de ${m.name}`,
      videoUrl: safeUrl,
      thumbnailUrl: sanitizeClientMediaUrl(m.photos?.[0] || m.avatar) || undefined,
      uploaderId: m.id,
      uploaderName: m.name,
      uploaderUsername: (m.username || m.id).replace(/^@+/, '').toLowerCase(),
      uploaderAvatar: sanitizeClientMediaUrl(m.avatar) || undefined,
      modelId: m.id,
      modelName: m.name,
      category: m.fashionAgency || 'Pasarela & Modelos',
      publishedAt: '2026-05-15T12:00:00Z',
      viewsCount: Math.max(likes * 3, Number(m.followersCount) || 0),
      likesCount: likes,
      commentsCount: 0,
      sharesCount: 0,
      source: 'model_profile'
    });
  }

  return Array.from(collected.values());
}

export async function syncAppVideosToServer(params: {
  models?: ModelProfile[];
  projects?: ProjectData[];
  currentUser?: UserSessionProfile | null;
}): Promise<Record<string, string>> {
  const videos = collectRealAppVideos(params);
  try {
    const res = await fetch('/api/admin/videos/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videos })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.moderationMap && typeof window !== 'undefined') {
        localStorage.setItem(ADMIN_VIDEO_MODERATION_KEY, JSON.stringify(data.moderationMap));
        return data.moderationMap;
      }
    }
  } catch (err) {
    console.warn('Video sync skipped:', err);
  }
  return safeReadJson<Record<string, string>>(ADMIN_VIDEO_MODERATION_KEY, {});
}

export interface SyncChatMessagePayload {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar?: string;
  senderRole: string;
  receiverId: string;
  receiverName: string;
  receiverUsername: string;
  receiverAvatar?: string;
  receiverRole: string;
  text: string;
  imageUrl?: string;
  timestamp: string;
}

export function collectRealAppChatMessages(params: {
  messages?: ChatMessage[];
  models?: ModelProfile[];
  currentUser?: UserSessionProfile | null;
}): SyncChatMessagePayload[] {
  const { messages = [], models = [], currentUser } = params;
  const storedMessages = safeReadJson<ChatMessage[]>('coll_messages', []);
  const combinedMap = new Map<string, ChatMessage>();
  for (const m of [...storedMessages, ...messages]) {
    if (m && m.id) combinedMap.set(m.id, m);
  }

  const directory = new Map<string, { name: string; username: string; avatar?: string; role: string }>();
  if (currentUser) {
    directory.set(currentUser.id, {
      name: currentUser.name,
      username: currentUser.username,
      avatar: currentUser.avatar,
      role: currentUser.role
    });
  }
  directory.set('user-investor', {
    name: currentUser?.id === 'user-investor' ? currentUser.name : 'Ernesto V. S.',
    username: currentUser?.id === 'user-investor' ? currentUser.username : 'ernesto',
    avatar: currentUser?.avatar,
    role: 'investor'
  });

  for (const m of models) {
    directory.set(m.id, {
      name: m.name,
      username: m.username,
      avatar: m.avatar,
      role: 'model'
    });
  }

  const result: SyncChatMessagePayload[] = [];
  for (const msg of combinedMap.values()) {
    if (!msg.senderId || !msg.receiverId) continue;
    const senderInfo = directory.get(msg.senderId) || {
      name: msg.senderId,
      username: msg.senderId,
      role: 'investor'
    };
    const receiverInfo = directory.get(msg.receiverId) || {
      name: msg.receiverId,
      username: msg.receiverId,
      role: 'model'
    };
    const pair = [msg.senderId, msg.receiverId].sort();
    result.push({
      id: msg.id,
      conversationId: `conv-${pair[0]}__${pair[1]}`,
      senderId: msg.senderId,
      senderName: senderInfo.name,
      senderUsername: senderInfo.username.replace(/^@+/, '').toLowerCase(),
      senderAvatar: sanitizeClientMediaUrl(senderInfo.avatar) || undefined,
      senderRole: senderInfo.role,
      receiverId: msg.receiverId,
      receiverName: receiverInfo.name,
      receiverUsername: receiverInfo.username.replace(/^@+/, '').toLowerCase(),
      receiverAvatar: sanitizeClientMediaUrl(receiverInfo.avatar) || undefined,
      receiverRole: receiverInfo.role,
      text: msg.text || '',
      imageUrl: sanitizeClientMediaUrl(msg.imageUrl) || undefined,
      timestamp: msg.timestamp || new Date().toISOString()
    });
  }

  return result;
}

export async function syncAppChatToServer(params: {
  messages?: ChatMessage[];
  models?: ModelProfile[];
  currentUser?: UserSessionProfile | null;
}): Promise<{ hiddenMessageIds: string[]; activeRestrictions: any[] }> {
  const payloadMessages = collectRealAppChatMessages(params);
  try {
    const res = await fetch('/api/admin/chat/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: payloadMessages })
    });
    if (res.ok) {
      const data = await res.json();
      const hiddenMessageIds = Array.isArray(data?.hiddenMessageIds) ? data.hiddenMessageIds : [];
      const activeRestrictions = Array.isArray(data?.activeRestrictions) ? data.activeRestrictions : [];
      if (typeof window !== 'undefined') {
        localStorage.setItem(ADMIN_HIDDEN_MESSAGES_KEY, JSON.stringify(hiddenMessageIds));
        localStorage.setItem(ADMIN_CHAT_RESTRICTIONS_KEY, JSON.stringify(activeRestrictions));
        window.dispatchEvent(
          new CustomEvent(ADMIN_CHAT_ENFORCEMENT_EVENT, { detail: { hiddenMessageIds, activeRestrictions } })
        );
      }
      return { hiddenMessageIds, activeRestrictions };
    }
  } catch (err) {
    console.warn('Chat sync skipped:', err);
  }
  return {
    hiddenMessageIds: safeReadJson<string[]>(ADMIN_HIDDEN_MESSAGES_KEY, []),
    activeRestrictions: safeReadJson<any[]>(ADMIN_CHAT_RESTRICTIONS_KEY, [])
  };
}

export async function refreshChatEnforcementFromServer(): Promise<{
  hiddenMessageIds: string[];
  activeRestrictions: any[];
}> {
  try {
    const res = await fetch('/api/admin/chat/enforcement');
    if (res.ok) {
      const data = await res.json();
      const hiddenMessageIds = Array.isArray(data?.hiddenMessageIds) ? data.hiddenMessageIds : [];
      const activeRestrictions = Array.isArray(data?.activeRestrictions) ? data.activeRestrictions : [];
      if (typeof window !== 'undefined') {
        localStorage.setItem(ADMIN_HIDDEN_MESSAGES_KEY, JSON.stringify(hiddenMessageIds));
        localStorage.setItem(ADMIN_CHAT_RESTRICTIONS_KEY, JSON.stringify(activeRestrictions));
        window.dispatchEvent(
          new CustomEvent(ADMIN_CHAT_ENFORCEMENT_EVENT, { detail: { hiddenMessageIds, activeRestrictions } })
        );
      }
      return { hiddenMessageIds, activeRestrictions };
    }
  } catch {}
  return {
    hiddenMessageIds: safeReadJson<string[]>(ADMIN_HIDDEN_MESSAGES_KEY, []),
    activeRestrictions: safeReadJson<any[]>(ADMIN_CHAT_RESTRICTIONS_KEY, [])
  };
}

export function getActiveChatRestrictionForUser(user?: { id?: string; username?: string } | null): any | null {
  if (!user) return null;
  const list = safeReadJson<any[]>(ADMIN_CHAT_RESTRICTIONS_KEY, []);
  const now = Date.now();
  const uname = (user.username || '').replace(/^@+/, '').toLowerCase();
  return (
    list.find((r) => {
      if (!r || !r.active) return false;
      if (r.expiresAt && new Date(r.expiresAt).getTime() <= now) return false;
      return (user.id && r.userId === user.id) || (uname && r.username === uname);
    }) || null
  );
}

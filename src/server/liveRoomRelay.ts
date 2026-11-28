/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type http from 'http';
import type { Express, Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { sanitizePlainText, sanitizeSafeUrl } from './securityMiddleware.ts';

export interface LivePeerPublicInfo {
  clientId: string;
  userId: string;
  name: string;
  username: string;
  avatar: string;
  cameraActive: boolean;
  micActive: boolean;
  facingMode: 'user' | 'environment';
  joinedAt: number;
}

interface InternalRoomPeer extends LivePeerPublicInfo {
  roomId: string;
  ws?: WebSocket;
  sseRes?: Response;
  lastSeen: number;
  lastFrameAt: number;
  msgWindowStart: number;
  msgCount: number;
  latestFrame?: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const VALID_FRAME_RE = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_ROOMS = 100;
const MAX_PEERS_PER_ROOM = 30;
const MAX_FRAME_BYTES = 160 * 1024;
const MAX_SDP_LENGTH = 64 * 1024;
const MAX_CANDIDATE_LENGTH = 4096;
const MIN_FRAME_INTERVAL_MS = 160;
const MAX_WS_MESSAGES_PER_10S = 160;
const STALE_PEER_MS = 45_000;

const rooms = new Map<string, Map<string, InternalRoomPeer>>();

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && VALID_ID_RE.test(value);
}

function normalizeFacingMode(value: unknown): 'user' | 'environment' {
  return value === 'environment' ? 'environment' : 'user';
}

function toPublicInfo(peer: InternalRoomPeer): LivePeerPublicInfo {
  return {
    clientId: peer.clientId,
    userId: peer.userId,
    name: peer.name,
    username: peer.username,
    avatar: peer.avatar,
    cameraActive: peer.cameraActive,
    micActive: peer.micActive,
    facingMode: peer.facingMode,
    joinedAt: peer.joinedAt,
  };
}

function isSameOriginUpgrade(req: http.IncomingMessage): boolean {
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const originHeader = String(req.headers.origin || '').trim();
  if (!originHeader || !hostHeader) return true;
  if (originHeader === 'null') return false;
  try {
    const parsed = new URL(originHeader);
    const reqHost = parsed.host.toLowerCase();
    if (reqHost === hostHeader) return true;
    const normA = reqHost.replace(/^127\.0\.0\.1/, 'localhost');
    const normB = hostHeader.replace(/^127\.0\.0\.1/, 'localhost');
    return normA === normB;
  } catch {
    return false;
  }
}

function sendEventToPeer(peer: InternalRoomPeer, type: string, payload: Record<string, unknown>): void {
  const message = JSON.stringify({ type, ...payload });
  try {
    if (peer.ws && peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(message);
      return;
    }
    if (peer.sseRes && !peer.sseRes.writableEnded) {
      peer.sseRes.write(`event: ${type}\ndata: ${message}\n\n`);
    }
  } catch {
    // Peer disconnect will be cleaned up on close/heartbeat
  }
}

function broadcastToRoom(
  roomId: string,
  type: string,
  payload: Record<string, unknown>,
  excludeClientId?: string
): void {
  const room = rooms.get(roomId);
  if (!room) return;
  for (const [cid, peer] of room.entries()) {
    if (excludeClientId && cid === excludeClientId) continue;
    sendEventToPeer(peer, type, payload);
  }
}

function getOrCreateRoom(roomId: string): Map<string, InternalRoomPeer> | null {
  let room = rooms.get(roomId);
  if (room) return room;
  if (rooms.size >= MAX_ROOMS) {
    // Reclaim any empty rooms first
    for (const [rId, rMap] of rooms.entries()) {
      if (rMap.size === 0) rooms.delete(rId);
    }
    if (rooms.size >= MAX_ROOMS) return null;
  }
  room = new Map();
  rooms.set(roomId, room);
  return room;
}

function removePeer(roomId: string, clientId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  const existing = room.get(clientId);
  if (!existing) return;

  room.delete(clientId);
  broadcastToRoom(roomId, 'peer:left', {
    roomId,
    clientId,
    onlineCount: room.size,
  });

  if (room.size === 0) {
    rooms.delete(roomId);
  }
}

function registerPeer(peer: InternalRoomPeer): boolean {
  const room = getOrCreateRoom(peer.roomId);
  if (!room) return false;

  const existing = room.get(peer.clientId);
  if (!existing && room.size >= MAX_PEERS_PER_ROOM) {
    return false;
  }

  // Close previous transport cleanly if reconnecting with same clientId
  if (existing) {
    if (existing.ws && existing.ws !== peer.ws) {
      try {
        existing.ws.close(1000, 'Reconnected');
      } catch {}
    }
    if (existing.sseRes && existing.sseRes !== peer.sseRes && !existing.sseRes.writableEnded) {
      try {
        existing.sseRes.end();
      } catch {}
    }
  }

  room.set(peer.clientId, peer);

  const peersList = Array.from(room.values()).map((p) => ({
    ...toPublicInfo(p),
    latestFrame: p.cameraActive && p.clientId !== peer.clientId ? p.latestFrame || null : null,
  }));

  sendEventToPeer(peer, 'room:state', {
    roomId: peer.roomId,
    selfClientId: peer.clientId,
    peers: peersList,
    onlineCount: room.size,
  });

  broadcastToRoom(
    peer.roomId,
    'peer:joined',
    {
      roomId: peer.roomId,
      peer: toPublicInfo(peer),
      onlineCount: room.size,
    },
    peer.clientId
  );

  return true;
}

function sanitizeSignalPayload(raw: any): {
  signalType: 'offer' | 'answer' | 'ice-candidate';
  sdp?: string;
  candidate?: { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null };
} | null {
  if (!raw || typeof raw !== 'object') return null;
  const signalType = raw.signalType;

  if (signalType === 'offer' || signalType === 'answer') {
    if (typeof raw.sdp !== 'string' || raw.sdp.length === 0 || raw.sdp.length > MAX_SDP_LENGTH) {
      return null;
    }
    return { signalType, sdp: raw.sdp };
  }

  if (signalType === 'ice-candidate') {
    const c = raw.candidate;
    if (!c || typeof c !== 'object' || typeof c.candidate !== 'string' || c.candidate.length > MAX_CANDIDATE_LENGTH) {
      return null;
    }
    return {
      signalType: 'ice-candidate',
      candidate: {
        candidate: c.candidate,
        sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid.slice(0, 128) : null,
        sdpMLineIndex:
          typeof c.sdpMLineIndex === 'number' && Number.isFinite(c.sdpMLineIndex)
            ? Math.max(0, Math.min(64, Math.floor(c.sdpMLineIndex)))
            : null,
      },
    };
  }

  return null;
}

function handlePeerStateUpdate(
  roomId: string,
  clientId: string,
  update: { cameraActive?: unknown; micActive?: unknown; facingMode?: unknown }
): boolean {
  const room = rooms.get(roomId);
  const peer = room?.get(clientId);
  if (!room || !peer) return false;

  peer.lastSeen = Date.now();
  if (typeof update.cameraActive === 'boolean') {
    peer.cameraActive = update.cameraActive;
    if (!peer.cameraActive) {
      peer.latestFrame = undefined;
    }
  }
  if (typeof update.micActive === 'boolean') {
    peer.micActive = update.micActive;
  }
  if (update.facingMode !== undefined) {
    peer.facingMode = normalizeFacingMode(update.facingMode);
  }

  broadcastToRoom(
    roomId,
    'peer:updated',
    {
      roomId,
      peer: toPublicInfo(peer),
      onlineCount: room.size,
    },
    clientId
  );
  return true;
}

function handleSignalForward(
  roomId: string,
  fromClientId: string,
  toClientId: string,
  rawSignal: any
): boolean {
  if (!isValidId(toClientId) || fromClientId === toClientId) return false;
  const room = rooms.get(roomId);
  const sender = room?.get(fromClientId);
  const target = room?.get(toClientId);
  if (!sender || !target) return false;

  const cleanSignal = sanitizeSignalPayload(rawSignal);
  if (!cleanSignal) return false;

  sender.lastSeen = Date.now();
  sendEventToPeer(target, 'webrtc:signal', {
    roomId,
    fromClientId,
    toClientId,
    ...cleanSignal,
  });
  return true;
}

function handleFrameRelay(
  roomId: string,
  clientId: string,
  frameDataUrl: unknown,
  facingMode?: unknown
): boolean {
  const room = rooms.get(roomId);
  const peer = room?.get(clientId);
  if (!room || !peer) return false;

  if (
    typeof frameDataUrl !== 'string' ||
    frameDataUrl.length < 32 ||
    frameDataUrl.length > MAX_FRAME_BYTES ||
    !VALID_FRAME_RE.test(frameDataUrl)
  ) {
    return false;
  }

  const now = Date.now();
  if (now - peer.lastFrameAt < MIN_FRAME_INTERVAL_MS) {
    return true; // Silently throttle excessive frame rate
  }

  peer.lastSeen = now;
  peer.lastFrameAt = now;
  peer.cameraActive = true;
  if (facingMode !== undefined) {
    peer.facingMode = normalizeFacingMode(facingMode);
  }
  peer.latestFrame = frameDataUrl;

  if (room.size > 1) {
    broadcastToRoom(
      roomId,
      'peer:frame',
      {
        roomId,
        clientId,
        frame: frameDataUrl,
        facingMode: peer.facingMode,
        ts: now,
      },
      clientId
    );
  }
  return true;
}

function consumeWsRateBudget(peer: InternalRoomPeer): boolean {
  const now = Date.now();
  if (now - peer.msgWindowStart >= 10_000) {
    peer.msgWindowStart = now;
    peer.msgCount = 0;
  }
  peer.msgCount += 1;
  return peer.msgCount <= MAX_WS_MESSAGES_PER_10S;
}

export function attachLiveRoomRelay(app: Express, server: http.Server): void {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024,
  });

  server.on('upgrade', (req, socket, head) => {
    const rawUrl = req.url || '';
    if (!rawUrl.startsWith('/ws/live-room')) {
      return;
    }

    if (!isSameOriginUpgrade(req)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl, 'http://localhost');
    } catch {
      socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const roomId = parsedUrl.searchParams.get('roomId') || '';
    const clientId = parsedUrl.searchParams.get('clientId') || '';
    if (!isValidId(roomId) || !isValidId(clientId)) {
      socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      const userId = sanitizePlainText(parsedUrl.searchParams.get('userId') || clientId, 80) || clientId;
      const name = sanitizePlainText(parsedUrl.searchParams.get('name') || 'Participante', 80) || 'Participante';
      const username = sanitizePlainText(parsedUrl.searchParams.get('username') || 'participante', 60) || 'participante';
      const avatar = sanitizeSafeUrl(parsedUrl.searchParams.get('avatar') || '', { allowDataImage: false, maxLength: 600 });
      const cameraActive = parsedUrl.searchParams.get('cameraActive') === '1';
      const micActive = parsedUrl.searchParams.get('micActive') === '1';
      const facingMode = normalizeFacingMode(parsedUrl.searchParams.get('facingMode'));

      const peer: InternalRoomPeer = {
        roomId,
        clientId,
        userId,
        name,
        username,
        avatar,
        cameraActive,
        micActive,
        facingMode,
        joinedAt: Date.now(),
        lastSeen: Date.now(),
        lastFrameAt: 0,
        msgWindowStart: Date.now(),
        msgCount: 0,
        ws,
      };

      if (!registerPeer(peer)) {
        ws.close(1013, 'Room capacity reached');
        return;
      }

      ws.on('pong', () => {
        peer.lastSeen = Date.now();
      });

      ws.on('message', (data) => {
        if (!consumeWsRateBudget(peer)) return;
        peer.lastSeen = Date.now();
        let parsed: any;
        try {
          parsed = JSON.parse(typeof data === 'string' ? data : data.toString('utf8'));
        } catch {
          return;
        }
        if (!parsed || typeof parsed !== 'object') return;

        switch (parsed.type) {
          case 'ping':
            sendEventToPeer(peer, 'pong', { ts: Date.now() });
            break;
          case 'peer:state':
            handlePeerStateUpdate(roomId, clientId, parsed);
            break;
          case 'webrtc:signal':
            handleSignalForward(roomId, clientId, parsed.toClientId, parsed);
            break;
          case 'peer:frame':
            handleFrameRelay(roomId, clientId, parsed.frame, parsed.facingMode);
            break;
          case 'peer:leave':
            removePeer(roomId, clientId);
            try {
              ws.close(1000, 'Left room');
            } catch {}
            break;
          default:
            break;
        }
      });

      const handleDisconnect = () => {
        const room = rooms.get(roomId);
        if (room?.get(clientId)?.ws === ws) {
          removePeer(roomId, clientId);
        }
      };

      ws.on('close', handleDisconnect);
      ws.on('error', handleDisconnect);
    });
  });

  // --- HTTP + SSE Fallback Endpoints (for networks/proxies that block WS upgrades) ---

  app.get('/api/live-rooms/:roomId/events', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '');
    const clientId = String(req.query.clientId || '');
    if (!isValidId(roomId) || !isValidId(clientId)) {
      res.status(400).json({ error: 'Identificadores de sala inválidos.' });
      return;
    }

    req.setTimeout(0);
    res.setTimeout(0);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const userId = sanitizePlainText(req.query.userId || clientId, 80) || clientId;
    const name = sanitizePlainText(req.query.name || 'Participante', 80) || 'Participante';
    const username = sanitizePlainText(req.query.username || 'participante', 60) || 'participante';
    const avatar = sanitizeSafeUrl(req.query.avatar || '', { allowDataImage: false, maxLength: 600 });
    const cameraActive = req.query.cameraActive === '1';
    const micActive = req.query.micActive === '1';
    const facingMode = normalizeFacingMode(req.query.facingMode);

    const peer: InternalRoomPeer = {
      roomId,
      clientId,
      userId,
      name,
      username,
      avatar,
      cameraActive,
      micActive,
      facingMode,
      joinedAt: Date.now(),
      lastSeen: Date.now(),
      lastFrameAt: 0,
      msgWindowStart: Date.now(),
      msgCount: 0,
      sseRes: res,
    };

    if (!registerPeer(peer)) {
      res.write(`event: error\ndata: ${JSON.stringify({ error: 'Sala completa.' })}\n\n`);
      res.end();
      return;
    }

    req.on('close', () => {
      const room = rooms.get(roomId);
      if (room?.get(clientId)?.sseRes === res) {
        removePeer(roomId, clientId);
      }
    });
  });

  app.post('/api/live-rooms/:roomId/state', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '');
    const body = req.body || {};
    const clientId = String(body.clientId || '');
    if (!isValidId(roomId) || !isValidId(clientId)) {
      res.status(400).json({ error: 'Parámetros de sala inválidos.' });
      return;
    }
    const ok = handlePeerStateUpdate(roomId, clientId, body);
    res.json({ ok });
  });

  app.post('/api/live-rooms/:roomId/signal', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '');
    const body = req.body || {};
    const fromClientId = String(body.fromClientId || '');
    const toClientId = String(body.toClientId || '');
    if (!isValidId(roomId) || !isValidId(fromClientId) || !isValidId(toClientId)) {
      res.status(400).json({ error: 'Señal WebRTC inválida.' });
      return;
    }
    const ok = handleSignalForward(roomId, fromClientId, toClientId, body);
    if (!ok) {
      res.status(404).json({ error: 'Destinatario no disponible o señal inválida.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/live-rooms/:roomId/frame', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '');
    const body = req.body || {};
    const clientId = String(body.clientId || '');
    if (!isValidId(roomId) || !isValidId(clientId)) {
      res.status(400).json({ error: 'Identificador de transmisión inválido.' });
      return;
    }
    const ok = handleFrameRelay(roomId, clientId, body.frame, body.facingMode);
    if (!ok) {
      res.status(400).json({ error: 'Fotograma inválido.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/live-rooms/:roomId/leave', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || '');
    const body = req.body || {};
    const clientId = String(body.clientId || '');
    if (isValidId(roomId) && isValidId(clientId)) {
      removePeer(roomId, clientId);
    }
    res.json({ ok: true });
  });

  // Periodic heartbeat & dead-connection cleanup
  const heartbeatTimer = setInterval(() => {
    const now = Date.now();
    for (const [roomId, room] of rooms.entries()) {
      for (const [clientId, peer] of room.entries()) {
        if (peer.ws) {
          if (peer.ws.readyState !== WebSocket.OPEN || now - peer.lastSeen > STALE_PEER_MS) {
            try {
              peer.ws.terminate();
            } catch {}
            removePeer(roomId, clientId);
            continue;
          }
          try {
            peer.ws.ping();
          } catch {}
        } else if (peer.sseRes) {
          if (peer.sseRes.writableEnded) {
            removePeer(roomId, clientId);
            continue;
          }
          try {
            peer.sseRes.write(': ping\n\n');
            peer.lastSeen = now;
          } catch {
            removePeer(roomId, clientId);
          }
        }
      }
    }
  }, 15_000);

  if (typeof heartbeatTimer.unref === 'function') {
    heartbeatTimer.unref();
  }
}

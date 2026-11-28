/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';

export interface RemoteLivePeer {
  clientId: string;
  userId: string;
  name: string;
  username: string;
  avatar: string;
  cameraActive: boolean;
  micActive: boolean;
  facingMode: 'user' | 'environment';
  joinedAt: number;
  stream: MediaStream | null;
  fallbackFrame: string | null;
  connectionState: string;
}

export interface UseLiveRoomBroadcastOptions {
  enabled: boolean;
  roomId: string;
  userId: string;
  name: string;
  username: string;
  avatar: string;
  localStream: MediaStream | null;
  cameraActive: boolean;
  micActive: boolean;
  facingMode: 'user' | 'environment';
}

export interface UseLiveRoomBroadcastResult {
  clientId: string;
  remotePeers: RemoteLivePeer[];
  onlineCount: number;
  connectionStatus: 'idle' | 'connecting' | 'connected' | 'reconnecting';
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const VALID_FALLBACK_FRAME_RE = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function createClientId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `live_${Date.now().toString(36)}_${rand}`;
}

function sanitizeRoomKey(raw: string): string {
  const cleaned = String(raw || 'live-main').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 72);
  return cleaned || 'live-main';
}

interface PeerRtcEntry {
  pc: RTCPeerConnection;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  polite: boolean;
}

export function useLiveRoomBroadcast(
  options: UseLiveRoomBroadcastOptions
): UseLiveRoomBroadcastResult {
  const {
    enabled,
    roomId,
    userId,
    name,
    username,
    avatar,
    localStream,
    cameraActive,
    micActive,
    facingMode,
  } = options;

  const clientIdRef = useRef<string>(createClientId());
  const [remotePeers, setRemotePeers] = useState<RemoteLivePeer[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [connectionStatus, setConnectionStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'reconnecting'
  >('idle');

  const localStreamRef = useRef<MediaStream | null>(localStream);
  const cameraActiveRef = useRef<boolean>(cameraActive);
  const micActiveRef = useRef<boolean>(micActive);
  const facingModeRef = useRef<'user' | 'environment'>(facingMode);
  const remotePeersRef = useRef<Map<string, RemoteLivePeer>>(new Map());
  const rtcMapRef = useRef<Map<string, PeerRtcEntry>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const transportModeRef = useRef<'ws' | 'sse' | null>(null);
  const cleanRoomId = sanitizeRoomKey(roomId);

  localStreamRef.current = localStream;
  cameraActiveRef.current = cameraActive;
  micActiveRef.current = micActive;
  facingModeRef.current = facingMode;

  const syncPeersState = () => {
    const list: RemoteLivePeer[] = Array.from<RemoteLivePeer>(remotePeersRef.current.values()).sort(
      (a, b) => a.joinedAt - b.joinedAt
    );
    setRemotePeers(list);
    setOnlineCount(list.length + 1);
  };

  const sendControlMessage = (payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (transportModeRef.current === 'ws' && ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
        return;
      } catch {}
    }

    // HTTP POST fallback when using SSE transport
    const type = String(payload.type || '');
    let endpoint = '';
    if (type === 'peer:state') endpoint = `/api/live-rooms/${encodeURIComponent(cleanRoomId)}/state`;
    else if (type === 'webrtc:signal') endpoint = `/api/live-rooms/${encodeURIComponent(cleanRoomId)}/signal`;
    else if (type === 'peer:frame') endpoint = `/api/live-rooms/${encodeURIComponent(cleanRoomId)}/frame`;
    else if (type === 'peer:leave') endpoint = `/api/live-rooms/${encodeURIComponent(cleanRoomId)}/leave`;
    else return;

    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        ...payload,
        clientId: clientIdRef.current,
        fromClientId: clientIdRef.current,
      }),
      keepalive: type === 'peer:leave',
    }).catch(() => {});
  };

  // Update active peer connections whenever localStream, cameraActive, micActive, or facingMode changes
  useEffect(() => {
    if (!enabled) return;

    sendControlMessage({
      type: 'peer:state',
      cameraActive,
      micActive,
      facingMode,
    });

    // Attach or replace local MediaStream tracks on all open RTCPeerConnections
    const stream = localStream;
    rtcMapRef.current.forEach((entry) => {
      const { pc } = entry;
      const senders = pc.getSenders();

      if (stream && cameraActive) {
        const tracks = stream.getTracks();
        tracks.forEach((track) => {
          const existingSender = senders.find((s) => s.track && s.track.kind === track.kind);
          if (existingSender) {
            if (existingSender.track !== track) {
              existingSender.replaceTrack(track).catch(() => {});
            }
          } else {
            try {
              pc.addTrack(track, stream);
            } catch {}
          }
        });
      } else {
        // Remove video tracks if camera turned off
        senders.forEach((s) => {
          if (s.track && s.track.kind === 'video') {
            try {
              pc.removeTrack(s);
            } catch {}
          }
        });
      }
    });
  }, [enabled, cleanRoomId, localStream, cameraActive, micActive, facingMode]);

  // Main signaling & WebRTC mesh lifecycle
  useEffect(() => {
    if (!enabled || !cleanRoomId) {
      setConnectionStatus('idle');
      setRemotePeers([]);
      setOnlineCount(1);
      return;
    }

    let isDisposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let wsFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let wsPingInterval: ReturnType<typeof setInterval> | null = null;
    let reconnectAttempt = 0;

    const myClientId = clientIdRef.current;

    const closePeerConnection = (remoteClientId: string) => {
      const entry = rtcMapRef.current.get(remoteClientId);
      if (entry) {
        try {
          entry.pc.onicecandidate = null;
          entry.pc.ontrack = null;
          entry.pc.onnegotiationneeded = null;
          entry.pc.onconnectionstatechange = null;
          entry.pc.close();
        } catch {}
        rtcMapRef.current.delete(remoteClientId);
      }
    };

    const ensurePeerConnection = (remoteClientId: string): PeerRtcEntry | null => {
      if (typeof RTCPeerConnection === 'undefined') return null;
      const existing = rtcMapRef.current.get(remoteClientId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      const polite = myClientId > remoteClientId;
      const entry: PeerRtcEntry = {
        pc,
        makingOffer: false,
        ignoreOffer: false,
        isSettingRemoteAnswerPending: false,
        polite,
      };
      rtcMapRef.current.set(remoteClientId, entry);

      // Attach current local stream tracks if camera is active
      const currentStream = localStreamRef.current;
      if (currentStream && cameraActiveRef.current) {
        currentStream.getTracks().forEach((track) => {
          try {
            pc.addTrack(track, currentStream);
          } catch {}
        });
      } else {
        // Ensure we can receive remote video/audio even as a view-only peer
        try {
          pc.addTransceiver('video', { direction: 'recvonly' });
          pc.addTransceiver('audio', { direction: 'recvonly' });
        } catch {}
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate && !isDisposed) {
          sendControlMessage({
            type: 'webrtc:signal',
            toClientId: remoteClientId,
            signalType: 'ice-candidate',
            candidate: {
              candidate: ev.candidate.candidate,
              sdpMid: ev.candidate.sdpMid,
              sdpMLineIndex: ev.candidate.sdpMLineIndex,
            },
          });
        }
      };

      pc.ontrack = (ev) => {
        if (isDisposed) return;
        const incomingStream = ev.streams?.[0] || new MediaStream([ev.track]);
        const peer = remotePeersRef.current.get(remoteClientId);
        if (peer) {
          peer.stream = incomingStream;
          peer.cameraActive = true;
          syncPeersState();
        }
      };

      pc.onconnectionstatechange = () => {
        if (isDisposed) return;
        const peer = remotePeersRef.current.get(remoteClientId);
        if (peer) {
          peer.connectionState = pc.connectionState;
          syncPeersState();
        }
        if (pc.connectionState === 'failed') {
          try {
            pc.restartIce();
          } catch {}
        }
      };

      pc.onnegotiationneeded = async () => {
        if (isDisposed) return;
        try {
          entry.makingOffer = true;
          await pc.setLocalDescription();
          if (pc.localDescription?.sdp) {
            sendControlMessage({
              type: 'webrtc:signal',
              toClientId: remoteClientId,
              signalType: 'offer',
              sdp: pc.localDescription.sdp,
            });
          }
        } catch {
          // Safe to ignore transient negotiation races
        } finally {
          entry.makingOffer = false;
        }
      };

      return entry;
    };

    const handleIncomingSignal = async (msg: any) => {
      const fromClientId = String(msg.fromClientId || '');
      if (!fromClientId || fromClientId === myClientId) return;

      const entry = ensurePeerConnection(fromClientId);
      if (!entry) return;
      const { pc } = entry;

      try {
        if (msg.signalType === 'offer' && typeof msg.sdp === 'string') {
          const readyForOffer =
            !entry.makingOffer &&
            (pc.signalingState === 'stable' || entry.isSettingRemoteAnswerPending);
          const offerCollision = !readyForOffer;
          entry.ignoreOffer = !entry.polite && offerCollision;
          if (entry.ignoreOffer) return;

          await pc.setRemoteDescription({ type: 'offer', sdp: msg.sdp });
          await pc.setLocalDescription();
          if (pc.localDescription?.sdp) {
            sendControlMessage({
              type: 'webrtc:signal',
              toClientId: fromClientId,
              signalType: 'answer',
              sdp: pc.localDescription.sdp,
            });
          }
        } else if (msg.signalType === 'answer' && typeof msg.sdp === 'string') {
          if (pc.signalingState === 'have-local-offer') {
            entry.isSettingRemoteAnswerPending = true;
            await pc.setRemoteDescription({ type: 'answer', sdp: msg.sdp });
            entry.isSettingRemoteAnswerPending = false;
          }
        } else if (msg.signalType === 'ice-candidate' && msg.candidate) {
          if (!entry.ignoreOffer) {
            await pc.addIceCandidate(msg.candidate);
          }
        }
      } catch {
        entry.isSettingRemoteAnswerPending = false;
      }
    };

    const upsertRemotePeer = (rawPeer: any, latestFrame?: string | null) => {
      if (!rawPeer || !rawPeer.clientId || rawPeer.clientId === myClientId) return;
      const existing = remotePeersRef.current.get(rawPeer.clientId);
      const safeFrame =
        typeof latestFrame === 'string' && VALID_FALLBACK_FRAME_RE.test(latestFrame)
          ? latestFrame
          : existing?.fallbackFrame || null;

      const updated: RemoteLivePeer = {
        clientId: String(rawPeer.clientId),
        userId: String(rawPeer.userId || rawPeer.clientId),
        name: String(rawPeer.name || 'Participante'),
        username: String(rawPeer.username || 'participante'),
        avatar: String(rawPeer.avatar || ''),
        cameraActive: Boolean(rawPeer.cameraActive),
        micActive: Boolean(rawPeer.micActive),
        facingMode: rawPeer.facingMode === 'environment' ? 'environment' : 'user',
        joinedAt: Number(rawPeer.joinedAt) || Date.now(),
        stream: rawPeer.cameraActive ? existing?.stream || null : null,
        fallbackFrame: rawPeer.cameraActive ? safeFrame : null,
        connectionState: existing?.connectionState || 'new',
      };
      remotePeersRef.current.set(updated.clientId, updated);
    };

    const handleServerMessage = (msg: any) => {
      if (isDisposed || !msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'room:state': {
          const incomingPeers = Array.isArray(msg.peers) ? msg.peers : [];
          const nextIds = new Set<string>();
          incomingPeers.forEach((p: any) => {
            if (p.clientId && p.clientId !== myClientId) {
              nextIds.add(p.clientId);
              upsertRemotePeer(p, p.latestFrame || null);
            }
          });
          // Clean up stale peers not in server snapshot
          for (const existingId of Array.from<string>(remotePeersRef.current.keys())) {
            if (!nextIds.has(existingId)) {
              remotePeersRef.current.delete(existingId);
              closePeerConnection(existingId);
            }
          }
          syncPeersState();

          // Initiate WebRTC with existing peers where local is impolite (deterministic offerer)
          remotePeersRef.current.forEach((peer) => {
            if (peer.cameraActive || cameraActiveRef.current) {
              const entry = ensurePeerConnection(peer.clientId);
              if (entry && !entry.polite && entry.pc.signalingState === 'stable') {
                entry.pc.onnegotiationneeded?.(new Event('negotiationneeded'));
              }
            }
          });
          break;
        }

        case 'peer:joined': {
          if (msg.peer && msg.peer.clientId !== myClientId) {
            upsertRemotePeer(msg.peer);
            syncPeersState();
            const entry = ensurePeerConnection(msg.peer.clientId);
            if (entry && !entry.polite && entry.pc.signalingState === 'stable') {
              entry.pc.onnegotiationneeded?.(new Event('negotiationneeded'));
            }
          }
          break;
        }

        case 'peer:updated': {
          if (msg.peer && msg.peer.clientId !== myClientId) {
            upsertRemotePeer(msg.peer);
            syncPeersState();
            if (msg.peer.cameraActive) {
              ensurePeerConnection(msg.peer.clientId);
            }
          }
          break;
        }

        case 'peer:left': {
          const leftId = String(msg.clientId || '');
          if (leftId && leftId !== myClientId) {
            remotePeersRef.current.delete(leftId);
            closePeerConnection(leftId);
            syncPeersState();
          }
          break;
        }

        case 'peer:frame': {
          const senderId = String(msg.clientId || '');
          if (
            senderId &&
            senderId !== myClientId &&
            typeof msg.frame === 'string' &&
            VALID_FALLBACK_FRAME_RE.test(msg.frame)
          ) {
            const peer = remotePeersRef.current.get(senderId);
            if (peer) {
              peer.fallbackFrame = msg.frame;
              peer.cameraActive = true;
              if (msg.facingMode === 'environment' || msg.facingMode === 'user') {
                peer.facingMode = msg.facingMode;
              }
              syncPeersState();
            }
          }
          break;
        }

        case 'webrtc:signal': {
          void handleIncomingSignal(msg);
          break;
        }

        default:
          break;
      }
    };

    const buildQueryString = () => {
      const safeAvatar =
        typeof avatar === 'string' && (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('/'))
          ? avatar.slice(0, 500)
          : '';
      const params = new URLSearchParams({
        roomId: cleanRoomId,
        clientId: myClientId,
        userId: String(userId || myClientId).slice(0, 80),
        name: String(name || 'Participante').slice(0, 80),
        username: String(username || 'participante').slice(0, 60),
        avatar: safeAvatar,
        cameraActive: cameraActiveRef.current ? '1' : '0',
        micActive: micActiveRef.current ? '1' : '0',
        facingMode: facingModeRef.current,
      });
      return params.toString();
    };

    const cleanupTransport = () => {
      if (wsFallbackTimer) {
        clearTimeout(wsFallbackTimer);
        wsFallbackTimer = null;
      }
      if (wsPingInterval) {
        clearInterval(wsPingInterval);
        wsPingInterval = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.onopen = null;
          wsRef.current.onmessage = null;
          wsRef.current.onerror = null;
          wsRef.current.onclose = null;
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
      if (sseRef.current) {
        try {
          sseRef.current.close();
        } catch {}
        sseRef.current = null;
      }
      transportModeRef.current = null;
    };

    const connectSseFallback = () => {
      if (isDisposed || typeof EventSource === 'undefined') return;
      cleanupTransport();
      transportModeRef.current = 'sse';
      const qs = buildQueryString();
      const es = new EventSource(`/api/live-rooms/${encodeURIComponent(cleanRoomId)}/events?${qs}`);
      sseRef.current = es;

      const eventNames = ['room:state', 'peer:joined', 'peer:updated', 'peer:left', 'peer:frame', 'webrtc:signal'];
      eventNames.forEach((evName) => {
        es.addEventListener(evName, (ev: MessageEvent) => {
          try {
            handleServerMessage(JSON.parse(ev.data));
          } catch {}
        });
      });

      es.onopen = () => {
        if (isDisposed) return;
        reconnectAttempt = 0;
        setConnectionStatus('connected');
      };

      es.onerror = () => {
        if (isDisposed) return;
        setConnectionStatus('reconnecting');
      };
    };

    const connectWebSocket = () => {
      if (isDisposed) return;
      cleanupTransport();
      setConnectionStatus(reconnectAttempt === 0 ? 'connecting' : 'reconnecting');

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/live-room?${buildQueryString()}`;

      let opened = false;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;
        transportModeRef.current = 'ws';

        wsFallbackTimer = setTimeout(() => {
          if (!opened && !isDisposed) {
            connectSseFallback();
          }
        }, 2500);

        ws.onopen = () => {
          if (isDisposed) {
            ws.close();
            return;
          }
          opened = true;
          reconnectAttempt = 0;
          if (wsFallbackTimer) {
            clearTimeout(wsFallbackTimer);
            wsFallbackTimer = null;
          }
          setConnectionStatus('connected');
          wsPingInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(JSON.stringify({ type: 'ping' }));
              } catch {}
            }
          }, 18_000);
        };

        ws.onmessage = (ev) => {
          try {
            handleServerMessage(JSON.parse(String(ev.data)));
          } catch {}
        };

        ws.onerror = () => {
          if (!opened && !isDisposed) {
            connectSseFallback();
          }
        };

        ws.onclose = () => {
          if (isDisposed) return;
          if (wsPingInterval) {
            clearInterval(wsPingInterval);
            wsPingInterval = null;
          }
          if (!opened) {
            connectSseFallback();
            return;
          }
          setConnectionStatus('reconnecting');
          const delay = Math.min(8000, 1000 * Math.pow(1.6, reconnectAttempt));
          reconnectAttempt += 1;
          reconnectTimer = setTimeout(() => {
            if (!isDisposed) connectWebSocket();
          }, delay);
        };
      } catch {
        connectSseFallback();
      }
    };

    connectWebSocket();

    const handleBeforeUnload = () => {
      sendControlMessage({ type: 'peer:leave' });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      isDisposed = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      sendControlMessage({ type: 'peer:leave' });
      cleanupTransport();
      for (const peerId of Array.from<string>(rtcMapRef.current.keys())) {
        closePeerConnection(peerId);
      }
      remotePeersRef.current.clear();
      setRemotePeers([]);
      setOnlineCount(1);
      setConnectionStatus('idle');
    };
  }, [enabled, cleanRoomId, userId, name, username]);

  // Resilient low-bandwidth live frame publisher (only runs while camera is active AND another online user needs a frame before/if WebRTC P2P connects)
  useEffect(() => {
    if (!enabled || !cameraActive || !localStream) return;

    const videoEl = document.createElement('video');
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.autoplay = true;
    videoEl.srcObject = localStream;
    videoEl.play().catch(() => {});

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const interval = setInterval(() => {
      const peers: RemoteLivePeer[] = Array.from<RemoteLivePeer>(remotePeersRef.current.values());
      if (peers.length === 0) return;

      // Only relay compressed frames if at least one remote viewer hasn't achieved direct WebRTC connected state yet
      const needsFrameFallback = peers.some((p) => p.connectionState !== 'connected');
      if (!needsFrameFallback) return;

      if (!ctx || videoEl.readyState < 2 || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
        return;
      }

      const targetWidth = 288;
      const targetHeight = Math.max(160, Math.min(512, Math.round((videoEl.videoHeight / videoEl.videoWidth) * targetWidth)));
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      try {
        ctx.drawImage(videoEl, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.56);
        if (dataUrl.length < 150 * 1024) {
          sendControlMessage({
            type: 'peer:frame',
            frame: dataUrl,
            facingMode: facingModeRef.current,
          });
        }
      } catch {
        // Ignore transient canvas capture errors
      }
    }, 260);

    return () => {
      clearInterval(interval);
      videoEl.pause();
      videoEl.srcObject = null;
    };
  }, [enabled, cameraActive, localStream, cleanRoomId]);

  return {
    clientId: clientIdRef.current,
    remotePeers,
    onlineCount,
    connectionStatus,
  };
}

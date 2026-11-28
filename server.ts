import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import zlib from "zlib";
import { createServer as createViteServer } from "vite";
import {
  applySecurityHeaders,
  botProtectionMiddleware,
  csrfProtectionMiddleware,
  globalApiRateLimiter,
  handleCsrfTokenEndpoint,
  injectionProtectionMiddleware,
  publicMutationRateLimiter,
  sanitizePlainText,
  sanitizeSafeUrl,
  uploadEndpointRateLimiter,
  validateAntiSpamSubmission,
} from "./src/server/securityMiddleware.ts";
import { attachLiveRoomRelay } from "./src/server/liveRoomRelay.ts";

interface ScheduledOrder {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  entryFee: number;
  dateTime: string;       // ISO String of target execution date/time
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  projectId: string;
  projectName: string;
  status: 'pending' | 'executed' | 'applied' | 'cancelled';
  executedAt?: string;
  appliedAt?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const DB_FILE = path.join(process.cwd(), "scheduled_orders.json");

// Helper to load orders from disk
function loadOrders(): ScheduledOrder[] {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading scheduled_orders.json:", err);
  }
  return [];
}

// Helper to save orders to disk
function saveOrders(orders: ScheduledOrder[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(orders, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing scheduled_orders.json:", err);
  }
}

// Initialize seed orders if file is empty
if (!fs.existsSync(DB_FILE)) {
  const initialSeeds: ScheduledOrder[] = [
    {
      id: "sch-seed-1",
      userId: "user-buyer-1",
      userName: "Tú",
      userAvatar: "",
      entryFee: 1000,
      dateTime: new Date(Date.now() + 60000).toISOString(), // 1 minute from now
      recurrence: "weekly",
      projectId: "proj-1",
      projectName: "Milano Vintage Denim",
      status: "pending"
    }
  ];
  saveOrders(initialSeeds);
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Express hardening: hide stack signature & honor reverse-proxy IP/proto headers
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // 1. Security Headers (XSS/CSP/MIME-sniffing/Referrer/Permissions) — iFrame-compatible
  app.use(applySecurityHeaders);

  // 1b. Lightweight built-in Gzip compression for HTML/JS/CSS/JSON/SVG (critical for fast iPhone/mobile loading)
  app.use((req, res, next) => {
    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (
      !acceptEncoding.includes('gzip') ||
      req.method === 'HEAD' ||
      (req.url && req.url.includes('/events')) ||
      req.headers.upgrade
    ) {
      next();
      return;
    }

    const origWrite = res.write.bind(res) as any;
    const origEnd = res.end.bind(res) as any;
    let gzipStream: zlib.Gzip | null = null;
    let decided = false;
    let shouldCompress = false;

    const decide = () => {
      if (decided) return;
      decided = true;
      const status = res.statusCode;
      const existingEncoding = res.getHeader('Content-Encoding');
      const contentType = String(res.getHeader('Content-Type') || '').toLowerCase();
      const isCompressible =
        status >= 200 &&
        status !== 204 &&
        status !== 304 &&
        !existingEncoding &&
        (contentType.includes('text/') ||
          contentType.includes('javascript') ||
          contentType.includes('json') ||
          contentType.includes('svg') ||
          contentType.includes('manifest') ||
          contentType.includes('xml'));

      if (isCompressible) {
        shouldCompress = true;
        res.removeHeader('Content-Length');
        res.setHeader('Content-Encoding', 'gzip');
        const prevVary = String(res.getHeader('Vary') || '');
        if (!prevVary.toLowerCase().includes('accept-encoding')) {
          res.setHeader('Vary', prevVary ? `${prevVary}, Accept-Encoding` : 'Accept-Encoding');
        }
        gzipStream = zlib.createGzip({ level: 6 });
        gzipStream.on('data', (chunk) => origWrite(chunk));
        gzipStream.on('end', () => origEnd());
        gzipStream.on('error', () => {
          if (!res.writableEnded) origEnd();
        });
      }
    };

    (res as any).write = (chunk: any, encoding?: any, cb?: any) => {
      decide();
      if (shouldCompress && gzipStream) {
        return gzipStream.write(chunk, encoding, cb);
      }
      return origWrite(chunk, encoding, cb);
    };

    (res as any).end = (chunk?: any, encoding?: any, cb?: any) => {
      decide();
      if (shouldCompress && gzipStream) {
        if (chunk !== undefined && chunk !== null) {
          gzipStream.end(chunk, encoding, cb);
        } else {
          gzipStream.end();
        }
        return res;
      }
      return origEnd(chunk, encoding, cb);
    };

    next();
  });

  // 2. Malicious Bot & Automated Scanner Protection on /api/*
  app.use(botProtectionMiddleware);

  // 3. Global DoS / Rate Limiting Protection across /api/*
  app.use(globalApiRateLimiter.middleware);

  // 4. Signed CSRF Token Issuer Endpoint
  app.get("/api/security/csrf-token", handleCsrfTokenEndpoint);

  // 5. CSRF Protection on state-changing /api/* routes (exempts Stripe HMAC webhook)
  app.use(csrfProtectionMiddleware);

  // Founders ("The First 100") API routes — mounted BEFORE express.json() so Stripe webhook raw-body HMAC verification works
  app.use(async (req, res, next) => {
    if (req.url && req.url.startsWith('/api/founders')) {
      try {
        const { handleFoundersApi } = await import('./src/server/foundersApiMiddleware.ts');
        const handled = await handleFoundersApi(req, res);
        if (handled) return;
      } catch (err) {
        console.error('[Server Founders API Error]', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Error interno en la API de The First 100.' });
        }
        return;
      }
    }
    next();
  });

  // 6. Tiered Body Limits (DoS & Memory Abuse Protection)
  // Allow larger payloads ONLY on dedicated media upload / video sync routes
  app.use('/api/upload-hero-video', express.json({ limit: '50mb' }));
  app.use('/api/upload-hero-video', express.raw({ type: ['video/*', 'application/octet-stream'], limit: '50mb' }));
  app.use('/api/admin/videos/sync', express.json({ limit: '25mb' }));
  app.use(express.json({ limit: '5mb' }));

  // 7. SQL / NoSQL Injection, Prototype Pollution & XSS Payload Sanitization Middleware
  app.use(injectionProtectionMiddleware);

  // 8. Real-time Multi-User Live Camera Room Relay (WebSocket + WebRTC signaling + SSE fallback)
  attachLiveRoomRelay(app, server);

  // Static serving for public directory
  const publicDir = path.join(process.cwd(), "public");
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  app.use(express.static(publicDir));

  // Admin API routes
  app.use(async (req, res, next) => {
    if (req.url && req.url.startsWith('/api/admin')) {
      try {
        const { handleAdminApi } = await import('./src/server/adminApiMiddleware.ts');
        const handled = await handleAdminApi(req, res, next);
        if (handled) return;
      } catch (err) {
        console.error('[Server Admin API Error]', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Error interno en la API de administración.' });
        }
        return;
      }
    }
    next();
  });

  // Background executions queue monitor (ticks every 5 seconds)
  setInterval(() => {
    const orders = loadOrders();
    const now = new Date();
    let hasChanges = false;

    orders.forEach((order) => {
      if (order.status === "pending" && new Date(order.dateTime) <= now) {
        order.status = "executed";
        order.executedAt = now.toISOString();
        hasChanges = true;
        if (process.env.DEBUG_INVESTOR) {
          console.log(`[Auto-Investor Queue] Executing Order id: ${order.id} for amount: ${order.entryFee}€`);
        }

        // If it was a recurring order, spawn the next execution task automatically
        if (order.recurrence !== "none") {
          const nextDate = new Date(order.dateTime);
          if (order.recurrence === "daily") {
            nextDate.setDate(nextDate.getDate() + 1);
          } else if (order.recurrence === "weekly") {
            nextDate.setDate(nextDate.getDate() + 7);
          } else if (order.recurrence === "monthly") {
            nextDate.setMonth(nextDate.getMonth() + 1);
          }

          const nextOrder: ScheduledOrder = {
            id: `sch-rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: order.userId,
            userName: order.userName,
            userAvatar: order.userAvatar,
            entryFee: order.entryFee,
            dateTime: nextDate.toISOString(),
            recurrence: order.recurrence,
            projectId: order.projectId,
            projectName: order.projectName,
            status: "pending"
          };
          orders.push(nextOrder);
          if (process.env.DEBUG_INVESTOR) {
            console.log(`[Auto-Investor Queue] Automatically created next recurring execution set for ${nextOrder.dateTime}`);
          }
        }
      }
    });

    if (hasChanges) {
      saveOrders(orders);
    }
  }, 5000);

  // --- API ENDPOINTS ---

  // Get list of scheduled orders
  app.get("/api/scheduled-orders", (req, res) => {
    res.json(loadOrders());
  });

  const VALID_ORDER_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
  const ALLOWED_RECURRENCES = new Set(['none', 'daily', 'weekly', 'monthly']);
  const MAX_STORED_ORDERS = 500;
  const MAX_STORED_CONTACTS = 1000;

  // Create a new scheduled order rule
  app.post("/api/scheduled-orders", publicMutationRateLimiter.middleware, (req, res) => {
    const { userId, userName, userAvatar, entryFee, dateTime, recurrence, projectId, projectName } = req.body || {};

    const cleanUserId = sanitizePlainText(userId, 80);
    const cleanProjectId = sanitizePlainText(projectId, 80);
    const cleanProjectName = sanitizePlainText(projectName, 160);
    const parsedFee = Number(entryFee);
    const parsedDate = new Date(String(dateTime || ''));

    if (
      !cleanUserId ||
      !Number.isFinite(parsedFee) ||
      parsedFee <= 0 ||
      parsedFee > 1_000_000 ||
      Number.isNaN(parsedDate.getTime()) ||
      !ALLOWED_RECURRENCES.has(String(recurrence)) ||
      !cleanProjectId ||
      !cleanProjectName
    ) {
      res.status(400).json({ error: "Parámetros inválidos o incompletos para la programación." });
      return;
    }

    const orders = loadOrders();
    const newOrder: ScheduledOrder = {
      id: `sch-usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: cleanUserId,
      userName: sanitizePlainText(userName || "Usuario", 100) || "Usuario",
      userAvatar: sanitizeSafeUrl(userAvatar, { allowDataImage: true, maxLength: 600 }),
      entryFee: Math.round(parsedFee * 100) / 100,
      dateTime: parsedDate.toISOString(),
      recurrence: String(recurrence) as ScheduledOrder['recurrence'],
      projectId: cleanProjectId,
      projectName: cleanProjectName,
      status: "pending"
    };

    orders.push(newOrder);
    saveOrders(orders.slice(-MAX_STORED_ORDERS));
    console.log(`[API] Created new investment schedule: ${newOrder.entryFee}€ on ${newOrder.dateTime}`);
    res.json({ success: true, order: newOrder });
  });

  // Cancel/Delete a scheduled order
  app.delete("/api/scheduled-orders/:id", publicMutationRateLimiter.middleware, (req, res) => {
    const id = String(req.params.id || '');
    if (!VALID_ORDER_ID_RE.test(id)) {
      res.status(400).json({ error: "Identificador de orden inválido." });
      return;
    }
    let orders = loadOrders();
    const target = orders.find(o => o.id === id);

    if (!target) {
      res.status(404).json({ error: "Scheduled order not found." });
      return;
    }

    if (target.status === "pending") {
      target.status = "cancelled";
      saveOrders(orders);
      res.json({ success: true, message: "Order cancelled successfully.", order: target });
    } else {
      // permanently remove non-pending orders to clean logs
      orders = orders.filter(o => o.id !== id);
      saveOrders(orders);
      res.json({ success: true, message: "Registry removed." });
    }
  });

  // Forzar trigger instantáneo de un pedido programado para tests inmediatos!
  app.post("/api/scheduled-orders/:id/trigger", publicMutationRateLimiter.middleware, (req, res) => {
    const id = String(req.params.id || '');
    if (!VALID_ORDER_ID_RE.test(id)) {
      res.status(400).json({ error: "Identificador de orden inválido." });
      return;
    }
    const orders = loadOrders();
    const order = orders.find(o => o.id === id);

    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }

    if (order.status !== "pending") {
      res.status(400).json({ error: "Only pending tasks can be forced." });
      return;
    }

    order.status = "executed";
    order.executedAt = new Date().toISOString();

    // Spawn next recurring copy
    if (order.recurrence !== "none") {
      const nextDate = new Date();
      if (order.recurrence === "daily") {
        nextDate.setDate(nextDate.getDate() + 1);
      } else if (order.recurrence === "weekly") {
        nextDate.setDate(nextDate.getDate() + 7);
      } else if (order.recurrence === "monthly") {
        nextDate.setMonth(nextDate.getMonth() + 1);
      }

      const nextOrder: ScheduledOrder = {
        id: `sch-rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId: order.userId,
        userName: order.userName,
        userAvatar: order.userAvatar,
        entryFee: order.entryFee,
        dateTime: nextDate.toISOString(),
        recurrence: order.recurrence,
        projectId: order.projectId,
        projectName: order.projectName,
        status: "pending"
      };
      orders.push(nextOrder);
    }

    saveOrders(orders.slice(-MAX_STORED_ORDERS));
    res.json({ success: true, order });
  });

  // Mark an order as applied by client (meaning user processed funds successfully)
  app.post("/api/scheduled-orders/:id/apply", publicMutationRateLimiter.middleware, (req, res) => {
    const id = String(req.params.id || '');
    if (!VALID_ORDER_ID_RE.test(id)) {
      res.status(400).json({ error: "Identificador de orden inválido." });
      return;
    }
    const orders = loadOrders();
    const order = orders.find(o => o.id === id);

    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }

    if (order.status !== "executed") {
      res.status(400).json({ error: "Only executed orders can transition to applied." });
      return;
    }

    order.status = "applied";
    order.appliedAt = new Date().toISOString();
    saveOrders(orders);
    res.json({ success: true, order });
  });

  // Record a completed financing round into the historical archive
  app.post("/api/rounds/completed", publicMutationRateLimiter.middleware, async (req, res) => {
    try {
      const body = req.body || {};
      const entryFee = Number(body.entryFee);
      if (!Number.isFinite(entryFee) || entryFee <= 0 || entryFee > 10_000_000) {
        res.status(400).json({ error: "Invalid entryFee for completed round." });
        return;
      }
      const { recordCompletedRoundHistory } = await import('./src/server/adminBackend.ts');
      const record = recordCompletedRoundHistory({
        sessionId: typeof body.sessionId === 'string' ? sanitizePlainText(body.sessionId, 100) : undefined,
        roundTitle: typeof body.roundTitle === 'string' ? sanitizePlainText(body.roundTitle, 140) : undefined,
        entryFee,
        participantsCount: Math.min(100, Math.max(1, Number(body.participantsCount) || 10)),
        maxParticipants: Math.min(100, Math.max(1, Number(body.maxParticipants) || 10)),
        totalPool: Number.isFinite(Number(body.totalPool)) ? Number(body.totalPool) : undefined,
        winnerPrize: Number.isFinite(Number(body.winnerPrize)) ? Number(body.winnerPrize) : undefined,
        winnerName: typeof body.winnerName === 'string' ? sanitizePlainText(body.winnerName, 120) || 'Ganador' : 'Ganador',
        winnerUsername: typeof body.winnerUsername === 'string' ? sanitizePlainText(body.winnerUsername, 80) : undefined,
        winnerAvatar: typeof body.winnerAvatar === 'string' ? sanitizeSafeUrl(body.winnerAvatar, { allowDataImage: true, maxLength: 600 }) : undefined,
        winningProject: typeof body.winningProject === 'string' ? sanitizePlainText(body.winningProject, 160) || 'Proyecto Ganador' : 'Proyecto Ganador',
        votesReceived: Math.max(0, Math.min(1000, Number(body.votesReceived) || 0)),
        totalVotesCast: Math.max(0, Math.min(1000, Number(body.totalVotesCast) || 10)),
        sponsorName: typeof body.sponsorName === 'string' ? sanitizePlainText(body.sponsorName, 120) : undefined,
        isTie: Boolean(body.isTie),
        coWinners: Array.isArray(body.coWinners) ? body.coWinners.slice(0, 10) : [],
        participants: Array.isArray(body.participants) ? body.participants.slice(0, 10) : []
      });
      res.status(201).json({ success: true, record });
    } catch (err) {
      console.error("[API /api/rounds/completed Error]", err);
      res.status(500).json({ error: "Failed to record completed round history." });
    }
  });

  // Check hero video availability
  app.get("/api/hero-video-status", (req, res) => {
    const publicVideo = path.join(process.cwd(), "public", "hero_video.mp4");
    const exists = fs.existsSync(publicVideo);
    res.json({ exists, url: exists ? "/hero_video.mp4" : null });
  });

  // Upload or update hero video (rate-limited + binary media signature validation)
  app.post("/api/upload-hero-video", uploadEndpointRateLimiter.middleware, (req, res) => {
    try {
      const publicDir = path.join(process.cwd(), "public");
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      const targetFile = path.join(publicDir, "hero_video.mp4");
      let videoBuffer: Buffer | null = null;

      if (Buffer.isBuffer(req.body)) {
        videoBuffer = req.body;
      } else if (req.body && typeof req.body.videoBase64 === 'string') {
        const base64Data = req.body.videoBase64.replace(/^data:video\/[a-z0-9.+-]+;base64,/i, "");
        videoBuffer = Buffer.from(base64Data, "base64");
      } else {
        res.status(400).json({ error: "No video payload received" });
        return;
      }

      if (!videoBuffer || videoBuffer.length < 16 || videoBuffer.length > 50 * 1024 * 1024) {
        res.status(400).json({ error: "Archivo de vídeo inválido o supera el tamaño máximo permitido (50MB)." });
        return;
      }

      // Validate basic MP4/MOV/WebM/Ogg container signature to block arbitrary script/HTML uploads
      const headerSlice = videoBuffer.subarray(0, 16);
      const isMp4OrMov = headerSlice.includes(Buffer.from('ftyp'));
      const isWebm = headerSlice[0] === 0x1a && headerSlice[1] === 0x45 && headerSlice[2] === 0xdf && headerSlice[3] === 0xa3;
      const isOgg = headerSlice.subarray(0, 4).toString('ascii') === 'OggS';
      if (!isMp4OrMov && !isWebm && !isOgg) {
        res.status(400).json({ error: "Formato de archivo no válido. Solo se permiten vídeos MP4, MOV, WebM u OGG." });
        return;
      }

      fs.writeFileSync(targetFile, videoBuffer);

      // Also sync with dist if it exists
      const distDir = path.join(process.cwd(), "dist");
      if (fs.existsSync(distDir)) {
        fs.copyFileSync(targetFile, path.join(distDir, "hero_video.mp4"));
      }

      console.log(`[Hero Video] Video uploaded successfully to ${targetFile}`);
      res.json({ success: true, url: "/hero_video.mp4" });
    } catch (err) {
      console.error("Error saving hero video:", err);
      res.status(500).json({ error: "Failed to save video" });
    }
  });

  // Contact form submission endpoint (anti-spam + honeypot + XSS sanitization + rate limiting)
  app.post("/api/contact", publicMutationRateLimiter.middleware, (req, res) => {
    try {
      const body = req.body || {};

      // Anti-bot & anti-spam validation (honeypot, fill-time, link flood, duplicate throttle)
      const spamCheck = validateAntiSpamSubmission(req, body, {
        minElapsedMs: 1200,
        textFields: ['name', 'email', 'subject', 'message'],
        duplicateWindowMs: 60_000,
        maxLinks: 5,
      });
      if (!spamCheck.allowed) {
        return res.status(spamCheck.statusCode || 429).json({
          error: spamCheck.error || "Envío bloqueado por el filtro anti-spam.",
        });
      }

      const cleanName = sanitizePlainText(body.name, 120);
      const cleanEmail = sanitizePlainText(body.email, 160).toLowerCase();
      const cleanHandleOrPhone = body.handleOrPhone ? sanitizePlainText(body.handleOrPhone, 80) : undefined;
      const cleanDepartment = sanitizePlainText(body.department || "Soporte General y Cuenta", 100) || "Soporte General y Cuenta";
      const cleanSubject = sanitizePlainText(body.subject, 140);
      const cleanMessage = sanitizePlainText(body.message, 2000);
      const cleanRef = body.referenceCode ? sanitizePlainText(body.referenceCode, 32).replace(/[^A-Z0-9-]/gi, '') : '';
      const cleanUserId = body.userId ? sanitizePlainText(body.userId, 80) : undefined;

      if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
        return res.status(400).json({ error: "Faltan campos obligatorios en el formulario." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico proporcionado no es válido." });
      }
      if (cleanMessage.length < 10) {
        return res.status(400).json({ error: "El mensaje debe contener al menos 10 caracteres válidos." });
      }

      const contactFile = path.join(process.cwd(), "contact_messages.json");
      let existing: any[] = [];
      if (fs.existsSync(contactFile)) {
        try {
          existing = JSON.parse(fs.readFileSync(contactFile, "utf-8"));
          if (!Array.isArray(existing)) existing = [];
        } catch {
          existing = [];
        }
      }
      const entry = {
        id: `contact-${Date.now()}`,
        referenceCode: cleanRef || `FF-${Math.floor(100000 + Math.random() * 900000)}`,
        name: cleanName,
        email: cleanEmail,
        handleOrPhone: cleanHandleOrPhone,
        department: cleanDepartment,
        subject: cleanSubject,
        message: cleanMessage,
        userId: cleanUserId,
        createdAt: new Date().toISOString(),
      };
      existing.unshift(entry);
      fs.writeFileSync(contactFile, JSON.stringify(existing.slice(0, MAX_STORED_CONTACTS), null, 2), "utf-8");
      res.json({ success: true, entry });
    } catch (err) {
      console.error("Error saving contact message:", err);
      res.status(500).json({ error: "Error al guardar el mensaje de contacto." });
    }
  });

  // --- STATIC SERVING & SPA FALLBACK SETUP ---
  const isProduction = process.env.NODE_ENV === "production";
  const distPath = path.join(process.cwd(), "dist");
  const distIndexHtml = path.join(distPath, "index.html");

  let viteInstance: Awaited<ReturnType<typeof createViteServer>> | null = null;

  if (isProduction && fs.existsSync(distIndexHtml)) {
    // Serve static files from compiled dist folder in production
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        },
      })
    );

    // SPA fallback: send compiled dist/index.html for all non-API routes
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return res.status(404).json({ error: "API endpoint not found" });
      }

      if (fs.existsSync(distIndexHtml)) {
        res.sendFile(distIndexHtml, (err) => {
          if (err && !res.headersSent) {
            console.error("[Static Serve Error]", err);
            res.status(500).send("Error al cargar la aplicación.");
          }
        });
      } else {
        res.status(503).send("La aplicación se está preparando. Por favor recarga en unos segundos.");
      }
    });
  } else {
    // Initialize Vite middleware asynchronously so port 3000 opens immediately without startup timeouts
    const viteReady = createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: "spa",
    })
      .then((instance) => {
        viteInstance = instance;
        return instance;
      })
      .catch((err) => {
        console.error("[Vite Middleware Init Error]", err);
        throw err;
      });

    app.use((req, res, next) => {
      if (viteInstance) {
        viteInstance.middlewares(req, res, next);
        return;
      }
      viteReady
        .then((instance) => instance.middlewares(req, res, next))
        .catch(next);
    });
  }

  // Slowloris & header-flood DoS mitigations (tolerant of slower mobile cellular streams on iPhone)
  server.requestTimeout = 120000;
  server.maxHeadersCount = 64;
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      if (viteInstance) {
        viteInstance.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

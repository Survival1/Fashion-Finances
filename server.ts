import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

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

  app.use(express.json({ limit: '100mb' }));
  app.use(express.raw({ type: ['video/*', 'application/octet-stream'], limit: '150mb' }));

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
        res.status(500).json({ error: 'Error interno en la API de administración.' });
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

  // Create a new scheduled order rule
  app.post("/api/scheduled-orders", (req, res) => {
    const { userId, userName, userAvatar, entryFee, dateTime, recurrence, projectId, projectName } = req.body;
    
    if (!userId || !entryFee || !dateTime || !recurrence || !projectId || !projectName) {
      res.status(400).json({ error: "Missing required parameters for scheduling." });
      return;
    }

    const orders = loadOrders();
    const newOrder: ScheduledOrder = {
      id: `sch-usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId,
      userName: userName || "Usuario",
      userAvatar: userAvatar || "",
      entryFee: Number(entryFee),
      dateTime: new Date(dateTime).toISOString(),
      recurrence,
      projectId,
      projectName,
      status: "pending"
    };

    orders.push(newOrder);
    saveOrders(orders);
    console.log(`[API] Created new investment schedule: ${newOrder.entryFee}€ on ${newOrder.dateTime}`);
    res.json({ success: true, order: newOrder });
  });

  // Cancel/Delete a scheduled order
  app.delete("/api/scheduled-orders/:id", (req, res) => {
    const { id } = req.params;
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
  app.post("/api/scheduled-orders/:id/trigger", (req, res) => {
    const { id } = req.params;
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

    saveOrders(orders);
    res.json({ success: true, order });
  });

  // Mark an order as applied by client (meaning user processed funds successfully)
  app.post("/api/scheduled-orders/:id/apply", (req, res) => {
    const { id } = req.params;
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
  app.post("/api/rounds/completed", async (req, res) => {
    try {
      const body = req.body || {};
      const entryFee = Number(body.entryFee);
      if (!Number.isFinite(entryFee) || entryFee <= 0) {
        res.status(400).json({ error: "Invalid entryFee for completed round." });
        return;
      }
      const { recordCompletedRoundHistory } = await import('./src/server/adminBackend.ts');
      const record = recordCompletedRoundHistory({
        sessionId: typeof body.sessionId === 'string' ? body.sessionId : undefined,
        roundTitle: typeof body.roundTitle === 'string' ? body.roundTitle : undefined,
        entryFee,
        participantsCount: Number(body.participantsCount) || 10,
        maxParticipants: Number(body.maxParticipants) || 10,
        totalPool: Number(body.totalPool) || undefined,
        winnerPrize: Number(body.winnerPrize) || undefined,
        winnerName: typeof body.winnerName === 'string' ? body.winnerName : 'Ganador',
        winnerUsername: typeof body.winnerUsername === 'string' ? body.winnerUsername : undefined,
        winnerAvatar: typeof body.winnerAvatar === 'string' ? body.winnerAvatar : undefined,
        winningProject: typeof body.winningProject === 'string' ? body.winningProject : 'Proyecto Ganador',
        votesReceived: Number(body.votesReceived) || 0,
        totalVotesCast: Number(body.totalVotesCast) || 10,
        sponsorName: typeof body.sponsorName === 'string' ? body.sponsorName : undefined,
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

  // Upload or update hero video
  app.post("/api/upload-hero-video", (req, res) => {
    try {
      const publicDir = path.join(process.cwd(), "public");
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      const targetFile = path.join(publicDir, "hero_video.mp4");

      if (Buffer.isBuffer(req.body)) {
        fs.writeFileSync(targetFile, req.body);
      } else if (req.body && req.body.videoBase64) {
        const base64Data = req.body.videoBase64.replace(/^data:video\/\w+;base64,/, "");
        fs.writeFileSync(targetFile, Buffer.from(base64Data, "base64"));
      } else {
        res.status(400).json({ error: "No video payload received" });
        return;
      }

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

  // Contact form submission endpoint
  app.post("/api/contact", (req, res) => {
    try {
      const { name, email, handleOrPhone, department, subject, message, referenceCode, userId } = req.body || {};
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ error: "Faltan campos obligatorios en el formulario." });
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
        referenceCode: referenceCode || `FF-${Math.floor(100000 + Math.random() * 900000)}`,
        name: String(name).trim(),
        email: String(email).trim(),
        handleOrPhone: handleOrPhone ? String(handleOrPhone).trim() : undefined,
        department: department ? String(department).trim() : "Soporte General y Cuenta",
        subject: String(subject).trim(),
        message: String(message).trim(),
        userId: userId ? String(userId) : undefined,
        createdAt: new Date().toISOString(),
      };
      existing.unshift(entry);
      fs.writeFileSync(contactFile, JSON.stringify(existing, null, 2), "utf-8");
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

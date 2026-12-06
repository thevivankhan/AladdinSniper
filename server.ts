import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: "512kb" }));

  // Allow iframe embedding & cross-origin bridge fetch/SSE on Pocket Option & trading domains
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.removeHeader("X-Frame-Options");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'self' * https://*.p.finance https://*.pocketoption.com https://*.po.trade https://*.po8.cash https://*.po2.cash https://*.po-trade.com;");
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    next();
  });

  // =========================================================================
  // REAL-TIME CROSS-APP BRIDGE RELAY (Lemur/Extension <-> Chrome PWA/WebApp)
  // =========================================================================
  interface BridgeCommand {
    id: string;
    target: "POCKET_OPTION";
    action: "PLACE_ORDER" | "SET_AMOUNT" | "SET_TIMING";
    direction?: "BUY" | "SELL";
    stake?: number;
    duration?: number;
    timeframe?: string;
    expiry?: string;
    asset?: string;
    timestamp: number;
    expiresAt: number;
  }

  interface BridgeRoom {
    code: string;
    telemetry: Record<string, unknown> | null;
    updatedAt: number;
    commandQueue: BridgeCommand[];
    recentCmdIds: string[];
    clients: Set<express.Response>;
  }

  const bridgeRooms = new Map<string, BridgeRoom>();

  const normalizeRoomCode = (raw: unknown): string => {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 16);
  };

  const getOrCreateRoom = (code: string): BridgeRoom => {
    let room = bridgeRooms.get(code);
    if (!room) {
      room = {
        code,
        telemetry: null,
        updatedAt: Date.now(),
        commandQueue: [],
        recentCmdIds: [],
        clients: new Set(),
      };
      bridgeRooms.set(code, room);
    }
    return room;
  };

  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of bridgeRooms.entries()) {
      room.commandQueue = room.commandQueue.filter((c) => c.expiresAt > now);
      if (room.clients.size === 0 && now - room.updatedAt > 30 * 60 * 1000) {
        bridgeRooms.delete(code);
      }
    }
  }, 60 * 1000).unref();

  app.post("/api/bridge/telemetry", (req, res) => {
    const body = req.body || {};
    const code = normalizeRoomCode(body.code);
    if (!code || code.length < 3) {
      return res.status(400).json({ ok: false, error: "Invalid room code" });
    }
    const room = getOrCreateRoom(code);
    const now = Date.now();

    if (Array.isArray(body.ackIds) && body.ackIds.length > 0) {
      const ackSet = new Set(body.ackIds.map((id: unknown) => String(id)));
      room.commandQueue = room.commandQueue.filter((c) => !ackSet.has(c.id));
    }

    const telemetry =
      body.telemetry && typeof body.telemetry === "object"
        ? { ...(body.telemetry as Record<string, unknown>), bridgeCode: code, serverReceivedAt: now }
        : null;

    if (telemetry) {
      room.telemetry = telemetry;
      room.updatedAt = now;
      const payload = `event: telemetry\ndata: ${JSON.stringify(telemetry)}\n\n`;
      for (const client of room.clients) {
        try {
          client.write(payload);
        } catch {
          room.clients.delete(client);
        }
      }
    }

    room.commandQueue = room.commandQueue.filter((c) => c.expiresAt > now);
    res.json({
      ok: true,
      commands: room.commandQueue,
      clientsCount: room.clients.size,
      serverTime: now,
    });
  });

  app.get("/api/bridge/stream", (req, res) => {
    const code = normalizeRoomCode(req.query.code);
    if (!code || code.length < 3) {
      return res.status(400).json({ ok: false, error: "Invalid room code" });
    }
    const room = getOrCreateRoom(code);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof res.flushHeaders === "function") res.flushHeaders();

    room.clients.add(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ code, ok: true })}\n\n`);
    if (room.telemetry) {
      res.write(`event: telemetry\ndata: ${JSON.stringify(room.telemetry)}\n\n`);
    }

    const hb = setInterval(() => {
      try {
        res.write(`: hb ${Date.now()}\n\n`);
      } catch {
        clearInterval(hb);
      }
    }, 12000);

    req.on("close", () => {
      clearInterval(hb);
      room.clients.delete(res);
    });
  });

  app.post("/api/bridge/command", (req, res) => {
    const body = req.body || {};
    const cmdSrc = body.command && typeof body.command === "object" ? body.command : body;
    const code = normalizeRoomCode(body.code || cmdSrc.code);
    if (!code || code.length < 3) {
      return res.status(400).json({ ok: false, error: "Invalid room code" });
    }
    const action = cmdSrc.action;
    if (action !== "PLACE_ORDER" && action !== "SET_AMOUNT" && action !== "SET_TIMING") {
      return res.status(400).json({ ok: false, error: "Unsupported bridge action" });
    }
    const room = getOrCreateRoom(code);
    const now = Date.now();
    const cmdId = String(cmdSrc.id || `${now}-${Math.random().toString(36).slice(2, 8)}`);

    if (room.recentCmdIds.includes(cmdId)) {
      return res.json({ ok: true, deduplicated: true, id: cmdId });
    }

    const cmd: BridgeCommand = {
      id: cmdId,
      target: "POCKET_OPTION",
      action,
      direction: cmdSrc.direction === "BUY" || cmdSrc.direction === "SELL" ? cmdSrc.direction : undefined,
      stake: typeof cmdSrc.stake === "number" && Number.isFinite(cmdSrc.stake) ? cmdSrc.stake : undefined,
      duration: typeof cmdSrc.duration === "number" && Number.isFinite(cmdSrc.duration) ? cmdSrc.duration : undefined,
      timeframe: typeof cmdSrc.timeframe === "string" ? cmdSrc.timeframe : undefined,
      expiry: typeof cmdSrc.expiry === "string" ? cmdSrc.expiry : undefined,
      asset: typeof cmdSrc.asset === "string" ? cmdSrc.asset : undefined,
      timestamp: typeof cmdSrc.timestamp === "number" ? cmdSrc.timestamp : now,
      expiresAt: now + 15000,
    };

    room.recentCmdIds.push(cmdId);
    if (room.recentCmdIds.length > 100) room.recentCmdIds.shift();
    room.commandQueue = room.commandQueue.filter((c) => c.expiresAt > now).slice(-19);
    room.commandQueue.push(cmd);

    res.json({ ok: true, id: cmdId, queued: room.commandQueue.length });
  });

  app.get("/api/bridge/status", (req, res) => {
    const code = normalizeRoomCode(req.query.code);
    const room = code ? bridgeRooms.get(code) : undefined;
    const now = Date.now();
    const fresh = Boolean(room && room.telemetry && now - room.updatedAt < 5000);
    res.json({
      ok: true,
      code,
      connected: fresh,
      updatedAt: room?.updatedAt || null,
      sseClients: room?.clients.size || 0,
    });
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  let telegramConfig = { token: '', chatId: '' };

  app.post("/api/telegram/config", (req, res) => {
    console.log("Saving Telegram config:", req.body);
    telegramConfig = req.body;
    res.json({ status: "ok" });
  });

  app.post("/api/telegram/test", async (req, res) => {
    console.log("Testing Telegram connection with config:", telegramConfig);
    if (!telegramConfig.token || !telegramConfig.chatId) {
      console.error("Credentials missing");
      return res.status(400).json({ error: "Credentials not configured" });
    }
    try {
      const response = await fetch(`https://api.telegram.org/bot${telegramConfig.token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramConfig.chatId,
          text: "✅ Aladdin AI: Connection Successful!",
          parse_mode: 'HTML'
        })
      });
      const data = await response.json();
      console.log("Telegram API response:", data);
      if (data.ok) {
        res.json({ status: "ok" });
      } else {
        res.status(400).json({ error: data.description });
      }
    } catch (err) {
      console.error("Telegram fetch error:", err);
      res.status(500).json({ error: "Failed to connect to Telegram" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

import http from "http";
import app from "./app.js";
import { logger } from "./lib/logger.js";
import { createWssServer } from "./lib/websocket.js";
import { getStripeSync } from "./lib/stripeClient.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function initStripe(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    logger.warn("DATABASE_URL not set — skipping Stripe sync setup");
    return;
  }
  try {
    const { runMigrations } = (await import("stripe-replit-sync")) as { runMigrations: (cfg: { databaseUrl: string }) => Promise<void> };
    await runMigrations({ databaseUrl });
    const sync = await getStripeSync();
    const domains = process.env.REPLIT_DOMAINS?.split(",") ?? [];
    if (domains.length > 0 && domains[0]) {
      const webhookBaseUrl = `https://${domains[0]}`;
      try {
        await sync.findOrCreateManagedWebhook(`${webhookBaseUrl}/api/stripe/webhook`);
      } catch (err) {
        logger.warn({ err }, "findOrCreateManagedWebhook failed (non-fatal in dev)");
      }
    }
    sync.syncBackfill().catch((err) => {
      logger.warn({ err }, "syncBackfill failed (non-fatal)");
    });
    logger.info("Stripe sync initialized");
  } catch (err) {
    logger.error({ err }, "Stripe initialization failed — payments will not work");
  }
}

const server = http.createServer(app);
const wss = createWssServer();

server.on("upgrade", (req, socket, head) => {
  if (req.url === "/api/ws") {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  } else {
    socket.destroy();
  }
});

void initStripe();

server.listen(port, () => {
  logger.info({ port }, "Server listening");
});

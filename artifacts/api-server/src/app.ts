import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { fulfillSession } from "./routes/shop";
import { logger } from "./lib/logger";
import { getStripeSync } from "./lib/stripeClient";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
// Clerk's proxy streams raw bytes, so it goes before any body parser.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
// The game is same-origin, so cross-origin requests never need cookies.
app.use(cors());

// Stripe webhook MUST be registered BEFORE express.json() so the raw body
// reaches the signature verifier intact.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const signature = req.headers["stripe-signature"];
    const sig = Array.isArray(signature) ? signature[0] : signature;
    if (!sig) {
      res.status(400).json({ error: "Missing signature" });
      return;
    }
    try {
      const sync = await getStripeSync();
      await sync.processWebhook(req.body as Buffer, sig);
      // The signature is verified above. Crediting here means a player who
      // closes the tab after paying still receives their credits. A failure
      // returns non-2xx so Stripe retries.
      const event = JSON.parse((req.body as Buffer).toString("utf8"));
      if (event.type === "checkout.session.completed") {
        await fulfillSession(event.data.object);
      }
      res.status(200).json({ received: true });
    } catch (err) {
      req.log.error({ err }, "Stripe webhook processing failed");
      res.status(400).json({ error: "Webhook processing failed" });
    }
  },
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use("/api", router);

export default app;

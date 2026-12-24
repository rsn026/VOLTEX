import { Router, type IRouter } from "express";
import { getUncachableStripeClient } from "../lib/stripeClient";
import { SHOP_PACKAGES, SHOP_METADATA_TAG, type ShopPackageDef } from "../lib/shopPackages";
import { fulfillPurchase, getWallet, spendCredits } from "../lib/shopFulfillment";
import { getItemPrice } from "../lib/shopItems";
import { requireAuth } from "../middlewares/requireAuth";

/**
 * Restrict checkout return URLs to trusted origins to prevent open-redirect
 * abuse and leakage of {CHECKOUT_SESSION_ID} to attacker-controlled domains.
 */
function isAllowedReturnUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;

  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;

  const allowed = (process.env.REPLIT_DOMAINS ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.some((d) => host === d || host.endsWith(`.${d}`));
}

interface PaidSession {
  id: string;
  payment_status: string;
  metadata: Record<string, string> | null;
}

/** Credit a paid shop session to the player who started checkout. */
export async function fulfillSession(
  session: PaidSession,
): Promise<{ credits: number; claimed: boolean } | null> {
  const meta = session.metadata ?? {};
  const userId = meta.userId;
  const credits = Number(meta.credits ?? "0");
  if (session.payment_status !== "paid" || meta.shop !== SHOP_METADATA_TAG) return null;
  if (!userId || !meta.packageId || !(credits > 0)) return null;
  const claimed = await fulfillPurchase(userId, session.id, credits, meta.packageId);
  return { credits, claimed };
}

const router: IRouter = Router();

interface CatalogEntry extends ShopPackageDef {
  priceId: string;
}

let catalogCache: { at: number; entries: CatalogEntry[] } | null = null;

async function getCatalog(): Promise<CatalogEntry[]> {
  if (catalogCache && Date.now() - catalogCache.at < 60_000) return catalogCache.entries;
  const stripe = await getUncachableStripeClient();
  const products = await stripe.products.list({ active: true, limit: 100, expand: ["data.default_price"] });
  const entries: CatalogEntry[] = [];
  for (const def of SHOP_PACKAGES) {
    const product = products.data.find(
      (p) => p.metadata?.shop === SHOP_METADATA_TAG && p.metadata?.packageId === def.id
    );
    if (!product) continue;
    const price = product.default_price;
    const priceId = typeof price === "string" ? price : price?.id;
    if (!priceId) continue;
    entries.push({ ...def, priceId });
  }
  catalogCache = { at: Date.now(), entries };
  return entries;
}

router.get("/shop/packages", async (req, res) => {
  try {
    const entries = await getCatalog();
    if (entries.length === 0) {
      req.log.warn("Shop catalog is empty — run the seed script to create products in Stripe.");
    }
    res.json({
      packages: entries.map(({ priceId: _priceId, ...pub }) => pub),
      configured: entries.length === SHOP_PACKAGES.length,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch shop catalog");
    res.status(500).json({ error: "Failed to load shop" });
  }
});

router.get("/shop/wallet", requireAuth, async (req, res) => {
  try {
    res.json(await getWallet(res.locals.userId));
  } catch (err) {
    req.log.error({ err }, "Failed to load wallet");
    res.status(500).json({ error: "Could not load your credits" });
  }
});

router.post("/shop/spend", requireAuth, async (req, res) => {
  try {
    const { itemId, earnedUsed } = (req.body ?? {}) as { itemId?: unknown; earnedUsed?: unknown };
    const price = typeof itemId === "string" ? getItemPrice(itemId) : null;
    // `earnedUsed` is the part covered by race winnings held in the browser.
    if (
      typeof itemId !== "string" ||
      price === null ||
      typeof earnedUsed !== "number" ||
      !Number.isInteger(earnedUsed) ||
      earnedUsed < 0 ||
      earnedUsed >= price
    ) {
      res.status(400).json({ error: "Invalid purchase" });
      return;
    }
    const result = await spendCredits(res.locals.userId, itemId, price - earnedUsed);
    if (!result) {
      res.status(409).json({ error: "Not enough credits" });
      return;
    }
    res.json({ ...(await getWallet(res.locals.userId)), charged: result.charged });
  } catch (err) {
    req.log.error({ err }, "Spend failed");
    res.status(500).json({ error: "Could not complete purchase" });
  }
});

router.post("/shop/checkout", requireAuth, async (req, res) => {
  try {
    const body = req.body as { packageId?: string; returnUrl?: string };
    const packageId = body.packageId;
    const returnUrl = body.returnUrl;
    if (!packageId || typeof packageId !== "string") {
      res.status(400).json({ error: "packageId required" });
      return;
    }
    if (!returnUrl || typeof returnUrl !== "string" || !isAllowedReturnUrl(returnUrl)) {
      res.status(400).json({ error: "returnUrl must be from this app's domain" });
      return;
    }
    const entries = await getCatalog();
    const entry = entries.find((e) => e.id === packageId);
    if (!entry) {
      res.status(404).json({ error: "Package not available" });
      return;
    }

    const stripe = await getUncachableStripeClient();
    const sep = returnUrl.includes("?") ? "&" : "?";
    const successUrl = `${returnUrl}${sep}shop_status=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${returnUrl}${sep}shop_status=cancel`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{ price: entry.priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: res.locals.userId,
      metadata: {
        packageId: entry.id,
        credits: String(entry.credits),
        shop: SHOP_METADATA_TAG,
        userId: res.locals.userId,
      },
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    req.log.error({ err }, "Checkout session creation failed");
    res.status(500).json({ error: "Could not start checkout" });
  }
});

router.get("/shop/verify-session", async (req, res) => {
  try {
    const sessionId = req.query.id;
    if (!sessionId || typeof sessionId !== "string") {
      res.status(400).json({ error: "session id required" });
      return;
    }
    const stripe = await getUncachableStripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid = session.payment_status === "paid";
    const meta = session.metadata ?? {};
    if (meta.shop !== SHOP_METADATA_TAG) {
      res.status(400).json({ error: "Session does not belong to this shop" });
      return;
    }
    const fulfilled = paid ? await fulfillSession(session) : null;

    res.json({
      paid,
      credits: fulfilled?.credits ?? 0,
      alreadyFulfilled: fulfilled ? !fulfilled.claimed : false,
      packageId: meta.packageId ?? null,
      paymentStatus: session.payment_status,
    });
  } catch (err) {
    req.log.error({ err }, "Verify session failed");
    res.status(500).json({ error: "Could not verify payment" });
  }
});

export default router;

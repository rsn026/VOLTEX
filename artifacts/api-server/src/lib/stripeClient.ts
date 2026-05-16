/**
 * Stripe client for the API server.
 *
 * Credentials are loaded from the Replit Stripe Connection at runtime — there
 * are NO API keys in source code or env files. To rotate keys or move from
 * test to live mode, change the connection in the Replit "Integrations" pane.
 *
 * If you ever need to inject your own keys instead of using the integration,
 * replace getCredentials() with: { publishableKey: process.env.STRIPE_PUBLISHABLE_KEY!, secretKey: process.env.STRIPE_SECRET_KEY! }
 */
import Stripe from "stripe";

interface StripeCreds {
  publishableKey: string;
  secretKey: string;
}

async function getCredentials(): Promise<StripeCreds> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) throw new Error("X-Replit-Token not found for repl/depl");
  if (!hostname) throw new Error("REPLIT_CONNECTORS_HOSTNAME not set");

  const isProduction = process.env.REPLIT_DEPLOYMENT === "1";
  const targetEnvironment = isProduction ? "production" : "development";

  const url = new URL(`https://${hostname}/api/v2/connection`);
  url.searchParams.set("include_secrets", "true");
  url.searchParams.set("connector_names", "stripe");
  url.searchParams.set("environment", targetEnvironment);

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json", "X-Replit-Token": xReplitToken },
  });
  const data = (await response.json()) as { items?: Array<{ settings: { publishable: string; secret: string } }> };
  const item = data.items?.[0];
  if (!item || !item.settings.publishable || !item.settings.secret) {
    throw new Error(`Stripe ${targetEnvironment} connection not found`);
  }
  return { publishableKey: item.settings.publishable, secretKey: item.settings.secret };
}

export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getCredentials();
  return new Stripe(secretKey, { apiVersion: "2025-11-17.clover" });
}

export async function getStripePublishableKey(): Promise<string> {
  return (await getCredentials()).publishableKey;
}

export async function getStripeSecretKey(): Promise<string> {
  return (await getCredentials()).secretKey;
}

let stripeSync: unknown = null;
export async function getStripeSync(): Promise<{
  findOrCreateManagedWebhook: (url: string) => Promise<{ webhook: unknown }>;
  syncBackfill: () => Promise<void>;
  processWebhook: (rawBody: Buffer, signature: string) => Promise<void>;
}> {
  if (!stripeSync) {
    const mod = (await import("stripe-replit-sync")) as { StripeSync: new (cfg: unknown) => unknown };
    const secretKey = await getStripeSecretKey();
    stripeSync = new mod.StripeSync({
      poolConfig: { connectionString: process.env.DATABASE_URL!, max: 2 },
      stripeSecretKey: secretKey,
    });
  }
  return stripeSync as Awaited<ReturnType<typeof getStripeSync>>;
}

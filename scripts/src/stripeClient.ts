/**
 * Stripe client for one-off scripts (seeding products, etc).
 * Loads credentials from the Replit Stripe Connection — no API keys in source.
 */
import Stripe from "stripe";

async function getCredentials(): Promise<{ secretKey: string; publishableKey: string }> {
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
  return { secretKey: item.settings.secret, publishableKey: item.settings.publishable };
}

export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getCredentials();
  return new Stripe(secretKey, { apiVersion: "2025-11-17.clover" });
}

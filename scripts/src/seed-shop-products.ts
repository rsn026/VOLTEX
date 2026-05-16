/**
 * Seeds the 3 credit-pack products into Stripe.
 * Idempotent: re-running updates name/price if changed, otherwise no-op.
 *
 * Run:  pnpm --filter @workspace/scripts exec tsx src/seed-shop-products.ts
 */
import { getUncachableStripeClient } from "./stripeClient.js";

const SHOP_TAG = "racing-shop-v1";

interface PackDef {
  id: string;
  name: string;
  description: string;
  credits: number;
  priceUsdCents: number;
}

const PACKAGES: PackDef[] = [
  { id: "starter", name: "Starter Pack", description: "500 in-game credits", credits: 500, priceUsdCents: 500 },
  { id: "pro", name: "Pro Pack", description: "1,000 in-game credits", credits: 1000, priceUsdCents: 1000 },
  { id: "elite", name: "Elite Pack — Best Value", description: "2,000 in-game credits", credits: 2000, priceUsdCents: 2000 },
];

async function main(): Promise<void> {
  const stripe = await getUncachableStripeClient();
  const existing = await stripe.products.list({ active: true, limit: 100 });

  for (const pack of PACKAGES) {
    const found = existing.data.find(
      (p) => p.metadata?.shop === SHOP_TAG && p.metadata?.packageId === pack.id,
    );

    let productId: string;
    if (found) {
      productId = found.id;
      await stripe.products.update(productId, {
        name: pack.name,
        description: pack.description,
        metadata: { shop: SHOP_TAG, packageId: pack.id, credits: String(pack.credits) },
      });
      console.log(`Updated product ${pack.id} (${productId})`);
    } else {
      const created = await stripe.products.create({
        name: pack.name,
        description: pack.description,
        metadata: { shop: SHOP_TAG, packageId: pack.id, credits: String(pack.credits) },
      });
      productId = created.id;
      console.log(`Created product ${pack.id} (${productId})`);
    }

    const prices = await stripe.prices.list({ product: productId, active: true, limit: 10 });
    const matchingPrice = prices.data.find(
      (p) => p.unit_amount === pack.priceUsdCents && p.currency === "usd" && p.type === "one_time",
    );
    let priceId: string;
    if (matchingPrice) {
      priceId = matchingPrice.id;
      console.log(`  Price already exists: ${priceId} ($${pack.priceUsdCents / 100})`);
    } else {
      for (const p of prices.data) {
        await stripe.prices.update(p.id, { active: false });
      }
      const newPrice = await stripe.prices.create({
        product: productId,
        unit_amount: pack.priceUsdCents,
        currency: "usd",
      });
      priceId = newPrice.id;
      console.log(`  Created price: ${priceId} ($${pack.priceUsdCents / 100})`);
    }

    await stripe.products.update(productId, { default_price: priceId });
  }

  console.log("Done. Restart the API server so the catalog cache refreshes (or wait 60s).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

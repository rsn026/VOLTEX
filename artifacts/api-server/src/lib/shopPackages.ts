/**
 * Single source of truth for the credit packages sold via the shop.
 * To add or change packages: edit this list, then re-run the seed script
 * (`pnpm --filter @workspace/scripts exec tsx src/seed-shop-products.ts`).
 */
export interface ShopPackageDef {
  id: string;
  name: string;
  credits: number;
  priceUsdCents: number;
  bestValue?: boolean;
}

export const SHOP_PACKAGES: ShopPackageDef[] = [
  { id: "starter", name: "Starter Pack", credits: 500, priceUsdCents: 500 },
  { id: "pro", name: "Pro Pack", credits: 1000, priceUsdCents: 1000 },
  { id: "elite", name: "Elite Pack", credits: 2000, priceUsdCents: 2000, bestValue: true },
];

export const SHOP_METADATA_TAG = "racing-shop-v1";

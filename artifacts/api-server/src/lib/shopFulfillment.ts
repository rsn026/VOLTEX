/**
 * Server-side wallet for purchased credits.
 *
 * Purchased credits are held per signed-in player so they survive cleared
 * browser data and follow the player to other devices. Stripe session IDs are
 * recorded so a refresh, second tab or webhook retry cannot double-credit.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import {
  db,
  shopFulfilledSessionsTable,
  shopUnlocksTable,
  shopWalletsTable,
} from "@workspace/db";

/**
 * Atomically claim a Stripe session and add its credits to the player's wallet.
 * Returns false if the session had already been fulfilled.
 */
export async function fulfillPurchase(
  userId: string,
  sessionId: string,
  credits: number,
  packageId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const claimed = await tx
      .insert(shopFulfilledSessionsTable)
      .values({ sessionId, credits, packageId, userId })
      .onConflictDoNothing()
      .returning();
    if (claimed.length === 0) return false;
    await tx
      .insert(shopWalletsTable)
      .values({ userId, balance: credits })
      .onConflictDoUpdate({
        target: shopWalletsTable.userId,
        set: { balance: sql`${shopWalletsTable.balance} + ${credits}` },
      });
    return true;
  });
}

export interface Wallet {
  balance: number;
  unlocks: string[];
}

export async function getWallet(userId: string): Promise<Wallet> {
  const [wallet] = await db
    .select()
    .from(shopWalletsTable)
    .where(eq(shopWalletsTable.userId, userId));
  const unlocks = await db
    .select({ itemId: shopUnlocksTable.itemId })
    .from(shopUnlocksTable)
    .where(eq(shopUnlocksTable.userId, userId));
  return { balance: wallet?.balance ?? 0, unlocks: unlocks.map((u) => u.itemId) };
}

class InsufficientCredits extends Error {}

/**
 * Spend purchased credits on an item. An item is only ever charged once per
 * player, so retries are safe. Returns null if the wallet cannot cover it,
 * otherwise whether this call was the one that charged.
 */
export async function spendCredits(
  userId: string,
  itemId: string,
  amount: number,
): Promise<{ charged: boolean } | null> {
  try {
    return await db.transaction(async (tx) => {
      const added = await tx
        .insert(shopUnlocksTable)
        .values({ userId, itemId, paidCredits: amount })
        .onConflictDoNothing()
        .returning();
      if (added.length === 0) return { charged: false };
      const debited = await tx
        .update(shopWalletsTable)
        .set({ balance: sql`${shopWalletsTable.balance} - ${amount}` })
        .where(and(eq(shopWalletsTable.userId, userId), gte(shopWalletsTable.balance, amount)))
        .returning();
      if (debited.length === 0) throw new InsufficientCredits();
      return { charged: true };
    });
  } catch (err) {
    if (err instanceof InsufficientCredits) return null;
    throw err;
  }
}

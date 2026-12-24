import { integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/** Stripe sessions already credited — the idempotency guard for fulfillment. */
export const shopFulfilledSessionsTable = pgTable("shop_fulfilled_sessions", {
  sessionId: text("session_id").primaryKey(),
  credits: integer("credits").notNull(),
  packageId: text("package_id").notNull(),
  fulfilledAt: timestamp("fulfilled_at", { withTimezone: true }).notNull().defaultNow(),
  userId: text("user_id"),
});

/** Unspent purchased credits per signed-in player. */
export const shopWalletsTable = pgTable("shop_wallets", {
  userId: text("user_id").primaryKey(),
  balance: integer("balance").notNull().default(0),
});

/** Cars and upgrades paid for (at least partly) with purchased credits. */
export const shopUnlocksTable = pgTable(
  "shop_unlocks",
  {
    userId: text("user_id").notNull(),
    itemId: text("item_id").notNull(),
    paidCredits: integer("paid_credits").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] })],
);

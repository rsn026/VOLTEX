// Writes throwaway rows to DATABASE_URL and removes them. Use a development database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { eq, like } from "drizzle-orm";
import { db, pool, shopFulfilledSessionsTable, shopUnlocksTable, shopWalletsTable } from "@workspace/db";
import { fulfillPurchase, getWallet, spendCredits } from "../src/lib/shopFulfillment";
import { parseSpendRequest } from "../src/lib/shopItems";

const run = `test-${randomUUID()}`;
async function player(name: string, credits: number) {
  const id = `${run}-${name}`;
  if (credits) await fulfillPurchase(id, `${id}-session`, credits, "test");
  return id;
}

after(async () => {
  for (const t of [shopFulfilledSessionsTable, shopUnlocksTable, shopWalletsTable]) {
    await db.delete(t).where(like(t.userId, `${run}%`));
  }
  await pool.end();
});

test("the server decides the price; claimed winnings cannot lower it", () => {
  assert.deepEqual(parseSpendRequest({ itemId: "car:titan-void" }), { itemId: "car:titan-void", price: 4000 });
  assert.equal(parseSpendRequest({ itemId: "car:titan-void", price: 1 })?.price, 4000);
  for (const earnedUsed of [3999, -1, "3999", null]) {
    assert.equal(parseSpendRequest({ itemId: "car:titan-void", earnedUsed }), null);
  }
  for (const itemId of ["car:phantom-x1", "car:nope", "upgrade:neon-ghost:speed:6", "__proto__", 5]) {
    assert.equal(parseSpendRequest({ itemId }), null);
  }
  assert.equal(parseSpendRequest(undefined), null);
});

test("a payment is credited once, even when delivered many times at once", async () => {
  const id = await player("pay", 0);
  const results = await Promise.all(Array.from({ length: 8 }, () => fulfillPurchase(id, `${id}-s`, 500, "test")));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal((await getWallet(id)).balance, 500);
});

test("repeated simultaneous buys of one item charge once", async () => {
  const id = await player("same", 5000);
  const results = await Promise.all(Array.from({ length: 8 }, () => spendCredits(id, "car:neon-ghost", 1500)));
  assert.equal(results.filter((r) => r?.charged).length, 1);
  assert.deepEqual(await getWallet(id), { balance: 3500, unlocks: ["car:neon-ghost"] });
});

test("simultaneous buys of different items cannot overdraw", async () => {
  const id = await player("race", 1500);
  const items = ["a", "b", "c", "d", "e", "f"];
  const results = await Promise.all(items.map((item) => spendCredits(id, item, 1000)));
  assert.equal(results.filter((r) => r?.charged).length, 1);
  const wallet = await getWallet(id);
  assert.equal(wallet.balance, 500);
  assert.equal(wallet.unlocks.length, 1);
});

test("a refused purchase leaves nothing behind", async () => {
  const id = await player("poor", 100);
  assert.equal(await spendCredits(id, "car:titan-void", 4000), null);
  assert.deepEqual(await getWallet(id), { balance: 100, unlocks: [] });
  const rows = await db.select().from(shopUnlocksTable).where(eq(shopUnlocksTable.userId, id));
  assert.equal(rows.length, 0);
});

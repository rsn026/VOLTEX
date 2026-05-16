/**
 * Server-side idempotency for credit fulfillment.
 * Stores Stripe session IDs we've already credited so a refresh, second tab,
 * or different device cannot trigger double-credit on the same payment.
 */
import pg from "pg";

let pool: pg.Pool | null = null;
let initPromise: Promise<void> | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL!, max: 2 });
  }
  return pool;
}

async function ensureTable(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await getPool().query(
        `CREATE TABLE IF NOT EXISTS shop_fulfilled_sessions (
           session_id TEXT PRIMARY KEY,
           credits INTEGER NOT NULL,
           package_id TEXT NOT NULL,
           fulfilled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`,
      );
    })();
  }
  return initPromise;
}

/**
 * Atomically claim a fulfillment. Returns true if this caller is the first to
 * fulfill this session (and should grant credits), false if it was already
 * fulfilled by an earlier call.
 */
export async function claimFulfillment(
  sessionId: string,
  credits: number,
  packageId: string,
): Promise<boolean> {
  await ensureTable();
  const result = await getPool().query(
    `INSERT INTO shop_fulfilled_sessions (session_id, credits, package_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (session_id) DO NOTHING`,
    [sessionId, credits, packageId],
  );
  return (result.rowCount ?? 0) > 0;
}

export const SHARED_DAILY_NEURONS = 10000;
export const ADMIN_DAILY_NEURONS = 3000;
export const PUBLIC_DAILY_NEURONS = 7000;
export const PUBLIC_ACCOUNT_DAILY_NEURONS = 3500;

export type QuotaIdentity = { ownerId: string; tier: "public" | "admin" };

export function utcDay(now = new Date()): string { return now.toISOString().slice(0, 10); }

export async function reserveQuota(db: D1Database, identity: QuotaIdentity, attemptId: string, neurons: number, now = new Date()): Promise<boolean> {
  if (!identity.ownerId || !attemptId || !Number.isSafeInteger(neurons) || neurons <= 0) throw new Error("Invalid quota reservation");
  const day = utcDay(now);
  const tierLimit = identity.tier === "admin" ? ADMIN_DAILY_NEURONS : PUBLIC_DAILY_NEURONS;
  // A single SQLite write decides eligibility atomically, including concurrent callers.
  const result = await db.prepare([
    "INSERT INTO ai_reservations (id, day, owner_id, tier, neurons, state)",
    "SELECT ?, ?, ?, ?, ?, 'reserved'",
    "WHERE (SELECT COALESCE(SUM(neurons), 0) FROM ai_reservations WHERE day = ?) + ? <= ?",
    "AND (SELECT COALESCE(SUM(neurons), 0) FROM ai_reservations WHERE day = ? AND tier = ?) + ? <= ?",
    "AND (? = 'admin' OR (SELECT COALESCE(SUM(neurons), 0) FROM ai_reservations WHERE day = ? AND owner_id = ? AND tier = 'public') + ? <= ?)",
    "ON CONFLICT(id) DO NOTHING",
  ].join(" ")).bind(attemptId, day, identity.ownerId, identity.tier, neurons,
    day, neurons, SHARED_DAILY_NEURONS,
    day, identity.tier, neurons, tierLimit,
    identity.tier, day, identity.ownerId, neurons, PUBLIC_ACCOUNT_DAILY_NEURONS).run();
  return result.meta.changes === 1;
}

export async function settleQuota(db: D1Database, attemptId: string, estimate: number | null, succeeded: boolean): Promise<void> {
  // Retain the conservative reservation until the next UTC day. An absent provider usage
  // result is not zero, and an estimated from-token conversion is not actual billing.
  await db.prepare("UPDATE ai_reservations SET state = ?, observed_estimate = ?, neurons = MAX(neurons, COALESCE(?, neurons)) WHERE id = ? AND state = 'reserved'")
    .bind(succeeded ? "completed" : "uncertain", estimate, estimate, attemptId).run();
}

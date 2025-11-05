import { drizzle } from "drizzle-orm/mysql2";
import { eq, and, desc, lte } from "drizzle-orm";
import * as schema from "../drizzle/schema.js";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL, { schema, mode: "default" });
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================================
// USER QUERIES
// ============================================================================

export async function getUserById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
  return result[0] || null;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  return result[0] || null;
}

export async function createUser(user: typeof schema.users.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.users).values(user);
  return user;
}

// ============================================================================
// ACCOUNT QUERIES
// ============================================================================

export async function getAccountById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.accounts).where(eq(schema.accounts.id, id)).limit(1);
  return result[0] || null;
}

export async function getAccountsByUserId(userId: string) {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(schema.accounts).where(eq(schema.accounts.ownerId, userId));
}

export async function createAccount(account: typeof schema.accounts.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.accounts).values(account);
  return account;
}

export async function updateAccountBalance(accountId: string, amount: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .update(schema.accounts)
    .set({ available: amount.toString() })
    .where(eq(schema.accounts.id, accountId));

  return result;
}

// ============================================================================
// PAYMENT QUERIES
// ============================================================================

export async function getPaymentById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.payments).where(eq(schema.payments.id, id)).limit(1);
  return result[0] || null;
}

export async function createPayment(payment: typeof schema.payments.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.payments).values(payment);
  return payment;
}

export async function updatePaymentStatus(paymentId: string, state: "PENDING" | "CLEARED" | "FAILED" | "REVERSED") {
  const db = await getDb();
  if (!db) return null;

  const updateData: any = { state };
  if (state === "CLEARED") {
    updateData.clearedAt = new Date();
  }

  const result = await db
    .update(schema.payments)
    .set(updateData)
    .where(eq(schema.payments.id, paymentId));

  return result;
}

export async function getPaymentsByAccountId(accountId: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.fromAccountId, accountId))
    .orderBy(desc(schema.payments.createdAt))
    .limit(limit);
}

// ============================================================================
// LEDGER QUERIES
// ============================================================================

export async function createLedgerEntry(entry: typeof schema.ledgerEntries.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.ledgerEntries).values(entry);
  return entry;
}

export async function getLedgerEntriesByPaymentId(paymentId: string) {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(schema.ledgerEntries).where(eq(schema.ledgerEntries.paymentId, paymentId));
}

// ============================================================================
// IDEMPOTENCY QUERIES
// ============================================================================

export async function recordIdempotencyKey(key: typeof schema.idempotencyKeys.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.idempotencyKeys).values(key);
  return key;
}

export async function checkIdempotencyKey(idempotencyKey: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(schema.idempotencyKeys)
    .where(eq(schema.idempotencyKeys.key, idempotencyKey))
    .limit(1);

  return result[0] || null;
}

// ============================================================================
// WEBHOOK QUERIES
// ============================================================================

export async function createWebhookEvent(event: typeof schema.webhookEvents.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.webhookEvents).values(event);
  return event;
}

export async function getWebhookEventById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.webhookEvents).where(eq(schema.webhookEvents.id, id)).limit(1);
  return result[0] || null;
}

export async function getPendingWebhookEvents(limit = 100) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(schema.webhookEvents)
    .where(eq(schema.webhookEvents.status, "PENDING"))
    .orderBy(schema.webhookEvents.createdAt)
    .limit(limit);
}

export async function updateWebhookEventStatus(eventId: string, status: "PENDING" | "DELIVERED" | "FAILED") {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .update(schema.webhookEvents)
    .set({ status })
    .where(eq(schema.webhookEvents.id, eventId));

  return result;
}

// ============================================================================
// INVOICE QUERIES
// ============================================================================

export async function getInvoiceById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.invoices).where(eq(schema.invoices.id, id)).limit(1);
  return result[0] || null;
}

export async function createInvoice(invoice: typeof schema.invoices.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.invoices).values(invoice);
  return invoice;
}

// ============================================================================
// PAYOUT QUERIES
// ============================================================================

export async function getPayoutById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(schema.payouts).where(eq(schema.payouts.id, id)).limit(1);
  return result[0] || null;
}

export async function createPayout(payout: typeof schema.payouts.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.payouts).values(payout);
  return payout;
}

// ============================================================================
// SETTLEMENT QUERIES
// ============================================================================

export async function getSettlementBatchById(id: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(schema.settlementBatches)
    .where(eq(schema.settlementBatches.id, id))
    .limit(1);
  return result[0] || null;
}

export async function createSettlementBatch(batch: typeof schema.settlementBatches.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.settlementBatches).values(batch);
  return batch;
}

// ============================================================================
// AUDIT LOG QUERIES
// ============================================================================

export async function createAuditLog(log: typeof schema.auditLogs.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(schema.auditLogs).values(log);
  return log;
}

export async function getAuditLogsByUserId(userId: string, limit = 100) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(schema.auditLogs)
    .where(eq(schema.auditLogs.adminId, userId))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(limit);
}

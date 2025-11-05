import {
  mysqlTable,
  varchar,
  text,
  int,
  bigint,
  decimal,
  timestamp,
  boolean,
  mysqlEnum,
  index,
  primaryKey,
  unique,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// ============================================================================
// USERS & AUTHENTICATION
// ============================================================================

export const users = mysqlTable(
  "users",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 320 }),
    name: text("name"),
    kycLevel: mysqlEnum("kyc_level", ["NONE", "BASIC", "FULL", "ENHANCED"]).default("NONE").notNull(),
    riskTier: mysqlEnum("risk_tier", ["LOW", "MEDIUM", "HIGH", "BLOCKED"]).default("MEDIUM").notNull(),
    status: mysqlEnum("status", ["ACTIVE", "SUSPENDED", "BLOCKED", "DELETED"]).default("ACTIVE").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    phoneIdx: index("phone_idx").on(table.phone),
    emailIdx: index("email_idx").on(table.email),
  })
);

export const devices = mysqlTable(
  "devices",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    platform: mysqlEnum("platform", ["IOS", "ANDROID", "WEB"]).notNull(),
    biometricEnrolled: boolean("biometric_enrolled").default(false).notNull(),
    attestation: text("attestation"),
    pushToken: varchar("push_token", { length: 512 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("device_user_idx").on(table.userId),
  })
);

export const kycProfiles = mysqlTable(
  "kyc_profiles",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    documentType: varchar("document_type", { length: 50 }).notNull(),
    documentNumber: varchar("document_number", { length: 100 }).notNull(),
    verificationStatus: mysqlEnum("verification_status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING").notNull(),
    verificationDate: timestamp("verification_date"),
    expiryDate: timestamp("expiry_date"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("kyc_user_idx").on(table.userId),
    docIdx: unique("kyc_doc_unique").on(table.documentType, table.documentNumber),
  })
);

// ============================================================================
// COMPANIES & ACCOUNTS
// ============================================================================

export const companies = mysqlTable(
  "companies",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    legalName: varchar("legal_name", { length: 256 }).notNull(),
    binIin: varchar("bin_iin", { length: 50 }).notNull(),
    jurisdiction: varchar("jurisdiction", { length: 10 }).notNull(),
    kybStatus: mysqlEnum("kyb_status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING").notNull(),
    riskTier: mysqlEnum("risk_tier", ["LOW", "MEDIUM", "HIGH", "BLOCKED"]).default("MEDIUM").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    binIdx: unique("company_bin_unique").on(table.binIin),
  })
);

export const accounts = mysqlTable(
  "accounts",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    ownerType: mysqlEnum("owner_type", ["USER", "COMPANY"]).notNull(),
    ownerId: varchar("owner_id", { length: 64 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    available: decimal("available", { precision: 20, scale: 8 }).default("0").notNull(),
    reserved: decimal("reserved", { precision: 20, scale: 8 }).default("0").notNull(),
    status: mysqlEnum("account_status", ["ACTIVE", "FROZEN", "CLOSED"]).default("ACTIVE").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    ownerIdx: index("account_owner_idx").on(table.ownerId),
    currencyIdx: index("account_currency_idx").on(table.currency),
  })
);

// ============================================================================
// PAYMENT TRANSACTIONS
// ============================================================================

export const payments = mysqlTable(
  "payments",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    idempotencyKey: varchar("idempotency_key", { length: 256 }).notNull(),
    fromAccountId: varchar("from_account_id", { length: 64 }).notNull(),
    toAccountId: varchar("to_account_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    type: mysqlEnum("type", ["P2P", "B2B", "B2C", "CARD", "CRYPTO", "OFFLINE"]).notNull(),
    state: mysqlEnum("state", ["PENDING", "CLEARED", "FAILED", "REVERSED"]).default("PENDING").notNull(),
    purpose: text("purpose"),
    metadata: text("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    clearedAt: timestamp("cleared_at"),
  },
  (table) => ({
    idempotencyIdx: unique("payment_idempotency_unique").on(table.idempotencyKey),
    fromIdx: index("payment_from_idx").on(table.fromAccountId),
    toIdx: index("payment_to_idx").on(table.toAccountId),
    stateIdx: index("payment_state_idx").on(table.state),
  })
);

export const idempotencyKeys = mysqlTable(
  "idempotency_keys",
  {
    key: varchar("key", { length: 256 }).primaryKey(),
    scope: varchar("scope", { length: 100 }).notNull(),
    requestHash: varchar("request_hash", { length: 256 }).notNull(),
    responseJson: text("response_json").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    status: mysqlEnum("status", ["PROCESSING", "SUCCEEDED", "FAILED"]).default("PROCESSING").notNull(),
  },
  (table) => ({
    scopeIdx: index("idempotency_scope_idx").on(table.scope),
    expiresIdx: index("idempotency_expires_idx").on(table.expiresAt),
  })
);

// ============================================================================
// INVOICES & PAYOUTS
// ============================================================================

export const invoices = mysqlTable(
  "invoices",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    sellerCompanyId: varchar("seller_company_id", { length: 64 }).notNull(),
    buyerCompanyId: varchar("buyer_company_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    dueDate: timestamp("due_date").notNull(),
    status: mysqlEnum("status", ["DRAFT", "SENT", "PAID", "OVERDUE", "CANCELLED"]).default("DRAFT").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    sellerIdx: index("invoice_seller_idx").on(table.sellerCompanyId),
    buyerIdx: index("invoice_buyer_idx").on(table.buyerCompanyId),
  })
);

export const payouts = mysqlTable(
  "payouts",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    companyId: varchar("company_id", { length: 64 }).notNull(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    state: mysqlEnum("state", ["PENDING", "PROCESSING", "COMPLETED", "FAILED"]).default("PENDING").notNull(),
    scheduledAt: timestamp("scheduled_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    companyIdx: index("payout_company_idx").on(table.companyId),
    userIdx: index("payout_user_idx").on(table.userId),
  })
);

// ============================================================================
// LEDGER & SETTLEMENT
// ============================================================================

export const ledgerEntries = mysqlTable(
  "ledger_entries",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    paymentId: varchar("payment_id", { length: 64 }).notNull(),
    accountId: varchar("account_id", { length: 64 }).notNull(),
    debit: decimal("debit", { precision: 20, scale: 8 }).default("0").notNull(),
    credit: decimal("credit", { precision: 20, scale: 8 }).default("0").notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    paymentIdx: index("ledger_payment_idx").on(table.paymentId),
    accountIdx: index("ledger_account_idx").on(table.accountId),
  })
);

export const settlementBatches = mysqlTable(
  "settlement_batches",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    channel: mysqlEnum("channel", ["RTGS", "ACH", "SWIFT", "H2H"]).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    state: mysqlEnum("state", ["FORMED", "SENT", "CONFIRMED", "SETTLED", "FAILED"]).default("FORMED").notNull(),
    totalAmount: decimal("total_amount", { precision: 20, scale: 8 }).notNull(),
    itemCount: int("item_count").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    sentAt: timestamp("sent_at"),
    settledAt: timestamp("settled_at"),
  },
  (table) => ({
    channelIdx: index("batch_channel_idx").on(table.channel),
    stateIdx: index("batch_state_idx").on(table.state),
  })
);

export const settlementBatchItems = mysqlTable(
  "settlement_batch_items",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    batchId: varchar("batch_id", { length: 64 }).notNull(),
    paymentId: varchar("payment_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    batchIdx: index("batch_item_batch_idx").on(table.batchId),
  })
);

// ============================================================================
// WEBHOOKS & EVENTS
// ============================================================================

export const webhookSubscriptions = mysqlTable(
  "webhook_subscriptions",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    url: varchar("url", { length: 512 }).notNull(),
    secret: varchar("secret", { length: 256 }).notNull(),
    events: text("events").notNull(),
    status: mysqlEnum("status", ["ACTIVE", "INACTIVE"]).default("ACTIVE").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  }
);

export const webhookEvents = mysqlTable(
  "webhook_events",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    subscriptionId: varchar("subscription_id", { length: 64 }).notNull(),
    eventType: varchar("event_type", { length: 100 }).notNull(),
    payload: text("payload").notNull(),
    status: mysqlEnum("status", ["PENDING", "DELIVERED", "FAILED"]).default("PENDING").notNull(),
    retries: int("retries").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    subscriptionIdx: index("webhook_event_sub_idx").on(table.subscriptionId),
    statusIdx: index("webhook_event_status_idx").on(table.status),
  })
);

export const outboxEvents = mysqlTable(
  "outbox_events",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    eventType: varchar("event_type", { length: 100 }).notNull(),
    payload: text("payload").notNull(),
    processed: boolean("processed").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    processedAt: timestamp("processed_at"),
  },
  (table) => ({
    processedIdx: index("outbox_processed_idx").on(table.processed),
  })
);

// ============================================================================
// AML & FRAUD
// ============================================================================

export const amlCases = mysqlTable(
  "aml_cases",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    caseType: varchar("case_type", { length: 50 }).notNull(),
    riskScore: int("risk_score").notNull(),
    status: mysqlEnum("status", ["OPEN", "UNDER_REVIEW", "APPROVED", "REJECTED"]).default("OPEN").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at"),
  },
  (table) => ({
    userIdx: index("aml_user_idx").on(table.userId),
    statusIdx: index("aml_status_idx").on(table.status),
  })
);

export const fraudAlerts = mysqlTable(
  "fraud_alerts",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    paymentId: varchar("payment_id", { length: 64 }).notNull(),
    riskScore: int("risk_score").notNull(),
    reason: text("reason").notNull(),
    action: mysqlEnum("action", ["ALLOW", "REVIEW", "DENY"]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    paymentIdx: index("fraud_payment_idx").on(table.paymentId),
  })
);

// ============================================================================
// PAYMENT METHODS
// ============================================================================

export const cardTokens = mysqlTable(
  "card_tokens",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).notNull(),
    token: varchar("token", { length: 256 }).notNull(),
    brand: varchar("brand", { length: 50 }).notNull(),
    last4: varchar("last4", { length: 4 }).notNull(),
    expiryMonth: int("expiry_month").notNull(),
    expiryYear: int("expiry_year").notNull(),
    holderHash: varchar("holder_hash", { length: 256 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("card_user_idx").on(table.userId),
    tokenIdx: unique("card_token_unique").on(table.token),
  })
);

// ============================================================================
// SUBSCRIPTIONS
// ============================================================================

export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    companyId: varchar("company_id", { length: 64 }).notNull(),
    planId: varchar("plan_id", { length: 64 }).notNull(),
    amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    status: mysqlEnum("status", ["ACTIVE", "PAUSED", "CANCELLED"]).default("ACTIVE").notNull(),
    nextBillingDate: timestamp("next_billing_date").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    companyIdx: index("subscription_company_idx").on(table.companyId),
  })
);

// ============================================================================
// AUDIT & COMPLIANCE
// ============================================================================

export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    adminId: varchar("admin_id", { length: 64 }).notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    resourceType: varchar("resource_type", { length: 50 }).notNull(),
    resourceId: varchar("resource_id", { length: 64 }).notNull(),
    changes: text("changes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    adminIdx: index("audit_admin_idx").on(table.adminId),
    resourceIdx: index("audit_resource_idx").on(table.resourceType, table.resourceId),
  })
);

export const exchangeRates = mysqlTable(
  "exchange_rates",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    fromCurrency: varchar("from_currency", { length: 3 }).notNull(),
    toCurrency: varchar("to_currency", { length: 3 }).notNull(),
    rate: decimal("rate", { precision: 20, scale: 8 }).notNull(),
    source: varchar("source", { length: 50 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    pairIdx: unique("exchange_rate_pair_unique").on(table.fromCurrency, table.toCurrency),
  })
);

// ============================================================================
// RELATIONS
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  devices: many(devices),
  kycProfiles: many(kycProfiles),
  accounts: many(accounts),
  payouts: many(payouts),
  cardTokens: many(cardTokens),
}));

export const companiesRelations = relations(companies, ({ many }) => ({
  accounts: many(accounts),
  invoices: many(invoices),
  payouts: many(payouts),
  subscriptions: many(subscriptions),
}));

export const accountsRelations = relations(accounts, ({ many }) => ({
  payments: many(payments),
  ledgerEntries: many(ledgerEntries),
}));

export const paymentsRelations = relations(payments, ({ many }) => ({
  ledgerEntries: many(ledgerEntries),
  batchItems: many(settlementBatchItems),
}));

// ============================================================================
// TYPES
// ============================================================================

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Account = typeof accounts.$inferSelect;
export type InsertAccount = typeof accounts.$inferInsert;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

export type Company = typeof companies.$inferSelect;
export type InsertCompany = typeof companies.$inferInsert;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

export type Payout = typeof payouts.$inferSelect;
export type InsertPayout = typeof payouts.$inferInsert;

export type SettlementBatch = typeof settlementBatches.$inferSelect;
export type InsertSettlementBatch = typeof settlementBatches.$inferInsert;

export type WebhookSubscription = typeof webhookSubscriptions.$inferSelect;
export type InsertWebhookSubscription = typeof webhookSubscriptions.$inferInsert;

export type AmlCase = typeof amlCases.$inferSelect;
export type InsertAmlCase = typeof amlCases.$inferInsert;

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { router, publicProcedure, protectedProcedure } from "./_core/trpc.js";
import * as db from "./db.js";

// ============================================================================
// SCHEMAS
// ============================================================================

const CreatePaymentSchema = z.object({
  fromAccountId: z.string(),
  toAccountId: z.string(),
  amount: z.string(),
  currency: z.string().length(3),
  type: z.enum(["P2P", "B2B", "B2C", "CARD", "CRYPTO", "OFFLINE"]),
  purpose: z.string().optional(),
  idempotencyKey: z.string(),
});

const CreateInvoiceSchema = z.object({
  sellerCompanyId: z.string(),
  buyerCompanyId: z.string(),
  amount: z.string(),
  currency: z.string().length(3),
  dueDate: z.date(),
});

const CreatePayoutSchema = z.object({
  companyId: z.string(),
  userId: z.string(),
  amount: z.string(),
  currency: z.string().length(3),
  scheduledAt: z.date().optional(),
});

// ============================================================================
// PAYMENT ROUTER
// ============================================================================

const paymentRouter = router({
  create: publicProcedure.input(CreatePaymentSchema).mutation(async ({ input }) => {
    try {
      // Check idempotency
      const existing = await db.checkIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return existing;
      }

      // Create payment
      const payment = await db.createPayment({
        id: nanoid(),
        idempotencyKey: input.idempotencyKey,
        fromAccountId: input.fromAccountId,
        toAccountId: input.toAccountId,
        amount: input.amount,
        currency: input.currency,
        type: input.type,
        state: "PENDING",
        purpose: input.purpose,
      });

      if (!payment) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create payment" });
      }

      // Create ledger entries (double-entry bookkeeping)
      await db.createLedgerEntry({
        id: nanoid(),
        paymentId: payment.id,
        accountId: input.fromAccountId,
        debit: input.amount,
        credit: "0",
        currency: input.currency,
      });

      await db.createLedgerEntry({
        id: nanoid(),
        paymentId: payment.id,
        accountId: input.toAccountId,
        debit: "0",
        credit: input.amount,
        currency: input.currency,
      });

      // Update payment state to CLEARED (ICE module - instant clear)
      const cleared = await db.updatePaymentStatus(payment.id, "CLEARED");

      return cleared;
    } catch (error) {
      console.error("[Payment] Error creating payment:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create payment",
      });
    }
  }),

  get: publicProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
    const payment = await db.getPaymentById(input.id);
    if (!payment) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payment not found" });
    }
    return payment;
  }),

  getHistory: publicProcedure
    .input(z.object({ accountId: z.string(), limit: z.number().default(50) }))
    .query(async ({ input }) => {
      // TODO: Implement query with limit
      return [];
    }),
});

// ============================================================================
// INVOICE ROUTER
// ============================================================================

const invoiceRouter = router({
  create: publicProcedure.input(CreateInvoiceSchema).mutation(async ({ input }) => {
    const invoice = await db.createInvoice({
      id: nanoid(),
      sellerCompanyId: input.sellerCompanyId,
      buyerCompanyId: input.buyerCompanyId,
      amount: input.amount,
      currency: input.currency,
      dueDate: input.dueDate,
      status: "DRAFT",
    });

    if (!invoice) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create invoice" });
    }

    return invoice;
  }),

  get: publicProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
    const invoice = await db.getInvoiceById(input.id);
    if (!invoice) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found" });
    }
    return invoice;
  }),
});

// ============================================================================
// PAYOUT ROUTER
// ============================================================================

const payoutRouter = router({
  create: publicProcedure.input(CreatePayoutSchema).mutation(async ({ input }) => {
    const payout = await db.createPayout({
      id: nanoid(),
      companyId: input.companyId,
      userId: input.userId,
      amount: input.amount,
      currency: input.currency,
      state: "PENDING",
      scheduledAt: input.scheduledAt,
    });

    if (!payout) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create payout" });
    }

    return payout;
  }),

  get: publicProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
    const payout = await db.getPayoutById(input.id);
    if (!payout) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Payout not found" });
    }
    return payout;
  }),
});

// ============================================================================
// ACCOUNT ROUTER
// ============================================================================

const accountRouter = router({
  get: publicProcedure.input(z.object({ id: z.string() })).query(async ({ input }) => {
    const account = await db.getAccountById(input.id);
    if (!account) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
    }
    return account;
  }),
  getByOwner: publicProcedure.input(z.object({ ownerId: z.string() })).query(async ({ input }) => {
    const accounts = await db.getAccountsByUserId(input.ownerId);
    return accounts;
  }),
});

// ============================================================================
// HEALTH ROUTER
// ============================================================================

const healthRouter = router({
  check: publicProcedure.query(async () => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
    };
  }),
});

// ============================================================================
// ANALYTICS ROUTER
// ============================================================================

const AnalyticsFiltersSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  status: z.enum(["PENDING", "CLEARED", "FAILED", "REVERSED"]).optional(),
  type: z.enum(["P2P", "B2B", "B2C", "CARD", "CRYPTO", "OFFLINE"]).optional(),
  minAmount: z.string().optional(),
  maxAmount: z.string().optional(),
  currency: z.string().length(3).optional(),
  accountId: z.string().optional(),
  sortBy: z.enum(["date", "amount", "status"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

const analyticsRouter = router({
  getTransactionStats: publicProcedure
    .input(AnalyticsFiltersSchema)
    .query(async ({ input }) => {
      try {
        const payments = await db.getPaymentsByAccountId(input.accountId || "", 1000);

        // Filter payments
        let filtered = payments;
        if (input.startDate) {
          filtered = filtered.filter((p) => new Date(p.createdAt) >= input.startDate!);
        }
        if (input.endDate) {
          filtered = filtered.filter((p) => new Date(p.createdAt) <= input.endDate!);
        }
        if (input.status) {
          filtered = filtered.filter((p) => p.state === input.status);
        }
        if (input.type) {
          filtered = filtered.filter((p) => p.type === input.type);
        }
        if (input.currency) {
          filtered = filtered.filter((p) => p.currency === input.currency);
        }

        // Calculate statistics
        const totalCount = filtered.length;
        const totalAmount = filtered.reduce((sum, p) => sum + parseFloat(p.amount), 0);
        const clearedCount = filtered.filter((p) => p.state === "CLEARED").length;
        const failedCount = filtered.filter((p) => p.state === "FAILED").length;
        const successRate = totalCount > 0 ? (clearedCount / totalCount) * 100 : 0;
        const avgAmount = totalCount > 0 ? totalAmount / totalCount : 0;

        // Group by status
        const byStatus = {
          PENDING: filtered.filter((p) => p.state === "PENDING").length,
          CLEARED: clearedCount,
          FAILED: failedCount,
          REVERSED: filtered.filter((p) => p.state === "REVERSED").length,
        };

        // Group by type
        const byType = {
          P2P: filtered.filter((p) => p.type === "P2P").length,
          B2B: filtered.filter((p) => p.type === "B2B").length,
          B2C: filtered.filter((p) => p.type === "B2C").length,
          CARD: filtered.filter((p) => p.type === "CARD").length,
          CRYPTO: filtered.filter((p) => p.type === "CRYPTO").length,
          OFFLINE: filtered.filter((p) => p.type === "OFFLINE").length,
        };

        return {
          totalCount,
          totalAmount: totalAmount.toString(),
          clearedCount,
          failedCount,
          successRate: successRate.toFixed(2),
          avgAmount: avgAmount.toFixed(8),
          byStatus,
          byType,
        };
      } catch (error) {
        console.error("[Analytics] Error getting stats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get transaction statistics",
        });
      }
    }),

  getTransactionList: publicProcedure
    .input(AnalyticsFiltersSchema)
    .query(async ({ input }) => {
      try {
        const payments = await db.getPaymentsByAccountId(input.accountId || "", 1000);

        // Filter payments
        let filtered = payments;
        if (input.startDate) {
          filtered = filtered.filter((p) => new Date(p.createdAt) >= input.startDate!);
        }
        if (input.endDate) {
          filtered = filtered.filter((p) => new Date(p.createdAt) <= input.endDate!);
        }
        if (input.status) {
          filtered = filtered.filter((p) => p.state === input.status);
        }
        if (input.type) {
          filtered = filtered.filter((p) => p.type === input.type);
        }
        if (input.currency) {
          filtered = filtered.filter((p) => p.currency === input.currency);
        }

        // Sort
        if (input.sortBy === "date") {
          filtered.sort((a, b) => {
            const aDate = new Date(a.createdAt).getTime();
            const bDate = new Date(b.createdAt).getTime();
            return input.sortOrder === "desc" ? bDate - aDate : aDate - bDate;
          });
        } else if (input.sortBy === "amount") {
          filtered.sort((a, b) => {
            const aAmount = parseFloat(a.amount);
            const bAmount = parseFloat(b.amount);
            return input.sortOrder === "desc" ? bAmount - aAmount : aAmount - bAmount;
          });
        } else if (input.sortBy === "status") {
          filtered.sort((a, b) => {
            return input.sortOrder === "desc" ? b.state.localeCompare(a.state) : a.state.localeCompare(b.state);
          });
        }

        // Paginate
        const total = filtered.length;
        const items = filtered.slice(input.offset, input.offset + input.limit);

        return {
          items,
          total,
          limit: input.limit,
          offset: input.offset,
          hasMore: input.offset + input.limit < total,
        };
      } catch (error) {
        console.error("[Analytics] Error getting list:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get transaction list",
        });
      }
    }),
});

// ============================================================================
// APP ROUTER
// ============================================================================

export const appRouter = router({
  health: healthRouter,
  payment: paymentRouter,
  invoice: invoiceRouter,
  payout: payoutRouter,
  account: accountRouter,
  analytics: analyticsRouter,
});

export type AppRouter = typeof appRouter;

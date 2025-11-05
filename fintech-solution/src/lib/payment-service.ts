// Payment Service - Центральный сервис для работы с платежами
// Объединяет ICE Engine, Router, Ledger

import { v4 as uuidv4 } from 'uuid';
import { ICEEngine } from './ice-engine';
import { PaymentRouter } from './router';
import type {
  Payment,
  PaymentCreateRequest,
  Account,
  LedgerEntry,
  Invoice,
  Payout,
  SettlementBatch,
} from '@/types/domain';
import { InvoiceStatus, BatchState, Currency, AccountStatus, PaymentState } from '@/types/domain';

export class PaymentService {
  private iceEngine: ICEEngine;
  private router: PaymentRouter;
  
  // In-memory хранилища (в реальности - база данных)
  private payments: Map<string, Payment> = new Map();
  private accounts: Map<string, Account> = new Map();
  private idempotencyKeys: Map<string, string> = new Map(); // key -> payment_id
  private invoices: Map<string, Invoice> = new Map();
  private payouts: Map<string, Payout> = new Map();
  private settlementBatches: Map<string, SettlementBatch> = new Map();

  constructor() {
    this.iceEngine = new ICEEngine();
    this.router = new PaymentRouter();
    this.initializeMockAccounts();
  }

  /**
   * Создание платежа с идемпотентностью
   */
  async createPayment(
    request: PaymentCreateRequest,
    idempotencyKey: string
  ): Promise<{ payment: Payment; entries: LedgerEntry[] }> {
    // Проверка идемпотентности
    if (this.idempotencyKeys.has(idempotencyKey)) {
      const existingPaymentId = this.idempotencyKeys.get(idempotencyKey)!;
      const payment = this.payments.get(existingPaymentId)!;
      const entries = this.iceEngine['ledger'].getPaymentEntries(existingPaymentId);
      return { payment, entries };
    }

    // Получаем аккаунты
    const fromAccount = this.accounts.get(request.from_account);
    const toAccount = this.accounts.get(request.to_account);

    if (!fromAccount || !toAccount) {
      throw new Error('NOT_FOUND: Account not found');
    }

    // Обработка через ICE Engine
    const result = await this.iceEngine.processPayment(
      request,
      fromAccount,
      toAccount,
      idempotencyKey
    );

    // Сохраняем платеж
    this.payments.set(result.payment.payment_id, result.payment);
    this.idempotencyKeys.set(idempotencyKey, result.payment.payment_id);

    // Обновляем балансы аккаунтов
    if (result.payment.state === PaymentState.CLEARED) {
      this.updateAccountBalance(fromAccount, result.entries);
      this.updateAccountBalance(toAccount, result.entries);
    }

    return result;
  }

  /**
   * Получение платежа по ID
   */
  getPayment(payment_id: string): Payment | undefined {
    return this.payments.get(payment_id);
  }

  /**
   * Получение всех платежей аккаунта
   */
  getAccountPayments(account_id: string): Payment[] {
    return Array.from(this.payments.values()).filter(
      p => p.from_account === account_id || p.to_account === account_id
    );
  }

  /**
   * Создание invoice
   */
  createInvoice(params: {
    seller_company_id: string;
    buyer_company_id: string;
    amount: string;
    currency: any;
    due_date?: string;
    description?: string;
  }): Invoice {
    const invoice: Invoice = {
      invoice_id: uuidv4(),
      seller_company_id: params.seller_company_id,
      buyer_company_id: params.buyer_company_id,
      amount: params.amount,
      currency: params.currency,
      status: InvoiceStatus.CREATED,
      due_date: params.due_date,
      description: params.description,
      created_at: new Date().toISOString(),
    };

    this.invoices.set(invoice.invoice_id, invoice);
    return invoice;
  }

  /**
   * Создание выплаты B2C
   */
  async createPayout(params: {
    company_account: string;
    user_id: string;
    amount: string;
    currency: any;
    reference?: string;
  }): Promise<Payout> {
    // Создаем платеж через ICE Engine
    const userAccount = Array.from(this.accounts.values()).find(
      a => a.owner_id === params.user_id && a.currency === params.currency
    );

    if (!userAccount) {
      throw new Error('NOT_FOUND: User account not found');
    }

    const payment = await this.createPayment(
      {
        from_account: params.company_account,
        to_account: userAccount.account_id,
        amount: params.amount,
        currency: params.currency,
      },
      uuidv4()
    );

    const payout: Payout = {
      payout_id: payment.payment.payment_id,
      company_id: params.company_account,
      user_id: params.user_id,
      amount: params.amount,
      currency: params.currency,
      state: payment.payment.state,
      reference: params.reference,
      created_at: payment.payment.created_at,
      cleared_at: payment.payment.cleared_at,
    };

    this.payouts.set(payout.payout_id, payout);
    return payout;
  }

  /**
   * Создание batch для settlement
   */
  createSettlementBatch(params: {
    channel: 'RTGS' | 'ACH' | 'SWIFT' | 'H2H';
    currency: any;
    items: Payment[];
  }): SettlementBatch {
    const totalAmount = params.items.reduce(
      (sum, p) => sum + parseFloat(p.amount),
      0
    );

    const batch: SettlementBatch = {
      batch_id: uuidv4(),
      channel: params.channel,
      currency: params.currency,
      state: BatchState.FORMED,
      total_amount: totalAmount.toFixed(2),
      items_count: params.items.length,
      created_at: new Date().toISOString(),
    };

    this.settlementBatches.set(batch.batch_id, batch);
    return batch;
  }

  /**
   * Получение аккаунта
   */
  getAccount(account_id: string): Account | undefined {
    return this.accounts.get(account_id);
  }

  /**
   * Получение всех аккаунтов владельца
   */
  getOwnerAccounts(owner_id: string): Account[] {
    return Array.from(this.accounts.values()).filter(
      a => a.owner_id === owner_id
    );
  }

  /**
   * Обновление баланса аккаунта после проводки
   */
  private updateAccountBalance(account: Account, entries: LedgerEntry[]): void {
    const accountEntry = entries.find(e => e.account_id === account.account_id);
    if (accountEntry) {
      account.available = accountEntry.balance_after;
      account.updated_at = new Date().toISOString();
    }
  }

  /**
   * Инициализация тестовых аккаунтов
   */
  private initializeMockAccounts(): void {
    // Физлицо 1
    const user1KZT: Account = {
      account_id: 'acc_user1_kzt',
      owner_type: 'USER',
      owner_id: 'user_1',
      currency: Currency.KZT,
      available: '500000.00',
      reserved: '0.00',
      status: AccountStatus.ACTIVE,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Физлицо 2
    const user2KZT: Account = {
      account_id: 'acc_user2_kzt',
      owner_type: 'USER',
      owner_id: 'user_2',
      currency: Currency.KZT,
      available: '300000.00',
      reserved: '0.00',
      status: AccountStatus.ACTIVE,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Компания 1
    const company1KZT: Account = {
      account_id: 'acc_company1_kzt',
      owner_type: 'COMPANY',
      owner_id: 'company_1',
      currency: Currency.KZT,
      available: '5000000.00',
      reserved: '0.00',
      status: AccountStatus.ACTIVE,
      daily_limit: '10000000.00',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.accounts.set(user1KZT.account_id, user1KZT);
    this.accounts.set(user2KZT.account_id, user2KZT);
    this.accounts.set(company1KZT.account_id, company1KZT);
  }

  /**
   * Создать аккаунт
   */
  createAccount(params: {
    owner_type: 'USER' | 'COMPANY';
    owner_id: string;
    currency: any;
    initial_balance?: string;
  }): Account {
    const account: Account = {
      account_id: uuidv4(),
      owner_type: params.owner_type,
      owner_id: params.owner_id,
      currency: params.currency,
      available: params.initial_balance || '0.00',
      reserved: '0.00',
      status: AccountStatus.ACTIVE,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.accounts.set(account.account_id, account);
    return account;
  }
}

// Singleton instance
export const paymentService = new PaymentService();

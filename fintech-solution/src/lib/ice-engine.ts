// ICE Engine (Instant Clearing Engine) - ядро мгновенных проводок
// Согласно ТЗ: p95 ≤ 300мс, онлайн AML ≤ 100мс

import { v4 as uuidv4 } from 'uuid';
import type {
  Payment,
  PaymentCreateRequest,
  Account,
  AMLCheckResult,
  DoubleEntryResult,
  LedgerEntry,
  LedgerEntryType,
} from '@/types/domain';
import { PaymentState, PaymentType, AMLDecision } from '@/types/domain';
import { AML_RULES, SYSTEM_LIMITS } from './constants';
import { DoubleEntryLedger } from './ledger';
import { AMLEngine } from './aml-engine';
import { FraudDetector } from './fraud-detector';

export class ICEEngine {
  private ledger: DoubleEntryLedger;
  private amlEngine: AMLEngine;
  private fraudDetector: FraudDetector;

  constructor() {
    this.ledger = new DoubleEntryLedger();
    this.amlEngine = new AMLEngine();
    this.fraudDetector = new FraudDetector();
  }

  /**
   * Обработка платежа с мгновенным клирингом
   * Реализует полный цикл: валидация → AML → Fraud → DoubleEntry → CLEARED
   */
  async processPayment(
    request: PaymentCreateRequest,
    fromAccount: Account,
    toAccount: Account,
    idempotencyKey: string
  ): Promise<{ payment: Payment; entries: LedgerEntry[] }> {
    const startTime = Date.now();

    // 1. Валидация базовых параметров
    this.validatePaymentRequest(request, fromAccount);

    // 2. Проверка достаточности средств
    const amount = parseFloat(request.amount);
    const available = parseFloat(fromAccount.available);
    
    if (available < amount) {
      throw new Error('INSUFFICIENT_FUNDS');
    }

    // 3. AML проверка (должна быть ≤ 100мс согласно ТЗ)
    const amlStart = Date.now();
    const amlResult = await this.amlEngine.checkPayment({
      from_account: fromAccount,
      to_account: toAccount,
      amount: request.amount,
      currency: request.currency,
    });
    const amlTime = Date.now() - amlStart;

    if (amlTime > SYSTEM_LIMITS.AML_CHECK_MAX_TIME_MS) {
      console.warn(`AML check took ${amlTime}ms, exceeds SLA of ${SYSTEM_LIMITS.AML_CHECK_MAX_TIME_MS}ms`);
    }

    if (amlResult.decision === 'DENY') {
      throw new Error('AML_FLAG');
    }

    // 4. Fraud проверка
    const fraudResult = await this.fraudDetector.checkPayment({
      from_account: fromAccount,
      to_account: toAccount,
      amount: request.amount,
    });

    if (fraudResult.decision === 'DENY') {
      throw new Error('FRAUD_DETECTED');
    }

    // 5. Создание платежа
    const payment: Payment = {
      payment_id: uuidv4(),
      from_account: request.from_account,
      to_account: request.to_account,
      amount: request.amount,
      currency: request.currency,
      type: this.determinePaymentType(fromAccount, toAccount),
      state: amlResult.decision === AMLDecision.REVIEW ? PaymentState.REVIEW : PaymentState.PENDING,
      purpose: request.purpose,
      metadata: request.metadata,
      idempotency_key: idempotencyKey,
      created_at: new Date().toISOString(),
      aml_check_passed: true,
      fraud_score: fraudResult.score,
    };

    // 6. Если требуется ревью - не проводим сразу
    if (amlResult.decision === AMLDecision.REVIEW) {
      return { payment, entries: [] };
    }

    // 7. Двойная запись (DEBIT + CREDIT)
    const ledgerResult = this.ledger.createDoubleEntry({
      payment_id: payment.payment_id,
      from_account_id: fromAccount.account_id,
      to_account_id: toAccount.account_id,
      amount: request.amount,
      currency: request.currency,
    });

    if (!ledgerResult.success) {
      payment.state = PaymentState.FAILED;
      payment.failure_reason = ledgerResult.error;
      throw new Error(ledgerResult.error || 'LEDGER_ERROR');
    }

    // 8. Обновление статуса платежа
    payment.state = PaymentState.CLEARED;
    payment.cleared_at = new Date().toISOString();

    // 9. Проверка SLA (p95 ≤ 300мс)
    const totalTime = Date.now() - startTime;
    if (totalTime > SYSTEM_LIMITS.MAX_PROCESSING_TIME_MS) {
      console.warn(`Payment processing took ${totalTime}ms, exceeds p95 SLA of ${SYSTEM_LIMITS.MAX_PROCESSING_TIME_MS}ms`);
    }

    return {
      payment,
      entries: ledgerResult.entries,
    };
  }

  private validatePaymentRequest(request: PaymentCreateRequest, fromAccount: Account): void {
    if (!request.amount || parseFloat(request.amount) <= 0) {
      throw new Error('VALIDATION_ERROR: Invalid amount');
    }

    if (request.currency !== fromAccount.currency) {
      throw new Error('VALIDATION_ERROR: Currency mismatch');
    }

    if (fromAccount.status !== 'ACTIVE') {
      throw new Error('FORBIDDEN: Account not active');
    }
  }

  private determinePaymentType(fromAccount: Account, toAccount: Account): PaymentType {
    if (fromAccount.owner_type === 'USER' && toAccount.owner_type === 'USER') {
      return PaymentType.P2P;
    }
    if (fromAccount.owner_type === 'COMPANY' && toAccount.owner_type === 'COMPANY') {
      return PaymentType.B2B;
    }
    if (fromAccount.owner_type === 'COMPANY' && toAccount.owner_type === 'USER') {
      return PaymentType.B2C;
    }
    return PaymentType.B2B; // Default
  }
}

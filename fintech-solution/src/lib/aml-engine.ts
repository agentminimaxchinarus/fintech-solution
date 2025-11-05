// AML Engine - Anti-Money Laundering
// Онлайн проверки ≤ 100мс согласно ТЗ

import type { Account, AMLCheckResult } from '@/types/domain';
import { AMLDecision } from '@/types/domain';
import { AML_RULES, SANCTIONS_LIST } from './constants';

interface PaymentCheckParams {
  from_account: Account;
  to_account: Account;
  amount: string;
  currency: string;
}

export class AMLEngine {
  private transactionHistory: Map<string, number[]> = new Map();
  private blacklist: Set<string> = new Set(['blacklisted_account_1']);

  /**
   * Проверка платежа на соответствие AML правилам
   * Должна выполняться ≤ 100мс
   */
  async checkPayment(params: PaymentCheckParams): Promise<AMLCheckResult> {
    const startTime = Date.now();
    const rulesTriggered: string[] = [];
    let riskScore = 0;

    const { from_account, to_account, amount } = params;
    const amountNum = parseFloat(amount);

    // 1. Проверка черного списка
    if (
      this.blacklist.has(from_account.account_id) ||
      this.blacklist.has(to_account.account_id)
    ) {
      rulesTriggered.push('BLACKLIST');
      riskScore += AML_RULES.BLACKLIST_SCORE;
    }

    // 2. Проверка крупной транзакции
    if (amountNum >= parseFloat(AML_RULES.LARGE_TRANSACTION_THRESHOLD)) {
      rulesTriggered.push('LARGE_TRANSACTION');
      riskScore += AML_RULES.LARGE_TRANSACTION_SCORE;
    }

    // 3. Проверка velocity (частота транзакций)
    const velocity = this.checkVelocity(from_account.account_id);
    if (velocity >= AML_RULES.HIGH_VELOCITY_THRESHOLD) {
      rulesTriggered.push('HIGH_VELOCITY');
      riskScore += AML_RULES.HIGH_VELOCITY_SCORE;
    }

    // 4. Проверка нового контрагента
    if (this.isNewCounterparty(from_account.account_id, to_account.account_id)) {
      rulesTriggered.push('NEW_COUNTERPARTY');
      riskScore += AML_RULES.NEW_COUNTERPARTY_SCORE;
    }

    // 5. Проверка risk tier отправителя (опущено для упрощения, в реальности через owner)

    // 6. Проверка санкционных списков (упрощенная)
    // В реальности - проверка по базам OFAC, UN, EU и т.д.
    const isSanctioned = this.checkSanctions(from_account, to_account);
    if (isSanctioned) {
      rulesTriggered.push('SANCTIONS_LIST');
      riskScore += 100;
    }

    // Регистрируем транзакцию для velocity tracking
    this.recordTransaction(from_account.account_id);

    // Определяем решение на основе risk score
    let decision: AMLDecision;
    if (riskScore >= AML_RULES.THRESHOLD_REVIEW) {
      decision = AMLDecision.DENY;
    } else if (riskScore >= AML_RULES.THRESHOLD_ALLOW) {
      decision = AMLDecision.REVIEW;
    } else {
      decision = AMLDecision.ALLOW;
    }

    const processingTime = Date.now() - startTime;

    return {
      decision,
      risk_score: riskScore,
      rules_triggered: rulesTriggered,
      processing_time_ms: processingTime,
    };
  }

  /**
   * Проверка velocity - сколько транзакций за последний час
   */
  private checkVelocity(account_id: string): number {
    const transactions = this.transactionHistory.get(account_id) || [];
    const oneHourAgo = Date.now() - 3600000;
    
    return transactions.filter(ts => ts > oneHourAgo).length;
  }

  /**
   * Проверка - новый ли контрагент
   */
  private isNewCounterparty(from_account_id: string, to_account_id: string): boolean {
    // В реальности - проверка по истории транзакций
    // Для демо - случайная проверка
    return Math.random() > 0.7;
  }

  /**
   * Проверка санкционных списков
   */
  private checkSanctions(from_account: Account, to_account: Account): boolean {
    // В реальности - проверка по внешним API (OFAC, UN, etc)
    // Для демо - упрощенная проверка
    return false;
  }

  /**
   * Регистрация транзакции для tracking
   */
  private recordTransaction(account_id: string): void {
    const transactions = this.transactionHistory.get(account_id) || [];
    transactions.push(Date.now());
    
    // Храним только последние 100 транзакций
    if (transactions.length > 100) {
      transactions.shift();
    }
    
    this.transactionHistory.set(account_id, transactions);
  }

  /**
   * Добавить в черный список
   */
  addToBlacklist(account_id: string): void {
    this.blacklist.add(account_id);
  }

  /**
   * Удалить из черного списка
   */
  removeFromBlacklist(account_id: string): void {
    this.blacklist.delete(account_id);
  }
}

// Ledger Service - Двойная запись (Double Entry Bookkeeping)
// Реализует ACID транзакции с DEBIT/CREDIT записями

import { v4 as uuidv4 } from 'uuid';
import type {
  LedgerEntry,
  Currency,
  DoubleEntryResult,
} from '@/types/domain';
import { LedgerEntryType } from '@/types/domain';

export class DoubleEntryLedger {
  private entries: Map<string, LedgerEntry[]> = new Map();

  /**
   * Создание двойной записи (DEBIT + CREDIT)
   * Принцип: каждая транзакция создает 2 записи с противоположными типами
   * DEBIT (дебет) - списание со счета отправителя
   * CREDIT (кредит) - зачисление на счет получателя
   */
  createDoubleEntry(params: {
    payment_id: string;
    from_account_id: string;
    to_account_id: string;
    amount: string;
    currency: Currency;
  }): DoubleEntryResult {
    try {
      const { payment_id, from_account_id, to_account_id, amount, currency } = params;

      // Получаем текущие балансы
      const fromBalance = this.getAccountBalance(from_account_id, currency);
      const toBalance = this.getAccountBalance(to_account_id, currency);

      const amountNum = parseFloat(amount);

      // Проверка достаточности средств
      if (parseFloat(fromBalance) < amountNum) {
        return {
          entries: [],
          success: false,
          error: 'INSUFFICIENT_FUNDS',
        };
      }

      const timestamp = new Date().toISOString();

      // DEBIT запись (списание)
      const debitEntry: LedgerEntry = {
        entry_id: uuidv4(),
        account_id: from_account_id,
        payment_id,
        side: LedgerEntryType.DEBIT,
        amount,
        currency,
        balance_after: (parseFloat(fromBalance) - amountNum).toFixed(2),
        created_at: timestamp,
        metadata: {
          counterparty: to_account_id,
        },
      };

      // CREDIT запись (зачисление)
      const creditEntry: LedgerEntry = {
        entry_id: uuidv4(),
        account_id: to_account_id,
        payment_id,
        side: LedgerEntryType.CREDIT,
        amount,
        currency,
        balance_after: (parseFloat(toBalance) + amountNum).toFixed(2),
        created_at: timestamp,
        metadata: {
          counterparty: from_account_id,
        },
      };

      // Атомарная запись обеих entries
      this.appendEntry(debitEntry);
      this.appendEntry(creditEntry);

      return {
        entries: [debitEntry, creditEntry],
        success: true,
      };
    } catch (error) {
      return {
        entries: [],
        success: false,
        error: error instanceof Error ? error.message : 'UNKNOWN_ERROR',
      };
    }
  }

  /**
   * Получить баланс счета
   */
  private getAccountBalance(account_id: string, currency: Currency): string {
    const accountEntries = this.entries.get(account_id) || [];
    
    let balance = 0;
    for (const entry of accountEntries) {
      if (entry.currency !== currency) continue;
      
      const amount = parseFloat(entry.amount);
      if (entry.side === 'CREDIT') {
        balance += amount;
      } else {
        balance -= amount;
      }
    }

    return balance.toFixed(2);
  }

  /**
   * Добавить запись в ledger (append-only)
   */
  private appendEntry(entry: LedgerEntry): void {
    const accountEntries = this.entries.get(entry.account_id) || [];
    accountEntries.push(entry);
    this.entries.set(entry.account_id, accountEntries);
  }

  /**
   * Получить все записи по счету
   */
  getAccountEntries(account_id: string): LedgerEntry[] {
    return this.entries.get(account_id) || [];
  }

  /**
   * Получить записи по платежу
   */
  getPaymentEntries(payment_id: string): LedgerEntry[] {
    const allEntries: LedgerEntry[] = [];
    for (const entries of this.entries.values()) {
      allEntries.push(...entries.filter(e => e.payment_id === payment_id));
    }
    return allEntries;
  }

  /**
   * Сверка балансов (reconciliation)
   * Проверяет, что сумма всех DEBIT = сумма всех CREDIT
   */
  reconcile(): { balanced: boolean; debit_total: string; credit_total: string } {
    let debitTotal = 0;
    let creditTotal = 0;

    for (const entries of this.entries.values()) {
      for (const entry of entries) {
        const amount = parseFloat(entry.amount);
        if (entry.side === 'DEBIT') {
          debitTotal += amount;
        } else {
          creditTotal += amount;
        }
      }
    }

    return {
      balanced: Math.abs(debitTotal - creditTotal) < 0.01, // Допуск на округление
      debit_total: debitTotal.toFixed(2),
      credit_total: creditTotal.toFixed(2),
    };
  }
}

// Fraud Detector - Обнаружение мошенничества
// Анализ паттернов поведения и аномалий

import type { Account } from '@/types/domain';
import { AMLDecision, AccountStatus } from '@/types/domain';

interface FraudCheckParams {
  from_account: Account;
  to_account: Account;
  amount: string;
}

interface FraudCheckResult {
  decision: AMLDecision;
  score: number;
  indicators: string[];
}

export class FraudDetector {
  private deviceFingerprints: Map<string, string[]> = new Map();
  private ipHistory: Map<string, string[]> = new Map();
  
  /**
   * Проверка платежа на признаки мошенничества
   */
  async checkPayment(params: FraudCheckParams): Promise<FraudCheckResult> {
    const indicators: string[] = [];
    let score = 0;

    const { from_account, to_account, amount } = params;
    const amountNum = parseFloat(amount);

    // 1. Проверка на необычно крупную сумму для аккаунта
    if (this.isUnusualAmount(from_account, amountNum)) {
      indicators.push('UNUSUAL_AMOUNT');
      score += 30;
    }

    // 2. Проверка на частые смены получателей
    if (this.hasFrequentRecipientChanges(from_account.account_id)) {
      indicators.push('FREQUENT_RECIPIENT_CHANGES');
      score += 20;
    }

    // 3. Проверка на структурирование (множество транзакций чуть ниже порога)
    // Например, много транзакций по 999,999 при пороге 1,000,000
    if (this.detectsStructuring(from_account.account_id, amountNum)) {
      indicators.push('STRUCTURING');
      score += 40;
    }

    // 4. Проверка на подозрительное время (ночные транзакции)
    const hour = new Date().getHours();
    if (hour >= 2 && hour <= 5) {
      indicators.push('UNUSUAL_TIME');
      score += 15;
    }

    // 5. Проверка скорости транзакций (слишком быстро)
    if (this.isTooFastSequence(from_account.account_id)) {
      indicators.push('TOO_FAST_SEQUENCE');
      score += 25;
    }

    // 6. Проверка на circle money flow (A→B→C→A)
    if (this.detectsCircularFlow(from_account.account_id, to_account.account_id)) {
      indicators.push('CIRCULAR_FLOW');
      score += 35;
    }

    // 7. Проверка на suspended получателя
    if (to_account.status === AccountStatus.SUSPENDED) {
      indicators.push('HIGH_RISK_RECIPIENT');
      score += 50;
    }

    // 8. Проверка на множественные устройства
    if (this.hasMultipleDevices(from_account.owner_id)) {
      indicators.push('MULTIPLE_DEVICES');
      score += 10;
    }

    // Определяем решение
    let decision: AMLDecision;
    if (score >= 70) {
      decision = AMLDecision.DENY;
    } else if (score >= 40) {
      decision = AMLDecision.REVIEW;
    } else {
      decision = AMLDecision.ALLOW;
    }

    return {
      decision,
      score,
      indicators,
    };
  }

  /**
   * Проверка необычной суммы
   */
  private isUnusualAmount(account: Account, amount: number): boolean {
    // В реальности - сравнение со статистикой аккаунта
    // Для демо - простая проверка
    const avgAmount = parseFloat(account.available) * 0.5;
    return amount > avgAmount * 3;
  }

  /**
   * Проверка частых смен получателей
   */
  private hasFrequentRecipientChanges(account_id: string): boolean {
    // В реальности - анализ истории
    return Math.random() > 0.8;
  }

  /**
   * Обнаружение структурирования
   * Множество транзакций чуть ниже reporting threshold
   */
  private detectsStructuring(account_id: string, amount: number): boolean {
    const threshold = 1000000; // 1M
    const margin = 50000; // 50K
    
    // Если сумма чуть ниже порога - подозрительно
    return amount > (threshold - margin) && amount < threshold;
  }

  /**
   * Проверка слишком быстрой последовательности транзакций
   */
  private isTooFastSequence(account_id: string): boolean {
    // В реальности - проверка временных меток
    return Math.random() > 0.9;
  }

  /**
   * Обнаружение круговых потоков денег
   */
  private detectsCircularFlow(from_id: string, to_id: string): boolean {
    // В реальности - graph analysis
    return Math.random() > 0.95;
  }

  /**
   * Проверка множественных устройств
   */
  private hasMultipleDevices(owner_id: string): boolean {
    const devices = this.deviceFingerprints.get(owner_id) || [];
    return devices.length > 3;
  }

  /**
   * Регистрация устройства
   */
  registerDevice(owner_id: string, deviceFingerprint: string): void {
    const devices = this.deviceFingerprints.get(owner_id) || [];
    if (!devices.includes(deviceFingerprint)) {
      devices.push(deviceFingerprint);
      this.deviceFingerprints.set(owner_id, devices);
    }
  }

  /**
   * Регистрация IP адреса
   */
  registerIP(owner_id: string, ipAddress: string): void {
    const ips = this.ipHistory.get(owner_id) || [];
    if (!ips.includes(ipAddress)) {
      ips.push(ipAddress);
      // Храним только последние 10 IP
      if (ips.length > 10) {
        ips.shift();
      }
      this.ipHistory.set(owner_id, ips);
    }
  }
}

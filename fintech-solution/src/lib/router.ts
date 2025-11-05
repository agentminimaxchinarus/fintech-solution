// Multi-Bank Router - Маршрутизация платежей
// Выбор оптимального канала по SLA/fee/лимитам согласно ТЗ

import type { Currency, RouteDecision } from '@/types/domain';
import { SETTLEMENT_CHANNELS, COMMISSION_RATES } from './constants';

interface RoutingParams {
  amount: string;
  currency: Currency;
  urgency: 'INSTANT' | 'NORMAL' | 'ECONOMY';
  destination_type: 'INTERNAL' | 'EXTERNAL';
}

export class PaymentRouter {
  /**
   * Выбор оптимального канала для платежа
   * Учитывает: SLA, комиссию, лимиты, время работы банка
   */
  selectRoute(params: RoutingParams): RouteDecision {
    const { amount, currency, urgency, destination_type } = params;
    const amountNum = parseFloat(amount);

    // Внутренние переводы всегда мгновенные
    if (destination_type === 'INTERNAL') {
      return {
        channel: 'INTERNAL',
        estimated_time: 'мгновенно',
        fee_amount: '0.00',
        sla_ms: 300, // p95 ≤ 300мс согласно ТЗ
      };
    }

    // Внешние переводы - выбираем канал
    const currentHour = new Date().getHours();
    const availableChannels: Array<{
      name: keyof typeof SETTLEMENT_CHANNELS;
      score: number;
    }> = [];

    // Оцениваем каждый канал
    for (const [channelName, channelConfig] of Object.entries(SETTLEMENT_CHANNELS)) {
      const channel = channelName as keyof typeof SETTLEMENT_CHANNELS;
      
      // Проверяем минимальную сумму
      if (amountNum < parseFloat(channelConfig.min_amount)) {
        continue;
      }

      // Проверяем время работы
      const isOpen = this.isChannelOpen(channelConfig.operating_hours, currentHour);
      if (!isOpen && urgency === 'INSTANT') {
        continue;
      }

      // Рассчитываем score на основе приоритетов
      let score = 0;
      
      // Приоритет 1: Urgency
      if (urgency === 'INSTANT') {
        score += (1000000 / channelConfig.sla_ms); // Чем меньше SLA, тем выше score
      } else if (urgency === 'ECONOMY') {
        score += (100 - channelConfig.fee_bps); // Чем меньше комиссия, тем выше score
      } else {
        // NORMAL - баланс между скоростью и комиссией
        score += (500000 / channelConfig.sla_ms) + (50 - channelConfig.fee_bps / 2);
      }

      availableChannels.push({ name: channel, score });
    }

    // Сортируем по score и выбираем лучший
    availableChannels.sort((a, b) => b.score - a.score);

    if (availableChannels.length === 0) {
      // Fallback на ACH если ничего не доступно
      const channel = SETTLEMENT_CHANNELS.ACH;
      return {
        channel: 'ACH',
        estimated_time: this.formatEstimatedTime(channel.sla_ms),
        fee_amount: this.calculateFee(amountNum, channel.fee_bps),
        sla_ms: channel.sla_ms,
      };
    }

    const selectedChannel = availableChannels[0].name;
    const channelConfig = SETTLEMENT_CHANNELS[selectedChannel];

    return {
      channel: selectedChannel,
      estimated_time: this.formatEstimatedTime(channelConfig.sla_ms),
      fee_amount: this.calculateFee(amountNum, channelConfig.fee_bps),
      sla_ms: channelConfig.sla_ms,
    };
  }

  /**
   * Проверка работает ли канал в текущее время
   */
  private isChannelOpen(
    operatingHours: { start: number; end: number },
    currentHour: number
  ): boolean {
    if (operatingHours.start === 0 && operatingHours.end === 24) {
      return true; // 24/7
    }
    
    return currentHour >= operatingHours.start && currentHour < operatingHours.end;
  }

  /**
   * Форматирование времени доставки
   */
  private formatEstimatedTime(sla_ms: number): string {
    const minutes = Math.floor(sla_ms / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} ${days === 1 ? 'день' : 'дня'}`;
    }
    if (hours > 0) {
      return `${hours} ${hours === 1 ? 'час' : 'часа'}`;
    }
    if (minutes > 0) {
      return `${minutes} ${minutes === 1 ? 'минута' : 'минут'}`;
    }
    return 'мгновенно';
  }

  /**
   * Расчет комиссии
   */
  private calculateFee(amount: number, fee_bps: number): string {
    const fee = (amount * fee_bps) / 10000;
    return fee.toFixed(2);
  }

  /**
   * Проверка доступности канала
   */
  isRouteAvailable(channel: keyof typeof SETTLEMENT_CHANNELS): boolean {
    const config = SETTLEMENT_CHANNELS[channel];
    const currentHour = new Date().getHours();
    return this.isChannelOpen(config.operating_hours, currentHour);
  }
}

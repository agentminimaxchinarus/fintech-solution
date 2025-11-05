import { clsx, ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CURRENCIES, EXCHANGE_RATES } from './constants';
import type { Currency } from '@/types/domain';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ============= MONEY UTILITIES =============

/**
 * Форматирование суммы с валютой
 */
export function formatMoney(amount: string | number, currency: Currency): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  const currencyInfo = CURRENCIES[currency];
  
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: currencyInfo.decimals,
    maximumFractionDigits: currencyInfo.decimals,
  }).format(numAmount);

  return `${formatted} ${currencyInfo.symbol}`;
}

/**
 * Форматирование только числа без валюты
 */
export function formatNumber(amount: string | number, decimals: number = 2): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numAmount);
}

/**
 * Конвертация валюты
 */
export function convertCurrency(
  amount: string | number,
  fromCurrency: Currency,
  toCurrency: Currency
): number {
  if (fromCurrency === toCurrency) {
    return typeof amount === 'string' ? parseFloat(amount) : amount;
  }

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  const rate = EXCHANGE_RATES[fromCurrency][toCurrency];
  
  return numAmount * rate;
}

/**
 * Парсинг money строки в число
 */
export function parseMoney(moneyString: string): number {
  const cleaned = moneyString.replace(/[^\d.-]/g, '');
  return parseFloat(cleaned) || 0;
}

/**
 * Валидация суммы
 */
export function isValidAmount(amount: string | number): boolean {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return !isNaN(num) && num > 0 && isFinite(num);
}

/**
 * Сравнение сумм
 */
export function compareAmounts(a: string | number, b: string | number): number {
  const numA = typeof a === 'string' ? parseFloat(a) : a;
  const numB = typeof b === 'string' ? parseFloat(b) : b;
  const diff = numA - numB;
  if (Math.abs(diff) < 0.01) return 0;
  return diff > 0 ? 1 : -1;
}

/**
 * Сложение денежных сумм
 */
export function addAmounts(...amounts: Array<string | number>): string {
  let sum = 0;
  for (const amount of amounts) {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    sum += num;
  }
  return sum.toFixed(2);
}

/**
 * Вычитание денежных сумм
 */
export function subtractAmounts(a: string | number, b: string | number): string {
  const numA = typeof a === 'string' ? parseFloat(a) : a;
  const numB = typeof b === 'string' ? parseFloat(b) : b;
  return (numA - numB).toFixed(2);
}

/**
 * Расчет процента
 */
export function calculatePercentage(amount: string | number, percentage: number): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  return (numAmount * percentage / 100).toFixed(2);
}

/**
 * Генерация идемпотентного ключа
 */
export function generateIdempotencyKey(): string {
  return `idem_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Генерация trace ID
 */
export function generateTraceId(): string {
  return `trace_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

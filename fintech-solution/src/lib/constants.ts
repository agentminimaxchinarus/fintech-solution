// Константы системы согласно ТЗ

export const SYSTEM_LIMITS = {
  // Лимиты производительности (ТЗ: p95 ≤ 300мс, p99 ≤ 700мс)
  MAX_PROCESSING_TIME_MS: 300,
  MAX_P99_TIME_MS: 700,
  TARGET_TPS: 2000,

  // AML лимиты
  AML_CHECK_MAX_TIME_MS: 100, // ТЗ: онлайн AML ≤ 100мс
  
  // Лимиты транзакций
  P2P_DAILY_LIMIT_KZT: '1000000', // 1M тенге
  P2P_SINGLE_LIMIT_KZT: '500000',  // 500K тенге
  B2B_DAILY_LIMIT_KZT: '10000000', // 10M тенге
  B2C_DAILY_LIMIT_KZT: '5000000',  // 5M тенге
  
  // Лимиты для физлиц по уровням KYC
  KYC_NONE_LIMIT: '50000',      // 50K тенге
  KYC_BASIC_LIMIT: '500000',    // 500K тенге
  KYC_FULL_LIMIT: '5000000',    // 5M тенге
  KYC_ENHANCED_LIMIT: '50000000', // 50M тенге
};

export const COMMISSION_RATES = {
  P2P: 0.0, // Без комиссии
  B2B_INTERNAL: 0.001, // 0.1%
  B2C: 0.005, // 0.5%
  CARD: 0.025, // 2.5%
  EXTERNAL_RTGS: 0.002, // 0.2%
  EXTERNAL_ACH: 0.0015, // 0.15%
  EXTERNAL_SWIFT: 0.003, // 0.3%
};

// AML правила (риск-скоры)
export const AML_RULES = {
  LARGE_TRANSACTION_THRESHOLD: '1000000', // 1M
  LARGE_TRANSACTION_SCORE: 30,
  
  HIGH_VELOCITY_THRESHOLD: 10, // транзакций в час
  HIGH_VELOCITY_SCORE: 40,
  
  NEW_COUNTERPARTY_SCORE: 10,
  CROSS_BORDER_SCORE: 20,
  HIGH_RISK_COUNTRY_SCORE: 50,
  
  BLACKLIST_SCORE: 100, // Автоматический DENY
  
  // Пороги принятия решений
  THRESHOLD_ALLOW: 30,
  THRESHOLD_REVIEW: 60,
  // > 60 = DENY
};

// Санкционные списки (упрощенная версия)
export const SANCTIONS_LIST = {
  COUNTRIES: ['KP', 'IR', 'SY'],
  BIN_PATTERNS: ['999999999999'], // Пример
};

// Каналы Settlement и их параметры
export const SETTLEMENT_CHANNELS = {
  RTGS: {
    name: 'RTGS (Real-Time Gross Settlement)',
    sla_ms: 300000, // 5 минут
    fee_bps: 20, // 0.2%
    min_amount: '100000',
    operating_hours: { start: 9, end: 18 }, // 09:00 - 18:00
  },
  ACH: {
    name: 'ACH (Automated Clearing House)',
    sla_ms: 86400000, // 1 день
    fee_bps: 15, // 0.15%
    min_amount: '1000',
    operating_hours: { start: 0, end: 24 }, // 24/7
  },
  SWIFT: {
    name: 'SWIFT',
    sla_ms: 172800000, // 2 дня
    fee_bps: 30, // 0.3%
    min_amount: '10000',
    operating_hours: { start: 0, end: 24 },
  },
  H2H: {
    name: 'Host-to-Host',
    sla_ms: 60000, // 1 минута
    fee_bps: 10, // 0.1%
    min_amount: '1000',
    operating_hours: { start: 0, end: 24 },
  },
};

// Валюты и их настройки
export const CURRENCIES = {
  KZT: { symbol: '₸', decimals: 2, name: 'Тенге' },
  USD: { symbol: '$', decimals: 2, name: 'Доллар США' },
  EUR: { symbol: '€', decimals: 2, name: 'Евро' },
  RUB: { symbol: '₽', decimals: 2, name: 'Рубль' },
};

// Курсы обмена (для демо, в реальности из внешнего API)
export const EXCHANGE_RATES: Record<string, Record<string, number>> = {
  KZT: { KZT: 1, USD: 0.0021, EUR: 0.0019, RUB: 0.19 },
  USD: { KZT: 476.0, USD: 1, EUR: 0.92, RUB: 91.0 },
  EUR: { KZT: 517.0, USD: 1.09, EUR: 1, RUB: 99.0 },
  RUB: { KZT: 5.23, USD: 0.011, EUR: 0.010, RUB: 1 },
};

// Webhook события
export const WEBHOOK_EVENTS = {
  PAYMENT_CLEARED: 'payment.cleared',
  PAYMENT_FAILED: 'payment.failed',
  INVOICE_PAID: 'invoice.paid',
  PAYOUT_CLEARED: 'payout.cleared',
  SETTLEMENT_SENT: 'settlement.sent',
  SETTLEMENT_CONFIRMED: 'settlement.confirmed',
};

// Коды ошибок API
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  AML_FLAG: 'AML_FLAG',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE: 'DUPLICATE',
  IDEMPOTENCY_VIOLATION: 'IDEMPOTENCY_VIOLATION',
  RATE_LIMIT: 'RATE_LIMIT',
  INTERNAL: 'INTERNAL',
  ROUTE_UNAVAILABLE: 'ROUTE_UNAVAILABLE',
  BANK_TIMEOUT: 'BANK_TIMEOUT',
};

// Retention policies (согласно ТЗ раздел 6.6)
export const RETENTION_POLICIES = {
  LEDGER_YEARS: 5,
  SECURITY_LOGS_YEARS: 3,
  ADMIN_AUDIT_YEARS: 7,
  WEBHOOKS_YEARS: 1,
  CLICK_LOG_YEARS: 3,
  KYC_KYB_YEARS: 7,
};

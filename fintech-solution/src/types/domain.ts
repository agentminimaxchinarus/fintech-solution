// Доменные типы платежной системы "Финтех Решение"
// Согласно ТЗ "Платежка" - Enterprise-Grade Payment Platform

// ============= ENUMS =============

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED'
}

export enum CompanyStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED'
}

export enum KYCLevel {
  NONE = 'NONE',
  BASIC = 'BASIC',
  FULL = 'FULL',
  ENHANCED = 'ENHANCED'
}

export enum KYBStatus {
  NONE = 'NONE',
  IN_PROGRESS = 'IN_PROGRESS',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export enum RiskTier {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum PaymentType {
  P2P = 'P2P',
  B2B = 'B2B',
  B2C = 'B2C',
  CARD = 'CARD',
  CRYPTO = 'CRYPTO',
  OFFLINE = 'OFFLINE'
}

export enum PaymentState {
  PENDING = 'PENDING',
  CLEARED = 'CLEARED',
  FAILED = 'FAILED',
  REVIEW = 'REVIEW'
}

export enum Currency {
  KZT = 'KZT',
  USD = 'USD',
  EUR = 'EUR',
  RUB = 'RUB'
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED'
}

export enum BatchState {
  FORMED = 'FORMED',
  SENT = 'SENT',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED'
}

export enum InvoiceStatus {
  CREATED = 'CREATED',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
  CANCELED = 'CANCELED',
  EXPIRED = 'EXPIRED'
}

export enum LedgerEntryType {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT'
}

export enum AMLDecision {
  ALLOW = 'ALLOW',
  REVIEW = 'REVIEW',
  DENY = 'DENY'
}

// ============= DOMAIN MODELS =============

export interface User {
  user_id: string;
  phone: string;
  email?: string;
  full_name: string;
  kyc_level: KYCLevel;
  risk_tier: RiskTier;
  status: UserStatus;
  mfa_enabled: boolean;
  biometric_enrolled: boolean;
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface Company {
  company_id: string;
  legal_name: string;
  bin_iin: string;
  jurisdiction: string;
  kyb_status: KYBStatus;
  risk_tier: RiskTier;
  status: CompanyStatus;
  contact_email: string;
  contact_phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Account {
  account_id: string;
  owner_type: 'USER' | 'COMPANY';
  owner_id: string;
  currency: Currency;
  available: string; // Decimal as string
  reserved: string; // Decimal as string
  status: AccountStatus;
  daily_limit?: string;
  monthly_limit?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  payment_id: string;
  from_account: string;
  to_account: string;
  amount: string;
  currency: Currency;
  type: PaymentType;
  state: PaymentState;
  purpose?: string;
  metadata?: Record<string, any>;
  idempotency_key: string;
  trace_id?: string;
  created_at: string;
  cleared_at?: string;
  failure_reason?: string;
  aml_check_passed?: boolean;
  fraud_score?: number;
}

export interface LedgerEntry {
  entry_id: string;
  account_id: string;
  payment_id: string;
  side: LedgerEntryType;
  amount: string;
  currency: Currency;
  balance_after: string;
  created_at: string;
  metadata?: Record<string, any>;
}

export interface Invoice {
  invoice_id: string;
  seller_company_id: string;
  buyer_company_id: string;
  amount: string;
  currency: Currency;
  status: InvoiceStatus;
  due_date?: string;
  description?: string;
  metadata?: Record<string, any>;
  created_at: string;
  paid_at?: string;
}

export interface Payout {
  payout_id: string;
  company_id: string;
  user_id: string;
  amount: string;
  currency: Currency;
  state: PaymentState;
  reference?: string;
  metadata?: Record<string, any>;
  created_at: string;
  cleared_at?: string;
}

export interface SettlementBatch {
  batch_id: string;
  channel: 'RTGS' | 'ACH' | 'SWIFT' | 'H2H';
  currency: Currency;
  state: BatchState;
  total_amount: string;
  items_count: number;
  created_at: string;
  sent_at?: string;
  confirmed_at?: string;
  failure_reason?: string;
}

export interface AMLCase {
  case_id: string;
  entity_type: 'USER' | 'COMPANY';
  entity_id: string;
  payment_id?: string;
  risk_score: number;
  decision: AMLDecision;
  rules_triggered: string[];
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
  resolved_at?: string;
  notes?: string;
}

export interface FraudAlert {
  alert_id: string;
  payment_id: string;
  fraud_score: number;
  indicators: string[];
  decision: AMLDecision;
  created_at: string;
  resolved_at?: string;
}

export interface IdempotencyKey {
  key: string;
  scope: string;
  request_hash: string;
  response_json: string;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
  created_at: string;
  expires_at: string;
}

export interface WebhookSubscription {
  sub_id: string;
  url: string;
  secret: string;
  events: string[];
  active: boolean;
  created_at: string;
}

export interface AuditLog {
  log_id: string;
  actor_type: 'USER' | 'COMPANY' | 'ADMIN' | 'SYSTEM';
  actor_id: string;
  action: string;
  object_type?: string;
  object_id?: string;
  result: 'SUCCESS' | 'FAILURE' | 'DENY';
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

// ============= API REQUEST/RESPONSE TYPES =============

export interface PaymentCreateRequest {
  from_account: string;
  to_account: string;
  amount: string;
  currency: Currency;
  purpose?: string;
  route_hint?: 'AUTO' | 'INTERNAL_ONLY';
  metadata?: Record<string, any>;
}

export interface PaymentCreateResponse {
  payment_id: string;
  state: PaymentState;
  created_at: string;
  cleared_at?: string;
}

export interface Money {
  amount: string;
  currency: Currency;
}

export interface StatementItem {
  tx_id: string;
  ts: string;
  type: LedgerEntryType;
  amount: string;
  currency: Currency;
  balance_after: string;
  purpose?: string;
}

// ============= BUSINESS LOGIC TYPES =============

export interface AMLCheckResult {
  decision: AMLDecision;
  risk_score: number;
  rules_triggered: string[];
  processing_time_ms: number;
}

export interface DoubleEntryResult {
  entries: LedgerEntry[];
  success: boolean;
  error?: string;
}

export interface RouteDecision {
  channel: 'INTERNAL' | 'RTGS' | 'ACH' | 'SWIFT' | 'H2H';
  estimated_time: string;
  fee_amount: string;
  sla_ms: number;
}

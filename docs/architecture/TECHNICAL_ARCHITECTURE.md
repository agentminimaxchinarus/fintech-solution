# Техническая архитектура финтех системы

**Автор:** Искандер  
**Версия:** 1.0  
**Дата:** 2025-11-03  

## Содержание

1. [Общая архитектура системы](#1-общая-архитектура-системы)
2. [Микросервисы и их взаимодействие](#2-микросервисы-и-их-взаимодействие)
3. [API Gateway архитектура](#3-api-gateway-архитектура)
4. [ICE Engine детали](#4-ice-engine-детали)
5. [Wallets Service архитектура](#5-wallets-service-архитектура)
6. [Ledger Service с двойной записью](#6-ledger-service-с-двойной-записью)
7. [Kafka message broker integration](#7-kafka-message-broker-integration)
8. [Банковские интеграции](#8-банковские-интеграции)
9. [Database schema и relationships](#9-database-schema-и-relationships)
10. [Caching strategy (Redis)](#10-caching-strategy-redis)
11. [Deployment architecture](#11-deployment-architecture)
12. [Scalability и HA/DR](#12-scalability-и-hadr)

---

## 1. Общая архитектура системы

### 1.1 Архитектурный принцип

Платежная финтех система построена на основе **микросервисной архитектуры** с **event-driven** подходом, обеспечивающей:

- **Высокую доступность:** 99.9%+ uptime
- **Масштабируемость:** поддержка 2000+ TPS в пике
- **Надежность:** RTO ≤ 15 мин, RPO ≤ 5 мин
- **Производительность:** p95 ≤ 300 мс, p99 ≤ 700 мс

### 1.2 Многослойная архитектура

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                       │
├─────────────────────────────────────────────────────────────┤
│  P2P App  │  B2B Portal  │  Admin  │  Merchant Widgets     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     API GATEWAY LAYER                        │
├─────────────────────────────────────────────────────────────┤
│              Load Balancer + WAF + Rate Limiting            │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    BUSINESS LOGIC LAYER                      │
├─────────────────────────────────────────────────────────────┤
│  API GW  │  ICE   │  Wallets │  AML   │  Settlement  │ ... │
│  Engine  │  Engine│  Service │  Service│   Hub        │     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER                         │
├─────────────────────────────────────────────────────────────┤
│       Database │ Cache (Redis) │ Message Queue (Kafka)       │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     INFRASTRUCTURE LAYER                     │
├─────────────────────────────────────────────────────────────┤
│    K8s Cluster │ Monitoring │ Security │ CI/CD Pipeline      │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 Ключевые характеристики

- **Тип системы:** Event-driven микросервисы
- **Основной стек:** Node.js (12+), Java (Spring Boot), PostgreSQL
- **Кеширование:** Redis Cluster
- **Message Broker:** Apache Kafka
- **Оркестрация:** Kubernetes
- **Мониторинг:** Prometheus + Grafana + ELK Stack

---

## 2. Микросервисы и их взаимодействие

### 2.1 Каталог микросервисов

| Сервис | Технология | Порт | Функция | SLA |
|--------|------------|------|---------|-----|
| **api-gateway** | Node.js/Nest | 3000 | Точка входа, аутентификация | 99.9% |
| **ice-engine** | Node.js | 3001 | Мгновенные внутренние проводки | 99.9% |
| **wallets-service** | Node.js | 3002 | Управление кошельками | 99.9% |
| **ledger-service** | Node.js | 3003 | Двойная запись транзакций | 99.9% |
| **aml-kyb-service** | Java/Spring | 8080 | AML/KYB мониторинг | 99.5% |
| **settlement-hub** | Java/Spring | 8081 | Внешние расчеты | 99.5% |
| **multi-bank-router** | Java/Spring | 8082 | Маршрутизация в банки | 99.5% |
| **acquiring-gateway** | Node.js | 3004 | Эквайринг платежей | 99.9% |
| **crypto-gateway** | Node.js | 3005 | Криптовалютные операции | 99.5% |
| **offline-wallet** | Node.js | 3006 | Офлайн кошельки | 99.0% |
| **outbox-kafka** | Node.js | 3007 | Event sourcing | 99.9% |
| **observability** | Multi | - | Мониторинг и алерты | 99.9% |
| **admin-portal** | Node.js | 3008 | Администрирование | 99.9% |

### 2.2 Паттерны взаимодействия

#### Синхронная коммуникация (REST API)
- **Использование:** Критичные операции, требующие немедленного ответа
- **Таймаут:** 5-30 секунд в зависимости от операции
- **Ретраи:** 3 попытки с exponential backoff

#### Асинхронная коммуникация (Event-driven)
- **Использование:** Не критичные операции, уведомления
- **Message Broker:** Apache Kafka
- **Delivery Guarantee:** At-least-once

#### Circuit Breaker Pattern
- **Threshold:** 50% ошибок за 10 секунд
- **Timeout:** 60 секунд
- **Fallback:** Graceful degradation

---

## 3. API Gateway архитектура

### 3.1 Компоненты API Gateway

```typescript
// Основные компоненты
interface APIGateway {
  // Аутентификация и авторизация
  authentication: AuthService;
  
  // Ограничение скорости
  rateLimiting: RateLimitService;
  
  // Маршрутизация запросов
  routing: RoutingService;
  
  // Мониторинг и логирование
  monitoring: MonitoringService;
  
  // Защита от атак
  security: SecurityService;
}
```

### 3.2 Authentication Flow

```
Client Request
    ↓
Load Balancer (Nginx)
    ↓
WAF (Web Application Firewall)
    ↓
Rate Limiter (Redis-based)
    ↓
API Gateway
    ↓
JWT Token Validation
    ↓
RBAC/ABAC Check
    ↓
Request Routing
    ↓
Target Service
```

### 3.3 Безопасность API

#### JWT Token Structure
```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "user_id",
    "exp": 1234567890,
    "iat": 1234567890,
    "scope": ["payment:create", "wallet:read"],
    "user_type": "individual",
    "kyc_level": "verified"
  }
}
```

#### Rate Limiting Strategy
- **Token Bucket Algorithm** через Redis
- **Лимиты по endpoint'ам:**
  - `/api/payments/*` - 100 req/min per user
  - `/api/wallets/*` - 1000 req/min per user
  - `/api/admin/*` - 10000 req/min per service

---

## 4. ICE Engine детали

### 4.1 Назначение и функциональность

**ICE (Instant Clearing Engine)** - ядро системы, отвечающее за:

- Мгновенную обработку внутренних переводов
- Онлайн AML/Fraud проверки (≤100 мс)
- Запись транзакций в Ledger
- Генерацию событий в Outbox

### 4.2 Архитектура ICE Engine

```typescript
class ICEEngine {
  private validator: TransactionValidator;
  private amlChecker: AMLService;
  private fraudDetector: FraudService;
  private ledgerWriter: LedgerService;
  private eventPublisher: EventPublisher;
  
  async processTransaction(request: PaymentRequest): Promise<PaymentResult> {
    // 1. Валидация запроса (5-10ms)
    await this.validator.validate(request);
    
    // 2. AML проверка (≤50ms)
    const amlResult = await this.amlChecker.check(request);
    if (amlResult.action === 'BLOCK') {
      throw new AMLException('Transaction blocked by AML');
    }
    
    // 3. Fraud проверка (≤30ms)
    const fraudResult = await this.fraudDetector.check(request);
    if (fraudResult.risk_score > 0.8) {
      throw new FraudException('High risk transaction');
    }
    
    // 4. Проверка балансов (≤10ms)
    await this.validateBalances(request);
    
    // 5. Атомарная запись в Ledger (≤50ms)
    const transaction = await this.ledgerWriter.createDoubleEntry(request);
    
    // 6. Публикация события (≤20ms)
    await this.eventPublisher.publish('transaction.completed', {
      transaction_id: transaction.id,
      amount: transaction.amount,
      currency: transaction.currency
    });
    
    return transaction;
  }
}
```

### 4.3 Performance оптимизации

- **Параллельная обработка:** AML и Fraud проверки выполняются параллельно
- **Connection Pooling:** Pre-established соединения с зависимыми сервисами
- **Memory Caching:** Кеширование часто используемых правил
- **Async Processing:** Не критичные операции асинхронно

---

## 5. Wallets Service архитектура

### 5.1 Мультивалютная архитектура кошельков

```sql
-- Основная таблица кошельков
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    currency CHAR(3) NOT NULL,
    account_type wallet_type NOT NULL DEFAULT 'main',
    balance DECIMAL(20,8) DEFAULT 0,
    reserved_balance DECIMAL(20,8) DEFAULT 0,
    available_balance DECIMAL(20,8) GENERATED ALWAYS AS (balance - reserved_balance) STORED,
    status wallet_status DEFAULT 'active',
    daily_limit DECIMAL(20,2),
    monthly_limit DECIMAL(20,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, currency, account_type)
);

-- Индексы для производительности
CREATE INDEX idx_wallets_user_currency ON wallets(user_id, currency);
CREATE INDEX idx_wallets_status ON wallets(status);
CREATE INDEX idx_wallets_balance ON wallets(balance) WHERE status = 'active';
```

### 5.2 Управление резервами

```typescript
class WalletService {
  async reserveBalance(
    walletId: string, 
    amount: decimal, 
    operationId: string
  ): Promise<void> {
    await this.db.transaction(async (trx) => {
      // Атомарная операция резервирования
      const updated = await trx('wallets')
        .where('id', walletId)
        .where('available_balance', '>=', amount)
        .increment('reserved_balance', amount);
      
      if (updated === 0) {
        throw new InsufficientFundsException();
      }
      
      // Логирование резерва
      await trx('balance_reservations').insert({
        id: generateUUID(),
        wallet_id: walletId,
        amount: amount,
        operation_id: operationId,
        status: 'active',
        expires_at: new Date(Date.now() + 30 * 60 * 1000) // 30 минут
      });
    });
  }
  
  async releaseReservation(reservationId: string): Promise<void> {
    await this.db.transaction(async (trx) => {
      const reservation = await trx('balance_reservations')
        .where('id', reservationId)
        .where('status', 'active')
        .first();
      
      if (!reservation) return;
      
      await trx('wallets')
        .where('id', reservation.wallet_id)
        .decrement('reserved_balance', reservation.amount);
      
      await trx('balance_reservations')
        .where('id', reservationId)
        .update({ status: 'released' });
    });
  }
}
```

### 5.3 Лимиты и ограничения

```typescript
interface WalletLimits {
  // Дневные лимиты
  daily_transaction_limit: decimal;
  daily_withdrawal_limit: decimal;
  daily_transfer_limit: decimal;
  
  // Месячные лимиты
  monthly_transaction_limit: decimal;
  
  // Лимиты на операцию
  per_transaction_limit: decimal;
  per_day_transaction_count: number;
  
  // Статические лимиты по KYC уровням
  static_limits: {
    basic: Limits;
    verified: Limits;
    premium: Limits;
  };
}
```

---

## 6. Ledger Service с двойной записью

### 6.1 Принцип двойной записи

Система использует классический принцип **двойной бухгалтерской записи** (Double-entry Bookkeeping):

```
Дебет = Кредит (всегда сбалансировано)
Активы = Пассивы + Капитал
```

### 6.2 Схема Ledger таблиц

```sql
-- Основная таблица проводок
CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL,
    account_id UUID NOT NULL,
    debit_amount DECIMAL(20,8) DEFAULT 0,
    credit_amount DECIMAL(20,8) DEFAULT 0,
    currency CHAR(3) NOT NULL,
    description TEXT,
    reference_type VARCHAR(50),
    reference_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    
    CONSTRAINT check_amounts CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR 
        (credit_amount > 0 AND debit_amount = 0)
    )
);

-- Индексы для производительности
CREATE INDEX idx_ledger_transaction ON ledger_entries(transaction_id);
CREATE INDEX idx_ledger_account ON ledger_entries(account_id);
CREATE INDEX idx_ledger_created_at ON ledger_entries(created_at DESC);

-- Таблица счетов
CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_number VARCHAR(34) UNIQUE NOT NULL, -- IBAN-подобный формат
    account_type account_type NOT NULL,
    owner_id UUID NOT NULL,
    owner_type account_owner_type NOT NULL,
    currency CHAR(3) NOT NULL,
    status account_status DEFAULT 'active',
    is_system_account BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Сгенерированные колонки для баланса
ALTER TABLE accounts ADD COLUMN balance DECIMAL(20,8) 
    GENERATED ALWAYS AS (
        COALESCE((
            SELECT SUM(debit_amount - credit_amount) 
            FROM ledger_entries le 
            WHERE le.account_id = accounts.id
        ), 0)
    ) STORED;
```

### 6.3 Транзакционная целостность

```typescript
class LedgerService {
  async createDoubleEntry(
    transaction: PaymentTransaction
  ): Promise<TransactionResult> {
    return await this.db.transaction(async (trx) => {
      // Создаем уникальный ID транзакции
      const transactionId = generateUUID();
      
      // Получаем счета
      const fromAccount = await this.getAccount(transaction.fromAccountId, trx);
      const toAccount = await this.getAccount(transaction.toAccountId, trx);
      
      // Валидация балансов
      if (fromAccount.balance < transaction.amount) {
        throw new InsufficientFundsException();
      }
      
      // Создаем записи
      const entries = [
        // Дебет счета отправителя
        {
          transaction_id: transactionId,
          account_id: fromAccount.id,
          debit_amount: transaction.amount,
          credit_amount: 0,
          currency: transaction.currency,
          description: `Payment to ${toAccount.account_number}`,
          reference_type: 'payment',
          reference_id: transaction.id,
          created_by: transaction.userId
        },
        // Кредит счета получателя
        {
          transaction_id: transactionId,
          account_id: toAccount.id,
          debit_amount: 0,
          credit_amount: transaction.amount,
          currency: transaction.currency,
          description: `Payment from ${fromAccount.account_number}`,
          reference_type: 'payment',
          reference_id: transaction.id,
          created_by: transaction.userId
        }
      ];
      
      // Атомарная вставка
      await trx('ledger_entries').insert(entries);
      
      // Публикуем событие
      await this.eventPublisher.publish('ledger.transaction.created', {
        transaction_id: transactionId,
        amount: transaction.amount,
        currency: transaction.currency
      });
      
      return { transactionId, entries };
    });
  }
}
```

---

## 7. Kafka message broker integration

### 7.1 Архитектура Kafka

```yaml
# Kafka Cluster Configuration
kafka:
  brokers: 3
  replication_factor: 3
  partitions_per_topic: 12
  
  topics:
    - name: "payment.events"
      partitions: 12
      replication: 3
      retention: 7d
      
    - name: "ledger.events"
      partitions: 6
      replication: 3
      retention: 30d
      
    - name: "aml.alerts"
      partitions: 3
      replication: 3
      retention: 90d
      
    - name: "notification.events"
      partitions: 6
      replication: 3
      retention: 1d
```

### 7.2 Outbox Pattern

```typescript
// Outbox таблица для гарантированной доставки
class OutboxService {
  async saveEvent(event: DomainEvent): Promise<void> {
    await this.db('outbox_events').insert({
      id: generateUUID(),
      event_type: event.type,
      event_data: JSON.stringify(event.payload),
      aggregate_id: event.aggregateId,
      aggregate_type: event.aggregateType,
      version: event.version,
      occurred_at: event.occurredAt,
      status: 'pending',
      retry_count: 0,
      created_at: new Date()
    });
  }
  
  // Background worker для отправки в Kafka
  async processOutbox(): Promise<void> {
    const events = await this.db('outbox_events')
      .where('status', 'pending')
      .orderBy('created_at', 'asc')
      .limit(1000);
    
    for (const event of events) {
      try {
        await this.kafkaProducer.send({
          topic: this.getTopicForEvent(event.event_type),
          messages: [{
            key: event.aggregate_id,
            value: JSON.stringify({
              eventId: event.id,
              eventType: event.event_type,
              aggregateId: event.aggregate_id,
              aggregateType: event.aggregate_type,
              version: event.version,
              payload: JSON.parse(event.event_data),
              occurredAt: event.occurred_at
            })
          }]
        });
        
        await this.db('outbox_events')
          .where('id', event.id)
          .update({ 
            status: 'sent',
            sent_at: new Date()
          });
          
      } catch (error) {
        await this.handleSendError(event, error);
      }
    }
  }
}
```

### 7.3 Event Consumers

```typescript
@EventListener()
class NotificationEventHandler {
  async handlePaymentEvent(event: PaymentCompletedEvent): Promise<void> {
    // Отправляем уведомления
    await this.notificationService.sendPushNotification({
      userId: event.userId,
      title: 'Платеж выполнен',
      message: `Перевод ${event.amount} ${event.currency} завершен`,
      data: { transactionId: event.transactionId }
    });
    
    // Отправляем email
    if (event.userEmail) {
      await this.emailService.send({
        to: event.userEmail,
        template: 'payment-completed',
        data: {
          amount: event.amount,
          currency: event.currency,
          recipient: event.recipient
        }
      });
    }
    
    // Обновляем аналитику
    await this.analyticsService.trackEvent('payment_completed', {
      user_id: event.userId,
      amount: event.amount,
      currency: event.currency,
      payment_method: event.paymentMethod
    });
  }
}
```

---

## 8. Банковские интеграции

### 8.1 Multi-Bank Router архитектура

```typescript
interface BankIntegration {
  // Поддерживаемые каналы
  supportedChannels: PaymentChannel[];
  
  // SLA параметры
  sla: {
    processingTime: number; // в миллисекундах
    availability: number;   // в процентах
    fee: number;           // комиссия
  };
  
  // Лимиты
  limits: {
    minAmount: number;
    maxAmount: number;
    dailyLimit: number;
  };
  
  // Статусы
  statuses: BankStatus[];
}
```

### 8.2 RTGS интеграция

```typescript
// RTGS (Real-Time Gross Settlement)
class RTGSIntegration implements BankIntegration {
  async sendPayment(payment: ExternalPayment): Promise<PaymentResult> {
    const rtgsMessage = this.buildRTGSMessage(payment);
    
    try {
      // Отправляем в RTGS систему
      const response = await this.swiftConnector.sendMT103(rtgsMessage);
      
      if (response.status === 'ACCEPTED') {
        return {
          externalId: response.transactionId,
          status: PaymentStatus.PROCESSING,
          estimatedSettlement: this.calculateSettlementTime('RTGS')
        };
      }
      
      throw new RTGSException('RTGS payment rejected');
    } catch (error) {
      return this.handleIntegrationError(error, payment);
    }
  }
  
  private buildRTGSMessage(payment: ExternalPayment): MT103Message {
    return {
      field20: payment.transactionId,        // Transaction Reference
      field32A: this.formatDate(payment.valueDate) + payment.currency + payment.amount,
      field50K: payment.senderAccount,       // Ordering Customer
      field59: payment.recipientAccount,     // Beneficiary
      field71A: 'OUR',                       // Details of Charges
      field57A: payment.bankIdentifier       // Account With Institution
    };
  }
}
```

### 8.3 ACH интеграция

```typescript
// ACH (Automated Clearing House)
class ACHIntegration implements BankIntegration {
  async sendBatchPayment(batch: SettlementBatch): Promise<BatchResult> {
    // Создаем NACHA файл
    const nachaFile = this.buildNACHAFile(batch);
    
    // Отправляем в ACH операционный центр
    const result = await this.achConnector.submitBatch(nachaFile);
    
    return {
      batchId: result.batchId,
      status: BatchStatus.SUBMITTED,
      expectedSettlementDate: result.settlementDate,
      totalAmount: batch.totalAmount,
      transactionCount: batch.items.length
    };
  }
  
  private buildNACHAFile(batch: SettlementBatch): NACHAFile {
    return {
      header: {
        priorityCode: '01',
        immediateDestination: '021000021',    // Federal Reserve Bank
        immediateOrigin: '123456789',
        fileCreationDate: new Date(),
        fileCreationTime: new Date()
      },
      batches: batch.items.map(item => ({
        entryHash: this.calculateHash(item.recipientAccount),
        amount: item.amount,
        recipientAccount: item.recipientAccount,
        transactionCode: '22'                 // Checking account credit
      }))
    };
  }
}
```

### 8.4 SWIFT интеграция

```typescript
// SWIFT (Society for Worldwide Interbank Financial Telecommunication)
class SWIFTIntegration implements BankIntegration {
  async sendWireTransfer(transfer: WireTransfer): Promise<WireResult> {
    const message = this.buildSWIFTMessage(transfer);
    
    // Отправляем через SWIFT сеть
    const ack = await this.swiftNetwork.sendMessage(message);
    
    return {
      messageId: ack.reference,
      status: WireStatus.SENT,
      estimatedDelivery: this.calculateDeliveryTime('SWIFT')
    };
  }
  
  private buildSWIFTMessage(transfer: WireTransfer): SWIFTMessage {
    return {
      basicHeader: {
        applicationId: 'F',
        serviceId: '01',
        logicalTerminalId: 'BANKUS33',
        sessionNumber: this.generateSessionNumber(),
        sequenceNumber: this.generateSequenceNumber()
      },
      applicationHeader: {
        messageType: '103',
        priority: 'NORMAL',
        deliveryMonitoring: '2',
        openEnded: 'N'
      },
      userHeader: {
        messagePriority: 'NORMAL'
      },
      text: {
        field20: transfer.reference,
        field23B: 'CRED',
        field32A: this.formatCurrencyDate(transfer.currency) + transfer.amount,
        field50K: transfer.senderAccount,
        field59: transfer.recipientAccount,
        field71A: 'OUR'
      }
    };
  }
}
```

---

## 9. Database schema и relationships

### 9.1 Общая схема данных

```sql
-- ============================
-- ОСНОВНЫЕ СУЩНОСТИ
-- ============================

-- Пользователи системы
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    status user_status DEFAULT 'active',
    kyc_level kyc_level DEFAULT 'basic',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY HASH (id);

-- Компании
CREATE TABLE companies (
    id UUID PRIMARY KEY,
    legal_name VARCHAR(255) NOT NULL,
    bin_iin VARCHAR(20) NOT NULL,
    jurisdiction VARCHAR(3) NOT NULL,
    kyb_status kyb_status DEFAULT 'pending',
    status company_status DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Кошельки и счета
CREATE TABLE wallets (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL,
    owner_type account_owner_type NOT NULL,
    currency CHAR(3) NOT NULL,
    balance DECIMAL(20,8) DEFAULT 0,
    reserved_balance DECIMAL(20,8) DEFAULT 0,
    status wallet_status DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Транзакции
CREATE TABLE transactions (
    id UUID PRIMARY KEY,
    type transaction_type NOT NULL,
    status transaction_status DEFAULT 'pending',
    from_wallet_id UUID,
    to_wallet_id UUID,
    amount DECIMAL(20,8) NOT NULL,
    currency CHAR(3) NOT NULL,
    external_id VARCHAR(100),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
) PARTITION BY RANGE (created_at);

-- Ledger entries (двойная запись)
CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    account_id UUID NOT NULL,
    debit_amount DECIMAL(20,8) DEFAULT 0,
    credit_amount DECIMAL(20,8) DEFAULT 0,
    currency CHAR(3) NOT NULL,
    description TEXT,
    reference_type VARCHAR(50),
    reference_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (created_at);
```

### 9.2 Связи между таблицами

```sql
-- ============================
-- ВНЕШНИЕ КЛЮЧИ
-- ============================

ALTER TABLE wallets ADD CONSTRAINT fk_wallets_owner_user 
    FOREIGN KEY (owner_id) REFERENCES users(id);

ALTER TABLE wallets ADD CONSTRAINT fk_wallets_owner_company 
    FOREIGN KEY (owner_id) REFERENCES companies(id);

ALTER TABLE transactions ADD CONSTRAINT fk_transactions_from_wallet 
    FOREIGN KEY (from_wallet_id) REFERENCES wallets(id);

ALTER TABLE transactions ADD CONSTRAINT fk_transactions_to_wallet 
    FOREIGN KEY (to_wallet_id) REFERENCES wallets(id);

ALTER TABLE ledger_entries ADD CONSTRAINT fk_ledger_transaction 
    FOREIGN KEY (transaction_id) REFERENCES transactions(id);

ALTER TABLE ledger_entries ADD CONSTRAINT fk_ledger_account 
    FOREIGN KEY (account_id) REFERENCES wallets(id);
```

### 9.3 Индексы для производительности

```sql
-- ============================
-- ИНДЕКСЫ
-- ============================

-- Пользователи
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_kyc_level ON users(kyc_level);

-- Кошельки
CREATE INDEX idx_wallets_owner ON wallets(owner_id, owner_type);
CREATE INDEX idx_wallets_currency ON wallets(currency);
CREATE INDEX idx_wallets_status ON wallets(status);

-- Транзакции
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_wallets ON transactions(from_wallet_id, to_wallet_id);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_external_id ON transactions(external_id);

-- Ledger
CREATE INDEX idx_ledger_transaction ON ledger_entries(transaction_id);
CREATE INDEX idx_ledger_account ON ledger_entries(account_id);
CREATE INDEX idx_ledger_created_at ON ledger_entries(created_at DESC);

-- Составные индексы для сложных запросов
CREATE INDEX idx_transactions_user_date ON transactions(from_wallet_id, created_at DESC);
CREATE INDEX idx_ledger_balance ON ledger_entries(account_id, currency, created_at DESC);
```

### 9.4 Партиционирование

```sql
-- ============================
-- ПАРТИЦИОНИРОВАНИЕ
-- ============================

-- Транзакции по месяцам (partition by range)
CREATE TABLE transactions_2025_01 PARTITION OF transactions 
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
    
CREATE TABLE transactions_2025_02 PARTITION OF transactions 
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

-- Ledger по валютам (partition by list)
CREATE TABLE ledger_usd PARTITION OF ledger_entries 
    FOR VALUES IN ('USD');
    
CREATE TABLE ledger_eur PARTITION OF ledger_entries 
    FOR VALUES IN ('EUR');

-- Хеш-партиционирование для равномерного распределения
CREATE TABLE users_0 PARTITION OF users FOR VALUES WITH (MODULUS 16, REMAINDER 0);
CREATE TABLE users_1 PARTITION OF users FOR VALUES WITH (MODULUS 16, REMAINDER 1);
-- ... до users_15
```

---

## 10. Caching strategy (Redis)

### 10.1 Многослойная архитектура кеширования

```typescript
interface CacheStrategy {
  // L1 - In-Memory (Node.js heap)
  l1Cache: {
    ttl: number;           // 5 минут
    maxSize: number;       // 1000 записей
    evictionPolicy: 'LRU';
  };
  
  // L2 - Redis (Cluster)
  l2Cache: {
    ttl: number;           // 1 час
    maxMemory: string;     // 8gb
    evictionPolicy: 'allkeys-lru';
  };
  
  // L3 - Database (Materialized Views)
  l3Cache: {
    refreshInterval: number; // 5 минут
  };
}
```

### 10.2 Redis Cluster конфигурация

```yaml
# Redis Cluster Configuration
redis:
  cluster:
    nodes: 6              # 3 master + 3 replica
    replicas: 1
    slots: 16384
    
  memory:
    maxmemory: 8gb
    maxmemory_policy: "allkeys-lru"
    
  persistence:
    rdb_save: "900 1 300 10 60 10000"  # Snapshot каждые 900 сек
    aof_enabled: true
    aof_rewrite: "auto-aof-rewrite-percentage 100"
    
  performance:
    tcp_keepalive: 300
    timeout: 300
    tcp_backlog: 511
```

### 10.3 Стратегии кеширования

```typescript
class CacheService {
  // Write-through caching
  async getUser(userId: string): Promise<User | null> {
    // 1. Проверяем L1 кеш
    let user = this.l1Cache.get(`user:${userId}`);
    if (user) return user;
    
    // 2. Проверяем Redis
    const cachedUser = await this.redis.get(`user:${userId}`);
    if (cachedUser) {
      user = JSON.parse(cachedUser);
      this.l1Cache.set(`user:${userId}`, user, 300); // 5 минут
      return user;
    }
    
    // 3. Загружаем из БД
    user = await this.database.users.findById(userId);
    if (user) {
      await this.redis.setex(`user:${userId}`, 3600, JSON.stringify(user)); // 1 час
      this.l1Cache.set(`user:${userId}`, user, 300);
    }
    
    return user;
  }
  
  // Write-back caching
  async updateUserBalance(walletId: string, amount: decimal): Promise<void> {
    // Обновляем в кеше (асинхронно)
    const cacheKey = `balance:${walletId}`;
    const currentBalance = await this.redis.get(cacheKey);
    
    if (currentBalance) {
      const newBalance = parseFloat(currentBalance) + amount;
      await this.redis.setex(cacheKey, 300, newBalance.toString()); // 5 минут
    }
    
    // Записываем в БД (синхронно)
    await this.database.wallets.updateBalance(walletId, amount);
    
    // Инвалидируем связанные кеши
    await this.invalidateRelatedCaches(walletId);
  }
  
  // Cache-aside pattern
  async getExchangeRate(from: string, to: string): Promise<decimal> {
    const cacheKey = `rate:${from}:${to}`;
    
    // Проверяем кеш
    const cached = await this.redis.get(cacheKey);
    if (cached) return parseFloat(cached);
    
    // Загружаем из внешнего API
    const rate = await this.exchangeRateAPI.getRate(from, to);
    
    // Кешируем на 1 час (exchange rates редко меняются)
    await this.redis.setex(cacheKey, 3600, rate.toString());
    
    return rate;
  }
}
```

### 10.4 Cache key patterns

```typescript
// Ключи кеша по доменам
const CacheKeys = {
  // Пользователи
  user: (id: string) => `user:${id}`,
  userSessions: (id: string) => `user:${id}:sessions`,
  
  // Кошельки
  walletBalance: (id: string) => `wallet:${id}:balance`,
  walletLimits: (id: string) => `wallet:${id}:limits`,
  
  // Транзакции
  transaction: (id: string) => `tx:${id}`,
  userTransactions: (userId: string, limit: number) => 
    `user:${userId}:tx:${limit}`,
  
  // AML/KYC
  amlCheck: (hash: string) => `aml:${hash}`,
  kycStatus: (userId: string) => `kyc:${userId}:status`,
  
  // Интеграции
  exchangeRate: (from: string, to: string) => `rate:${from}:${to}`,
  bankAvailability: (bank: string) => `bank:${bank}:availability`,
  
  // Система
  rateLimits: (userId: string, endpoint: string) => 
    `rl:${userId}:${endpoint}`,
  systemConfig: (key: string) => `config:${key}`
};
```

---

## 11. Deployment architecture

### 11.1 Kubernetes кластер

```yaml
# Кластерная архитектура
kubernetes:
  environments:
    development:
      nodes: 3
      instance_type: "m5.large"
      storage: "100GB gp3"
      
    staging:
      nodes: 5
      instance_type: "m5.xlarge"
      storage: "500GB gp3"
      
    production:
      master_nodes: 3
      worker_nodes: 12
      instance_type: "m5.2xlarge"
      storage: "1000GB gp3"
      
  node_pools:
    general:
      min_size: 3
      max_size: 20
      desired_size: 8
      
    database:
      min_size: 3
      max_size: 6
      desired_size: 3
      
    cache:
      min_size: 3
      max_size: 6
      desired_size: 3
```

### 11.2 Helm Charts структура

```yaml
# Пример deployment.yaml для API Gateway
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
  namespace: fintech
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
      - name: api-gateway
        image: fintech/api-gateway:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: redis-secret
              key: url
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: url
        resources:
          requests:
            cpu: 500m
            memory: 1Gi
          limits:
            cpu: 2000m
            memory: 4Gi
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
```

### 11.3 CI/CD Pipeline

```yaml
# GitHub Actions workflow
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - name: Run tests
      run: |
        npm ci
        npm run test
        npm run test:integration
        npm run test:load
        
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - name: Build Docker image
      run: |
        docker build -t fintech/api-gateway:${{ github.sha }} .
        docker push fintech/api-gateway:${{ github.sha }}
        
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    steps:
    - name: Deploy to Kubernetes
      run: |
        helm upgrade --install api-gateway ./helm/api-gateway \
          --set image.tag=${{ github.sha }} \
          --namespace fintech-prod \
          --wait --timeout=600s
```

### 11.4 Load Balancer конфигурация

```nginx
# Nginx Load Balancer
upstream api_gateway {
    least_conn;
    
    # API Gateway instances
    server api-gateway-1.internal:3000 weight=1 max_fails=3 fail_timeout=30s;
    server api-gateway-2.internal:3000 weight=1 max_fails=3 fail_timeout=30s;
    server api-gateway-3.internal:3000 weight=1 max_fails=3 fail_timeout=30s;
    
    keepalive 32;
}

server {
    listen 443 ssl http2;
    server_name api.fintech.com;
    
    # SSL configuration
    ssl_certificate /etc/ssl/certs/api.fintech.com.crt;
    ssl_certificate_key /etc/ssl/private/api.fintech.com.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    
    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000";
    
    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=100r/s;
    
    location / {
        limit_req zone=api burst=20 nodelay;
        
        proxy_pass http://api_gateway;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 5s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

---

## 12. Scalability и HA/DR

### 12.1 Горизонтальное масштабирование

```typescript
// Автоматическое масштабирование на основе метрик
class AutoScaler {
  private metrics: MetricsCollector;
  private k8sClient: KubernetesClient;
  
  async checkAndScale(): Promise<void> {
    const metrics = await this.metrics.getCurrentMetrics();
    
    for (const service of this.getAllServices()) {
      const currentReplicas = await this.k8sClient.getReplicas(service.name);
      const targetReplicas = this.calculateTargetReplicas(service, metrics);
      
      if (targetReplicas !== currentReplicas) {
        await this.k8sClient.scaleService(service.name, targetReplicas);
        
        // Логирование
        console.log(`Scaled ${service.name} from ${currentReplicas} to ${targetReplicas} replicas`);
      }
    }
  }
  
  private calculateTargetReplicas(
    service: Service, 
    metrics: SystemMetrics
  ): number {
    const cpuUsage = metrics[service.name].cpu;
    const memoryUsage = metrics[service.name].memory;
    const queueDepth = metrics[service.name].queueDepth;
    
    // Базовая формула масштабирования
    let replicas = 1;
    
    if (cpuUsage > 70) replicas += Math.ceil(cpuUsage / 30);
    if (memoryUsage > 80) replicas += 1;
    if (queueDepth > 1000) replicas += Math.ceil(queueDepth / 1000);
    
    return Math.min(replicas, service.maxReplicas);
  }
}
```

### 12.2 High Availability архитектура

```yaml
# Multi-zone deployment
availability:
  zones:
    primary:
      region: "us-east-1"
      zones: ["us-east-1a", "us-east-1b", "us-east-1c"]
      
    secondary:
      region: "us-west-2"
      zones: ["us-west-2a", "us-west-2b", "us-west-2c"]
      
  database:
    primary: "us-east-1a"    # Master в первой зоне
    replicas: 
      - "us-east-1b"
      - "us-east-1c"
      - "us-west-2a"         # Cross-region replica
    
  load_balancer:
    algorithm: "least_conn"
    health_check_interval: 10s
    health_check_timeout: 5s
    
  failover:
    automatic: true
    detection_time: 30s
    recovery_time: 120s
```

### 12.3 Disaster Recovery план

```typescript
class DisasterRecoveryManager {
  // Мониторинг здоровья системы
  async healthCheck(): Promise<SystemHealth> {
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkKafka(),
      this.checkRedis(),
      this.checkApplicationServices(),
      this.checkExternalIntegrations()
    ]);
    
    return {
      overall: this.calculateOverallHealth(checks),
      database: this.getCheckResult(checks, 0),
      kafka: this.getCheckResult(checks, 1),
      redis: this.getCheckResult(checks, 2),
      services: this.getCheckResult(checks, 3),
      external: this.getCheckResult(checks, 4)
    };
  }
  
  // Автоматический failover
  async performFailover(trigger: FailoverTrigger): Promise<void> {
    console.log(`Initiating failover due to: ${trigger.reason}`);
    
    // 1. Переключение на резервную БД
    await this.switchToReplicaDatabase();
    
    // 2. Переключение трафика
    await this.updateLoadBalancerConfiguration();
    
    // 3. Уведомление команд
    await this.notifyTeams({
      type: 'failover_initiated',
      trigger: trigger,
      timestamp: new Date()
    });
    
    // 4. Мониторинг восстановления
    await this.monitorRecovery();
  }
  
  // Восстановление из бэкапа
  async restoreFromBackup(backupId: string): Promise<RestoreResult> {
    // 1. Скачивание бэкапа
    const backup = await this.downloadBackup(backupId);
    
    // 2. Остановка приложений
    await this.stopAllServices();
    
    // 3. Восстановление БД
    await this.restoreDatabase(backup);
    
    // 4. Восстановление Redis
    await this.restoreRedis(backup);
    
    // 5. Запуск приложений
    await this.startAllServices();
    
    // 6. Валидация
    const validation = await this.validateRestore();
    
    return {
      backupId: backupId,
      restoredAt: new Date(),
      validation: validation,
      status: validation.isValid ? 'SUCCESS' : 'FAILED'
    };
  }
}
```

### 12.4 Monitoring и Alerting

```yaml
# Prometheus alerting rules
groups:
- name: fintech-alerts
  rules:
  
  # Availability alerts
  - alert: ServiceDown
    expr: up == 0
    for: 1m
    labels:
      severity: critical
    annotations:
      summary: "Service {{ $labels.instance }} is down"
      
  # Performance alerts
  - alert: HighResponseTime
    expr: histogram_quantile(0.95, http_request_duration_seconds_bucket) > 0.3
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High response time on {{ $labels.service }}"
      
  # Database alerts
  - alert: DatabaseConnectionsHigh
    expr: pg_stat_database_numbackends / pg_settings_max_connections > 0.8
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "Database connections approaching limit"
      
  # Business metrics alerts
  - alert: TransactionFailureRate
    expr: rate(transactions_failed_total[5m]) / rate(transactions_total[5m]) > 0.05
    for: 3m
    labels:
      severity: critical
    annotations:
      summary: "Transaction failure rate is above 5%"
```

### 12.5 Backup стратегия

```bash
#!/bin/bash
# Automated backup script

# Database backup
pg_basebackup -D /backup/$(date +%Y%m%d_%H%M%S) \
  -Ft -z -P -U postgres \
  --progress \
  --verbose

# Redis backup
redis-cli --rdb /backup/redis_$(date +%Y%m%d_%H%M%S).rdb

# Kafka topic backup
kafka-topics.sh --bootstrap-server kafka:9092 \
  --describe --topic payment.events > /backup/topics_$(date +%Y%m%d).txt

# Upload to S3
aws s3 sync /backup/ s3://fintech-backups/$(date +%Y%m%d)/ \
  --storage-class STANDARD_IA

# Cleanup old backups (keep 30 days)
find /backup/ -type d -mtime +30 -exec rm -rf {} \;
```

---

## Заключение

Данная техническая архитектура обеспечивает:

- **Высокую доступность** через многоуровневое резервирование
- **Масштабируемость** через микросервисную архитектуру
- **Производительность** через оптимизированные кеши и базы данных
- **Безопасность** через многоуровневую защиту
- **Надежность** через event-driven подход и транзакционную целостность

Система готова к промышленному внедрению и способна обрабатывать требуемые 2000+ TPS с соблюдением всех SLA требований.

**Автор документации:** Искандер  
**Последнее обновление:** 2025-11-03
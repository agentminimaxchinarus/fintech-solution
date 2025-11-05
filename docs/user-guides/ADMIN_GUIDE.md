# Руководство администратора финтех системы

**Автор:** Искандер  
**Версия:** 1.0  
**Дата:** 2025-11-03  

## Содержание

1. [Установка и настройка системы](#1-установка-и-настройка-системы)
2. [Управление пользователями и ролями](#2-управление-пользователями-и-ролями)
3. [Мониторинг системы](#3-мониторинг-системы)
4. [Управление платежами](#4-управление-платежами)
5. [AML/KYC Case Management](#5-amlkyc-case-management)
6. [Отчеты и аналитика](#6-отчеты-и-аналитика)
7. [Troubleshooting и решение проблем](#7-troubleshooting-и-решение-проблем)
8. [Backup и восстановление](#8-backup-и-восстановление)
9. [Security procedures](#9-security-procedures)
10. [Performance tuning](#10-performance-tuning)

---

## 1. Установка и настройка системы

### 1.1 Системные требования

#### Минимальные требования
- **CPU:** 8 ядер, 2.5 GHz
- **RAM:** 32 GB
- **Storage:** 500 GB SSD
- **Network:** 1 Gbps
- **OS:** Ubuntu 20.04 LTS / CentOS 8

#### Рекомендуемые требования для продакшена
- **CPU:** 16 ядер, 3.0 GHz
- **RAM:** 64 GB
- **Storage:** 1 TB NVMe SSD
- **Network:** 10 Gbps
- **OS:** Ubuntu 22.04 LTS

### 1.2 Установка базовых компонентов

#### Docker и Docker Compose
```bash
# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Установка Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.2/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Проверка установки
docker --version
docker-compose --version
```

#### PostgreSQL
```bash
# Установка PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Создание базы данных
sudo -u postgres psql
CREATE DATABASE fintech_system;
CREATE USER admin_user WITH ENCRYPTED PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE fintech_system TO admin_user;
\q
```

### 1.3 Развертывание системы

#### Клонирование репозитория
```bash
cd /opt
sudo git clone <repository-url> fintech-solution
sudo chown -R $USER:$USER fintech-solution
cd fintech-solution
```

#### Настройка переменных окружения
```bash
# Копирование шаблонов конфигурации
cp configs/environment/.env.template .env

# Редактирование переменных окружения
nano .env
```

**Ключевые переменные окружения:**
```bash
# База данных
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=fintech_system
POSTGRES_USER=admin_user
POSTGRES_PASSWORD=secure_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password

# API Gateway
API_GATEWAY_PORT=8080
API_GATEWAY_ADMIN_PORT=8081

# Payment Service
PAYMENT_SERVICE_PORT=8001
PAYMENT_ENCRYPTION_KEY=your_encryption_key

# AML Service
AML_SERVICE_PORT=8002
AML_API_KEY=your_aml_api_key
SANCTIONS_DB_PATH=/opt/data/sanctions

# Kafka
KAFKA_BROKERS=kafka:9092
KAFKA_ZOOKEEPER=zookeeper:2181

# Мониторинг
GRAFANA_PORT=3000
PROMETHEUS_PORT=9090
JAEGER_PORT=16686

# Безопасность
JWT_SECRET=your_jwt_secret
ENCRYPTION_ALGORITHM=AES-256
SESSION_TIMEOUT=3600
```

#### Запуск системы
```bash
# Сборка и запуск всех сервисов
docker-compose up -d

# Проверка статуса сервисов
docker-compose ps

# Просмотр логов
docker-compose logs -f [service_name]
```

### 1.4 Инициализация данных

#### Создание схемы базы данных
```bash
# Запуск миграций
docker-compose exec payment-service python manage.py migrate
docker-compose exec aml-service python manage.py migrate

# Создание суперпользователя
docker-compose exec admin-portal python manage.py createsuperuser
```

#### Загрузка начальных данных
```bash
# Загрузка санкционных списков
docker-compose exec aml-service python scripts/load_sanctions.py

# Инициализация настроек системы
docker-compose exec admin-portal python manage.py init_system_settings
```

---

## 2. Управление пользователями и ролями

### 2.1 Ролевая модель

#### Системные роли

**Super Administrator**
- Полный доступ ко всем функциям
- Управление пользователями и ролями
- Настройка системных параметров
- Доступ к аудит логам

**Administrator**
- Управление пользователями в рамках подразделения
- Настройка бизнес-параметров
- Просмотр отчетов и аналитики
- Управление платежами

**Compliance Officer**
- Управление AML/KYC процессами
- Просмотр и анализ санкционных списков
- Управление SAR (Suspicious Activity Reports)
- Аудит соответствия

**Operations Manager**
- Мониторинг платежных операций
- Управление регламентными операциями
- Просмотр операционных отчетов
- Управление инцидентами

**Support Operator**
- Просмотр информации о клиентах
- Обработка запросов пользователей
- Просмотр базовых отчетов
- Управление тикетами

### 2.2 Управление пользователями

#### Создание пользователя
1. Войдите в административную панель: `https://your-domain/admin`
2. Перейдите в раздел "Пользователи"
3. Нажмите "Добавить пользователя"
4. Заполните обязательные поля:
   - Имя пользователя
   - Email адрес
   - Пароль
   - Роль
5. Настройте дополнительные параметры:
   - Статус (активен/заблокирован)
   - Время действия аккаунта
   - Ограничения по IP
6. Сохраните изменения

#### Изменение ролей
```bash
# Через административную панель
1. Найдите пользователя в списке
2. Нажмите "Изменить"
3. Выберите новую роль
4. Сохраните изменения

# Через API
curl -X POST "https://api-gateway/admin/users/{user_id}/roles" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{"role_id": "compliance_officer"}'
```

#### Сброс пароля пользователя
1. В административной панели найдите пользователя
2. Нажмите "Сбросить пароль"
3. Система сгенерирует временный пароль
4. Отправьте уведомление пользователю

### 2.3 Управление правами доступа

#### Настройка разрешений
```python
# Пример настройки разрешений для роли
ROLE_PERMISSIONS = {
    'administrator': [
        'users:read', 'users:write',
        'payments:read', 'payments:approve',
        'reports:read', 'reports:export',
        'system:read', 'system:write'
    ],
    'compliance_officer': [
        'aml:read', 'aml:write',
        'kyc:read', 'kyc:write',
        'sanctions:read',
        'sar:read', 'sar:write'
    ]
}
```

#### Управление сессиями
```bash
# Просмотр активных сессий
curl -X GET "https://api-gateway/admin/sessions" \
  -H "Authorization: Bearer {admin_token}"

# Принудительное завершение сессии
curl -X DELETE "https://api-gateway/admin/sessions/{session_id}" \
  -H "Authorization: Bearer {admin_token}"
```

### 2.4 Аудит пользователей

#### Просмотр аудит логов
```bash
# Фильтрация по пользователю
docker-compose exec postgres psql -d fintech_system \
  -c "SELECT * FROM audit_logs WHERE user_id = {user_id} ORDER BY created_at DESC LIMIT 50;"

# Поиск подозрительных действий
docker-compose exec postgres psql -d fintech_system \
  -c "SELECT * FROM audit_logs WHERE action LIKE '%password%' OR action LIKE '%login%' \
       AND created_at > NOW() - INTERVAL '24 hours';"
```

---

## 3. Мониторинг системы

### 3.1 Мониторинг инфраструктуры

#### Prometheus и Grafana
**Доступ к дашбордам:**
- Grafana: `http://your-server:3000` (admin/admin)
- Prometheus: `http://your-server:9090`

#### Ключевые метрики для мониторинга

**Системные метрики:**
```yaml
# /etc/prometheus/prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'fintech-services'
    static_configs:
      - targets: ['payment-service:8001', 'aml-service:8002']
    
  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres-exporter:9187']
      
  - job_name: 'redis'
    static_configs:
      - targets: ['redis-exporter:9121']
```

**Критические алерты:**
```yaml
# /etc/alertmanager/rules.yml
groups:
- name: fintech-critical
  rules:
  - alert: HighCPUUsage
    expr: 100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Высокое использование CPU"
      
  - alert: PaymentServiceDown
    expr: up{job="fintech-services"} == 0
    for: 1m
    labels:
      severity: critical
    annotations:
      summary: "Сервис платежей недоступен"
```

### 3.2 Мониторинг приложений

#### APM с Jaeger
**Установка и настройка Jaeger:**
```bash
# Добавление Jaeger в docker-compose.yml
jaeger:
  image: jaegertracing/all-in-one:latest
  ports:
    - "16686:16686"
    - "14268:14268"
  environment:
    - COLLECTOR_OTLP_ENABLED=true
    - SPAN_STORAGE_TYPE=elasticsearch
  depends_on:
    - elasticsearch
```

**Трассировка запросов:**
```python
# Пример интеграции в приложение
from opentelemetry import trace
from opentelemetry.exporter.jaeger.thrift import JaegerExporter
from opentelemetry.instrumentation.flask import FlaskInstrumentor
from opentelemetry.instrumentation.requests import RequestsInstrumentor

# Настройка трассировки
trace.set_tracer_provider(TracerResource(
    service_name="payment-service",
    service_version="1.0.0"
))

jaeger_exporter = JaegerExporter(
    agent_host_name="jaeger",
    agent_port=6831,
)

tracer = trace.get_tracer(__name__)
```

#### Логирование с ELK Stack
```yaml
# docker-compose.yml дополнение
elasticsearch:
  image: elasticsearch:7.15.0
  environment:
    - discovery.type=single-node
    - ES_JAVA_OPTS=-Xms512m -Xmx512m

logstash:
  image: logstash:7.15.0
  volumes:
    - ./configs/logstash:/usr/share/logstash/pipeline
  depends_on:
    - elasticsearch

kibana:
  image: kibana:7.15.0
  ports:
    - "5601:5601"
  depends_on:
    - elasticsearch
```

### 3.3 Бизнес-мониторинг

#### Ключевые показатели (KPIs)

**Платежные операции:**
```sql
-- Количество транзакций за час
SELECT 
  DATE_TRUNC('hour', created_at) as hour,
  COUNT(*) as transaction_count,
  SUM(amount) as total_amount,
  AVG(amount) as avg_amount
FROM payment_transactions
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY hour
ORDER BY hour;
```

**Время ответа системы:**
```sql
-- Среднее время ответа API
SELECT 
  endpoint,
  DATE_TRUNC('minute', created_at) as minute,
  AVG(response_time_ms) as avg_response_time,
  COUNT(*) as request_count
FROM api_logs
WHERE created_at >= NOW() - INTERVAL '1 hour'
  AND status_code < 400
GROUP BY endpoint, minute
ORDER BY minute DESC;
```

#### Создание дашбордов в Grafana

**Основной дашборд:**
```json
{
  "dashboard": {
    "title": "Fintech System Overview",
    "panels": [
      {
        "title": "Payment Transactions per Hour",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(payment_transactions_total[1h])",
            "legendFormat": "Transactions/sec"
          }
        ]
      },
      {
        "title": "Response Time",
        "type": "singlestat",
        "targets": [
          {
            "expr": "avg(api_response_time_seconds) * 1000",
            "legendFormat": "Avg Response Time (ms)"
          }
        ]
      }
    ]
  }
}
```

### 3.4 Уведомления и алерты

#### Настройка AlertManager
```yaml
# /etc/alertmanager/alertmanager.yml
global:
  smtp_smarthost: 'your-smtp-server:587'
  smtp_from: 'alerts@your-domain.com'

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'
  routes:
  - match:
      severity: critical
    receiver: 'critical-alerts'

receivers:
- name: 'web.hook'
  webhook_configs:
  - url: 'http://grafana-webhook:8080'

- name: 'critical-alerts'
  email_configs:
  - to: 'admin@your-domain.com'
    subject: 'Критическая ошибка в системе'
```

---

## 4. Управление платежами

### 4.1 Обзор платежной системы

#### Архитектура платежного движка
```mermaid
graph TD
    A[API Gateway] --> B[Payment Service]
    B --> C[Ledger Service]
    B --> D[AML Service]
    C --> E[PostgreSQL]
    D --> F[Sanctions DB]
    B --> G[Redis Cache]
    B --> H[Kafka Message Queue]
```

#### Типы платежей
- **Внутренние переводы** - между счетами в системе
- **Внешние переводы** - через банковские каналы (SWIFT, ACH, RTGS)
- **Криптовалютные операции** - Bitcoin, Ethereum
- **QR-код платежи** - по QR коду получателя
- **Регулярные платежи** - автоматические списания

### 4.2 Управление платежными каналами

#### Настройка банковских интеграций
```json
{
  "banking_channels": {
    "swift": {
      "enabled": true,
      "gateway_url": "https://swift-gateway.bank.com",
      "credentials": {
        "bank_id": "YOUR_BANK_ID",
        "api_key": "your_api_key"
      },
      "limits": {
        "daily_limit": 10000000,
        "transaction_limit": 500000
      }
    },
    "ach": {
      "enabled": true,
      "gateway_url": "https://ach-processor.com",
      "bank_routing": "123456789",
      "settlement_days": 1
    }
  }
}
```

#### Управление валютными курсами
```python
# Обновление валютных курсов
curl -X POST "https://api-gateway/admin/exchange-rates" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "base_currency": "USD",
    "rates": {
      "EUR": 0.85,
      "GBP": 0.73,
      "RUB": 75.50
    },
    "timestamp": "2025-11-03T19:36:10Z"
  }'
```

### 4.3 Управление рисками

#### Настройка лимитов
```sql
-- Создание лимитов для пользователя
INSERT INTO user_limits (
    user_id,
    daily_limit,
    monthly_limit,
    transaction_limit,
    currency
) VALUES (
    12345,
    100000.00,
    1000000.00,
    50000.00,
    'USD'
);
```

#### Автоматические проверки
```python
# Пример конфигурации рисковых правил
RISK_RULES = {
    'high_amount_threshold': {
        'amount': 100000,
        'action': 'manual_review',
        'require_aml_check': True
    },
    'velocity_check': {
        'transaction_count': 10,
        'time_window': 300,  # 5 minutes
        'action': 'block'
    },
    'geography_check': {
        'high_risk_countries': ['IR', 'KP', 'SY'],
        'action': 'enhance_kyc'
    }
}
```

### 4.4 Управление комиссиями

#### Настройка тарифных планов
```json
{
  "fee_structure": {
    "internal_transfer": {
      "flat_fee": 0.50,
      "percentage_fee": 0.001
    },
    "swift_transfer": {
      "flat_fee": 5.00,
      "percentage_fee": 0.005,
      "minimum_fee": 10.00,
      "maximum_fee": 50.00
    },
    "crypto_transfer": {
      "flat_fee": 2.00,
      "network_fee_estimate": 1.00
    }
  }
}
```

#### Управление комиссионными схемами
```bash
# Создание новой комиссионной схемы
curl -X POST "https://api-gateway/admin/fee-schemes" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Premium Scheme",
    "description": "Схема для VIP клиентов",
    "fees": {
      "internal_transfer": {"percentage": 0.0005},
      "swift_transfer": {"percentage": 0.003, "flat": 2.00}
    },
    "applies_to": ["vip_users"],
    "valid_from": "2025-11-01",
    "valid_to": "2025-12-31"
  }'
```

### 4.5 Управление статусами платежей

#### Возможные статусы
- `PENDING` - в ожидании обработки
- `PROCESSING` - в процессе выполнения
- `COMPLETED` - успешно завершен
- `FAILED` - завершен с ошибкой
- `CANCELLED` - отменен
- `REVERSED` - отменен (возврат средств)
- `REQUIRES_REVIEW` - требует проверки

#### Ручное управление статусами
```bash
# Принудительное изменение статуса платежа
curl -X PUT "https://api-gateway/admin/payments/{payment_id}/status" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "REQUIRES_REVIEW",
    "reason": "Manual review required due to amount threshold",
    "force_update": true
  }'
```

---

## 5. AML/KYC Case Management

### 5.1 Обзор AML/KYC системы

#### Компоненты системы
```mermaid
graph TD
    A[Transaction Monitoring] --> B[Risk Scoring Engine]
    B --> C[Sanctions Screening]
    C --> D[Case Management]
    D --> E[Investigation Tools]
    E --> F[Reporting Module]
    
    G[PEP Lists] --> C
    H[Watch Lists] --> C
    I[Adverse Media] --> C
```

### 5.2 Управление санкционными списками

#### Обновление санкционных списков
```bash
# Автоматическое обновление с OFAC
docker-compose exec aml-service python scripts/update_sanctions.py \
  --source ofac \
  --output /opt/data/sanctions/ofac.json

# Обновление с EU sanctions
docker-compose exec aml-service python scripts/update_sanctions.py \
  --source eu \
  --output /opt/data/sanctions/eu.json
```

#### Ручное добавление санкционных записей
```bash
curl -X POST "https://api-gateway/admin/sanctions" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Иванов Иван Иванович",
    "date_of_birth": "1980-01-01",
    "nationality": "RU",
    "source": "MANUAL",
    "risk_level": "HIGH",
    "notes": "Подозревается в отмывании денег"
  }'
```

### 5.3 Управление KYC процессами

#### Настройка KYC правил
```json
{
  "kyc_rules": {
    "individual": {
      "low_risk": {
        "required_documents": ["passport"],
        "automated_verification": true,
        "manual_review_threshold": 0
      },
      "high_risk": {
        "required_documents": ["passport", "utility_bill", "bank_statement"],
        "automated_verification": false,
        "manual_review_threshold": 100
      }
    },
    "corporate": {
      "required_documents": [
        "registration_certificate",
        "tax_certificate",
        "director_id",
        "proof_of_address"
      ],
      "enhanced_due_diligence": true
    }
  }
}
```

#### Управление KYC заявками
```sql
-- Просмотр заявок в ожидании
SELECT 
  k.id,
  k.user_id,
  k.status,
  k.created_at,
  k.risk_score,
  k.required_documents_count
FROM kyc_applications k
WHERE k.status = 'PENDING_REVIEW'
ORDER BY k.risk_score DESC, k.created_at ASC;
```

#### Одобрение/отклонение KYC
```bash
# Одобрение KYC заявки
curl -X POST "https://api-gateway/admin/kyc/{kyc_id}/approve" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "reviewer_notes": "Все документы проверены",
    "approve_level": "STANDARD",
    "valid_until": "2026-11-03"
  }'

# Отклонение KYC заявки
curl -X POST "https://api-gateway/admin/kyc/{kyc_id}/reject" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Недействительный паспорт",
    "documents_required": ["passport"],
    "allow_resubmission": true
  }'
```

### 5.4 Управление SAR (Suspicious Activity Reports)

#### Создание SAR
```bash
curl -X POST "https://api-gateway/admin/sar" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_id": 12345,
    "transaction_id": 67890,
    "suspicion_type": "STRUCTURING",
    "description": "Подозрительное дробление транзакций",
    "details": {
      "transaction_pattern": "multiple_small_amounts",
      "timeframe": "2025-10-01 to 2025-11-03",
      "total_amount": 95000,
      "transaction_count": 19
    },
    "urgency": "HIGH"
  }'
```

#### Управление расследованиями
```sql
-- Просмотр открытых дел
SELECT 
  c.id,
  c.case_number,
  c.subject_id,
  c.status,
  c.priority,
  c.created_at,
  c.assigned_to,
  COUNT(t.id) as task_count
FROM cases c
LEFT JOIN case_tasks t ON c.id = t.case_id AND t.status != 'COMPLETED'
WHERE c.status IN ('OPEN', 'INVESTIGATING')
GROUP BY c.id
ORDER BY c.priority DESC, c.created_at ASC;
```

### 5.5 Мониторинг транзакций

#### Настройка правил мониторинга
```python
# Пример настройки алертов
MONITORING_RULES = [
    {
        "name": "High Value Transactions",
        "condition": "amount > 100000",
        "action": "create_case",
        "priority": "HIGH"
    },
    {
        "name": "Rapid Transactions",
        "condition": "count > 10 AND time_window < 300",
        "action": "flag_for_review",
        "priority": "MEDIUM"
    },
    {
        "name": "Cross Border High Risk",
        "condition": "high_risk_country AND amount > 50000",
        "action": "enhanced_monitoring",
        "priority": "HIGH"
    }
]
```

#### Анализ аномального поведения
```sql
-- Выявление подозрительных паттернов
WITH suspicious_patterns AS (
  SELECT 
    user_id,
    COUNT(*) as transaction_count,
    SUM(amount) as total_amount,
    STDDEV(amount) as amount_stddev,
    MIN(created_at) as first_transaction,
    MAX(created_at) as last_transaction
  FROM payment_transactions
  WHERE created_at >= NOW() - INTERVAL '24 hours'
    AND amount > 50000
  GROUP BY user_id
  HAVING COUNT(*) > 5 OR STDDEV(amount) > 10000
)
SELECT * FROM suspicious_patterns
ORDER BY total_amount DESC;
```

---

## 6. Отчеты и аналитика

### 6.1 Обзор системы отчетности

#### Типы отчетов
- **Регуляторные отчеты** - для надзорных органов
- **Операционные отчеты** - для внутреннего использования
- **Бизнес-аналитика** - для принятия решений
- **Аудит отчеты** - для соответствия стандартам

### 6.2 Регуляторная отчетность

#### CTR (Currency Transaction Reports)
```sql
-- Генерация CTR отчета
SELECT 
  'CTR' as report_type,
  DATE_TRUNC('month', created_at) as report_period,
  COUNT(*) as transaction_count,
  SUM(amount) as total_amount,
  COUNT(DISTINCT user_id) as unique_users
FROM payment_transactions
WHERE amount >= 10000
  AND created_at >= DATE_TRUNC('month', NOW() - INTERVAL '1 month')
  AND created_at < DATE_TRUNC('month', NOW())
GROUP BY DATE_TRUNC('month', created_at)
ORDER BY report_period DESC;
```

#### SAR (Suspicious Activity Reports)
```sql
-- SAR отчет по типам подозрительной активности
SELECT 
  suspicion_type,
  COUNT(*) as case_count,
  AVG(risk_score) as avg_risk_score,
  COUNT(CASE WHEN status = 'CLOSED' THEN 1 END) as closed_cases
FROM sar_reports
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY suspicion_type
ORDER BY case_count DESC;
```

### 6.3 Бизнес-аналитика

#### Показатели эффективности
```python
# Метрики для дашборда
BUSINESS_METRICS = {
    'transaction_volume': {
        'daily_target': 1000000,
        'current_value': 850000,
        'variance': '-15%'
    },
    'user_growth': {
        'monthly_target': 500,
        'current_value': 430,
        'variance': '-14%'
    },
    'revenue': {
        'monthly_target': 50000,
        'current_value': 52000,
        'variance': '+4%'
    }
}
```

#### Анализ пользовательского поведения
```sql
-- Retention анализ
WITH cohort_data AS (
  SELECT 
    DATE_TRUNC('month', created_at) as cohort_month,
    user_id,
    COUNT(*) as month_1_transactions
  FROM payment_transactions
  WHERE created_at >= DATE_TRUNC('month', NOW() - INTERVAL '6 months')
  GROUP BY DATE_TRUNC('month', created_at), user_id
)
SELECT 
  cohort_month,
  COUNT(DISTINCT user_id) as total_users,
  COUNT(CASE WHEN month_1_transactions > 0 THEN user_id END) as retained_users,
  (COUNT(CASE WHEN month_1_transactions > 0 THEN user_id END) * 100.0 / 
   COUNT(DISTINCT user_id)) as retention_rate
FROM cohort_data
GROUP BY cohort_month
ORDER BY cohort_month DESC;
```

### 6.4 Операционная аналитика

#### Производительность системы
```sql
-- Время ответа API по эндпоинтам
SELECT 
  endpoint,
  DATE_TRUNC('hour', created_at) as hour,
  COUNT(*) as request_count,
  AVG(response_time_ms) as avg_response_time,
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time_ms) as p95_response_time
FROM api_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
  AND status_code < 400
GROUP BY endpoint, DATE_TRUNC('hour', created_at)
ORDER BY hour DESC, avg_response_time DESC;
```

#### Использование ресурсов
```bash
# Создание отчета о ресурсах
docker stats --no-stream --format \
  "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}" \
  > system_resources_report.txt
```

### 6.5 Настройка автоматической отчетности

#### Создание расписания отчетов
```json
{
  "report_schedules": [
    {
      "name": "Daily Transaction Summary",
      "schedule": "0 6 * * *",
      "report_type": "daily_summary",
      "recipients": ["ops@company.com"],
      "format": "pdf",
      "retention_days": 90
    },
    {
      "name": "Weekly AML Report",
      "schedule": "0 8 * * MON",
      "report_type": "aml_weekly",
      "recipients": ["compliance@company.com"],
      "format": "xlsx",
      "retention_days": 365
    }
  ]
}
```

#### Экспорт данных
```bash
# Экспорт транзакций в CSV
docker-compose exec postgres psql -d fintech_system \
  -c "\COPY (SELECT * FROM payment_transactions WHERE created_at >= NOW() - INTERVAL '1 day') \
  TO '/tmp/transactions.csv' DELIMITER ',' CSV HEADER;"

# Перенос файла
docker cp postgres_container:/tmp/transactions.csv ./reports/daily_transactions.csv
```

---

## 7. Troubleshooting и решение проблем

### 7.1 Диагностика системы

#### Проверка состояния сервисов
```bash
#!/bin/bash
# check_services.sh

services=("payment-service" "aml-service" "admin-portal" "api-gateway")
echo "Проверка состояния сервисов:"
echo "==============================="

for service in "${services[@]}"; do
    status=$(docker inspect --format='{{.State.Health.Status}}' $service 2>/dev/null || echo "not_found")
    echo "$service: $status"
done
```

#### Проверка подключений к БД
```bash
# Тест подключения к PostgreSQL
docker-compose exec postgres pg_isready -U admin_user -d fintech_system

# Тест подключения к Redis
docker-compose exec redis redis-cli ping

# Проверка очередей Kafka
docker-compose exec kafka kafka-topics --list --bootstrap-server localhost:9092
```

#### Проверка логов
```bash
# Просмотр логов конкретного сервиса
docker-compose logs -f --tail 100 payment-service

# Поиск ошибок в логах
docker-compose logs payment-service | grep -i error

# Логи за последние 24 часа
docker-compose logs --since 24h aml-service
```

### 7.2 Проблемы с базой данных

#### Медленные запросы
```sql
-- Поиск медленных запросов
SELECT 
  query,
  mean_exec_time,
  calls,
  total_exec_time,
  rows,
  100.0 * shared_blks_hit / NULLIF(shared_blks_hit + shared_blks_read, 0) AS hit_percent
FROM pg_stat_statements 
ORDER BY total_exec_time DESC 
LIMIT 10;
```

#### Блокировки
```sql
-- Просмотр активных блокировок
SELECT 
  a.datname,
  l.relation::regclass,
  l.transactionid,
  l.mode,
  l.locktype,
  page_extract_json(array_agg(page)) AS pages,
  l.virtualtransaction,
  l.pid,
  l.granted
FROM pg_stat_activity a
JOIN pg_locks l ON l.pid = a.pid
LEFT JOIN generate_series(1, 3) page ON page <= 3
WHERE a.datname = 'fintech_system'
GROUP BY a.datname, l.relation, l.transactionid, l.mode, l.locktype, 
         l.virtualtransaction, l.pid, l.granted
ORDER BY l.pid;
```

#### Решения проблем БД
```bash
# Перезапуск соединений
docker-compose exec postgres psql -d fintech_system \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity \
      WHERE state = 'idle in transaction' AND state_change < NOW() - INTERVAL '1 hour';"

# Обновление статистики
docker-compose exec postgres psql -d fintech_system -c "ANALYZE;"

# Переиндексация
docker-compose exec postgres psql -d fintech_system -c "REINDEX DATABASE fintech_system;"
```

### 7.3 Проблемы с платежами

#### Зависшие транзакции
```sql
-- Поиск зависших транзакций
SELECT 
  id,
  user_id,
  amount,
  status,
  created_at,
  EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 as minutes_in_queue
FROM payment_transactions
WHERE status IN ('PENDING', 'PROCESSING')
  AND created_at < NOW() - INTERVAL '30 minutes'
ORDER BY created_at ASC;

-- Принудительное завершение зависших транзакций
UPDATE payment_transactions
SET status = 'FAILED',
    error_message = 'Forced completion due to timeout',
    updated_at = NOW()
WHERE id IN (
  SELECT id FROM payment_transactions
  WHERE status IN ('PENDING', 'PROCESSING')
    AND created_at < NOW() - INTERVAL '1 hour'
);
```

#### Проблемы с валютными курсами
```bash
# Обновление курсов вручную
docker-compose exec payment-service python manage.py update_exchange_rates \
  --force --source=api

# Проверка актуальности курсов
curl -X GET "https://api-gateway/admin/exchange-rates/status" \
  -H "Authorization: Bearer {admin_token}"
```

### 7.4 AML/KYC проблемы

#### Проблемы с загрузкой санкционных списков
```bash
# Ручная загрузка санкционного списка
docker-compose exec aml-service python scripts/load_sanctions.py \
  --source ofac --file /tmp/ofac.csv --dry-run

# Проверка целостности данных
docker-compose exec aml-service python scripts/verify_sanctions_data.py
```

#### Проблемы с KYC заявками
```sql
-- Поиск заявок, застрявших в обработке
SELECT 
  k.id,
  k.user_id,
  k.status,
  k.created_at,
  CASE 
    WHEN k.status = 'PENDING_DOCUMENT_UPLOAD' THEN 'Документы не загружены'
    WHEN k.status = 'PENDING_VERIFICATION' THEN 'Ожидание верификации'
    WHEN k.status = 'PENDING_REVIEW' THEN 'Ожидание ручной проверки'
  END as issue
FROM kyc_applications k
WHERE k.created_at < NOW() - INTERVAL '24 hours'
  AND k.status NOT IN ('APPROVED', 'REJECTED')
ORDER BY k.created_at ASC;
```

### 7.5 Проблемы производительности

#### Высокая нагрузка CPU
```bash
# Анализ процессов с высоким CPU
docker stats --no-stream | sort -k3 -r | head -10

# Профилирование приложения
docker-compose exec payment-service python -m cProfile -o profile.prof app.py
```

#### Высокое использование памяти
```bash
# Анализ использования памяти
docker-compose exec payment-service ps aux --sort=-%mem | head

# Очистка кешей
docker-compose exec redis redis-cli FLUSHALL
```

#### Проблемы с сетью
```bash
# Проверка сетевых подключений
netstat -an | grep :8080 | wc -l

# Анализ сетевой производительности
docker-compose exec api-gateway curl -w "@curl-format.txt" -o /dev/null -s "http://payment-service:8001/health"
```

### 7.6 Восстановление после сбоев

#### Восстановление из бекапа
```bash
# Полный restore
./scripts/backup_restore.sh \
  --action=restore \
  --backup-file=backup_20251103.tar.gz \
  --restore-database=true \
  --restore-files=true \
  --confirm
```

#### Принудительный failover
```bash
# Ручной переход на резервный сервер
docker-compose -f docker-compose-dr.yml up -d

# Переключение трафика
./scripts/switch_traffic.sh --target=dr-cluster
```

#### Сброс состояния сервисов
```bash
# Остановка и очистка всех данных
docker-compose down -v
docker system prune -a --volumes

# Перезапуск с нуля
docker-compose up -d --build
```

---

## 8. Backup и восстановление

### 8.1 Стратегия резервного копирования

#### Типы резервных копий
- **Полный бекап** - еженедельно, полное копирование всех данных
- **Инкрементальный** - ежедневно, только изменения с последнего бекапа
- **Дифференциальный** - каждые 6 часов, изменения с последнего полного
- **Непрерывное копирование** - real-time репликация критичных данных

#### Расписание резервного копирования
```json
{
  "backup_schedule": {
    "full_backup": {
      "schedule": "0 2 * * 0",
      "retention": "90 days",
      "compression": "gzip",
      "encryption": "AES-256"
    },
    "incremental_backup": {
      "schedule": "0 2 * * 1-6",
      "retention": "30 days",
      "compression": "gzip"
    },
    "transaction_log_backup": {
      "schedule": "*/15 * * * *",
      "retention": "7 days"
    }
  }
}
```

### 8.2 Автоматизация резервного копирования

#### PostgreSQL Backup
```bash
#!/bin/bash
# backup_postgres.sh

BACKUP_DIR="/backup/postgres"
DATE=$(date +%Y%m%d_%H%M%S)
DATABASE="fintech_system"
USERNAME="admin_user"

# Создание директории для бекапа
mkdir -p $BACKUP_DIR/$DATE

# Полный дамп базы данных
pg_dump -h localhost -U $USERNAME -d $DATABASE \
  --verbose --clean --no-owner --no-privileges \
  --format=custom --compress=9 \
  --file=$BACKUP_DIR/$DATE/full_backup.sql

# Сжатие и шифрование
gzip $BACKUP_DIR/$DATE/full_backup.sql
openssl enc -aes-256-cbc -salt -in $BACKUP_DIR/$DATE/full_backup.sql.gz \
  -out $BACKUP_DIR/$DATE/full_backup.sql.gz.enc -k $BACKUP_PASSWORD

# Очистка оригинальных файлов
rm $BACKUP_DIR/$DATE/full_backup.sql.gz

# Upload в облачное хранилище
aws s3 cp $BACKUP_DIR/$DATE s3://fintech-backups/postgres/$DATE/ --recursive

# Очистка старых локальных бекапов
find $BACKUP_DIR -name "full_backup.sql.gz.enc" -mtime +30 -delete

echo "Backup completed: $DATE"
```

#### Настройка cron
```bash
# Добавление в crontab
(crontab -l 2>/dev/null; echo "0 2 * * 0 /opt/fintech-solution/scripts/backup_postgres.sh") | crontab -

# Полный бекап каждую неделю в воскресенье
# Инкрементальный ежедневно в 2:00
```

### 8.3 Восстановление данных

#### Восстановление PostgreSQL
```bash
#!/bin/bash
# restore_postgres.sh

BACKUP_DATE=$1
BACKUP_FILE="s3://fintech-backups/postgres/$BACKUP_DATE/full_backup.sql.gz.enc"

if [ -z "$BACKUP_DATE" ]; then
    echo "Usage: $0 <backup_date>"
    exit 1
fi

# Скачивание бекапа
echo "Downloading backup from $BACKUP_FILE..."
aws s3 cp $BACKUP_FILE /tmp/restore_backup.sql.gz.enc

# Дешифровка
echo "Decrypting backup..."
openssl enc -aes-256-cbc -d -in /tmp/restore_backup.sql.gz.enc \
  -out /tmp/restore_backup.sql.gz -k $BACKUP_PASSWORD

# Распаковка
echo "Extracting backup..."
gunzip /tmp/restore_backup.sql.gz

# Остановка приложений
docker-compose stop payment-service aml-service admin-portal

# Восстановление базы данных
echo "Restoring database..."
dropdb -h localhost -U admin_user fintech_system
createdb -h localhost -U admin_user fintech_system
psql -h localhost -U admin_user -d fintech_system -f /tmp/restore_backup.sql

# Очистка временных файлов
rm /tmp/restore_backup.sql.gz.enc /tmp/restore_backup.sql

# Запуск приложений
docker-compose start payment-service aml-service admin-portal

echo "Restore completed successfully"
```

#### Пошаговое восстановление
```bash
# 1. Проверка доступности бекапа
aws s3 ls s3://fintech-backups/postgres/20251103_020000/

# 2. Проверка целостности файла
aws s3api head-object --bucket fintech-backups \
  --key postgres/20251103_020000/full_backup.sql.gz.enc

# 3. Запуск восстановления
./scripts/restore_postgres.sh 20251103_020000

# 4. Проверка восстановления
docker-compose exec postgres psql -d fintech_system \
  -c "SELECT COUNT(*) FROM payment_transactions;"
```

### 8.4 Восстановление файлов

#### Backup файловой системы
```bash
#!/bin/bash
# backup_files.sh

SOURCE_DIRS=(
  "/opt/fintech-solution/configs"
  "/opt/fintech-solution/logs"
  "/opt/data/sanctions"
  "/opt/data/documents"
)

BACKUP_DIR="/backup/files"
DATE=$(date +%Y%m%d_%H%M%S)

for source_dir in "${SOURCE_DIRS[@]}"; do
  if [ -d "$source_dir" ]; then
    tar -czf "$BACKUP_DIR/$DATE/$(basename $source_dir).tar.gz" "$source_dir"
    aws s3 cp "$BACKUP_DIR/$DATE/$(basename $source_dir).tar.gz" \
      "s3://fintech-backups/files/$DATE/"
  fi
done

echo "Files backup completed: $DATE"
```

#### Восстановление конфигураций
```bash
# Восстановление конфигурационных файлов
./scripts/restore_files.sh 20251103_020000

# Восстановление только настроек
tar -xzf /backup/files/20251103_020000/configs.tar.gz -C /
systemctl restart fintech-*
```

### 8.5 Disaster Recovery

#### План аварийного восстановления
```yaml
# disaster_recovery_plan.yml
recovery_objectives:
  rto: "2 hours"   # Recovery Time Objective
  rpo: "15 min"    # Recovery Point Objective

dr_sites:
  primary:
    location: "Primary DC - Moscow"
    capacity: "100%"
    
  secondary:
    location: "DR Site - St. Petersburg"  
    capacity: "50%"
    activation_time: "30 minutes"

recovery_procedures:
  1_check_failure:
    command: "check_primary_health.sh"
    timeout: "5 minutes"
    
  2_activate_dr_site:
    command: "activate_dr_site.sh"
    timeout: "30 minutes"
    
  3_update_dns:
    command: "update_dns.sh"
    timeout: "15 minutes"
    
  4_restore_data:
    command: "restore_from_backup.sh"
    timeout: "45 minutes"
```

#### Автоматический failover
```bash
#!/bin/bash
# automated_failover.sh

PRIMARY_HEALTH_URL="http://primary:8080/health"
CHECK_INTERVAL=30
MAX_CONSECUTIVE_FAILURES=3

fail_count=0

while true; do
  if curl -f -s $PRIMARY_HEALTH_URL > /dev/null; then
    fail_count=0
    echo "$(date): Primary site is healthy"
  else
    fail_count=$((fail_count + 1))
    echo "$(date): Primary health check failed ($fail_count/$MAX_CONSECUTIVE_FAILURES)"
    
    if [ $fail_count -ge $MAX_CONSECUTIVE_FAILURES ]; then
      echo "$(date): Initiating failover to DR site"
      
      # Activate DR site
      ./scripts/activate_dr_site.sh
      
      # Update DNS records
      ./scripts/update_dns_to_dr.sh
      
      # Notify stakeholders
      ./scripts/notify_failover.sh
      
      break
    fi
  fi
  
  sleep $CHECK_INTERVAL
done
```

### 8.6 Тестирование восстановления

#### Регулярные тесты DR
```bash
#!/bin/bash
# test_disaster_recovery.sh

TEST_DATE=$(date +%Y%m%d_%H%M%S)
LOG_FILE="/var/log/dr_test_$TEST_DATE.log"

echo "Starting DR test at $(date)" | tee $LOG_FILE

# 1. Test backup integrity
echo "Testing backup integrity..." | tee -a $LOG_FILE
./scripts/verify_backup.sh latest 2>&1 | tee -a $LOG_FILE

# 2. Test restore procedure in isolated environment
echo "Testing restore procedure..." | tee -a $LOG_FILE
docker-compose -f docker-compose.test.yml up -d
./scripts/restore_from_test_backup.sh 2>&1 | tee -a $LOG_FILE

# 3. Verify application functionality
echo "Testing application functionality..." | tee -a $LOG_FILE
./scripts/test_api_endpoints.sh 2>&1 | tee -a $LOG_FILE

# 4. Cleanup test environment
echo "Cleaning up test environment..." | tee -a $LOG_FILE
docker-compose -f docker-compose.test.yml down -v

echo "DR test completed at $(date)" | tee -a $LOG_FILE
```

---

## 9. Security procedures

### 9.1 Управление доступом

#### Принципы безопасности
- **Least Privilege** - минимальные необходимые права
- **Defense in Depth** - многослойная защита
- **Zero Trust** - проверка каждого запроса
- **Principle of Separation** - разделение обязанностей

#### Настройка RBAC (Role-Based Access Control)
```python
# Пример конфигурации ролей
ROLES = {
    'super_admin': {
        'description': 'Полные права доступа',
        'permissions': [
            'users:*',
            'system:*', 
            'finance:*',
            'reports:*',
            'security:*'
        ],
        'ip_restrictions': None,
        'time_restrictions': None,
        'mfa_required': True
    },
    
    'compliance_officer': {
        'description': 'Сотрудник комплаенса',
        'permissions': [
            'aml:read', 'aml:write',
            'kyc:read', 'kyc:write',
            'sanctions:read',
            'reports:aml:*'
        ],
        'ip_restrictions': ['10.0.0.0/8', '172.16.0.0/12'],
        'time_restrictions': {'start': '08:00', 'end': '18:00', 'timezone': 'UTC'},
        'mfa_required': True
    },
    
    'operations_user': {
        'description': 'Операционный сотрудник',
        'permissions': [
            'payments:read', 'payments:approve',
            'transactions:read',
            'users:read'
        ],
        'ip_restrictions': ['10.0.0.0/8'],
        'time_restrictions': {'start': '06:00', 'end': '22:00', 'timezone': 'UTC'},
        'mfa_required': True
    }
}
```

#### Управление привилегированными аккаунтами
```bash
# Создание привилегированного аккаунта
curl -X POST "https://api-gateway/admin/privileged-accounts" \
  -H "Authorization: Bearer {super_admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "service_account_payments",
    "role": "system_service",
    "description": "Service account for payment processing",
    "expires_at": "2025-12-31T23:59:59Z",
    "required_approvals": 2,
    "session_timeout": 1800
  }'
```

### 9.2 Аутентификация и авторизация

#### MFA (Multi-Factor Authentication)
```json
{
  "mfa_config": {
    "enabled": true,
    "methods": ["totp", "sms", "email"],
    "backup_codes_count": 10,
    "recovery_email_required": true,
    "device_tracking": true
  }
}
```

#### JWT токены
```python
# Конфигурация JWT
JWT_CONFIG = {
    "algorithm": "RS256",
    "access_token_expire_minutes": 15,
    "refresh_token_expire_days": 30,
    "issuer": "fintech-system",
    "audience": "fintech-users",
    "key_rotation_interval_days": 90
}
```

#### OAuth2 настройки
```yaml
# oauth2_config.yaml
oauth2:
  clients:
    - client_id: "admin_portal"
      client_secret: "${ADMIN_PORTAL_CLIENT_SECRET}"
      grant_types: ["authorization_code"]
      redirect_uris: ["https://admin.company.com/oauth/callback"]
      scopes: ["admin", "read", "write"]
    
  providers:
    google:
      enabled: true
      client_id: "${GOOGLE_CLIENT_ID}"
      client_secret: "${GOOGLE_CLIENT_SECRET}"
      
    active_directory:
      enabled: true
      client_id: "${AD_CLIENT_ID}"
      client_secret: "${AD_CLIENT_SECRET}"
      tenant_id: "${AD_TENANT_ID}"
```

### 9.3 Шифрование данных

#### Шифрование в покое (Encryption at Rest)
```bash
# Настройка LUKS шифрования для дисков
cryptsetup luksFormat /dev/sdb
cryptsetup luksOpen /dev/sdb encrypted_data
mkfs.ext4 /dev/mapper/encrypted_data
mount /dev/mapper/encrypted_data /opt/data
echo "/dev/sdb /dev/mapper/encrypted_data none luks 0 0" >> /etc/crypttab
echo "/dev/mapper/encrypted_data /opt/data ext4 defaults 0 2" >> /etc/fstab
```

#### Шифрование в передаче (Encryption in Transit)
```nginx
# nginx.conf - SSL/TLS настройки
server {
    listen 443 ssl http2;
    server_name api.company.com;
    
    ssl_certificate /etc/ssl/certs/company.crt;
    ssl_certificate_key /etc/ssl/private/company.key;
    
    # TLS настройки
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    
    # HSTS
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
    # OCSP Stapling
    ssl_stapling on;
    ssl_stapling_verify on;
    resolver 8.8.8.8 8.8.4.4 valid=300s;
    resolver_timeout 5s;
}
```

#### Шифрование базы данных
```sql
-- Включение шифрования для конкретных колонок
ALTER TABLE users ADD COLUMN email_encrypted bytea;
ALTER TABLE users ADD COLUMN phone_encrypted bytea;

-- Пример функции шифрования
CREATE OR REPLACE FUNCTION encrypt_sensitive_data(data text)
RETURNS bytea AS $$
BEGIN
    RETURN pgp_sym_encrypt(data, current_setting('app.encryption_key'));
END;
$$ LANGUAGE plpgsql;
```

### 9.4 Мониторинг безопасности

#### Audit логирование
```sql
-- Создание таблицы для аудит логов
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id VARCHAR(100),
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Индексы для производительности
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
```

#### Обнаружение вторжений
```python
# Настройка IDS правил
SECURITY_RULES = [
    {
        "name": "Multiple failed login attempts",
        "condition": "failed_logins > 5 AND time_window < 300",
        "action": "block_ip",
        "duration": 3600
    },
    {
        "name": "Privilege escalation attempt", 
        "condition": "role_changes > 0 AND user.is_admin == false",
        "action": "alert_admin",
        "severity": "high"
    },
    {
        "name": "Unusual access patterns",
        "condition": "access_frequency > normal * 3",
        "action": "require_additional_auth",
        "duration": 1800
    }
]
```

#### SIEM интеграция
```bash
# Отправка логов в SIEM
docker-compose exec api-gateway python scripts/send_logs_to_siem.py \
  --siem-endpoint=https://siem.company.com/api/v1/ingest \
  --siem-token=$SIEM_TOKEN \
  --batch-size=1000 \
  --interval=60
```

### 9.5 Управление уязвимостями

#### Сканирование уязвимостей
```bash
#!/bin/bash
# vulnerability_scan.sh

# Сканирование контейнеров
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  aquasec/trivy image fintech-payment-service:latest > vuln_report.json

# Сканирование инфраструктуры
nmap -sS -O target.company.com > network_scan.txt

# Сканирование веб-приложений  
docker run --rm -v $(pwd):/workspace/ \
  owasp/zap2docker-stable zap-baseline.py -t https://admin.company.com
```

#### Управление патчами
```bash
#!/bin/bash
# update_patches.sh

# Обновление системы
apt update && apt list --upgradable
apt upgrade -y

# Обновление Docker образов
docker-compose pull
docker-compose up -d

# Проверка версий
docker images | grep fintech

# Перезапуск сервисов при необходимости
docker-compose restart
```

### 9.6 Реагирование на инциденты

#### План реагирования
```yaml
# incident_response_plan.yml
incident_levels:
  level_1:
    name: "Low"
    description: "Minor issues, no data exposure"
    response_time: "4 hours"
    escalation_required: false
    
  level_2:
    name: "Medium"
    description: "Service disruption, limited impact"
    response_time: "1 hour"
    escalation_required: true
    
  level_3:
    name: "High"
    description: "Data breach or major service outage"
    response_time: "15 minutes"
    escalation_required: true
    ciso_notification: true

response_procedures:
  1_detect:
    - "Alert received"
    - "Verify incident"
    - "Classify severity"
    
  2_contain:
    - "Isolate affected systems"
    - "Preserve evidence"
    - "Implement temporary fixes"
    
  3_eradicate:
    - "Remove threat"
    - "Patch vulnerabilities"
    - "Update security controls"
    
  4_recover:
    - "Restore services"
    - "Verify system integrity"
    - "Monitor for recurring issues"
    
  5_learn:
    - "Post-incident review"
    - "Update procedures"
    - "Security improvements"
```

#### Автоматизированное реагирование
```bash
#!/bin/bash
# automated_incident_response.sh

INCIDENT_ID=$1
SEVERITY=$2

echo "Processing incident $INCIDENT_ID with severity $SEVERITY"

case $SEVERITY in
  "high")
    # Немедленные действия
    ./scripts/isolate_affected_systems.sh
    ./scripts/notify_incident_team.sh "$INCIDENT_ID"
    ./scripts/preserve_evidence.sh "$INCIDENT_ID"
    ;;
  "medium") 
    # Стандартные действия
    ./scripts/validate_incident.sh "$INCIDENT_ID"
    ./scripts/temporary_fix.sh "$INCIDENT_ID"
    ;;
  "low")
    # Логирование для анализа
    ./scripts/log_incident.sh "$INCIDENT_ID"
    ;;
esac
```

#### Форензика
```bash
# Сбор доказательств
./scripts/collect_evidence.sh \
  --incident-id="INC-2025-1103" \
  --preserve-memory=true \
  --capture-network=true \
  --collect-logs=true

# Создание образа системы
docker commit payment-service fintech-payment-service-evidence
docker save fintech-payment-service-evidence | gzip > evidence_image.tar.gz
```

---

## 10. Performance tuning

### 10.1 Оптимизация базы данных

#### PostgreSQL настройки
```sql
-- /etc/postgresql/13/main/postgresql.conf
shared_buffers = 8GB
effective_cache_size = 24GB
work_mem = 64MB
maintenance_work_mem = 2GB
wal_buffers = 64MB
checkpoint_completion_target = 0.9
random_page_cost = 1.1
effective_io_concurrency = 200
max_worker_processes = 16
max_parallel_workers_per_gather = 4
max_parallel_workers = 16
max_parallel_maintenance_workers = 4
```

#### Оптимизация запросов
```sql
-- Создание оптимальных индексов
CREATE INDEX CONCURRENTLY idx_payments_user_date 
ON payment_transactions (user_id, created_at) 
WHERE status = 'COMPLETED';

CREATE INDEX CONCURRENTLY idx_payments_amount_date 
ON payment_transactions (amount, created_at) 
INCLUDE (user_id, status);

-- Партиционирование больших таблиц
CREATE TABLE payment_transactions_2025 PARTITION OF payment_transactions
FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');

-- Автоматическое создание партиций
CREATE OR REPLACE FUNCTION create_monthly_partition()
RETURNS void AS $$
DECLARE
    partition_name text;
    start_date date;
    end_date date;
BEGIN
    start_date := date_trunc('month', CURRENT_DATE + INTERVAL '1 month');
    end_date := start_date + INTERVAL '1 month';
    partition_name := 'payment_transactions_' || to_char(start_date, 'YYYY_MM');
    
    EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF payment_transactions
                    FOR VALUES FROM (%L) TO (%L)',
                   partition_name, start_date, end_date);
END;
$$ LANGUAGE plpgsql;
```

#### Мониторинг производительности БД
```sql
-- Просмотр активных запросов
SELECT 
  pid,
  now() - pg_stat_activity.query_start AS duration,
  query,
  state
FROM pg_stat_activity
WHERE state != 'idle'
ORDER BY duration DESC;

-- Анализ использования индексов
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_tup_read,
  idx_tup_fetch,
  idx_scan
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Размеры таблиц и индексов
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) as index_size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### 10.2 Кэширование

#### Redis конфигурация
```bash
# /etc/redis/redis.conf
maxmemory 8gb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
appendonly yes
appendfsync everysec
```

#### Уровни кэширования
```python
# Многоуровневое кэширование
CACHE_CONFIG = {
    'L1_cache': {
        'type': 'in_memory',
        'size': 1000,
        'ttl': 300
    },
    'L2_cache': {
        'type': 'redis',
        'cluster_nodes': ['redis1:6379', 'redis2:6379', 'redis3:6379'],
        'ttl': 3600
    },
    'L3_cache': {
        'type': 'database',
        'table': 'cache_long_term',
        'ttl': 86400
    }
}
```

#### Стратегии кэширования
```python
# Cache-aside pattern
def get_user_profile(user_id):
    # 1. Check L1 cache
    cache_key = f"user:{user_id}"
    user_profile = l1_cache.get(cache_key)
    
    if user_profile is None:
        # 2. Check L2 cache
        user_profile = redis_client.get(cache_key)
        
        if user_profile is None:
            # 3. Load from database
            user_profile = database.get_user(user_id)
            
            # 4. Populate caches
            l1_cache.set(cache_key, user_profile, ttl=300)
            redis_client.setex(cache_key, 3600, user_profile)
    
    return user_profile
```

### 10.3 Оптимизация API

#### Ограничение частоты запросов
```python
# rate_limiting.py
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(
    app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="redis://redis:6379"
)

@app.route("/api/payments")
@limiter.limit("100 per hour")
@limiter.limit("10 per minute")
def get_payments():
    # API logic here
    pass
```

#### Пагинация и фильтрация
```sql
-- Оптимизированная пагинация с индексами
SELECT id, user_id, amount, status, created_at
FROM payment_transactions
WHERE created_at < :cursor
ORDER BY created_at DESC
LIMIT :limit;

-- Создание курсора для следующей страницы
SELECT MIN(created_at) as next_cursor
FROM (
    SELECT created_at
    FROM payment_transactions
    ORDER BY created_at DESC
    LIMIT :limit
) page_results;
```

### 10.4 Оптимизация сервисов

#### Настройка пула соединений
```python
# connection_pool.py
DATABASE_POOL_CONFIG = {
    'pool_size': 20,
    'max_overflow': 30,
    'pool_timeout': 30,
    'pool_recycle': 3600,
    'pool_pre_ping': True
}

# SQLAlchemy connection
engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    **DATABASE_POOL_CONFIG
)
```

#### Асинхронная обработка
```python
# async_processing.py
import asyncio
from concurrent.futures import ThreadPoolExecutor

async def process_payments_batch(payment_ids):
    loop = asyncio.get_event_loop()
    
    with ThreadPoolExecutor(max_workers=10) as executor:
        tasks = [
            loop.run_in_executor(executor, process_single_payment, pid)
            for pid in payment_ids
        ]
        
        results = await asyncio.gather(*tasks)
        return results

async def main():
    payment_batch = get_pending_payments(batch_size=1000)
    
    # Process in chunks to avoid overwhelming resources
    for i in range(0, len(payment_batch), 100):
        chunk = payment_batch[i:i+100]
        await process_payments_batch(chunk)
```

### 10.5 Мониторинг производительности

#### APM (Application Performance Monitoring)
```python
# apm_instrumentation.py
from opentelemetry import trace
from opentelemetry.exporter.jaeger.thrift import JaegerExporter

tracer = trace.get_tracer(__name__)

def track_performance(func):
    def wrapper(*args, **kwargs):
        with tracer.start_as_current_span(func.__name__):
            start_time = time.time()
            result = func(*args, **kwargs)
            
            duration = time.time() - start_time
            
            # Custom metrics
            metrics.increment(f"{func.__name}_calls")
            metrics.histogram(f"{func.__name}_duration", duration)
            
            if duration > 1.0:  # Alert for slow operations
                logger.warning(f"Slow operation detected: {func.__name} took {duration:.2f}s")
            
            return result
    return wrapper

@track_performance
def process_payment(payment_data):
    # Payment processing logic
    pass
```

#### Профилирование
```python
# profiling.py
import cProfile
import pstats
import io

def profile_function(func, *args, **kwargs):
    pr = cProfile.Profile()
    pr.enable()
    
    result = func(*args, **kwargs)
    
    pr.disable()
    
    # Save profiling results
    s = io.StringIO()
    ps = pstats.Stats(pr, stream=s).sort_stats('cumulative')
    ps.print_stats()
    
    with open(f'profile_{func.__name__}.txt', 'w') as f:
        f.write(s.getvalue())
    
    return result
```

### 10.6 Оптимизация Docker контейнеров

#### Многоэтапная сборка
```dockerfile
# Dockerfile.optimized
# Stage 1: Build
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Stage 2: Production
FROM node:18-alpine AS production
RUN apk add --no-cache dumb-init
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs package*.json ./

USER nodejs
EXPOSE 8000
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
```

#### Оптимизация ресурсов
```yaml
# docker-compose.yml ресурсы
version: '3.8'
services:
  payment-service:
    image: fintech-payment-service:latest
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 2G
        reservations:
          cpus: '1.0'
          memory: 1G
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

### 10.7 Нагрузочное тестирование

#### JMeter конфигурация
```xml
<!-- load_test_plan.jmx -->
<?xml version="1.0"?>
<jmeterTestPlan version="1.2">
  <hashTree>
    <TestPlan>
      <stringProp name="TestPlan.comments">Fintech System Load Test</stringProp>
      <boolProp name="TestPlan.functional_mode">false</boolProp>
      <boolProp name="TestPlan.tearDown_on_shutdown">true</boolProp>
      <stringProp name="TestPlan.user_define_classpath"></stringProp>
      
      <ThreadGroup>
        <stringProp name="ThreadGroup.on_sample_error">continue</stringProp>
        <stringProp name="ThreadGroup.num_threads">100</stringProp>
        <stringProp name="ThreadGroup.ramp_time">60</stringProp>
        <longProp name="ThreadGroup.start_time">1699020000000</longProp>
        <longProp name="ThreadGroup.end_time">1699023600000</longProp>
        <boolProp name="ThreadGroup.scheduler">false</boolProp>
        <stringProp name="ThreadGroup.duration"></stringProp>
        <stringProp name="ThreadGroup.delay"></stringProp>
      </ThreadGroup>
    </TestPlan>
  </hashTree>
</jmeterTestPlan>
```

#### Автоматизированное тестирование
```bash
#!/bin/bash
# load_test.sh

JMETER_HOME=/opt/jmeter
TEST_PLAN=load_test_plan.jmx
RESULTS_FILE=results_$(date +%Y%m%d_%H%M%S).jtl

echo "Starting load test..."

# Выполнение теста
$JMETER_HOME/bin/jmeter -n \
  -t $TEST_PLAN \
  -l $RESULTS_FILE \
  -e \
  -o html_report/

# Анализ результатов
$JMETER_HOME/bin/JMeterPluginsCMD.sh \
  -j $RESULTS_FILE \
  -o load_test_analysis.csv \
  -l $RESULTS_FILE

echo "Load test completed. Report generated in html_report/"
```

---

## Заключение

Данное руководство администратора предоставляет полную информацию для управления финтех системой. Регулярно обновляйте документацию и следуйте лучшим практикам безопасности и производительности.

**Поддержка:**
- Email: admin@company.com
- Телефон: +7 (495) 123-45-67
- Документация: https://docs.company.com

**Автор:** Искандер  
**Версия документа:** 1.0  
**Дата последнего обновления:** 2025-11-03  

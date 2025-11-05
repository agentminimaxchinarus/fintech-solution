# 🚀 Полное руководство по развертыванию на Vercel + Railway + Supabase

**Автор**: Искандер  
**Дата**: 03.11.2025  
**Проект**: Финтех Решение - Enterprise-grade платежная система  
**Платформы**: Vercel (Frontend) + Railway (Backend) + Supabase (Database/Auth)  
**Стоимость**: $0/месяц  
**Время настройки**: 2-4 часа  

---

## 📋 Содержание

1. [Подготовка к развертыванию](#1-подготовка-к-развертыванию)
2. [Настройка Supabase](#2-настройка-supabase)
3. [Настройка Railway](#3-настройка-railway)
4. [Настройка Vercel](#4-настройка-vercel)
5. [Проверка и тестирование](#5-проверка-и-тестирование)
6. [Устранение неполадок](#6-устранение-неполадок)

---

## 1. Подготовка к развертыванию

### 1.1 Необходимые аккаунты

Создайте бесплатные аккаунты на следующих платформах:

- ✅ **Supabase**: https://supabase.com/
- ✅ **Railway**: https://railway.app/
- ✅ **Vercel**: https://vercel.com/
- ✅ **GitHub**: https://github.com/ (для хранения кода)

### 1.2 Подготовка репозитория

```bash
# 1. Инициализируйте git репозиторий
cd "Финтех Решение"
git init

# 2. Создайте .gitignore
cat > .gitignore << 'EOF'
# Зависимости
node_modules/
.pnpm-store/
pnpm-lock.yaml

# Сборка
dist/
build/
.next/
out/

# Переменные окружения
.env
.env.local
.env.*.local

# Логи
logs/
*.log
npm-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Временные файлы
tmp/
temp/
*.tmp

# Тестирование
coverage/
.nyc_output/
EOF

# 3. Создайте первый коммит
git add .
git commit -m "Initial commit: Финтех Решение"

# 4. Создайте репозиторий на GitHub и загрузите код
# Перейдите на https://github.com/new и создайте новый репозиторий
# Затем выполните:
git remote add origin https://github.com/ваш-username/fintech-solution.git
git branch -M main
git push -u origin main
```

### 1.3 Архитектура развертывания

```
┌─────────────────────────────────────────────────────────────┐
│                        ПОЛЬЗОВАТЕЛИ                          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                     VERCEL (Frontend)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Main App     │  │ Admin Panel  │  │ B2B Portal   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   RAILWAY (Backend API)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ API Gateway  │  │ Payments     │  │ User Service │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐                         │
│  │ Settlement   │  │ AML Service  │                         │
│  └──────────────┘  └──────────────┘                         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                SUPABASE (Database + Auth)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ PostgreSQL   │  │ Auth Service │  │ Storage      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Настройка Supabase

### 2.1 Создание проекта

1. Перейдите на https://app.supabase.com/
2. Нажмите **"New project"**
3. Заполните информацию:
   - **Name**: `fintech-solution`
   - **Database Password**: создайте надежный пароль (сохраните его!)
   - **Region**: выберите ближайший к вашим пользователям (например, `Europe West (Ireland)`)
   - **Pricing Plan**: `Free` (0$/месяц)
4. Нажмите **"Create new project"**
5. Дождитесь создания проекта (1-2 минуты)

### 2.2 Получение API ключей

1. Перейдите в **Settings → API**
2. Скопируйте следующие данные:

```bash
# Project URL
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co

# Project API keys
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

3. Перейдите в **Settings → Database**
4. Скопируйте **Connection string** (URI):

```bash
SUPABASE_DB_URL=postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxxx.supabase.co:5432/postgres
```

⚠️ **ВАЖНО**: Замените `[YOUR-PASSWORD]` на ваш пароль базы данных!

### 2.3 Создание схемы базы данных

1. Перейдите в **SQL Editor**
2. Создайте новый запрос и выполните следующий SQL:

```sql
-- ============================================
-- ФИНТЕХ РЕШЕНИЕ - СХЕМА БАЗЫ ДАННЫХ
-- ============================================
-- Автор: Искандер
-- Дата: 03.11.2025
-- ============================================

-- Включить расширения
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50) UNIQUE,
    full_name VARCHAR(255),
    kyc_status VARCHAR(50) DEFAULT 'pending',
    kyc_verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    deleted_at TIMESTAMP,
    metadata JSONB DEFAULT '{}'::JSONB
);

-- Таблица кошельков
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    balance DECIMAL(20, 8) NOT NULL DEFAULT 0,
    available_balance DECIMAL(20, 8) NOT NULL DEFAULT 0,
    frozen_balance DECIMAL(20, 8) NOT NULL DEFAULT 0,
    wallet_type VARCHAR(50) DEFAULT 'personal',
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, currency)
);

-- Таблица транзакций
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    wallet_id UUID REFERENCES wallets(id),
    transaction_type VARCHAR(50) NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    description TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,
    failed_at TIMESTAMP,
    failure_reason TEXT
);

-- Таблица платежей
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID REFERENCES transactions(id),
    user_id UUID REFERENCES users(id),
    merchant_id UUID,
    payment_method VARCHAR(50) NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    fee DECIMAL(20, 8) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    payment_gateway VARCHAR(100),
    gateway_transaction_id VARCHAR(255),
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    processed_at TIMESTAMP,
    refunded_at TIMESTAMP
);

-- Таблица переводов P2P
CREATE TABLE IF NOT EXISTS p2p_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID REFERENCES users(id),
    recipient_id UUID REFERENCES users(id),
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    fee DECIMAL(20, 8) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,
    cancelled_at TIMESTAMP
);

-- Таблица AML проверок
CREATE TABLE IF NOT EXISTS aml_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    transaction_id UUID REFERENCES transactions(id),
    check_type VARCHAR(50) NOT NULL,
    risk_score DECIMAL(5, 2),
    status VARCHAR(50) DEFAULT 'pending',
    result JSONB DEFAULT '{}'::JSONB,
    checked_at TIMESTAMP DEFAULT NOW(),
    reviewed_by UUID,
    reviewed_at TIMESTAMP,
    notes TEXT
);

-- Таблица расчетов
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id UUID,
    settlement_date DATE NOT NULL,
    total_amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    fee DECIMAL(20, 8) DEFAULT 0,
    net_amount DECIMAL(20, 8) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    payment_details JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    processed_at TIMESTAMP
);

-- Таблица логов аудита
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    ip_address INET,
    user_agent TEXT,
    changes JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Индексы для производительности
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_wallets_user_id ON wallets(user_id);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_p2p_sender ON p2p_transfers(sender_id);
CREATE INDEX idx_p2p_recipient ON p2p_transfers(recipient_id);
CREATE INDEX idx_aml_user ON aml_checks(user_id);
CREATE INDEX idx_aml_transaction ON aml_checks(transaction_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- Функции обновления timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггеры для автоматического обновления updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE p2p_transfers ENABLE ROW LEVEL SECURITY;

-- Политики безопасности
CREATE POLICY "Users can view their own data" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own data" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view their own wallets" ON wallets
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own transactions" ON transactions
    FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- КОНЕЦ СХЕМЫ
-- ============================================
```

3. Нажмите **"Run"** для выполнения запроса
4. Убедитесь, что все таблицы созданы успешно

### 2.4 Настройка Authentication

1. Перейдите в **Authentication → Providers**
2. Включите нужные провайдеры:
   - ✅ **Email** (уже включен)
   - ✅ **Phone** (для SMS авторизации)
   - ⭐ **Google** (опционально)
   - ⭐ **Facebook** (опционально)

3. Настройте Email Templates:
   - Перейдите в **Authentication → Email Templates**
   - Настройте шаблоны для:
     - Confirm signup
     - Invite user
     - Magic Link
     - Change Email Address
     - Reset Password

### 2.5 Настройка Storage

1. Перейдите в **Storage**
2. Создайте новые buckets:

```sql
-- Выполните в SQL Editor
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('documents', 'documents', false),
    ('avatars', 'avatars', true),
    ('receipts', 'receipts', false);
```

3. Настройте политики доступа:

```sql
-- Политика для загрузки аватаров
CREATE POLICY "Users can upload avatars" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Политика для просмотра аватаров
CREATE POLICY "Avatars are publicly accessible" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'avatars');

-- Политика для загрузки документов
CREATE POLICY "Users can upload documents" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Политика для просмотра своих документов
CREATE POLICY "Users can view their documents" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
```

### 2.6 Настройка Edge Functions (опционально)

Для продвинутых сценариев можно создать Edge Functions в Supabase:

```bash
# Установите Supabase CLI
npm install -g supabase

# Инициализируйте проект
supabase init

# Создайте Edge Function
supabase functions new payment-webhook

# Разверните функцию
supabase functions deploy payment-webhook --project-ref your-project-ref
```

---

## 3. Настройка Railway

### 3.1 Создание проекта

1. Перейдите на https://railway.app/
2. Нажмите **"Start a New Project"**
3. Выберите **"Deploy from GitHub repo"**
4. Авторизуйтесь через GitHub и выберите ваш репозиторий `fintech-solution`
5. Railway автоматически обнаружит структуру проекта

### 3.2 Создание сервисов

Railway позволяет развернуть несколько сервисов в одном проекте. Создайте отдельный сервис для каждого микросервиса:

#### 3.2.1 API Gateway

1. В проекте Railway нажмите **"+ New"** → **"Service"**
2. Выберите **"GitHub Repo"** → ваш репозиторий
3. Настройки:
   - **Name**: `api-gateway`
   - **Root Directory**: `src/api-gateway`
   - **Build Command**: (оставьте пустым, Railway автоопределит)
   - **Start Command**: `node index.js` или `npm start`

4. Добавьте переменные окружения:
   ```
   NODE_ENV=production
   PORT=8080
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   SUPABASE_URL=[ваш-supabase-url]
   SUPABASE_SERVICE_ROLE_KEY=[ваш-service-role-key]
   JWT_SECRET=[ваш-jwt-secret]
   ```

5. Включите **Public Networking**:
   - Перейдите в **Settings** → **Networking**
   - Нажмите **"Generate Domain"**
   - Скопируйте URL (например, `api-gateway.up.railway.app`)

#### 3.2.2 Payments Service

Повторите те же шаги для `src/acquiring-gateway`:
- **Name**: `payments-service`
- **Root Directory**: `src/acquiring-gateway`
- Переменные окружения:
  ```
  NODE_ENV=production
  PORT=8081
  DATABASE_URL=${{Postgres.DATABASE_URL}}
  STRIPE_SECRET_KEY=[ваш-stripe-key]
  PAYPAL_CLIENT_ID=[ваш-paypal-id]
  ```

#### 3.2.3 User Service

Для `src/wallets-service`:
- **Name**: `user-service`
- **Root Directory**: `src/wallets-service`
- Переменные окружения:
  ```
  NODE_ENV=production
  PORT=8082
  DATABASE_URL=${{Postgres.DATABASE_URL}}
  ```

#### 3.2.4 Settlement Service

Для `src/settlement-hub`:
- **Name**: `settlement-service`
- **Root Directory**: `src/settlement-hub`

#### 3.2.5 AML Service

Для `src/aml-kyb-service`:
- **Name**: `aml-service`
- **Root Directory**: `src/aml-kyb-service`

### 3.3 Добавление PostgreSQL (опционально)

⚠️ **Примечание**: Мы уже используем Supabase для базы данных, но если нужна отдельная БД:

1. Нажмите **"+ New"** → **"Database"** → **"Add PostgreSQL"**
2. Railway автоматически создаст базу данных
3. Переменная `DATABASE_URL` будет доступна всем сервисам как `${{Postgres.DATABASE_URL}}`

### 3.4 Добавление Redis

1. Нажмите **"+ New"** → **"Database"** → **"Add Redis"**
2. Railway создаст Redis инстанс
3. Используйте `${{Redis.REDIS_URL}}` в ваших сервисах

### 3.5 Настройка Kafka (опционально)

Railway не предоставляет Kafka напрямую. Используйте внешний сервис:

#### Вариант 1: Upstash Kafka (Бесплатный план)

1. Создайте аккаунт на https://upstash.com/
2. Создайте Kafka кластер
3. Получите данные подключения:
   ```
   KAFKA_BROKERS=grizzly-12345-eu1-kafka.upstash.io:9092
   KAFKA_USERNAME=your-username
   KAFKA_PASSWORD=your-password
   KAFKA_SASL_MECHANISM=SCRAM-SHA-256
   ```

#### Вариант 2: CloudKarafka (Бесплатный план)

1. Создайте аккаунт на https://www.cloudkarafka.com/
2. Создайте инстанс (Developer Duck - бесплатный)
3. Добавьте credentials в Railway

### 3.6 Проверка развертывания

1. Перейдите в каждый сервис
2. Проверьте **Deployments** → последний деплой должен быть **"Success"**
3. Проверьте **Logs** на наличие ошибок
4. Проверьте Health Check:

```bash
# Проверьте API Gateway
curl https://api-gateway.up.railway.app/health

# Должен вернуть:
{"status": "ok", "timestamp": "2025-11-03T20:52:20Z"}
```

### 3.7 Настройка Custom Domain (опционально)

1. Купите домен на Namecheap, GoDaddy или Cloudflare
2. В Railway:
   - Перейдите в сервис → **Settings** → **Networking**
   - Нажмите **"Custom Domain"**
   - Введите ваш домен (например, `api.yourdomain.com`)
3. Добавьте CNAME запись в вашем DNS:
   ```
   CNAME: api.yourdomain.com → api-gateway.up.railway.app
   ```

---

## 4. Настройка Vercel

### 4.1 Создание проекта

1. Перейдите на https://vercel.com/
2. Нажмите **"Add New..."** → **"Project"**
3. **Import Git Repository**: выберите ваш GitHub репозиторий
4. Настройки проекта:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `fintech-solution`
   - **Build Command**: `pnpm build` или `npm run build`
   - **Output Directory**: `dist`

### 4.2 Настройка переменных окружения

1. Перейдите в **Settings** → **Environment Variables**
2. Добавьте следующие переменные для **Production**, **Preview** и **Development**:

```bash
# Supabase
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Railway API
VITE_API_URL=https://api-gateway.up.railway.app

# Application
VITE_APP_NAME=Финтех Решение
VITE_APP_ENV=production
```

### 4.3 Развертывание дополнительных frontend приложений

Для развертывания `admin-web`, `b2b-portal` и других frontend приложений:

#### Вариант 1: Отдельные проекты Vercel

1. Создайте новый проект в Vercel
2. Выберите тот же репозиторий
3. Укажите другой **Root Directory**: `frontend/admin-web`
4. Повторите для каждого приложения

#### Вариант 2: Monorepo с Vercel

Используйте `vercel.json` для настройки нескольких приложений:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "fintech-solution/package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "fintech-solution/dist" }
    },
    {
      "src": "frontend/admin-web/package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "frontend/admin-web/dist" }
    }
  ],
  "routes": [
    { "src": "/admin/(.*)", "dest": "/admin-web/$1" },
    { "src": "/(.*)", "dest": "/fintech-solution/$1" }
  ]
}
```

### 4.4 Настройка Serverless Functions (опционально)

Если нужны серверные функции на фронтенде:

1. Создайте папку `api/` в корне проекта
2. Создайте функцию, например `api/hello.js`:

```javascript
export default function handler(req, res) {
  res.status(200).json({ message: 'Hello from Vercel!' });
}
```

3. Функция будет доступна по адресу: `https://yourdomain.com/api/hello`

### 4.5 Настройка Custom Domain

1. В проекте Vercel перейдите в **Settings** → **Domains**
2. Нажмите **"Add"** и введите ваш домен (например, `fintech.yourdomain.com`)
3. Vercel предоставит инструкции по настройке DNS:

```
# Для корневого домена (yourdomain.com):
A Record: @ → 76.76.21.21

# Для поддомена (fintech.yourdomain.com):
CNAME: fintech → cname.vercel-dns.com
```

4. Подождите распространения DNS (5-30 минут)
5. Vercel автоматически выпустит SSL сертификат

### 4.6 Настройка Preview Deployments

Vercel автоматически создает preview deployment для каждого PR:

1. Создайте новую ветку:
   ```bash
   git checkout -b feature/new-payment-method
   ```

2. Внесите изменения и создайте PR на GitHub

3. Vercel автоматически создаст preview URL:
   ```
   https://fintech-solution-git-feature-new-payment-xxx.vercel.app
   ```

4. После merge в `main`, изменения автоматически деплоятся в production

---

## 5. Проверка и тестирование

### 5.1 Чеклист развертывания

Убедитесь, что все компоненты работают:

- [ ] **Supabase**
  - [ ] База данных создана и доступна
  - [ ] Все таблицы созданы успешно
  - [ ] Authentication настроен
  - [ ] Storage buckets созданы
  - [ ] API ключи скопированы

- [ ] **Railway**
  - [ ] API Gateway развернут и доступен
  - [ ] Payments Service работает
  - [ ] User Service работает
  - [ ] Settlement Service работает
  - [ ] AML Service работает
  - [ ] Все сервисы имеют публичные URL
  - [ ] Health checks проходят успешно

- [ ] **Vercel**
  - [ ] Frontend развернут и доступен
  - [ ] Все переменные окружения настроены
  - [ ] SSL сертификат активен
  - [ ] Custom domain настроен (если используется)

### 5.2 Тестирование API

Используйте curl или Postman для тестирования:

```bash
# 1. Проверка API Gateway
curl https://api-gateway.up.railway.app/health

# 2. Тестовая регистрация пользователя
curl -X POST https://api-gateway.up.railway.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePassword123!",
    "full_name": "Test User"
  }'

# 3. Получение токена
curl -X POST https://api-gateway.up.railway.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePassword123!"
  }'

# 4. Проверка баланса кошелька
curl https://api-gateway.up.railway.app/api/wallets/balance \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 5.3 Тестирование Frontend

1. Откройте ваш сайт в браузере
2. Проверьте следующие функции:
   - [ ] Загрузка главной страницы
   - [ ] Регистрация нового пользователя
   - [ ] Вход в систему
   - [ ] Просмотр кошелька
   - [ ] Создание платежа
   - [ ] P2P перевод

3. Проверьте консоль браузера (F12) на наличие ошибок

### 5.4 Мониторинг производительности

#### Supabase Dashboard

1. Перейдите в **Reports** в Supabase
2. Проверьте:
   - Database Size
   - Database Queries
   - API Requests
   - Auth Users

#### Railway Metrics

1. В каждом сервисе Railway проверьте:
   - CPU Usage
   - Memory Usage
   - Network Traffic
   - Deployment History

#### Vercel Analytics

1. Перейдите в **Analytics** в Vercel
2. Проверьте:
   - Page Views
   - Unique Visitors
   - Top Pages
   - Performance Scores (Core Web Vitals)

### 5.5 Настройка мониторинга ошибок

#### Sentry (Рекомендуется)

1. Создайте аккаунт на https://sentry.io/
2. Создайте новый проект для каждого компонента:
   - Frontend (JavaScript/React)
   - Backend (Node.js)

3. Установите Sentry в ваши приложения:

```bash
# Frontend
npm install @sentry/react @sentry/tracing

# Backend
npm install @sentry/node @sentry/tracing
```

4. Добавьте инициализацию Sentry:

```javascript
// Frontend (src/main.tsx)
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "https://your-sentry-dsn@sentry.io/project-id",
  environment: "production",
  tracesSampleRate: 0.1,
});

// Backend (src/index.js)
const Sentry = require("@sentry/node");

Sentry.init({
  dsn: "https://your-sentry-dsn@sentry.io/project-id",
  environment: "production",
});
```

5. Добавьте DSN в переменные окружения:
   - Vercel: `VITE_SENTRY_DSN`
   - Railway: `SENTRY_DSN`

---

## 6. Устранение неполадок

### 6.1 Проблемы с Supabase

#### Ошибка: "Failed to connect to database"

**Решение**:
1. Проверьте, что пароль базы данных правильный
2. Убедитесь, что в `DATABASE_URL` пароль URL-encoded (замените спецсимволы)
3. Проверьте, что IP адрес Railway добавлен в whitelist (Supabase обычно разрешает все по умолчанию)

#### Ошибка: "Invalid API key"

**Решение**:
1. Проверьте, что используете правильные ключи:
   - Frontend: `SUPABASE_ANON_KEY`
   - Backend: `SUPABASE_SERVICE_ROLE_KEY`
2. Убедитесь, что ключи не содержат пробелов или переносов строк

#### Ошибка: "Row Level Security policy violation"

**Решение**:
1. Временно отключите RLS для отладки:
   ```sql
   ALTER TABLE users DISABLE ROW LEVEL SECURITY;
   ```
2. Убедитесь, что политики безопасности настроены правильно
3. Проверьте, что используется `auth.uid()` в политиках

### 6.2 Проблемы с Railway

#### Ошибка: "Build failed"

**Решение**:
1. Проверьте логи сборки в Railway
2. Убедитесь, что `package.json` содержит правильные зависимости
3. Проверьте, что Node.js версия совместима (Railway использует Node 20 по умолчанию)
4. Добавьте файл `.nvmrc` с версией Node:
   ```
   20
   ```

#### Ошибка: "Service crashed"

**Решение**:
1. Проверьте логи в Railway
2. Убедитесь, что все переменные окружения настроены
3. Проверьте, что порт правильно настроен:
   ```javascript
   const PORT = process.env.PORT || 8080;
   ```

#### Ошибка: "Memory limit exceeded"

**Решение**:
1. Оптимизируйте код для меньшего использования памяти
2. Обновите план Railway (бесплатный план: 512MB RAM)
3. Используйте Redis для кэширования вместо памяти

### 6.3 Проблемы с Vercel

#### Ошибка: "Build exceeded maximum duration"

**Решение**:
1. Оптимизируйте `package.json` dependencies
2. Используйте `pnpm` вместо `npm` (быстрее)
3. Добавьте кэширование:
   ```json
   {
     "build": {
       "env": {
         "NODE_ENV": "production"
       }
     }
   }
   ```

#### Ошибка: "Environment variable not found"

**Решение**:
1. Убедитесь, что переменные добавлены для правильного окружения (Production/Preview/Development)
2. Переменные с префиксом `VITE_` автоматически доступны в клиентском коде
3. После добавления переменных, сделайте redeploy:
   ```bash
   vercel --prod
   ```

#### Ошибка: "CORS policy blocked"

**Решение**:
1. Настройте CORS в вашем API (Railway):
   ```javascript
   app.use(cors({
     origin: [
       'https://yourdomain.com',
       'https://yourdomain.vercel.app',
       /\.vercel\.app$/
     ],
     credentials: true
   }));
   ```

2. Или используйте Vercel rewrites в `vercel.json`:
   ```json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://api-gateway.up.railway.app/api/:path*"
       }
     ]
   }
   ```

### 6.4 Общие проблемы

#### Проблема: Медленная загрузка

**Решение**:
1. Включите кэширование в браузере
2. Используйте CDN для статических ресурсов
3. Оптимизируйте изображения и используйте lazy loading
4. Минифицируйте CSS и JavaScript

#### Проблема: Высокое потребление ресурсов

**Решение**:
1. Используйте connection pooling для базы данных
2. Включите Redis для кэширования
3. Оптимизируйте SQL запросы (добавьте индексы)
4. Используйте pagination для больших списков

#### Проблема: Ошибки аутентификации

**Решение**:
1. Проверьте, что JWT secret одинаковый во всех сервисах
2. Убедитесь, что токены не истекли
3. Проверьте формат токена в заголовке:
   ```
   Authorization: Bearer YOUR_TOKEN_HERE
   ```

---

## 7. Дополнительные ресурсы

### 7.1 Документация платформ

- **Supabase**: https://supabase.com/docs
- **Railway**: https://docs.railway.app/
- **Vercel**: https://vercel.com/docs

### 7.2 Полезные инструменты

- **Postman**: Тестирование API - https://www.postman.com/
- **Insomnia**: Альтернатива Postman - https://insomnia.rest/
- **TablePlus**: GUI для PostgreSQL - https://tableplus.com/
- **Sentry**: Мониторинг ошибок - https://sentry.io/
- **LogTail**: Просмотр логов - https://betterstack.com/logtail

### 7.3 Сообщество и поддержка

- **Supabase Discord**: https://discord.supabase.com/
- **Railway Discord**: https://discord.gg/railway
- **Vercel Discord**: https://vercel.com/discord

---

## 8. Следующие шаги

После успешного развертывания:

1. ✅ **Настройте CI/CD**: Автоматизируйте тестирование и деплой
2. ✅ **Добавьте мониторинг**: Sentry, LogTail, Uptime monitoring
3. ✅ **Настройте backups**: Автоматическое резервное копирование БД
4. ✅ **Оптимизируйте производительность**: Кэширование, CDN, индексы БД
5. ✅ **Документируйте API**: Swagger/OpenAPI спецификация
6. ✅ **Настройте алерты**: Уведомления о проблемах в Slack/Email
7. ✅ **Проведите security audit**: Проверка безопасности перед production
8. ✅ **Настройте analytics**: Google Analytics, Mixpanel

---

## 9. Контрольный список запуска в production

Перед запуском в production убедитесь:

### Безопасность
- [ ] Все переменные окружения используют production значения
- [ ] SSL сертификаты активны
- [ ] Rate limiting настроен
- [ ] CORS правильно сконфигурирован
- [ ] Чувствительные данные не логируются
- [ ] Включен helmet.js для безопасности заголовков
- [ ] Пароли пользователей хэшируются (bcrypt)
- [ ] JWT токены с expiration
- [ ] RLS политики настроены в Supabase

### Производительность
- [ ] Кэширование включено (Redis)
- [ ] Connection pooling настроен
- [ ] Индексы созданы для всех частых запросов
- [ ] Lazy loading для изображений
- [ ] Code splitting в frontend
- [ ] CDN настроен для статики

### Мониторинг
- [ ] Sentry настроен для отслеживания ошибок
- [ ] Логи централизованы (LogTail/Papertrail)
- [ ] Uptime monitoring активен
- [ ] Performance monitoring включен
- [ ] Alerting настроен (Email/Slack)

### Backup & Recovery
- [ ] Автоматические бэкапы БД настроены
- [ ] Disaster recovery план задокументирован
- [ ] Backup retention policy определена
- [ ] Recovery procedure протестирована

### Compliance
- [ ] GDPR compliance проверен
- [ ] Privacy policy опубликована
- [ ] Terms of service опубликованы
- [ ] Cookie consent настроен
- [ ] Data retention policies определены

---

## 10. Поздравляем! 🎉

Ваш проект **Финтех Решение** успешно развернут на production!

**Адреса:**
- Frontend: `https://yourdomain.com`
- API: `https://api-gateway.up.railway.app`
- Admin: `https://admin.yourdomain.com`

**Стоимость**: $0/месяц (в рамках бесплатных планов)

**Следующий шаг**: Начните привлекать пользователей и масштабируйте по мере роста!

---

**Автор**: Искандер  
**Проект**: Финтех Решение  
**Дата**: 03.11.2025  
**Версия**: 1.0  

Если у вас возникли вопросы или проблемы, обратитесь к разделу [Устранение неполадок](#6-устранение-неполадок) или документации платформ.

Удачи! 🚀

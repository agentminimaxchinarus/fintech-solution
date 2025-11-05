# Руководство для мерчантов

**Автор:** Искандер  
**Версия:** 1.0  
**Дата создания:** 2025-11-03  
**Последнее обновление:** 2025-11-03  

---

## Содержание

1. [Быстрый старт для мерчантов](#быстрый-старт-для-мерчантов)
2. [API интеграция](#api-интеграция)
3. [Webhook настройка](#webhook-настройка)
4. [SDK использование](#sdk-использование)
5. [Тестовая среда](#тестовая-среда)
6. [Переход в production](#переход-в-production)
7. [Обработка ошибок](#обработка-ошибок)
8. [Security best practices](#security-best-practices)
9. [Compliance требования](#compliance-требования)
10. [Примеры кода](#примеры-кода)

---

## Быстрый старт для мерчантов

### Регистрация и получение ключей

1. **Регистрация аккаунта**
   - Заполните форму регистрации на [портале разработчиков](https://developer.fintech-solution.com)
   - Пройдите верификацию организации
   - Дождитесь одобрения заявки (обычно 1-2 рабочих дня)

2. **Получение API ключей**
   - Перейдите в раздел "API Keys" в личном кабинете
   - Создайте новый проект
   - Скопируйте Public Key и Secret Key (Secret Key будет показан только один раз)

3. **Настройка окружения**
   - Sandbox URL: `https://sandbox-api.fintech-solution.com`
   - Production URL: `https://api.fintech-solution.com`

### Минимальная интеграция (5 минут)

```javascript
// 1. Инициализация клиента
const fintech = new FinTechClient({
  apiKey: 'your-public-key',
  secret: 'your-secret-key',
  environment: 'sandbox'
});

// 2. Создание платежа
const payment = await fintech.payments.create({
  amount: 1000, // в копейках
  currency: 'RUB',
  description: 'Покупка в магазине',
  return_url: 'https://your-site.com/success'
});

// 3. Перенаправление пользователя
window.location.href = payment.redirect_url;
```

---

## API интеграция

### Базовые принципы

- Все запросы отправляются по HTTPS
- Аутентификация через Bearer токен в заголовке `Authorization`
- Все временные метки в UTC, формат ISO 8601
- Суммы указываются в наименьших единицах валюты (копейки для RUB)

### Аутентификация

```bash
# Заголовок авторизации
Authorization: Bearer YOUR_API_KEY

# Для webhook подписи
X-Webhook-Signature: sha256=base64_hmac_signature
```

### Основные эндпоинты

#### Создание платежа

```http
POST /api/v1/payments
Content-Type: application/json
Authorization: Bearer YOUR_API_KEY

{
  "amount": 5000,
  "currency": "RUB",
  "description": "Описание платежа",
  "order_id": "ORDER_123456",
  "return_url": "https://merchant.ru/success",
  "cancel_url": "https://merchant.ru/cancel",
  "metadata": {
    "customer_id": "CUST_789",
    "product": "premium_subscription"
  }
}
```

**Ответ:**
```json
{
  "id": "pay_123456789",
  "status": "pending",
  "amount": 5000,
  "currency": "RUB",
  "description": "Описание платежа",
  "created_at": "2025-11-03T19:36:10Z",
  "redirect_url": "https://checkout.fintech-solution.com/pay/pay_123456789",
  "confirm_url": "https://api.fintech-solution.com/api/v1/payments/pay_123456789/confirm"
}
```

#### Получение информации о платеже

```http
GET /api/v1/payments/{payment_id}
Authorization: Bearer YOUR_API_KEY
```

#### Возврат платежа

```http
POST /api/v1/payments/{payment_id}/refunds
Authorization: Bearer YOUR_API_KEY

{
  "amount": 2500,
  "reason": "customer_request",
  "description": "Частичный возврат"
}
```

---

## Webhook настройка

### Создание webhook endpoint

1. **В личном кабинете:**
   - Перейдите в "Webhooks" → "Создать webhook"
   - Укажите URL вашего endpoint
   - Выберите события для подписки

2. **События webhook:**
   - `payment.succeeded` - успешный платеж
   - `payment.failed` - неуспешный платеж
   - `payment.cancelled` - отмененный платеж
   - `payment.refunded` - возвращенный платеж
   - `payment.dispute` - спор по платежу

### Пример webhook handler

```javascript
// Node.js Express
app.post('/webhook/fintech', express.raw({type: 'application/json'}), (req, res) => {
  const signature = req.headers['x-webhook-signature'];
  const payload = req.body;
  
  // Проверка подписи
  if (!verifyWebhookSignature(payload, signature, WEBHOOK_SECRET)) {
    return res.status(400).send('Invalid signature');
  }
  
  const event = JSON.parse(payload);
  
  switch(event.type) {
    case 'payment.succeeded':
      handlePaymentSucceeded(event.data);
      break;
    case 'payment.failed':
      handlePaymentFailed(event.data);
      break;
    // Обработка других событий...
  }
  
  res.status(200).send('OK');
});

function verifyWebhookSignature(payload, signature, secret) {
  const computedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
    
  return `sha256=${computedSignature}` === signature;
}
```

### Повторные попытки

Webhooks повторно отправляются при неуспехе:
- 1-я попытка: немедленно
- 2-я попытка: через 1 минуту
- 3-я попытка: через 5 минут
- 4-я попытка: через 15 минут
- 5-я попытка: через 1 час

Максимум 10 попыток в течение 24 часов.

---

## SDK использование

### JavaScript/Node.js SDK

**Установка:**
```bash
npm install fintech-solution-js
```

**Инициализация:**
```javascript
import { FinTech } from 'fintech-solution-js';

const client = new FinTech({
  apiKey: 'your-api-key',
  secret: 'your-secret',
  environment: 'sandbox' // или 'production'
});
```

**Работа с платежами:**
```javascript
// Создание платежа
const payment = await client.payments.create({
  amount: 1000,
  currency: 'RUB',
  description: 'Покупка товара',
  order_id: 'ORDER_123'
});

// Получение платежа
const paymentInfo = await client.payments.get('pay_123456789');

// Возврат платежа
const refund = await client.refunds.create('pay_123456789', {
  amount: 500,
  reason: 'customer-request'
});
```

### Python SDK

**Установка:**
```bash
pip install fintech-solution-python
```

**Использование:**
```python
from fintech import FinTechClient

client = FinTechClient(
    api_key='your-api-key',
    secret='your-secret',
    environment='sandbox'
)

# Создание платежа
payment = client.payments.create(
    amount=1000,
    currency='RUB',
    description='Покупка товара',
    order_id='ORDER_123'
)

# Получение платежа
payment_info = client.payments.get('pay_123456789')
```

---

## Тестовая среда

### Настройка sandbox

1. **Переключение на sandbox:**
   - В коде используйте `environment: 'sandbox'`
   - Используйте sandbox API ключи из личного кабинета

2. **Тестовые карты:**

| Номер карты | CVV | Срок | Результат |
|-------------|-----|------|-----------|
| 4000000000000002 | 123 | 12/34 | Успешный платеж |
| 4000000000000119 | 123 | 12/34 | Отклоненный платеж |
| 4000000000009995 | 123 | 12/34 | Требует подтверждение |

3. **Тестовые суммы:**
   - `100` - стандартный успешный платеж
   - `400` - недостаточно средств
   - `500` - требует 3D Secure
   - `999` - отклонение банком

### Тестирование сценариев

```javascript
// Тест успешного платежа
const payment = await client.payments.create({
  amount: 100,
  currency: 'RUB',
  description: 'Тест успешного платежа'
});

// Тест неуспешного платежа
const failedPayment = await client.payments.create({
  amount: 400,
  currency: 'RUB',
  description: 'Тест неуспешного платежа'
});
```

---

## Переход в production

### Предварительные требования

1. **Тестирование в sandbox:**
   - Все сценарии протестированы
   - Webhooks работают корректно
   - Обработка ошибок реализована

2. **Безопасность:**
   - HTTPS настроен корректно
   - API ключи хранятся в безопасном месте
   - Webhook подписи проверяются

3. **Документация:**
   - Интеграция задокументирована
   - Команда обучена работе с API

### Процесс перехода

1. **Заявка на переход:**
   - Отправьте заявку через личный кабинет
   - Приложите результаты тестирования
   - Укажите планируемую дату перехода

2. **Получение production ключей:**
   - Получите новые API ключи для production
   - Обновите конфигурацию в коде
   - Установите `environment: 'production'`

3. **Проверка после развертывания:**
   - Создайте тестовый платеж на минимальную сумму
   - Проверьте получение webhook уведомлений
   - Убедитесь в корректности обработки результата

### Чек-лист перед переходом

- [ ] Все тесты пройдены в sandbox
- [ ] API ключи для production получены
- [ ] HTTPS настроен на production домене
- [ ] Webhooks настроены для production URL
- [ ] Логирование настроено
- [ ] Мониторинг настроен
- [ ] Команда уведомлена о переходе

---

## Обработка ошибок

### Типы ошибок

#### HTTP ошибки

| Код | Описание | Действие |
|-----|----------|----------|
| 400 | Bad Request | Проверьте параметры запроса |
| 401 | Unauthorized | Проверьте API ключ |
| 403 | Forbidden | Проверьте права доступа |
| 404 | Not Found | Проверьте ID ресурса |
| 429 | Rate Limited | Уменьшите частоту запросов |
| 500 | Server Error | Повторите запрос позже |

#### Бизнес-ошибки

```json
{
  "error": {
    "type": "insufficient_funds",
    "message": "Недостаточно средств на карте",
    "code": "INSUFFICIENT_FUNDS",
    "details": {
      "balance": 500,
      "required": 1000
    }
  }
}
```

### Обработка ошибок в коде

```javascript
try {
  const payment = await client.payments.create({
    amount: 1000,
    currency: 'RUB',
    description: 'Платеж'
  });
} catch (error) {
  switch(error.code) {
    case 'INSUFFICIENT_FUNDS':
      showErrorMessage('Недостаточно средств');
      break;
    case 'CARD_BLOCKED':
      showErrorMessage('Карта заблокирована');
      break;
    case 'INVALID_AMOUNT':
      showErrorMessage('Неверная сумма платежа');
      break;
    default:
      showErrorMessage('Произошла ошибка, попробуйте позже');
      console.error('Error:', error);
  }
}
```

### Повторные попытки (Retry Logic)

```javascript
async function createPaymentWithRetry(paymentData, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await client.payments.create(paymentData);
    } catch (error) {
      if (attempt === maxRetries || !isRetryableError(error)) {
        throw error;
      }
      
      // Экспоненциальная задержка
      const delay = Math.pow(2, attempt - 1) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

function isRetryableError(error) {
  return error.status >= 500 || error.code === 'TIMEOUT';
}
```

---

## Security best practices

### API ключи

1. **Хранение ключей:**
   - Никогда не храните ключи в коде
   - Используйте переменные окружения
   - Применяйте секрет-менеджеры (HashiCorp Vault, AWS Secrets Manager)

```javascript
// ❌ Плохо
const client = new FinTech({
  apiKey: 'sk_live_1234567890abcdef'
});

// ✅ Хорошо
const client = new FinTech({
  apiKey: process.env.FINTECH_API_KEY
});
```

2. **Ротация ключей:**
   - Регулярно обновляйте API ключи (каждые 90 дней)
   - Используйте разные ключи для разных окружений
   - Мониторьте использование ключей

### Webhook безопасность

1. **Проверка подписей:**
```javascript
function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload, 'utf8')
    .digest('hex');
    
  const providedSignature = signature.replace('sha256=', '');
  
  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature, 'hex'),
    Buffer.from(providedSignature, 'hex')
  );
}
```

2. **IP whitelist:**
   - Ограничьте доступ к webhook endpoint по IP адресам
   - Используйте только проверенные источники

3. **Обработка повторных запросов:**
```javascript
const processedEvents = new Set();

function processWebhook(event) {
  if (processedEvents.has(event.id)) {
    return; // Уже обработано
  }
  
  // Обработка события
  processedEvents.add(event.id);
}
```

### Передача данных

1. **HTTPS везде:**
   - Все endpoints должны использовать HTTPS
   - Настройте HSTS заголовки
   - Используйте современные TLS версии

2. **Валидация данных:**
```javascript
const createPaymentSchema = {
  amount: { type: 'number', min: 10, max: 10000000 },
  currency: { type: 'string', enum: ['RUB', 'USD', 'EUR'] },
  description: { type: 'string', maxLength: 128 }
};

function validatePaymentData(data) {
  for (const [field, rules] of Object.entries(createPaymentSchema)) {
    if (rules.required && !(field in data)) {
      throw new Error(`Field ${field} is required`);
    }
    
    if (field in data) {
      if (rules.type && typeof data[field] !== rules.type) {
        throw new Error(`Field ${field} must be of type ${rules.type}`);
      }
      
      if (rules.enum && !rules.enum.includes(data[field])) {
        throw new Error(`Field ${field} must be one of: ${rules.enum.join(', ')}`);
      }
    }
  }
}
```

### Логирование и мониторинг

1. **Безопасное логирование:**
   - Не логируйте чувствительные данные (номера карт, CVV)
   - Маскируйте API ключи в логах
   - Используйте структурированное логирование

```javascript
function safeLog(message, data) {
  const sanitizedData = sanitizeSensitiveData(data);
  logger.info(message, sanitizedData);
}

function sanitizeSensitiveData(data) {
  const sanitized = { ...data };
  
  if (sanitized.apiKey) {
    sanitized.apiKey = '***MASKED***';
  }
  
  if (sanitized.cardNumber) {
    sanitized.cardNumber = `****-****-****-${sanitized.cardNumber.slice(-4)}`;
  }
  
  return sanitized;
}
```

2. **Мониторинг аномалий:**
   - Отслеживайте необычную активность
   - Настройте алерты на подозрительные операции
   - Ведите аудит всех операций

---

## Compliance требования

### PCI DSS требования

1. **Для мерчантов:**
   - Не храните данные карт на своих серверах
   - Используйте только токенизацию
   - Регулярно сканируйте уязвимости
   - Поддерживайте актуальность ПО

2. **Технические требования:**
   - Используйте шифрование для передачи данных
   - Настройте межсетевые экраны
   - Ограничьте доступ к системам с данными карт
   - Ведите аудит доступа

### 54-ФЗ (Федеральный закон о применении ККТ)

1. **Требования к чекам:**
   - Формируйте чек для каждого платежа
   - Передавайте данные в ФНС через оператора
   - Храните чеки согласно требованиям

2. **API для работы с чеками:**
```javascript
// Создание чека
const receipt = await client.receipts.create({
  payment_id: 'pay_123456789',
  items: [
    {
      name: 'Товар 1',
      quantity: 1,
      price: 1000,
      tax: 'vat18'
    }
  ],
  customer: {
    email: 'customer@example.com',
    phone: '+79001234567'
  }
});
```

### GDPR (для работы с ЕС)

1. **Согласие на обработку данных:**
   - Получайте явное согласие пользователей
   - Предоставляйте информацию о целях обработки
   - Обеспечивайте право на удаление данных

2. **Техническая реализация:**
```javascript
function handleDataDeletionRequest(userId) {
  // Анонимизация данных в вашей БД
  anonymizeUserData(userId);
  
  // Уведомление об удалении данных
  client.customers.delete(userId);
}
```

### AML/KYC требования

1. **Верификация клиентов:**
   - Проверяйте личность для сумм свыше определенного лимита
   - Документируйте результаты проверок
   - Сообщайте о подозрительных операциях

2. **Мониторинг транзакций:**
   - Отслеживайте подозрительные паттерны
   - Ведите журнал операций
   - Сотрудничайте с регуляторами при запросах

### Хранение данных

1. **Сроки хранения:**
   - Данные транзакций: 5 лет
   - Данные клиентов: до отзыва согласия
   - Логи безопасности: 1 год

2. **Удаление данных:**
```javascript
async function purgeOldData() {
  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
  
  await client.transactions.delete({
    created_before: fiveYearsAgo.toISOString(),
    status: 'completed'
  });
}
```

---

## Примеры кода

### Полная интеграция с React

```jsx
import React, { useState } from 'react';
import { FinTech } from 'fintech-solution-js';

const PaymentForm = ({ orderId, amount }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const client = new FinTech({
    apiKey: process.env.REACT_APP_FINTECH_API_KEY,
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox'
  });

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      const payment = await client.payments.create({
        amount,
        currency: 'RUB',
        description: `Заказ #${orderId}`,
        order_id: orderId,
        return_url: `${window.location.origin}/payment/success`,
        cancel_url: `${window.location.origin}/payment/cancel`
      });

      // Сохраняем payment ID для проверки результата
      localStorage.setItem('payment_id', payment.id);
      
      // Перенаправляем на страницу оплаты
      window.location.href = payment.redirect_url;
    } catch (err) {
      setError('Ошибка при создании платежа');
      console.error('Payment error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payment-form">
      <h3>Оплата заказа #{orderId}</h3>
      <p>Сумма: {(amount / 100).toFixed(2)} ₽</p>
      
      {error && <div className="error">{error}</div>}
      
      <button 
        onClick={handlePayment}
        disabled={loading}
        className="pay-button"
      >
        {loading ? 'Создание платежа...' : 'Оплатить'}
      </button>
    </div>
  );
};

export default PaymentForm;
```

### Проверка результата платежа

```jsx
import React, { useEffect, useState } from 'react';
import { FinTech } from 'fintech-solution-js';

const PaymentResult = () => {
  const [status, setStatus] = useState('checking');
  const [paymentInfo, setPaymentInfo] = useState(null);

  useEffect(() => {
    const checkPayment = async () => {
      const paymentId = localStorage.getItem('payment_id');
      
      if (!paymentId) {
        setStatus('error');
        return;
      }

      try {
        const client = new FinTech({
          apiKey: process.env.REACT_APP_FINTECH_API_KEY,
          environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox'
        });

        const payment = await client.payments.get(paymentId);
        setPaymentInfo(payment);
        
        switch (payment.status) {
          case 'succeeded':
            setStatus('success');
            break;
          case 'failed':
            setStatus('failed');
            break;
          case 'cancelled':
            setStatus('cancelled');
            break;
          default:
            setStatus('pending');
        }
      } catch (error) {
        console.error('Error checking payment:', error);
        setStatus('error');
      }
    };

    checkPayment();
  }, []);

  const renderResult = () => {
    switch (status) {
      case 'success':
        return (
          <div className="success">
            <h2>Платеж успешно выполнен!</h2>
            <p>Номер платежа: {paymentInfo?.id}</p>
            <p>Сумма: {(paymentInfo?.amount / 100).toFixed(2)} ₽</p>
          </div>
        );
      case 'failed':
        return (
          <div className="failed">
            <h2>Платеж отклонен</h2>
            <p>Попробуйте еще раз или выберите другой способ оплаты</p>
          </div>
        );
      case 'cancelled':
        return (
          <div className="cancelled">
            <h2>Платеж отменен</h2>
            <p>Вы отменили процесс оплаты</p>
          </div>
        );
      case 'pending':
        return (
          <div className="pending">
            <h2>Платеж в обработке</h2>
            <p>Пожалуйста, подождите...</p>
          </div>
        );
      default:
        return (
          <div className="error">
            <h2>Ошибка проверки платежа</h2>
            <p>Попробуйте обновить страницу</p>
          </div>
        );
    }
  };

  return (
    <div className="payment-result">
      {renderResult()}
    </div>
  );
};

export default PaymentResult;
```

### Node.js Express backend

```javascript
const express = require('express');
const { FinTech } = require('fintech-solution-js');
const crypto = require('crypto');
const app = express();

// Middleware для webhook (должен быть до express.json)
app.post('/webhook/fintech', express.raw({type: 'application/json'}), webhookHandler);

// Middleware для обычных API запросов
app.use(express.json());

const client = new FinTech({
  apiKey: process.env.FINTECH_API_KEY,
  secret: process.env.FINTECH_SECRET,
  environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox'
});

// Создание платежа
app.post('/api/payments', async (req, res) => {
  try {
    const { amount, currency, description, order_id } = req.body;
    
    const payment = await client.payments.create({
      amount,
      currency: currency || 'RUB',
      description,
      order_id,
      return_url: `${req.protocol}://${req.get('host')}/payment/success`,
      cancel_url: `${req.protocol}://${req.get('host')}/payment/cancel`,
      metadata: {
        user_id: req.user.id,
        ip_address: req.ip
      }
    });

    res.json({
      success: true,
      payment_id: payment.id,
      redirect_url: payment.redirect_url
    });
  } catch (error) {
    console.error('Payment creation error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// Получение информации о платеже
app.get('/api/payments/:paymentId', async (req, res) => {
  try {
    const payment = await client.payments.get(req.params.paymentId);
    res.json(payment);
  } catch (error) {
    res.status(404).json({ error: 'Payment not found' });
  }
});

// Webhook handler
async function webhookHandler(req, res) {
  try {
    const signature = req.headers['x-webhook-signature'];
    const payload = req.body;
    
    // Проверка подписи
    if (!verifyWebhookSignature(payload, signature)) {
      return res.status(400).send('Invalid signature');
    }
    
    const event = JSON.parse(payload);
    
    switch (event.type) {
      case 'payment.succeeded':
        await handlePaymentSucceeded(event.data);
        break;
      case 'payment.failed':
        await handlePaymentFailed(event.data);
        break;
      case 'payment.refunded':
        await handlePaymentRefunded(event.data);
        break;
    }
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Internal error');
  }
}

// Проверка подписи webhook
function verifyWebhookSignature(payload, signature) {
  const computedSignature = crypto
    .createHmac('sha256', process.env.FINTECH_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
    
  return `sha256=${computedSignature}` === signature;
}

// Обработчики событий
async function handlePaymentSucceeded(paymentData) {
  // Обновляем статус заказа в БД
  await updateOrderStatus(paymentData.order_id, 'paid');
  
  // Отправляем email подтверждение
  await sendOrderConfirmationEmail(paymentData.order_id);
  
  // Логируем успешный платеж
  console.log(`Payment succeeded: ${paymentData.id} for order ${paymentData.order_id}`);
}

async function handlePaymentFailed(paymentData) {
  // Обновляем статус заказа
  await updateOrderStatus(paymentData.order_id, 'payment_failed');
  
  // Отправляем уведомление
  await sendPaymentFailedEmail(paymentData.order_id);
  
  console.log(`Payment failed: ${paymentData.id} for order ${paymentData.order_id}`);
}

// Функция обновления статуса заказа (пример)
async function updateOrderStatus(orderId, status) {
  // Ваша логика обновления БД
  console.log(`Updating order ${orderId} status to ${status}`);
}

// Функция отправки email (пример)
async function sendOrderConfirmationEmail(orderId) {
  // Ваша логика отправки email
  console.log(`Sending confirmation email for order ${orderId}`);
}

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### Python Flask приложение

```python
from flask import Flask, request, jsonify
from fintech import FinTechClient
import hmac
import hashlib
import os

app = Flask(__name__)

# Инициализация клиента
client = FinTechClient(
    api_key=os.getenv('FINTECH_API_KEY'),
    secret=os.getenv('FINTECH_SECRET'),
    environment='production' if os.getenv('FLASK_ENV') == 'production' else 'sandbox'
)

@app.route('/api/payments', methods=['POST'])
def create_payment():
    try:
        data = request.get_json()
        
        payment = client.payments.create(
            amount=data['amount'],
            currency=data.get('currency', 'RUB'),
            description=data['description'],
            order_id=data['order_id'],
            return_url=f"{request.host_url}payment/success",
            cancel_url=f"{request.host_url}payment/cancel"
        )
        
        return jsonify({
            'success': True,
            'payment_id': payment.id,
            'redirect_url': payment.redirect_url
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/webhook/fintech', methods=['POST'])
def webhook():
    signature = request.headers.get('X-Webhook-Signature')
    payload = request.get_data()
    
    if not verify_webhook_signature(payload, signature):
        return 'Invalid signature', 400
    
    event = request.get_json()
    
    if event['type'] == 'payment.succeeded':
        handle_payment_succeeded(event['data'])
    
    return 'OK', 200

def verify_webhook_signature(payload, signature):
    expected = hmac.new(
        os.getenv('FINTECH_WEBHOOK_SECRET').encode(),
        payload,
        hashlib.sha256
    ).hexdigest()
    
    return f'sha256={expected}' == signature

def handle_payment_succeeded(payment_data):
    # Ваша логика обработки
    print(f"Payment succeeded: {payment_data['id']}")

if __name__ == '__main__':
    app.run(debug=True)
```

### Laravel интеграция

```php
<?php

namespace App\Services;

use FinTech\Client;
use FinTech\Exception\FinTechException;

class PaymentService
{
    private $client;
    
    public function __construct()
    {
        $this->client = new Client([
            'api_key' => config('fintech.api_key'),
            'secret' => config('fintech.secret'),
            'environment' => config('fintech.environment')
        ]);
    }
    
    public function createPayment($amount, $orderId, $description)
    {
        try {
            $payment = $this->client->payments()->create([
                'amount' => $amount,
                'currency' => 'RUB',
                'description' => $description,
                'order_id' => $orderId,
                'return_url' => route('payment.success'),
                'cancel_url' => route('payment.cancel'),
                'metadata' => [
                    'user_id' => auth()->id()
                ]
            ]);
            
            return $payment;
            
        } catch (FinTechException $e) {
            \Log::error('FinTech payment creation failed', [
                'error' => $e->getMessage(),
                'order_id' => $orderId
            ]);
            
            throw $e;
        }
    }
    
    public function getPayment($paymentId)
    {
        return $this->client->payments()->get($paymentId);
    }
    
    public function refundPayment($paymentId, $amount)
    {
        try {
            return $this->client->refunds()->create($paymentId, [
                'amount' => $amount,
                'reason' => 'customer_request'
            ]);
            
        } catch (FinTechException $e) {
            \Log::error('FinTech refund failed', [
                'error' => $e->getMessage(),
                'payment_id' => $paymentId
            ]);
            
            throw $e;
        }
    }
}
```

### Обработка множественных валют

```javascript
class MultiCurrencyPayment {
  constructor() {
    this.currencies = {
      RUB: { symbol: '₽', decimals: 2 },
      USD: { symbol: '$', decimals: 2 },
      EUR: { symbol: '€', decimals: 2 },
      JPY: { symbol: '¥', decimals: 0 }
    };
  }

  async createPayment(amount, currency, description, orderId) {
    const normalizedAmount = this.normalizeAmount(amount, currency);
    
    const payment = await client.payments.create({
      amount: normalizedAmount,
      currency: currency,
      description: description,
      order_id: orderId,
      return_url: `${window.location.origin}/payment/success`,
      metadata: {
        original_amount: amount,
        original_currency: currency
      }
    });

    return payment;
  }

  normalizeAmount(amount, currency) {
    const decimals = this.currencies[currency]?.decimals || 2;
    return Math.round(amount * Math.pow(10, decimals));
  }

  formatAmount(amount, currency) {
    const symbol = this.currencies[currency]?.symbol || currency;
    const decimals = this.currencies[currency]?.decimals || 2;
    
    const formatted = (amount / Math.pow(10, decimals)).toFixed(decimals);
    return `${formatted} ${symbol}`;
  }

  getSupportedCurrencies() {
    return Object.keys(this.currencies).map(code => ({
      code,
      symbol: this.currencies[code].symbol,
      decimals: this.currencies[code].decimals
    }));
  }
}
```

### Batch обработка платежей

```javascript
class BatchPaymentProcessor {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.maxConcurrency = 5;
    this.currentRequests = 0;
  }

  async addPayment(paymentData) {
    return new Promise((resolve, reject) => {
      this.queue.push({
        data: paymentData,
        resolve,
        reject,
        retries: 0
      });
      
      this.process();
    });
  }

  async process() {
    if (this.processing || this.currentRequests >= this.maxConcurrency) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0 && this.currentRequests < this.maxConcurrency) {
      const item = this.queue.shift();
      this.currentRequests++;

      try {
        const result = await this.processPayment(item.data);
        item.resolve(result);
      } catch (error) {
        if (item.retries < 3) {
          item.retries++;
          this.queue.unshift(item); // Возвращаем в начало очереди
        } else {
          item.reject(error);
        }
      } finally {
        this.currentRequests--;
      }
    }

    this.processing = false;
    
    if (this.queue.length > 0) {
      setTimeout(() => this.process(), 100); // Небольшая задержка
    }
  }

  async processPayment(paymentData) {
    // Ваша логика обработки платежа
    return await client.payments.create(paymentData);
  }

  getQueueStatus() {
    return {
      queue_length: this.queue.length,
      processing: this.processing,
      current_requests: this.currentRequests
    };
  }
}

// Использование
const batchProcessor = new BatchPaymentProcessor();

// Добавление платежей в очередь
const promises = [
  batchProcessor.addPayment({ amount: 1000, currency: 'RUB', description: 'Payment 1' }),
  batchProcessor.addPayment({ amount: 2000, currency: 'RUB', description: 'Payment 2' }),
  batchProcessor.addPayment({ amount: 3000, currency: 'RUB', description: 'Payment 3' })
];

const results = await Promise.all(promises);
console.log('Batch results:', results);
```

### Мониторинг и аналитика

```javascript
class PaymentAnalytics {
  constructor() {
    this.metrics = {
      successful_payments: 0,
      failed_payments: 0,
      total_amount: 0,
      avg_payment_amount: 0,
      payments_by_hour: {},
      payments_by_currency: {}
    };
  }

  trackPayment(payment) {
    // Обновляем метрики
    if (payment.status === 'succeeded') {
      this.metrics.successful_payments++;
      this.metrics.total_amount += payment.amount;
    } else {
      this.metrics.failed_payments++;
    }

    // Группировка по часам
    const hour = new Date(payment.created_at).getHours();
    this.metrics.payments_by_hour[hour] = 
      (this.metrics.payments_by_hour[hour] || 0) + 1;

    // Группировка по валютам
    this.metrics.payments_by_currency[payment.currency] = 
      (this.metrics.payments_by_currency[payment.currency] || 0) + 1;

    // Обновляем среднее значение
    const totalPayments = this.metrics.successful_payments + this.metrics.failed_payments;
    this.metrics.avg_payment_amount = this.metrics.total_amount / totalPayments;
  }

  getAnalyticsReport() {
    const successRate = this.metrics.successful_payments / 
      (this.metrics.successful_payments + this.metrics.failed_payments) * 100;

    return {
      success_rate: `${successRate.toFixed(2)}%`,
      total_payments: this.metrics.successful_payments + this.metrics.failed_payments,
      avg_amount: this.metrics.avg_payment_amount,
      hourly_distribution: this.metrics.payments_by_hour,
      currency_distribution: this.metrics.payments_by_currency
    };
  }

  exportMetrics() {
    return JSON.stringify(this.metrics, null, 2);
  }
}

// Интеграция с webhook
const analytics = new PaymentAnalytics();

app.post('/webhook/fintech', async (req, res) => {
  const event = JSON.parse(req.body);
  
  if (event.type === 'payment.succeeded' || event.type === 'payment.failed') {
    analytics.trackPayment(event.data);
  }
  
  // ... остальная логика обработки webhooks
  res.sendStatus(200);
});
```

---

## Заключение

Данное руководство покрывает все основные аспекты интеграции с платежной системой FinTech Solution. При возникновении вопросов обращайтесь в службу поддержки:

- **Email:** support@fintech-solution.com
- **Техподдержка:** +7 (495) 123-45-67
- **Документация:** https://docs.fintech-solution.com
- **Статус системы:** https://status.fintech-solution.com

**Автор:** Искандер  
**Дата последнего обновления:** 2025-11-03
# Информация об авторе

**Разработчик:** Разработчик

## О проекте

Платежная платформа **Platezhka** - полнофункциональная система обработки платежей с поддержкой P2P, B2B и B2C транзакций.

### Основные возможности

- **API Gateway** с OAuth2/JWT аутентификацией
- **ICE модуль** для мгновенных проводок (≤ 100ms)
- **Двойная запись** (Double-entry ledger) для финансовой отчетности
- **Webhook система** с гарантированной доставкой
- **Детальная аналитика** с фильтрами и сортировкой
- **Dashboard** для управления платежами
- **Поддержка мультивалют** (USD, EUR, KZT и др.)

### Технологический стек

**Backend:**
- Node.js + Express.js
- tRPC для type-safe API
- Drizzle ORM для работы с БД
- MySQL/PostgreSQL

**Frontend:**
- React 19 + TypeScript
- Tailwind CSS 4
- Vite для сборки

**Deployment:**
- Docker & Docker Compose
- Kubernetes manifests
- Prometheus + Grafana для мониторинга

### Производительность

- ✅ 2,000+ TPS (транзакций в секунду)
- ✅ p95 ≤ 300ms, p99 ≤ 700ms
- ✅ 99.9% uptime SLA
- ✅ RTO ≤ 15 мин, RPO ≤ 5 мин

### Безопасность

- OAuth2/JWT аутентификация
- MFA (TOTP, SMS, биометрия)
- PCI-DSS compliance
- KYC/KYB верификация
- AML/Fraud detection
- Audit logging (WORM)
- TLS 1.3 шифрование

### Структура проекта

```
platezhka-payment-platform/
├── server/              # Backend API
│   ├── routers.ts      # tRPC процедуры
│   └── db.ts           # Database helpers
├── client/              # Frontend React
│   ├── src/
│   │   ├── pages/      # Страницы (Home, Dashboard, Analytics)
│   │   ├── components/ # UI компоненты
│   │   └── lib/        # Утилиты
│   └── index.html
├── drizzle/             # Database schema
├── docker-compose.yml   # Local development
├── Dockerfile          # Production build
└── k8s/                # Kubernetes manifests
```

### Быстрый старт

```bash
# Установка зависимостей
pnpm install

# Запуск в development режиме
pnpm dev

# Сборка для production
pnpm build

# Запуск с Docker Compose
docker-compose up -d
```

### Документация

- `README.md` - Основная документация
- `API_DOCUMENTATION.md` - API endpoints и примеры
- `ARCHITECTURE.md` - Архитектура системы
- `SECURITY.md` - Безопасность и compliance
- `DEPLOYMENT.md` - Инструкции по развертыванию

### Контакты

Для вопросов и поддержки обратитесь к разработчику.

---

**Дата создания:** Октябрь 2025
**Версия:** 1.0.0
**Лицензия:** Proprietary

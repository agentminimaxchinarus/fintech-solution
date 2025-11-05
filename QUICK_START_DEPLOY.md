# ⚡ Быстрый старт развертывания

**Время**: 15 минут  
**Стоимость**: $0/месяц  
**Платформы**: Vercel + Railway + Supabase  

---

## 🎯 Пошаговая инструкция

### Шаг 1: Supabase (5 минут)

1. Перейдите на https://app.supabase.com/
2. Создайте новый проект `fintech-solution`
3. Скопируйте:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Выполните SQL из файла `/docs/deployment/VERCEL_RAILWAY_SUPABASE_DEPLOY.md` раздел 2.3

### Шаг 2: Railway (5 минут)

1. Перейдите на https://railway.app/
2. Создайте проект из GitHub репозитория
3. Создайте сервисы:
   - **api-gateway** (Root: `src/api-gateway`)
   - **payments-service** (Root: `src/acquiring-gateway`)
   - **user-service** (Root: `src/wallets-service`)
4. Добавьте переменные окружения из `.env.example`
5. Скопируйте публичные URL сервисов

### Шаг 3: Vercel (5 минут)

1. Перейдите на https://vercel.com/
2. Импортируйте GitHub репозиторий
3. Настройки:
   - Root Directory: `fintech-solution`
   - Framework: `Vite`
   - Build Command: `pnpm build`
4. Добавьте переменные окружения:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   VITE_API_URL=https://api-gateway.up.railway.app
   ```
5. Deploy!

---

## ✅ Готово!

Ваше приложение развернуто:

- **Frontend**: `https://your-project.vercel.app`
- **API**: `https://api-gateway.up.railway.app`
- **Database**: Supabase

---

## 📚 Подробная документация

Для детальной информации читайте:
- [Полное руководство по развертыванию](/docs/deployment/VERCEL_RAILWAY_SUPABASE_DEPLOY.md) (1103 строки)
- [Сравнение платформ](/docs/deployment/platforms-comparison.md) (509 строк)
- [Бесплатные хостинги](/docs/deployment/free-hosting-guide.md) (467 строк)

---

## 🆘 Помощь

Столкнулись с проблемами? Смотрите раздел **"Устранение неполадок"** в полном руководстве.

---

**Автор**: Искандер  
**Проект**: Финтех Решение  
**Дата**: 03.11.2025

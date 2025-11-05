import { Link } from 'react-router-dom';
import { BookOpen, Code, Key, FileText, Zap, Shield } from 'lucide-react';

export default function MerchantDocs() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-blue-400" />
              <h1 className="text-xl font-bold text-white">Документация для разработчиков</h1>
            </div>
            <Link to="/" className="text-blue-400 hover:text-blue-300">На главную</Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-white mb-6">
            API Документация
          </h2>
          <p className="text-slate-300 text-lg mb-12">
            Полная документация REST API платформы «Финтех Решение» для интеграции платежей в ваше приложение.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <div className="bg-blue-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Code className="h-6 w-6 text-blue-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Быстрый старт</h3>
              <p className="text-slate-400 text-sm mb-4">
                Получите client_id/secret и сделайте первый запрос за 5 минут
              </p>
              <code className="text-xs text-green-400 bg-slate-900/50 p-2 rounded block">
                POST /oauth2/token
              </code>
            </div>

            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <div className="bg-purple-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Key className="h-6 w-6 text-purple-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Аутентификация</h3>
              <p className="text-slate-400 text-sm mb-4">
                OAuth2 Client Credentials, JWT токены с TTL ≤ 15 мин
              </p>
              <code className="text-xs text-green-400 bg-slate-900/50 p-2 rounded block">
                Authorization: Bearer JWT
              </code>
            </div>

            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <div className="bg-green-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-green-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Платежи</h3>
              <p className="text-slate-400 text-sm mb-4">
                P2P, B2B, B2C переводы с идемпотентностью
              </p>
              <code className="text-xs text-green-400 bg-slate-900/50 p-2 rounded block">
                POST /api/v1/payments
              </code>
            </div>

            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
              <div className="bg-orange-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-orange-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Безопасность</h3>
              <p className="text-slate-400 text-sm mb-4">
                Идемпотентность, HMAC вебхуки, анти-replay защита
              </p>
              <code className="text-xs text-green-400 bg-slate-900/50 p-2 rounded block">
                Idempotency-Key: uuid
              </code>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-8">
            <h3 className="text-2xl font-bold text-white mb-4">OpenAPI Specification</h3>
            <p className="text-slate-300 mb-6">
              Согласно ТЗ раздел «OpenAPI 3.0 (Merchant Public API)». Полная спецификация включает:
            </p>
            <ul className="space-y-2 text-slate-300">
              <li>• <strong>Аутентификация:</strong> OAuth2 Client Credentials → JWT</li>
              <li>• <strong>Счета:</strong> GET /api/v1/accounts, GET /api/v1/accounts/:id/statement</li>
              <li>• <strong>Платежи:</strong> POST /api/v1/payments (с Idempotency-Key)</li>
              <li>• <strong>Инвойсы:</strong> POST /api/v1/invoices, POST /api/v1/invoices/:id/pay</li>
              <li>• <strong>Выплаты B2C:</strong> POST /api/v1/payouts, POST /api/v1/payouts/bulk</li>
              <li>• <strong>Settlement:</strong> POST /api/v1/settlements/export</li>
              <li>• <strong>Подписки:</strong> POST /api/v1/subscriptions</li>
              <li>• <strong>Вебхуки:</strong> POST /api/v1/webhooks</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

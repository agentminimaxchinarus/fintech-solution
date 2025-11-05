import { Link } from 'react-router-dom';
import { ArrowRight, Users, Building2, Shield, BookOpen, TrendingUp, Lock, Zap } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-lg">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Финтех Решение</h1>
                <p className="text-sm text-slate-400">Enterprise Payment Platform</p>
              </div>
            </div>
            <Link
              to="/login"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Войти
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20">
        <div className="text-center max-w-4xl mx-auto mb-20">
          <h2 className="text-5xl font-bold text-white mb-6">
            Платежная платформа <br />
            <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              нового поколения
            </span>
          </h2>
          <p className="text-xl text-slate-300 mb-8">
            Моментальные расчеты 24/7. B2B, B2C, P2P переводы с мгновенным клирингом.
            <br />
            Производительность: p95 ≤ 300мс, ≥2000 TPS. Надежность 99.9%.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/docs"
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors inline-flex items-center gap-2"
            >
              Документация
              <BookOpen className="h-5 w-5" />
            </Link>
            <Link
              to="/login"
              className="px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors inline-flex items-center gap-2"
            >
              Начать работу
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="bg-blue-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Zap className="h-6 w-6 text-blue-400" />
            </div>
            <h3 className="text-white font-semibold mb-2">Мгновенно</h3>
            <p className="text-slate-400 text-sm">
              p95 ≤ 300мс. Онлайн AML/Fraud ≤ 100мс. Мгновенные внутренние переводы 24/7.
            </p>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="bg-green-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-green-400" />
            </div>
            <h3 className="text-white font-semibold mb-2">Безопасно</h3>
            <p className="text-slate-400 text-sm">
              PCI DSS Level 1. GDPR. ISO 27001. AML/KYC проверки. Двойная запись.
            </p>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="bg-purple-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Lock className="h-6 w-6 text-purple-400" />
            </div>
            <h3 className="text-white font-semibold mb-2">Надежно</h3>
            <p className="text-slate-400 text-sm">
              99.9% uptime. RTO ≤ 15 мин. RPO ≤ 5 мин. Идемпотентность. Без дублей.
            </p>
          </div>

          <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
            <div className="bg-orange-500/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="h-6 w-6 text-orange-400" />
            </div>
            <h3 className="text-white font-semibold mb-2">Масштабируемо</h3>
            <p className="text-slate-400 text-sm">
              ≥2000 TPS в пике. Микросервисная архитектура. Kafka. Redis Cluster.
            </p>
          </div>
        </div>

        {/* Portals */}
        <div className="grid md:grid-cols-3 gap-6">
          <Link
            to="/app"
            className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-8 hover:shadow-2xl hover:shadow-blue-500/20 transition-all group"
          >
            <Users className="h-12 w-12 text-white mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">P2P Кошелек</h3>
            <p className="text-blue-100 mb-4">
              Для физических лиц. Мгновенные P2P переводы, получение B2C выплат, карты и QR.
            </p>
            <div className="flex items-center gap-2 text-white font-semibold group-hover:gap-3 transition-all">
              Войти в приложение
              <ArrowRight className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/business"
            className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-8 hover:shadow-2xl hover:shadow-purple-500/20 transition-all group"
          >
            <Building2 className="h-12 w-12 text-white mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">B2B Портал</h3>
            <p className="text-purple-100 mb-4">
              Для компаний. B2B переводы, инвойсы, массовые B2C выплаты, API интеграции.
            </p>
            <div className="flex items-center gap-2 text-white font-semibold group-hover:gap-3 transition-all">
              Войти в портал
              <ArrowRight className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/admin"
            className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-2xl p-8 hover:shadow-2xl hover:shadow-slate-500/20 transition-all group border border-slate-600"
          >
            <Shield className="h-12 w-12 text-white mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Админ Панель</h3>
            <p className="text-slate-300 mb-4">
              Управление системой. AML/Fraud кейсы, лимиты, роли, аудит, мониторинг.
            </p>
            <div className="flex items-center gap-2 text-white font-semibold group-hover:gap-3 transition-all">
              Войти в панель
              <ArrowRight className="h-5 w-5" />
            </div>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700 bg-slate-900/50 backdrop-blur-sm mt-20">
        <div className="container mx-auto px-6 py-8">
          <div className="text-center text-slate-400 text-sm">
            <p>© 2025 Финтех Решение. Автор: Искандер. Enterprise-Grade Payment Platform.</p>
            <p className="mt-2">
              <Link to="/docs" className="hover:text-white transition-colors">Документация</Link>
              {' • '}
              <a href="#" className="hover:text-white transition-colors">API Reference</a>
              {' • '}
              <a href="#" className="hover:text-white transition-colors">Поддержка</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

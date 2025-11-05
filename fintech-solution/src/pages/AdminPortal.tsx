import { Routes, Route } from 'react-router-dom';
import { Shield } from 'lucide-react';

function AdminDashboard() {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="text-center">
          <Shield className="h-16 w-16 text-slate-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-4">Админ Панель</h2>
          <p className="text-slate-300 text-lg mb-6">
            Управление системой, AML/Fraud кейсы, лимиты, роли, аудит, мониторинг.
          </p>
          <div className="grid md:grid-cols-3 gap-4 mt-8">
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">AML Кейсы</h3>
              <p className="text-slate-400 text-sm">Управление подозрительными транзакциями</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">Мониторинг</h3>
              <p className="text-slate-400 text-sm">Метрики p95/p99, TPS, error rate</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">Аудит</h3>
              <p className="text-slate-400 text-sm">Полный журнал всех действий (WORM)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPortal() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <Routes>
        <Route path="/" element={<AdminDashboard />} />
      </Routes>
    </div>
  );
}

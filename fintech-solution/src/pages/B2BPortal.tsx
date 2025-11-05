import { Routes, Route } from 'react-router-dom';
import { Building2 } from 'lucide-react';

function B2BDashboard() {
  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="text-center">
          <Building2 className="h-16 w-16 text-purple-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-4">B2B Портал</h2>
          <p className="text-slate-300 text-lg mb-6">
            Портал для юридических лиц. B2B переводы, инвойсы, массовые B2C выплаты, API интеграции.
          </p>
          <div className="grid md:grid-cols-3 gap-4 mt-8">
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">B2B Переводы</h3>
              <p className="text-slate-400 text-sm">Мгновенные внутри контура, внешние в окно банка</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">Массовые выплаты</h3>
              <p className="text-slate-400 text-sm">До 10,000 B2C выплат за запрос</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-2">API</h3>
              <p className="text-slate-400 text-sm">REST API с OAuth2 и вебхуками</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function B2BPortal() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <Routes>
        <Route path="/" element={<B2BDashboard />} />
      </Routes>
    </div>
  );
}

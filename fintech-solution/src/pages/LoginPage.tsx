import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth-store';
import { Users, Building2, Shield, ArrowLeft } from 'lucide-react';
import type { User, Company } from '@/types/domain';
import { KYCLevel, RiskTier, UserStatus, KYBStatus, CompanyStatus } from '@/types/domain';

export default function LoginPage() {
  const [selectedPortal, setSelectedPortal] = useState<'user' | 'company' | 'admin' | null>(null);
  const navigate = useNavigate();
  const { loginAsUser, loginAsCompany, loginAsAdmin } = useAuthStore();

  const handleLogin = (portal: 'user' | 'company' | 'admin') => {
    // Для демо - автоматический вход с тестовыми данными
    // В реальной системе - форма логина с проверкой credentials

    if (portal === 'user') {
      const mockUser: User = {
        user_id: 'user_1',
        phone: '+7 777 123 4567',
        email: 'ivan@example.kz',
        full_name: 'Иван Петров',
        kyc_level: KYCLevel.FULL,
        risk_tier: RiskTier.LOW,
        status: UserStatus.ACTIVE,
        mfa_enabled: true,
        biometric_enrolled: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      loginAsUser(mockUser, 'mock_token_user');
      navigate('/app');
    } else if (portal === 'company') {
      const mockCompany: Company = {
        company_id: 'company_1',
        legal_name: 'ТОО "Инновации КZ"',
        bin_iin: '123456789012',
        jurisdiction: 'KZ',
        kyb_status: KYBStatus.APPROVED,
        risk_tier: RiskTier.LOW,
        status: CompanyStatus.ACTIVE,
        contact_email: 'info@innovations.kz',
        contact_phone: '+7 727 555 1234',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      loginAsCompany(mockCompany, 'mock_token_company');
      navigate('/business');
    } else {
      loginAsAdmin('mock_token_admin');
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-6">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-12">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            На главную
          </button>
          <h1 className="text-4xl font-bold text-white mb-4">Вход в систему</h1>
          <p className="text-slate-400">Выберите тип портала для входа</p>
        </div>

        {!selectedPortal ? (
          <div className="grid md:grid-cols-3 gap-6">
            <button
              onClick={() => setSelectedPortal('user')}
              className="bg-slate-800/50 backdrop-blur border-2 border-slate-700 hover:border-blue-500 rounded-2xl p-8 transition-all group text-left"
            >
              <div className="bg-blue-500/10 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:bg-blue-500/20 transition-colors">
                <Users className="h-8 w-8 text-blue-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">P2P Кошелек</h3>
              <p className="text-slate-400">
                Для физических лиц. P2P переводы, получение выплат, карты.
              </p>
            </button>

            <button
              onClick={() => setSelectedPortal('company')}
              className="bg-slate-800/50 backdrop-blur border-2 border-slate-700 hover:border-purple-500 rounded-2xl p-8 transition-all group text-left"
            >
              <div className="bg-purple-500/10 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:bg-purple-500/20 transition-colors">
                <Building2 className="h-8 w-8 text-purple-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">B2B Портал</h3>
              <p className="text-slate-400">
                Для компаний. B2B переводы, инвойсы, массовые выплаты.
              </p>
            </button>

            <button
              onClick={() => setSelectedPortal('admin')}
              className="bg-slate-800/50 backdrop-blur border-2 border-slate-700 hover:border-slate-500 rounded-2xl p-8 transition-all group text-left"
            >
              <div className="bg-slate-500/10 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:bg-slate-500/20 transition-colors">
                <Shield className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Админ Панель</h3>
              <p className="text-slate-400">
                Управление системой, AML/Fraud кейсы, мониторинг.
              </p>
            </button>
          </div>
        ) : (
          <div className="max-w-md mx-auto">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
              <div className="text-center mb-6">
                <div className="bg-blue-500/10 w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4">
                  {selectedPortal === 'user' && <Users className="h-8 w-8 text-blue-400" />}
                  {selectedPortal === 'company' && <Building2 className="h-8 w-8 text-purple-400" />}
                  {selectedPortal === 'admin' && <Shield className="h-8 w-8 text-slate-400" />}
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  {selectedPortal === 'user' && 'P2P Кошелек'}
                  {selectedPortal === 'company' && 'B2B Портал'}
                  {selectedPortal === 'admin' && 'Админ Панель'}
                </h3>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    {selectedPortal === 'user' ? 'Телефон' : 'Email'}
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder={selectedPortal === 'user' ? '+7 777 123 4567' : 'admin@example.com'}
                    defaultValue={
                      selectedPortal === 'user' ? '+7 777 123 4567' : 
                      selectedPortal === 'company' ? 'info@innovations.kz' : 
                      'admin@fintech.kz'
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Пароль</label>
                  <input
                    type="password"
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder="••••••••"
                    defaultValue="demo1234"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => handleLogin(selectedPortal)}
                  className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
                >
                  Войти
                </button>
                <button
                  onClick={() => setSelectedPortal(null)}
                  className="w-full px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors"
                >
                  Назад
                </button>
              </div>

              <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <p className="text-sm text-blue-300 text-center">
                  Демо режим: используйте любые данные для входа
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

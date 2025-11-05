import { useAuthStore } from '@/stores/auth-store';
import { User, Shield, Smartphone, Bell, Lock } from 'lucide-react';

export default function P2PProfile() {
  const { user } = useAuthStore();

  if (!user) return null;

  const kycLevelInfo = {
    NONE: { label: 'Не пройдена', color: 'text-red-400', bg: 'bg-red-500/10' },
    BASIC: { label: 'Базовая', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    FULL: { label: 'Полная', color: 'text-green-400', bg: 'bg-green-500/10' },
    ENHANCED: { label: 'Расширенная', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  };

  const currentKYC = kycLevelInfo[user.kyc_level];

  return (
    <div className="max-w-4xl mx-auto pb-24 space-y-6">
      {/* Profile Card */}
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <User className="h-10 w-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{user.full_name}</h2>
            <p className="text-slate-400">{user.phone}</p>
            {user.email && <p className="text-slate-500 text-sm">{user.email}</p>}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-1">KYC Уровень</p>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg ${currentKYC.bg}`}>
              <Shield className={`h-4 w-4 ${currentKYC.color}`} />
              <span className={`font-medium ${currentKYC.color}`}>{currentKYC.label}</span>
            </div>
          </div>

          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-1">Уровень риска</p>
            <p className="text-white font-semibold">{user.risk_tier}</p>
          </div>

          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-1">Статус</p>
            <p className="text-green-400 font-semibold">{user.status}</p>
          </div>

          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-1">Дата регистрации</p>
            <p className="text-white font-semibold">
              {new Date(user.created_at).toLocaleDateString('ru-RU')}
            </p>
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <Lock className="h-6 w-6 text-blue-400" />
          <h3 className="text-xl font-bold text-white">Безопасность</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-white font-medium">Биометрия</p>
                <p className="text-slate-400 text-sm">Вход по отпечатку пальца</p>
              </div>
            </div>
            <div
              className={`px-3 py-1 rounded-lg ${
                user.biometric_enrolled ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
              }`}
            >
              {user.biometric_enrolled ? 'Включена' : 'Выключена'}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-white font-medium">Двухфакторная аутентификация</p>
                <p className="text-slate-400 text-sm">MFA защита аккаунта</p>
              </div>
            </div>
            <div
              className={`px-3 py-1 rounded-lg ${
                user.mfa_enabled ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
              }`}
            >
              {user.mfa_enabled ? 'Включена' : 'Выключена'}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-white font-medium">Push-уведомления</p>
                <p className="text-slate-400 text-sm">Уведомления о транзакциях</p>
              </div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-green-500/10 text-green-400">Включены</div>
          </div>
        </div>
      </div>

      {/* Compliance Info */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6">
        <h4 className="text-blue-300 font-semibold mb-2">Соответствие требованиям</h4>
        <p className="text-blue-200 text-sm">
          Все операции проходят обязательные AML/KYC проверки в соответствии с требованиями ЦБ РК.
          Ваши данные защищены согласно PCI DSS Level 1, GDPR и ISO 27001.
        </p>
      </div>
    </div>
  );
}

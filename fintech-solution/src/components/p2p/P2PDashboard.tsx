import { usePaymentStore } from '@/stores/payment-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/utils';
import { Wallet, TrendingUp, TrendingDown, Send, QrCode, CreditCard, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function P2PDashboard() {
  const { user } = useAuthStore();
  const { accounts, payments, loadAccounts, loadPayments } = usePaymentStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const mainAccount = accounts[0];

  useEffect(() => {
    if (user && mainAccount) {
      loadPayments(mainAccount.account_id);
    }
  }, [user, mainAccount, loadPayments]);

  const recentPayments = payments.slice(0, 5);
  
  // Статистика
  const totalReceived = payments
    .filter(p => p.to_account === mainAccount?.account_id && p.state === 'CLEARED')
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);
  
  const totalSent = payments
    .filter(p => p.from_account === mainAccount?.account_id && p.state === 'CLEARED')
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    if (user) {
      loadAccounts(user.user_id);
      if (mainAccount) {
        loadPayments(mainAccount.account_id);
      }
    }
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Balance Card */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-2xl p-8 shadow-xl">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-blue-100 text-sm mb-2">Доступно</p>
            <p className="text-4xl font-bold text-white">
              {mainAccount ? formatMoney(mainAccount.available, mainAccount.currency) : '0.00 ₸'}
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className={`p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-all ${isRefreshing ? 'animate-spin' : ''}`}
          >
            <RefreshCw className="h-5 w-5 text-white" />
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/10 rounded-lg p-3 backdrop-blur">
            <div className="flex items-center gap-2 text-green-300 mb-1">
              <TrendingDown className="h-4 w-4" />
              <span className="text-xs">Получено</span>
            </div>
            <p className="text-white font-semibold">
              {mainAccount ? formatMoney(totalReceived, mainAccount.currency) : '0.00 ₸'}
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-3 backdrop-blur">
            <div className="flex items-center gap-2 text-red-300 mb-1">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs">Отправлено</span>
            </div>
            <p className="text-white font-semibold">
              {mainAccount ? formatMoney(totalSent, mainAccount.currency) : '0.00 ₸'}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        <Link
          to="/app/transfer"
          className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6 hover:bg-slate-800 transition-all text-center"
        >
          <div className="bg-blue-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Send className="h-6 w-6 text-blue-400" />
          </div>
          <p className="text-white font-medium text-sm">Перевести</p>
        </Link>

        <button className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6 hover:bg-slate-800 transition-all text-center">
          <div className="bg-purple-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
            <QrCode className="h-6 w-6 text-purple-400" />
          </div>
          <p className="text-white font-medium text-sm">QR код</p>
        </button>

        <button className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6 hover:bg-slate-800 transition-all text-center">
          <div className="bg-green-500/10 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-3">
            <CreditCard className="h-6 w-6 text-green-400" />
          </div>
          <p className="text-white font-medium text-sm">Пополнить</p>
        </button>
      </div>

      {/* Recent Transactions */}
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Последние операции</h2>
          <Link to="/app/history" className="text-blue-400 hover:text-blue-300 text-sm font-medium">
            Все
          </Link>
        </div>

        {recentPayments.length === 0 ? (
          <div className="text-center py-12">
            <Wallet className="h-12 w-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Нет транзакций</p>
            <p className="text-slate-500 text-sm mt-1">Создайте первый перевод</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentPayments.map((payment) => {
              const isIncoming = payment.to_account === mainAccount?.account_id;
              return (
                <div
                  key={payment.payment_id}
                  className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg hover:bg-slate-900 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isIncoming ? 'bg-green-500/10' : 'bg-red-500/10'
                    }`}>
                      {isIncoming ? (
                        <TrendingDown className="h-5 w-5 text-green-400" />
                      ) : (
                        <TrendingUp className="h-5 w-5 text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-white font-medium">
                        {isIncoming ? 'Получено' : 'Отправлено'}
                      </p>
                      <p className="text-slate-400 text-sm">
                        {new Date(payment.created_at).toLocaleString('ru-RU')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${isIncoming ? 'text-green-400' : 'text-red-400'}`}>
                      {isIncoming ? '+' : '-'}{formatMoney(payment.amount, payment.currency)}
                    </p>
                    <p className="text-slate-500 text-xs">{payment.state}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

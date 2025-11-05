import { usePaymentStore } from '@/stores/payment-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/utils';
import { Clock, TrendingUp, TrendingDown, Search, Filter } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function P2PHistory() {
  const { user } = useAuthStore();
  const { accounts, payments, loadPayments } = usePaymentStore();
  const [filter, setFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const mainAccount = accounts[0];

  useEffect(() => {
    if (mainAccount) {
      loadPayments(mainAccount.account_id);
    }
  }, [mainAccount, loadPayments]);

  const filteredPayments = payments.filter((payment) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'sent' && payment.from_account === mainAccount?.account_id) ||
      (filter === 'received' && payment.to_account === mainAccount?.account_id);

    const matchesSearch =
      !searchTerm ||
      payment.payment_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.purpose?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-4xl mx-auto pb-24">
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-purple-500/10 p-3 rounded-lg">
            <Clock className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">История операций</h2>
            <p className="text-slate-400 text-sm">Все ваши транзакции</p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              placeholder="Поиск по ID или назначению"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Все
            </button>
            <button
              onClick={() => setFilter('sent')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'sent'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Отправлено
            </button>
            <button
              onClick={() => setFilter('received')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'received'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Получено
            </button>
          </div>
        </div>

        {/* Transactions List */}
        {filteredPayments.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="h-12 w-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">Нет транзакций</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPayments.map((payment) => {
              const isIncoming = payment.to_account === mainAccount?.account_id;
              const stateColor = {
                CLEARED: 'text-green-400',
                PENDING: 'text-yellow-400',
                FAILED: 'text-red-400',
                REVIEW: 'text-orange-400',
              }[payment.state];

              return (
                <div
                  key={payment.payment_id}
                  className="p-4 bg-slate-900/50 rounded-lg hover:bg-slate-900 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isIncoming ? 'bg-green-500/10' : 'bg-red-500/10'
                        }`}
                      >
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
                          {payment.purpose || 'Без назначения'}
                        </p>
                        <p className="text-slate-500 text-xs mt-1">
                          ID: {payment.payment_id.substring(0, 16)}...
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold text-lg ${
                          isIncoming ? 'text-green-400' : 'text-red-400'
                        }`}
                      >
                        {isIncoming ? '+' : '-'}{formatMoney(payment.amount, payment.currency)}
                      </p>
                      <p className={`text-xs ${stateColor}`}>{payment.state}</p>
                      <p className="text-slate-500 text-xs mt-1">
                        {new Date(payment.created_at).toLocaleString('ru-RU')}
                      </p>
                    </div>
                  </div>

                  {payment.metadata && (
                    <div className="mt-2 pt-2 border-t border-slate-700">
                      <p className="text-slate-500 text-xs">
                        Метаданные: {JSON.stringify(payment.metadata)}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

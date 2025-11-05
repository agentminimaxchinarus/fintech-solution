import { useState } from 'react';
import { usePaymentStore } from '@/stores/payment-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney, generateIdempotencyKey, isValidAmount } from '@/lib/utils';
import { Send, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { paymentService } from '@/lib/payment-service';

export default function P2PTransfer() {
  const { user } = useAuthStore();
  const { accounts, createPayment } = usePaymentStore();
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [purpose, setPurpose] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const mainAccount = accounts[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);

    if (!mainAccount) {
      setResult({ success: false, message: 'Счет не найден' });
      return;
    }

    if (!isValidAmount(amount)) {
      setResult({ success: false, message: 'Некорректная сумма' });
      return;
    }

    if (!recipient) {
      setResult({ success: false, message: 'Укажите получателя' });
      return;
    }

    setIsProcessing(true);

    try {
      // Находим аккаунт получателя по ID или создаем тестовый
      let toAccount = paymentService.getAccount(recipient);
      
      if (!toAccount) {
        // Для демо - создаем тестовый аккаунт получателя
        toAccount = paymentService.createAccount({
          owner_type: 'USER',
          owner_id: 'user_2',
          currency: mainAccount.currency,
          initial_balance: '100000.00',
        });
      }

      // Создаем платеж
      const payment = await createPayment(
        {
          from_account: mainAccount.account_id,
          to_account: toAccount.account_id,
          amount,
          currency: mainAccount.currency,
          purpose,
        },
        generateIdempotencyKey()
      );

      if (payment.state === 'CLEARED') {
        setResult({
          success: true,
          message: `Перевод успешно выполнен! ID: ${payment.payment_id.substring(0, 8)}`,
        });
        setAmount('');
        setRecipient('');
        setPurpose('');
      } else if (payment.state === 'REVIEW') {
        setResult({
          success: false,
          message: 'Платеж отправлен на проверку AML. Ожидайте подтверждения.',
        });
      } else {
        setResult({
          success: false,
          message: payment.failure_reason || 'Ошибка при выполнении платежа',
        });
      }
    } catch (error: any) {
      setResult({
        success: false,
        message: error.message || 'Произошла ошибка',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-24">
      <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-500/10 p-3 rounded-lg">
            <Send className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Перевод P2P</h2>
            <p className="text-slate-400 text-sm">Моментальный перевод другому пользователю</p>
          </div>
        </div>

        {/* Available Balance */}
        {mainAccount && (
          <div className="bg-slate-900/50 rounded-lg p-4 mb-6">
            <p className="text-slate-400 text-sm mb-1">Доступно</p>
            <p className="text-2xl font-bold text-white">
              {formatMoney(mainAccount.available, mainAccount.currency)}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Recipient */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Получатель
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              placeholder="ID аккаунта или телефон"
              disabled={isProcessing}
            />
            <p className="text-slate-500 text-xs mt-1">
              Для демо используйте: acc_user2_kzt
            </p>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Сумма
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 pr-16"
                placeholder="0.00"
                step="0.01"
                min="0"
                disabled={isProcessing}
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                {mainAccount?.currency || 'KZT'}
              </div>
            </div>
          </div>

          {/* Purpose */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Назначение платежа (необязательно)
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              placeholder="Например: за обед"
              disabled={isProcessing}
            />
          </div>

          {/* Result Message */}
          {result && (
            <div
              className={`p-4 rounded-lg flex items-start gap-3 ${
                result.success
                  ? 'bg-green-500/10 border border-green-500/30'
                  : 'bg-red-500/10 border border-red-500/30'
              }`}
            >
              {result.success ? (
                <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              )}
              <p className={result.success ? 'text-green-300' : 'text-red-300'}>{result.message}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isProcessing || !amount || !recipient}
            className="w-full px-6 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader className="h-5 w-5 animate-spin" />
                Обработка...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                Перевести
              </>
            )}
          </button>
        </form>

        {/* Info */}
        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <p className="text-sm text-blue-300">
            <strong>Моментальный перевод:</strong> Деньги поступят получателю мгновенно.
            Все транзакции проходят AML/Fraud проверки (p95 ≤ 300мс согласно ТЗ).
          </p>
        </div>
      </div>
    </div>
  );
}

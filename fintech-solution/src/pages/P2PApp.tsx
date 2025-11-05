import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, Send, Clock, User, LogOut, Wallet } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { usePaymentStore } from '@/stores/payment-store';
import { useEffect } from 'react';

import P2PDashboard from '@/components/p2p/P2PDashboard';
import P2PTransfer from '@/components/p2p/P2PTransfer';
import P2PHistory from '@/components/p2p/P2PHistory';
import P2PProfile from '@/components/p2p/P2PProfile';

export default function P2PApp() {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { loadAccounts } = usePaymentStore();

  useEffect(() => {
    if (user) {
      loadAccounts(user.user_id);
    }
  }, [user, loadAccounts]);

  const navItems = [
    { path: '/app', icon: Home, label: 'Главная' },
    { path: '/app/transfer', icon: Send, label: 'Перевод' },
    { path: '/app/history', icon: Clock, label: 'История' },
    { path: '/app/profile', icon: User, label: 'Профиль' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-lg">
                <Wallet className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">P2P Кошелек</h1>
                <p className="text-sm text-slate-400">{user?.full_name}</p>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                window.location.href = '/';
              }}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              Выход
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <Routes>
          <Route path="/" element={<P2PDashboard />} />
          <Route path="/transfer" element={<P2PTransfer />} />
          <Route path="/history" element={<P2PHistory />} />
          <Route path="/profile" element={<P2PProfile />} />
        </Routes>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-lg border-t border-slate-700">
        <div className="container mx-auto px-6">
          <div className="flex justify-around py-3">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'text-blue-400 bg-blue-500/10'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}

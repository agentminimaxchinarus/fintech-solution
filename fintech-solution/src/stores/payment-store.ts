// Payment Store - Управление платежами

import { create } from 'zustand';
import type { Payment, Account, LedgerEntry } from '@/types/domain';
import { paymentService } from '@/lib/payment-service';

interface PaymentState {
  payments: Payment[];
  accounts: Account[];
  ledgerEntries: LedgerEntry[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadAccounts: (ownerId: string) => void;
  loadPayments: (accountId: string) => void;
  createPayment: (request: any, idempotencyKey: string) => Promise<Payment>;
  getAccountBalance: (accountId: string) => string;
  refreshData: () => void;
}

export const usePaymentStore = create<PaymentState>((set, get) => ({
  payments: [],
  accounts: [],
  ledgerEntries: [],
  isLoading: false,
  error: null,

  loadAccounts: (ownerId: string) => {
    set({ isLoading: true, error: null });
    try {
      const accounts = paymentService.getOwnerAccounts(ownerId);
      set({ accounts, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false 
      });
    }
  },

  loadPayments: (accountId: string) => {
    set({ isLoading: true, error: null });
    try {
      const payments = paymentService.getAccountPayments(accountId);
      set({ payments, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false 
      });
    }
  },

  createPayment: async (request, idempotencyKey) => {
    set({ isLoading: true, error: null });
    try {
      const result = await paymentService.createPayment(request, idempotencyKey);
      
      // Обновляем локальное состояние
      set(state => ({
        payments: [result.payment, ...state.payments],
        ledgerEntries: [...result.entries, ...state.ledgerEntries],
        isLoading: false,
      }));

      // Перезагружаем аккаунты чтобы обновить балансы
      const currentOwnerId = get().accounts[0]?.owner_id;
      if (currentOwnerId) {
        get().loadAccounts(currentOwnerId);
      }

      return result.payment;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        isLoading: false 
      });
      throw error;
    }
  },

  getAccountBalance: (accountId: string) => {
    const account = get().accounts.find(a => a.account_id === accountId);
    return account?.available || '0.00';
  },

  refreshData: () => {
    const currentOwnerId = get().accounts[0]?.owner_id;
    const currentAccountId = get().accounts[0]?.account_id;
    
    if (currentOwnerId) {
      get().loadAccounts(currentOwnerId);
    }
    if (currentAccountId) {
      get().loadPayments(currentAccountId);
    }
  },
}));

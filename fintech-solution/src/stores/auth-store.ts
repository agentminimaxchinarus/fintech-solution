// Auth Store - Управление аутентификацией и сессией

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Company } from '@/types/domain';

type UserType = 'user' | 'company' | 'admin' | null;

interface AuthState {
  isAuthenticated: boolean;
  userType: UserType;
  user: User | null;
  company: Company | null;
  accessToken: string | null;
  
  // Actions
  loginAsUser: (user: User, token: string) => void;
  loginAsCompany: (company: Company, token: string) => void;
  loginAsAdmin: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      userType: null,
      user: null,
      company: null,
      accessToken: null,

      loginAsUser: (user, token) => set({
        isAuthenticated: true,
        userType: 'user',
        user,
        company: null,
        accessToken: token,
      }),

      loginAsCompany: (company, token) => set({
        isAuthenticated: true,
        userType: 'company',
        user: null,
        company,
        accessToken: token,
      }),

      loginAsAdmin: (token) => set({
        isAuthenticated: true,
        userType: 'admin',
        user: null,
        company: null,
        accessToken: token,
      }),

      logout: () => set({
        isAuthenticated: false,
        userType: null,
        user: null,
        company: null,
        accessToken: null,
      }),
    }),
    {
      name: 'fintech-auth-storage',
    }
  )
);

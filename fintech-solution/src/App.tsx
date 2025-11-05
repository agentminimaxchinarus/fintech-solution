import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './stores/auth-store';

// Pages
import HomePage from './pages/HomePage';
import P2PApp from './pages/P2PApp';
import B2BPortal from './pages/B2BPortal';
import AdminPortal from './pages/AdminPortal';
import MerchantDocs from './pages/MerchantDocs';
import LoginPage from './pages/LoginPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app/*" element={<ProtectedRoute userType="user"><P2PApp /></ProtectedRoute>} />
          <Route path="/business/*" element={<ProtectedRoute userType="company"><B2BPortal /></ProtectedRoute>} />
          <Route path="/admin/*" element={<ProtectedRoute userType="admin"><AdminPortal /></ProtectedRoute>} />
          <Route path="/docs/*" element={<MerchantDocs />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function ProtectedRoute({ children, userType }: { children: React.ReactNode; userType: 'user' | 'company' | 'admin' }) {
  const { isAuthenticated, userType: currentUserType } = useAuthStore();
  
  if (!isAuthenticated || currentUserType !== userType) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

export default App;

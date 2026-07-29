import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthProvider } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';

// Lazy loaded routes for optimal bundle splitting & sub-100ms initial page load
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const WalletPage = lazy(() => import('./pages/WalletPage').then((m) => ({ default: m.WalletPage })));

const PageLoadingFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-8">
    <div className="flex items-center space-x-2 text-[#8a3324] font-bold text-xs font-mono">
      <div className="w-4 h-4 rounded-full border-2 border-[#e8542e] border-t-transparent animate-spin" />
      <span>Loading CEX Module...</span>
    </div>
  </div>
);

function App() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<LandingPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="wallet" element={<WalletPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>

        {/* Global toast notification container */}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1e2129',
              color: '#e0e0e0',
              border: '1px solid #2a2d36',
              fontSize: '13px',
              borderRadius: '12px',
              fontFamily: 'inherit',
            },
            success: {
              iconTheme: { primary: '#0ecb81', secondary: '#1e2129' },
            },
            error: {
              iconTheme: { primary: '#f6465d', secondary: '#1e2129' },
            },
          }}
        />
      </WebSocketProvider>
    </AuthProvider>
  );
}

export default App;

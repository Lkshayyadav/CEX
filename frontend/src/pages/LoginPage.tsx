import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, AlertCircle, Info, Loader2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { useActiveCurrencyRoute } from '../utils/currencyRouterStore';

interface LoginResponse {
  success: boolean;
  data: {
    accessToken: string;
    user: AuthUser;
  };
}

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const activeRoute = useActiveCurrencyRoute();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  // Read registration redirection message
  const infoMessage = location.state?.message as string | undefined;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setForgotNotice(false);

    try {
      const response = await api.post<LoginResponse>('/auth/login', {
        identifier,
        password,
      });

      if (response.data && response.data.success) {
        const { accessToken, user } = response.data.data;
        login(accessToken, user);
        navigate('/dashboard');
      } else {
        setError('Login failed. Unexpected response structure.');
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      const errMsg = err.response?.data?.error?.message || 'Invalid credentials. Please verify your email/username and password.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#f4f1ea] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 selection:bg-[#e8542e] selection:text-white">
      {/* Brand Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6 text-center"
      >
        <Link to="/" className="inline-flex items-center space-x-2.5 group">
          <motion.div
            key={activeRoute.code}
            initial={{ scale: 0.75, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.3 }}
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-all duration-300"
            style={{ backgroundColor: activeRoute.color }}
          >
            {activeRoute.symbol}
          </motion.div>
          <div className="flex items-baseline space-x-1.5">
            <span className="font-extrabold text-3xl tracking-tight text-[#8a3324]">
              cex
            </span>
            <span
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md transition-colors duration-300"
              style={{ backgroundColor: activeRoute.bg, color: activeRoute.color }}
            >
              {activeRoute.code}
            </span>
          </div>
        </Link>
      </motion.div>

      {/* Main Form Container */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="max-w-md w-full bg-[#eae7de] border border-[#e0dcd3] p-8 sm:p-10 rounded-3xl shadow-sm space-y-6"
      >
        <div className="text-center space-y-1.5">
          <h2 className="text-3xl font-bold text-[#8a3324] tracking-tight">Sign In</h2>
          <p className="text-xs text-[#5a524c] font-medium">
            Access your sub-millisecond trading engine dashboard and portfolio balances
          </p>
        </div>

        {infoMessage && !error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center space-x-2 p-3.5 bg-white border border-[#e0dcd3] rounded-2xl text-xs text-[#8a3324] shadow-xs"
          >
            <Info className="w-4 h-4 text-[#e8542e] flex-shrink-0" />
            <span className="font-semibold">{infoMessage}</span>
          </motion.div>
        )}

        {forgotNotice && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-start space-x-2 p-3.5 bg-[#f4f1ea] border border-[#e0dcd3] rounded-2xl text-xs text-[#5a524c]"
          >
            <Sparkles className="w-4 h-4 text-[#e8542e] flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#8a3324] block">Password Reset Support</span>
              For local dev/demo mode, use default test accounts or register a new user using the registration link below.
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center space-x-2 p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
            <span>{error}</span>
          </motion.div>
        )}

        <form className="space-y-5" onSubmit={onSubmit}>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] font-bold text-[#7a7269] uppercase tracking-wider block mb-1.5">
                Email or Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7a7269]">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="bg-white border border-[#e0dcd3] rounded-xl w-full pl-10 pr-4 py-2.5 text-sm text-[#1c1917] placeholder-[#a39e93] focus:outline-none focus:border-[#e8542e] focus:ring-1 focus:ring-[#e8542e] transition-all font-medium"
                  placeholder="name@domain.com or username"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#7a7269] uppercase tracking-wider block mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7a7269]">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white border border-[#e0dcd3] rounded-xl w-full pl-10 pr-4 py-2.5 text-sm text-[#1c1917] placeholder-[#a39e93] focus:outline-none focus:border-[#e8542e] focus:ring-1 focus:ring-[#e8542e] transition-all font-medium"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 bg-white border-[#e0dcd3] rounded text-[#e8542e] focus:ring-[#e8542e] cursor-pointer"
              />
              <label htmlFor="remember-me" className="ml-2 block text-xs text-[#5a524c] font-medium cursor-pointer">
                Remember session
              </label>
            </div>

            <button
              type="button"
              onClick={() => setForgotNotice(!forgotNotice)}
              className="text-xs font-bold text-[#8a3324] hover:text-[#e8542e] transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center space-x-2 py-3 px-4 text-xs font-bold rounded-full text-white bg-[#e8542e] hover:bg-[#d44420] transition-all cursor-pointer shadow-sm hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center pt-2 border-t border-[#e0dcd3]">
          <p className="text-xs text-[#5a524c]">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-[#8a3324] hover:text-[#e8542e] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

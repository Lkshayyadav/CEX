import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, User as UserIcon, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useActiveCurrencyRoute } from '../utils/currencyRouterStore';

export const RegisterPage: React.FC = () => {
  const activeRoute = useActiveCurrencyRoute();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setError('Please agree to the Terms of Service to proceed.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/auth/register', {
        email,
        username,
        password,
      });

      if (response.data && response.data.success) {
        navigate('/login', { state: { message: 'Account created successfully! Please sign in.' } });
      } else {
        setError('Failed to register. Unexpected response from server.');
      }
    } catch (err: any) {
      console.error('Registration failed:', err);
      const errMsg = err.response?.data?.error?.message || 'Registration failed. Please try again.';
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
          <h2 className="text-3xl font-bold text-[#8a3324] tracking-tight">Create Account</h2>
          <p className="text-xs text-[#5a524c] font-medium">
            Get started with sub-millisecond trade execution speeds & real-time orderbooks
          </p>
        </div>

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

        <form className="space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="text-[11px] font-bold text-[#7a7269] uppercase tracking-wider block mb-1.5">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7a7269]">
                <UserIcon className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-white border border-[#e0dcd3] rounded-xl w-full pl-10 pr-4 py-2.5 text-sm text-[#1c1917] placeholder-[#a39e93] focus:outline-none focus:border-[#e8542e] focus:ring-1 focus:ring-[#e8542e] transition-all font-medium"
                placeholder="trader101"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#7a7269] uppercase tracking-wider block mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7a7269]">
                <Mail className="h-4 w-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white border border-[#e0dcd3] rounded-xl w-full pl-10 pr-4 py-2.5 text-sm text-[#1c1917] placeholder-[#a39e93] focus:outline-none focus:border-[#e8542e] focus:ring-1 focus:ring-[#e8542e] transition-all font-medium"
                placeholder="name@domain.com"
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

          <div className="flex items-start pt-1">
            <div className="flex items-center h-5">
              <input
                id="terms"
                name="terms"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="h-4 w-4 bg-white border-[#e0dcd3] rounded text-[#e8542e] focus:ring-[#e8542e] cursor-pointer"
              />
            </div>
            <div className="ml-2 text-xs">
              <label htmlFor="terms" className="text-[#5a524c] cursor-pointer">
                I agree to the <span className="font-bold text-[#8a3324]">Terms of Service</span> and <span className="font-bold text-[#8a3324]">Privacy Policy</span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center space-x-2 py-3 px-4 text-xs font-bold rounded-full text-white bg-[#e8542e] hover:bg-[#d44420] transition-all cursor-pointer shadow-sm hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center pt-2 border-t border-[#e0dcd3]">
          <p className="text-xs text-[#5a524c]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#8a3324] hover:text-[#e8542e] hover:underline">
              Sign in instead
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, User, LogOut, Linkedin, Twitter, Github, Menu, X, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { useActiveCurrencyRoute } from '../utils/currencyRouterStore';
import { QuickSwapModal } from './QuickSwapModal';

interface BalanceResponse {
  success: boolean;
  data: Array<{
    free: string;
    locked: string;
    asset: {
      symbol: string;
      name: string;
    };
  }>;
}

export const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = useAuth();
  const [usdtBalance, setUsdtBalance] = useState<string>('0.00');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isQuickSwapOpen, setIsQuickSwapOpen] = useState(false);

  useEffect(() => {
    const fetchBalance = async () => {
      if (!isLoggedIn) return;
      try {
        const response = await api.get<BalanceResponse>('/balances');
        if (response.data && response.data.success) {
          const usdt = response.data.data.find(b => b.asset.symbol === 'USDT');
          if (usdt) {
            const val = parseFloat(usdt.free);
            setUsdtBalance(isNaN(val) ? '0.00' : val.toFixed(2));
          } else {
            setUsdtBalance('0.00');
          }
        }
      } catch (error) {
        console.error('Failed to fetch header balances:', error);
      }
    };

    fetchBalance();
    const interval = setInterval(fetchBalance, 10000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const activeRoute = useActiveCurrencyRoute();

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#1c1917] flex flex-col font-sans selection:bg-[#e8542e] selection:text-white">
      {/* ==========================================
          Unified Master Weave Header
      ========================================== */}
      <header className="sticky top-0 z-50 bg-[#f4f1ea]/95 backdrop-blur-md border-b border-[#e0dcd3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Left: Branding & Core Navigation */}
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <motion.div
                key={activeRoute.code}
                initial={{ scale: 0.75, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.3 }}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-black text-base shadow-xs group-hover:scale-105 transition-all duration-300"
                style={{ backgroundColor: activeRoute.color }}
              >
                {activeRoute.symbol}
              </motion.div>
              <div className="flex items-baseline space-x-1">
                <span className="font-extrabold text-2xl tracking-tight text-[#8a3324]">
                  cex
                </span>
                <span
                  className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md transition-colors duration-300"
                  style={{ backgroundColor: activeRoute.bg, color: activeRoute.color }}
                >
                  {activeRoute.code}
                </span>
              </div>
            </Link>

            {/* Navigation links */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-[#5a524c]">
              <Link
                to="/"
                className={`transition-colors py-1 ${
                  location.pathname === '/' ? 'text-[#8a3324] font-bold border-b-2 border-[#e8542e]' : 'hover:text-[#8a3324]'
                }`}
              >
                Home
              </Link>
              <Link
                to="/dashboard"
                className={`transition-colors py-1 ${
                  location.pathname === '/dashboard' ? 'text-[#8a3324] font-bold border-b-2 border-[#e8542e]' : 'hover:text-[#8a3324]'
                }`}
              >
                Trade
              </Link>
              <Link
                to="/wallet"
                className={`transition-colors py-1 ${
                  location.pathname === '/wallet' ? 'text-[#8a3324] font-bold border-b-2 border-[#e8542e]' : 'hover:text-[#8a3324]'
                }`}
              >
                Wallet
              </Link>
            </nav>
          </div>

          {/* Right: User Actions & Auth Pills */}
          <div className="flex items-center space-x-3">
            {/* Quick Trade Trigger Button */}
            <button
              onClick={() => setIsQuickSwapOpen(true)}
              className="flex items-center space-x-1.5 bg-[#e8542e] hover:bg-[#8a3324] text-white px-3 py-1.5 rounded-full text-xs font-extrabold transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Quick Trade</span>
            </button>

            {/* GitHub Link */}
            <a
              href="https://github.com/Lkshayyadav/CEX"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center space-x-1.5 bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-3 py-1.5 rounded-full text-xs font-semibold text-[#1c1917] transition-all"
            >
              <Github className="w-3.5 h-3.5 text-[#8a3324]" />
              <span>GitHub</span>
            </a>

            {isLoggedIn && user ? (
              <>
                {/* Live USDT Balance Pill */}
                <Link
                  to="/wallet"
                  className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] transition-all text-xs font-mono"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#e8542e]" />
                  <span className="font-bold text-[#8a3324]">${usdtBalance}</span>
                  <span className="text-[10px] text-[#7a7269]">USDT</span>
                </Link>

                {/* User Tag & Logout */}
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#eae7de] border border-[#e0dcd3] text-xs font-bold text-[#1c1917]">
                    <User className="w-3.5 h-3.5 text-[#8a3324]" />
                    <span className="max-w-[90px] truncate">{user.username}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    title="Sign Out"
                    className="p-1.5 rounded-full bg-[#eae7de] border border-[#e0dcd3] hover:bg-red-100 hover:text-red-600 text-[#5a524c] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-4 py-1.5 rounded-full text-xs font-bold text-[#1c1917] transition-all"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-[#e8542e] hover:bg-[#d44420] text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile Navigation Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-lg text-[#8a3324] hover:bg-[#eae7de] transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-[#f4f1ea] border-b border-[#e0dcd3] px-4 pt-2 pb-6 space-y-3 font-medium text-sm text-[#5a524c]"
            >
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 hover:text-[#8a3324]">Home</Link>
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 hover:text-[#8a3324]">Trade Engine</Link>
              <Link to="/wallet" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 hover:text-[#8a3324]">Wallet & Ledger</Link>
              {!isLoggedIn && (
                <div className="pt-2 flex space-x-2">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2 bg-[#eae7de] rounded-full text-xs font-bold text-[#1c1917]">Sign In</Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2 bg-[#e8542e] text-white rounded-full text-xs font-bold">Get Started</Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ==========================================
          Main Content Viewport
      ========================================== */}
      <main className={location.pathname === '/' ? "flex-1 w-full" : "flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6"}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* ==========================================
          Footer (Shown on app routes like /dashboard, /wallet, /login, /register)
      ========================================== */}
      {location.pathname !== '/' && (
        <footer className="bg-[#faf8f5] border-t border-[#e0dcd3] py-5 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#5a524c] space-y-3 sm:space-y-0 font-medium">
            <div className="flex items-center space-x-6">
              <a
                href="https://www.linkedin.com/in/lakshay-yadav-7141532a9/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1.5 hover:text-[#8a3324] transition-colors"
              >
                <Linkedin className="w-4 h-4 text-[#8a3324]" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://x.com/LakshayYadav21"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1.5 hover:text-[#8a3324] transition-colors"
              >
                <Twitter className="w-4 h-4 text-[#8a3324]" />
                <span>X</span>
              </a>
              <a
                href="https://github.com/Lkshayyadav/CEX"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1.5 hover:text-[#8a3324] transition-colors"
              >
                <Github className="w-4 h-4 text-[#8a3324]" />
                <span>GitHub</span>
              </a>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-[#10b981] font-mono font-bold flex items-center">
                <span className="w-2 h-2 rounded-full bg-[#10b981] inline-block mr-1.5 animate-pulse"></span>
                Matching Engine Operational (0.38ms)
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* Quick Trade Swap Modal */}
      <QuickSwapModal isOpen={isQuickSwapOpen} onClose={() => setIsQuickSwapOpen(false)} />
    </div>
  );
};

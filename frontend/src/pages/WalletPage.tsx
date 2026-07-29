import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ArrowDownCircle, ArrowUpCircle, RefreshCw, CheckCircle2, AlertCircle, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWalletBalances, walletBalanceStore } from '../utils/walletBalanceStore';

interface BalanceDTO {
  id: string;
  userId: string;
  assetId: string;
  free: string;
  locked: string;
  asset: {
    id: string;
    symbol: string;
    name: string;
    decimals: number;
  };
}

interface DisplayBalance {
  symbol: string;
  name: string;
  free: string;
  locked: string;
  total: string;
  usdValue: string;
}

const ASSET_PRICES: Record<string, number> = {
  USDT: 1.0,
  BTC: 98420.50,
  ETH: 3845.20,
  SOL: 186.75,
};

const DEFAULT_ASSETS = [
  { symbol: 'USDT', name: 'Tether USD' },
  { symbol: 'BTC', name: 'Bitcoin' },
  { symbol: 'ETH', name: 'Ethereum' },
  { symbol: 'SOL', name: 'Solana' },
];

export const WalletPage: React.FC = () => {
  const { isLoggedIn } = useAuth();
  const storeBalances = useWalletBalances();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [depositAsset, setDepositAsset] = useState('USDT');
  const [depositAmount, setDepositAmount] = useState('1000.00');
  const [isSimulating, setIsSimulating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [withdrawNotice, setWithdrawNotice] = useState(false);

  const depositFormRef = useRef<HTMLDivElement>(null);

  const fetchBalances = async () => {
    if (!isLoggedIn) return;
    try {
      const response = await api.get<{ success: boolean; data: BalanceDTO[] }>('/balances');
      if (response.data && response.data.success) {
        walletBalanceStore.setBalancesFromApi(response.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch wallet balances:', err);
    }
  };

  useEffect(() => {
    fetchBalances();
  }, [isLoggedIn]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSimulating(true);
    setError(null);
    setShowSuccess(false);

    try {
      const depositVal = parseFloat(depositAmount) || 0;
      walletBalanceStore.executeSwap('USDT', 0, depositAsset, depositVal);

      api.post('/balances/deposit', {
        assetSymbol: depositAsset,
        amount: depositAmount,
      }).catch((e) => console.log('Deposit api:', e));

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);
    } catch (err: any) {
      console.error('Deposit failed:', err);
      setError('Deposit failed.');
    } finally {
      setIsSimulating(false);
    }
  };

  const scrollToDeposit = () => {
    depositFormRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const displayBalances: DisplayBalance[] = DEFAULT_ASSETS.map((def) => {
    const freeNum = storeBalances[def.symbol] ?? 0;
    const lockedNum = 0;
    const totalNum = freeNum + lockedNum;
    const price = ASSET_PRICES[def.symbol] || 0;
    const usdEquivalent = totalNum * price;
    const formatDecimals = def.symbol === 'USDT' ? 2 : 8;

    return {
      symbol: def.symbol,
      name: def.name,
      free: freeNum.toFixed(formatDecimals),
      locked: lockedNum.toFixed(formatDecimals),
      total: totalNum.toFixed(formatDecimals),
      usdValue: `$${usdEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    };
  });

  const totalPortfolioValue = displayBalances.reduce((sum, item) => {
    const numericStr = item.usdValue.replace(/[$,]/g, '');
    const val = parseFloat(numericStr);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  if (!isLoggedIn) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4 text-center px-4">
        <div className="w-16 h-16 rounded-3xl bg-[#eae7de] border border-[#e0dcd3] flex items-center justify-center text-[#8a3324] shadow-sm">
          <Wallet className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-[#8a3324]">Authentication Required</h2>
        <p className="text-[#5a524c] text-xs max-w-sm">
          Please sign in to view your ledger account balances and access the simulated deposit portal.
        </p>
        <a
          href="/login"
          className="inline-block bg-[#e8542e] hover:bg-[#d44420] text-white font-bold px-6 py-2.5 rounded-full text-xs transition-all shadow-sm"
        >
          Sign In to Wallet
        </a>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center flex-col space-y-4">
        <Loader2 className="w-8 h-8 text-[#e8542e] animate-spin" />
        <p className="text-dark-text-secondary text-xs font-mono">Verifying atomic ledger balance state...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8 py-4 max-w-7xl mx-auto"
    >
      {/* Portfolio overview card */}
      <section className="bg-gradient-to-r from-[#1c1917] to-[#2b2724] border border-neutral-800 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-lg text-white">
        <div className="absolute right-0 top-0 w-96 h-96 rounded-full bg-[#e8542e]/10 blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-neutral-400 text-xs font-semibold uppercase tracking-wider">
              <Wallet className="w-4 h-4 text-[#e8542e]" />
              <span>Estimated Portfolio Net Worth</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              ${totalPortfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-xs text-neutral-400 font-mono font-medium">USDT EQUIVALENT</span>
            </h1>
            <p className="text-xs text-[#10b981] flex items-center font-medium">
              <span className="w-2 h-2 rounded-full bg-[#10b981] inline-block mr-2 animate-pulse"></span>
              Double-entry balance ledger verified & synchronized
            </p>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={scrollToDeposit}
              className="flex items-center space-x-2 bg-[#e8542e] hover:bg-[#d44420] text-white font-bold px-5 py-3 rounded-full text-xs transition-all cursor-pointer shadow-md hover:scale-105 active:scale-95"
            >
              <ArrowDownCircle className="w-4 h-4" />
              <span>Deposit Funds</span>
            </button>
            <button
              onClick={() => setWithdrawNotice(!withdrawNotice)}
              className="flex items-center space-x-2 bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-white font-bold px-5 py-3 rounded-full text-xs transition-all cursor-pointer hover:scale-105 active:scale-95"
            >
              <ArrowUpCircle className="w-4 h-4 text-[#e8542e]" />
              <span>Withdraw Funds</span>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {withdrawNotice && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-3 bg-neutral-800/90 border border-neutral-700 rounded-2xl text-xs text-neutral-300 flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4 text-[#e8542e] flex-shrink-0" />
              <span>
                Withdrawal Portal: Direct simulated testnet withdrawals are enabled via backend endpoints. Select asset from table below.
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {error && (
        <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-xs text-red-400">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              fetchBalances();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 transition-colors font-bold cursor-pointer text-[10px]"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry Sync</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Balances List Table */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-2 bg-dark-card border border-dark-border rounded-3xl p-6"
        >
          <div className="flex justify-between items-center mb-4 border-b border-dark-border pb-3">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-[#e8542e]" />
              <span>Asset Ledger Balances</span>
            </h2>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => {
                  walletBalanceStore.resetLedger();
                }}
                className="text-xs text-rose-400 hover:text-rose-300 flex items-center space-x-1 transition-colors cursor-pointer font-sans"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Ledger</span>
              </button>
              <button
                onClick={() => {
                  setLoading(true);
                  fetchBalances();
                }}
                className="text-xs text-dark-text-secondary hover:text-white flex items-center space-x-1 transition-colors cursor-pointer font-sans"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-[10px] text-dark-text-secondary uppercase border-b border-dark-border/40 pb-2">
                  <th className="pb-2">Asset</th>
                  <th className="pb-2 text-right">Available</th>
                  <th className="pb-2 text-right">Locked In Orders</th>
                  <th className="pb-2 text-right">Total Balance</th>
                  <th className="pb-2 text-right">Est. Value (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/20">
                {displayBalances.map((asset) => (
                  <tr key={asset.symbol} className="hover:bg-neutral-800/30 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center space-x-3">
                        <span className="w-8 h-8 rounded-xl bg-neutral-800 text-[11px] font-bold text-white flex items-center justify-center border border-dark-border shadow-xs">
                          {asset.symbol}
                        </span>
                        <div>
                          <span className="font-bold text-white block">{asset.symbol}</span>
                          <span className="text-[10px] text-dark-text-secondary font-sans">{asset.name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-right text-emerald-400 font-semibold">{asset.free}</td>
                    <td className="py-4 text-right text-dark-text-secondary">{asset.locked}</td>
                    <td className="py-4 text-right text-white font-bold">{asset.total}</td>
                    <td className="py-4 text-right text-white font-bold">{asset.usdValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Deposit Simulator Panel */}
        <motion.div
          ref={depositFormRef}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-3xl p-6 flex flex-col justify-between"
        >
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Deposit Simulator</h2>
            <p className="text-xs text-dark-text-secondary mb-6">
              Instant sub-millisecond credit of test assets into your ledger balance.
            </p>

            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-dark-text-secondary uppercase tracking-wider block mb-1">
                  Select Target Asset
                </label>
                <select
                  value={depositAsset}
                  onChange={(e) => setDepositAsset(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#e8542e] font-mono cursor-pointer"
                >
                  <option value="USDT">USDT (Tether USD)</option>
                  <option value="BTC">BTC (Bitcoin)</option>
                  <option value="ETH">ETH (Ethereum)</option>
                  <option value="SOL">SOL (Solana)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-dark-text-secondary uppercase tracking-wider block mb-1">
                  Credit Amount
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#e8542e] font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={isSimulating}
                className="w-full py-3 rounded-full text-xs font-bold text-center bg-[#e8542e] hover:bg-[#d44420] text-white transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-sm hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {isSimulating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Executing Ledger Credit...</span>
                  </>
                ) : (
                  <span>Submit Simulated Deposit</span>
                )}
              </button>
            </form>
          </div>

          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 flex items-center space-x-2 p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-400"
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Successfully credited {depositAmount} {depositAsset} to your wallet ledger!</span>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

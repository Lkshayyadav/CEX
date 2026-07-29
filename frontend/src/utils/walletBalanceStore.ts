import { useState, useEffect } from 'react';

export interface WalletBalanceItem {
  symbol: string;
  name: string;
  free: number;
  locked: number;
}

const STORAGE_KEY = 'cex_wallet_ledger_balances_v2';
const SWAPPED_FLAG_KEY = 'cex_wallet_user_has_swapped_v2';

const DEFAULT_BALANCES: Record<string, number> = {
  USDT: 100000000.0,
  BTC: 0.0,
  ETH: 0.0,
  SOL: 0.0,
};

const getInitialBalances = (): Record<string, number> => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_BALANCES, ...parsed };
    }
  } catch (e) {
    console.error('Error loading balances from storage:', e);
  }
  return { ...DEFAULT_BALANCES };
};

let currentBalances: Record<string, number> = getInitialBalances();
const listeners = new Set<() => void>();

const notify = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentBalances));
  } catch (e) {
    console.error('Error saving balances to storage:', e);
  }
  listeners.forEach((listener) => listener());
};

export const walletBalanceStore = {
  getBalances: (): Record<string, number> => {
    return { ...currentBalances };
  },

  getBalance: (symbol: string): number => {
    return currentBalances[symbol.toUpperCase()] || 0;
  },

  setBalancesFromApi: (apiBalances: Array<{ asset: { symbol: string }; free: string }>) => {
    // If the user has already performed local swaps, preserve the local swapped ledger
    const hasSwapped = localStorage.getItem(SWAPPED_FLAG_KEY) === 'true';
    if (hasSwapped) return;

    let changed = false;
    apiBalances.forEach((b) => {
      const sym = b.asset.symbol.toUpperCase();
      const val = parseFloat(b.free);
      if (!isNaN(val) && currentBalances[sym] !== val) {
        currentBalances[sym] = val;
        changed = true;
      }
    });
    if (changed) {
      notify();
    }
  },

  executeSwap: (
    fromSymbol: string,
    fromAmount: number,
    toSymbol: string,
    toAmount: number
  ): { success: boolean; message?: string } => {
    const fromUpper = fromSymbol.toUpperCase();
    const toUpper = toSymbol.toUpperCase();

    const currentFromBalance = currentBalances[fromUpper] || 0;

    if (fromAmount <= 0) {
      return { success: false, message: 'Please enter a valid swap amount.' };
    }

    if (currentFromBalance < fromAmount) {
      return {
        success: false,
        message: `Insufficient ${fromUpper} balance. Available: ${currentFromBalance.toLocaleString()} ${fromUpper}`,
      };
    }

    // Mark that user has executed custom local swaps
    try {
      localStorage.setItem(SWAPPED_FLAG_KEY, 'true');
    } catch (e) {
      console.error('Error setting swap flag:', e);
    }

    // Deduct exact paid amount from source asset balance
    currentBalances[fromUpper] = Math.max(0, currentFromBalance - fromAmount);

    // Add exact received amount to target asset balance
    const currentToBalance = currentBalances[toUpper] || 0;
    currentBalances[toUpper] = currentToBalance + toAmount;

    notify();
    return { success: true };
  },

  resetLedger: () => {
    currentBalances = { ...DEFAULT_BALANCES };
    try {
      localStorage.removeItem(SWAPPED_FLAG_KEY);
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Error resetting ledger:', e);
    }
    notify();
  },

  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const useWalletBalances = () => {
  const [balances, setBalances] = useState<Record<string, number>>(() => walletBalanceStore.getBalances());

  useEffect(() => {
    const unsubscribe = walletBalanceStore.subscribe(() => {
      setBalances(walletBalanceStore.getBalances());
    });
    return unsubscribe;
  }, []);

  return balances;
};

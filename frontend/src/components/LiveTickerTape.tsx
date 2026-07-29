import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Zap } from 'lucide-react';
import { api } from '../lib/api';

interface TickerItem {
  symbol: string;
  pair: string;
  price: string;
  change: string;
  isPositive: boolean;
}

const SUPPORTED_MARKETS = [
  { symbol: '₿', pair: 'BTC/USDT', defaultPrice: '98,420.50', defaultChange: '+2.4%' },
  { symbol: 'Ξ', pair: 'ETH/USDT', defaultPrice: '3,845.20', defaultChange: '+1.8%' },
  { symbol: '◎', pair: 'SOL/USDT', defaultPrice: '186.75', defaultChange: '+3.2%' },
];

export const LiveTickerTape: React.FC = () => {
  const [tickers, setTickers] = useState<TickerItem[]>(
    SUPPORTED_MARKETS.map((m) => ({
      symbol: m.symbol,
      pair: m.pair,
      price: m.defaultPrice,
      change: m.defaultChange,
      isPositive: true,
    }))
  );

  useEffect(() => {
    const fetchRealMarketData = async () => {
      try {
        const updated = await Promise.all(
          SUPPORTED_MARKETS.map(async (m) => {
            try {
              const res = await api.get<{
                success: boolean;
                data: { lastPrice?: string; priceChangePercent24h?: string };
              }>(`/ticker?symbol=${m.pair}`);
              if (res.data && res.data.data && res.data.data.lastPrice) {
                const num = parseFloat(res.data.data.lastPrice);
                const pct = parseFloat(res.data.data.priceChangePercent24h || '0');
                return {
                  symbol: m.symbol,
                  pair: m.pair,
                  price: Number(num.toFixed(2)).toLocaleString('en-US', { minimumFractionDigits: 2 }),
                  change: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
                  isPositive: pct >= 0,
                };
              }
            } catch {
              // Ignore individual market ticker fetch errors
            }
            return null;
          })
        );

        setTickers((prev) =>
          prev.map((item, idx) => {
            const fetched = updated[idx];
            return fetched ? fetched : item;
          })
        );
      } catch (err) {
        console.error('Failed to fetch real market tickers:', err);
      }
    };

    fetchRealMarketData();
    const interval = setInterval(fetchRealMarketData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-[#eae7de]/60 border-y border-[#e0dcd3] overflow-hidden py-2 select-none">
      <div className="max-w-7xl mx-auto px-4 flex items-center space-x-3 text-xs">
        {/* Engine Live Status Tag */}
        <div className="flex items-center space-x-1.5 bg-[#e8542e] text-white px-2.5 py-1 rounded-md font-bold shrink-0 shadow-2xs">
          <Zap className="w-3 h-3 fill-current animate-pulse" />
          <span className="text-[10px] uppercase tracking-wider">Live Engine Feed</span>
        </div>

        {/* Live Market Ticker Marquee */}
        <div className="flex-1 overflow-hidden relative">
          <motion.div
            className="flex items-center space-x-8 whitespace-nowrap"
            animate={{ x: [0, -400] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          >
            {[...tickers, ...tickers, ...tickers, ...tickers].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center space-x-2 px-3 py-1 rounded-lg transition-all hover:bg-white/60"
              >
                <span className="font-extrabold text-[#8a3324]">{item.pair}</span>
                <span className="font-mono font-bold text-[#1c1917]">${item.price}</span>
                <span
                  className={`flex items-center space-x-0.5 text-[11px] font-bold ${
                    item.isPositive ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {item.isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span>{item.change}</span>
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

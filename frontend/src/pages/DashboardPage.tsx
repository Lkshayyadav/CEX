import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Maximize2,
  Minimize2,
  Zap,
  Activity,
  BarChart2,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { CandlestickChart, type CandlestickChartHandle } from '../components/CandlestickChart';
import { OrderBook } from '../components/OrderBook';
import { OrderEntry } from '../components/OrderEntry';
import { RecentTrades } from '../components/RecentTrades';
import { OpenOrders } from '../components/OpenOrders';
import { api } from '../lib/api';

const MARKETS = [
  { symbol: 'BTC/USDT', name: 'Bitcoin' },
  { symbol: 'ETH/USDT', name: 'Ethereum' },
  { symbol: 'SOL/USDT', name: 'Solana' },
];

const INTERVALS = ['1m', '15m', '1h', '1d'];

interface MarketTickerDTO {
  symbol: string;
  lastPrice: string;
  priceChange24h: string;
  priceChangePercent24h: string;
  high24h: string;
  low24h: string;
  volume24h: string;
}

export const DashboardPage: React.FC = () => {
  const [selectedMarket, setSelectedMarket] = useState('BTC/USDT');
  const [interval, setInterval] = useState('1m');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [marketDropdownOpen, setMarketDropdownOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const [tickerData, setTickerData] = useState<MarketTickerDTO | null>(null);

  const chartRef = useRef<CandlestickChartHandle | null>(null);
  const orderBookRef = useRef<HTMLDivElement>(null);
  const openOrdersRef = useRef<HTMLDivElement>(null);

  const handleOrderPlaced = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const fetchTickerData = async () => {
    try {
      const response = await api.get<{ success: boolean; data: MarketTickerDTO }>(
        `/markets/${selectedMarket.replace('/', '-')}/ticker`
      );
      if (response.data && response.data.success) {
        setTickerData(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch market ticker:', err);
    }
  };

  useEffect(() => {
    fetchTickerData();
    const timer = window.setInterval(fetchTickerData, 5000);
    return () => window.clearInterval(timer);
  }, [selectedMarket]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const priceNum = tickerData ? parseFloat(tickerData.lastPrice) : 0;
  const priceChangePercentNum = tickerData ? parseFloat(tickerData.priceChangePercent24h) : 0;
  const isPositiveChange = priceChangePercentNum >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 selection:bg-[#e8542e] selection:text-white pb-12"
    >
      {/* ==========================================
          1. Top Market Ticker Bar (Weave Style)
      ========================================== */}
      <section className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        {/* Left: Market Dropdown Selector */}
        <div className="relative">
          <button
            onClick={() => setMarketDropdownOpen(!marketDropdownOpen)}
            className="flex items-center space-x-3 bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-4 py-2 rounded-2xl transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#8a3324] text-white font-black text-xs flex items-center justify-center shadow-xs">
              {selectedMarket.split('/')[0]}
            </div>
            <div className="text-left">
              <div className="text-sm font-bold text-[#8a3324] leading-none flex items-center space-x-1">
                <span>{selectedMarket}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${marketDropdownOpen ? 'rotate-180 text-[#e8542e]' : ''}`} />
              </div>
              <div className="text-[10px] font-mono font-semibold text-[#5a524c] mt-0.5">
                ${priceNum > 0 ? priceNum.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '---'}
              </div>
            </div>
          </button>

          {/* Dropdown Options */}
          {marketDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-48 bg-[#faf8f5] border border-[#e0dcd3] rounded-2xl shadow-lg p-2 z-50 space-y-1">
              {MARKETS.map((m) => (
                <button
                  key={m.symbol}
                  onClick={() => {
                    setSelectedMarket(m.symbol);
                    setMarketDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex justify-between items-center ${
                    selectedMarket === m.symbol ? 'bg-[#e8542e] text-white' : 'text-[#1c1917] hover:bg-[#eae7de]'
                  }`}
                >
                  <span>{m.symbol}</span>
                  <span className="text-[10px] opacity-80">{m.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center/Right: Key Market Metrics */}
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-[10px] text-[#7a7269] uppercase font-semibold block">24h Change</span>
            <span className={`font-mono font-bold flex items-center ${isPositiveChange ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
              {isPositiveChange ? '+' : ''}{priceChangePercentNum.toFixed(2)}%
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[#7a7269] uppercase font-semibold block">24h High</span>
            <span className="font-mono font-bold text-[#8a3324]">
              ${tickerData?.high24h ? parseFloat(tickerData.high24h).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '---'}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[#7a7269] uppercase font-semibold block">24h Low</span>
            <span className="font-mono font-bold text-[#8a3324]">
              ${tickerData?.low24h ? parseFloat(tickerData.low24h).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '---'}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[#7a7269] uppercase font-semibold block">24h Volume ({selectedMarket.split('/')[0]})</span>
            <span className="font-mono font-bold text-[#1c1917]">
              {tickerData?.volume24h ? parseFloat(tickerData.volume24h).toFixed(2) : '---'}
            </span>
          </div>

          <div className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#eae7de] border border-[#e0dcd3] text-[11px] font-semibold text-[#8a3324]">
            <Zap className="w-3.5 h-3.5 text-[#e8542e]" />
            <span>Matching Latency: &lt; 0.4ms</span>
          </div>
        </div>
      </section>

      {/* ==========================================
          2. Main Trading Grid: Chart | OrderBook | OrderEntry
      ========================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Candlestick Chart (7 cols) */}
        <div
          className={`bg-[#faf8f5] transition-all flex flex-col justify-between ${
            isFullscreen
              ? 'fixed inset-0 z-[100] p-4 sm:p-6 bg-[#faf8f5] rounded-none border-none shadow-none w-screen h-screen overflow-hidden'
              : 'border border-[#e0dcd3] rounded-3xl p-5 shadow-xs lg:col-span-7'
          }`}
        >
          {/* Chart Header Bar */}
          <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3 mb-4 shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-[#8a3324] text-white flex items-center justify-center font-bold shadow-xs">
                <BarChart2 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-black text-[#8a3324] leading-tight">
                    {selectedMarket} TradingView Chart
                  </h2>
                  {isFullscreen && (
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                        isPositiveChange ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      ${priceNum > 0 ? priceNum.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '---'} ({isPositiveChange ? '+' : ''}{priceChangePercentNum.toFixed(2)}%)
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-[#5a524c] font-mono font-medium">
                  {interval} • Real-time Order Matching Engine Feed
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {/* Interval Buttons */}
              <div className="flex bg-[#eae7de] p-1 rounded-xl border border-[#e0dcd3]">
                {INTERVALS.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setInterval(tf)}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                      interval === tf ? 'bg-[#e8542e] text-white shadow-xs' : 'text-[#5a524c] hover:text-[#1c1917]'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              {/* Fullscreen Toggle Button */}
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs font-bold text-xs ${
                  isFullscreen
                    ? 'bg-[#8a3324] text-white border-[#8a3324] hover:bg-[#e8542e]'
                    : 'bg-[#eae7de] border-[#e0dcd3] hover:bg-[#e8542e] hover:text-white text-[#5a524c]'
                }`}
                title={isFullscreen ? 'Exit Fullscreen (ESC)' : 'TradingView Fullscreen'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Exit Fullscreen</span>
                    <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">ESC</span>
                  </>
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Chart Container - TradingView Dynamic Height */}
          <div
            className={`w-full relative overflow-hidden ${
              isFullscreen ? 'flex-1 h-full min-h-0' : 'h-[420px] rounded-2xl'
            }`}
          >
            <CandlestickChart
              ref={chartRef}
              basePrice={priceNum || 50000}
              symbol={selectedMarket}
              interval={interval}
              theme="light"
            />
          </div>
        </div>

        {/* Middle Column: Live Orderbook (5 cols on lg) */}
        <div ref={orderBookRef} className="lg:col-span-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
          {/* Order Book Card */}
          <div className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3 mb-3">
              <h2 className="text-sm font-bold text-[#8a3324] flex items-center space-x-1.5">
                <Activity className="w-4 h-4 text-[#e8542e]" />
                <span>Live Order Book</span>
              </h2>
              <span className="text-[10px] font-mono bg-[#eae7de] text-[#8a3324] px-2 py-0.5 rounded-full font-bold">
                FIFO FIFO-1
              </span>
            </div>
            <OrderBook symbol={selectedMarket} currentPrice={priceNum} refreshTrigger={refreshTrigger} />
          </div>
        </div>
      </div>

      {/* ==========================================
          3. Bottom Row: Order Entry Form & Recent Trades
      ========================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order Entry Execution Box (5 cols) */}
        <div className="lg:col-span-5 bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3 mb-3">
            <h2 className="text-sm font-bold text-[#8a3324] flex items-center space-x-1.5">
              <TrendingUp className="w-4 h-4 text-[#e8542e]" />
              <span>Execute Order</span>
            </h2>
            <span className="text-[10px] text-[#7a7269] font-mono">0.0% Maker / 0.1% Taker</span>
          </div>
          <OrderEntry
            symbol={selectedMarket}
            currentPrice={priceNum || 50000}
            onOrderPlaced={handleOrderPlaced}
          />
        </div>

        {/* Recent Market Trades (7 cols) */}
        <div className="lg:col-span-7 bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3 mb-3">
            <h2 className="text-sm font-bold text-[#8a3324] flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-[#e8542e]" />
              <span>Recent Market Trades</span>
            </h2>
            <span className="text-[10px] text-[#10b981] font-mono font-bold flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] inline-block mr-1 animate-pulse"></span>
              Live Feed
            </span>
          </div>
          <RecentTrades symbol={selectedMarket} refreshTrigger={refreshTrigger} />
        </div>
      </div>

      {/* ==========================================
          4. Open Orders Table Section
      ========================================== */}
      <div ref={openOrdersRef} className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-5 shadow-xs">
        <OpenOrders symbol={selectedMarket} refreshTrigger={refreshTrigger} />
      </div>
    </motion.div>
  );
};

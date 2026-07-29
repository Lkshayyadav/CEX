import React, { useState, useEffect } from 'react';
import { useSubscription } from '../context/WebSocketContext';
import { api } from '../lib/api';

interface TradeItem {
  id: string;
  price: string;
  quantity: string;
  time: string;
  side: 'BUY' | 'SELL';
}

interface RecentTradesProps {
  symbol: string;
}

export const RecentTrades: React.FC<RecentTradesProps> = ({ symbol }) => {
  const [trades, setTrades] = useState<TradeItem[]>([]);

  const fetchTrades = async () => {
    try {
      const response = await api.get(`/markets/${symbol.replace('/', '-')}/trades`);
      if (response.data?.success && Array.isArray(response.data.data)) {
        const formatted: TradeItem[] = response.data.data.slice(0, 15).map((t: any) => ({
          id: t.id || Math.random().toString(),
          price: t.price,
          quantity: t.quantity,
          time: new Date(t.timestamp || t.createdAt || Date.now()).toLocaleTimeString(),
          side: t.side || 'BUY',
        }));
        setTrades(formatted);
      }
    } catch (err) {
      console.error('Failed to fetch trades:', err);
    }
  };

  useEffect(() => {
    fetchTrades();
    const timer = setInterval(fetchTrades, 4000);
    return () => clearInterval(timer);
  }, [symbol]);

  const symbolKey = symbol.replace('/', '_');
  useSubscription(`order:${symbolKey}`, (event: any) => {
    const { type, data } = event;
    if (type !== 'ORDER_MATCHED' || !data || !data.fills) return;

    if (Array.isArray(data.fills) && data.fills.length > 0) {
      const newTrades: TradeItem[] = data.fills.map((f: any) => ({
        id: f.id || Math.random().toString(),
        price: f.price,
        quantity: f.qty || f.quantity,
        time: new Date().toLocaleTimeString(),
        side: f.takerSide || 'BUY',
      }));

      setTrades((prev) => [...newTrades, ...prev].slice(0, 15));
    }
  });

  const [baseSymbol, quoteSymbol] = symbol.split('/');

  return (
    <div className="space-y-2 font-mono text-xs">
      <div className="grid grid-cols-4 text-[10px] text-[#7a7269] font-bold uppercase pb-1 border-b border-[#e0dcd3]">
        <span>Time</span>
        <span className="text-right">Price ({quoteSymbol})</span>
        <span className="text-right">Size ({baseSymbol})</span>
        <span className="text-right">Side</span>
      </div>

      <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
        {trades.length === 0 ? (
          <div className="text-[11px] text-[#7a7269] py-8 text-center font-sans">No trades executed yet in this market</div>
        ) : (
          trades.map((trade) => (
            <div key={trade.id} className="grid grid-cols-4 py-1 hover:bg-[#eae7de]/40 rounded px-1 transition-colors">
              <span className="text-[#5a524c]">{trade.time}</span>
              <span className={`text-right font-bold ${trade.side === 'BUY' ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                {parseFloat(trade.price).toFixed(2)}
              </span>
              <span className="text-right text-[#1c1917]">{parseFloat(trade.quantity).toFixed(4)}</span>
              <span className="text-right">
                <span
                  className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold ${
                    trade.side === 'BUY' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }`}
                >
                  {trade.side}
                </span>
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

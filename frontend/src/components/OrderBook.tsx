import React, { useState, useEffect } from 'react';
import { useSubscription } from '../context/WebSocketContext';
import { api } from '../lib/api';

interface OrderBookLevel {
  price: string;
  size: string;
  total: string;
}

interface OrderBookProps {
  symbol: string;
  currentPrice?: number;
  refreshTrigger?: number;
}

export const OrderBook: React.FC<OrderBookProps> = ({ symbol, currentPrice = 50000, refreshTrigger }) => {
  const [bids, setBids] = useState<OrderBookLevel[]>([]);
  const [asks, setAsks] = useState<OrderBookLevel[]>([]);
  const [spread, setSpread] = useState<string>('0.00');



  const fetchOrderBook = async () => {
    try {
      const response = await api.get(`/markets/${symbol.replace('/', '-')}/depth`);
      if (response.data?.success) {
        const { bids: rawBids = [], asks: rawAsks = [] } = response.data.data;

        let bidAccum = 0;
        const formattedBids: OrderBookLevel[] = rawBids.slice(0, 10).map((b: [string, string]) => {
          const sz = parseFloat(b[1]);
          bidAccum += sz;
          return { price: b[0], size: b[1], total: bidAccum.toFixed(4) };
        });

        let askAccum = 0;
        const formattedAsks: OrderBookLevel[] = rawAsks.slice(0, 10).map((a: [string, string]) => {
          const sz = parseFloat(a[1]);
          askAccum += sz;
          return { price: a[0], size: a[1], total: askAccum.toFixed(4) };
        });

        setBids(formattedBids);
        setAsks(formattedAsks);

        if (formattedAsks.length > 0 && formattedBids.length > 0) {
          const lowestAsk = parseFloat(formattedAsks[0].price);
          const highestBid = parseFloat(formattedBids[0].price);
          setSpread((lowestAsk - highestBid).toFixed(2));
        }
      }
    } catch (err) {
      console.error('Failed to fetch orderbook:', err);
    }
  };

  useEffect(() => {
    fetchOrderBook();
    const timer = setInterval(fetchOrderBook, 3000);
    return () => clearInterval(timer);
  }, [symbol, refreshTrigger]);

  const symbolKey = symbol.replace('/', '_');
  useSubscription(`depth:${symbolKey}`, () => {
    fetchOrderBook();
  });

  const baseSymbol = symbol.split('/')[0];
  const quoteSymbol = symbol.split('/')[1];

  return (
    <div className="space-y-3 font-mono text-xs">
      {/* Table Header */}
      <div className="grid grid-cols-3 text-[10px] text-[#7a7269] font-bold uppercase pb-1 border-b border-[#e0dcd3]">
        <span>Price ({quoteSymbol})</span>
        <span className="text-right">Size ({baseSymbol})</span>
        <span className="text-right">Total ({baseSymbol})</span>
      </div>

      {/* Asks (Sell Orders - Crimson Red) */}
      <div className="space-y-1">
        {asks.length === 0 ? (
          <div className="text-[11px] text-[#7a7269] py-2 text-center font-sans">No sell orders open</div>
        ) : (
          asks.slice().reverse().map((ask, idx) => (
            <div key={`ask-${idx}`} className="grid grid-cols-3 hover:bg-red-50 py-0.5 rounded px-1 transition-colors">
              <span className="text-[#ef4444] font-bold">{parseFloat(ask.price).toFixed(2)}</span>
              <span className="text-right text-[#1c1917]">{parseFloat(ask.size).toFixed(4)}</span>
              <span className="text-right text-[#7a7269]">{ask.total}</span>
            </div>
          ))
        )}
      </div>

      {/* Mid Price & Spread Bar */}
      <div className="bg-[#eae7de] border border-[#e0dcd3] py-2 px-3 rounded-xl flex items-center justify-between font-bold text-xs">
        <div className="text-[#8a3324] flex items-center space-x-1.5 font-extrabold">
          <span>${currentPrice ? currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '---'}</span>
          <span className="text-[10px] font-sans text-[#7a7269]">MARKET PRICE</span>
        </div>
        <div className="text-[10px] text-[#5a524c]">
          Spread: <span className="font-mono text-[#8a3324]">${spread}</span>
        </div>
      </div>

      {/* Bids (Buy Orders - Emerald Green) */}
      <div className="space-y-1">
        {bids.length === 0 ? (
          <div className="text-[11px] text-[#7a7269] py-2 text-center font-sans">No buy orders open</div>
        ) : (
          bids.map((bid, idx) => (
            <div key={`bid-${idx}`} className="grid grid-cols-3 hover:bg-emerald-50 py-0.5 rounded px-1 transition-colors">
              <span className="text-[#10b981] font-bold">{parseFloat(bid.price).toFixed(2)}</span>
              <span className="text-right text-[#1c1917]">{parseFloat(bid.size).toFixed(4)}</span>
              <span className="text-right text-[#7a7269]">{bid.total}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

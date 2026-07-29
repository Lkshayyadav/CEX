import React, { useState } from 'react';
import { Loader2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/WebSocketContext';
import type { OrderSide, OrderType, Order } from '@cex/types';
import type { AxiosError } from 'axios';

interface OrderEntryProps {
  symbol: string; // e.g. "BTC/USDT"
  currentPrice: number;
  onOrderPlaced?: () => void;
}

interface BackendError {
  success: false;
  error: {
    message: string;
    details?: unknown;
  };
}

interface CreateOrderResponse {
  success: true;
  message: string;
  data: Order;
}

export const OrderEntry: React.FC<OrderEntryProps> = ({ symbol, currentPrice, onOrderPlaced }) => {
  const { isLoggedIn } = useAuth();

  const [side, setSide] = useState<OrderSide>('BUY');
  const [type, setType] = useState<OrderType>('LIMIT');
  const [price, setPrice] = useState<string>(currentPrice ? currentPrice.toString() : '50000');
  const [quantity, setQuantity] = useState<string>('0.10');
  const [loading, setLoading] = useState(false);
  const [pendingOrderIds, setPendingOrderIds] = useState<Set<string>>(new Set());

  // WebSocket Subscription to check order status updates from engine
  const symbolKey = symbol.replace('/', '_');
  useSubscription(`order:${symbolKey}`, (event: any) => {
    const { type: eventType, data } = event;
    if (!eventType || !data || !data.order) return;
    const orderId = data.order.id;

    if (pendingOrderIds.has(orderId)) {
      setPendingOrderIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
      toast.success(
        `Engine Confirmed: ${data.order.side} ${data.order.type} order is ${data.order.status}!`,
        { id: orderId, duration: 4000 }
      );
      if (onOrderPlaced) {
        onOrderPlaced();
      }
    }
  });

  const [base, quote] = symbol.split('/');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn) {
      toast.error('You must be logged in to place an order.');
      return;
    }

    setLoading(true);

    const payload: {
      marketSymbol: string;
      side: OrderSide;
      type: OrderType;
      quantity: string;
      price?: string;
    } = {
      marketSymbol: symbol,
      side,
      type,
      quantity,
    };

    if (type === 'LIMIT') {
      payload.price = price;
    }

    try {
      const response = await api.post<CreateOrderResponse>('/orders', payload);

      if (response.data.success) {
        const order = response.data.data;
        setPendingOrderIds((prev) => {
          const next = new Set(prev);
          next.add(order.id);
          return next;
        });
        toast.loading('Awaiting Matching Engine settlement...', { id: order.id });
        setQuantity('0.10');
      }
    } catch (err) {
      const axiosErr = err as AxiosError<BackendError>;
      const errMsg =
        axiosErr.response?.data?.error?.message ??
        'Order placement failed. Please try again.';
      toast.error(errMsg, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-4 font-sans text-[#1c1917]">
      {/* BUY / SELL Switch */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSide('BUY')}
          className={`py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
            side === 'BUY'
              ? 'bg-[#10b981] text-white shadow-emerald-500/20'
              : 'bg-[#eae7de] text-[#5a524c] hover:text-[#1c1917] border border-[#e0dcd3]'
          }`}
        >
          BUY {base}
        </button>
        <button
          type="button"
          onClick={() => setSide('SELL')}
          className={`py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer shadow-xs ${
            side === 'SELL'
              ? 'bg-[#ef4444] text-white shadow-red-500/20'
              : 'bg-[#eae7de] text-[#5a524c] hover:text-[#1c1917] border border-[#e0dcd3]'
          }`}
        >
          SELL {base}
        </button>
      </div>

      {/* LIMIT / MARKET Tabs */}
      <div className="flex border-b border-[#e0dcd3] pb-2 text-xs font-bold text-[#5a524c] space-x-4">
        {(['LIMIT', 'MARKET'] as OrderType[]).map((t) => (
          <span
            key={t}
            onClick={() => setType(t)}
            className={`cursor-pointer pb-1 transition-colors capitalize ${
              type === t ? 'border-b-2 border-[#e8542e] text-[#8a3324]' : 'hover:text-[#8a3324]'
            }`}
          >
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </span>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        {type === 'LIMIT' && (
          <div>
            <div className="flex justify-between text-[11px] font-bold text-[#7a7269] mb-1 uppercase tracking-wider">
              <span>Price</span>
              <span>{quote}</span>
            </div>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-white border border-[#e0dcd3] rounded-xl px-3.5 py-2 text-sm text-[#1c1917] focus:outline-none focus:border-[#e8542e] font-mono font-medium"
              placeholder="0.00"
            />
          </div>
        )}

        <div>
          <div className="flex justify-between text-[11px] font-bold text-[#7a7269] mb-1 uppercase tracking-wider">
            <span>Amount</span>
            <span>{base}</span>
          </div>
          <input
            type="number"
            step="0.001"
            min="0.001"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full bg-white border border-[#e0dcd3] rounded-xl px-3.5 py-2 text-sm text-[#1c1917] focus:outline-none focus:border-[#e8542e] font-mono font-medium"
            placeholder="0.000"
          />
        </div>

        {/* Quick percentage buttons */}
        <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono font-bold text-[#5a524c]">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                const baseVal = 0.5 * (pct / 100);
                setQuantity(baseVal.toFixed(3));
              }}
              className="bg-[#eae7de] hover:bg-[#e3dfd4] border border-[#e0dcd3] py-1 text-center rounded-lg cursor-pointer transition-colors"
            >
              {pct}%
            </button>
          ))}
        </div>

        {/* Estimated cost */}
        {type === 'LIMIT' && quantity && price && (
          <div className="text-[11px] font-mono font-bold text-[#5a524c] flex justify-between px-1 pt-1">
            <span>Est. Order Value</span>
            <span className="text-[#8a3324]">
              {(parseFloat(quantity || '0') * parseFloat(price || '0')).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              {quote}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading || pendingOrderIds.size > 0}
            className={`w-full py-3 rounded-full text-xs font-extrabold transition-all text-center cursor-pointer flex items-center justify-center space-x-2 shadow-sm disabled:opacity-50 ${
              side === 'BUY'
                ? 'bg-[#10b981] hover:bg-[#059669] text-white'
                : 'bg-[#ef4444] hover:bg-[#dc2626] text-white'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Order...</span>
              </>
            ) : pendingOrderIds.size > 0 ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Engine Settlement...</span>
              </>
            ) : (
              <>
                <span>Place {side} Order</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {!isLoggedIn && (
        <p className="pt-2 text-[11px] text-center text-[#5a524c] font-medium">
          <a href="/login" className="text-[#8a3324] hover:text-[#e8542e] font-bold underline">
            Sign in
          </a>{' '}
          to place live orders
        </p>
      )}
    </div>
  );
};

import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
  ColorType,
  CandlestickSeries,
} from 'lightweight-charts';
import { useWebSocket, useSubscription } from '../context/WebSocketContext';
import { api } from '../lib/api';

export interface CandlestickChartHandle {
  updateCandle: (candle: CandlestickData<Time>) => void;
}

interface CandlestickChartProps {
  basePrice: number;
  symbol: string;
  interval?: string;
  theme?: 'light' | 'dark';
}

export const CandlestickChart = forwardRef<CandlestickChartHandle, CandlestickChartProps>(
  ({ basePrice: _basePrice, symbol, interval = '1m', theme = 'light' }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
    const lastCandleRef = useRef<CandlestickData<Time> | null>(null);

    const { isConnected } = useWebSocket();

    useImperativeHandle(ref, () => ({
      updateCandle(candle: CandlestickData<Time>) {
        seriesRef.current?.update(candle);
      },
    }));

    const fetchHistoryAndLoad = async () => {
      try {
        const response = await api.get(`/markets/${symbol.replace('/', '-')}/candles`, {
          params: { interval },
        });
        if (response.data?.success) {
          const fetchedCandles = response.data.data;
          
          if (fetchedCandles.length > 0) {
            const sortedCandles = [...fetchedCandles]
              .map((c: any) => ({
                time: c.time as Time,
                open: parseFloat(c.open),
                high: parseFloat(c.high),
                low: parseFloat(c.low),
                close: parseFloat(c.close),
              }))
              .sort((a, b) => (a.time as number) - (b.time as number));
              
            seriesRef.current?.setData(sortedCandles);
            lastCandleRef.current = sortedCandles[sortedCandles.length - 1];
          } else {
            seriesRef.current?.setData([]);
            lastCandleRef.current = null;
          }
          chartRef.current?.timeScale().fitContent();
        }
      } catch (err) {
        console.error('Failed to fetch historical candles:', err);
      }
    };

    useEffect(() => {
      if (!containerRef.current) return;

      const isLightTheme = theme === 'light';
      const initialHeight = containerRef.current.clientHeight || 380;

      const chart = createChart(containerRef.current, {
        width: containerRef.current.clientWidth,
        height: initialHeight,
        layout: {
          background: { type: ColorType.Solid, color: isLightTheme ? '#faf8f5' : '#0d0f14' },
          textColor: isLightTheme ? '#5a524c' : '#6b7280',
          fontFamily: "'Inter', 'ui-sans-serif', sans-serif",
          fontSize: 11,
        },
        grid: {
          vertLines: { color: isLightTheme ? '#e0dcd3' : '#1e2129' },
          horzLines: { color: isLightTheme ? '#e0dcd3' : '#1e2129' },
        },
        crosshair: {
          vertLine: { color: isLightTheme ? '#8a3324' : '#374151', width: 1, style: 2 },
          horzLine: { color: isLightTheme ? '#8a3324' : '#374151', width: 1, style: 2 },
        },
        rightPriceScale: {
          borderColor: isLightTheme ? '#e0dcd3' : '#1e2129',
          textColor: isLightTheme ? '#5a524c' : '#6b7280',
        },
        timeScale: {
          borderColor: isLightTheme ? '#e0dcd3' : '#1e2129',
          timeVisible: true,
          secondsVisible: false,
        },
        handleScroll: true,
        handleScale: true,
      });

      const series = chart.addSeries(CandlestickSeries, {
        upColor: '#10b981',
        downColor: '#ef4444',
        borderUpColor: '#10b981',
        borderDownColor: '#ef4444',
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });

      chartRef.current = chart;
      seriesRef.current = series;

      if (isConnected) {
        fetchHistoryAndLoad();
      }

      const ro = new ResizeObserver(() => {
        if (containerRef.current) {
          const w = containerRef.current.clientWidth;
          const h = containerRef.current.clientHeight || 380;
          chart.resize(w, h);
        }
      });
      ro.observe(containerRef.current);

      return () => {
        ro.disconnect();
        chart.remove();
        chartRef.current = null;
        seriesRef.current = null;
        lastCandleRef.current = null;
      };
    }, [symbol, interval, theme]);

    useEffect(() => {
      if (isConnected && seriesRef.current) {
        fetchHistoryAndLoad();
      }
    }, [isConnected, symbol, interval]);

    const symbolKey = symbol.replace('/', '_');
    useSubscription(`order:${symbolKey}`, (event: any) => {
      const { type, data } = event;
      if (type !== 'ORDER_MATCHED' || !data || !data.fills) return;

      const fills = data.fills;
      if (!Array.isArray(fills) || fills.length === 0) return;

      fills.forEach((fill: any) => {
        const tradePrice = parseFloat(fill.price);
        const tradeTimeSec = Math.floor(Date.now() / 1000);
        
        let stepSec = 60;
        const cleanInterval = (interval || '1m').toLowerCase();
        if (cleanInterval === '15m') stepSec = 15 * 60;
        else if (cleanInterval === '1h') stepSec = 60 * 60;
        else if (cleanInterval === '1d') stepSec = 24 * 60 * 60;

        const candleTime = (Math.floor(tradeTimeSec / stepSec) * stepSec) as Time;
        const lastCandle = lastCandleRef.current;
        let updatedCandle: CandlestickData<Time>;

        if (lastCandle && lastCandle.time === candleTime) {
          updatedCandle = {
            time: candleTime,
            open: lastCandle.open,
            high: Math.max(lastCandle.high, tradePrice),
            low: Math.min(lastCandle.low, tradePrice),
            close: tradePrice,
          };
        } else {
          const openPrice = lastCandle ? lastCandle.close : tradePrice;
          updatedCandle = {
            time: candleTime,
            open: openPrice,
            high: Math.max(openPrice, tradePrice),
            low: Math.min(openPrice, tradePrice),
            close: tradePrice,
          };
        }

        seriesRef.current?.update(updatedCandle);
        lastCandleRef.current = updatedCandle;
      });
    });

    return (
      <div className="flex-1 w-full h-full relative" style={{ minHeight: '100%' }}>
        <div ref={containerRef} className="w-full h-full" style={{ minHeight: '100%' }} />
      </div>
    );
  }
);

CandlestickChart.displayName = 'CandlestickChart';

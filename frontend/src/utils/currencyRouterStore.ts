import { useEffect, useState } from 'react';

export interface CurrencyRoute {
  symbol: string;
  code: string;
  name: string;
  color: string;
  bg: string;
}

export const CURRENCY_ROUTES: CurrencyRoute[] = [
  { symbol: '₿', code: 'BTC', name: 'Bitcoin', color: '#e8542e', bg: '#fdf2f0' },
  { symbol: 'Ξ', code: 'ETH', name: 'Ethereum', color: '#3b82f6', bg: '#eff6ff' },
  { symbol: '◎', code: 'SOL', name: 'Solana', color: '#8b5cf6', bg: '#f5f3ff' },
  { symbol: '₮', code: 'USDT', name: 'Tether', color: '#10b981', bg: '#ecfdf5' },
  { symbol: '₹', code: 'INR', name: 'Indian Rupee', color: '#d97706', bg: '#fffbeb' },
  { symbol: '€', code: 'EUR', name: 'Euro', color: '#2563eb', bg: '#eff6ff' },
];

let currentRouteIndex = 0;
const listeners = new Set<(route: CurrencyRoute) => void>();
let globalTimer: ReturnType<typeof setInterval> | null = null;

function broadcastActiveRoute() {
  const active = CURRENCY_ROUTES[currentRouteIndex];
  listeners.forEach((fn) => fn(active));
}

function startGlobalRotationTimer() {
  if (globalTimer) return;
  globalTimer = setInterval(() => {
    currentRouteIndex = (currentRouteIndex + 1) % CURRENCY_ROUTES.length;
    broadcastActiveRoute();
  }, 3200);
}

// Start global rotation immediately so header logo rotates on EVERY page continuously
startGlobalRotationTimer();

export function setGlobalActiveRoute(index: number) {
  currentRouteIndex = index % CURRENCY_ROUTES.length;
  broadcastActiveRoute();
}

export function useActiveCurrencyRoute(): CurrencyRoute {
  const [route, setRoute] = useState<CurrencyRoute>(CURRENCY_ROUTES[currentRouteIndex]);

  useEffect(() => {
    const handler = (newRoute: CurrencyRoute) => setRoute(newRoute);
    listeners.add(handler);

    // Synchronize initial state
    setRoute(CURRENCY_ROUTES[currentRouteIndex]);

    return () => {
      listeners.delete(handler);
    };
  }, []);

  return route;
}

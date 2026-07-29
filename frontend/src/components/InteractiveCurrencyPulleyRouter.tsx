import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Github } from 'lucide-react';
import { setGlobalActiveRoute } from '../utils/currencyRouterStore';

interface RouteJob {
  id: string;
  symbol: string;
  code: string;
  name: string;
  color: string;
  gradientId: string;
  bg: string;
  border: string;
  label: string;
  // SVG path for ribbon
  d: string;
  textPos: { x: number; y: number; rotate: number };
}

const ROUTE_JOBS: RouteJob[] = [
  {
    id: 'btc',
    symbol: '₿',
    code: 'BTC',
    name: 'Bitcoin',
    color: '#e8542e',
    gradientId: 'gradBtc',
    bg: '#fdf2f0',
    border: '#f9d4ce',
    label: '✓ gemini-3-pro → routed via CEX BTC Engine · $50,240',
    d: 'M 880 80 L 490 205 C 450 220 430 250 410 270 L -40 450',
    textPos: { x: 540, y: 175, rotate: -22 },
  },
  {
    id: 'eth',
    symbol: 'Ξ',
    code: 'ETH',
    name: 'Ethereum',
    color: '#3b82f6',
    gradientId: 'gradEth',
    bg: '#eff6ff',
    border: '#bfdbfe',
    label: '✓ haiku-4.5 → routed via CEX ETH Router · $2,840',
    d: 'M -50 460 L 415 255 C 445 230 465 210 500 195 L 920 80',
    textPos: { x: 220, y: 350, rotate: -24 },
  },
  {
    id: 'sol',
    symbol: '◎',
    code: 'SOL',
    name: 'Solana',
    color: '#8b5cf6',
    gradientId: 'gradSol',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    label: '✓ sol-fast → routed via CEX SOL Worker · $142.10',
    d: 'M -50 80 L 410 205 C 450 225 470 245 490 265 L 940 450',
    textPos: { x: 210, y: 140, rotate: 18 },
  },
  {
    id: 'usdt',
    symbol: '₮',
    code: 'USDT',
    name: 'Tether',
    color: '#10b981',
    gradientId: 'gradUsdt',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    label: '✓ usdt-instant → sub-ms batch fill · $1.000',
    d: 'M 940 230 L 510 230 C 470 230 430 230 390 230 L -60 230',
    textPos: { x: 590, y: 222, rotate: 0 },
  },
  {
    id: 'inr',
    symbol: '₹',
    code: 'INR',
    name: 'Indian Rupee',
    color: '#d97706',
    gradientId: 'gradInr',
    bg: '#fffbeb',
    border: '#fde68a',
    label: '✓ inr-settlement → zero slippage · ₹83.40',
    d: 'M 920 460 L 490 260 C 450 235 430 215 410 190 L -40 60',
    textPos: { x: 640, y: 340, rotate: 25 },
  },
  {
    id: 'eur',
    symbol: '€',
    code: 'EUR',
    name: 'Euro',
    color: '#2563eb',
    gradientId: 'gradEur',
    bg: '#eff6ff',
    border: '#bfdbfe',
    label: '✓ eur-liquidity → instant execution · €0.92',
    d: 'M 450 -40 L 450 180 C 450 220 460 250 480 270 L 860 480',
    textPos: { x: 462, y: 80, rotate: 90 },
  },
];

export const InteractiveCurrencyPulleyRouter: React.FC = () => {
  const [jobIndex, setJobIndex] = useState(0);
  const [hasTouched, setHasTouched] = useState(false);
  const [activeDisplayJob, setActiveDisplayJob] = useState(ROUTE_JOBS[0]);

  // Sequential Strip Animation Loop
  useEffect(() => {
    // Stage 1: Strip enters and moves toward spool
    setHasTouched(false);

    // Stage 2: At t = 1.1s, strip touches spool -> Logo & Color flip!
    const touchTimer = setTimeout(() => {
      setHasTouched(true);
      setActiveDisplayJob(ROUTE_JOBS[jobIndex]);
      setGlobalActiveRoute(jobIndex);
    }, 1100);

    // Stage 3: At t = 3.2s, advance to next strip
    const nextJobTimer = setTimeout(() => {
      setJobIndex((prev) => (prev + 1) % ROUTE_JOBS.length);
    }, 3200);

    return () => {
      clearTimeout(touchTimer);
      clearTimeout(nextJobTimer);
    };
  }, [jobIndex]);

  const currentJob = ROUTE_JOBS[jobIndex];

  return (
    <div className="relative w-full min-h-[480px] sm:min-h-[540px] bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl overflow-hidden flex flex-col items-center justify-center p-4 sm:p-8 select-none shadow-xs">
      {/* Background Subtle Grid Pattern */}
      <div
        className="absolute inset-0 opacity-[0.25]"
        style={{
          backgroundImage: `radial-gradient(#8a3324 0.75px, transparent 0.75px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Main Interactive Stage */}
      <div className="relative w-full max-w-4xl h-[380px] sm:h-[420px] flex items-center justify-center">
        <svg
          viewBox="0 0 900 480"
          fill="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            {/* Soft Drop Shadows */}
            <filter id="pulleyShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#8a3324" floodOpacity="0.14" />
            </filter>
            <filter id="ribbonGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={currentJob.color} floodOpacity="0.3" />
            </filter>

            {/* Dynamic Gradients for Currency Ribbon Strips */}
            {ROUTE_JOBS.map((job) => (
              <linearGradient key={job.gradientId} id={job.gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={job.color} />
                <stop offset="100%" stopColor={job.color} stopOpacity="0.85" />
              </linearGradient>
            ))}
          </defs>

          {/* ==========================================
              1. One-by-One Entering Ribbon Strip
          ========================================== */}
          <AnimatePresence mode="wait">
            <motion.g
              key={currentJob.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              filter="url(#ribbonGlow)"
            >
              {/* Outer Thick Cable Strip */}
              <motion.path
                d={currentJob.d}
                stroke={`url(#${currentJob.gradientId})`}
                strokeWidth="26"
                strokeLinecap="round"
                strokeDasharray="1400"
                initial={{ strokeDashoffset: 1400 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 2.8, ease: 'easeInOut' }}
              />

              {/* Moving Pulse Ball along Strip */}
              <motion.circle
                r="8"
                fill="#ffffff"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                transition={{ duration: 2.8 }}
              />

              {/* Text Label Written Along Strip */}
              <motion.text
                x={currentJob.textPos.x}
                y={currentJob.textPos.y}
                transform={`rotate(${currentJob.textPos.rotate}, ${currentJob.textPos.x}, ${currentJob.textPos.y})`}
                fill="#ffffff"
                fontFamily="monospace"
                fontSize="11"
                fontWeight="bold"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                {currentJob.label}
              </motion.text>
            </motion.g>
          </AnimatePresence>

          {/* ==========================================
              2. Spool Touch Impact Ripple Ring
          ========================================== */}
          {hasTouched && (
            <motion.ellipse
              cx="450"
              cy="230"
              rx="120"
              ry="50"
              fill="none"
              stroke={currentJob.color}
              strokeWidth="4"
              initial={{ opacity: 1, scale: 0.8 }}
              animate={{ opacity: 0, scale: 1.3 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          )}

          {/* ==========================================
              3. Isometric 3D Pulley Hub / Spool Wheel
                 (Locked Dead-Center at 450, 230)
          ========================================== */}
          <g transform="translate(450, 230)">
            <motion.g
              filter="url(#pulleyShadow)"
              animate={hasTouched ? { scale: [1, 1.08, 1], y: [0, -4, 0] } : { scale: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Outer Bottom Base Flange Ring */}
              <ellipse cx="0" cy="36" rx="110" ry="46" fill="#eae7de" stroke="#8a3324" strokeWidth="3" />
              <ellipse cx="0" cy="30" rx="110" ry="46" fill="#f4f1ea" stroke="#8a3324" strokeWidth="2.5" />

            {/* Middle Cable Groove Depth Cylinder */}
            <path d="M -110 0 C -110 30 110 30 110 0 L 110 30 C 110 60 -110 60 -110 30 Z" fill="#d9d4c7" opacity="0.85" />

            {/* Middle Groove Ring (Changes stroke color when touched!) */}
            <ellipse
              cx="0"
              cy="12"
              rx="100"
              ry="40"
              fill="#e0dcd3"
              stroke={activeDisplayJob.color}
              strokeWidth={hasTouched ? 4 : 2}
              className="transition-colors duration-300"
            />

            {/* Top Wheel Flange Disk */}
            <ellipse cx="0" cy="-12" rx="104" ry="42" fill="#faf8f5" stroke="#8a3324" strokeWidth="3" />
            <ellipse cx="0" cy="-18" rx="96" ry="38" fill="#ffffff" stroke="#e0dcd3" strokeWidth="2" />

            {/* Inner Recessed Bezel Bowl */}
            <ellipse cx="0" cy="-18" rx="72" ry="28" fill="#f4f1ea" stroke="#8a3324" strokeWidth="2" />
            <ellipse cx="0" cy="-22" rx="54" ry="20" fill="#eae7de" stroke="#e0dcd3" strokeWidth="1.5" />

            {/* Animated Rotating Pulley Accent Rings */}
            <motion.ellipse
              cx="0"
              cy="-22"
              rx="46"
              ry="17"
              fill="none"
              stroke={activeDisplayJob.color}
              strokeWidth="2.5"
              strokeDasharray="12 8"
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            />

            {/* ==========================================
                Central Currency Symbol Badge
                (Mounted directly on top of 3D spool wheel center: 0, -18)
            ========================================== */}
            <g transform="translate(0, -18)">
              {/* Badge Outer Shadow & Background Bowl */}
              <ellipse
                cx="0"
                cy="0"
                rx="34"
                ry="22"
                fill={activeDisplayJob.bg}
                stroke={activeDisplayJob.color}
                strokeWidth="2.5"
                className="transition-all duration-300"
              />
              <ellipse
                cx="0"
                cy="0"
                rx="28"
                ry="18"
                fill="#ffffff"
                opacity="0.6"
              />

              {/* Currency Symbol */}
              <text
                x="0"
                y="-2"
                textAnchor="middle"
                dominantBaseline="middle"
                fill={activeDisplayJob.color}
                fontSize="18"
                fontWeight="900"
                fontFamily="sans-serif"
                className="transition-colors duration-300"
              >
                {activeDisplayJob.symbol}
              </text>

              {/* Currency Code Tag */}
              <text
                x="0"
                y="11"
                textAnchor="middle"
                dominantBaseline="middle"
                fill={activeDisplayJob.color}
                fontSize="8"
                fontWeight="800"
                fontFamily="monospace"
                className="transition-colors duration-300"
              >
                {activeDisplayJob.code}
              </text>
            </g>
          </motion.g>
        </g>
        </svg>
      </div>

      {/* ==========================================
          5. Bottom Router Status Pill Badge
      ========================================== */}
      <div className="mt-2 z-30 flex items-center space-x-3 bg-[#eae7de] border border-[#e0dcd3] px-4 py-2 rounded-full shadow-xs">
        <div className="flex items-center space-x-2">
          {/* Active Currency Logo Box (Changes in real-time with the active route!) */}
          <motion.div
            key={activeDisplayJob.code}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-5 h-5 rounded-md flex items-center justify-center text-white font-black text-xs transition-colors duration-300 shadow-xs"
            style={{ backgroundColor: activeDisplayJob.color }}
          >
            {activeDisplayJob.symbol}
          </motion.div>
          <span className="text-xs font-bold text-[#8a3324]">
            CEX {activeDisplayJob.code} Router
          </span>
        </div>

        <span className="text-[#e0dcd3]">|</span>

        <a
          href="https://github.com/Lkshayyadav/CEX"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1 text-xs font-bold text-[#1c1917] hover:text-[#e8542e] transition-colors"
        >
          <Github className="w-3.5 h-3.5 text-[#8a3324]" />
          <span>GitHub</span>
        </a>

        <span className="text-[#e0dcd3]">|</span>

        {/* Active Currency Badge with Currency Symbol */}
        <motion.span
          key={activeDisplayJob.code}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full transition-colors flex items-center space-x-1.5"
          style={{ backgroundColor: activeDisplayJob.bg, color: activeDisplayJob.color }}
        >
          <span className="font-black text-xs">{activeDisplayJob.symbol}</span>
          <span>Routing {activeDisplayJob.name} ({activeDisplayJob.code})</span>
        </motion.span>
      </div>
    </div>
  );
};

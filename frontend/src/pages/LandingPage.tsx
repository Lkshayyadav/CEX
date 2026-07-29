import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import {
  Github,
  BarChart3,
  Sparkles,
  Zap,
  ArrowRight,
  Linkedin,
  Twitter,
  Cpu,
  Layers,
} from 'lucide-react';
import { InteractiveCurrencyPulleyRouter } from '../components/InteractiveCurrencyPulleyRouter';
import { useActiveCurrencyRoute } from '../utils/currencyRouterStore';
import { LiveTickerTape } from '../components/LiveTickerTape';

// ==========================================
// 3D Mascot & Props SVG Graphics Components
// ==========================================

const MascotWooly: React.FC<{ size?: 'sm' | 'md' | 'lg'; waving?: boolean }> = ({
  size = 'md',
  waving = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [eyeOffset, setEyeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Smooth, natural pupil glance (max 4.5px offset)
      const maxOffset = 4.5;
      const offsetFactor = Math.min(dist / 280, 1) * maxOffset;
      const angle = Math.atan2(dy, dx);

      const targetX = Math.cos(angle) * offsetFactor;
      const targetY = Math.sin(angle) * offsetFactor;

      setEyeOffset({ x: targetX, y: targetY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const scale = size === 'sm' ? 0.7 : size === 'lg' ? 1.3 : 1.0;

  // Eye Coordinates (Original positions: Left 82, Right 118, Y 92)
  const leftEyeX = 82 + eyeOffset.x;
  const leftEyeY = 92 + eyeOffset.y;
  const rightEyeX = 118 + eyeOffset.x;
  const rightEyeY = 92 + eyeOffset.y;

  return (
    <div className="relative flex items-center justify-center select-none" style={{ transform: `scale(${scale})` }}>
      {/* Dynamic 3D Ground Shadow synchronized with float height */}
      <motion.div
        animate={{
          scale: [1, 1.18, 1],
          opacity: [0.28, 0.08, 0.28], // Darker when low (close), lighter/less when floating high!
        }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-4 w-40 h-8 bg-[#8a3324] rounded-[100%] blur-md"
      />

      {/* Floating 3D Mascot Sphere */}
      <motion.div
        ref={containerRef}
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="relative flex items-center justify-center"
      >
        <svg width="220" height="220" viewBox="0 0 200 200" fill="none" className="overflow-visible">
          {/* Soft 3D Wooly body sphere */}
          <circle cx="100" cy="100" r="68" fill="url(#woolyGrad)" />
          
          <defs>
            <radialGradient id="woolyGrad" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#f0ede4" />
              <stop offset="100%" stopColor="#d9d4c7" />
            </radialGradient>
          </defs>

          {/* Fluffy wool texture rings */}
          <circle cx="70" cy="70" r="18" fill="#ffffff" opacity="0.6" />
          <circle cx="130" cy="70" r="18" fill="#ffffff" opacity="0.6" />
          <circle cx="60" cy="110" r="16" fill="#ffffff" opacity="0.6" />
          <circle cx="140" cy="110" r="16" fill="#ffffff" opacity="0.6" />
          <circle cx="100" cy="140" r="20" fill="#ffffff" opacity="0.6" />

          {/* Mascot Face: Smooth Natural Pupil Glance Tracking */}
          <g className="transition-all duration-300 ease-out">
            {/* Left Eye Pupil & Socket */}
            <circle cx={leftEyeX} cy={leftEyeY} r="7" fill="#1c1917" />
            {/* Right Eye Pupil & Socket */}
            <circle cx={rightEyeX} cy={rightEyeY} r="7" fill="#1c1917" />
            
            {/* Eye White Shine Highlights */}
            <circle cx={leftEyeX + 2.2} cy={leftEyeY - 2.2} r="2.5" fill="#ffffff" />
            <circle cx={rightEyeX + 2.2} cy={rightEyeY - 2.2} r="2.5" fill="#ffffff" />
          </g>

          {/* Cute blushing cheeks */}
          <ellipse cx="72" cy="102" rx="6" ry="3.5" fill="#e8542e" opacity="0.25" />
          <ellipse cx="128" cy="102" rx="6" ry="3.5" fill="#e8542e" opacity="0.25" />

          {/* Smile curve */}
          <path d="M 92 104 Q 100 112 108 104" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" fill="none" />

          {/* Hand waving */}
          {waving && (
            <motion.g
              animate={{ rotate: [0, 15, -10, 15, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '150px 110px' }}
            >
              <circle cx="155" cy="105" r="12" fill="#eae7de" stroke="#e0dcd3" strokeWidth="2" />
            </motion.g>
          )}
        </svg>
      </motion.div>
    </div>
  );
};

// ==========================================
// Scroll-Driven 3D Rotating & Zooming Graphic
// ("Sword/Ring" full rotation + comes closer on scroll)
// ==========================================
const Scroll3DSwordRotatingGraphic: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  // Smooth out scroll value
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });

  // Full 360 degree rotation based on scroll
  const rotation = useTransform(smoothProgress, [0, 1], [0, 360]);

  // Reverse rotation for inner blade ring
  const reverseRotation = useTransform(smoothProgress, [0, 1], [360, 0]);

  // Scale coming close to the screen (0.75 -> 1.18 -> 0.85)
  const scale = useTransform(smoothProgress, [0, 0.45, 0.9], [0.75, 1.15, 0.85]);

  // Opacity fade in and out
  const opacity = useTransform(smoothProgress, [0, 0.2, 0.8, 1], [0.4, 1, 1, 0.5]);

  return (
    <div ref={containerRef} className="relative w-full h-[400px] flex items-center justify-center overflow-hidden py-4 select-none">
      <motion.div
        style={{ scale, opacity }}
        className="relative w-[340px] h-[340px] sm:w-[400px] sm:h-[400px] flex items-center justify-center"
      >
        {/* Outer Glow Halo */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#e8542e]/15 via-[#8a3324]/10 to-transparent blur-2xl transform scale-110" />

        {/* Outer Rotating Ring with Sword Blade Pointers */}
        <motion.svg
          style={{ rotate: rotation }}
          className="w-full h-full absolute inset-0 overflow-visible"
          viewBox="0 0 400 400"
          fill="none"
        >
          {/* Main Ring Track */}
          <circle cx="200" cy="200" r="160" stroke="#e0dcd3" strokeWidth="3" strokeDasharray="8 8" />
          <circle cx="200" cy="200" r="140" stroke="#8a3324" strokeWidth="1.5" opacity="0.3" />

          {/* 4 Sword Blade Indicator Shapes mounted on perimeter */}
          {[0, 90, 180, 270].map((angle, idx) => (
            <g key={idx} transform={`rotate(${angle} 200 200)`}>
              {/* Sword Blade Pointer */}
              <path
                d="M 200 25 L 208 55 L 200 70 L 192 55 Z"
                fill={idx % 2 === 0 ? '#e8542e' : '#8a3324'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              {/* Glowing Blade Orb */}
              <circle cx="200" cy="40" r="4" fill="#ffffff" />
            </g>
          ))}

          {/* Orbiting Payload Nodes */}
          <g>
            <circle cx="200" cy="40" r="12" fill="#e8542e" />
            <text x="200" y="44" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">FIFO</text>

            <circle cx="360" cy="200" r="12" fill="#8a3324" />
            <text x="360" y="204" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">MATCH</text>

            <circle cx="200" cy="360" r="12" fill="#10b981" />
            <text x="200" y="364" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">0.3ms</text>

            <circle cx="40" cy="200" r="12" fill="#1c1917" />
            <text x="40" y="204" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">L2</text>
          </g>
        </motion.svg>

        {/* Counter-Rotating Inner Ring with Geometric Crosshair */}
        <motion.svg
          style={{ rotate: reverseRotation }}
          className="w-[240px] h-[240px] absolute overflow-visible"
          viewBox="0 0 240 240"
          fill="none"
        >
          <circle cx="120" cy="120" r="95" fill="#faf8f5" stroke="#e0dcd3" strokeWidth="2" />
          <circle cx="120" cy="120" r="75" stroke="#e8542e" strokeWidth="2" strokeDasharray="6 4" />

          {/* Dynamic Laser Pointer Blades */}
          <line x1="120" y1="25" x2="120" y2="215" stroke="#8a3324" strokeWidth="1.5" opacity="0.4" />
          <line x1="25" y1="120" x2="215" y2="120" stroke="#8a3324" strokeWidth="1.5" opacity="0.4" />

          <path d="M 120 45 L 130 65 L 120 75 L 110 65 Z" fill="#e8542e" />
          <path d="M 120 195 L 130 175 L 120 165 L 110 175 Z" fill="#8a3324" />
        </motion.svg>

        {/* Centerpiece 3D Core Card (Scales close on scroll) */}
        <div className="relative z-10 w-28 h-28 bg-[#faf8f5] border-2 border-[#e8542e] rounded-3xl shadow-xl flex flex-col items-center justify-center p-2 text-center transform hover:scale-105 transition-transform">
          <div className="w-9 h-9 rounded-2xl bg-[#e8542e] text-white flex items-center justify-center shadow-md mb-1">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <span className="text-[10px] font-extrabold uppercase tracking-tight text-[#8a3324]">
            Engine 2.0
          </span>
          <span className="text-[9px] font-mono font-bold text-[#10b981]">
            SUB-MS FIFO
          </span>
        </div>
      </motion.div>
    </div>
  );
};

// ==========================================
// Main LandingPage Component
// ==========================================

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const activeRoute = useActiveCurrencyRoute();
  const [woolyPrompt, setWoolyPrompt] = useState<string>('How did batch fills affect slippage?');
  const [woolyResponse, setWoolyResponse] = useState<string>(
    'Batch-filled orders made up 44% of volume. Execution latency decreased by 32%, saving $14,200 in slippage.'
  );

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#1c1917] font-sans selection:bg-[#e8542e] selection:text-white">
      {/* Announcement Banner Strip */}
      <div className="bg-[#eae7de]/70 border border-[#e0dcd3]/80 rounded-2xl mx-auto my-4 max-w-4xl py-2.5 px-4 text-center text-xs text-[#5a524c] flex items-center justify-center space-x-2 shadow-xs">
        <span className="bg-[#e8542e] text-white px-2 py-0.5 rounded-full font-bold text-[10px] uppercase">
          Announcement
        </span>
        <span className="font-semibold text-[#8a3324]">
          CEX Engine 2.0 Released: Sub-millisecond Order Matching & Real-time WebSockets
        </span>
        <button
          onClick={() => navigate('/dashboard')}
          aria-label="Try Engine 2.0"
          className="text-[#e8542e] font-bold hover:underline hidden sm:inline-block cursor-pointer"
        >
          Try Engine →
        </button>
      </div>

      {/* Live High-Speed Price & Order Ticker Tape */}
      <LiveTickerTape />

      {/* ==========================================
          1. Hero Section
      ========================================== */}
      <section className="pt-12 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center relative">
        {/* Mascot Centerpiece */}
        <div className="relative mb-6 flex justify-center items-center">
          {/* Floating Prop 1: Bar Chart Tile */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-4 sm:left-12 top-6 bg-[#eae7de] border border-[#e0dcd3] p-3 rounded-2xl shadow-md hidden sm:flex items-center space-x-2"
          >
            <BarChart3 className="w-5 h-5 text-[#e8542e]" />
            <span className="text-xs font-mono font-bold text-[#8a3324]">0.38ms Latency</span>
          </motion.div>

          {/* Floating Prop 2: Engine Health Tile */}
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            className="absolute -right-4 sm:right-12 top-10 bg-[#eae7de] border border-[#e0dcd3] p-3 rounded-2xl shadow-md hidden sm:flex items-center space-x-2"
          >
            <Sparkles className="w-5 h-5 text-[#8a3324]" />
            <span className="text-xs font-mono font-bold text-[#10b981]">100k TPS Queue</span>
          </motion.div>

          <MascotWooly size="lg" waving={true} />
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#8a3324] leading-[1.08] max-w-4xl mx-auto">
          The high-frequency order matching engine for modern crypto.
        </h1>

        {/* Hero Subtitle */}
        <p className="mt-6 text-lg sm:text-xl text-[#5a524c] max-w-2xl mx-auto font-normal leading-relaxed">
          CEX measures order book depth, sub-millisecond execution, liquidity slippage, and automated FIFO matching — giving traders complete execution confidence.
        </p>

        {/* Hero Call to Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full sm:w-auto bg-[#e8542e] hover:bg-[#d44420] text-white px-7 py-3 rounded-full text-sm font-bold shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center space-x-2"
          >
            <span>Launch Trade Engine</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => navigate('/wallet')}
            className="w-full sm:w-auto bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-6 py-3 rounded-full text-sm font-bold text-[#1c1917] transition-all cursor-pointer hover:scale-105 active:scale-95"
          >
            View Wallet & Ledger
          </button>
        </div>
      </section>

      {/* ==========================================
          2. Scroll-Driven 3D Rotating & Zooming Section
      ========================================== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 my-16">
        <div className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-8 sm:p-12 text-center shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#e8542e]">
            Scroll-Driven Motion Architecture
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold text-[#8a3324] mt-2 mb-4">
            Sub-millisecond Order Matching in 360°
          </h2>
          <p className="text-sm sm:text-base text-[#5a524c] max-w-2xl mx-auto mb-6">
            As you scroll through the platform, watch the order book router rotate full 360° and zoom dynamically into focus.
          </p>

          {/* Interactive Scroll-Driven Rotating Sword Ring Graphic */}
          <Scroll3DSwordRotatingGraphic />
        </div>
      </section>

      {/* ==========================================
          3. Trusted By Logo Grid
      ========================================== */}
      <section id="trust" className="py-12 border-y border-[#e0dcd3]/60 bg-[#eae7de]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#7a7269] mb-8">
            Engineered for high-frequency market makers and institutional traders
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center justify-items-center opacity-75">
            <span className="font-extrabold text-xl text-[#8a3324]">PARADIGM</span>
            <span className="font-extrabold text-xl text-[#8a3324]">BINANCE LABS</span>
            <span className="font-extrabold text-xl text-[#8a3324]">COINBASE VENTURES</span>
            <span className="font-extrabold text-xl text-[#8a3324]">JUMP CRYPTO</span>
          </div>
        </div>
      </section>

      {/* ==========================================
          4. Directional Scroll Feature Grid
      ========================================== */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-28">
        {/* Feature Section 1 */}
        <section id="matching-intel" className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Text */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="space-y-4"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-[#e8542e]">
              Engineering Intelligence
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold text-[#8a3324] leading-tight">
              Order matching metrics built for high-frequency precision.
            </h2>
            <p className="text-base text-[#5a524c] leading-relaxed">
              Every microsecond counts. Monitor sub-millisecond execution fill rates, FIFO orderbook sequence health, and WebSocket push latency in real-time.
            </p>
            <div className="pt-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-5 py-2 rounded-full text-xs font-bold text-[#1c1917] transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                Explore Engine Dashboard →
              </button>
            </div>
          </motion.div>

          {/* Right Card: Slide in from Right */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3">
              <span className="text-xs font-bold text-[#8a3324] flex items-center space-x-1.5">
                <Cpu className="w-4 h-4 text-[#e8542e]" />
                <span>FIFO Engine Worker 1</span>
              </span>
              <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                0.38ms AVG
              </span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center bg-[#eae7de] p-2.5 rounded-xl border border-[#e0dcd3]">
                <span className="text-[#5a524c]">Engine Throughput</span>
                <span className="font-bold text-[#8a3324]">100,000 TPS</span>
              </div>
              <div className="flex justify-between items-center bg-[#eae7de] p-2.5 rounded-xl border border-[#e0dcd3]">
                <span className="text-[#5a524c]">Queue Latency</span>
                <span className="font-bold text-[#10b981]">&lt; 0.4ms</span>
              </div>
              <div className="flex justify-between items-center bg-[#eae7de] p-2.5 rounded-xl border border-[#e0dcd3]">
                <span className="text-[#5a524c]">Slippage Variance</span>
                <span className="font-bold text-[#1c1917]">0.0012%</span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Feature Section 2 */}
        <section id="token-intel" className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Card: Slide in from Left */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-6 shadow-sm space-y-4 order-2 lg:order-1"
          >
            <div className="flex items-center justify-between border-b border-[#e0dcd3] pb-3">
              <span className="text-xs font-bold text-[#8a3324] flex items-center space-x-1.5">
                <Layers className="w-4 h-4 text-[#e8542e]" />
                <span>Liquidity Depth Breakdown</span>
              </span>
              <span className="text-[10px] font-mono text-[#8a3324] font-bold">BTC/USDT</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-[#1c1917]">
                  <span>Orderbook Depth</span>
                  <span className="font-mono text-[#8a3324]">51%</span>
                </div>
                <div className="w-full bg-[#eae7de] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#8a3324] h-full w-[51%]" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-[#1c1917]">
                  <span>Sub-ms Fills</span>
                  <span className="font-mono text-[#e8542e]">34%</span>
                </div>
                <div className="w-full bg-[#eae7de] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#e8542e] h-full w-[34%]" />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Text: Slide in from Right */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="space-y-4 order-1 lg:order-2"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-[#e8542e]">
              Token intelligence
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold text-[#8a3324] leading-tight">
              Measure liquidity depth, slippage, and execution cost.
            </h2>
            <p className="text-base text-[#5a524c] leading-relaxed">
              Gain instant visibility into token distribution, market maker quotes, fee optimization, and execution analytics across all order books.
            </p>
            <div className="pt-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-[#eae7de] border border-[#e0dcd3] hover:bg-[#e3dfd4] px-5 py-2 rounded-full text-xs font-bold text-[#1c1917] transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                Open Trade Engine →
              </button>
            </div>
          </motion.div>
        </section>

        {/* Feature Section 3: Multi-Currency Pulley Router */}
        <section id="engine-router" className="space-y-8 my-24">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#e8542e]">
              Multi-Currency & Token Router
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold text-[#8a3324] leading-tight">
              Route order payloads across every global currency & token.
            </h2>
            <p className="text-base text-[#5a524c] leading-relaxed">
              The CEX intelligent pulley router continuously matches orders across crypto assets (BTC, ETH, SOL, USDT) and fiat currencies (USD, EUR, INR, JPY) with sub-millisecond precision.
            </p>
          </div>

          {/* Interactive 3D Pulley Hub with Multi-Colored Ribbon Strips */}
          <InteractiveCurrencyPulleyRouter />
        </section>
      </div>

      {/* ==========================================
          5. Agent Wooly Feature Section
      ========================================== */}
      <section id="agent-wooly" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-24">
        <div className="bg-[#faf8f5] border border-[#e0dcd3] rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative overflow-hidden shadow-xs">
          <div className="space-y-6 z-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#e8542e]">
                AI Companion
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold text-[#8a3324] mt-1">
                Agent Wooly
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#5a524c] leading-relaxed">
                Wooly analyzes all your trade order book data and suggests instant latency and fee optimizations.
              </p>
            </div>

            {/* Interactive Agent Wooly Prompt & Response Card */}
            <div className="bg-white border border-[#e0dcd3] rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#e0dcd3]">
                <div className="flex space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                </div>
                <span className="text-[10px] font-bold text-[#8a3324] uppercase tracking-wider">
                  Interactive AI Prompt
                </span>
              </div>

              {/* Clickable Preset Query Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  {
                    q: 'How did batch fills affect slippage?',
                    a: 'Batch-filled orders made up 44% of volume. Execution latency decreased by 32%, saving $14,200 in slippage.',
                  },
                  {
                    q: 'Check BTC L2 Depth',
                    a: 'BTC/USDT L2 depth is 4,120 BTC within 0.05% spread. Zero market impact detected.',
                  },
                  {
                    q: 'Simulate 10k Order Batch',
                    a: 'Simulated 10,000 matches in 28ms. Engine peak throughput verified at 357,000 ops/sec.',
                  },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setWoolyPrompt(item.q);
                      setWoolyResponse(item.a);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      woolyPrompt === item.q
                        ? 'bg-[#e8542e] text-white shadow-xs'
                        : 'bg-[#eae7de] text-[#5a524c] hover:bg-[#e3dfd4]'
                    }`}
                  >
                    {item.q}
                  </button>
                ))}
              </div>

              {/* Chat Messages */}
              <div className="space-y-2 pt-1">
                <div className="flex justify-end">
                  <div className="bg-[#eae7de] text-[#1c1917] rounded-2xl rounded-tr-none px-4 py-2 text-xs font-medium max-w-[85%]">
                    "{woolyPrompt}"
                  </div>
                </div>

                <div className="flex justify-start">
                  <div className="bg-[#f4f1ea] text-[#1c1917] rounded-2xl rounded-tl-none px-4 py-2.5 text-xs max-w-[85%] border border-[#e0dcd3] shadow-2xs">
                    <div className="text-[10px] font-bold text-[#e8542e] mb-0.5 flex items-center space-x-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Wooly AI Response</span>
                    </div>
                    "{woolyResponse}"
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-center items-center">
            <MascotWooly size="lg" waving={true} />
          </div>
        </div>
      </section>

      {/* ==========================================
          6. Unified Weave Master Footer
          (Clean, warm, non-floating, with working routes only)
      ========================================== */}
      <footer className="bg-[#faf8f5] border-t border-[#e0dcd3] pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            {/* Column 1: Brand & Intro */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <motion.div
                  key={activeRoute.code}
                  initial={{ scale: 0.75, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.3 }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-xs transition-all duration-300"
                  style={{ backgroundColor: activeRoute.color }}
                >
                  {activeRoute.symbol}
                </motion.div>
                <div className="flex items-baseline space-x-1">
                  <span className="font-extrabold text-xl text-[#8a3324] tracking-tight">cex</span>
                  <span
                    className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md transition-colors duration-300"
                    style={{ backgroundColor: activeRoute.bg, color: activeRoute.color }}
                  >
                    {activeRoute.code}
                  </span>
                </div>
              </div>
              <p className="text-[#5a524c] leading-relaxed text-xs">
                High-frequency order matching engine engineered for speed, low-latency settlement, and transparent order books.
              </p>
            </div>

            {/* Column 2: Platform Navigation (Only Real Routes) */}
            <div className="space-y-2">
              <div className="font-bold text-[#8a3324] uppercase tracking-wider text-[11px]">Platform</div>
              <ul className="space-y-2 text-[#5a524c] font-medium">
                <li><button onClick={() => navigate('/')} className="hover:text-[#e8542e] transition-colors cursor-pointer">Home Overview</button></li>
                <li><button onClick={() => navigate('/dashboard')} className="hover:text-[#e8542e] transition-colors cursor-pointer">Trade Engine</button></li>
                <li><button onClick={() => navigate('/wallet')} className="hover:text-[#e8542e] transition-colors cursor-pointer">Wallet & Ledger</button></li>
                <li><button onClick={() => navigate('/login')} className="hover:text-[#e8542e] transition-colors cursor-pointer">Sign In Account</button></li>
              </ul>
            </div>

            {/* Column 3: Features & Engine */}
            <div className="space-y-2">
              <div className="font-bold text-[#8a3324] uppercase tracking-wider text-[11px]">Engine Intelligence</div>
              <ul className="space-y-2 text-[#5a524c] font-medium">
                <li><a href="#matching-intel" className="hover:text-[#e8542e] transition-colors">Matching Latency</a></li>
                <li><a href="#token-intel" className="hover:text-[#e8542e] transition-colors">Liquidity Analytics</a></li>
                <li><a href="#agent-wooly" className="hover:text-[#e8542e] transition-colors">Agent Wooly AI</a></li>
                <li><a href="#trust" className="hover:text-[#e8542e] transition-colors">Institutional Trust</a></li>
              </ul>
            </div>

            {/* Column 4: Socials & Developers */}
            <div className="space-y-2">
              <div className="font-bold text-[#8a3324] uppercase tracking-wider text-[11px]">Connect</div>
              <div className="space-y-2">
                <a
                  href="https://github.com/Lkshayyadav/CEX"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-[#5a524c] hover:text-[#8a3324] transition-colors font-medium"
                >
                  <Github className="w-4 h-4 text-[#e8542e]" />
                  <span>GitHub Repository</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/lakshay-yadav-7141532a9/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-[#5a524c] hover:text-[#8a3324] transition-colors font-medium"
                >
                  <Linkedin className="w-4 h-4 text-[#8a3324]" />
                  <span>LinkedIn Profile</span>
                </a>
                <a
                  href="https://x.com/LakshayYadav21"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-[#5a524c] hover:text-[#8a3324] transition-colors font-medium"
                >
                  <Twitter className="w-4 h-4 text-[#8a3324]" />
                  <span>X (Twitter)</span>
                </a>
              </div>
            </div>
          </div>

          {/* Clean Oversized Wordmark Logo */}
          <div className="pt-6 flex justify-center items-center overflow-hidden select-none border-t border-[#e0dcd3]">
            <span className="text-[16vw] font-extrabold tracking-tighter leading-none bg-gradient-to-b from-[#8a3324]/20 via-[#8a3324]/05 to-transparent bg-clip-text text-transparent transform translate-y-3">
              cex
            </span>
          </div>

          {/* Bottom Copyright Row */}
          <div className="pt-4 border-t border-[#e0dcd3] flex flex-col sm:flex-row items-center justify-between text-xs text-[#5a524c] font-medium space-y-2 sm:space-y-0">
            <div>CEX Engine © 2026. All rights reserved.</div>
            <div className="text-[#10b981] font-mono font-bold flex items-center">
              <span className="w-2 h-2 rounded-full bg-[#10b981] inline-block mr-1.5 animate-pulse"></span>
              Matching Engine Operational (0.38ms)
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

import React from 'react';
import { ArrowRight, Building2, Heart, Home } from 'lucide-react';
import { WorldMode } from '../game/types';

interface ModeHomePageProps {
  onSelectMode: (mode: WorldMode) => void;
}

const SPARK_DOTS = [
  { left: '12%', top: '18%', size: 3, delay: '0s', col: '#ff8fb8' },
  { left: '84%', top: '22%', size: 4, delay: '0.7s', col: '#69b4ff' },
  { left: '22%', top: '76%', size: 3, delay: '1.2s', col: '#69b4ff' },
  { left: '78%', top: '74%', size: 3, delay: '0.4s', col: '#ff8fb8' },
  { left: '34%', top: '14%', size: 2, delay: '1.6s', col: '#f8e6ee' },
  { left: '66%', top: '16%', size: 2, delay: '0.9s', col: '#dceeff' },
  { left: '16%', top: '48%', size: 2, delay: '2.0s', col: '#ffb3d1' },
  { left: '88%', top: '52%', size: 2, delay: '1.4s', col: '#8dc7ff' },
];

export function ModeHomePage({ onSelectMode }: ModeHomePageProps) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#090d14]/94 px-4 select-none overflow-hidden">
      {/* Layered cinematic CSS aurora & subtle horizon grid (zero backdrop-blur!) */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_26%,rgba(236,72,153,0.28),transparent_70%),radial-gradient(ellipse_62%_46%_at_50%_78%,rgba(37,117,252,0.28),transparent_72%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-[0.07] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:42px_42px]" />

      {/* Subtle twinkling ambient particles */}
      {SPARK_DOTS.map((d, i) => (
        <span
          key={i}
          className="pointer-events-none fixed rounded-full animate-pulse"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            backgroundColor: d.col,
            boxShadow: `0 0 12px ${d.col}`,
            animationDelay: d.delay,
          }}
        />
      ))}

      {/* Sleek Elevated Center Console */}
      <div className="relative z-10 flex flex-col items-center w-full max-w-[332px] px-6 py-7 rounded-[28px] bg-[#101622]/92 border border-white/14 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        {/* Top subtle accent shimmer line */}
        <div className="absolute top-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#ff7eb3] to-transparent opacity-80" />

        {/* Signature Brandless Emblem & Title: always_.us. + ♥ abhinavu. */}
        <div className="flex flex-col items-center text-center gap-1.5 mb-6">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-[#e84a8b]/30 to-[#2b7fff]/30 border border-white/18 shadow-inner mb-1">
            <Heart className="w-5 h-5 text-[#ff8ab8] fill-[#ff8ab8]/55" />
          </div>

          <h1 className="font-display text-[30px] leading-tight font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#ffd6e7] via-[#ffffff] to-[#cfe5ff]">
            always_.us.
          </h1>

          <div className="flex items-center gap-1.5 text-[14px] font-semibold tracking-wide text-[#f4b6d0]">
            <Heart className="w-3.5 h-3.5 text-[#ff5c99] fill-[#ff5c99] animate-pulse shrink-0" />
            <span className="text-[#f3eef2]">abhinavu.</span>
          </div>
        </div>

        {/* Hairline Divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/15 to-transparent mb-5" />

        {/* Two Compact Stacked Mode Options: Top = Home (Pink), Bottom = World (Blue) */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={() => onSelectMode('home')}
            className="group relative w-full max-w-[238px] flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#d63674] via-[#ea5890] to-[#f475a7] hover:from-[#e44482] hover:to-[#ff86b6] border border-[#ffc2da]/60 shadow-[0_10px_28px_rgba(234,72,138,0.38)] transition-all duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer overflow-hidden"
          >
            <div className="flex items-center gap-2.5 relative z-10">
              <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-white/22 text-white shadow-sm">
                <Home className="w-4 h-4" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-wide text-white">
                Home
              </span>
            </div>
            <ArrowRight className="w-4 h-4 text-white/95 transition-transform group-hover:translate-x-1 relative z-10" />
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('city')}
            className="group relative w-full max-w-[238px] flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1751bd] via-[#2b7cf7] to-[#4da6ff] hover:from-[#2160d6] hover:to-[#63b3ff] border border-[#aad6ff]/60 shadow-[0_10px_28px_rgba(37,117,252,0.38)] transition-all duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer overflow-hidden"
          >
            <div className="flex items-center gap-2.5 relative z-10">
              <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-white/22 text-white shadow-sm">
                <Building2 className="w-4 h-4" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-wide text-white">
                World
              </span>
            </div>
            <ArrowRight className="w-4 h-4 text-white/95 transition-transform group-hover:translate-x-1 relative z-10" />
          </button>
        </div>

        {/* Bottom subtle accent shimmer line */}
        <div className="absolute bottom-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#4da6ff] to-transparent opacity-75" />
      </div>
    </div>
  );
}

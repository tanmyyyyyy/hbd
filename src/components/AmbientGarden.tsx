import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { DesignConfig } from '../types/app';

export function SunflowerSVG({ className = 'w-10 h-10' }: { className?: string }) {
  const petals = Array.from({ length: 14 });
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g transform="translate(50,50)">
        {petals.map((_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-28"
            rx="7"
            ry="18"
            fill={i % 2 === 0 ? '#FBBF24' : '#F59E0B'}
            stroke="#D97706"
            strokeWidth="0.7"
            transform={`rotate(${(360 / 14) * i})`}
          />
        ))}
        <circle cx="0" cy="0" r="16" fill="#5C3A21" stroke="#451A03" strokeWidth="1.2" />
        <circle cx="-4" cy="-4" r="2" fill="#92400E" />
        <circle cx="4" cy="-3" r="1.8" fill="#92400E" />
        <circle cx="0" cy="5" r="2" fill="#92400E" />
        <circle cx="5" cy="4" r="1.5" fill="#92400E" />
        <circle cx="-5" cy="3" r="1.5" fill="#92400E" />
      </g>
    </svg>
  );
}

export function ButterflySVG({
  className = 'w-8 h-8',
  color = '#F472B6',
  accent = '#FDE047',
}: {
  className?: string;
  color?: string;
  accent?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 30 C20 12, 6 16, 10 30 C13 38, 24 36, 32 34 Z"
        fill={color}
        fillOpacity="0.82"
        stroke="#9D174D"
        strokeWidth="1"
      />
      <path
        d="M32 30 C44 12, 58 16, 54 30 C51 38, 40 36, 32 34 Z"
        fill={color}
        fillOpacity="0.82"
        stroke="#9D174D"
        strokeWidth="1"
      />
      <path
        d="M32 34 C22 36, 14 48, 22 52 C28 54, 31 44, 32 36 Z"
        fill={accent}
        fillOpacity="0.85"
        stroke="#B45309"
        strokeWidth="0.9"
      />
      <path
        d="M32 34 C42 36, 50 48, 42 52 C36 54, 33 44, 32 36 Z"
        fill={accent}
        fillOpacity="0.85"
        stroke="#B45309"
        strokeWidth="0.9"
      />
      <ellipse cx="32" cy="34" rx="2" ry="11" fill="#4A3525" />
      <path d="M31 24 Q27 17 24 18" fill="none" stroke="#4A3525" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M33 24 Q37 17 40 18" fill="none" stroke="#4A3525" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function CatDoodleSVG({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M24 38 L20 14 L42 28 Z" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M76 38 L80 14 L58 28 Z" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 34 L24 20 L37 29 Z" fill="#FBCFE8" />
      <path d="M74 34 L76 20 L63 29 Z" fill="#FBCFE8" />
      <ellipse cx="50" cy="54" rx="31" ry="27" fill="#FEF3C7" stroke="#78350F" strokeWidth="2.5" />
      <circle cx="38" cy="50" r="3.2" fill="#4A3525" />
      <circle cx="62" cy="50" r="3.2" fill="#4A3525" />
      <ellipse cx="32" cy="57" rx="4.5" ry="2.5" fill="#F9A8D4" opacity="0.8" />
      <ellipse cx="68" cy="57" rx="4.5" ry="2.5" fill="#F9A8D4" opacity="0.8" />
      <path d="M47 55 L53 55 L50 59 Z" fill="#EC4899" />
      <path d="M44 62 Q50 66 50 60 Q50 66 56 62" fill="none" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
      <path d="M22 54 L12 52 M22 59 L12 61 M78 54 L88 52 M78 59 L88 61" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ConfettiBurst({ active }: { active: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }).map((_, i) => ({
        id: i,
        angle: (i / 28) * Math.PI * 2 + (i % 3) * 0.2,
        dist: 70 + (i % 5) * 35,
        color: ['#FBBF24', '#F472B6', '#A78BFA', '#34D399', '#FB7185'][i % 5],
        shape: i % 3 === 0 ? '🌻' : i % 3 === 1 ? '♡' : '✨',
      })),
    []
  );

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
          animate={{
            x: Math.cos(p.angle) * p.dist * 2.2,
            y: Math.sin(p.angle) * p.dist * 2.2 - 40,
            scale: [0.6, 1.25, 0.8],
            opacity: [1, 1, 0],
            rotate: p.id * 35,
          }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="absolute text-xl select-none"
          style={{ color: p.color }}
        >
          {p.shape}
        </motion.span>
      ))}
    </div>
  );
}

export function AmbientGarden({ design }: { design: DesignConfig }) {
  const sunflowers = useMemo(
    () =>
      Array.from({ length: Math.min(16, Math.max(0, design.sunflowerCount)) }).map((_, i) => ({
        id: i,
        left: `${(i * 17 + 5) % 92}%`,
        top: `${(i * 23 + 8) % 86}%`,
        scale: 0.65 + (i % 3) * 0.2,
        delay: `${(i % 5) * 0.8}s`,
      })),
    [design.sunflowerCount]
  );

  const petals = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, i) => ({
        id: i,
        left: `${(i * 11 + 4) % 95}%`,
        delay: `${i * 1.1}s`,
        duration: `${11 + (i % 4) * 2}s`,
      })),
    []
  );

  if (!design.showFloatingDecor || design.animationIntensity === 'reduced') {
    return null;
  }

  const speedFactor = design.animationIntensity === 'lively' ? 0.75 : 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {sunflowers.map((sf) => (
        <div
          key={sf.id}
          className="absolute opacity-25 animate-gentle-float"
          style={{
            left: sf.left,
            top: sf.top,
            transform: `scale(${sf.scale})`,
            animationDelay: sf.delay,
            animationDuration: `${5 * speedFactor}s`,
          }}
        >
          <SunflowerSVG className="w-11 h-11" />
        </div>
      ))}

      {petals.map((petal) => (
        <div
          key={`petal-${petal.id}`}
          className="animate-petal-drift absolute -top-10"
          style={{
            left: petal.left,
            animationDelay: petal.delay,
            animationDuration: `${parseFloat(petal.duration) * speedFactor}s`,
          }}
        >
          <span className="inline-block w-3 h-4 rounded-full bg-amber-300/60 border border-amber-400/30 rotate-45" />
        </div>
      ))}

      {design.showButterflies && (
        <>
          <motion.div
            animate={{
              x: [0, 45, 10, -25, 0],
              y: [0, -24, -45, -12, 0],
              rotate: [-4, 6, -3, 4, -4],
            }}
            transition={{ duration: 14 * speedFactor, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[18%] left-[8%] opacity-75"
          >
            <ButterflySVG className="w-8 h-8" color="#F472B6" accent="#FDE047" />
          </motion.div>
          <motion.div
            animate={{
              x: [0, -40, -15, 25, 0],
              y: [0, -20, 18, -15, 0],
              rotate: [5, -6, 3, -5, 5],
            }}
            transition={{ duration: 16 * speedFactor, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[62%] right-[7%] opacity-70"
          >
            <ButterflySVG className="w-7 h-7" color="#C084FC" accent="#FBCFE8" />
          </motion.div>
        </>
      )}

      {design.showSparkles && (
        <>
          <motion.span
            animate={{ opacity: [0.25, 0.9, 0.25], scale: [0.85, 1.15, 0.85] }}
            transition={{ duration: 3.2 * speedFactor, repeat: Infinity }}
            className="absolute top-[14%] right-[18%] text-amber-500/60 text-lg select-none"
          >
            ✦
          </motion.span>
          <motion.span
            animate={{ opacity: [0.2, 0.85, 0.2], scale: [0.8, 1.1, 0.8] }}
            transition={{ duration: 4 * speedFactor, repeat: Infinity, delay: 1.2 }}
            className="absolute bottom-[22%] left-[12%] text-pink-400/60 text-base select-none"
          >
            ♡
          </motion.span>
          <motion.span
            animate={{ opacity: [0.25, 0.85, 0.25], scale: [0.9, 1.2, 0.9] }}
            transition={{ duration: 3.6 * speedFactor, repeat: Infinity, delay: 0.6 }}
            className="absolute top-[42%] left-[4%] text-amber-400/60 text-sm select-none"
          >
            ✦
          </motion.span>
        </>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Flame, RotateCcw, Sparkles } from 'lucide-react';
import {
  CakeConfig,
  CakeFlavor,
  CakeShape,
  CandleStyle,
  FrostingColor,
  PlateDesign,
} from '../types/app';
import { audioEngine } from '../services/audio';
import { ConfettiBurst } from './AmbientGarden';

interface CakeMakerSectionProps {
  heading: string;
  cake: CakeConfig;
  onUpdateCake: (next: CakeConfig) => void;
  onContinue: () => void;
}

const FROSTING_COLORS: { id: FrostingColor; label: string; bg: string; shade: string }[] = [
  { id: 'white', label: 'Cream White', bg: '#FFFDF8', shade: '#F3EAD8' },
  { id: 'pastel-pink', label: 'Pastel Pink', bg: '#FBCFE8', shade: '#F472B6' },
  { id: 'sunflower-yellow', label: 'Sunflower Yellow', bg: '#FDE68A', shade: '#F59E0B' },
  { id: 'chocolate', label: 'Rich Chocolate', bg: '#78350F', shade: '#451A03' },
  { id: 'pastel-rainbow', label: 'Pastel Rainbow', bg: '#FDE68A', shade: '#F9A8D4' },
];

const FLAVOR_COLORS: Record<CakeFlavor, { label: string; fill: string }> = {
  chocolate: { label: 'Chocolate', fill: '#5C3317' },
  vanilla: { label: 'Vanilla Bean', fill: '#FEF3C7' },
  strawberry: { label: 'Strawberry', fill: '#FDA4AF' },
  'red-velvet': { label: 'Red Velvet', fill: '#BE123C' },
  butterscotch: { label: 'Butterscotch', fill: '#D97706' },
};

const DECOR_ITEMS = [
  { id: 'sunflower', label: 'Sunflowers', emoji: '🌻' },
  { id: 'roses', label: 'Roses', emoji: '🌹' },
  { id: 'heart', label: 'Hearts', emoji: '💗' },
  { id: 'pearls', label: 'Pearls', emoji: '🤍' },
  { id: 'sprinkles', label: 'Sprinkles', emoji: '🎊' },
  { id: 'butterflies', label: 'Butterflies', emoji: '🦋' },
  { id: 'stars', label: 'Stars', emoji: '⭐' },
  { id: 'cat', label: 'Cute Cat', emoji: '🐱' },
];

export function CakeIllustration({
  cake,
  lit,
}: {
  cake: CakeConfig;
  lit: boolean;
}) {
  const frost =
    FROSTING_COLORS.find((f) => f.id === cake.frosting) || FROSTING_COLORS[1];
  const sponge = FLAVOR_COLORS[cake.flavor] || FLAVOR_COLORS.strawberry;

  const plateStyle =
    cake.plateDesign === 'golden'
      ? { fill: '#FDE047', stroke: '#B45309' }
      : cake.plateDesign === 'pink-vintage'
        ? { fill: '#FCE7F3', stroke: '#EC4899' }
        : { fill: '#FFFFFF', stroke: '#D6D3D1' };

  const tierWidths =
    cake.tiers === 1
      ? [200]
      : cake.tiers === 2
        ? [216, 156]
        : [230, 178, 126];

  const isRainbow = cake.frosting === 'pastel-rainbow';
  const rainbowTiers = ['#FBCFE8', '#FDE68A', '#DDD6FE'];

  return (
    <div className="relative flex flex-col items-center justify-center py-4 select-none">
      <svg viewBox="0 0 340 310" className="w-full max-w-[330px] h-auto overflow-visible">
        <defs>
          <linearGradient id="rainbowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="50%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#DDD6FE" />
          </linearGradient>
        </defs>

        {/* Warm candle glow aura */}
        {lit && (
          <circle
            cx="170"
            cy="115"
            r="130"
            fill="rgba(251, 191, 36, 0.22)"
          />
        )}

        {/* Serving Plate */}
        <ellipse
          cx="170"
          cy="272"
          rx="142"
          ry="24"
          fill={plateStyle.fill}
          stroke={plateStyle.stroke}
          strokeWidth="3"
        />
        <ellipse
          cx="170"
          cy="269"
          rx="118"
          ry="15"
          fill="none"
          stroke={plateStyle.stroke}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Cake Tiers (bottom to top) */}
        {tierWidths.map((w, idx) => {
          const yBase = 262 - idx * 54;
          const tierH = 52;
          const xLeft = 170 - w / 2;
          const tierFill = isRainbow
            ? rainbowTiers[idx % rainbowTiers.length]
            : frost.bg;
          const rxCorner =
            cake.shape === 'square' ? 8 : cake.shape === 'heart' ? 24 : 18;

          return (
            <g key={idx}>
              {/* Sponge peeking base line */}
              <rect
                x={xLeft}
                y={yBase - tierH}
                width={w}
                height={tierH}
                rx={rxCorner}
                fill={tierFill}
                stroke={frost.shade}
                strokeWidth="2"
              />
              {/* Flavor ribbon inside tier */}
              <rect
                x={xLeft + 6}
                y={yBase - tierH / 2 - 3}
                width={w - 12}
                height="6"
                rx="3"
                fill={sponge.fill}
                fillOpacity="0.65"
              />
              {/* Scalloped Frosting Drip */}
              <path
                d={`M ${xLeft + 8} ${yBase - tierH + 6} Q ${xLeft + w * 0.25} ${
                  yBase - tierH + 18
                } ${xLeft + w * 0.5} ${yBase - tierH + 8} Q ${
                  xLeft + w * 0.75
                } ${yBase - tierH + 18} ${xLeft + w - 8} ${yBase - tierH + 6}`}
                fill="none"
                stroke={frost.shade}
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* Pearls trim if selected */}
              {cake.decorations.includes('pearls') &&
                Array.from({ length: 7 }).map((_, pIdx) => (
                  <circle
                    key={pIdx}
                    cx={xLeft + 16 + ((w - 32) / 6) * pIdx}
                    cy={yBase - 6}
                    r="3.5"
                    fill="#FFFDF9"
                    stroke="#E7E5E4"
                    strokeWidth="1"
                  />
                ))}
            </g>
          );
        })}

        {/* Heart Shape Overlay Badge on Front when Heart shape is chosen */}
        {cake.shape === 'heart' && (
          <path
            d="M170 228 C154 214, 140 224, 140 236 C140 250, 170 264, 170 264 C170 264, 200 250, 200 236 C200 224, 186 214, 170 228 Z"
            fill={frost.shade}
            fillOpacity="0.25"
          />
        )}

        {/* Candles on Top Tier */}
        {(() => {
          const topY = 262 - tierWidths.length * 54;
          const candlePositions =
            cake.candleStyle === 'number' ? [170] : [138, 170, 202];

          return candlePositions.map((cx, idx) => (
            <g key={idx}>
              {cake.candleStyle === 'number' ? (
                <text
                  x={cx}
                  y={topY - 8}
                  textAnchor="middle"
                  className="font-display font-bold"
                  fontSize="30"
                  fill="#EC4899"
                  stroke="#9D174D"
                  strokeWidth="0.8"
                >
                  {cake.candleNumber || '21'}
                </text>
              ) : (
                <>
                  <rect
                    x={cx - 5}
                    y={topY - 34}
                    width="10"
                    height="34"
                    rx="3"
                    fill={idx % 2 === 0 ? '#F9A8D4' : '#FDE047'}
                    stroke="#BE185D"
                    strokeWidth="1"
                  />
                  {cake.candleStyle === 'heart' && (
                    <circle cx={cx} cy={topY - 20} r="3" fill="#FFF" />
                  )}
                </>
              )}

              {/* Wick & Animated Flame */}
              <line
                x1={cx}
                y1={topY - (cake.candleStyle === 'number' ? 35 : 34)}
                x2={cx}
                y2={topY - (cake.candleStyle === 'number' ? 41 : 40)}
                stroke="#4A3525"
                strokeWidth="1.5"
              />
              {lit && (
                <g className="animate-flame-flicker">
                  <ellipse
                    cx={cx}
                    cy={topY - (cake.candleStyle === 'number' ? 50 : 49)}
                    rx="6"
                    ry="10"
                    fill="#F59E0B"
                  />
                  <ellipse
                    cx={cx}
                    cy={topY - (cake.candleStyle === 'number' ? 48 : 47)}
                    rx="3"
                    ry="6"
                    fill="#FEF08A"
                  />
                </g>
              )}
            </g>
          ));
        })()}
      </svg>

      {/* Cake Message & Decorations Overlay */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 -mt-2 mb-1">
        {cake.decorations.map((id) => {
          const item = DECOR_ITEMS.find((d) => d.id === id);
          return item ? (
            <span key={id} className="text-xl" title={item.label}>
              {item.emoji}
            </span>
          ) : null;
        })}
      </div>

      {cake.cakeMessage && (
        <p className="font-script text-2xl font-bold text-pink-800 text-center px-4">
          “{cake.cakeMessage}”
        </p>
      )}
    </div>
  );
}

export function CakeMakerSection({
  heading,
  cake,
  onUpdateCake,
  onContinue,
}: CakeMakerSectionProps) {
  const [lit, setLit] = useState(false);

  const toggleDecor = (id: string) => {
    audioEngine.playClick();
    onUpdateCake({
      ...cake,
      decorations: cake.decorations.includes(id)
        ? cake.decorations.filter((d) => d !== id)
        : [...cake.decorations, id],
    });
  };

  const handleLightCandles = () => {
    audioEngine.playCelebration();
    setLit(true);
  };

  return (
    <section
      className={`min-h-[calc(100vh-4rem)] py-10 px-4 transition-colors duration-700 ${
        lit ? 'bg-amber-100/45' : ''
      }`}
    >
      <ConfettiBurst active={lit} />

      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <p className="font-hand text-2xl text-amber-700 mb-1">
            Sweet Bakery Studio
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {heading}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Live Cake Stage */}
          <div
            className={`lg:col-span-6 scrapbook-card rounded-[2rem] border p-6 sm:p-8 text-center transition-all duration-700 ${
              lit
                ? 'bg-gradient-to-b from-amber-50 via-[#FFF8E7] to-pink-50 border-amber-300 shadow-xl'
                : 'bg-[#FFFDF7]/95 border-amber-200'
            }`}
          >
            <CakeIllustration cake={cake} lit={lit} />

            <div className="mt-4 pt-4 border-t border-amber-900/10 space-y-4">
              {!lit ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleLightCandles}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Light the Candles ✨</span>
                </motion.button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <Sparkles className="w-4 h-4" />
                    <span>Make a Birthday Wish!</span>
                  </div>
                  <p className="font-hand text-2xl sm:text-3xl text-[#4A3525]">
                    {cake.finalMessage}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setLit(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-amber-300 text-xs font-semibold text-[#5A4231] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Blow Out & Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        onContinue();
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#4A3525] text-[#FFFBF0] text-sm font-semibold cursor-pointer"
                    >
                      <span>Open Little Love Note</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Right Customization Controls */}
          <div className="lg:col-span-6 scrapbook-card rounded-3xl bg-[#FFFDF7]/95 border border-amber-200 p-5 sm:p-7 space-y-5">
            {/* Shape & Layers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                  Cake Shape
                </label>
                <div className="flex gap-1.5">
                  {(['round', 'heart', 'square'] as CakeShape[]).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        onUpdateCake({ ...cake, shape: sh });
                      }}
                      className={`flex-1 py-2 min-h-[40px] rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                        cake.shape === sh
                          ? 'bg-amber-400 border-amber-500 text-[#3B2314]'
                          : 'bg-white border-amber-200 text-[#5A4231]'
                      }`}
                    >
                      {sh}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                  Cake Layers
                </label>
                <div className="flex gap-1.5">
                  {([1, 2, 3] as const).map((tiers) => (
                    <button
                      key={tiers}
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        onUpdateCake({ ...cake, tiers });
                      }}
                      className={`flex-1 py-2 min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        cake.tiers === tiers
                          ? 'bg-amber-400 border-amber-500 text-[#3B2314]'
                          : 'bg-white border-amber-200 text-[#5A4231]'
                      }`}
                    >
                      {tiers} {tiers === 1 ? 'Tier' : 'Tiers'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Flavor */}
            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                Sponge Flavour
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FLAVOR_COLORS) as CakeFlavor[]).map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      onUpdateCake({ ...cake, flavor: fl });
                    }}
                    className={`px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      cake.flavor === fl
                        ? 'bg-pink-100 border-pink-400 text-pink-950'
                        : 'bg-white border-amber-200 text-[#5A4231]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: FLAVOR_COLORS[fl].fill }}
                    />
                    <span>{FLAVOR_COLORS[fl].label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Frosting */}
            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                Frosting Colour
              </label>
              <div className="flex flex-wrap gap-2">
                {FROSTING_COLORS.map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      onUpdateCake({ ...cake, frosting: fr.id });
                    }}
                    className={`px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      cake.frosting === fr.id
                        ? 'bg-amber-100 border-amber-500 text-[#3B2314]'
                        : 'bg-white border-amber-200 text-[#5A4231]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{
                        background:
                          fr.id === 'pastel-rainbow'
                            ? 'linear-gradient(90deg, #FBCFE8, #FDE68A, #DDD6FE)'
                            : fr.bg,
                      }}
                    />
                    <span>{fr.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Decorations */}
            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                Cake Decorations
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DECOR_ITEMS.map((d) => {
                  const active = cake.decorations.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDecor(d.id)}
                      className={`px-3 py-1.5 min-h-[38px] rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-pink-100 border-pink-400 text-pink-950'
                          : 'bg-white border-amber-200 text-[#5A4231]'
                      }`}
                    >
                      <span>{d.emoji}</span>
                      <span>{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Candles & Plate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                  Candle Design
                </label>
                <select
                  value={cake.candleStyle}
                  onChange={(e) =>
                    onUpdateCake({
                      ...cake,
                      candleStyle: e.target.value as CandleStyle,
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
                >
                  <option value="sparkling">Sparkling Candles</option>
                  <option value="small">Small Pastel Candles</option>
                  <option value="heart">Heart-Shaped Candles</option>
                  <option value="number">Number Candle</option>
                </select>
                {cake.candleStyle === 'number' && (
                  <input
                    type="text"
                    maxLength={3}
                    value={cake.candleNumber}
                    onChange={(e) =>
                      onUpdateCake({ ...cake, candleNumber: e.target.value })
                    }
                    placeholder="Age / Number"
                    className="mt-2 w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                  Serving Plate
                </label>
                <select
                  value={cake.plateDesign}
                  onChange={(e) =>
                    onUpdateCake({
                      ...cake,
                      plateDesign: e.target.value as PlateDesign,
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
                >
                  <option value="white-ceramic">White Ceramic</option>
                  <option value="pink-vintage">Pink Vintage Plate</option>
                  <option value="golden">Golden Plate</option>
                </select>
              </div>
            </div>

            {/* Personalized Cake Message */}
            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Personalized Cake Message
              </label>
              <input
                type="text"
                value={cake.cakeMessage}
                onChange={(e) =>
                  onUpdateCake({ ...cake, cakeMessage: e.target.value })
                }
                placeholder="Write a sweet icing message..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

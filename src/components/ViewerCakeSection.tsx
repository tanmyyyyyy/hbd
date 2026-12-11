import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Flame, RotateCcw, Sparkles } from 'lucide-react';
import { CakeConfig } from '../types/app';
import { audioEngine } from '../services/audio';
import { ConfettiBurst } from './AmbientGarden';
import { CakeIllustration } from './CakeMakerSection';

interface ViewerCakeSectionProps {
  heading: string;
  cake: CakeConfig;
  onContinue: () => void;
}

export function ViewerCakeSection({
  heading,
  cake,
  onContinue,
}: ViewerCakeSectionProps) {
  const [lit, setLit] = useState(false);

  const handleLightCandles = () => {
    audioEngine.playCelebration();
    setLit(true);
  };

  return (
    <section
      className={`min-h-[calc(100vh-4rem)] py-10 px-4 flex items-center justify-center transition-colors duration-700 ${
        lit ? 'bg-amber-100/45' : ''
      }`}
    >
      <ConfettiBurst active={lit} />

      <div className="w-full max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <p className="font-hand text-2xl text-amber-700 mb-1">
            A Sweet Birthday Surprise
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {heading}
          </h2>
        </div>

        <div
          className={`scrapbook-card rounded-[2rem] border p-6 sm:p-10 text-center transition-all duration-700 ${
            lit
              ? 'bg-gradient-to-b from-amber-50 via-[#FFF8E7] to-pink-50 border-amber-300 shadow-xl'
              : 'bg-[#FFFDF7]/95 border-amber-200'
          }`}
        >
          <CakeIllustration cake={cake} lit={lit} />

          <div className="mt-4 pt-5 border-t border-amber-900/10 space-y-4">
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
                    onClick={() => {
                      audioEngine.playClick();
                      setLit(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-amber-300 text-xs font-semibold text-[#5A4231] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Blow Out Candles</span>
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
      </div>
    </section>
  );
}

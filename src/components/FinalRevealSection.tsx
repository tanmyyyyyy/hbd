import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gift, RotateCcw, Sparkles } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { CakeConfig, PersonalizationConfig } from '../types/app';
import { audioEngine } from '../services/audio';
import { ConfettiBurst, SunflowerSVG } from './AmbientGarden';
import { CakeIllustration } from './CakeMakerSection';

interface FinalRevealSectionProps {
  personalization: PersonalizationConfig;
  cake: CakeConfig;
  onReplay: () => void;
}

export function FinalRevealSection({
  personalization,
  cake,
  onReplay,
}: FinalRevealSectionProps) {
  const [giftOpened, setGiftOpened] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);

  const handleOpenGift = () => {
    audioEngine.playCelebration();
    setGiftOpened(true);
    setConfettiActive(true);
  };

  return (
    <section className="min-h-[calc(100vh-4rem)] py-10 px-4">
      <ConfettiBurst active={confettiActive} />

      <div className="max-w-5xl mx-auto space-y-8">
        {/* Dreamy Sunflower Garden Hero Backdrop */}
        <div className="scrapbook-card relative overflow-hidden rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200">
          <div className="relative h-56 sm:h-72 w-full overflow-hidden">
            <img
              src={WATERCOLOR_ASSETS.garden}
              alt="Sunlit watercolor sunflower meadow"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FFFDF7] via-[#FFFDF7]/25 to-transparent" />

            {/* Floating Kitten & Sunflower Accent */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute bottom-3 right-5 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-[#FFFBF0]"
            >
              <img
                src={WATERCOLOR_ASSETS.kitten}
                alt="Watercolor birthday kitten"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>

          <div className="px-6 sm:px-12 pb-10 -mt-8 relative z-10 text-center space-y-6">
            <div className="inline-flex items-center justify-center gap-2">
              <SunflowerSVG className="w-9 h-9" />
              <span className="font-hand text-2xl sm:text-3xl text-amber-800">
                {personalization.birthdayDate}
              </span>
              <SunflowerSVG className="w-9 h-9" />
            </div>

            <h2
              className="font-display text-4xl sm:text-5xl font-bold text-[#4A3525]"
              style={{ textWrap: 'balance' }}
            >
              {personalization.finalHeading}
            </h2>

            <p className="font-letter-serif text-base sm:text-lg text-[#5A4231] whitespace-pre-line leading-relaxed max-w-2xl mx-auto">
              {personalization.finalMessage}
            </p>

            <p className="font-hand text-3xl text-pink-700 font-bold">
              {personalization.customSignature}
            </p>

            {/* Decorated Cake Showcase */}
            <div className="max-w-xs mx-auto pt-2">
              <CakeIllustration cake={cake} lit />
            </div>

            {/* SECRET 3: The Digital Gift Box */}
            <div className="pt-4">
              <div className="max-w-lg mx-auto rounded-3xl bg-gradient-to-br from-amber-50 via-[#FFFBF0] to-pink-50 border border-amber-200 p-6 shadow-xs">
                <AnimatePresence mode="wait">
                  {!giftOpened ? (
                    <motion.div
                      key="gift-closed"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <motion.img
                        animate={{ rotate: [-2, 2, -2], y: [0, -4, 0] }}
                        transition={{ duration: 3.5, repeat: Infinity }}
                        src={WATERCOLOR_ASSETS.giftBox}
                        alt="Final surprise gift box"
                        referrerPolicy="no-referrer"
                        onClick={handleOpenGift}
                        className="w-32 h-32 mx-auto rounded-2xl object-cover border border-pink-200 shadow-sm cursor-pointer"
                      />
                      <p className="text-xs font-semibold text-amber-800">
                        One last hidden gift box waiting for you
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenGift}
                        className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] font-bold text-sm shadow-xs cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        <span>Open Final Gift Box</span>
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="gift-opened"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-3 py-2"
                    >
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-700">
                        <Sparkles className="w-4 h-4" />
                        <span>Final Surprise Unlocked</span>
                      </div>
                      <p className="font-hand text-2xl sm:text-3xl text-[#4A3525] leading-snug whitespace-pre-line">
                        {personalization.secretGiftBoxMessage}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Final Replay Story Button */}
            <div className="pt-4">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  onReplay();
                }}
                className="inline-flex items-center gap-2.5 px-8 py-4 min-h-[50px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Our Little Story ♡</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

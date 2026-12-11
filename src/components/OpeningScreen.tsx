import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Volume2, X } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { PersonalizationConfig } from '../types/app';
import { ConfettiBurst, SunflowerSVG } from './AmbientGarden';

interface OpeningScreenProps {
  personalization: PersonalizationConfig;
  musicPlaying: boolean;
  onToggleMusic: () => void;
  onContinue: () => void;
}

export function OpeningScreen({
  personalization,
  musicPlaying,
  onToggleMusic,
  onContinue,
}: OpeningScreenProps) {
  const [boxOpened, setBoxOpened] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);

  const handleOpenSurprise = () => {
    if (boxOpened) return;
    setBoxOpened(true);
    setShowBurst(true);
    if (!musicPlaying) {
      onToggleMusic();
    }
    window.setTimeout(() => {
      onContinue();
    }, 1050);
  };

  return (
    <section className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 sm:py-16">
      <ConfettiBurst active={showBurst} />

      <div className="relative w-full max-w-4xl mx-auto">
        <div className="scrapbook-card relative overflow-hidden rounded-[2rem] bg-[#FFFDF7]/92 border border-amber-200/80 p-6 sm:p-10 md:p-12">
          {/* Watercolor corner floral cluster */}
          <img
            src={WATERCOLOR_ASSETS.floralCorner}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none hidden sm:block absolute -top-6 -right-6 w-44 h-44 object-contain opacity-65 mix-blend-multiply"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left Copy Column */}
            <div className="md:col-span-7 text-center md:text-left space-y-5 relative z-10">
              <p className="font-hand text-2xl sm:text-3xl text-amber-700">
                For {personalization.recipientName} · {personalization.birthdayDate}
              </p>

              <h1
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#4A3525] leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {personalization.openingHeading}
              </h1>

              <p className="text-base sm:text-lg text-[#6B4F3A] leading-relaxed max-w-xl mx-auto md:mx-0">
                {personalization.openingSubheading}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleOpenSurprise}
                  className="w-full sm:w-auto px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{personalization.openingButtonText}</span>
                </motion.button>

                <button
                  type="button"
                  onClick={onToggleMusic}
                  className="w-full sm:w-auto px-5 py-3 min-h-[44px] rounded-2xl bg-pink-50 hover:bg-pink-100 text-pink-900 border border-pink-200 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{musicPlaying ? 'Pause Music' : 'Play Gentle Music'}</span>
                </button>
              </div>
            </div>

            {/* Right Visual Stage: Watercolor Gift Box + Kitten */}
            <div className="md:col-span-5 flex flex-col items-center justify-center relative z-10">
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
                <motion.div
                  animate={
                    boxOpened
                      ? { scale: [1, 1.12, 0.92], y: -24, opacity: 0 }
                      : { y: [0, -8, 0] }
                  }
                  transition={
                    boxOpened
                      ? { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                      : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                  onClick={handleOpenSurprise}
                  className="cursor-pointer relative w-56 h-56 sm:w-64 sm:h-64 rounded-3xl overflow-hidden bg-[#FFFBF0] border-2 border-amber-200/80 shadow-md"
                >
                  <img
                    src={WATERCOLOR_ASSETS.giftBox}
                    alt="Watercolor birthday gift box with ribbon and sunflowers"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </motion.div>

                {/* Cute peeking watercolor kitten badge */}
                <motion.div
                  animate={{ rotate: [-3, 3, -3], y: [0, -4, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -bottom-3 -left-2 w-24 h-24 rounded-2xl overflow-hidden border-2 border-pink-200 bg-[#FFFBF0] shadow-md"
                >
                  <img
                    src={WATERCOLOR_ASSETS.kitten}
                    alt="Cute watercolor kitten with sunflower"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </motion.div>

                {boxOpened && (
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1.15, opacity: 1 }}
                    className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"
                  >
                    <span className="text-5xl mb-2">🌻</span>
                    <span className="font-hand text-2xl text-amber-800 font-bold">
                      Unwrapping magic...
                    </span>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* SECRET 1: The Hidden Tiny Sunflower */}
          <button
            type="button"
            onClick={() => setSecretOpen(true)}
            aria-label="Hidden secret sunflower"
            title="A tiny sunflower..."
            className="absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:scale-110 transition-all cursor-pointer z-20"
          >
            <SunflowerSVG className="w-6 h-6" />
          </button>
        </div>

        {/* Secret 1 Popover Reveal */}
        <AnimatePresence>
          {secretOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              className="mt-4 mx-auto max-w-md rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4 shadow-lg flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl leading-none">🌻</span>
                <div>
                  <p className="text-xs font-semibold text-amber-800">
                    You found a hidden sunflower!
                  </p>
                  <p className="font-hand text-xl text-[#4A3525] mt-0.5">
                    {personalization.secretSunflowerMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSecretOpen(false)}
                aria-label="Close secret note"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

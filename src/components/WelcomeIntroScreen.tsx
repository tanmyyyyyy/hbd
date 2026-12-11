import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { WelcomeIntroPayload } from '../services/api';
import { audioEngine } from '../services/audio';
import { ButterflySVG, SunflowerSVG } from './AmbientGarden';

interface WelcomeIntroScreenProps {
  welcomeIntro: WelcomeIntroPayload;
  musicPlaying: boolean;
  onToggleMusic: () => void;
  onExplore: () => void;
}

export function WelcomeIntroScreen({
  welcomeIntro,
  musicPlaying,
  onToggleMusic,
  onExplore,
}: WelcomeIntroScreenProps) {
  return (
    <div className="min-h-screen relative overflow-hidden bg-[#FFFBF0] bg-pattern-cream-linen flex items-center justify-center px-4 py-12">
      {/* Soft drifting petals & hearts */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="animate-petal-drift absolute -top-8"
            style={{
              left: `${5 + i * 9.5}%`,
              animationDelay: `${i * 1.1}s`,
              animationDuration: `${11 + (i % 4) * 2}s`,
            }}
          >
            {i % 3 === 0 ? (
              <span className="text-pink-400/70 text-sm">♡</span>
            ) : (
              <span className="inline-block w-3 h-4 rounded-full bg-amber-300/60 border border-amber-400/30 rotate-45" />
            )}
          </div>
        ))}

        <motion.div
          animate={{ x: [0, 35, 0], y: [0, -20, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[16%] right-[10%] opacity-75"
        >
          <ButterflySVG className="w-8 h-8" color="#F472B6" accent="#FDE047" />
        </motion.div>
      </div>

      {/* Music Control */}
      <button
        type="button"
        onClick={onToggleMusic}
        aria-label={musicPlaying ? 'Pause background music' : 'Play gentle music'}
        className="fixed top-4 right-4 z-30 min-h-[44px] px-4 rounded-2xl bg-[#FFFDF7]/90 border border-amber-200 shadow-xs text-xs font-semibold text-[#5A4231] flex items-center gap-2 hover:bg-amber-50 transition-colors cursor-pointer"
      >
        {musicPlaying ? (
          <Volume2 className="w-4 h-4 text-pink-600" />
        ) : (
          <VolumeX className="w-4 h-4 text-amber-700" />
        )}
        <span>{musicPlaying ? 'Pause Music' : 'Play Music'}</span>
      </button>

      {/* Main Welcome Letter Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-2xl"
      >
        <div className="scrapbook-card relative overflow-hidden rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200/85 p-7 sm:p-12">
          <img
            src={WATERCOLOR_ASSETS.floralCorner}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none hidden sm:block absolute -top-6 -right-6 w-36 h-36 object-contain opacity-55 mix-blend-multiply"
          />

          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#4A3525]">
                {welcomeIntro.heading}
              </h1>
              <motion.div
                animate={{ rotate: [-6, 6, -6], scale: [0.96, 1.06, 0.96] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="shrink-0"
              >
                <SunflowerSVG className="w-11 h-11 sm:w-12 sm:h-12" />
              </motion.div>
            </div>

            <p className="font-hand text-2xl sm:text-3xl text-amber-800 leading-snug">
              {welcomeIntro.subheading}
            </p>

            <div className="rounded-2xl bg-[#FFF9EB]/90 border border-amber-200/70 p-5 sm:p-7">
              <p className="font-letter-serif text-base sm:text-lg text-[#4A3525] whitespace-pre-line leading-relaxed">
                {welcomeIntro.body}
              </p>
            </div>

            <p className="font-hand text-xl sm:text-2xl text-center text-pink-800 pt-1">
              {welcomeIntro.footerQuote}
            </p>

            <div className="flex justify-center pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  audioEngine.playSparkle();
                  onExplore();
                }}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 min-h-[50px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{welcomeIntro.buttonText}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

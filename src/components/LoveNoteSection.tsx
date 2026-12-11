import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Heart, MailOpen, Sparkles } from 'lucide-react';
import { PersonalizationConfig } from '../types/app';
import { audioEngine } from '../services/audio';
import { ConfettiBurst, SunflowerSVG } from './AmbientGarden';

interface LoveNoteSectionProps {
  personalization: PersonalizationConfig;
  onContinue: () => void;
}

export function LoveNoteSection({
  personalization,
  onContinue,
}: LoveNoteSectionProps) {
  const [opened, setOpened] = useState(false);
  const [complimentIdx, setComplimentIdx] = useState<number | null>(null);
  const [burst, setBurst] = useState(false);

  const handleOpenReminder = () => {
    audioEngine.playSparkle();
    setOpened(true);
  };

  const handleNextCompliment = () => {
    audioEngine.playClick();
    setBurst(true);
    window.setTimeout(() => setBurst(false), 900);
    const list = personalization.compliments;
    if (list.length === 0) return;
    setComplimentIdx((prev) => (prev === null ? 0 : (prev + 1) % list.length));
  };

  const currentCompliment =
    complimentIdx !== null ? personalization.compliments[complimentIdx] : null;

  return (
    <section className="min-h-[calc(100vh-4rem)] py-10 px-4 flex items-center justify-center">
      <ConfettiBurst active={burst} />

      <div className="w-full max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <p className="font-hand text-2xl text-pink-700 mb-1">
            Just Between Us
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {personalization.loveNoteHeading}
          </h2>
        </div>

        <div className="scrapbook-card rounded-[2rem] bg-[#FFFDF7]/95 border border-pink-200/80 p-6 sm:p-10 text-center">
          <AnimatePresence mode="wait">
            {!opened ? (
              <motion.div
                key="closed-note"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="py-6 space-y-6"
              >
                {/* Cute animated envelope with sunflower sticker */}
                <motion.div
                  animate={{ rotate: [-1.5, 1.5, -1.5], y: [0, -5, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={handleOpenReminder}
                  className="relative mx-auto w-64 h-44 rounded-2xl bg-gradient-to-br from-amber-50 to-pink-50 border-2 border-amber-300 shadow-md flex flex-col items-center justify-center cursor-pointer"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-22 bg-pink-100/90 border-b border-pink-200"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 50% 68%)' }}
                  />
                  <div className="relative z-10 mt-6 flex flex-col items-center">
                    <SunflowerSVG className="w-12 h-12 drop-shadow-xs" />
                    <span className="font-hand text-lg text-[#5A4231] mt-1">
                      For {personalization.nickname} ♡
                    </span>
                  </div>
                </motion.div>

                <button
                  type="button"
                  onClick={handleOpenReminder}
                  className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-400 to-amber-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <MailOpen className="w-4 h-4" />
                  <span>Open Your Little Reminder</span>
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="open-note"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-left max-w-xl mx-auto space-y-6"
              >
                <div className="rounded-2xl bg-[#FFF9EB] border border-amber-200 p-6 sm:p-8 shadow-xs">
                  <div className="flex justify-center mb-4">
                    <SunflowerSVG className="w-9 h-9" />
                  </div>
                  <p className="font-letter-serif text-base sm:text-lg text-[#4A3525] whitespace-pre-line leading-relaxed">
                    {personalization.loveNoteMessage}
                  </p>
                </div>

                {/* SECRET 2: Compliment Generator */}
                <div className="rounded-2xl bg-pink-50/90 border border-pink-200 p-5 text-center space-y-3">
                  <p className="text-xs font-semibold text-pink-800">
                    Little Pocket Compliments
                  </p>

                  {currentCompliment && (
                    <motion.p
                      key={complimentIdx}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="font-hand text-2xl sm:text-3xl font-bold text-[#4A3525]"
                    >
                      “{currentCompliment}”
                    </motion.p>
                  )}

                  <button
                    type="button"
                    onClick={handleNextCompliment}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-pink-100 border border-pink-300 text-pink-900 font-semibold text-sm shadow-xs cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-pink-400 text-pink-500" />
                    <span>Tell Me Something Nice</span>
                  </button>
                </div>

                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playCelebration();
                      onContinue();
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-[#4A3525] text-[#FFFBF0] font-semibold text-base shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Step Into Your Birthday Garden</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

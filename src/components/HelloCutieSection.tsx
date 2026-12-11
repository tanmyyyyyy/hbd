import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Heart } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { PersonalizationConfig } from '../types/app';
import { CatDoodleSVG, ConfettiBurst, SunflowerSVG } from './AmbientGarden';

interface HelloCutieSectionProps {
  personalization: PersonalizationConfig;
  onContinue: () => void;
}

export function HelloCutieSection({
  personalization,
  onContinue,
}: HelloCutieSectionProps) {
  const [celebrating, setCelebrating] = useState(false);

  const handleBegin = () => {
    setCelebrating(true);
    window.setTimeout(() => {
      onContinue();
    }, 650);
  };

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <ConfettiBurst active={celebrating} />

      <div className="w-full max-w-3xl mx-auto">
        <div className="scrapbook-card relative rounded-[2rem] bg-[#FFFDF7]/95 border border-pink-200/80 p-7 sm:p-12 text-center overflow-hidden">
          {/* Playful top sticker strip */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <motion.div
              animate={{ rotate: [-6, 6, -6] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <SunflowerSVG className="w-10 h-10" />
            </motion.div>

            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <CatDoodleSVG className="w-14 h-14" />
            </motion.div>

            <motion.div
              animate={{ rotate: [6, -6, 6] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <SunflowerSVG className="w-10 h-10" />
            </motion.div>
          </div>

          <div className="mx-auto w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-4 border-white shadow-md bg-[#FFFBF0] mb-6 relative">
            <img
              src={WATERCOLOR_ASSETS.kitten}
              alt="Cute watercolor cat celebrating your birthday"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <motion.span
              animate={{ scale: [1, 1.25, 1], y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="absolute top-2.5 right-2.5 text-pink-500 text-xl"
            >
              ♡
            </motion.span>
          </div>

          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#4A3525] mb-3">
            {personalization.helloHeading}
          </h2>

          <p className="font-hand text-2xl sm:text-3xl text-pink-700 mb-3">
            Hi {personalization.nickname} ♡
          </p>

          <p className="text-base sm:text-lg text-[#6B4F3A] max-w-lg mx-auto leading-relaxed mb-8">
            {personalization.helloMessage}
          </p>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleBegin}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-amber-400 text-white font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-current" />
            <span>{personalization.helloButtonText}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}

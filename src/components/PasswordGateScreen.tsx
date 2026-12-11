import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { submitGardenPassword, WelcomeIntroPayload } from '../services/api';
import { audioEngine } from '../services/audio';
import { ButterflySVG, ConfettiBurst, SunflowerSVG } from './AmbientGarden';

interface PasswordGateScreenProps {
  musicPlaying: boolean;
  onToggleMusic: () => void;
  onUnlocked: (welcomeIntro: WelcomeIntroPayload) => void;
}

export function PasswordGateScreen({
  musicPlaying,
  onToggleMusic,
  onUnlocked,
}: PasswordGateScreenProps) {
  const [envelopePhase, setEnvelopePhase] = useState<'closed' | 'opening' | 'open'>(
    'closed'
  );
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (envelopePhase === 'open') {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 260);
      return () => window.clearTimeout(timer);
    }
  }, [envelopePhase]);

  const handleOpenEnvelope = () => {
    if (envelopePhase !== 'closed') return;
    audioEngine.playSparkle();
    setEnvelopePhase('opening');
    window.setTimeout(() => {
      setEnvelopePhase('open');
    }, 620);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || unlocking) return;

    setSubmitting(true);
    try {
      const result = await submitGardenPassword(password);
      const intro: WelcomeIntroPayload | undefined = result.welcomeIntro;
      if (!result.ok || !intro) {
        setSubmitting(false);
        return;
      }

      setUnlocking(true);
      setUnlockToast(
        intro.unlockToast || "I knew you'd find your way here! 💛"
      );
      audioEngine.playCelebration();
      if (!musicPlaying) {
        onToggleMusic();
      }

      window.setTimeout(() => {
        onUnlocked(intro);
      }, 2100);
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#FFFBF0] bg-pattern-butter-dots flex items-center justify-center px-4 py-10">
      <ConfettiBurst active={unlocking} />

      {/* Soft watercolor sunflower meadow horizon wash */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-30 bg-cover bg-bottom"
        style={{
          backgroundImage: `url(${WATERCOLOR_ASSETS.garden})`,
          maskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Ambient butterflies, petals & glowing sparkles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          animate={{ x: [0, 35, -10, 0], y: [0, -18, -32, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[14%] left-[10%] opacity-80"
        >
          <ButterflySVG className="w-8 h-8" color="#F472B6" accent="#FDE047" />
        </motion.div>
        <motion.div
          animate={{ x: [0, -30, 12, 0], y: [0, -22, 8, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[22%] right-[12%] opacity-75"
        >
          <ButterflySVG className="w-7 h-7" color="#FBBF24" accent="#FBCFE8" />
        </motion.div>

        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="animate-petal-drift absolute -top-8"
            style={{
              left: `${8 + i * 12}%`,
              animationDelay: `${i * 1.3}s`,
              animationDuration: `${11 + (i % 3) * 2}s`,
            }}
          >
            <span className="inline-block w-3 h-4 rounded-full bg-amber-300/65 border border-amber-400/30 rotate-45" />
          </div>
        ))}
      </div>

      {/* Gentle Background Music Toggle (Top Right) */}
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

      {/* Center Sunflower Envelope Gate Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-xl"
      >
        <div className="scrapbook-card relative rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200/85 p-6 sm:p-10 text-center overflow-hidden">
          <img
            src={WATERCOLOR_ASSETS.floralCorner}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none hidden sm:block absolute -top-6 -left-6 w-32 h-32 object-contain opacity-50 mix-blend-multiply -scale-x-100"
          />

          {/* Top Title & Greeting */}
          <div className="relative z-10 mb-6">
            <h1
              className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525] mb-2"
              style={{ textWrap: 'balance' }}
            >
              A Little World Just for Shriya 🌻
            </h1>
            <p className="font-hand text-2xl sm:text-[26px] text-[#6B4F3A] leading-snug max-w-md mx-auto">
              Somewhere in this big world, there&apos;s a little sunflower garden that exists just for you.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {unlocking ? (
              <motion.div
                key="unlocking-toast"
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="py-8 space-y-4"
              >
                <motion.div
                  animate={{ scale: [0.9, 1.15, 1.05], rotate: [0, 12, 0] }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                  className="mx-auto w-20 h-20 flex items-center justify-center"
                >
                  <SunflowerSVG className="w-20 h-20 drop-shadow-md" />
                </motion.div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>The sunflower garden is opening...</span>
                </div>
                <h2 className="font-hand text-3xl sm:text-4xl font-bold text-[#4A3525]">
                  {unlockToast}
                </h2>
              </motion.div>
            ) : envelopePhase !== 'open' ? (
              <motion.div
                key="closed-envelope"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12, scale: 0.97 }}
                transition={{ duration: 0.35 }}
                className="relative z-10 flex flex-col items-center space-y-6 py-2"
              >
                {/* Soft Golden Aura */}
                <div className="relative w-full max-w-[330px] sm:max-w-[360px] mx-auto">
                  <motion.div
                    animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.55, 0.3] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -inset-4 rounded-full bg-amber-300/35 blur-2xl"
                  />

                  {/* Clickable Animated Sunflower Envelope */}
                  <motion.button
                    type="button"
                    onClick={handleOpenEnvelope}
                    aria-label="Open Your Little Surprise"
                    animate={
                      envelopePhase === 'opening'
                        ? { y: 4, scale: 1.02 }
                        : { y: [0, -5, 0] }
                    }
                    transition={
                      envelopePhase === 'opening'
                        ? { duration: 0.35 }
                        : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
                    }
                    whileHover={envelopePhase === 'closed' ? { scale: 1.02 } : undefined}
                    whileTap={envelopePhase === 'closed' ? { scale: 0.99 } : undefined}
                    className="group relative w-full h-52 sm:h-56 rounded-2xl border-2 border-[#B98552]/70 bg-gradient-to-br from-[#FFFDF5] via-[#FEF4D1] to-[#FCE59E] shadow-lg overflow-hidden cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {/* Handwritten Stationery Border & Subtle Inner Frame */}
                    <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-dashed border-[#A67142]/45" />

                    {/* Emerging Peek Letter Sheet when opening */}
                    <motion.div
                      initial={{ y: 46, opacity: 0 }}
                      animate={
                        envelopePhase === 'opening'
                          ? { y: -12, opacity: 1 }
                          : { y: 46, opacity: 0 }
                      }
                      transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-x-6 top-5 h-32 rounded-t-xl bg-[#FFFDF8] border border-amber-200 shadow-sm flex flex-col items-center justify-center px-4"
                    >
                      <p className="font-hand text-xl text-[#6B4F3A]">
                        A secret note inside...
                      </p>
                    </motion.div>

                    {/* Envelope Bottom Diagonal Pocket Fold Lines */}
                    <svg
                      viewBox="0 0 360 220"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      <polygon
                        points="0,220 180,104 360,220"
                        fill="#FBF0CB"
                        fillOpacity="0.88"
                        stroke="#B98552"
                        strokeOpacity="0.45"
                        strokeWidth="1.4"
                      />
                      <line
                        x1="0"
                        y1="0"
                        x2="180"
                        y2="112"
                        stroke="#B98552"
                        strokeOpacity="0.32"
                        strokeWidth="1.2"
                      />
                      <line
                        x1="360"
                        y1="0"
                        x2="180"
                        y2="112"
                        stroke="#B98552"
                        strokeOpacity="0.32"
                        strokeWidth="1.2"
                      />
                    </svg>

                    {/* Top Animated Triangular Flap */}
                    <motion.div
                      animate={
                        envelopePhase === 'opening'
                          ? { rotateX: 165, opacity: 0.35 }
                          : { rotateX: 0, opacity: 1 }
                      }
                      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'top center' }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-[56%] z-10"
                    >
                      <svg
                        viewBox="0 0 360 124"
                        preserveAspectRatio="none"
                        className="w-full h-full drop-shadow-xs"
                        aria-hidden="true"
                      >
                        <polygon
                          points="0,0 360,0 180,118"
                          fill="#FDEAB0"
                          stroke="#B98552"
                          strokeOpacity="0.6"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </motion.div>

                    {/* Decorative Small Sunflowers Around Envelope */}
                    <div className="pointer-events-none absolute top-3 left-3.5 z-20 opacity-90">
                      <SunflowerSVG className="w-8 h-8" />
                    </div>
                    <div className="pointer-events-none absolute bottom-3 right-3.5 z-20 opacity-90">
                      <SunflowerSVG className="w-8 h-8" />
                    </div>
                    <div className="pointer-events-none absolute bottom-3 left-4 z-20 opacity-75">
                      <SunflowerSVG className="w-5 h-5" />
                    </div>

                    {/* Top-Right Handwritten Postmark Stamp */}
                    <div className="pointer-events-none absolute top-3 right-3.5 z-20 px-2.5 py-1 rounded-lg bg-[#FFFDF7]/80 border border-[#B98552]/40 rotate-2">
                      <p className="font-hand text-sm text-[#784C2C] leading-none">
                        For Shriya 🌻
                      </p>
                    </div>

                    {/* Center Golden Sunflower Wax Seal */}
                    <motion.div
                      animate={
                        envelopePhase === 'opening'
                          ? { scale: 0.75, opacity: 0 }
                          : { scale: [1, 1.06, 1] }
                      }
                      transition={
                        envelopePhase === 'opening'
                          ? { duration: 0.3 }
                          : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 border-2 border-amber-200 shadow-md flex items-center justify-center"
                    >
                      <SunflowerSVG className="w-9 h-9" />
                    </motion.div>

                    {/* Handwritten Envelope Caption */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 text-center px-12">
                      <p className="font-hand text-xl sm:text-2xl text-[#5A3D28] leading-none">
                        Sealed with warmth &amp; sunshine
                      </p>
                    </div>
                  </motion.button>
                </div>

                {/* Primary Open Envelope Button */}
                <motion.button
                  type="button"
                  onClick={handleOpenEnvelope}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <span>Open Your Little Surprise 💌</span>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="opened-envelope-letter"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 max-w-md mx-auto pt-2"
              >
                {/* Opened Sunflower Envelope Pocket Framing the Stationery Card */}
                <div className="relative rounded-3xl bg-gradient-to-b from-[#FDEAB0]/55 to-[#F8DC94]/70 border-2 border-[#B98552]/55 p-3 sm:p-4 shadow-md">
                  {/* Small Corner Sunflowers */}
                  <div className="pointer-events-none absolute -top-4 -left-4 z-20">
                    <SunflowerSVG className="w-10 h-10 drop-shadow-xs" />
                  </div>
                  <div className="pointer-events-none absolute -top-4 -right-4 z-20">
                    <SunflowerSVG className="w-10 h-10 drop-shadow-xs" />
                  </div>

                  {/* Emerging Handwritten Letter Card */}
                  <div className="relative rounded-2xl bg-[#FFFDF8] border border-amber-200/90 px-5 py-6 sm:px-7 sm:py-7 shadow-sm space-y-4">
                    <div className="space-y-1">
                      <p className="font-hand text-2xl sm:text-[26px] text-[#784C2C] leading-snug">
                        A special handwritten note 💌
                      </p>
                      <p className="text-xs sm:text-sm text-[#6B4F3A]">
                        Enter the secret magic word inside to step into your garden.
                      </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-amber-700/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={inputRef}
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your secret password..."
                          autoComplete="off"
                          aria-label="Secret garden password"
                          className="w-full pl-10 pr-4 py-3.5 min-h-[48px] rounded-2xl border border-amber-300 bg-white/95 text-[#4A3525] placeholder-[#9C7F66] text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-xs"
                        />
                      </div>

                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-pink-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
                      >
                        {submitting
                          ? 'Opening the Gate...'
                          : 'Unlock My Little World ♡'}
                      </motion.button>
                    </form>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

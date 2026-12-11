import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, RotateCcw, Sparkles, Utensils } from 'lucide-react';
import { WATERCOLOR_ASSETS } from '../data/defaults';
import { PaniPuriConfig } from '../types/app';
import { audioEngine } from '../services/audio';
import { ConfettiBurst } from './AmbientGarden';

type GameStep =
  | 'PICK_PURI'
  | 'CRACK_HOLE'
  | 'ADD_FILLING'
  | 'CHOOSE_PANI'
  | 'ADD_TOPPINGS'
  | 'SERVE_PLATE'
  | 'VICTORY';

interface PaniPuriGameSectionProps {
  config: PaniPuriConfig;
  onContinue: () => void;
}

const STEP_LABELS: Record<Exclude<GameStep, 'VICTORY'>, string> = {
  PICK_PURI: 'Step 1 · Pick a Crispy Puri',
  CRACK_HOLE: 'Step 2 · Tap to Make a Hole',
  ADD_FILLING: 'Step 3 · Add Potato & Chickpeas',
  CHOOSE_PANI: 'Step 4 · Dip in Your Favourite Pani',
  ADD_TOPPINGS: 'Step 5 · Sprinkle Toppings',
  SERVE_PLATE: 'Step 6 · Serve the Pani Puri!',
};

export function PaniPuriGameSection({
  config,
  onContinue,
}: PaniPuriGameSectionProps) {
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [step, setStep] = useState<GameStep>('PICK_PURI');

  const [puriPicked, setPuriPicked] = useState(false);
  const [crackTaps, setCrackTaps] = useState(0);
  const [selectedFilling, setSelectedFilling] = useState<string | null>(null);
  const [selectedPani, setSelectedPani] = useState<string | null>(null);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [servedCount, setServedCount] = useState(0);
  const [reactionText, setReactionText] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const bgToneClass =
    config.bgTone === 'pastel-pink'
      ? 'bg-pink-50/90 border-pink-200'
      : config.bgTone === 'sage-garden'
        ? 'bg-emerald-50/85 border-emerald-200'
        : 'bg-[#FFFDF7]/95 border-amber-200';

  const currentPaniObj = config.panis.find((p) => p.id === selectedPani);

  const handlePickPuri = () => {
    audioEngine.playClick();
    setPuriPicked(true);
    setCrackTaps(0);
    setStep('CRACK_HOLE');
  };

  const handleTapCrack = () => {
    audioEngine.playCrunch();
    const nextTaps = crackTaps + 1;
    setCrackTaps(nextTaps);
    if (nextTaps >= 3) {
      window.setTimeout(() => {
        setStep('ADD_FILLING');
      }, 280);
    }
  };

  const handleChooseFilling = (id: string) => {
    audioEngine.playClick();
    setSelectedFilling(id);
    setStep('CHOOSE_PANI');
  };

  const handleChoosePani = (id: string) => {
    audioEngine.playSplash();
    setSelectedPani(id);
    setStep('ADD_TOPPINGS');
  };

  const toggleTopping = (id: string) => {
    audioEngine.playClick();
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleServe = () => {
    const bonus =
      selectedToppings.length * 15 +
      (selectedFilling === 'both' ? 25 : 15) +
      (config.difficulty === 'speedy' ? 30 : 20);
    const roundPoints = 50 + bonus;
    setScore((s) => s + roundPoints);
    setServedCount((c) => c + 1);
    const reaction =
      config.reactions[(round - 1) % Math.max(1, config.reactions.length)] ||
      'Yummmmm!';
    setReactionText(reaction);
    audioEngine.playSparkle();
    setStep('SERVE_PLATE');
  };

  const handleNextRound = () => {
    audioEngine.playClick();
    if (round >= config.roundsTotal) {
      setCelebrating(true);
      audioEngine.playCelebration();
      setStep('VICTORY');
    } else {
      setRound((r) => r + 1);
      setPuriPicked(false);
      setCrackTaps(0);
      setSelectedFilling(null);
      setSelectedPani(null);
      setSelectedToppings([]);
      setReactionText(null);
      setStep('PICK_PURI');
    }
  };

  const handlePlayAgain = () => {
    audioEngine.playClick();
    setRound(1);
    setScore(0);
    setServedCount(0);
    setPuriPicked(false);
    setCrackTaps(0);
    setSelectedFilling(null);
    setSelectedPani(null);
    setSelectedToppings([]);
    setReactionText(null);
    setCelebrating(false);
    setStep('PICK_PURI');
  };

  return (
    <section className="min-h-[calc(100vh-4rem)] py-8 sm:py-10 px-4">
      <ConfettiBurst active={celebrating} />

      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-6">
          <p className="font-hand text-2xl text-amber-700">
            Street-Food Mini Game
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {config.gameTitle}
          </h2>
        </div>

        <div className={`scrapbook-card rounded-[2rem] border p-5 sm:p-8 ${bgToneClass}`}>
          {/* Unobtrusive Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-amber-900/10">
            <div className="flex items-center gap-4 text-sm font-semibold text-[#5A4231]">
              <span className="tabular-nums">
                Plate {Math.min(round, config.roundsTotal)} / {config.roundsTotal}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-amber-800">Score: {score}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Served: {servedCount}</span>
            </div>

            <button
              type="button"
              onClick={handlePlayAgain}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl text-xs font-semibold text-[#6B4F3A] hover:bg-amber-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          </div>

          {step === 'VICTORY' ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-8 text-center space-y-6"
            >
              <div className="mx-auto w-56 h-44 rounded-3xl overflow-hidden border-2 border-amber-200 shadow-md">
                <img
                  src={WATERCOLOR_ASSETS.paniPuriStall}
                  alt="Watercolor street-food pani puri stall"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-amber-800 tabular-nums mb-1">
                  Final Score: {score} pts · {servedCount} Plates Served
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
                  {config.completionMessage}
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-amber-100 hover:bg-amber-200 text-[#4A3525] font-semibold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    onContinue();
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3 min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 text-[#3B2314] font-bold text-sm shadow-md cursor-pointer"
                >
                  <span>Next Surprise ♡</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Stall & Live Puri Assembly Stage */}
              <div className="lg:col-span-6 space-y-4">
                <div className="relative rounded-2xl overflow-hidden border border-amber-200/80 bg-[#FFFBF0] h-44 sm:h-52">
                  <img
                    src={WATERCOLOR_ASSETS.paniPuriStall}
                    alt="Watercolor pani puri stall"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-90"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3B2314]/70 to-transparent px-4 py-2.5 text-xs text-amber-50 font-medium">
                    Fresh handmade puris, chilled mint water & tangy spices
                  </div>
                </div>

                {/* Live Interactive Puri Plate Canvas */}
                <div className="rounded-3xl bg-[#FFFBF0] border border-amber-200 p-6 flex flex-col items-center justify-center min-h-[220px] relative">
                  <p className="text-xs font-semibold text-amber-800 mb-3">
                    {STEP_LABELS[step]}
                  </p>

                  {!puriPicked ? (
                    <div className="text-center text-sm text-[#7A5E47]">
                      Pick a crisp golden puri from the basket to begin!
                    </div>
                  ) : (
                    <motion.div
                      key={`${round}-${crackTaps}-${selectedFilling}-${selectedPani}-${selectedToppings.length}-${step}`}
                      initial={{ scale: 0.92 }}
                      animate={{ scale: 1 }}
                      onClick={step === 'CRACK_HOLE' ? handleTapCrack : undefined}
                      className={`relative flex items-center justify-center ${
                        step === 'CRACK_HOLE' ? 'cursor-pointer' : ''
                      }`}
                    >
                      {/* Serving Plate */}
                      <div className="w-48 h-48 rounded-full bg-gradient-to-br from-amber-50 to-amber-100 border-4 border-amber-300/80 shadow-inner flex items-center justify-center relative">
                        {/* Crispy Puri Shell */}
                        <div className="w-32 h-28 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 border-2 border-amber-700/40 shadow-md flex items-center justify-center relative">
                          {/* Cracked Hole */}
                          {(crackTaps > 0 || step !== 'CRACK_HOLE') && (
                            <motion.div
                              initial={{ scale: 0.4 }}
                              animate={{ scale: crackTaps >= 3 || step !== 'CRACK_HOLE' ? 1 : 0.65 }}
                              className="w-16 h-14 rounded-full bg-[#78350F] border-2 border-amber-200/60 overflow-hidden relative flex items-center justify-center"
                            >
                              {/* Filling layer */}
                              {selectedFilling && (
                                <div className="absolute inset-x-1 bottom-1 h-7 rounded-b-full bg-amber-200 flex items-center justify-around px-1">
                                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                                  <span className="w-2 h-2 rounded-full bg-yellow-500" />
                                  <span className="w-2.5 h-2.5 rounded-full bg-amber-700" />
                                </div>
                              )}

                              {/* Pani liquid layer */}
                              {currentPaniObj && (
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: '72%' }}
                                  className="absolute inset-x-0 bottom-0 opacity-80"
                                  style={{ backgroundColor: currentPaniObj.color }}
                                />
                              )}

                              {/* Toppings specks */}
                              {selectedToppings.length > 0 && (
                                <div className="relative z-10 flex flex-wrap gap-1 justify-center">
                                  {selectedToppings.map((tId) => {
                                    const top = config.toppings.find((x) => x.id === tId);
                                    return (
                                      <span
                                        key={tId}
                                        className="w-2.5 h-1.5 rounded-full border border-white/50"
                                        style={{ backgroundColor: top?.color || '#FACC15' }}
                                      />
                                    );
                                  })}
                                </div>
                              )}
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {reactionText && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 font-hand text-2xl font-bold text-pink-700"
                    >
                      {reactionText}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Right Interactive Action Panel */}
              <div className="lg:col-span-6 space-y-5">
                <AnimatePresence mode="wait">
                  {step === 'PICK_PURI' && (
                    <motion.div
                      key="pick"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <h3 className="font-display text-2xl font-bold text-[#4A3525]">
                        Step 1: Pick a Crispy Puri
                      </h3>
                      <p className="text-sm text-[#6B4F3A]">
                        Choose the golden, puffiest puri from the basket.
                      </p>
                      <div className="grid grid-cols-3 gap-3">
                        {[1, 2, 3].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={handlePickPuri}
                            className="p-4 rounded-2xl bg-amber-100/80 hover:bg-amber-200 border border-amber-300 flex flex-col items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
                          >
                            <span className="w-12 h-10 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border border-amber-700/30 shadow-sm" />
                            <span className="text-xs font-semibold text-[#4A3525]">
                              Puri #{n}
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {step === 'CRACK_HOLE' && (
                    <motion.div
                      key="crack"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <h3 className="font-display text-2xl font-bold text-[#4A3525]">
                        Step 2: Crack the Top!
                      </h3>
                      <p className="text-sm text-[#6B4F3A]">
                        Tap the button (or the puri) 3 times to make a neat opening.
                      </p>
                      <button
                        type="button"
                        onClick={handleTapCrack}
                        className="w-full py-4 min-h-[52px] rounded-2xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] font-bold text-base shadow-sm cursor-pointer"
                      >
                        Tap to Crack! ({crackTaps} / 3)
                      </button>
                    </motion.div>
                  )}

                  {step === 'ADD_FILLING' && (
                    <motion.div
                      key="filling"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <h3 className="font-display text-2xl font-bold text-[#4A3525]">
                        Step 3: Spoon In the Filling
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {config.fillings.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => handleChooseFilling(f.id)}
                            className="p-4 min-h-[48px] rounded-2xl bg-white hover:bg-amber-50 border border-amber-200 flex items-center justify-between text-left cursor-pointer"
                          >
                            <span className="font-semibold text-sm text-[#4A3525]">
                              {f.label}
                            </span>
                            <span
                              className="w-5 h-5 rounded-full border border-amber-800/20"
                              style={{ backgroundColor: f.color }}
                            />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {step === 'CHOOSE_PANI' && (
                    <motion.div
                      key="pani"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <h3 className="font-display text-2xl font-bold text-[#4A3525]">
                        Step 4: Choose Your Pani
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {config.panis.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleChoosePani(p.id)}
                            className="p-4 rounded-2xl bg-white hover:bg-emerald-50 border border-amber-200 text-left space-y-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-[#4A3525]">
                                {p.label}
                              </span>
                              <span
                                className="w-4 h-4 rounded-full"
                                style={{ backgroundColor: p.color }}
                              />
                            </div>
                            <p className="text-xs text-[#6B4F3A]">{p.desc}</p>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {step === 'ADD_TOPPINGS' && (
                    <motion.div
                      key="toppings"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <h3 className="font-display text-2xl font-bold text-[#4A3525]">
                        Step 5: Add Toppings
                      </h3>
                      <p className="text-sm text-[#6B4F3A]">
                        Select as many toppings as you like, then serve!
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {config.toppings.map((t) => {
                          const active = selectedToppings.includes(t.id);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => toggleTopping(t.id)}
                              className={`p-3 min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                                active
                                  ? 'bg-amber-300 border-amber-500 text-[#3B2314]'
                                  : 'bg-white border-amber-200 text-[#5A4231]'
                              }`}
                            >
                              <span>{t.label}</span>
                              <span
                                className="w-3.5 h-3.5 rounded-full"
                                style={{ backgroundColor: t.color }}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={handleServe}
                        className="w-full py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-pink-400 text-[#3B2314] font-bold text-base shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Utensils className="w-4 h-4" />
                        <span>Serve the Pani Puri!</span>
                      </button>
                    </motion.div>
                  )}

                  {step === 'SERVE_PLATE' && (
                    <motion.div
                      key="serve"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4 text-center sm:text-left"
                    >
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-700">
                        <Sparkles className="w-4 h-4" />
                        <span>Plated Fresh!</span>
                      </div>
                      <h3 className="font-display text-3xl font-bold text-[#4A3525]">
                        {reactionText}
                      </h3>
                      <p className="text-sm text-[#6B4F3A]">
                        Crispy shell, chilled pani, and just the right crunch.
                      </p>
                      <button
                        type="button"
                        onClick={handleNextRound}
                        className="w-full sm:w-auto px-7 py-3.5 min-h-[48px] rounded-2xl bg-[#4A3525] text-[#FFFBF0] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>
                          {round >= config.roundsTotal
                            ? 'See Final Crown'
                            : 'Make Next Plate'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

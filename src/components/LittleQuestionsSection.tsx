import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { PersonalizationConfig, QuestionItem } from '../types/app';
import { SunflowerSVG } from './AmbientGarden';

interface LittleQuestionsSectionProps {
  personalization: PersonalizationConfig;
  onContinue: () => void;
  onClickSound: () => void;
}

export function LittleQuestionsSection({
  personalization,
  onContinue,
  onClickSound,
}: LittleQuestionsSectionProps) {
  const questions: QuestionItem[] = personalization.questions;
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [revealedCompliment, setRevealedCompliment] = useState(false);

  const currentQuestion = questions[stepIndex];
  const chosenOption = currentQuestion?.options.find((o) => o.id === selectedOptionId);
  const isLast = stepIndex >= questions.length - 1;

  const handleChoose = (optionId: string) => {
    onClickSound();
    setSelectedOptionId(optionId);
    if (currentQuestion?.isRevealCompliment) {
      setRevealedCompliment(true);
    }
  };

  const handleNext = () => {
    onClickSound();
    if (isLast) {
      onContinue();
    } else {
      setStepIndex((i) => i + 1);
      setSelectedOptionId(null);
      setRevealedCompliment(false);
    }
  };

  const handleReplayQuestions = () => {
    onClickSound();
    setStepIndex(0);
    setSelectedOptionId(null);
    setRevealedCompliment(false);
  };

  if (!currentQuestion) {
    return null;
  }

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <p className="text-xs font-semibold tracking-wide text-amber-800/80 mb-1">
            Question {stepIndex + 1} of {questions.length}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {personalization.questionsHeading}
          </h2>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28 }}
            className="scrapbook-card rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200/80 p-6 sm:p-10"
          >
            <div className="flex items-center justify-center mb-5">
              <SunflowerSVG className="w-10 h-10" />
            </div>

            <h3
              className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525] text-center mb-7 leading-snug"
              style={{ textWrap: 'balance' }}
            >
              {currentQuestion.prompt}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const colSpan =
                  currentQuestion.options.length === 1 ? 'sm:col-span-3' : '';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt.id)}
                    className={`${colSpan} min-h-[48px] px-4 py-3 rounded-2xl border text-sm sm:text-base font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-[#3B2314] border-amber-500 shadow-sm scale-[1.02]'
                        : 'bg-amber-50/80 hover:bg-pink-50 text-[#5A4231] border-amber-200 hover:border-pink-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {(chosenOption || revealedCompliment) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-gradient-to-br from-pink-50 via-[#FFFBF0] to-amber-50 border border-pink-200/80 p-5 sm:p-6 text-center"
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-700 mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {currentQuestion.isRevealCompliment
                        ? 'Just for you'
                        : 'Little note'}
                    </span>
                  </div>

                  <p className="font-hand text-2xl sm:text-3xl text-[#4A3525] leading-snug">
                    {currentQuestion.isRevealCompliment
                      ? personalization.specialComplimentReveal
                      : chosenOption?.response}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#4A3525] text-[#FFFBF0] text-sm font-semibold hover:bg-[#3A281B] transition-colors cursor-pointer"
                    >
                      <span>{isLast ? "Let's Make Pani Puri!" : 'Next Question'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {stepIndex > 0 && (
                      <button
                        type="button"
                        onClick={handleReplayQuestions}
                        className="inline-flex items-center gap-1.5 px-4 py-3 min-h-[44px] rounded-xl text-xs font-semibold text-[#6B4F3A] hover:bg-amber-100/70 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Ask Again</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

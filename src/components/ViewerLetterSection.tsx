import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Download, Mail, Printer, RotateCcw } from 'lucide-react';
import {
  EnvelopeDesign,
  LetterBorderStyle,
  LetterData,
  LetterFontFamily,
  PaperStyle,
} from '../types/app';
import { getMediaUrl } from '../services/api';
import { audioEngine } from '../services/audio';
import {
  exportLetterAsPng,
  getCleanLetterLength,
  renderLetterBody,
} from '../utils/letterFormatting';
import { ConfettiBurst } from './AmbientGarden';
import { EnvelopePreviewCard } from './LetterStudioSection';

interface ViewerLetterSectionProps {
  heading: string;
  subheading: string;
  letter: LetterData;
  envelope: EnvelopeDesign;
  onContinue: () => void;
}

const PAPER_BG_MAP: Record<PaperStyle, string> = {
  'vintage-cream': '#FAF3E3',
  'soft-pink': '#FFF0F5',
  'butter-yellow': '#FEF9C3',
  'white-floral': '#FFFFFF',
  lavender: '#F3EEFF',
  sunflower: '#FEF7D6',
  'vintage-handwritten': '#F8EFE0',
};

const DECOR_SYMBOLS: Record<string, string> = {
  sunflower: '🌻',
  rose: '🌹',
  heart: '♡',
  butterfly: '🦋',
  star: '✨',
  cat: '🐱',
  pearls: '🤍',
  flowers: '🌸',
};

const FONT_CLASS_MAP: Record<LetterFontFamily, string> = {
  hand: 'font-hand',
  serif: 'font-letter-serif',
  script: 'font-script',
  display: 'font-display',
  body: 'font-body',
};

const FONT_CANVAS_MAP: Record<LetterFontFamily, string> = {
  hand: "'Caveat', cursive",
  serif: "'Lora', Georgia, serif",
  script: "'Dancing Script', cursive",
  display: "'Playfair Display', Georgia, serif",
  body: "'Quicksand', sans-serif",
};

const BORDER_CLASS_MAP: Record<LetterBorderStyle, string> = {
  none: 'border border-amber-200/70',
  'gold-double': 'border-4 border-double border-amber-500/70',
  'floral-vine': 'border-2 border-amber-400/80 ring-4 ring-amber-100/80',
  'dashed-vintage': 'border-2 border-dashed border-amber-800/40',
  'scalloped-pink': 'border-4 border-pink-300/80 ring-2 ring-pink-100',
};

export function ViewerLetterSection({
  heading,
  subheading,
  letter,
  envelope,
  onContinue,
}: ViewerLetterSectionProps) {
  const [stage, setStage] = useState<'sealed' | 'opening' | 'opened'>('sealed');
  const [typedChars, setTypedChars] = useState(0);
  const [showHiddenPs, setShowHiddenPs] = useState(false);

  const attachedPhotoUrl = getMediaUrl(letter.photoAssetId);
  const customEnvArtUrl = getMediaUrl(envelope.customArtworkAssetId);
  const paperBg = PAPER_BG_MAP[letter.paperStyle] || '#FEF7D6';
  const totalCleanLength = getCleanLetterLength(letter.body);

  useEffect(() => {
    if (stage !== 'opened') return;
    setTypedChars(0);
    if (totalCleanLength === 0) return;

    const timer = window.setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= totalCleanLength) {
          window.clearInterval(timer);
          return totalCleanLength;
        }
        return prev + 6;
      });
    }, 16);

    return () => window.clearInterval(timer);
  }, [stage, totalCleanLength]);

  const handleOpenLetter = () => {
    audioEngine.playCelebration();
    setShowHiddenPs(false);
    setStage('opening');
    window.setTimeout(() => {
      setStage('opened');
    }, 850);
  };

  const handleDownloadPNG = async () => {
    audioEngine.playClick();
    await exportLetterAsPng({
      title: letter.title,
      heading: letter.heading,
      body: letter.body,
      signature: letter.signature,
      date: letter.date,
      paperBg,
      paperStyle: letter.paperStyle,
      borderColor: envelope.borderColor,
      borderStyle: letter.borderStyle,
      fontCss: FONT_CANVAS_MAP[letter.fontFamily],
      fontSize: letter.fontSize,
      textColor: letter.textColor,
      textAlign: letter.textAlign,
      decorSymbols: letter.decorations.map((id) => DECOR_SYMBOLS[id] || ''),
      attachedPhotoUrl,
    });
  };

  const fontSizeClass =
    letter.fontSize === 'lg'
      ? 'text-base sm:text-xl'
      : letter.fontSize === 'sm'
        ? 'text-sm sm:text-base'
        : 'text-[15px] sm:text-[17px]';

  const sheetBackgroundImage =
    letter.paperStyle === 'vintage-handwritten'
      ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(180,120,60,0.14) 32px)'
      : letter.paperStyle === 'sunflower' || letter.paperStyle === 'butter-yellow'
        ? 'linear-gradient(170deg, #FFFDF6 0%, #FEF8DC 55%, #FEF3C7 100%)'
        : undefined;

  return (
    <section className="min-h-[calc(100vh-4rem)] py-10 px-4 flex items-center justify-center">
      <ConfettiBurst active={stage === 'opened'} />

      <div className="w-full max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <p className="font-hand text-2xl text-pink-700 mb-1">
            Sealed With Warmth
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-[#6B4F3A] mt-1">{subheading}</p>
        </div>

        <AnimatePresence mode="wait">
          {stage !== 'opened' ? (
            <motion.div
              key={stage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="scrapbook-card rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200 p-7 sm:p-12 text-center space-y-6"
            >
              <div className="max-w-xs mx-auto pointer-events-none">
                <EnvelopePreviewCard
                  envelope={envelope}
                  selected
                  opened={stage === 'opening'}
                  customArtUrl={customEnvArtUrl}
                />
              </div>

              {stage === 'sealed' ? (
                <div className="space-y-4">
                  <h3 className="font-display text-3xl font-bold text-[#4A3525]">
                    Your little letter is ready!
                  </h3>
                  <button
                    type="button"
                    onClick={handleOpenLetter}
                    className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-400 to-amber-400 text-[#3B2314] font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Open the Letter</span>
                  </button>
                </div>
              ) : (
                <p className="font-hand text-3xl text-pink-700">
                  Unfolding your keepsake...
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="opened"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="scrapbook-card rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200 p-4 sm:p-8 md:p-10 space-y-6"
            >
              <div
                id="printable-letter-sheet"
                className={`relative rounded-2xl p-5 sm:p-10 md:p-12 shadow-md ${BORDER_CLASS_MAP[letter.borderStyle]} ${FONT_CLASS_MAP[letter.fontFamily]}`}
                style={{
                  backgroundColor: paperBg,
                  color: letter.textColor,
                  textAlign: letter.textAlign,
                  backgroundImage: sheetBackgroundImage,
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-5 text-xs opacity-80">
                  <div className="flex gap-1.5 text-base">
                    {letter.decorations.map((id) => (
                      <span key={id}>{DECOR_SYMBOLS[id]}</span>
                    ))}
                  </div>
                  <span className="font-body text-amber-900/75">{letter.date}</span>
                </div>

                <h3
                  className="font-display text-2xl sm:text-3xl font-bold mb-6 text-[#4A3525] leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  {letter.heading}
                </h3>

                <div className={`space-y-4 ${fontSizeClass} leading-[1.82]`}>
                  {renderLetterBody({
                    body: letter.body,
                    visibleCleanChars: typedChars,
                    showCursor: typedChars < totalCleanLength,
                    boldClassName: 'font-bold text-[#3B2314]',
                  })}
                </div>

                {typedChars < totalCleanLength && (
                  <button
                    type="button"
                    onClick={() => setTypedChars(totalCleanLength)}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100/90 hover:bg-amber-200/80 text-xs font-body font-semibold text-amber-900 transition-colors cursor-pointer"
                  >
                    Reveal Full Letter
                  </button>
                )}

                {attachedPhotoUrl && (
                  <div className="my-6 inline-block p-2 bg-white rounded-xl shadow-sm border border-amber-200">
                    <img
                      src={attachedPhotoUrl}
                      alt="Attached keepsake"
                      referrerPolicy="no-referrer"
                      className="w-48 h-36 object-cover rounded-lg"
                    />
                  </div>
                )}

                <div className="mt-8 pt-5 border-t border-amber-900/10">
                  <p className="font-hand text-2xl sm:text-3xl font-bold text-[#7C2D12] leading-snug">
                    {letter.signature}
                  </p>
                </div>

                {letter.hiddenMessage && (
                  <div className="mt-5 pt-4 border-t border-amber-900/10 font-body">
                    {!showHiddenPs ? (
                      <button
                        type="button"
                        onClick={() => setShowHiddenPs(true)}
                        className="text-xs font-semibold text-pink-700 hover:underline cursor-pointer"
                      >
                        Psst... click to reveal a hidden P.S. note ♡
                      </button>
                    ) : (
                      <p className="text-sm italic text-pink-800">
                        {letter.hiddenMessage}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPNG}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-100 hover:bg-amber-200 text-[#4A3525] text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      window.print();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-900 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Save as PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setStage('sealed');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Envelope</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    onContinue();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#4A3525] text-[#FFFBF0] text-sm font-semibold cursor-pointer"
                >
                  <span>See Your Birthday Cake</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

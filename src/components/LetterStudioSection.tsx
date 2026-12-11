import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Download,
  Eye,
  FileText,
  ImagePlus,
  Mail,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  EnvelopeDesign,
  LetterBorderStyle,
  LetterData,
  LetterFontFamily,
  LetterTemplate,
  PaperStyle,
} from '../types/app';
import { readFileAsDataUrl, saveMediaAsset } from '../services/storage';
import { getMediaUrl } from '../services/api';
import { audioEngine } from '../services/audio';
import {
  exportLetterAsPng,
  getCleanLetterLength,
  renderLetterBody,
} from '../utils/letterFormatting';
import { ConfettiBurst, SunflowerSVG } from './AmbientGarden';

interface LetterStudioSectionProps {
  heading: string;
  subheading: string;
  envelopes: EnvelopeDesign[];
  templates: LetterTemplate[];
  savedLetters: LetterData[];
  activeLetterId: string;
  mediaMap: Record<string, string>;
  onMediaUpdate: (id: string, dataUrl: string | null) => void;
  onUploadMedia?: (dataUrl: string, suggestedId?: string) => Promise<string | null>;
  onSaveLetters: (letters: LetterData[], activeId: string) => void;
  onContinue: () => void;
}

const PAPER_STYLES: { id: PaperStyle; label: string; bg: string; pattern?: string }[] = [
  { id: 'vintage-cream', label: 'Vintage Cream', bg: '#FAF3E3' },
  { id: 'soft-pink', label: 'Soft Pink', bg: '#FFF0F5' },
  { id: 'butter-yellow', label: 'Butter Yellow', bg: '#FEF9C3' },
  { id: 'white-floral', label: 'White Floral', bg: '#FFFFFF' },
  { id: 'lavender', label: 'Lavender', bg: '#F3EEFF' },
  { id: 'sunflower', label: 'Sunflower Paper', bg: '#FEF3C7' },
  { id: 'vintage-handwritten', label: 'Lined Keepsake', bg: '#F8EFE0' },
];

const DECOR_OPTIONS = [
  { id: 'sunflower', label: 'Sunflowers', symbol: '🌻' },
  { id: 'rose', label: 'Roses', symbol: '🌹' },
  { id: 'heart', label: 'Hearts', symbol: '♡' },
  { id: 'butterfly', label: 'Butterflies', symbol: '🦋' },
  { id: 'star', label: 'Stars', symbol: '✨' },
  { id: 'cat', label: 'Little Cats', symbol: '🐱' },
  { id: 'pearls', label: 'Pearls', symbol: '🤍' },
  { id: 'flowers', label: 'Tiny Flowers', symbol: '🌸' },
];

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

function renderSealSymbol(sym: EnvelopeDesign['waxSealSymbol']) {
  switch (sym) {
    case 'sunflower':
      return '🌻';
    case 'heart':
      return '♥';
    case 'butterfly':
      return '🦋';
    case 'paw':
      return '🐾';
    case 'rose':
      return '❀';
    case 'crown':
      return '♛';
    default:
      return '✦';
  }
}

export function EnvelopePreviewCard({
  envelope,
  selected,
  onSelect,
  customArtUrl,
  opened = false,
}: {
  envelope: EnvelopeDesign;
  selected?: boolean;
  onSelect?: () => void;
  customArtUrl?: string | null;
  opened?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full text-left rounded-2xl p-3 transition-all cursor-pointer border ${
        selected
          ? 'border-amber-500 ring-2 ring-amber-300 bg-white shadow-md'
          : 'border-amber-200/70 bg-white/80 hover:border-pink-300'
      }`}
    >
      <div
        className="relative h-28 rounded-xl overflow-hidden border flex flex-col justify-between p-2.5"
        style={{
          backgroundColor: envelope.bgColor,
          borderColor: envelope.borderColor,
          backgroundImage: customArtUrl
            ? `url(${customArtUrl})`
            : envelope.pattern === 'gingham'
              ? 'linear-gradient(90deg, rgba(244,114,182,0.14) 50%, transparent 50%), linear-gradient(rgba(244,114,182,0.14) 50%, transparent 50%)'
              : undefined,
          backgroundSize: customArtUrl ? 'cover' : '16px 16px',
          backgroundPosition: 'center',
        }}
      >
        {/* Envelope Flap */}
        <motion.div
          animate={{ rotateX: opened ? 160 : 0 }}
          transition={{ duration: 0.55 }}
          style={{
            backgroundColor: envelope.flapColor,
            transformOrigin: 'top center',
            clipPath: 'polygon(0 0, 100% 0, 50% 62%)',
          }}
          className="absolute inset-x-0 top-0 h-20 opacity-95 border-b border-black/10"
        />

        {/* Wax Seal */}
        <div
          className="relative z-10 mx-auto mt-7 w-9 h-9 rounded-full flex items-center justify-center text-white text-sm shadow-md border border-white/40"
          style={{ backgroundColor: envelope.waxSealColor }}
        >
          {renderSealSymbol(envelope.waxSealSymbol)}
        </div>

        <div className="relative z-10 text-[10px] font-medium opacity-75 truncate text-center text-[#4A3525]">
          {envelope.accentText}
        </div>
      </div>

      <div className="mt-2 px-0.5">
        <p className="font-semibold text-xs text-[#4A3525] truncate">
          {envelope.name}
        </p>
        <p className="text-[11px] text-[#7A5E47] truncate">{envelope.subtitle}</p>
      </div>
    </button>
  );
}

export function LetterStudioSection({
  heading,
  subheading,
  envelopes,
  templates,
  savedLetters,
  activeLetterId,
  mediaMap,
  onMediaUpdate,
  onUploadMedia,
  onSaveLetters,
  onContinue,
}: LetterStudioSectionProps) {
  const initialLetter =
    savedLetters.find((l) => l.id === activeLetterId) || savedLetters[0];

  const [draft, setDraft] = useState<LetterData>(initialLetter);
  const [studioTab, setStudioTab] = useState<'write' | 'envelopes' | 'saved'>('write');
  const [ceremonyStage, setCeremonyStage] = useState<
    'editing' | 'sealing' | 'sealed' | 'opening' | 'opened'
  >('editing');
  const [typedChars, setTypedChars] = useState(0);
  const [showHiddenPs, setShowHiddenPs] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const found = savedLetters.find((l) => l.id === activeLetterId);
    if (found) setDraft(found);
  }, [activeLetterId, savedLetters]);

  const totalCleanLength = getCleanLetterLength(draft.body);

  // Typing animation when letter opens
  useEffect(() => {
    if (ceremonyStage !== 'opened') return;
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
  }, [ceremonyStage, totalCleanLength]);

  const activeEnvelope =
    envelopes.find((e) => e.id === draft.envelopeId) || envelopes[0];
  const activePaper =
    PAPER_STYLES.find((p) => p.id === draft.paperStyle) || PAPER_STYLES[0];
  const attachedPhotoUrl = draft.photoAssetId
    ? mediaMap[draft.photoAssetId] || getMediaUrl(draft.photoAssetId)
    : null;

  const persistDraft = (updated: LetterData, toastMsg = 'Letter saved!') => {
    const exists = savedLetters.some((l) => l.id === updated.id);
    const nextList = exists
      ? savedLetters.map((l) => (l.id === updated.id ? updated : l))
      : [...savedLetters, updated];
    onSaveLetters(nextList, updated.id);
    setSaveToast(toastMsg);
    window.setTimeout(() => setSaveToast(null), 2200);
  };

  const handleApplyTemplate = (tpl: LetterTemplate) => {
    audioEngine.playClick();
    const updated: LetterData = {
      ...draft,
      heading: tpl.heading,
      body: tpl.body,
      signature: tpl.signature,
      paperStyle: tpl.paperStyle,
      updatedAt: Date.now(),
    };
    setDraft(updated);
    persistDraft(updated, `Applied "${tpl.name}"`);
  };

  const handleCreateNewLetter = () => {
    audioEngine.playClick();
    const newLetter: LetterData = {
      ...draft,
      id: `letter-${Date.now()}`,
      title: `New Letter #${savedLetters.length + 1}`,
      heading: 'Dear Cutie,',
      body: 'Write something heartfelt here...',
      updatedAt: Date.now(),
    };
    setDraft(newLetter);
    onSaveLetters([...savedLetters, newLetter], newLetter.id);
    setCeremonyStage('editing');
  };

  const handleDeleteSavedLetter = (id: string) => {
    if (savedLetters.length <= 1) return;
    audioEngine.playClick();
    const remaining = savedLetters.filter((l) => l.id !== id);
    const nextActive = remaining[0];
    setDraft(nextActive);
    onSaveLetters(remaining, nextActive.id);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    const suggestedId = `letter-photo-${Date.now()}`;
    let finalId = suggestedId;
    if (onUploadMedia) {
      const uploadedId = await onUploadMedia(dataUrl, suggestedId);
      if (!uploadedId) return;
      finalId = uploadedId;
    } else {
      await saveMediaAsset(suggestedId, dataUrl);
    }
    onMediaUpdate(finalId, dataUrl);
    setDraft((prev) => ({ ...prev, photoAssetId: finalId }));
    e.target.value = '';
  };

  const toggleDecor = (id: string) => {
    audioEngine.playClick();
    setDraft((prev) => ({
      ...prev,
      decorations: prev.decorations.includes(id)
        ? prev.decorations.filter((d) => d !== id)
        : [...prev.decorations, id],
    }));
  };

  const handleSealLetter = () => {
    audioEngine.playSparkle();
    persistDraft(draft, 'Letter sealed into envelope!');
    setCeremonyStage('sealing');
    window.setTimeout(() => {
      setCeremonyStage('sealed');
    }, 1100);
  };

  const handleOpenLetter = () => {
    audioEngine.playCelebration();
    setShowHiddenPs(false);
    setCeremonyStage('opening');
    window.setTimeout(() => {
      setCeremonyStage('opened');
    }, 850);
  };

  const handleDownloadPNG = async () => {
    audioEngine.playClick();
    await exportLetterAsPng({
      title: draft.title,
      heading: draft.heading,
      body: draft.body,
      signature: draft.signature,
      date: draft.date,
      paperBg: activePaper.bg,
      paperStyle: draft.paperStyle,
      borderColor: activeEnvelope.borderColor,
      borderStyle: draft.borderStyle,
      fontCss: FONT_CANVAS_MAP[draft.fontFamily],
      fontSize: draft.fontSize,
      textColor: draft.textColor,
      textAlign: draft.textAlign,
      decorSymbols: draft.decorations.map(
        (id) => DECOR_OPTIONS.find((d) => d.id === id)?.symbol || ''
      ),
      attachedPhotoUrl,
    });
  };

  const handleDownloadPDF = () => {
    audioEngine.playClick();
    window.print();
  };

  const fontSizeClass =
    draft.fontSize === 'lg'
      ? 'text-lg sm:text-xl'
      : draft.fontSize === 'sm'
        ? 'text-sm'
        : 'text-base sm:text-lg';

  return (
    <section className="min-h-[calc(100vh-4rem)] py-10 px-4">
      <ConfettiBurst active={ceremonyStage === 'opened'} />

      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <div className="text-center mb-8">
          <p className="font-hand text-2xl text-pink-700 mb-1">
            Vintage Stationery Studio
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A3525]">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-[#6B4F3A] mt-1">{subheading}</p>
        </div>

        {/* Ceremony Overlay View when Sealing / Sealed / Opening / Opened */}
        <AnimatePresence mode="wait">
          {ceremonyStage !== 'editing' ? (
            <motion.div
              key={ceremonyStage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="scrapbook-card rounded-[2rem] bg-[#FFFDF7]/95 border border-amber-200 p-6 sm:p-10 max-w-3xl mx-auto"
            >
              {(ceremonyStage === 'sealing' || ceremonyStage === 'sealed' || ceremonyStage === 'opening') && (
                <div className="py-8 text-center space-y-6">
                  <div className="max-w-xs mx-auto">
                    <EnvelopePreviewCard
                      envelope={activeEnvelope}
                      selected
                      opened={ceremonyStage === 'opening'}
                      customArtUrl={
                        activeEnvelope.customArtworkAssetId
                          ? mediaMap[activeEnvelope.customArtworkAssetId] ||
                            getMediaUrl(activeEnvelope.customArtworkAssetId)
                          : null
                      }
                    />
                  </div>

                  {ceremonyStage === 'sealing' && (
                    <div className="space-y-2">
                      <p className="font-hand text-3xl text-amber-800">
                        Folding paper & pressing the wax seal...
                      </p>
                    </div>
                  )}

                  {ceremonyStage === 'sealed' && (
                    <div className="space-y-4">
                      <h3 className="font-display text-3xl font-bold text-[#4A3525]">
                        Your little letter is ready!
                      </h3>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleOpenLetter}
                          className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-400 to-amber-400 text-[#3B2314] font-bold text-base shadow-md cursor-pointer"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Open the Letter</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCeremonyStage('editing')}
                          className="px-4 py-3 min-h-[44px] rounded-xl border border-amber-200 text-sm font-semibold text-[#5A4231] cursor-pointer"
                        >
                          Back to Studio
                        </button>
                      </div>
                    </div>
                  )}

                  {ceremonyStage === 'opening' && (
                    <p className="font-hand text-3xl text-pink-700">
                      Unfolding your keepsake...
                    </p>
                  )}
                </div>
              )}

              {ceremonyStage === 'opened' && (
                <div className="space-y-6">
                  <div
                    id="printable-letter-sheet"
                    className={`relative rounded-2xl p-6 sm:p-10 shadow-md ${BORDER_CLASS_MAP[draft.borderStyle]} ${FONT_CLASS_MAP[draft.fontFamily]}`}
                    style={{
                      backgroundColor: activePaper.bg,
                      color: draft.textColor,
                      textAlign: draft.textAlign,
                      backgroundImage:
                        draft.paperStyle === 'vintage-handwritten'
                          ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(180,120,60,0.14) 32px)'
                          : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-4 text-xs opacity-75">
                      <div className="flex gap-1.5 text-base">
                        {draft.decorations.map((id) => (
                          <span key={id}>
                            {DECOR_OPTIONS.find((d) => d.id === id)?.symbol}
                          </span>
                        ))}
                      </div>
                      <span>{draft.date}</span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-bold mb-5">
                      {draft.heading}
                    </h3>

                    <div className={`space-y-4 ${fontSizeClass} leading-[1.82]`}>
                      {renderLetterBody({
                        body: draft.body,
                        visibleCleanChars: typedChars,
                        showCursor: typedChars < totalCleanLength,
                        boldClassName: 'font-bold text-[#3B2314]',
                      })}
                    </div>

                    {typedChars < totalCleanLength && (
                      <button
                        type="button"
                        onClick={() => setTypedChars(totalCleanLength)}
                        className="mt-3 text-xs font-sans font-semibold underline text-amber-800 cursor-pointer"
                      >
                        Reveal Full Letter
                      </button>
                    )}

                    {attachedPhotoUrl && (
                      <div className="my-5 inline-block p-2 bg-white rounded-xl shadow-sm border border-amber-200">
                        <img
                          src={attachedPhotoUrl}
                          alt="Attached keepsake"
                          referrerPolicy="no-referrer"
                          className="w-48 h-36 object-cover rounded-lg"
                        />
                      </div>
                    )}

                    <p className="mt-6 font-hand text-2xl font-bold text-[#7C2D12]">
                      {draft.signature}
                    </p>

                    {draft.hiddenMessage && (
                      <div className="mt-6 pt-4 border-t border-amber-900/10 font-body">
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
                            {draft.hiddenMessage}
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
                        onClick={handleDownloadPDF}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-900 text-xs font-semibold cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Save as PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCeremonyStage('editing')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Edit Letter</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onContinue}
                      className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-[#4A3525] text-[#FFFBF0] text-sm font-semibold cursor-pointer"
                    >
                      <span>Bake Birthday Cake</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Editor & Tabs */}
              <div className="lg:col-span-6 scrapbook-card rounded-3xl bg-[#FFFDF7]/95 border border-amber-200 p-5 sm:p-6 space-y-5">
                {/* Segmented Studio Tabs */}
                <div className="flex items-center gap-1 p-1 bg-amber-100/80 rounded-xl">
                  {[
                    { id: 'write', label: 'Write & Style' },
                    { id: 'envelopes', label: `Envelopes (${envelopes.length})` },
                    { id: 'saved', label: `Saved (${savedLetters.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        setStudioTab(tab.id as typeof studioTab);
                      }}
                      className={`flex-1 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        studioTab === tab.id
                          ? 'bg-white text-[#4A3525] shadow-xs'
                          : 'text-[#6B4F3A] hover:text-[#4A3525]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {studioTab === 'envelopes' && (
                  <div className="space-y-3">
                    <p className="text-xs text-[#6B4F3A]">
                      Select any envelope from the collection—each has its own wax seal & pattern.
                    </p>
                    <div className="grid grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
                      {envelopes.map((env) => (
                        <EnvelopePreviewCard
                          key={env.id}
                          envelope={env}
                          selected={draft.envelopeId === env.id}
                          customArtUrl={
                            env.customArtworkAssetId
                              ? mediaMap[env.customArtworkAssetId]
                              : null
                          }
                          onSelect={() => {
                            audioEngine.playClick();
                            setDraft({ ...draft, envelopeId: env.id });
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {studioTab === 'saved' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-[#6B4F3A]">
                        Your saved letters & envelope keepsakes
                      </p>
                      <button
                        type="button"
                        onClick={handleCreateNewLetter}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-amber-400 text-[#3B2314] text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Letter</span>
                      </button>
                    </div>

                    <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
                      {savedLetters.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                            item.id === draft.id
                              ? 'bg-amber-50 border-amber-400'
                              : 'bg-white border-amber-200/70'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              audioEngine.playClick();
                              setDraft(item);
                              onSaveLetters(savedLetters, item.id);
                            }}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <p className="font-semibold text-sm text-[#4A3525] truncate">
                              {item.title || item.heading}
                            </p>
                            <p className="text-xs text-[#7A5E47] truncate">
                              {item.heading} · {item.date}
                            </p>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setDraft(item);
                                setCeremonyStage('sealed');
                              }}
                              title="Preview & Open"
                              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {savedLetters.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSavedLetter(item.id)}
                                title="Delete letter"
                                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {studioTab === 'write' && (
                  <div className="space-y-4">
                    {/* Templates dropdown */}
                    <div>
                      <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                        Ready-Made Editable Templates
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {templates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleApplyTemplate(tpl)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-[#5A4231] cursor-pointer"
                          >
                            {tpl.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Letter Name
                        </label>
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setDraft({ ...draft, title: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Date
                        </label>
                        <input
                          type="text"
                          value={draft.date}
                          onChange={(e) =>
                            setDraft({ ...draft, date: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                        Letter Heading
                      </label>
                      <input
                        type="text"
                        value={draft.heading}
                        onChange={(e) =>
                          setDraft({ ...draft, heading: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                        Main Letter Content
                      </label>
                      <textarea
                        rows={5}
                        value={draft.body}
                        onChange={(e) =>
                          setDraft({ ...draft, body: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Signature
                        </label>
                        <input
                          type="text"
                          value={draft.signature}
                          onChange={(e) =>
                            setDraft({ ...draft, signature: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Hidden P.S. Message
                        </label>
                        <input
                          type="text"
                          value={draft.hiddenMessage}
                          onChange={(e) =>
                            setDraft({ ...draft, hiddenMessage: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                        />
                      </div>
                    </div>

                    {/* Paper & Typography Controls */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Paper Style
                        </label>
                        <select
                          value={draft.paperStyle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              paperStyle: e.target.value as PaperStyle,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-amber-200 bg-white text-xs"
                        >
                          {PAPER_STYLES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Font Style
                        </label>
                        <select
                          value={draft.fontFamily}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              fontFamily: e.target.value as LetterFontFamily,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-amber-200 bg-white text-xs"
                        >
                          <option value="serif">Classic Serif</option>
                          <option value="hand">Handwritten</option>
                          <option value="script">Calligraphy</option>
                          <option value="display">Editorial</option>
                          <option value="body">Rounded Sans</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                          Border
                        </label>
                        <select
                          value={draft.borderStyle}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              borderStyle: e.target.value as LetterBorderStyle,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-amber-200 bg-white text-xs"
                        >
                          <option value="floral-vine">Floral Gold</option>
                          <option value="gold-double">Double Gold</option>
                          <option value="scalloped-pink">Blush Trim</option>
                          <option value="dashed-vintage">Dashed Vintage</option>
                          <option value="none">Clean Minimal</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#6B4F3A]">
                          Size:
                        </span>
                        {(['sm', 'md', 'lg'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setDraft({ ...draft, fontSize: sz })}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              draft.fontSize === sz
                                ? 'bg-amber-400 text-[#3B2314]'
                                : 'bg-white border border-amber-200'
                            }`}
                          >
                            {sz.toUpperCase()}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#6B4F3A]">
                          Align:
                        </span>
                        {(['left', 'center'] as const).map((al) => (
                          <button
                            key={al}
                            type="button"
                            onClick={() => setDraft({ ...draft, textAlign: al })}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              draft.textAlign === al
                                ? 'bg-amber-400 text-[#3B2314]'
                                : 'bg-white border border-amber-200'
                            }`}
                          >
                            {al === 'left' ? 'Left' : 'Center'}
                          </button>
                        ))}
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4F3A]">
                        <span>Ink:</span>
                        <input
                          type="color"
                          value={draft.textColor}
                          onChange={(e) =>
                            setDraft({ ...draft, textColor: e.target.value })
                          }
                          className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                        />
                      </label>
                    </div>

                    {/* Decorative Illustrations */}
                    <div>
                      <span className="block text-xs font-semibold text-[#6B4F3A] mb-1.5">
                        Stationery Stickers
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DECOR_OPTIONS.map((d) => {
                          const active = draft.decorations.includes(d.id);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => toggleDecor(d.id)}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${
                                active
                                  ? 'bg-pink-100 border-pink-300 text-pink-900'
                                  : 'bg-white border-amber-200 text-[#5A4231]'
                              }`}
                            >
                              <span>{d.symbol}</span>
                              <span>{d.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Personal Photo Attachment */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-[#4A3525] cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>
                          {draft.photoAssetId
                            ? 'Change Letter Photo'
                            : 'Attach Personal Photo'}
                        </span>
                      </button>

                      {draft.photoAssetId && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, photoAssetId: undefined })
                          }
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Live Stationery Preview + Actions */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#6B4F3A]">
                    <FileText className="w-4 h-4 text-amber-700" />
                    <span>Live Stationery Preview</span>
                  </div>
                  {saveToast && (
                    <span className="text-xs font-semibold text-emerald-700">
                      {saveToast}
                    </span>
                  )}
                </div>

                {/* Live Envelope Chip */}
                <div className="rounded-2xl bg-white/85 border border-amber-200 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-8 rounded-lg border flex items-center justify-center text-xs shrink-0"
                      style={{
                        backgroundColor: activeEnvelope.bgColor,
                        borderColor: activeEnvelope.borderColor,
                      }}
                    >
                      {renderSealSymbol(activeEnvelope.waxSealSymbol)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#4A3525] truncate">
                        Envelope: {activeEnvelope.name}
                      </p>
                      <p className="text-[11px] text-[#7A5E47] truncate">
                        {activeEnvelope.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudioTab('envelopes')}
                    className="text-xs font-semibold text-amber-800 hover:underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                {/* Live Paper Preview */}
                <div
                  id="printable-letter-sheet"
                  className={`relative rounded-3xl p-6 sm:p-8 shadow-md transition-colors ${BORDER_CLASS_MAP[draft.borderStyle]} ${FONT_CLASS_MAP[draft.fontFamily]}`}
                  style={{
                    backgroundColor: activePaper.bg,
                    color: draft.textColor,
                    textAlign: draft.textAlign,
                    backgroundImage:
                      draft.paperStyle === 'vintage-handwritten'
                        ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(180,120,60,0.14) 32px)'
                        : undefined,
                  }}
                >
                  <div className="flex items-center justify-between mb-4 text-xs opacity-75">
                    <div className="flex items-center gap-1.5 text-base">
                      {draft.decorations.map((id) => (
                        <span key={id}>
                          {DECOR_OPTIONS.find((d) => d.id === id)?.symbol}
                        </span>
                      ))}
                    </div>
                    <span>{draft.date}</span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-bold mb-4">
                    {draft.heading}
                  </h3>

                  <div className={`space-y-3.5 ${fontSizeClass} leading-relaxed`}>
                    {renderLetterBody({
                      body: draft.body,
                      boldClassName: 'font-bold text-[#3B2314]',
                    })}
                  </div>

                  {attachedPhotoUrl && (
                    <div className="my-4 inline-block p-2 bg-white rounded-xl shadow-xs border border-amber-200">
                      <img
                        src={attachedPhotoUrl}
                        alt="Attached memory"
                        referrerPolicy="no-referrer"
                        className="w-40 h-32 object-cover rounded-lg"
                      />
                    </div>
                  )}

                  <p className="mt-6 font-hand text-2xl font-bold text-[#7C2D12]">
                    {draft.signature}
                  </p>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        persistDraft(draft);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-xs font-semibold text-[#4A3525] cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPNG}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-xs font-semibold text-[#4A3525] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPDF}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-xs font-semibold text-[#4A3525] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSealLetter}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-pink-400 text-[#3B2314] font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Seal My Letter ♡</span>
                  </button>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      onContinue();
                    }}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4F3A] hover:text-[#4A3525] cursor-pointer"
                  >
                    <span>Skip ahead to Cake Maker</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

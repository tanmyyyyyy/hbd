import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SectionId } from '../types/app';
import { getMediaUrl, ViewerGardenPayload } from '../services/api';
import { audioEngine } from '../services/audio';
import { AmbientGarden } from './AmbientGarden';
import { TopNav } from './TopNav';
import { OpeningScreen } from './OpeningScreen';
import { HelloCutieSection } from './HelloCutieSection';
import { LittleQuestionsSection } from './LittleQuestionsSection';
import { PaniPuriGameSection } from './PaniPuriGameSection';
import { ViewerLetterSection } from './ViewerLetterSection';
import { ViewerCakeSection } from './ViewerCakeSection';
import { LoveNoteSection } from './LoveNoteSection';
import { FinalRevealSection } from './FinalRevealSection';

interface ViewerGardenAppProps {
  garden: ViewerGardenPayload;
  musicPlaying: boolean;
  onToggleMusic: () => void;
}

export default function ViewerGardenApp({
  garden,
  musicPlaying,
  onToggleMusic,
}: ViewerGardenAppProps) {
  const viewerSections = useMemo(
    () =>
      garden.sections.map((s) =>
        s.id === 'cake' && s.label === 'Cake Maker'
          ? { ...s, label: 'Birthday Cake' }
          : s
      ),
    [garden.sections]
  );

  const enabledSections = useMemo(
    () => viewerSections.filter((s) => s.enabled),
    [viewerSections]
  );

  const [activeSectionId, setActiveSectionId] = useState<SectionId>(
    () => enabledSections[0]?.id || 'opening'
  );

  // Sync audio engine config with server-persisted audio & custom music URL
  useEffect(() => {
    const customMusicUrl = getMediaUrl(garden.audio.customMusicAssetId);
    audioEngine.updateConfig(garden.audio, customMusicUrl);
  }, [garden.audio]);

  // Keep active section valid if sections list changed
  useEffect(() => {
    if (
      enabledSections.length > 0 &&
      !enabledSections.some((s) => s.id === activeSectionId)
    ) {
      setActiveSectionId(enabledSections[0].id);
    }
  }, [enabledSections, activeSectionId]);

  const navigateToSection = useCallback((id: SectionId) => {
    setActiveSectionId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToNextSection = useCallback(() => {
    const idx = enabledSections.findIndex((s) => s.id === activeSectionId);
    const next = enabledSections[idx + 1];
    if (next) {
      navigateToSection(next.id);
    }
  }, [enabledSections, activeSectionId, navigateToSection]);

  const handleReplay = useCallback(() => {
    if (enabledSections[0]) {
      navigateToSection(enabledSections[0].id);
    }
  }, [enabledSections, navigateToSection]);

  const bgColorClass =
    garden.design.bgColorPreset === 'blush-ivory'
      ? 'bg-[#FFF5F7]'
      : garden.design.bgColorPreset === 'lavender-mist'
        ? 'bg-[#F6F3FF]'
        : garden.design.bgColorPreset === 'sage-meadow'
          ? 'bg-[#F3FAF4]'
          : 'bg-[#FFFBF0]';

  const bgPatternClass =
    garden.design.bgPattern === 'pink-gingham'
      ? 'bg-pattern-pink-gingham'
      : garden.design.bgPattern === 'cream-linen'
        ? 'bg-pattern-cream-linen'
        : garden.design.bgPattern === 'watercolor-wash'
          ? 'bg-pattern-watercolor-wash'
          : 'bg-pattern-butter-dots';

  const transitionMotion =
    garden.transitionStyle === 'soft-zoom'
      ? {
          initial: { opacity: 0, scale: 0.97 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 1.02 },
        }
      : garden.transitionStyle === 'storybook-turn'
        ? {
            initial: { opacity: 0, x: 24 },
            animate: { opacity: 1, x: 0 },
            exit: { opacity: 0, x: -24 },
          }
        : {
            initial: { opacity: 0, y: 12 },
            animate: { opacity: 1, y: 0 },
            exit: { opacity: 0, y: -10 },
          };

  const viewerCakeHeading =
    garden.personalization.cakeHeading === "Let's Make Your Birthday Cake!"
      ? 'Your Birthday Cake 🎂'
      : garden.personalization.cakeHeading;

  return (
    <div
      className={`min-h-screen relative flex flex-col transition-colors duration-500 ${bgColorClass} ${bgPatternClass}`}
    >
      <AmbientGarden design={garden.design} />

      <TopNav
        brandTitle="A Little World 🌻"
        sections={viewerSections}
        activeSectionId={activeSectionId}
        onSelectSection={(id) => {
          audioEngine.playClick();
          navigateToSection(id);
        }}
        musicPlaying={musicPlaying}
        onToggleMusic={onToggleMusic}
      />

      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSectionId}
            initial={transitionMotion.initial}
            animate={transitionMotion.animate}
            exit={transitionMotion.exit}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSectionId === 'opening' && (
              <OpeningScreen
                personalization={garden.personalization}
                musicPlaying={musicPlaying}
                onToggleMusic={onToggleMusic}
                onContinue={() => {
                  audioEngine.playSparkle();
                  goToNextSection();
                }}
              />
            )}

            {activeSectionId === 'hello' && (
              <HelloCutieSection
                personalization={garden.personalization}
                onContinue={() => {
                  audioEngine.playSparkle();
                  goToNextSection();
                }}
              />
            )}

            {activeSectionId === 'questions' && (
              <LittleQuestionsSection
                personalization={garden.personalization}
                onClickSound={() => audioEngine.playClick()}
                onContinue={goToNextSection}
              />
            )}

            {activeSectionId === 'panipuri' && (
              <PaniPuriGameSection
                config={garden.paniPuri}
                onContinue={goToNextSection}
              />
            )}

            {activeSectionId === 'letters' && (
              <ViewerLetterSection
                heading={garden.personalization.letterStudioHeading}
                subheading={garden.personalization.letterStudioSubheading}
                letter={garden.finalLetter}
                envelope={garden.finalEnvelope}
                onContinue={goToNextSection}
              />
            )}

            {activeSectionId === 'cake' && (
              <ViewerCakeSection
                heading={viewerCakeHeading}
                cake={garden.finalCake}
                onContinue={goToNextSection}
              />
            )}

            {activeSectionId === 'lovenote' && (
              <LoveNoteSection
                personalization={garden.personalization}
                onContinue={goToNextSection}
              />
            )}

            {activeSectionId === 'finale' && (
              <FinalRevealSection
                personalization={garden.personalization}
                cake={garden.finalCake}
                onReplay={handleReplay}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

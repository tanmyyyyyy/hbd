import React, { useState } from 'react';
import { Volume2, VolumeX, ChevronDown } from 'lucide-react';
import { SectionConfig, SectionId } from '../types/app';

interface TopNavProps {
  brandTitle: string;
  sections: SectionConfig[];
  activeSectionId: SectionId;
  onSelectSection: (id: SectionId) => void;
  musicPlaying: boolean;
  onToggleMusic: () => void;
}

export function TopNav({
  brandTitle,
  sections,
  activeSectionId,
  onSelectSection,
  musicPlaying,
  onToggleMusic,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const enabledSections = sections.filter((s) => s.enabled);
  const currentIdx = Math.max(
    0,
    enabledSections.findIndex((s) => s.id === activeSectionId)
  );
  const currentLabel = enabledSections[currentIdx]?.label || 'Chapter';
  const progressPercent =
    enabledSections.length > 1
      ? Math.round((currentIdx / (enabledSections.length - 1)) * 100)
      : 100;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#FFFBF0]/85 border-b border-amber-200/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => {
            if (enabledSections[0]) onSelectSection(enabledSections[0].id);
          }}
          className="font-display text-base sm:text-lg font-semibold text-[#4A3525] whitespace-nowrap shrink-0 hover:text-amber-700 transition-colors cursor-pointer"
        >
          {brandTitle}
        </button>

        {/* Zone 2: Clean Progress & Chapter Navigation */}
        <div className="relative flex items-center gap-3 min-w-0">
          <div className="hidden lg:flex items-center gap-1.5">
            {enabledSections.map((sec, idx) => {
              const active = sec.id === activeSectionId;
              const visited = idx < currentIdx;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec.id)}
                  title={sec.label}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : visited
                        ? 'text-[#6B4F3A] hover:bg-amber-50'
                        : 'text-[#8C715B] hover:text-[#4A3525] hover:bg-amber-50/70'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          <div className="lg:hidden relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-amber-50/90 border border-amber-200 text-xs font-semibold text-[#4A3525] whitespace-nowrap cursor-pointer"
            >
              <span className="tabular-nums text-amber-700">
                {currentIdx + 1}/{enabledSections.length}
              </span>
              <span className="truncate max-w-[110px]">{currentLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-amber-700" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-56 rounded-2xl bg-[#FFFDF7] border border-amber-200 shadow-xl py-2 z-50">
                  {enabledSections.map((sec, idx) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(sec.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors ${
                        sec.id === activeSectionId
                          ? 'bg-amber-100/80 text-amber-950 font-semibold'
                          : 'text-[#5A4231] hover:bg-amber-50'
                      }`}
                    >
                      <span>{sec.label}</span>
                      <span className="text-xs tabular-nums text-amber-700/75">
                        {idx + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Zone 3: Music Toggle Only (Zero Developer Controls in Viewer Mode) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Pause background music' : 'Play background music'}
            title={musicPlaying ? 'Pause music' : 'Play music'}
            className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
              musicPlaying
                ? 'bg-pink-100 text-pink-800 border border-pink-200'
                : 'text-[#6B4F3A] hover:bg-amber-100/70 border border-transparent'
            }`}
          >
            {musicPlaying ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span className="hidden sm:inline whitespace-nowrap">
              {musicPlaying ? 'Playing' : 'Music'}
            </span>
          </button>
        </div>
      </div>

      {/* Subtle hairline chapter progress bar */}
      <div className="h-[2px] w-full bg-amber-100">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-pink-400 to-amber-500 transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </header>
  );
}

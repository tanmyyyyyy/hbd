/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  fetchSessionStatus,
  fetchViewerGarden,
  ViewerGardenPayload,
  WelcomeIntroPayload,
} from './services/api';
import { audioEngine } from './services/audio';
import { SunflowerSVG } from './components/AmbientGarden';
import { PasswordGateScreen } from './components/PasswordGateScreen';
import { WelcomeIntroScreen } from './components/WelcomeIntroScreen';
import ViewerGardenApp from './components/ViewerGardenApp';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return React.lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      if (typeof window !== 'undefined') {
        const storageKey = 'garden_chunk_reload_at';
        const lastReload = Number(window.sessionStorage.getItem(storageKey) || '0');
        const now = Date.now();
        if (!lastReload || now - lastReload > 15000) {
          window.sessionStorage.setItem(storageKey, String(now));
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
      }
      throw err;
    }
  });
}

const DeveloperStudioPage = lazyWithRetry(() =>
  import('./components/DeveloperStudioPage').then((m) => ({
    default: m.DeveloperStudioPage,
  }))
);

type ViewerStage = 'checking' | 'locked' | 'welcome' | 'garden';

function GardenLoadingScreen() {
  return (
    <div className="min-h-screen bg-[#FFFBF0] bg-pattern-butter-dots flex flex-col items-center justify-center gap-3 p-6">
      <SunflowerSVG className="w-12 h-12 animate-spin" />
      <p className="font-hand text-2xl text-[#6B4F3A]">
        Opening your little sunflower garden...
      </p>
    </div>
  );
}

export default function App() {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin';

  if (isAdminRoute) {
    return (
      <Suspense fallback={<GardenLoadingScreen />}>
        <DeveloperStudioPage />
      </Suspense>
    );
  }

  return <ViewerFlow />;
}

function ViewerFlow() {
  const [stage, setStage] = useState<ViewerStage>('checking');
  const [welcomeIntro, setWelcomeIntro] = useState<WelcomeIntroPayload | null>(
    null
  );
  const [gardenPayload, setGardenPayload] = useState<ViewerGardenPayload | null>(
    null
  );
  const [musicPlaying, setMusicPlaying] = useState(false);

  const handleToggleMusic = useCallback(() => {
    if (musicPlaying) {
      audioEngine.stopMusic();
      setMusicPlaying(false);
    } else {
      audioEngine.startMusic();
      setMusicPlaying(true);
    }
  }, [musicPlaying]);

  // Verify existing viewer session on initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await fetchSessionStatus();
        if (cancelled) return;
        if (status.authenticated && status.welcomeIntro) {
          setWelcomeIntro(status.welcomeIntro);
          setStage('welcome');
        } else {
          setStage('locked');
        }
      } catch {
        if (!cancelled) setStage('locked');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnlocked = useCallback((intro: WelcomeIntroPayload) => {
    setWelcomeIntro(intro);
    setStage('welcome');
  }, []);

  const handleExploreGarden = useCallback(async () => {
    try {
      const payload = await fetchViewerGarden();
      setGardenPayload(payload);
      setStage('garden');
    } catch {
      // Session expired or unavailable — fall back cleanly to password gate
      setGardenPayload(null);
      setWelcomeIntro(null);
      setStage('locked');
    }
  }, []);

  if (stage === 'checking') {
    return <GardenLoadingScreen />;
  }

  if (stage === 'locked') {
    return (
      <PasswordGateScreen
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
        onUnlocked={handleUnlocked}
      />
    );
  }

  if (stage === 'welcome' && welcomeIntro) {
    return (
      <WelcomeIntroScreen
        welcomeIntro={welcomeIntro}
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
        onExplore={handleExploreGarden}
      />
    );
  }

  if (stage === 'garden' && gardenPayload) {
    return (
      <ViewerGardenApp
        garden={gardenPayload}
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
      />
    );
  }

  return <GardenLoadingScreen />;
}

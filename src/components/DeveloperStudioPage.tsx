import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Music,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { AppConfig, DesignConfig, EnvelopeDesign } from '../types/app';
import { DEFAULT_APP_CONFIG } from '../data/defaults';
import { readFileAsDataUrl } from '../services/storage';
import {
  claimAdminPassword,
  deleteAdminMedia,
  fetchAdminConfig,
  fetchAdminStatus,
  getMediaUrl,
  loginAdmin,
  logoutAdmin,
  resetAdminConfig,
  saveAdminConfig,
  updateGardenPasskey,
  uploadAdminMedia,
} from '../services/api';
import { LetterStudioSection } from './LetterStudioSection';
import { CakeMakerSection } from './CakeMakerSection';
import { SunflowerSVG } from './AmbientGarden';
import { GoogleDriveTab } from './GoogleDriveTab';

type DevTab =
  | 'letters'
  | 'cake'
  | 'personalization'
  | 'design'
  | 'audio'
  | 'panipuri'
  | 'envelopes'
  | 'experience'
  | 'drive'
  | 'security';

const DEV_TABS: { id: DevTab; label: string }[] = [
  { id: 'letters', label: 'Letter Studio' },
  { id: 'cake', label: 'Cake Customisation' },
  { id: 'personalization', label: 'Personalization' },
  { id: 'design', label: 'Design & Theme' },
  { id: 'audio', label: 'Music & Sound' },
  { id: 'panipuri', label: 'Pani Puri Game' },
  { id: 'envelopes', label: 'Envelopes & Art' },
  { id: 'experience', label: 'Sections & Order' },
  { id: 'drive', label: 'Google Drive' },
  { id: 'security', label: 'Passkey & Access' },
];

export function DeveloperStudioPage() {
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [config, setConfig] = useState<AppConfig | null>(null);
  const [mediaMap, setMediaMap] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<DevTab>('letters');
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [customGardenPasskey, setCustomGardenPasskey] = useState(false);
  const [newPasskey, setNewPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [passkeyFeedback, setPasskeyFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [passkeySaving, setPasskeySaving] = useState(false);

  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const envArtInputRef = useRef<HTMLInputElement | null>(null);
  const [targetEnvIdForArt, setTargetEnvIdForArt] = useState<string | null>(null);

  const loadConfigFromServer = async () => {
    try {
      const serverConfig = await fetchAdminConfig();
      setConfig(serverConfig);
      const nextMedia: Record<string, string> = {};
      serverConfig.savedLetters.forEach((l) => {
        const url = getMediaUrl(l.photoAssetId);
        if (l.photoAssetId && url) nextMedia[l.photoAssetId] = url;
      });
      serverConfig.envelopes.forEach((e) => {
        const url = getMediaUrl(e.customArtworkAssetId);
        if (e.customArtworkAssetId && url) nextMedia[e.customArtworkAssetId] = url;
      });
      if (serverConfig.audio.customMusicAssetId) {
        const url = getMediaUrl(serverConfig.audio.customMusicAssetId);
        if (url) nextMedia[serverConfig.audio.customMusicAssetId] = url;
      }
      setMediaMap(nextMedia);
    } catch {
      setAuthenticated(false);
    }
  };

  useEffect(() => {
    (async () => {
      const st = await fetchAdminStatus();
      setConfigured(st.configured);
      setAuthenticated(st.authenticated);
      setCustomGardenPasskey(Boolean(st.customGardenPasskey));
      if (st.authenticated) {
        await loadConfigFromServer();
      }
      setStatusLoading(false);
    })();
  }, []);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!configured) {
      if (passwordInput.trim().length < 6) {
        setAuthError('Please choose a developer password of at least 6 characters.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
      setAuthSubmitting(true);
      const res = await claimAdminPassword(passwordInput);
      setAuthSubmitting(false);
      if (!res.ok) {
        setAuthError(res.message || 'Could not set developer password.');
        return;
      }
      setConfigured(true);
      setAuthenticated(true);
      await loadConfigFromServer();
    } else {
      setAuthSubmitting(true);
      const res = await loginAdmin(passwordInput);
      setAuthSubmitting(false);
      if (!res.ok) {
        setAuthError(res.message || 'Incorrect developer password.');
        return;
      }
      setAuthenticated(true);
      await loadConfigFromServer();
    }
  };

  const handlePersist = async (
    nextConfig: AppConfig,
    msg = 'Published to garden!'
  ) => {
    setConfig(nextConfig);
    setSaving(true);
    try {
      const saved = await saveAdminConfig(nextConfig);
      setConfig(saved);
      setSaveNotice(msg);
      window.setTimeout(() => setSaveNotice(null), 2400);
    } catch {
      setSaveNotice('Save failed — please re-authenticate.');
    } finally {
      setSaving(false);
    }
  };

  const handleServerMediaUpload = async (
    dataUrl: string,
    suggestedId?: string
  ): Promise<string | null> => {
    const res = await uploadAdminMedia(dataUrl, suggestedId);
    if (!res.ok || !res.id) {
      setSaveNotice(res.message || 'Upload failed');
      return null;
    }
    return res.id;
  };

  const handleUploadMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !config) return;
    const dataUrl = await readFileAsDataUrl(file);
    const id = await handleServerMediaUpload(
      dataUrl,
      `custom-music-${Date.now()}`
    );
    if (!id) return;
    const url = getMediaUrl(id);
    if (url) setMediaMap((m) => ({ ...m, [id]: url }));
    const next: AppConfig = {
      ...config,
      audio: {
        ...config.audio,
        customMusicAssetId: id,
        customMusicName: file.name,
        musicEnabled: true,
      },
    };
    await handlePersist(next, 'Custom soundtrack saved!');
    e.target.value = '';
  };

  const handleUploadEnvelopeArtwork = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !targetEnvIdForArt || !config) return;
    const dataUrl = await readFileAsDataUrl(file);
    const id = await handleServerMediaUpload(dataUrl, `env-art-${Date.now()}`);
    if (!id) return;
    const url = getMediaUrl(id);
    if (url) setMediaMap((m) => ({ ...m, [id]: url }));
    const next: AppConfig = {
      ...config,
      envelopes: config.envelopes.map((env) =>
        env.id === targetEnvIdForArt
          ? { ...env, customArtworkAssetId: id }
          : env
      ),
    };
    await handlePersist(next, 'Envelope artwork saved!');
    setTargetEnvIdForArt(null);
    e.target.value = '';
  };

  const handleAddEnvelope = () => {
    if (!config) return;
    const newEnv: EnvelopeDesign = {
      id: `custom-env-${Date.now()}`,
      name: `Custom Envelope #${config.envelopes.length + 1}`,
      subtitle: 'Custom stationery · wax seal',
      bgColor: '#FEF3C7',
      flapColor: '#FDE68A',
      borderColor: '#D97706',
      pattern: 'solid',
      waxSealColor: '#E11D48',
      waxSealSymbol: 'heart',
      accentText: 'Made just for you ♡',
    };
    setConfig({ ...config, envelopes: [...config.envelopes, newEnv] });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    if (!config) return;
    const target = idx + dir;
    if (target < 0 || target >= config.sections.length) return;
    const list = [...config.sections];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    setConfig({ ...config, sections: list });
  };

  const handleResetAll = async () => {
    const fresh = await resetAdminConfig();
    setConfig(fresh);
    setConfirmReset(false);
    setSaveNotice('Reset to original sunflower design!');
    window.setTimeout(() => setSaveNotice(null), 2400);
  };

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#FFFBF0] flex items-center justify-center p-6">
        <SunflowerSVG className="w-10 h-10 animate-spin" />
      </div>
    );
  }

  if (!authenticated || !config) {
    return (
      <div className="min-h-screen bg-[#FFFBF0] bg-pattern-butter-dots flex items-center justify-center px-4 py-10">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleClaimOrLogin}
          className="scrapbook-card w-full max-w-md rounded-[2rem] bg-[#FFFDF7] border border-amber-200 p-7 sm:p-9 space-y-5 text-center"
        >
          <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
            {configured ? (
              <Lock className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4A3525]">
              {configured ? 'Developer Sign-In' : 'Claim Developer Access'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B4F3A] mt-1.5 leading-relaxed">
              {configured
                ? 'Private studio for editing the letter, cake design, and presentation settings.'
                : 'Set your private developer password once to protect letter editing, cake customisation, and studio settings.'}
            </p>
          </div>

          <div className="space-y-3 text-left">
            <div className="relative">
              <KeyRound className="w-4 h-4 text-amber-700/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setAuthError(null);
                }}
                placeholder={
                  configured
                    ? 'Enter developer password'
                    : 'Choose password (min 6 characters)'
                }
                autoFocus
                className="w-full pl-10 pr-4 py-3 min-h-[46px] rounded-xl border border-amber-300 bg-white text-sm text-[#4A3525]"
              />
            </div>

            {!configured && (
              <div className="relative">
                <KeyRound className="w-4 h-4 text-amber-700/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => {
                    setConfirmPasswordInput(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder="Confirm developer password"
                  className="w-full pl-10 pr-4 py-3 min-h-[46px] rounded-xl border border-amber-300 bg-white text-sm text-[#4A3525]"
                />
              </div>
            )}
          </div>

          {authError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full py-3 min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60"
          >
            {authSubmitting
              ? 'Verifying...'
              : configured
                ? 'Enter Developer Studio'
                : 'Save Developer Password & Enter'}
          </button>

          <a
            href="/"
            className="inline-block text-xs font-semibold text-[#7A5E47] hover:text-[#4A3525] underline"
          >
            Return to Public Viewer Site
          </a>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBF0] bg-pattern-butter-dots flex flex-col">
      {/* Private Developer Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-md border-b border-amber-200 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SunflowerSVG className="w-7 h-7" />
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#4A3525] leading-tight">
                Private Developer Studio
              </h1>
              <p className="text-[11px] text-[#7A5E47]">
                Edits published here update the public Viewer presentation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {saveNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-1">
                <Check className="w-3.5 h-3.5" />
                {saveNotice}
              </span>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handlePersist(config)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </button>

            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#4A3525] text-[#FFFBF0] text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Viewer Site</span>
            </a>

            <button
              type="button"
              onClick={async () => {
                await logoutAdmin();
                setAuthenticated(false);
                setPasswordInput('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] hover:bg-amber-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {DEV_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-amber-400 text-[#3B2314]'
                  : 'bg-white border border-amber-200/70 text-[#6B4F3A] hover:bg-amber-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'letters' && (
          <LetterStudioSection
            heading={config.personalization.letterStudioHeading}
            subheading={config.personalization.letterStudioSubheading}
            envelopes={config.envelopes}
            templates={config.letterTemplates}
            savedLetters={config.savedLetters}
            activeLetterId={config.activeLetterId}
            mediaMap={mediaMap}
            onMediaUpdate={(id, dataUrl) => {
              setMediaMap((prev) => {
                const copy = { ...prev };
                if (dataUrl === null) delete copy[id];
                else copy[id] = getMediaUrl(id) || dataUrl;
                return copy;
              });
            }}
            onUploadMedia={handleServerMediaUpload}
            onSaveLetters={(savedLetters, activeLetterId) => {
              const next = { ...config, savedLetters, activeLetterId };
              handlePersist(next, 'Letter saved & set as active viewer letter!');
            }}
            onContinue={() => setActiveTab('cake')}
          />
        )}

        {activeTab === 'cake' && (
          <CakeMakerSection
            heading={config.personalization.cakeHeading}
            cake={config.cake}
            onUpdateCake={(cake) => {
              setConfig({ ...config, cake });
            }}
            onContinue={() => handlePersist(config, 'Cake design published!')}
          />
        )}

        {activeTab === 'personalization' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Her Name
                </label>
                <input
                  type="text"
                  value={config.personalization.recipientName}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        recipientName: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Her Nickname
                </label>
                <input
                  type="text"
                  value={config.personalization.nickname}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        nickname: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Birthday Date
                </label>
                <input
                  type="text"
                  value={config.personalization.birthdayDate}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        birthdayDate: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Opening Screen Heading
                </label>
                <input
                  type="text"
                  value={config.personalization.openingHeading}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        openingHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Hello Cutie Heading
                </label>
                <input
                  type="text"
                  value={config.personalization.helloHeading}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        helloHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Opening Subheading
              </label>
              <textarea
                rows={2}
                value={config.personalization.openingSubheading}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    personalization: {
                      ...config.personalization,
                      openingSubheading: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Special Compliment Reveal (Question 3)
              </label>
              <textarea
                rows={2}
                value={config.personalization.specialComplimentReveal}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    personalization: {
                      ...config.personalization,
                      specialComplimentReveal: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Little Love Note Message
              </label>
              <textarea
                rows={5}
                value={config.personalization.loveNoteMessage}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    personalization: {
                      ...config.personalization,
                      loveNoteMessage: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Compliment Generator List (one per line)
              </label>
              <textarea
                rows={4}
                value={config.personalization.compliments.join('\n')}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    personalization: {
                      ...config.personalization,
                      compliments: e.target.value
                        .split('\n')
                        .filter((x) => x.trim().length > 0),
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Hidden Sunflower Secret
                </label>
                <input
                  type="text"
                  value={config.personalization.secretSunflowerMessage}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        secretSunflowerMessage: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Final Gift Box Secret
                </label>
                <input
                  type="text"
                  value={config.personalization.secretGiftBoxMessage}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        secretGiftBoxMessage: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Final Birthday Heading & Signature
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                <input
                  type="text"
                  value={config.personalization.finalHeading}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        finalHeading: e.target.value,
                      },
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
                <input
                  type="text"
                  value={config.personalization.customSignature}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      personalization: {
                        ...config.personalization,
                        customSignature: e.target.value,
                      },
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <textarea
                rows={4}
                value={config.personalization.finalMessage}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    personalization: {
                      ...config.personalization,
                      finalMessage: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === 'design' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Background Colour Theme
                </label>
                <select
                  value={config.design.bgColorPreset}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      design: {
                        ...config.design,
                        bgColorPreset: e.target
                          .value as DesignConfig['bgColorPreset'],
                      },
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm"
                >
                  <option value="butter-cream">Butter Yellow & Cream</option>
                  <option value="blush-ivory">Pastel Pink & Ivory</option>
                  <option value="lavender-mist">Soft Lavender & Cream</option>
                  <option value="sage-meadow">Sage Garden & Ivory</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Background Pattern
                </label>
                <select
                  value={config.design.bgPattern}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      design: {
                        ...config.design,
                        bgPattern: e.target.value as DesignConfig['bgPattern'],
                      },
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm"
                >
                  <option value="butter-dots">Delicate Sun Dots</option>
                  <option value="pink-gingham">Subtle Pink Gingham</option>
                  <option value="cream-linen">Vintage Cream Linen</option>
                  <option value="watercolor-wash">Soft Watercolor Wash</option>
                </select>
              </div>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#6B4F3A] mb-1">
                <span>Floating Sunflowers Quantity</span>
                <span className="tabular-nums">{config.design.sunflowerCount}</span>
              </label>
              <input
                type="range"
                min={0}
                max={16}
                value={config.design.sunflowerCount}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    design: {
                      ...config.design,
                      sunflowerCount: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'showFloatingDecor', label: 'Floating Flowers & Petals' },
                { key: 'showButterflies', label: 'Cute Butterflies' },
                { key: 'showSparkles', label: 'Stars & Hearts' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="p-3.5 rounded-xl bg-white border border-amber-200 flex items-center justify-between text-xs font-semibold cursor-pointer"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={
                      config.design[item.key as keyof DesignConfig] as boolean
                    }
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        design: {
                          ...config.design,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                    className="accent-amber-500 w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#4A3525]">
                Interactive Sound Effects
              </span>
              <input
                type="checkbox"
                checked={config.audio.sfxEnabled}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    audio: { ...config.audio, sfxEnabled: e.target.checked },
                  })
                }
                className="accent-amber-500 w-4 h-4"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#6B4F3A] mb-1">
                <span>Volume</span>
                <span className="tabular-nums">
                  {Math.round(config.audio.volume * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.audio.volume}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    audio: { ...config.audio, volume: Number(e.target.value) },
                  })
                }
                className="w-full accent-amber-500"
              />
            </div>

            <div className="pt-2 border-t border-amber-100 space-y-2">
              <input
                ref={musicInputRef}
                type="file"
                accept="audio/*"
                onChange={handleUploadMusic}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => musicInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-950 text-xs font-bold cursor-pointer"
                >
                  <Music className="w-4 h-4" />
                  <span>Upload Custom Audio (MP3/WAV)</span>
                </button>
                {config.audio.customMusicAssetId && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (config.audio.customMusicAssetId) {
                        await deleteAdminMedia(config.audio.customMusicAssetId);
                      }
                      setConfig({
                        ...config,
                        audio: {
                          ...config.audio,
                          customMusicAssetId: undefined,
                          customMusicName: undefined,
                        },
                      });
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Use Built-in Music Box
                  </button>
                )}
              </div>
              <p className="text-xs text-[#7A5E47]">
                Active track: {config.audio.customMusicName || 'Built-in Cozy Music Box'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'panipuri' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Game Title
                </label>
                <input
                  type="text"
                  value={config.paniPuri.gameTitle}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      paniPuri: { ...config.paniPuri, gameTitle: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                  Rounds
                </label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={config.paniPuri.roundsTotal}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      paniPuri: {
                        ...config.paniPuri,
                        roundsTotal: Math.max(1, Number(e.target.value) || 3),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Completion Message
              </label>
              <input
                type="text"
                value={config.paniPuri.completionMessage}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    paniPuri: {
                      ...config.paniPuri,
                      completionMessage: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                Reaction Phrases (one per line)
              </label>
              <textarea
                rows={3}
                value={config.paniPuri.reactions.join('\n')}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    paniPuri: {
                      ...config.paniPuri,
                      reactions: e.target.value.split('\n').filter((x) => x.trim()),
                    },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === 'envelopes' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-4xl mx-auto space-y-5">
            <input
              ref={envArtInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadEnvelopeArtwork}
              className="hidden"
            />
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-[#4A3525]">
                Envelope Designs ({config.envelopes.length})
              </h3>
              <button
                type="button"
                onClick={handleAddEnvelope}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-[#3B2314] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Envelope</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {config.envelopes.map((env) => (
                <div
                  key={env.id}
                  className="p-3.5 rounded-2xl bg-white border border-amber-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={env.name}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          envelopes: config.envelopes.map((item) =>
                            item.id === env.id
                              ? { ...item, name: e.target.value }
                              : item
                          ),
                        })
                      }
                      className="font-semibold text-sm text-[#4A3525] border-b border-amber-200 flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setTargetEnvIdForArt(env.id);
                        envArtInputRef.current?.click();
                      }}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer"
                    >
                      Upload Art
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <label className="flex items-center gap-1">
                      <span>Paper</span>
                      <input
                        type="color"
                        value={env.bgColor}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            envelopes: config.envelopes.map((item) =>
                              item.id === env.id
                                ? { ...item, bgColor: e.target.value }
                                : item
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      <span>Seal</span>
                      <input
                        type="color"
                        value={env.waxSealColor}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            envelopes: config.envelopes.map((item) =>
                              item.id === env.id
                                ? { ...item, waxSealColor: e.target.value }
                                : item
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'experience' && (
          <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
            <div>
              <h3 className="font-semibold text-base text-[#4A3525] mb-1">
                Enable, Disable & Rearrange Chapters
              </h3>
              <div className="space-y-2 mt-3">
                {config.sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="p-3 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            sections: config.sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, enabled: e.target.checked }
                                : s
                            ),
                          })
                        }
                        className="accent-amber-500 w-4 h-4"
                      />
                      <input
                        type="text"
                        value={sec.label}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            sections: config.sections.map((s) =>
                              s.id === sec.id
                                ? { ...s, label: e.target.value }
                                : s
                            ),
                          })
                        }
                        className="text-sm font-semibold text-[#4A3525] border-b border-transparent focus:border-amber-300 outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg hover:bg-amber-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === config.sections.length - 1}
                        className="p-1.5 rounded-lg hover:bg-amber-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-amber-200 flex flex-wrap items-center justify-between gap-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Original Design</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-rose-700">
                    Reset all chapters, letters & cake?
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg border border-amber-200 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <span className="text-xs text-[#7A5E47]">
                {DEFAULT_APP_CONFIG.sections.length} default chapters
              </span>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Shared Password for Both Viewer Mode & Developer Mode */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPasskeyFeedback(null);
                const trimmed = newPasskey.trim();
                if (trimmed.length < 3) {
                  setPasskeyFeedback({
                    ok: false,
                    text: 'Password must be at least 3 characters.',
                  });
                  return;
                }
                if (trimmed.toLowerCase() !== confirmPasskey.trim().toLowerCase()) {
                  setPasskeyFeedback({
                    ok: false,
                    text: 'Passwords do not match.',
                  });
                  return;
                }
                setPasskeySaving(true);
                const res = await updateGardenPasskey(trimmed);
                setPasskeySaving(false);
                if (!res.ok) {
                  setPasskeyFeedback({
                    ok: false,
                    text: res.message || 'Failed to update password.',
                  });
                  return;
                }
                setCustomGardenPasskey(true);
                setNewPasskey('');
                setConfirmPasskey('');
                setPasskeyFeedback({
                  ok: true,
                  text: 'Shared password updated! Both Viewer Mode and Developer Mode now use this password.',
                });
              }}
              className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#4A3525]">
                    Shared Access Password
                  </h3>
                  <p className="text-xs text-[#6B4F3A] mt-1">
                    One identical password unlocks both Viewer Mode (the opening garden gate) and Developer Mode (/admin).
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 shrink-0">
                  {customGardenPasskey ? 'Custom Password' : 'Configured Password'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                    New Shared Password
                  </label>
                  <input
                    type="password"
                    value={newPasskey}
                    onChange={(e) => {
                      setNewPasskey(e.target.value);
                      setPasskeyFeedback(null);
                    }}
                    placeholder="Enter new password..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6B4F3A] mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPasskey}
                    onChange={(e) => {
                      setConfirmPasskey(e.target.value);
                      setPasskeyFeedback(null);
                    }}
                    placeholder="Re-enter password..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-sm"
                  />
                </div>
              </div>

              {passkeyFeedback && (
                <p
                  className={`text-xs font-semibold rounded-xl px-3.5 py-2 border ${
                    passkeyFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {passkeyFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={passkeySaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>{passkeySaving ? 'Updating...' : 'Update Shared Password'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'drive' && (
          <GoogleDriveTab
            config={config}
            onPersistConfig={handlePersist}
            onUploadMedia={handleServerMediaUpload}
            onMediaAdded={(assetId, url) =>
              setMediaMap((m) => ({ ...m, [assetId]: url }))
            }
          />
        )}
      </main>
    </div>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CloudUpload,
  ExternalLink,
  FileJson,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LogOut,
  Music,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppConfig } from '../types/app';
import {
  createDriveFile,
  deleteDriveFile,
  downloadDriveFileAsDataUrl,
  downloadDriveFileText,
  DriveFileItem,
  getAccessToken,
  getCurrentGoogleUser,
  googleSignIn,
  initAuth,
  listDriveFiles,
  logoutGoogle,
  updateDriveFile,
} from '../services/googleDrive';
import { getMediaUrl } from '../services/api';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleDriveTabProps {
  config: AppConfig;
  onPersistConfig: (next: AppConfig, msg?: string) => Promise<void>;
  onUploadMedia: (dataUrl: string, suggestedId?: string) => Promise<string | null>;
  onMediaAdded: (assetId: string, url: string) => void;
}

type PendingConfirmation =
  | {
      type: 'overwrite';
      file: DriveFileItem;
    }
  | {
      type: 'delete';
      file: DriveFileItem;
    }
  | {
      type: 'restore';
      file: DriveFileItem;
      parsedConfig: AppConfig;
    };

function formatBytes(raw?: string): string {
  const num = Number(raw);
  if (!num || Number.isNaN(num)) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export function GoogleDriveTab({
  config,
  onPersistConfig,
  onUploadMedia,
  onMediaAdded,
}: GoogleDriveTabProps) {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(() =>
    getCurrentGoogleUser()
  );
  const [signingIn, setSigningIn] = useState(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState<'all' | 'json' | 'image' | 'audio'>(
    'all'
  );

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmation | null>(null);

  const searchRef = useRef(searchQuery);
  const filterRef = useRef(mimeFilter);
  searchRef.current = searchQuery;
  filterRef.current = mimeFilter;

  const loadFiles = useCallback(
    async (
      overrideToken?: string,
      overrides?: { search?: string; mimeFilter?: 'all' | 'json' | 'image' | 'audio' }
    ) => {
      const token = overrideToken || (await getAccessToken());
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setLoadingFiles(true);
      try {
        const list = await listDriveFiles(token, {
          search: overrides?.search ?? searchRef.current,
          mimeFilter: overrides?.mimeFilter ?? filterRef.current,
        });
        setFiles(list);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Drive error';
        if (message === 'AUTH_EXPIRED') {
          setNeedsAuth(true);
          setFeedback({
            ok: false,
            text: 'Your Google Drive session expired. Please sign in again.',
          });
        } else {
          setFeedback({
            ok: false,
            text: 'Could not load Google Drive files right now.',
          });
        }
      } finally {
        setLoadingFiles(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setNeedsAuth(false);
        void loadFiles(token);
      },
      () => {
        setGoogleUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, [loadFiles]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setFeedback(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setNeedsAuth(false);
        setFeedback({
          ok: true,
          text: `Connected Google Drive as ${result.user.email || result.user.displayName || 'your Google account'}.`,
        });
        await loadFiles(result.accessToken);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in was cancelled.';
      setFeedback({ ok: false, text: msg });
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setFiles([]);
    setNeedsAuth(true);
    setFeedback({ ok: true, text: 'Signed out of Google Drive.' });
  };

  const handleSaveNewBackup = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction('backup');
    setFeedback(null);
    try {
      const dateStr = new Date().toISOString().slice(0, 10);
      const { adminPin: _omit, ...exportable } = config;
      const created = await createDriveFile(token, {
        name: `little-world-backup-${dateStr}.json`,
        mimeType: 'application/json',
        content: JSON.stringify(exportable, null, 2),
      });
      setFeedback({
        ok: true,
        text: `Saved "${created.name}" to your Google Drive!`,
      });
      await loadFiles(token);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
      } else {
        setFeedback({ ok: false, text: 'Failed to save backup to Google Drive.' });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveLetterToDrive = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    const activeLetter =
      config.savedLetters.find((l) => l.id === config.activeLetterId) ||
      config.savedLetters[0];
    if (!activeLetter) return;

    setBusyAction('letter');
    setFeedback(null);
    try {
      const dateStr = new Date().toISOString().slice(0, 10);
      const textContent = [
        activeLetter.heading,
        '',
        activeLetter.body.replace(/\*\*/g, ''),
        '',
        activeLetter.signature,
      ].join('\n');

      const created = await createDriveFile(token, {
        name: `shriya-letter-${dateStr}.txt`,
        mimeType: 'text/plain',
        content: textContent,
      });
      setFeedback({
        ok: true,
        text: `Saved "${created.name}" to your Google Drive!`,
      });
      await loadFiles(token);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
      } else {
        setFeedback({ ok: false, text: 'Failed to save letter to Google Drive.' });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrepareRestore = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction(`read-${file.id}`);
    setFeedback(null);
    try {
      const raw = await downloadDriveFileText(token, file.id);
      const parsed = JSON.parse(raw) as Partial<AppConfig>;
      if (!parsed.personalization || !parsed.savedLetters || !parsed.cake) {
        setFeedback({
          ok: false,
          text: `"${file.name}" is not a valid Little World garden backup file.`,
        });
        return;
      }
      setPendingConfirm({
        type: 'restore',
        file,
        parsedConfig: { ...config, ...parsed },
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
      } else {
        setFeedback({
          ok: false,
          text: `Could not read "${file.name}" as a garden backup JSON.`,
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportImageAsLetterPhoto = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction(`import-${file.id}`);
    setFeedback(null);
    try {
      const dataUrl = await downloadDriveFileAsDataUrl(
        token,
        file.id,
        file.mimeType || 'image/jpeg'
      );
      const assetId = await onUploadMedia(dataUrl, `drive-photo-${Date.now()}`);
      if (!assetId) {
        setFeedback({
          ok: false,
          text: `Could not upload "${file.name}" (check supported image format and 10MB limit).`,
        });
        return;
      }
      const url = getMediaUrl(assetId);
      if (url) onMediaAdded(assetId, url);

      const next: AppConfig = {
        ...config,
        savedLetters: config.savedLetters.map((l) =>
          l.id === config.activeLetterId
            ? { ...l, photoAssetId: assetId, updatedAt: Date.now() }
            : l
        ),
      };
      await onPersistConfig(next, `Attached "${file.name}" from Google Drive!`);
      setFeedback({
        ok: true,
        text: `Imported "${file.name}" and attached it to the active letter.`,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
      } else {
        setFeedback({
          ok: false,
          text: `Could not import image "${file.name}" (check file size under 10MB).`,
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportAudioAsMusic = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction(`import-${file.id}`);
    setFeedback(null);
    try {
      const dataUrl = await downloadDriveFileAsDataUrl(
        token,
        file.id,
        file.mimeType || 'audio/mpeg'
      );
      const assetId = await onUploadMedia(dataUrl, `drive-music-${Date.now()}`);
      if (!assetId) {
        setFeedback({
          ok: false,
          text: `Could not upload "${file.name}" (check supported audio format and 10MB limit).`,
        });
        return;
      }
      const url = getMediaUrl(assetId);
      if (url) onMediaAdded(assetId, url);

      const next: AppConfig = {
        ...config,
        audio: {
          ...config.audio,
          customMusicAssetId: assetId,
          customMusicName: file.name,
          musicEnabled: true,
        },
      };
      await onPersistConfig(next, `Set "${file.name}" as garden soundtrack!`);
      setFeedback({
        ok: true,
        text: `Imported "${file.name}" as your background soundtrack.`,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setNeedsAuth(true);
      } else {
        setFeedback({
          ok: false,
          text: `Could not import audio "${file.name}" (check file size under 10MB).`,
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleExecuteConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const action = pendingConfirm;
    setPendingConfirm(null);

    if (action.type === 'restore') {
      setBusyAction(`restore-${action.file.id}`);
      try {
        await onPersistConfig(
          action.parsedConfig,
          `Restored garden from "${action.file.name}"!`
        );
        setFeedback({
          ok: true,
          text: `Restored garden configuration from "${action.file.name}".`,
        });
      } finally {
        setBusyAction(null);
      }
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    if (action.type === 'overwrite') {
      setBusyAction(`overwrite-${action.file.id}`);
      try {
        const { adminPin: _omit, ...exportable } = config;
        await updateDriveFile(token, action.file.id, {
          mimeType: 'application/json',
          content: JSON.stringify(exportable, null, 2),
        });
        setFeedback({
          ok: true,
          text: `Updated "${action.file.name}" in Google Drive.`,
        });
        await loadFiles(token);
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
          setNeedsAuth(true);
        } else {
          setFeedback({
            ok: false,
            text: `Could not update "${action.file.name}" in Google Drive.`,
          });
        }
      } finally {
        setBusyAction(null);
      }
    } else if (action.type === 'delete') {
      setBusyAction(`delete-${action.file.id}`);
      try {
        await deleteDriveFile(token, action.file.id);
        setFeedback({
          ok: true,
          text: `Deleted "${action.file.name}" from Google Drive.`,
        });
        await loadFiles(token);
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
          setNeedsAuth(true);
        } else {
          setFeedback({
            ok: false,
            text: `Could not delete "${action.file.name}" from Google Drive.`,
          });
        }
      } finally {
        setBusyAction(null);
      }
    }
  };

  if (needsAuth) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <FolderOpen className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#4A3525]">
              Connect Google Drive
            </h3>
            <p className="text-sm text-[#6B4F3A] max-w-md mx-auto leading-relaxed">
              Sign in with Google to save backups of Shriya&apos;s birthday garden, export a copy of your letter, or import keepsake photos and soundtrack files directly from Google Drive.
            </p>
          </div>

          {feedback && (
            <p
              className={`text-xs font-semibold rounded-xl px-4 py-2.5 border max-w-md mx-auto ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className="flex justify-center pt-1">
            <GoogleSignInButton
              onClick={handleSignIn}
              disabled={signingIn}
              label={signingIn ? 'Connecting Google Drive...' : 'Sign in with Google'}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Account & Quick Export Header */}
      <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-[#4A3525]">
              Google Drive Connected
            </h3>
            <p className="text-xs text-[#6B4F3A] mt-0.5">
              Signed in as{' '}
              <span className="font-semibold text-[#4A3525]">
                {googleUser?.email || googleUser?.displayName || 'Google User'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] hover:bg-amber-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleSaveNewBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-500 text-[#3B2314] text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4" />
            <span>
              {busyAction === 'backup'
                ? 'Saving Backup...'
                : 'Save Garden Backup to Drive'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleSaveLetterToDrive}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-900 text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <FileText className="w-4 h-4" />
            <span>
              {busyAction === 'letter'
                ? 'Saving Letter...'
                : 'Save Active Letter (.txt) to Drive'}
            </span>
          </button>
        </div>

        {feedback && (
          <p
            className={`text-xs font-semibold rounded-xl px-4 py-2.5 border ${
              feedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>

      {/* Drive Browser */}
      <div className="scrapbook-card rounded-3xl bg-[#FFFDF7] border border-amber-200 p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-display text-lg font-bold text-[#4A3525]">
            Your Google Drive Files
          </h4>
          <button
            type="button"
            onClick={() => void loadFiles()}
            disabled={loadingFiles}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] hover:bg-amber-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadFiles();
            }}
            className="relative flex-1 flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-amber-700/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Drive files by name..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm text-[#4A3525]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingFiles}
              className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#4A3525] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Search
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'json', label: 'Backups (.json)' },
                { id: 'image', label: 'Images' },
                { id: 'audio', label: 'Audio' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMimeFilter(opt.id);
                  void loadFiles(undefined, { mimeFilter: opt.id });
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  mimeFilter === opt.id
                    ? 'bg-[#4A3525] text-[#FFFBF0]'
                    : 'bg-amber-50 text-[#5A4231] border border-amber-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loadingFiles ? (
          <p className="text-sm text-[#6B4F3A] py-8 text-center">
            Loading files from Google Drive...
          </p>
        ) : files.length === 0 ? (
          <p className="text-sm text-[#6B4F3A] py-8 text-center">
            No matching files found in your Google Drive.
          </p>
        ) : (
          <div className="divide-y divide-amber-100">
            {files.map((file) => {
              const isJson =
                file.mimeType === 'application/json' || file.name.endsWith('.json');
              const isImage = file.mimeType.startsWith('image/');
              const isAudio = file.mimeType.startsWith('audio/');

              return (
                <div
                  key={file.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-100/80 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                      {isJson ? (
                        <FileJson className="w-4 h-4" />
                      ) : isImage ? (
                        <ImageIcon className="w-4 h-4" />
                      ) : isAudio ? (
                        <Music className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#4A3525] truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-[#7A5E47]">
                        {file.modifiedTime
                          ? new Date(file.modifiedTime).toLocaleDateString()
                          : ''}
                        {file.size ? ` · ${formatBytes(file.size)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {isJson && (
                      <>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handlePrepareRestore(file)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-semibold cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            setPendingConfirm({ type: 'overwrite', file })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                        >
                          <CloudUpload className="w-3.5 h-3.5" />
                          <span>Overwrite</span>
                        </button>
                      </>
                    )}

                    {isImage && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleImportImageAsLetterPhoto(file)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-100 hover:bg-pink-200 text-pink-900 text-xs font-semibold cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Use on Letter</span>
                      </button>
                    )}

                    {isAudio && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleImportAudioAsMusic(file)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                      >
                        <Music className="w-3.5 h-3.5" />
                        <span>Set as Music</span>
                      </button>
                    )}

                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 text-xs font-semibold text-[#5A4231] hover:bg-amber-50"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </a>
                    )}

                    {file.capabilities?.canDelete !== false && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => setPendingConfirm({ type: 'delete', file })}
                        aria-label={`Delete ${file.name} from Google Drive`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Dialog for Destructive/Mutating Drive Actions */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#3B2314]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#FFFDF7] border border-amber-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-display text-lg font-bold text-[#4A3525]">
                  {pendingConfirm.type === 'delete'
                    ? 'Delete File from Google Drive?'
                    : pendingConfirm.type === 'overwrite'
                      ? 'Overwrite Google Drive Backup?'
                      : 'Restore Garden from Backup?'}
                </h5>
                <p className="text-xs text-[#6B4F3A] leading-relaxed">
                  {pendingConfirm.type === 'delete' &&
                    `Are you sure you want to permanently delete "${pendingConfirm.file.name}" from your Google Drive? This action cannot be undone.`}
                  {pendingConfirm.type === 'overwrite' &&
                    `Replace the contents of "${pendingConfirm.file.name}" in Google Drive with your current garden configuration?`}
                  {pendingConfirm.type === 'restore' &&
                    `Replace your current garden letters, cake design, and settings with the backup inside "${pendingConfirm.file.name}"?`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 min-h-[40px] rounded-xl border border-amber-200 text-xs font-semibold text-[#5A4231] hover:bg-amber-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleExecuteConfirmedAction()}
                className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                  pendingConfirm.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-[#4A3525] hover:bg-[#3B2314] text-[#FFFBF0]'
                }`}
              >
                {pendingConfirm.type === 'delete'
                  ? 'Confirm Delete'
                  : pendingConfirm.type === 'overwrite'
                    ? 'Confirm Overwrite'
                    : 'Confirm Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

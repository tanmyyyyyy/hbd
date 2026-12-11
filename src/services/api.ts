import {
  AppConfig,
  AudioConfig,
  CakeConfig,
  DesignConfig,
  EnvelopeDesign,
  LetterData,
  PaniPuriConfig,
  PersonalizationConfig,
  SectionConfig,
} from '../types/app';

export interface WelcomeIntroPayload {
  heading: string;
  subheading: string;
  body: string;
  buttonText: string;
  unlockToast: string;
  footerQuote: string;
}

export interface ViewerGardenPayload {
  welcomeIntro: WelcomeIntroPayload;
  personalization: PersonalizationConfig;
  design: DesignConfig;
  audio: AudioConfig;
  sections: SectionConfig[];
  transitionStyle: AppConfig['transitionStyle'];
  paniPuri: PaniPuriConfig;
  finalLetter: LetterData;
  finalEnvelope: EnvelopeDesign;
  finalCake: CakeConfig;
}

export async function fetchSessionStatus(): Promise<{
  authenticated: boolean;
  welcomeIntro: WelcomeIntroPayload | null;
}> {
  const res = await fetch('/api/session', { credentials: 'include' });
  if (!res.ok) return { authenticated: false, welcomeIntro: null };
  return res.json();
}

export async function submitGardenPassword(password: string): Promise<{
  ok: boolean;
  message?: string;
  welcomeIntro?: WelcomeIntroPayload;
}> {
  const res = await fetch('/api/unlock', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  return res.json();
}

export async function fetchViewerGarden(): Promise<ViewerGardenPayload> {
  const res = await fetch('/api/viewer/garden', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Garden is locked');
  }
  return res.json();
}

export async function fetchAdminStatus(): Promise<{
  configured: boolean;
  authenticated: boolean;
  envAdminManaged?: boolean;
  customGardenPasskey?: boolean;
}> {
  const res = await fetch('/api/admin/status', { credentials: 'include' });
  if (!res.ok) return { configured: true, authenticated: false };
  return res.json();
}

export async function updateGardenPasskey(
  passkey: string
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/admin/passkey', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ passkey }),
  });
  return res.json();
}

export async function updateDeveloperPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/admin/password', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return res.json();
}

export async function claimAdminPassword(
  password: string
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  return res.json();
}

export async function loginAdmin(
  password: string
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  return res.json();
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
}

export async function fetchAdminConfig(): Promise<AppConfig> {
  const res = await fetch('/api/admin/config', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Unauthorized');
  }
  const data = (await res.json()) as { config: AppConfig };
  return data.config;
}

export async function saveAdminConfig(config: AppConfig): Promise<AppConfig> {
  const res = await fetch('/api/admin/config', {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ config }),
  });
  if (!res.ok) {
    throw new Error('Failed to save configuration');
  }
  const data = (await res.json()) as { config: AppConfig };
  return data.config;
}

export async function uploadAdminMedia(
  dataUrl: string,
  id?: string
): Promise<{ ok: boolean; id?: string; url?: string; message?: string }> {
  const res = await fetch('/api/admin/media', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ id, dataUrl }),
  });
  return res.json();
}

export async function deleteAdminMedia(id: string): Promise<void> {
  await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
}

export async function resetAdminConfig(): Promise<AppConfig> {
  const res = await fetch('/api/admin/reset', {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  if (!res.ok) throw new Error('Reset failed');
  const data = (await res.json()) as { config: AppConfig };
  return data.config;
}

export function getMediaUrl(assetId?: string): string | null {
  if (!assetId) return null;
  return `/api/media/${encodeURIComponent(assetId)}`;
}

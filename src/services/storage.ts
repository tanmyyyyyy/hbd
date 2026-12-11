import { AppConfig } from '../types/app';
import { DEFAULT_APP_CONFIG } from '../data/defaults';

const CONFIG_STORAGE_KEY = 'little_world_birthday_config_v1';
const DB_NAME = 'little_world_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_assets';

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMediaAsset(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB save failed:', err);
  }
}

export async function getMediaAsset(id: string): Promise<string | null> {
  try {
    const db = await openMediaDB();
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB read failed:', err);
    return null;
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB delete failed:', err);
  }
}

export async function clearAllMediaAssets(): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB clear failed:', err);
  }
}

export function loadAppConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_APP_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return {
      ...DEFAULT_APP_CONFIG,
      ...parsed,
      personalization: {
        ...DEFAULT_APP_CONFIG.personalization,
        ...(parsed.personalization || {}),
      },
      design: {
        ...DEFAULT_APP_CONFIG.design,
        ...(parsed.design || {}),
      },
      audio: {
        ...DEFAULT_APP_CONFIG.audio,
        ...(parsed.audio || {}),
      },
      paniPuri: {
        ...DEFAULT_APP_CONFIG.paniPuri,
        ...(parsed.paniPuri || {}),
      },
      cake: {
        ...DEFAULT_APP_CONFIG.cake,
        ...(parsed.cake || {}),
      },
      sections:
        parsed.sections && parsed.sections.length > 0
          ? parsed.sections.filter((s) => (s.id as string) !== 'gallery')
          : DEFAULT_APP_CONFIG.sections,
      envelopes:
        parsed.envelopes && parsed.envelopes.length > 0
          ? parsed.envelopes
          : DEFAULT_APP_CONFIG.envelopes,
      letterTemplates:
        parsed.letterTemplates && parsed.letterTemplates.length > 0
          ? parsed.letterTemplates
          : DEFAULT_APP_CONFIG.letterTemplates,
      savedLetters:
        parsed.savedLetters && parsed.savedLetters.length > 0
          ? parsed.savedLetters
          : DEFAULT_APP_CONFIG.savedLetters,
    };
  } catch {
    return DEFAULT_APP_CONFIG;
  }
}

export function saveAppConfig(config: AppConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('localStorage save failed:', err);
  }
}

export function resetAppConfig(): AppConfig {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
  return DEFAULT_APP_CONFIG;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

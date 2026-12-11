import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'consent' });

// Keep OAuth access token strictly in memory (never localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getCurrentGoogleUser = (): User | null => {
  return auth.currentUser;
};

export const logoutGoogle = async () => {
  cachedAccessToken = null;
  await auth.signOut();
};

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  capabilities?: {
    canDelete?: boolean;
    canEdit?: boolean;
  };
}

function handleDriveResponseError(status: number, bodyText: string): never {
  if (status === 401) {
    cachedAccessToken = null;
    throw new Error('AUTH_EXPIRED');
  }
  throw new Error(bodyText || `Google Drive request failed (${status})`);
}

export async function listDriveFiles(
  accessToken: string,
  options?: { search?: string; mimeFilter?: 'all' | 'json' | 'image' | 'audio' }
): Promise<DriveFileItem[]> {
  const clauses: string[] = ['trashed = false'];
  if (options?.search?.trim()) {
    const escaped = options.search.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    clauses.push(`name contains '${escaped}'`);
  }
  if (options?.mimeFilter === 'json') {
    clauses.push(`(mimeType = 'application/json' or name contains '.json')`);
  } else if (options?.mimeFilter === 'image') {
    clauses.push(`mimeType contains 'image/'`);
  } else if (options?.mimeFilter === 'audio') {
    clauses.push(`mimeType contains 'audio/'`);
  }

  const params = new URLSearchParams({
    pageSize: '25',
    orderBy: 'modifiedTime desc',
    q: clauses.join(' and '),
    fields:
      'files(id,name,mimeType,modifiedTime,size,webViewLink,capabilities(canDelete,canEdit))',
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  mimeType: string,
  content: string,
  boundary: string
): string {
  return [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${mimeType}; charset=UTF-8`,
    '',
    content,
    `--${boundary}--`,
  ].join('\r\n');
}

export async function createDriveFile(
  accessToken: string,
  params: { name: string; mimeType: string; content: string }
): Promise<DriveFileItem> {
  const boundary = `garden_drive_${Date.now()}`;
  const body = buildMultipartBody(
    { name: params.name, mimeType: params.mimeType },
    params.mimeType,
    params.content,
    boundary
  );

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }
  return (await res.json()) as DriveFileItem;
}

export async function updateDriveFile(
  accessToken: string,
  fileId: string,
  params: { name?: string; mimeType: string; content: string }
): Promise<DriveFileItem> {
  const boundary = `garden_drive_${Date.now()}`;
  const metadata: Record<string, unknown> = {};
  if (params.name) metadata.name = params.name;

  const body = buildMultipartBody(metadata, params.mimeType, params.content, boundary);

  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }
  return (await res.json()) as DriveFileItem;
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }
}

export async function downloadDriveFileText(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }
  return res.text();
}

export async function downloadDriveFileAsDataUrl(
  accessToken: string,
  fileId: string,
  fallbackMime: string
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    handleDriveResponseError(res.status, await res.text());
  }
  const blob = await res.blob();
  const rawMime = (blob.type && blob.type !== 'application/octet-stream'
    ? blob.type
    : fallbackMime
  )
    .split(';')[0]
    .trim()
    .toLowerCase();

  const normalizedMime =
    rawMime === 'audio/mp3'
      ? 'audio/mpeg'
      : rawMime === 'audio/x-m4a' || rawMime === 'audio/m4a'
        ? 'audio/mp4'
        : rawMime === 'image/jpg'
          ? 'image/jpeg'
          : rawMime;

  const typedBlob = new Blob([blob], { type: normalizedMime });

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to convert Drive file'));
    reader.readAsDataURL(typedBlob);
  });
}

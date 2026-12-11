import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { DEFAULT_APP_CONFIG } from './src/data/defaults.ts';
import type { AppConfig, EnvelopeDesign, LetterData } from './src/types/app.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start' ||
  (process.env.NODE_ENV !== 'development' && Boolean(process.env.K_SERVICE));

function resolveWritableDataDir(): string {
  const preferred = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'little-world-data');
    if (!fs.existsSync(fallback)) {
      fs.mkdirSync(fallback, { recursive: true });
    }
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const STORE_PATH = path.join(DATA_DIR, 'garden-store.json');

// Salted scrypt digest for the opening garden passkey (no plaintext secret in source)
const DEFAULT_GARDEN_SALT = 'c9cc54fee3440af619411ea80c18dc81';
const DEFAULT_GARDEN_HASH =
  '384b8116005eab8df7eee37a5aa4b3879ae9c0d8a2992d6309570b7a345fd29c50678cacf6a8d9f59f49115f9e55c098c2a34471134e5537c31c353156802fcb';
const DEFAULT_GARDEN_SESSION_VERSION = 2;

let cachedSessionSecret = process.env.SESSION_SECRET || '';
function getSessionSecret(): string {
  if (cachedSessionSecret) return cachedSessionSecret;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(
        fs.readFileSync(STORE_PATH, 'utf8')
      ) as Partial<PersistedStore>;
      if (typeof raw.sessionSecret === 'string' && raw.sessionSecret.length >= 32) {
        cachedSessionSecret = raw.sessionSecret;
        return cachedSessionSecret;
      }
    }
  } catch {
    // ignore read error
  }
  cachedSessionSecret = crypto.randomBytes(32).toString('hex');
  return cachedSessionSecret;
}

const VIEWER_COOKIE = 'garden_session';
const ADMIN_COOKIE = 'admin_session';

const WELCOME_INTRO_PAYLOAD = {
  heading: 'Hey, Shriya! ☀️',
  subheading:
    'Welcome to this tiny little corner of the internet, created especially for you.',
  body: `You know, the world can sometimes get a little overwhelming, so I wanted to create a place where you can forget everything for a while, smile a little, play around and feel just how precious you truly are.

There are little surprises waiting for you, a fun pani puri challenge, beautiful letters, a cake to decorate and a few words that I hope you'll always remember.

Nothing extraordinary, just a little collection of happiness, wrapped in sunflowers and sprinkled with lots of good wishes.

So take a deep breath, leave your worries outside for a moment and come on in!

Because today, this little world belongs to you, Shriya. 🌻`,
  buttonText: "Let's Explore, Sunshine! ♡",
  unlockToast: "I knew you'd find your way here, Shriya! 💛",
  footerQuote: '🌻 "Welcome home, Sunshine. Your little world is waiting for you." 💛',
};

interface AdminCredential {
  salt: string;
  hash: string;
}

interface PersistedStore {
  config: AppConfig;
  adminCredential?: AdminCredential;
  gardenCredential?: AdminCredential;
  gardenSessionVersion?: number;
  sessionSecret?: string;
}

function ensureStorageDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(MEDIA_DIR)) {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  }
}

function sanitizeLoadedConfig(raw: Partial<AppConfig> | undefined): AppConfig {
  const parsed = raw || {};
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
}

function readStore(): PersistedStore {
  ensureStorageDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const initial: PersistedStore = {
      config: sanitizeLoadedConfig(DEFAULT_APP_CONFIG),
      gardenSessionVersion: DEFAULT_GARDEN_SESSION_VERSION,
      sessionSecret: getSessionSecret(),
    };
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      // ignore if storage write fails
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      config: sanitizeLoadedConfig(parsed.config),
      adminCredential: parsed.adminCredential,
      gardenCredential: parsed.gardenCredential,
      gardenSessionVersion:
        typeof parsed.gardenSessionVersion === 'number'
          ? Math.max(parsed.gardenSessionVersion, DEFAULT_GARDEN_SESSION_VERSION)
          : DEFAULT_GARDEN_SESSION_VERSION,
      sessionSecret: parsed.sessionSecret,
    };
  } catch {
    return { config: sanitizeLoadedConfig(DEFAULT_APP_CONFIG) };
  }
}

function writeStore(store: PersistedStore) {
  ensureStorageDirs();
  const toWrite: PersistedStore = {
    ...store,
    sessionSecret: store.sessionSecret || getSessionSecret(),
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(toWrite, null, 2), 'utf8');
}

function hashPassword(password: string, salt?: string): AdminCredential {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifyScryptDigest(
  candidate: string,
  salt: string,
  expectedHex: string
): boolean {
  const derived = crypto.scryptSync(candidate, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifySharedPassword(input: string, store: PersistedStore): boolean {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return false;
  if (store.gardenCredential) {
    return verifyScryptDigest(
      normalized,
      store.gardenCredential.salt,
      store.gardenCredential.hash
    );
  }
  return verifyScryptDigest(normalized, DEFAULT_GARDEN_SALT, DEFAULT_GARDEN_HASH);
}

function verifyGardenPassword(input: string, store: PersistedStore): boolean {
  return verifySharedPassword(input, store);
}

function isAdminConfigured(_store: PersistedStore): boolean {
  return true;
}

function verifyAdminPassword(input: string, store: PersistedStore): boolean {
  return verifySharedPassword(input, store);
}

interface TokenPayload {
  role: 'viewer' | 'admin';
  exp: number;
  v?: number;
}

function signToken(
  role: 'viewer' | 'admin',
  ttlMs: number,
  viewerVersion?: number
): string {
  const payload: TokenPayload =
    role === 'viewer'
      ? { role, exp: Date.now() + ttlMs, v: viewerVersion ?? DEFAULT_GARDEN_SESSION_VERSION }
      : { role, exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(
  token: string | undefined,
  expectedRole: 'viewer' | 'admin',
  expectedViewerVersion?: number
): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (payload.role !== expectedRole) return false;
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return false;
    }
    if (
      expectedRole === 'viewer' &&
      typeof expectedViewerVersion === 'number' &&
      (payload.v ?? 1) !== expectedViewerVersion
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function isRequestHttps(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeMs: number
) {
  const isHttps = isRequestHttps(req);
  const maxAgeSec = Math.floor(maxAgeMs / 1000);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure');
    parts.push('Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response, name: string) {
  const isHttps = isRequestHttps(req);
  const parts = [
    `${name}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure');
    parts.push('Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
    .toString()
    .split(',')[0]
    .trim();
  let appUrlHost = '';
  if (process.env.APP_URL) {
    try {
      appUrlHost = new URL(process.env.APP_URL).host;
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (origin && (host || appUrlHost)) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host && originHost !== appUrlHost) {
        res.status(403).json({ ok: false, message: 'Forbidden origin' });
        return;
      }
    } catch {
      res.status(403).json({ ok: false, message: 'Invalid origin' });
      return;
    }
  }
  next();
}

const attemptsMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: Request, res: Response, keyPrefix: string): boolean {
  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.ip ||
    'unknown';
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const entry = attemptsMap.get(key);
  if (!entry || entry.resetAt < now) {
    attemptsMap.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 25) {
    res.status(429).json({
      ok: false,
      message: 'Too many tries right now. Take a breath and try again soon! 🌻',
    });
    return false;
  }
  entry.count += 1;
  return true;
}

function isViewerAuthenticated(req: Request): boolean {
  const cookies = parseCookies(req);
  if (verifyToken(cookies[ADMIN_COOKIE], 'admin')) return true;
  const store = readStore();
  return verifyToken(
    cookies[VIEWER_COOKIE],
    'viewer',
    store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION
  );
}

function isAdminAuthenticated(req: Request): boolean {
  const cookies = parseCookies(req);
  return verifyToken(cookies[ADMIN_COOKIE], 'admin');
}

function requireViewerSession(req: Request, res: Response, next: NextFunction) {
  if (!isViewerAuthenticated(req)) {
    res.status(401).json({ ok: false, message: 'Garden locked' });
    return;
  }
  next();
}

function requireAdminSession(req: Request, res: Response, next: NextFunction) {
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ ok: false, message: 'Developer sign-in required' });
    return;
  }
  next();
}

function buildViewerPayload(config: AppConfig) {
  const activeLetter: LetterData =
    config.savedLetters.find((l) => l.id === config.activeLetterId) ||
    config.savedLetters[0];
  const activeEnvelope: EnvelopeDesign =
    config.envelopes.find((e) => e.id === activeLetter.envelopeId) ||
    config.envelopes[0];

  return {
    welcomeIntro: WELCOME_INTRO_PAYLOAD,
    personalization: config.personalization,
    design: config.design,
    audio: config.audio,
    sections: config.sections,
    transitionStyle: config.transitionStyle,
    paniPuri: config.paniPuri,
    finalLetter: activeLetter,
    finalEnvelope: activeEnvelope,
    finalCake: config.cake,
  };
}

function sanitizeMediaId(raw: string): string | null {
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(raw)) return null;
  return raw;
}

function resolveSafeMediaPath(id: string): string | null {
  const safeId = sanitizeMediaId(id);
  if (!safeId) return null;
  const resolved = path.resolve(MEDIA_DIR, `${safeId}.json`);
  if (!resolved.startsWith(MEDIA_DIR + path.sep)) return null;
  return resolved;
}

async function startServer() {
  ensureStorageDirs();
  readStore();
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ── Public / Viewer Session Endpoints ──────────────────────────────────────
  app.get('/api/session', (req, res) => {
    const authenticated = isViewerAuthenticated(req);
    res.json({
      authenticated,
      welcomeIntro: authenticated ? WELCOME_INTRO_PAYLOAD : null,
    });
  });

  app.post('/api/unlock', verifySameOrigin, (req, res) => {
    const store = readStore();
    const token = signToken(
      'viewer',
      7 * 24 * 60 * 60 * 1000,
      store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION
    );
    setSessionCookie(req, res, VIEWER_COOKIE, token, 7 * 24 * 60 * 60 * 1000);
    res.json({
      ok: true,
      welcomeIntro: WELCOME_INTRO_PAYLOAD,
    });
  });

  app.post('/api/lock', verifySameOrigin, (req, res) => {
    clearSessionCookie(req, res, VIEWER_COOKIE);
    res.json({ ok: true });
  });

  app.get('/api/viewer/garden', requireViewerSession, (_req, res) => {
    const store = readStore();
    res.json(buildViewerPayload(store.config));
  });

  // ── Media Serving (Authenticated Viewers & Developers) ─────────────────────
  app.get('/api/media/:id', requireViewerSession, (req, res) => {
    const filePath = resolveSafeMediaPath(req.params.id);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ ok: false, message: 'Media not found' });
      return;
    }
    try {
      const payload = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
        mime: string;
        base64: string;
      };
      const buf = Buffer.from(payload.base64, 'base64');
      res.setHeader('Content-Type', payload.mime);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(buf);
    } catch {
      res.status(500).json({ ok: false, message: 'Failed to read media' });
    }
  });

  // ── Private Developer / Admin Authentication ───────────────────────────────
  app.get('/api/admin/status', (req, res) => {
    const store = readStore();
    res.json({
      configured: isAdminConfigured(store),
      authenticated: isAdminAuthenticated(req),
      envAdminManaged: false,
      customGardenPasskey: Boolean(store.gardenCredential),
    });
  });

  app.post('/api/admin/claim', verifySameOrigin, (req, res) => {
    if (!checkRateLimit(req, res, 'admin-claim')) return;
    const store = readStore();
    if (isAdminConfigured(store)) {
      res.status(403).json({
        ok: false,
        message: 'Developer password is already configured.',
      });
      return;
    }
    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6) {
      res.status(400).json({
        ok: false,
        message: 'Please choose a developer password of at least 6 characters.',
      });
      return;
    }
    store.adminCredential = hashPassword(password);
    writeStore(store);
    const adminToken = signToken('admin', 7 * 24 * 60 * 60 * 1000);
    const viewerToken = signToken(
      'viewer',
      7 * 24 * 60 * 60 * 1000,
      store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION
    );
    setSessionCookie(req, res, ADMIN_COOKIE, adminToken, 7 * 24 * 60 * 60 * 1000);
    setSessionCookie(
      req,
      res,
      VIEWER_COOKIE,
      viewerToken,
      7 * 24 * 60 * 60 * 1000
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/login', verifySameOrigin, (req, res) => {
    if (!checkRateLimit(req, res, 'admin-login')) return;
    const store = readStore();
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPassword(password, store)) {
      res.status(401).json({
        ok: false,
        message: 'Incorrect developer password.',
      });
      return;
    }
    const adminToken = signToken('admin', 7 * 24 * 60 * 60 * 1000);
    const viewerToken = signToken(
      'viewer',
      7 * 24 * 60 * 60 * 1000,
      store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION
    );
    setSessionCookie(req, res, ADMIN_COOKIE, adminToken, 7 * 24 * 60 * 60 * 1000);
    setSessionCookie(
      req,
      res,
      VIEWER_COOKIE,
      viewerToken,
      7 * 24 * 60 * 60 * 1000
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/logout', verifySameOrigin, (req, res) => {
    clearSessionCookie(req, res, ADMIN_COOKIE);
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/passkey',
    verifySameOrigin,
    requireAdminSession,
    (req, res) => {
      const raw =
        typeof req.body?.passkey === 'string'
          ? req.body.passkey.trim().toLowerCase()
          : '';
      if (raw.length < 3 || raw.length > 80) {
        res.status(400).json({
          ok: false,
          message: 'Passkey must be between 3 and 80 characters.',
        });
        return;
      }
      const store = readStore();
      store.gardenCredential = hashPassword(raw);
      delete store.adminCredential;
      store.gardenSessionVersion =
        (store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION) + 1;
      writeStore(store);
      const viewerToken = signToken(
        'viewer',
        7 * 24 * 60 * 60 * 1000,
        store.gardenSessionVersion
      );
      setSessionCookie(
        req,
        res,
        VIEWER_COOKIE,
        viewerToken,
        7 * 24 * 60 * 60 * 1000
      );
      res.json({ ok: true, customGardenPasskey: true });
    }
  );

  app.post(
    '/api/admin/password',
    verifySameOrigin,
    requireAdminSession,
    (req, res) => {
      const store = readStore();
      const currentPassword =
        typeof req.body?.currentPassword === 'string'
          ? req.body.currentPassword
          : '';
      const newPassword =
        typeof req.body?.newPassword === 'string'
          ? req.body.newPassword.trim().toLowerCase()
          : '';
      if (!verifySharedPassword(currentPassword, store)) {
        res.status(401).json({
          ok: false,
          message: 'Current password is incorrect.',
        });
        return;
      }
      if (newPassword.length < 3 || newPassword.length > 80) {
        res.status(400).json({
          ok: false,
          message: 'New password must be between 3 and 80 characters.',
        });
        return;
      }
      store.gardenCredential = hashPassword(newPassword);
      delete store.adminCredential;
      store.gardenSessionVersion =
        (store.gardenSessionVersion || DEFAULT_GARDEN_SESSION_VERSION) + 1;
      writeStore(store);
      const viewerToken = signToken(
        'viewer',
        7 * 24 * 60 * 60 * 1000,
        store.gardenSessionVersion
      );
      setSessionCookie(
        req,
        res,
        VIEWER_COOKIE,
        viewerToken,
        7 * 24 * 60 * 60 * 1000
      );
      res.json({ ok: true });
    }
  );

  // ── Protected Developer Config & Media Endpoints ───────────────────────────
  app.get('/api/admin/config', requireAdminSession, (_req, res) => {
    const store = readStore();
    const { adminPin: _omit, ...safeConfig } = store.config;
    res.json({ ok: true, config: safeConfig });
  });

  app.put(
    '/api/admin/config',
    verifySameOrigin,
    requireAdminSession,
    (req, res) => {
      const store = readStore();
      const incoming = req.body?.config as Partial<AppConfig> | undefined;
      if (!incoming || typeof incoming !== 'object') {
        res.status(400).json({ ok: false, message: 'Invalid config payload' });
        return;
      }
      store.config = sanitizeLoadedConfig({
        ...incoming,
        adminPin: store.config.adminPin,
      });
      writeStore(store);
      const { adminPin: _omit, ...safeConfig } = store.config;
      res.json({ ok: true, config: safeConfig });
    }
  );

  app.post(
    '/api/admin/media',
    verifySameOrigin,
    requireAdminSession,
    (req, res) => {
      const dataUrl =
        typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const match = dataUrl.match(
        /^data:((?:image\/(?:png|jpeg|jpg|webp|gif))|(?:audio\/(?:mpeg|mp3|wav|x-wav|ogg|mp4|m4a|x-m4a|aac|webm)));base64,([A-Za-z0-9+/=]+)$/
      );
      if (!match) {
        res.status(400).json({
          ok: false,
          message: 'Unsupported image or audio format.',
        });
        return;
      }
      const mime = match[1];
      const base64 = match[2];
      const approxBytes = Math.floor((base64.length * 3) / 4);
      if (approxBytes > 10 * 1024 * 1024) {
        res.status(413).json({
          ok: false,
          message: 'Uploaded file exceeds 10MB limit.',
        });
        return;
      }
      const rawId =
        typeof req.body?.id === 'string' && req.body.id
          ? req.body.id
          : `asset-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const filePath = resolveSafeMediaPath(rawId);
      if (!filePath) {
        res.status(400).json({ ok: false, message: 'Invalid asset ID' });
        return;
      }
      fs.writeFileSync(filePath, JSON.stringify({ mime, base64 }), 'utf8');
      res.json({ ok: true, id: rawId, url: `/api/media/${rawId}` });
    }
  );

  app.delete(
    '/api/admin/media/:id',
    verifySameOrigin,
    requireAdminSession,
    (req, res) => {
      const filePath = resolveSafeMediaPath(req.params.id);
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/reset',
    verifySameOrigin,
    requireAdminSession,
    (_req, res) => {
      const store = readStore();
      store.config = sanitizeLoadedConfig(DEFAULT_APP_CONFIG);
      writeStore(store);
      const { adminPin: _omit, ...safeConfig } = store.config;
      res.json({ ok: true, config: safeConfig });
    }
  );

  // ── Vite Dev Middleware / Static Production Assets ─────────────────────────
  if (!IS_PROD) {
    app.get('/assets/*.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(
        "if (typeof window !== 'undefined') { fetch(window.location.href, { cache: 'reload' }).catch(function(){}).finally(function(){ window.location.reload(); }); }\nexport default function () { return null; }\n"
      );
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use('/assets', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error('Unhandled server error:', err);
      res.status(500).json({ ok: false, message: 'Server error' });
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Garden server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

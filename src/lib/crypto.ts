import type { Atlas } from './types';

// הנתונים נשמרים באתר רק בצורה מוצפנת (AES-GCM 256, מפתח שנגזר מהקוד ב-PBKDF2).
// בלי הקוד הנכון אי אפשר לקרוא אותם, גם אם מורידים את הקובץ ישירות.

interface Envelope {
  v: number;
  kdf: string;
  iter: number;
  salt: string;
  iv: string;
  ct: string;
}

const SESSION_KEY = 'justice-atlas:code';

const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const normalizeCode = (code: string) => code.trim().normalize('NFKC').toUpperCase();

let envelopePromise: Promise<Envelope> | null = null;

function loadEnvelope(): Promise<Envelope> {
  if (!envelopePromise) {
    envelopePromise = fetch(`${import.meta.env.BASE_URL}data/atlas.enc.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error('קובץ הנתונים לא נמצא');
      return r.json() as Promise<Envelope>;
    });
    envelopePromise.catch(() => (envelopePromise = null));
  }
  return envelopePromise;
}

export class WrongCodeError extends Error {}

/* ---------- הכספת: דיוקנאות ומדיה אישית, מוצפנים באותו מפתח ---------- */

let vaultKey: CryptoKey | null = null;
const vaultCache = new Map<string, Promise<string | null>>();

/** מחזיר כתובת blob לקובץ מהכספת (למשל people/22.webp), או null אם אין קובץ כזה */
export function vaultUrl(path: string, type?: string): Promise<string | null> {
  const hit = vaultCache.get(path);
  if (hit) return hit;
  const p = (async () => {
    if (!vaultKey) return null;
    const r = await fetch(`${import.meta.env.BASE_URL}vault/${path}.bin`);
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, vaultKey, buf.slice(12));
    const mime = type ?? (path.endsWith('.webp') ? 'image/webp' : path.endsWith('.mp4') ? 'video/mp4' : path.endsWith('.mp3') ? 'audio/mpeg' : 'application/octet-stream');
    return URL.createObjectURL(new Blob([plain], { type: mime }));
  })().catch(() => null);
  vaultCache.set(path, p);
  return p;
}

export async function unlock(code: string): Promise<Atlas> {
  const env = await loadEnvelope();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizeCode(code)), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(env.salt), iterations: env.iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, key, fromB64(env.ct));
  } catch {
    throw new WrongCodeError('הקוד שגוי');
  }
  vaultKey = key;
  vaultCache.clear();
  return JSON.parse(new TextDecoder().decode(plain)) as Atlas;
}

export const rememberCode = (code: string) => {
  try {
    sessionStorage.setItem(SESSION_KEY, normalizeCode(code));
  } catch {
    /* מצב פרטי */
  }
};

export const storedCode = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

export const forgetCode = () => {
  vaultKey = null;
  vaultCache.forEach((p) => p.then((u) => u && URL.revokeObjectURL(u)));
  vaultCache.clear();
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* */
  }
};

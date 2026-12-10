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
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* */
  }
};

// עזר משותף לסקריפטים של צילומי מסך ובדיקות: פותח Chromium מקומי, נכנס לאטלס עם הקוד מ-.env.local.
import { chromium } from 'playwright';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BASE = process.env.ATLAS_URL ?? 'http://localhost:5179/';

export function executable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    const p = join(cache, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
    if (existsSync(p)) return p;
  }
  return undefined;
}

export function accessCode() {
  if (process.env.ACCESS_CODE) return process.env.ACCESS_CODE;
  const m = readFileSync(join(ROOT, '.env.local'), 'utf8').match(/^ACCESS_CODE=(.+)$/m);
  return m[1].trim();
}

export async function launch() {
  return chromium.launch({ executablePath: executable() });
}

/** הקשר דפדפן חדש, פתוח אחרי הקוד. אפשר להעביר localStorage התחלתי (למשל כדי לדלג על מסך הפתיחה). */
export async function openAtlas(browser, { width = 1280, height = 900, storage = {}, reducedMotion = 'no-preference', mobile = false, blockStorage = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion, isMobile: mobile, hasTouch: mobile, locale: 'he-IL' });
  await ctx.addInitScript((s) => {
    try {
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    } catch {
      /* */
    }
  }, storage);
  // מדמה דפדפן שחוסם localStorage: כל גישה זורקת שגיאה
  if (blockStorage)
    await ctx.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('localStorage blocked', 'SecurityError');
        },
      });
    });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.fill('#code', accessCode());
  await page.keyboard.press('Enter');
  await page.waitForSelector('header.header', { timeout: 30000 });
  return { ctx, page };
}

export async function go(page, hash, wait = 900) {
  await page.evaluate((h) => (window.location.hash = h), hash);
  await page.waitForTimeout(wait);
}

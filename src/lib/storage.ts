// localStorage בטוח: אם האחסון חסום (גלישה פרטית, הגדרות דפדפן), האתר מתנהג כמו בביקור ראשון ולא קורס.
export function getItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string | null): void {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* האחסון לא זמין: ממשיכים בלי לשמור */
  }
}

export const KEYS = {
  tourSeen: 'atlas_tour_seen',
  perspective: 'atlas_perspective',
  agentDismissed: 'atlas_agent_dismissed',
} as const;

// localStorage בטוח: אם האחסון חסום (גלישה פרטית, הגדרות דפדפן), האתר מתנהג כמו בביקור ראשון ולא קורס.
// כשהאחסון חסום, שומרים בזיכרון עד רענון הדף, כדי שמסך הפתיחה לא יחזור בכל מעבר בין עמודים
const memory = new Map<string, string>();

export function getItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

export function setItem(key: string, value: string | null): void {
  if (value == null) memory.delete(key);
  else memory.set(key, value);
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

import type { MetricKey, SectionKey } from './types';

export const METRIC_LABEL: Record<MetricKey, string> = {
  opened: 'נפתחו',
  closed: 'נסגרו',
  inventory: 'מלאי',
  sla: 'עמידה ב-SLA',
  digital: 'פניות בערוץ דיגיטלי',
  satisfaction: 'שביעות רצון',
};

export const METRIC_KEYS: MetricKey[] = ['opened', 'closed', 'inventory', 'sla', 'digital', 'satisfaction'];

export const HR_LABEL: Record<string, string> = {
  standard: 'תקן',
  actual: 'מצבה בפועל',
  vacant: 'לא מאוישים',
  departures: 'עזבו',
  hires: 'נקלטו',
  seniority: 'ותק',
};

export const BREAKDOWN_LABEL: Record<string, string> = {
  lawyers: 'משפטנים',
  admin: 'מנהלה',
  students: 'סטודנטים',
  interns: 'מתמחים',
  veterans: 'אזרחים ותיקים',
  serviceGirls: 'בנות שירות',
  other: 'אחר',
};

export const SECTION_LABEL: Record<SectionKey, string> = {
  general: 'מידע כללי וייעוד',
  services: 'שירותים עיקריים',
  serviceData: 'נתוני שירותים',
  intl: 'מדדים בין-לאומיים',
  hr: 'כוח אדם',
  hrBreakdown: 'פילוח כוח אדם',
  budget: 'תקציב',
  events: 'אירועים צפויים',
  analysis: 'ניתוח ופערים',
  unitMetrics: 'מדדי היחידה',
};

export const FORMAT_LABEL: Record<string, string> = {
  json: 'כרטיסייה אינטראקטיבית (נתונים מוטמעים)',
  dom: 'כרטיסייה שמורה (שדות טופס)',
  static: 'מסמך סטטי',
};

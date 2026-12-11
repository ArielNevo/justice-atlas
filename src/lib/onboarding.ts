// פתיחת מסכי ההיכרות (מסך פתיחה, סרט, סיור) מכל מקום באתר, בלי לשתף state בין רכיבים
export type OnboardingKind = 'welcome' | 'film' | 'tour' | 'agent';
export const ONBOARDING_EVENT = 'atlas:onboarding';
export function openOnboarding(kind: OnboardingKind) {
  window.dispatchEvent(new CustomEvent<OnboardingKind>(ONBOARDING_EVENT, { detail: kind }));
}

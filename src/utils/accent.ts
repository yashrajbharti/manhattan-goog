import type { AppTab } from '../types';

export type AccentColor = 'purple' | 'blue' | 'emerald' | 'rose' | 'amber' | 'indigo';

export interface AccentPreset {
  id: AccentColor;
  label: string;
  labelUk: string;
  swatch: string;
  darkSwatch: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'rose', label: 'Rose', labelUk: 'Рожевий', swatch: '#E11D48', darkSwatch: '#F43F5E' },
  { id: 'amber', label: 'Amber', labelUk: 'Бурштиновий', swatch: '#D97706', darkSwatch: '#F59E0B' },
  { id: 'blue', label: 'Blue', labelUk: 'Синій', swatch: '#2563EB', darkSwatch: '#3B82F6' },
  { id: 'emerald', label: 'Emerald', labelUk: 'Смарагдовий', swatch: '#059669', darkSwatch: '#10B981' },
  { id: 'purple', label: 'Purple', labelUk: 'Фіолетовий', swatch: '#7C3AED', darkSwatch: '#8B5CF6' },
  { id: 'indigo', label: 'Indigo', labelUk: 'Індиго', swatch: '#4F46E5', darkSwatch: '#6366F1' },
];

/**
 * 4 Google colors mapped across the 4 primary tabs:
 * Interview -> Rose, Google Roles -> Amber, Resumes -> Blue, Tracker -> Emerald.
 */
export const TAB_ACCENT_MAP: Record<AppTab, AccentColor> = {
  practice: 'rose',
  jobs: 'amber',
  resumes: 'blue',
  tracker: 'emerald',
};

export function getTabAccent(tab: AppTab): AccentColor {
  return TAB_ACCENT_MAP[tab] ?? 'rose';
}

const VALID_ACCENTS = new Set<string>(ACCENT_PRESETS.map((p) => p.id));

export function resolveInitialAccent(stored: string | null | undefined): AccentColor {
  if (stored && VALID_ACCENTS.has(stored)) {
    return stored as AccentColor;
  }
  return 'rose';
}

export function getAccentThemeColor(accent: AccentColor, theme: 'light' | 'dark'): string {
  const preset = ACCENT_PRESETS.find((p) => p.id === accent) ?? ACCENT_PRESETS[0];
  return theme === 'dark' ? preset.darkSwatch : preset.swatch;
}

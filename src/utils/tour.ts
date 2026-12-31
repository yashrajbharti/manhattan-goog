import { INTERVIEW_QUESTIONS } from '../data/interviewQuestions';
import type { AppLanguage } from './i18n';

export const FEATURE_TOUR_STORAGE_KEY = 'gdesk_feature_tour_v1';

export type FeatureTourStepId =
  | 'language'
  | 'profile'
  | 'theme'
  | 'warmup'
  | 'connections'
  | 'streak'
  | 'bank'
  | 'tabs';

export interface FeatureTourStep {
  id: FeatureTourStepId;
  targetSelector: string;
  placement: 'bottom' | 'top';
  title: string;
  description: string;
}

export function shouldAutoStartFeatureTour(
  storedValue: string | null | undefined
): boolean {
  return storedValue !== 'completed';
}

export function loadFeatureTourCompleted(): boolean {
  try {
    return !shouldAutoStartFeatureTour(
      window.localStorage.getItem(FEATURE_TOUR_STORAGE_KEY)
    );
  } catch {
    return false;
  }
}

export function markFeatureTourCompleted(): void {
  try {
    window.localStorage.setItem(FEATURE_TOUR_STORAGE_KEY, 'completed');
  } catch {
    // ignore storage quota / private-mode errors
  }
}

export function getFeatureTourSteps(
  lang: AppLanguage,
  totalQuestions: number = INTERVIEW_QUESTIONS.length
): FeatureTourStep[] {
  if (lang === 'uk') {
    return [
      {
        id: 'language',
        targetSelector: '[data-testid="tour-language"]',
        placement: 'bottom',
        title: 'Перемикач мови (EN / UA)',
        description:
          'Миттєво перемикайте інтерфейс між англійською та українською мовами у будь-який момент.',
      },
      {
        id: 'profile',
        targetSelector: '[data-testid="open-profile-switcher-btn"]',
        placement: 'bottom',
        title: 'Профіль та напрями',
        description:
          'Змінюйте ім’я або обирайте будь-які 2 напрями — HR, PM, інженерія ПЗ чи продуктовий дизайн — у будь-який момент.',
      },
      {
        id: 'theme',
        targetSelector: '[data-testid="tour-theme"]',
        placement: 'bottom',
        title: 'Світла й темна тема',
        description:
          'Обирайте комфортну світлу або темну тему — кожен розділ також має власний акцентний колір.',
      },
      {
        id: 'warmup',
        targetSelector: '[data-testid="grind-tab-warmup"]',
        placement: 'bottom',
        title: 'Interview Warmup',
        description:
          'Проходьте щоденну розминку з 5 питань за обраними напрямами, слухайте озвучення природним голосом у браузері та отримуйте миттєвий аналіз STAR.',
      },
      {
        id: 'connections',
        targetSelector: '[data-testid="grind-tab-connections"]',
        placement: 'bottom',
        title: 'Контакти (LinkedIn)',
        description:
          'Ведіть список контактів у Google, копіюйте готові привітання одним кліком і відстежуйте щоденну ціль нетворкінгу.',
      },
      {
        id: 'streak',
        targetSelector: '[data-testid="grind-tab-streak"]',
        placement: 'bottom',
        title: 'Серія та заморозка днів',
        description:
          'Стежте за щоденною серією в календарі — перерви до 3 днів автоматично захищаються заморозкою серії.',
      },
      {
        id: 'bank',
        targetSelector: '[data-testid="open-question-bank-btn"]',
        placement: 'bottom',
        title: `Усі ${totalQuestions} питань і відповідей`,
        description: `Шукайте серед ${totalQuestions} питань Google (HR, PM, інженерія, дизайн, STAR та конфліктні ситуації), переглядайте зразки відповідей і позначайте пройдені.`,
      },
      {
        id: 'tabs',
        targetSelector: '[data-testid="floating-bottom-nav"]',
        placement: 'top',
        title: 'Ваші 4 основні розділи',
        description:
          'Переходьте між практикою інтерв’ю, ролями Google NYC/Remote з картою, базовими резюме та трекером ліміту 3 заявки за 30 днів.',
      },
    ];
  }

  return [
    {
      id: 'language',
      targetSelector: '[data-testid="tour-language"]',
      placement: 'bottom',
      title: 'Switch Language (EN / UA)',
      description:
        'Toggle the entire workspace between English and Ukrainian anytime right from the top bar.',
    },
    {
      id: 'profile',
      targetSelector: '[data-testid="open-profile-switcher-btn"]',
      placement: 'bottom',
      title: 'Profile & Target Tracks',
      description:
        'Update your name or swap between any 2 tracks — HR, PM, Software Engineer, or Product Designer — anytime.',
    },
    {
      id: 'theme',
      targetSelector: '[data-testid="tour-theme"]',
      placement: 'bottom',
      title: 'Light & Dark Theme',
      description:
        'Switch between crisp daylight and comfortable dark mode — each section also adapts with its own accent color.',
    },
    {
      id: 'warmup',
      targetSelector: '[data-testid="grind-tab-warmup"]',
      placement: 'bottom',
      title: 'Interview Warmup',
      description:
        'Practice 5 balanced Google questions for your selected tracks out loud with lifelike in-browser Read Aloud voices and instant STAR insights.',
    },
    {
      id: 'connections',
      targetSelector: '[data-testid="grind-tab-connections"]',
      placement: 'bottom',
      title: 'Connections',
      description:
        'Track Google peers and recruiters on LinkedIn with editable, one-click copy intro notes and daily outreach goals.',
    },
    {
      id: 'streak',
      targetSelector: '[data-testid="grind-tab-streak"]',
      placement: 'bottom',
      title: 'Daily Streak & Freezes',
      description:
        'Keep your practice flame going on a monthly calendar — rest gaps up to 3 days are automatically protected with a blue freeze.',
    },
    {
      id: 'bank',
      targetSelector: '[data-testid="open-question-bank-btn"]',
      placement: 'bottom',
      title: `All ${totalQuestions} Q&A Bank`,
      description: `Search ${totalQuestions} role, STAR, and workplace conflict questions with model answers, key terms, and completion checkboxes.`,
    },
    {
      id: 'tabs',
      targetSelector: '[data-testid="floating-bottom-nav"]',
      placement: 'top',
      title: 'Your 4 Main Workspaces',
      description:
        'Jump anytime between Interview practice, Google NYC & Remote Roles with campus map, reusable Resumes, and your 3-per-30-day Tracker.',
    },
  ];
}

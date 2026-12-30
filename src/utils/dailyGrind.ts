import type { ApplicationRow, MonthlyQuotaStatus } from '../types';
import { getTodayIso } from './filters';

export const DAILY_GRIND_STORAGE_KEY = 'gdesk_daily_grind_v2';
export const DEFAULT_DAILY_QUESTIONS_GOAL = 5;
export const DEFAULT_DAILY_CONNECTIONS_GOAL = 3;
export const GOOGLE_MONTHLY_APP_LIMIT = 3;
export const GOOGLE_ROLLING_WINDOW_DAYS = 30;

export interface DailyGrindRecord {
  date: string;
  questionsGoal: number;
  connectionsGoal: number;
  practicedQuestionIdsToday: string[];
  reachedOutContactIdsToday: string[];
}

export function normalizeDailyGrindRecord(
  saved: Partial<DailyGrindRecord> | null | undefined,
  todayIso = getTodayIso()
): DailyGrindRecord {
  const questionsGoal =
    typeof saved?.questionsGoal === 'number' &&
    Number.isFinite(saved.questionsGoal) &&
    saved.questionsGoal >= 1
      ? Math.min(30, Math.round(saved.questionsGoal))
      : DEFAULT_DAILY_QUESTIONS_GOAL;

  const connectionsGoal =
    typeof saved?.connectionsGoal === 'number' &&
    Number.isFinite(saved.connectionsGoal) &&
    saved.connectionsGoal >= 3
      ? Math.min(20, Math.round(saved.connectionsGoal))
      : DEFAULT_DAILY_CONNECTIONS_GOAL;

  if (!saved || saved.date !== todayIso) {
    return {
      date: todayIso,
      questionsGoal,
      connectionsGoal,
      practicedQuestionIdsToday: [],
      reachedOutContactIdsToday: [],
    };
  }

  return {
    date: todayIso,
    questionsGoal,
    connectionsGoal,
    practicedQuestionIdsToday: Array.isArray(saved.practicedQuestionIdsToday)
      ? Array.from(new Set(saved.practicedQuestionIdsToday.filter((id) => typeof id === 'string')))
      : [],
    reachedOutContactIdsToday: Array.isArray(saved.reachedOutContactIdsToday)
      ? Array.from(new Set(saved.reachedOutContactIdsToday.filter((id) => typeof id === 'string')))
      : [],
  };
}

function parseIsoDateUtc(iso: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return null;
  const [y, m, d] = iso.trim().split('-').map(Number);
  const ts = Date.UTC(y, m - 1, d);
  return Number.isNaN(ts) ? null : ts;
}

function formatUtcDateIso(utcMs: number): string {
  const dt = new Date(utcMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes Google's public application policy: max 3 active applications within
 * a rolling 30-day window. Only counts rows that were actually submitted
 * (status !== 'Saved') with a valid dateApplied inside the last 30 days.
 */
export function computeRolling30DayGoogleQuota(
  applications: ApplicationRow[],
  referenceIso = getTodayIso()
): MonthlyQuotaStatus {
  const refUtc = parseIsoDateUtc(referenceIso) ?? parseIsoDateUtc(getTodayIso())!;
  const msPerDay = 86_400_000;
  const windowMs = GOOGLE_ROLLING_WINDOW_DAYS * msPerDay;

  const recent: Array<{ row: ApplicationRow; appliedUtc: number }> = [];

  for (const row of applications) {
    if (row.status === 'Saved') continue;
    const appliedUtc = parseIsoDateUtc(row.dateApplied);
    if (appliedUtc === null) continue;
    const ageMs = refUtc - appliedUtc;
    // Include applications made within [0, 30) days (rolling 30-day window)
    if (ageMs >= 0 && ageMs < windowMs) {
      recent.push({ row, appliedUtc });
    }
  }

  recent.sort((a, b) => a.appliedUtc - b.appliedUtc);

  const used = recent.length;
  const remaining = Math.max(0, GOOGLE_MONTHLY_APP_LIMIT - used);
  const isAtLimit = used >= GOOGLE_MONTHLY_APP_LIMIT;

  let nextSlotUnlockDate: string | null = null;
  if (isAtLimit && recent.length > 0) {
    // When at limit (e.g. 3/3), the oldest in-window application unlocks a slot 30 days after it was submitted.
    // If more than 3 were logged, the (used - limit)th index unlocks the first free slot.
    const unlockingIndex = Math.max(0, used - GOOGLE_MONTHLY_APP_LIMIT);
    const unlockUtc = recent[unlockingIndex].appliedUtc + windowMs;
    nextSlotUnlockDate = formatUtcDateIso(unlockUtc);
  }

  return {
    limit: GOOGLE_MONTHLY_APP_LIMIT,
    windowDays: GOOGLE_ROLLING_WINDOW_DAYS,
    used,
    remaining,
    isAtLimit,
    recentApplications: recent.map((item) => item.row),
    nextSlotUnlockDate,
  };
}

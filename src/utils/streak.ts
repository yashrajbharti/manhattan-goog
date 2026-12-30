import { getTodayIso } from './filters';
import type { DailyGrindRecord } from './dailyGrind';

export const STREAK_HISTORY_STORAGE_KEY = 'gdesk_streak_history_v1';
export const MAX_STREAK_FREEZE_GAP = 3;

export interface DailyActivityEntry {
  questionIds: string[];
  contactIds: string[];
}

export type StreakHistoryMap = Record<string, DailyActivityEntry>;

export type StreakDayStatus = 'active' | 'frozen' | 'empty';

export interface StreakDaySlot {
  dateIso: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  active: boolean;
  frozen: boolean;
  status: StreakDayStatus;
  questionsCount: number;
  connectionsCount: number;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  practicedToday: boolean;
  activeDateIsos: string[];
  frozenDateIsos: string[];
  last7Days: StreakDaySlot[];
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseLocalDateFromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatLocalDateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const dt = parseLocalDateFromIso(iso);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateToIso(dt);
}

export function diffIsoDays(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startUtc = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endUtc = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((endUtc - startUtc) / 86_400_000);
}

export function isActivityEntryActive(entry: DailyActivityEntry | undefined): boolean {
  if (!entry) return false;
  return entry.questionIds.length > 0 || entry.contactIds.length > 0;
}

export type SelectedStreakDayKind = 'active' | 'frozen' | 'today' | 'future' | 'past';

export function classifySelectedStreakDay(
  selectedIso: string,
  todayIso: string,
  isActive: boolean,
  isFrozen: boolean
): SelectedStreakDayKind {
  if (isActive) return 'active';
  if (isFrozen) return 'frozen';
  if (selectedIso === todayIso) return 'today';
  if (selectedIso > todayIso) return 'future';
  return 'past';
}

export function normalizeStreakHistory(
  raw: unknown,
  dailyGrind?: DailyGrindRecord | null
): StreakHistoryMap {
  const clean: StreakHistoryMap = {};

  if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (!ISO_RE.test(key) || !val || typeof val !== 'object') continue;
      const obj = val as Partial<DailyActivityEntry>;
      const questionIds = Array.isArray(obj.questionIds)
        ? Array.from(new Set(obj.questionIds.filter((id): id is string => typeof id === 'string')))
        : [];
      const contactIds = Array.isArray(obj.contactIds)
        ? Array.from(new Set(obj.contactIds.filter((id): id is string => typeof id === 'string')))
        : [];
      if (questionIds.length > 0 || contactIds.length > 0) {
        clean[key] = { questionIds, contactIds };
      }
    }
  }

  // Merge current day's dailyGrind activity so existing practice lights up today automatically
  if (dailyGrind && ISO_RE.test(dailyGrind.date)) {
    const existing = clean[dailyGrind.date] ?? { questionIds: [], contactIds: [] };
    const mergedQ = Array.from(
      new Set([...existing.questionIds, ...dailyGrind.practicedQuestionIdsToday])
    );
    const mergedC = Array.from(
      new Set([...existing.contactIds, ...dailyGrind.reachedOutContactIdsToday])
    );
    if (mergedQ.length > 0 || mergedC.length > 0) {
      clean[dailyGrind.date] = { questionIds: mergedQ, contactIds: mergedC };
    }
  }

  return clean;
}

export function recordStreakActivity(
  history: StreakHistoryMap,
  dateIso: string,
  payload: { questionId?: string; contactId?: string }
): StreakHistoryMap {
  if (!ISO_RE.test(dateIso)) return history;
  const existing = history[dateIso] ?? { questionIds: [], contactIds: [] };
  const questionIds = payload.questionId
    ? Array.from(new Set([...existing.questionIds, payload.questionId]))
    : existing.questionIds;
  const contactIds = payload.contactId
    ? Array.from(new Set([...existing.contactIds, payload.contactId]))
    : existing.contactIds;

  return {
    ...history,
    [dateIso]: { questionIds, contactIds },
  };
}

export function computeStreakStats(
  history: StreakHistoryMap,
  todayIso = getTodayIso(),
  locale = 'en-US'
): StreakStats {
  const activeDates = Object.keys(history)
    .filter((iso) => ISO_RE.test(iso) && isActivityEntryActive(history[iso]))
    .sort();

  const activeSet = new Set(activeDates);
  const frozenSet = new Set<string>();
  const practicedToday = activeSet.has(todayIso);

  // Mark any 1..MAX_STREAK_FREEZE_GAP missed days strictly between two active days as frozen (blue fire)
  for (let i = 1; i < activeDates.length; i += 1) {
    const prev = activeDates[i - 1];
    const curr = activeDates[i];
    const gap = diffIsoDays(prev, curr) - 1;
    if (gap >= 1 && gap <= MAX_STREAK_FREEZE_GAP) {
      for (let step = 1; step <= gap; step += 1) {
        frozenSet.add(shiftIsoDate(prev, step));
      }
    }
  }

  // Filter active dates up to today to compute active current streak & pending freeze bridge to today
  const activeUpToToday = activeDates.filter((iso) => iso <= todayIso);
  let currentStreak = 0;

  if (activeUpToToday.length > 0) {
    const latest = activeUpToToday[activeUpToToday.length - 1];
    const missedBeforeToday = diffIsoDays(latest, todayIso) - 1;
    // Today still preserves the streak if at most MAX_STREAK_FREEZE_GAP days have passed since latest
    if (latest === todayIso || (missedBeforeToday >= 0 && missedBeforeToday <= MAX_STREAK_FREEZE_GAP - 1)) {
      // If latest < todayIso, mark the missed days strictly between latest and today as frozen (blue fire)
      if (latest < todayIso) {
        for (let step = 1; step <= missedBeforeToday; step += 1) {
          frozenSet.add(shiftIsoDate(latest, step));
        }
      }
      // Walk backward through activeUpToToday while consecutive active gaps stay <= MAX_STREAK_FREEZE_GAP
      currentStreak = 1;
      for (let i = activeUpToToday.length - 2; i >= 0; i -= 1) {
        const gap = diffIsoDays(activeUpToToday[i], activeUpToToday[i + 1]) - 1;
        if (gap <= MAX_STREAK_FREEZE_GAP) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  // Longest streak (count of active practiced days connected by <= MAX_STREAK_FREEZE_GAP freeze gaps)
  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < activeDates.length; i += 1) {
    if (i === 0) {
      running = 1;
    } else {
      const gap = diffIsoDays(activeDates[i - 1], activeDates[i]) - 1;
      running = gap <= MAX_STREAK_FREEZE_GAP ? running + 1 : 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  // Rolling 7-day strip ending on today
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const last7Days: StreakDaySlot[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = shiftIsoDate(todayIso, offset);
    const dt = parseLocalDateFromIso(iso);
    const entry = history[iso];
    const questionsCount = entry?.questionIds.length ?? 0;
    const connectionsCount = entry?.contactIds.length ?? 0;
    const active = questionsCount > 0 || connectionsCount > 0;
    const frozen = !active && frozenSet.has(iso);
    const status: StreakDayStatus = active ? 'active' : frozen ? 'frozen' : 'empty';
    last7Days.push({
      dateIso: iso,
      weekdayShort: weekdayFormatter.format(dt).slice(0, 2),
      dayNumber: dt.getDate(),
      isToday: iso === todayIso,
      active,
      frozen,
      status,
      questionsCount,
      connectionsCount,
    });
  }

  return {
    currentStreak,
    longestStreak,
    totalActiveDays: activeDates.length,
    practicedToday,
    activeDateIsos: activeDates,
    frozenDateIsos: Array.from(frozenSet).sort(),
    last7Days,
  };
}

import React, { useMemo, useState } from 'react';
import type { DayButton } from 'react-day-picker';
import {
  CalendarCheck2,
  CalendarDays,
  Flame,
  Mic,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Calendar, CalendarDayButton } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  classifySelectedStreakDay,
  formatLocalDateToIso,
  MAX_STREAK_FREEZE_GAP,
  parseLocalDateFromIso,
  type StreakHistoryMap,
  type StreakStats,
} from '../utils/streak';
import type { AppLanguage } from '../utils/i18n';

interface StreakPanelProps {
  history: StreakHistoryMap;
  stats: StreakStats;
  todayIso: string;
  lang: AppLanguage;
  onStartPractice: () => void;
}

export const StreakPanel: React.FC<StreakPanelProps> = ({
  history,
  stats,
  todayIso,
  lang,
  onStartPractice,
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(() => parseLocalDateFromIso(todayIso));
  const [displayMonth, setDisplayMonth] = useState<Date>(() => parseLocalDateFromIso(todayIso));

  const activeSet = useMemo(() => new Set(stats.activeDateIsos), [stats.activeDateIsos]);
  const frozenSet = useMemo(() => new Set(stats.frozenDateIsos), [stats.frozenDateIsos]);

  const selectedIso = formatLocalDateToIso(selectedDate);
  const selectedEntry = history[selectedIso];
  const selectedQCount = selectedEntry?.questionIds.length ?? 0;
  const selectedCCount = selectedEntry?.contactIds.length ?? 0;
  const selectedIsActive = selectedQCount > 0 || selectedCCount > 0;
  const selectedIsFrozen = !selectedIsActive && frozenSet.has(selectedIso);
  const selectedDayKind = classifySelectedStreakDay(
    selectedIso,
    todayIso,
    selectedIsActive,
    selectedIsFrozen
  );
  const selectedIsToday = selectedDayKind === 'today' || selectedIso === todayIso;
  const selectedIsFuture = selectedDayKind === 'future';

  const todayDate = useMemo(() => parseLocalDateFromIso(todayIso), [todayIso]);
  const isViewingTodayMonth =
    displayMonth.getFullYear() === todayDate.getFullYear() &&
    displayMonth.getMonth() === todayDate.getMonth();

  const { monthActiveCount, monthFrozenCount, daysInDisplayMonth } = useMemo(() => {
    const y = displayMonth.getFullYear();
    const m = displayMonth.getMonth();
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
    return {
      monthActiveCount: stats.activeDateIsos.filter((iso) => iso.startsWith(prefix)).length,
      monthFrozenCount: stats.frozenDateIsos.filter((iso) => iso.startsWith(prefix)).length,
      daysInDisplayMonth: new Date(y, m + 1, 0).getDate(),
    };
  }, [displayMonth, stats.activeDateIsos, stats.frozenDateIsos]);

  const monthProgressPct = Math.min(
    100,
    Math.round((monthActiveCount / Math.max(1, daysInDisplayMonth)) * 100)
  );

  const formattedSelectedDate = useMemo(() => {
    return new Intl.DateTimeFormat(lang === 'uk' ? 'uk-UA' : 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(selectedDate);
  }, [selectedDate, lang]);

  const StreakDayButton = useMemo(() => {
    const CustomDayButton = ({
      day,
      modifiers,
      className,
      children,
      ...rest
    }: React.ComponentProps<typeof DayButton>) => {
      const iso = formatLocalDateToIso(day.date);
      const isPracticed = activeSet.has(iso);
      const isFrozen = !isPracticed && frozenSet.has(iso);
      const isToday = iso === todayIso;
      const isPastOrToday = iso <= todayIso;
      const isFuture = iso > todayIso;
      const isSelected = Boolean(modifiers.selected);
      const isOutside = Boolean(modifiers.outside);

      return (
        <CalendarDayButton
          day={day}
          modifiers={modifiers}
          className={cn(
            'relative flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-[13px] font-bold transition-[transform,box-shadow,background-color,border-color] duration-100 sm:h-14 sm:gap-1 sm:rounded-2xl sm:text-sm',
            isOutside &&
              'border-transparent bg-transparent text-muted-foreground/30 shadow-none hover:bg-muted/30',
            !isOutside &&
              !isSelected &&
              !isPracticed &&
              !isFrozen &&
              !isToday &&
              !isFuture &&
              'border-border/75 bg-background/70 text-foreground/90 hover:border-primary/45 hover:bg-muted/70',
            !isOutside &&
              !isSelected &&
              isFuture &&
              'border-border/45 bg-muted/25 text-muted-foreground hover:border-border hover:bg-muted/55',
            isPracticed &&
              !isSelected &&
              'border-primary/50 bg-primary/14 text-foreground shadow-[0_2px_0_var(--primary-ledge)] hover:bg-primary/20 dark:bg-primary/18',
            isFrozen &&
              !isSelected &&
              'border-sky-500/50 bg-sky-500/14 text-foreground shadow-[0_2px_0_rgba(2,132,199,0.35)] hover:bg-sky-500/20 dark:border-sky-400/45 dark:bg-sky-400/16',
            isToday &&
              !isSelected &&
              'border-primary bg-primary/[0.08] text-foreground shadow-[0_2px_0_var(--primary-ledge)]',
            isSelected &&
              (isFrozen
                ? 'border-sky-600 bg-sky-500 text-white shadow-[0_4px_0_#0284C7] hover:bg-sky-600 active:translate-y-[3px] active:shadow-none data-[selected-single=true]:bg-sky-500 data-[selected-single=true]:text-white dark:data-[selected-single=true]:bg-sky-500'
                : 'border-primary bg-primary text-primary-foreground shadow-[0_4px_0_var(--primary-ledge)] hover:bg-[var(--primary-hover)] active:translate-y-[3px] active:shadow-none'),
            className
          )}
          {...rest}
        >
          {isToday && !isSelected && (
            <span
              className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
          )}
          <span className="leading-none tabular-nums">{children}</span>
          {isPracticed && isToday && isSelected ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              role="img"
              data-testid={`calendar-flame-${iso}`}
              data-flame-state="active"
              data-flame-animated="true"
              aria-label={lang === 'uk' ? 'День практики' : 'Practiced day'}
              className="streak-flame-live h-4 w-4 shrink-0 text-primary-foreground sm:h-[18px] sm:w-[18px]"
            >
              <circle cx="9.2" cy="6.2" r="1.05" fill="#FFFFFF" className="streak-spark-a" />
              <circle cx="15.4" cy="5.4" r="0.9" fill="#FFFFFF" className="streak-spark-b" />
              <g className="streak-flame-outer">
                <path
                  d="M12 2.2C12 2.2 15.8 6.4 16.4 9.8C16.7 11.4 16.1 12.6 16.1 12.6C16.8 11.9 17.5 10.9 17.7 9.9C19.2 11.6 19.6 14 19.1 16.2C18.4 19.3 15.6 21.5 12 21.5C8.3 21.5 5.4 19.1 4.9 15.9C4.4 12.6 6.3 9.5 8.6 7.4C8.4 8.7 8.8 9.8 9.5 10.5C9.1 7.6 10.3 4.4 12 2.2Z"
                  fill="#FFFFFF"
                />
              </g>
            </svg>
          ) : isPracticed ? (
            <Flame
              data-testid={`calendar-flame-${iso}`}
              data-flame-state="active"
              data-flame-animated="false"
              className={cn(
                'h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4',
                isSelected ? 'text-primary-foreground' : 'text-primary'
              )}
              aria-label={lang === 'uk' ? 'День практики' : 'Practiced day'}
            />
          ) : isFrozen ? (
            <Flame
              data-testid={`calendar-flame-${iso}`}
              data-flame-state="frozen"
              className={cn(
                'h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4',
                isSelected ? 'text-white' : 'text-sky-500 dark:text-sky-400'
              )}
              aria-label={lang === 'uk' ? 'Заморозка серії' : 'Streak freeze'}
            />
          ) : !isOutside && isPastOrToday ? (
            <Flame
              data-testid={`calendar-flame-${iso}`}
              data-flame-state="empty"
              className={cn(
                'h-3.5 w-3.5 shrink-0 stroke-[1.7] sm:h-4 sm:w-4',
                isSelected
                  ? 'text-primary-foreground/80'
                  : isToday
                    ? 'text-primary/70'
                    : 'text-muted-foreground/35'
              )}
              aria-hidden="true"
            />
          ) : (
            <span className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
          )}
        </CalendarDayButton>
      );
    };
    return CustomDayButton;
  }, [activeSet, frozenSet, todayIso, lang]);

  const streakDayLabel = (n: number) =>
    lang === 'uk'
      ? n === 1
        ? 'день'
        : 'днів'
      : n === 1
        ? 'day'
        : 'days';

  const handleJumpToday = () => {
    setSelectedDate(todayDate);
    setDisplayMonth(todayDate);
  };

  return (
    <div data-testid="streak-panel" className="space-y-4 sm:space-y-5">
      {/* 3 bold tactile stat tiles */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-border bg-card px-2.5 py-3.5 text-center shadow-[0_4px_0_var(--surface-ledge)] sm:flex-row sm:justify-start sm:gap-3.5 sm:px-5 sm:py-4 sm:text-left">
          <span
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 sm:h-11 sm:w-11',
              stats.currentStreak > 0
                ? 'border-primary/45 bg-primary/14 text-primary'
                : 'border-border bg-muted/70 text-muted-foreground'
            )}
            aria-hidden="true"
          >
            <Flame
              className={cn('h-5 w-5', stats.currentStreak > 0 && 'fill-current')}
            />
          </span>
          <div className="mt-1.5 min-w-0 sm:mt-0">
            <div
              data-testid="streak-current-count"
              className="font-mono text-xl font-extrabold leading-none text-foreground tabular-nums sm:text-2xl"
            >
              {stats.currentStreak}
            </div>
            <div className="mt-1 truncate text-[11px] font-bold text-muted-foreground sm:text-xs">
              {lang === 'uk' ? 'Поточна серія' : 'Current streak'}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-border bg-card px-2.5 py-3.5 text-center shadow-[0_4px_0_var(--surface-ledge)] sm:flex-row sm:justify-start sm:gap-3.5 sm:px-5 sm:py-4 sm:text-left">
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-amber-500/45 bg-amber-500/14 text-amber-600 dark:text-amber-400 sm:h-11 sm:w-11"
            aria-hidden="true"
          >
            <Trophy className="h-5 w-5" />
          </span>
          <div className="mt-1.5 min-w-0 sm:mt-0">
            <div
              data-testid="streak-best-count"
              className="font-mono text-xl font-extrabold leading-none text-foreground tabular-nums sm:text-2xl"
            >
              {stats.longestStreak}
            </div>
            <div className="mt-1 truncate text-[11px] font-bold text-muted-foreground sm:text-xs">
              {lang === 'uk' ? 'Найкраща серія' : 'Best streak'}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-border bg-card px-2.5 py-3.5 text-center shadow-[0_4px_0_var(--surface-ledge)] sm:flex-row sm:justify-start sm:gap-3.5 sm:px-5 sm:py-4 sm:text-left">
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-500/45 bg-emerald-500/14 text-emerald-600 dark:text-emerald-400 sm:h-11 sm:w-11"
            aria-hidden="true"
          >
            <CalendarCheck2 className="h-5 w-5" />
          </span>
          <div className="mt-1.5 min-w-0 sm:mt-0">
            <div
              data-testid="streak-total-days"
              className="font-mono text-xl font-extrabold leading-none text-foreground tabular-nums sm:text-2xl"
            >
              {stats.totalActiveDays}
            </div>
            <div className="mt-1 truncate text-[11px] font-bold text-muted-foreground sm:text-xs">
              {lang === 'uk' ? 'Активних днів' : 'Active days'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Tactile Shadcn Calendar + Rich Selected Day Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_316px]">
        <div className="rounded-2xl border-2 border-border bg-card p-3.5 shadow-[0_5px_0_var(--surface-ledge)] sm:p-6">
          <div className="relative">
            {(!selectedIsToday || !isViewingTodayMonth) && (
              <button
                type="button"
                onClick={handleJumpToday}
                className="absolute right-11 top-1 z-20 inline-flex h-8 items-center rounded-lg border-2 border-border bg-background px-2.5 text-[11px] font-bold text-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-muted active:translate-y-[2px] active:shadow-none sm:right-12"
              >
                {lang === 'uk' ? 'Сьогодні' : 'Today'}
              </button>
            )}

            <Calendar
              mode="single"
              selected={selectedDate}
              month={displayMonth}
              onMonthChange={setDisplayMonth}
              onSelect={(d) => {
                if (d) setSelectedDate(d);
              }}
              buttonVariant="outline"
              data-testid="streak-shadcn-calendar"
              className="w-full bg-transparent p-0 [--cell-size:--spacing(11)]"
              classNames={{
                root: 'w-full',
                months: 'relative flex w-full flex-col gap-4',
                month: 'flex w-full flex-col gap-3',
                month_caption:
                  'flex h-10 w-full items-center justify-center px-12',
                caption_label:
                  'font-display text-base font-extrabold tracking-tight text-foreground select-none sm:text-lg',
                nav: 'absolute inset-x-0 top-0 flex h-10 w-full items-center justify-between',
                button_previous:
                  'inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-muted active:translate-y-[3px] active:shadow-none',
                button_next:
                  'inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-muted active:translate-y-[3px] active:shadow-none',
                month_grid: 'w-full border-collapse',
                weekdays: 'grid grid-cols-7 border-b-2 border-border/75 pb-2.5',
                weekday:
                  'text-center text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground select-none',
                week: 'mt-1.5 grid grid-cols-7 gap-1 sm:mt-2 sm:gap-1.5',
                day: 'p-0 text-center',
                today: 'bg-transparent text-foreground',
              }}
              components={{
                DayButton: StreakDayButton,
              }}
            />
          </div>

          {/* Crisp footer legend + monthly badge */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t-2 border-border/70 pt-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-primary/30 bg-primary/10 px-2 py-1 text-[11px] font-bold text-foreground">
                <Flame className="h-3.5 w-3.5 fill-current text-primary" aria-hidden="true" />
                {lang === 'uk' ? 'Практика' : 'Practiced'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-foreground">
                <Flame
                  className="h-3.5 w-3.5 fill-current text-sky-500 dark:text-sky-400"
                  aria-hidden="true"
                />
                {lang === 'uk'
                  ? `Заморозка (≤${MAX_STREAK_FREEZE_GAP}д)`
                  : `Freeze (≤${MAX_STREAK_FREEZE_GAP}d)`}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-border bg-muted/45 px-2 py-1 text-[11px] font-bold text-muted-foreground">
                <Flame
                  className="h-3.5 w-3.5 stroke-[1.7] text-muted-foreground/65"
                  aria-hidden="true"
                />
                {lang === 'uk' ? 'Пропуск' : 'Empty'}
              </span>
            </div>

            <span className="rounded-lg border-2 border-border bg-muted/50 px-2.5 py-1 font-mono text-[11px] font-bold text-foreground tabular-nums">
              {monthActiveCount}{' '}
              {lang === 'uk'
                ? 'дн. цього місяця'
                : monthActiveCount === 1
                  ? 'day this month'
                  : 'days this month'}
            </span>
          </div>
        </div>

        {/* Selected day detail panel */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-card p-5 shadow-[0_5px_0_var(--surface-ledge)]">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={cn(
                    'inline-flex items-center rounded-lg border-2 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider',
                    selectedIsActive
                      ? 'border-primary/40 bg-primary/12 text-primary'
                      : selectedIsFrozen
                        ? 'border-sky-500/40 bg-sky-500/12 text-sky-600 dark:text-sky-400'
                        : selectedIsToday
                          ? 'border-primary/35 bg-primary/10 text-primary'
                          : 'border-border bg-muted/60 text-muted-foreground'
                  )}
                >
                  {selectedIsToday
                    ? lang === 'uk'
                      ? 'Сьогодні'
                      : 'Today'
                    : selectedIsFuture
                      ? lang === 'uk'
                        ? 'Попереду'
                        : 'Upcoming'
                      : lang === 'uk'
                        ? 'Обраний день'
                        : 'Selected day'}
                </span>
                <h3 className="mt-2 font-display text-lg font-extrabold capitalize tracking-tight text-foreground">
                  {formattedSelectedDate}
                </h3>
              </div>
            </div>

            {/* Day Status Card */}
            {selectedIsActive ? (
              <div className="rounded-xl border-2 border-primary/40 bg-primary/[0.08] p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-foreground">
                  <Flame
                    className="h-4 w-4 shrink-0 fill-current text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === 'uk' ? 'День практики зараховано' : 'Streak day completed'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {lang === 'uk'
                    ? 'Чудова дисципліна — ця дата тримає вашу серію активною.'
                    : 'Strong consistency — this day keeps your streak alive.'}
                </p>
              </div>
            ) : selectedIsFrozen ? (
              <div className="rounded-xl border-2 border-sky-500/40 bg-sky-500/[0.1] p-3.5 dark:border-sky-400/40 dark:bg-sky-400/12">
                <div className="flex items-center gap-2 text-xs font-extrabold text-sky-700 dark:text-sky-300">
                  <Flame className="h-4 w-4 fill-current text-sky-500 dark:text-sky-400" aria-hidden="true" />
                  <span>{lang === 'uk' ? 'Заморозка серії' : 'Streak freeze'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {lang === 'uk'
                    ? `Серія захищена автоматично (до ${MAX_STREAK_FREEZE_GAP} днів паузи між практиками).`
                    : `Your streak stayed protected across a gap of up to ${MAX_STREAK_FREEZE_GAP} days.`}
                </p>
              </div>
            ) : selectedIsFuture ? (
              <div className="rounded-xl border-2 border-dashed border-border bg-muted/35 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-foreground">
                  <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{lang === 'uk' ? 'Майбутній день' : 'Upcoming day'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {lang === 'uk'
                    ? 'Цей день ще попереду. Поверніться тоді, щоб продовжити серію.'
                    : 'This day is still ahead. Come back then to keep your streak going.'}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-dashed border-border bg-muted/35 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>
                    {selectedIsToday
                      ? lang === 'uk'
                        ? 'Ще не розпочато'
                        : 'Ready when you are'
                      : lang === 'uk'
                        ? 'Без практики'
                        : 'Rest day'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {selectedIsToday
                    ? lang === 'uk'
                      ? 'Пройдіть 1 питання або напишіть контакту сьогодні, щоб зарахувати день.'
                      : 'Practice 1 question or connect with a Googler today to light up your streak.'
                    : lang === 'uk'
                      ? 'У цей день практики не зафіксовано.'
                      : 'No practice logged on this day.'}
                </p>
              </div>
            )}

            {/* Day Activity Breakdown */}
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl border-2 border-border bg-background/60 px-3 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-muted-foreground">
                  <Mic className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {lang === 'uk' ? 'Питань опрацьовано' : 'Questions practiced'}
                </span>
                <span className="font-mono font-extrabold text-foreground tabular-nums">
                  {selectedIsFuture ? '—' : selectedQCount}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border-2 border-border bg-background/60 px-3 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-muted-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {lang === 'uk' ? 'Контактів Google' : 'Googlers connected'}
                </span>
                <span className="font-mono font-extrabold text-foreground tabular-nums">
                  {selectedIsFuture ? '—' : selectedCCount}
                </span>
              </div>
            </div>

            {/* Monthly Momentum & Freeze Protection Card */}
            <div className="rounded-xl border-2 border-border bg-muted/35 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">
                  {lang === 'uk' ? 'Прогрес місяця' : 'Monthly pace'}
                </span>
                <span className="font-mono text-[11px] font-bold text-muted-foreground tabular-nums">
                  {monthActiveCount}/{daysInDisplayMonth}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-border bg-card">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${monthProgressPct}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-sky-400" aria-hidden="true" />
                <span>
                  {lang === 'uk'
                    ? `Автозаморозка до ${MAX_STREAK_FREEZE_GAP} днів${monthFrozenCount > 0 ? ` · ${monthFrozenCount} цього міс.` : ''}`
                    : `Auto-freeze up to ${MAX_STREAK_FREEZE_GAP}-day gap${monthFrozenCount > 0 ? ` · ${monthFrozenCount} used` : ''}`}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t-2 border-border/80 pt-4">
            <p className="mb-3 text-xs font-semibold text-muted-foreground">
              {stats.currentStreak > 0
                ? lang === 'uk'
                  ? `Серія: ${stats.currentStreak} ${streakDayLabel(stats.currentStreak)} — продовжуйте!`
                  : `${stats.currentStreak} ${streakDayLabel(stats.currentStreak)} strong — keep the fire going.`
                : lang === 'uk'
                  ? 'Почніть серію вже сьогодні.'
                  : 'Start your streak today.'}
            </p>
            <Button
              type="button"
              size="lg"
              onClick={onStartPractice}
              className="h-12 w-full gap-2 rounded-2xl text-sm font-bold uppercase tracking-[0.04em] shadow-[0_5px_0_var(--primary-ledge)] active:not-aria-[haspopup]:translate-y-[5px] active:not-aria-[haspopup]:shadow-[0_0_0_var(--primary-ledge)]"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              {lang === 'uk' ? 'Практикувати зараз' : 'Practice now'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

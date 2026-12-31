import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Flame, Mic, Users } from 'lucide-react';
import type {
  ActiveTracksPair,
  ConnectionRecord,
  GoogleNetworkContact,
  InterviewPracticeAttempt,
} from '../types';
import type { DailyGrindRecord } from '../utils/dailyGrind';
import { getTodayIso } from '../utils/filters';
import { computeStreakStats, type StreakHistoryMap } from '../utils/streak';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import type { UserProfile } from '../utils/profile';
import { CircularProgressRing } from './CircularProgressRing';
import { InterviewWarmupPanel } from './InterviewWarmupPanel';
import { GoogleNetworkPanel } from './GoogleNetworkPanel';
import { StreakPanel } from './StreakPanel';

interface DailyGrindModeProps {
  profile: UserProfile;
  activeTracks: ActiveTracksPair;
  dailyGrind: DailyGrindRecord;
  streakHistory: StreakHistoryMap;
  attempts: Record<string, InterviewPracticeAttempt>;
  customContacts: GoogleNetworkContact[];
  connectionRecords: Record<string, ConnectionRecord>;
  lang: AppLanguage;
  t: Dictionary;
  resetToWarmupSignal?: number;
  openStreakSignal?: number;
  onRecordPractice: (attempt: InterviewPracticeAttempt) => void;
  onUpdateConnection: (contactId: string, patch: Partial<ConnectionRecord>) => void;
  onAddCustomContact: (contact: GoogleNetworkContact) => void;
  onDeleteCustomContact: (contactId: string) => void;
}

type GrindModeTab = 'warmup' | 'connections' | 'streak';

export const DailyGrindMode: React.FC<DailyGrindModeProps> = ({
  profile,
  activeTracks,
  dailyGrind,
  streakHistory,
  attempts,
  customContacts,
  connectionRecords,
  lang,
  t,
  resetToWarmupSignal = 0,
  openStreakSignal = 0,
  onRecordPractice,
  onUpdateConnection,
  onAddCustomContact,
  onDeleteCustomContact,
}) => {
  const g = t.grind;
  const [mode, setMode] = useState<GrindModeTab>('warmup');

  useEffect(() => {
    if (resetToWarmupSignal > 0) {
      setMode('warmup');
    }
  }, [resetToWarmupSignal]);

  useEffect(() => {
    if (openStreakSignal > 0) {
      setMode('streak');
    }
  }, [openStreakSignal]);

  const todayIso = getTodayIso();
  const questionsDone = dailyGrind.practicedQuestionIdsToday.length;
  const questionsGoal = dailyGrind.questionsGoal;
  const connectionsDone = dailyGrind.reachedOutContactIdsToday.length;
  const connectionsGoal = dailyGrind.connectionsGoal;

  const streakStats = useMemo(
    () => computeStreakStats(streakHistory, todayIso, lang === 'uk' ? 'uk-UA' : 'en-US'),
    [streakHistory, todayIso, lang]
  );

  const attemptedText =
    lang === 'uk'
      ? questionsDone >= questionsGoal
        ? 'спроб, чудова робота!'
        : 'спроб, продовжуй!'
      : questionsDone >= questionsGoal
        ? 'attempted, nice work!'
        : 'attempted, keep going!';

  const streakLabel =
    lang === 'uk'
      ? `${streakStats.currentStreak} дн. серія`
      : streakStats.currentStreak === 1
        ? '1 day streak'
        : `${streakStats.currentStreak} day streak`;

  return (
    <div className="mx-auto max-w-4xl space-y-2.5 sm:space-y-3.5">
      {/* Clean header with daily interview circular progress subheading & 3 mode tabs */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-3xl">
            {g.heading}
          </h1>

          <div
            data-testid="daily-progress-subheading"
            className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-[13px]"
          >
            <CircularProgressRing value={questionsDone} max={questionsGoal} />
            <span data-testid="progress-attempted">
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {questionsDone}/{questionsGoal}
              </span>{' '}
              {attemptedText}
            </span>
          </div>
        </div>

        <div
          className="grid w-full grid-cols-3 gap-1 rounded-2xl border-2 border-border bg-muted/70 p-1.5 sm:mt-0.5 sm:inline-flex sm:w-auto"
          role="tablist"
          aria-label={lang === 'uk' ? 'Режим практики' : 'Practice mode'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'warmup'}
            data-testid="grind-tab-warmup"
            onClick={() => setMode('warmup')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-100 sm:px-4 sm:text-[13px] ${
              mode === 'warmup'
                ? 'border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Mic
              className={`h-4 w-4 shrink-0 ${
                mode === 'warmup' ? 'text-primary' : 'text-muted-foreground'
              }`}
              aria-hidden="true"
            />
            <span className="sm:hidden">{lang === 'uk' ? 'Практика' : 'Warmup'}</span>
            <span className="hidden sm:inline">{g.tabWarmup}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'connections'}
            data-testid="grind-tab-connections"
            onClick={() => setMode('connections')}
            className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-[11.5px] font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-100 sm:gap-1.5 sm:px-4 sm:text-[13px] ${
              mode === 'connections'
                ? 'border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users
              className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                mode === 'connections' ? 'text-primary' : 'text-muted-foreground'
              }`}
              aria-hidden="true"
            />
            <span>{g.tabConnections}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'streak'}
            data-testid="grind-tab-streak"
            onClick={() => setMode('streak')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-100 sm:px-4 sm:text-[13px] ${
              mode === 'streak'
                ? 'border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Flame
              className={`h-4 w-4 shrink-0 ${
                mode === 'streak' ? 'text-primary' : 'text-muted-foreground'
              }`}
              aria-hidden="true"
            />
            <span>{g.tabStreak}</span>
          </button>
        </div>
      </div>

      {/* Compact single-row 7-day streak strip inside Daily Interview Practice */}
      {mode === 'warmup' && (
        <button
          type="button"
          data-testid="weekly-streak-strip"
          onClick={() => setMode('streak')}
          className="group flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-border bg-card px-3.5 py-2.5 text-left shadow-[0_4px_0_var(--surface-ledge)] transition-[transform,box-shadow,border-color] duration-100 hover:border-primary/60 active:translate-y-[3px] active:shadow-[0_1px_0_var(--surface-ledge)] sm:gap-3 sm:px-4 sm:py-3"
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border-2 ${
                streakStats.currentStreak > 0
                  ? 'border-primary/35 bg-primary/12 text-primary'
                  : 'border-border bg-muted text-muted-foreground'
              }`}
              aria-hidden="true"
            >
              <Flame
                className={`h-4 w-4 ${
                  streakStats.currentStreak > 0 ? 'fill-current' : ''
                }`}
              />
            </span>
            <span className="text-sm font-bold text-foreground">
              {streakLabel}
            </span>
          </div>

          <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:justify-end sm:gap-2">
            {streakStats.last7Days.map((slot) => (
              <div
                key={slot.dateIso}
                data-testid={`streak-strip-day-${slot.dateIso}`}
                data-status={slot.status}
                data-active={slot.active ? 'true' : 'false'}
                className="flex flex-col items-center gap-1"
                title={`${slot.dateIso}${
                  slot.active
                    ? ' · Practiced'
                    : slot.frozen
                      ? ' · Streak freeze'
                      : ''
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase leading-none ${
                    slot.isToday ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {slot.weekdayShort}
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors sm:h-8 sm:w-8 ${
                    slot.active
                      ? 'border-primary/45 bg-primary/15 text-primary'
                      : slot.frozen
                        ? 'border-sky-500/45 bg-sky-500/15 text-sky-500 dark:border-sky-400/45 dark:bg-sky-400/15 dark:text-sky-400'
                        : slot.isToday
                          ? 'border-primary/55 bg-primary/[0.06] text-primary/70'
                          : 'border-border/80 bg-muted/50 text-muted-foreground/45'
                  }`}
                >
                  {slot.active ? (
                    <Flame
                      className="h-4 w-4 fill-current text-primary"
                      aria-hidden="true"
                    />
                  ) : slot.frozen ? (
                    <Flame
                      className="h-4 w-4 fill-current text-sky-500 dark:text-sky-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Flame
                      className="h-4 w-4 stroke-[1.75]"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
            ))}

            <ChevronRight
              className="ml-0.5 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
        </button>
      )}

      {/* Active Mode Content */}
      {mode === 'warmup' ? (
        <InterviewWarmupPanel
          activeTracks={activeTracks}
          attempts={attempts}
          practicedTodayIds={dailyGrind.practicedQuestionIdsToday}
          lang={lang}
          t={t}
          resetToSessionSignal={resetToWarmupSignal}
          onRecordPractice={onRecordPractice}
        />
      ) : mode === 'connections' ? (
        <GoogleNetworkPanel
          profile={profile}
          activeTracks={activeTracks}
          customContacts={customContacts}
          connectionRecords={connectionRecords}
          connectionsDone={connectionsDone}
          connectionsGoal={connectionsGoal}
          lang={lang}
          t={t}
          onUpdateConnection={onUpdateConnection}
          onAddCustomContact={onAddCustomContact}
          onDeleteCustomContact={onDeleteCustomContact}
        />
      ) : (
        <StreakPanel
          history={streakHistory}
          stats={streakStats}
          todayIso={todayIso}
          lang={lang}
          onStartPractice={() => setMode('warmup')}
        />
      )}
    </div>
  );
};

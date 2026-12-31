import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Moon, Sun, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ALL_JOB_TRACKS,
  DEFAULT_ACTIVE_TRACKS,
  type ActiveTracksPair,
  type JobTrack,
} from '../types';
import type { AppLanguage, Dictionary, ThemeMode } from '../utils/i18n';
import { DEFAULT_GENERAL_NAME, isAnastasiiaProfileName } from '../utils/profile';
import { applyTrackDraftToggle, TRACK_DOT_CLS } from '../utils/tracks';

interface ProfileGateModalProps {
  open: boolean;
  dismissible: boolean;
  initialName?: string;
  initialTracks: ActiveTracksPair;
  lang: AppLanguage;
  theme: ThemeMode;
  t: Dictionary;
  onLanguageChange: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onSubmitProfile: (fullName: string, tracks: ActiveTracksPair) => void;
  onClose?: () => void;
}

export const ProfileGateModal: React.FC<ProfileGateModalProps> = ({
  open,
  dismissible,
  initialName = '',
  initialTracks,
  lang,
  theme,
  t,
  onLanguageChange,
  onToggleTheme,
  onSubmitProfile,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(initialName);
  const [draftTracks, setDraftTracks] = useState<JobTrack[]>([...initialTracks]);
  const [tracksTouched, setTracksTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uk = lang === 'uk';

  useEffect(() => {
    if (!open) return;
    setNameInput(initialName);
    setDraftTracks([...initialTracks]);
    setTracksTouched(false);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, initialName, initialTracks]);

  useEffect(() => {
    if (!open || !dismissible || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  const needsOneMore = draftTracks.length !== 2;

  const resolveSubmittedTracks = (): ActiveTracksPair => {
    if (draftTracks.length === 2) {
      return [draftTracks[0], draftTracks[1]];
    }
    return [...initialTracks];
  };

  const handleNameChange = (nextName: string) => {
    setNameInput(nextName);
    // Keep Anastasiia's authentic HR + PM defaults when switching to her profile unless user manually chose tracks
    if (!tracksTouched && isAnastasiiaProfileName(nextName)) {
      setDraftTracks([...DEFAULT_ACTIVE_TRACKS]);
    }
  };

  const handleToggleTrack = (track: JobTrack) => {
    setTracksTouched(true);
    const { draft } = applyTrackDraftToggle(draftTracks, track);
    setDraftTracks(draft);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsOneMore) return;
    onSubmitProfile(nameInput.trim() || DEFAULT_GENERAL_NAME, resolveSubmittedTracks());
  };

  const handleGuestContinue = () => {
    const tracks = draftTracks.length === 2 ? resolveSubmittedTracks() : [...DEFAULT_ACTIVE_TRACKS] as ActiveTracksPair;
    onSubmitProfile(DEFAULT_GENERAL_NAME, tracks);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-gate-title"
      data-testid="profile-gate-screen"
      className={
        dismissible
          ? 'fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]'
          : 'fixed inset-0 z-[80] flex min-h-screen items-center justify-center bg-background p-4'
      }
      style={
        dismissible
          ? undefined
          : {
              backgroundImage:
                'radial-gradient(color-mix(in srgb, var(--primary) 16%, transparent) 1.5px, transparent 1.5px)',
              backgroundSize: '20px 20px',
            }
      }
      onClick={(e) => {
        if (dismissible && onClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-border bg-card p-6 text-card-foreground shadow-[0_6px_0_var(--surface-ledge)] sm:p-7">
        {/* Top brand & utility bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-[18px] w-[18px]"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 2.5V6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path
                  d="M9.5 20V8.5L12 6L14.5 8.5V20"
                  fill="currentColor"
                  fillOpacity="0.24"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M4.5 20V12.5H9.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 11H19.5V20"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M3 20H21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </span>
            <span className="font-display text-base font-extrabold tracking-tight text-foreground">
              Manhattan Goog
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!dismissible && (
              <>
                <div
                  className="inline-flex items-center rounded-lg border-2 border-border bg-muted/70 p-0.5 text-[11px] font-bold"
                  role="group"
                  aria-label={uk ? 'Мова інтерфейсу' : 'Interface language'}
                >
                  <button
                    type="button"
                    onClick={() => onLanguageChange('en')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      lang === 'en'
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => onLanguageChange('uk')}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      lang === 'uk'
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    UA
                  </button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="h-8 w-8 rounded-lg"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  )}
                </Button>
              </>
            )}

            {dismissible && onClose && (
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                onClick={onClose}
                aria-label={uk ? 'Закрити' : 'Close'}
                className="h-8 w-8 rounded-lg"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {/* Copy */}
        <div className="mt-5">
          <h1
            id="profile-gate-title"
            className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl"
          >
            {dismissible
              ? uk
                ? 'Профіль та напрями'
                : 'Profile & tracks'
              : uk
                ? 'Хто сьогодні практикує?'
                : 'Welcome to Manhattan Goog'}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {dismissible
              ? uk
                ? 'Змініть ім’я або оберіть 2 активні напрями.'
                : 'Update your name or pick your 2 active tracks.'
              : uk
                ? 'Введіть ім’я та оберіть 2 напрями для підготовки.'
                : 'Enter your name and pick 2 tracks to personalize your prep.'}
          </p>
        </div>

        {/* Name + Tracks Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="prescreen-full-name"
              className="mb-1.5 block text-xs font-bold text-foreground"
            >
              {uk ? 'Повне ім’я' : 'Full name'}
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={inputRef}
                id="prescreen-full-name"
                type="text"
                autoComplete="name"
                data-testid="prescreen-name-input"
                placeholder={DEFAULT_GENERAL_NAME}
                value={nameInput}
                onChange={(e) => handleNameChange(e.target.value)}
                className="h-11 bg-background pl-9 text-sm font-medium"
              />
            </div>
          </div>

          {/* 2-track selector */}
          <div data-testid="profile-tracks-group">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">
                {uk ? 'Напрями (оберіть 2)' : 'Tracks (pick 2)'}
              </span>
              <span
                data-testid="profile-tracks-count"
                className={`rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                  needsOneMore
                    ? 'border-destructive/50 bg-destructive/10 text-destructive'
                    : 'border-border/80 bg-muted text-muted-foreground'
                }`}
              >
                {needsOneMore ? `${draftTracks.length}/2 · ${t.trackPicker.pickOneMore}` : '2/2'}
              </span>
            </div>

            <div
              role="group"
              aria-label={t.trackPicker.ariaLabel}
              className="grid grid-cols-2 gap-2"
            >
              {ALL_JOB_TRACKS.map((track) => {
                const isSelected = draftTracks.includes(track);
                const isLockedLast = isSelected && draftTracks.length <= 1;

                return (
                  <button
                    key={track}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-disabled={isLockedLast}
                    data-testid={`track-option-${track}`}
                    onClick={() => handleToggleTrack(track)}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border-2 px-2.5 py-2.5 text-left text-xs transition-[transform,box-shadow,background-color,border-color,color] duration-100 outline-none focus-visible:ring-2 focus-visible:ring-primary/55 ${
                      isSelected
                        ? isLockedLast
                          ? 'cursor-not-allowed border-primary/50 bg-accent/80 font-bold text-accent-foreground opacity-80'
                          : 'cursor-pointer border-primary/60 bg-accent font-bold text-accent-foreground shadow-[0_2px_0_var(--surface-ledge)] hover:bg-primary/15 active:translate-y-[2px] active:shadow-none'
                        : 'cursor-pointer border-border bg-background font-semibold text-muted-foreground hover:border-foreground/30 hover:bg-muted/60 hover:text-foreground active:translate-y-px'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${TRACK_DOT_CLS[track]}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.tracks[track]}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-4 w-4 shrink-0 items-center justify-center text-primary"
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <Button
              type="submit"
              size="lg"
              disabled={needsOneMore}
              data-testid="prescreen-continue-btn"
              className="h-11 w-full gap-2 rounded-xl text-xs font-bold uppercase tracking-[0.04em]"
            >
              <span>
                {dismissible
                  ? uk
                    ? 'Зберегти та продовжити'
                    : 'Save & continue'
                  : uk
                    ? 'Продовжити'
                    : 'Continue'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            {!dismissible ? (
              <Button
                type="button"
                variant="outline"
                size="default"
                disabled={needsOneMore}
                data-testid="prescreen-guest-btn"
                onClick={handleGuestContinue}
                className="h-10 w-full text-xs font-bold"
              >
                {uk ? 'Продовжити як гість' : 'Continue as Guest'}
              </Button>
            ) : (
              onClose && (
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={onClose}
                  className="h-10 w-full text-xs font-bold"
                >
                  {uk ? 'Скасувати' : 'Cancel'}
                </Button>
              )
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

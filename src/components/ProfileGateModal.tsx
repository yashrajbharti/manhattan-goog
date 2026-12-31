import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Moon, Sun, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AppLanguage, ThemeMode } from '../utils/i18n';
import { DEFAULT_GENERAL_NAME } from '../utils/profile';

interface ProfileGateModalProps {
  open: boolean;
  dismissible: boolean;
  initialName?: string;
  lang: AppLanguage;
  theme: ThemeMode;
  onLanguageChange: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onSubmitName: (fullName: string) => void;
  onClose?: () => void;
}

export const ProfileGateModal: React.FC<ProfileGateModalProps> = ({
  open,
  dismissible,
  initialName = '',
  lang,
  theme,
  onLanguageChange,
  onToggleTheme,
  onSubmitName,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(initialName);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uk = lang === 'uk';

  useEffect(() => {
    if (!open) return;
    setNameInput(initialName);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, initialName]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitName(nameInput.trim() || DEFAULT_GENERAL_NAME);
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
      <div className="w-full max-w-md rounded-2xl border-2 border-border bg-card p-6 text-card-foreground shadow-[0_6px_0_var(--surface-ledge)] sm:p-7">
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
                ? 'Змінити профіль'
                : 'Switch profile'
              : uk
                ? 'Хто сьогодні практикує?'
                : 'Welcome to Manhattan Goog'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {dismissible
              ? uk
                ? 'Введіть ім’я, щоб змінити профіль.'
                : 'Enter a name to switch your workspace.'
              : uk
                ? 'Введіть ім’я, щоб персоналізувати резюме та підготовку.'
                : 'Enter your name to personalize your resumes and prep.'}
          </p>
        </div>

        {/* Name Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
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
                onChange={(e) => setNameInput(e.target.value)}
                className="h-11 bg-background pl-9 text-sm font-medium"
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            data-testid="prescreen-continue-btn"
            className="h-11 w-full gap-2 rounded-xl text-xs font-bold uppercase tracking-[0.04em]"
          >
            <span>{dismissible ? (uk ? 'Застосувати' : 'Save & continue') : uk ? 'Продовжити' : 'Continue'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          {!dismissible ? (
            <Button
              type="button"
              variant="outline"
              size="default"
              data-testid="prescreen-guest-btn"
              onClick={() => onSubmitName(DEFAULT_GENERAL_NAME)}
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
        </form>
      </div>
    </div>
  );
};

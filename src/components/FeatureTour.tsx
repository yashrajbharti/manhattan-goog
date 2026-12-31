import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Languages, Moon, Sparkles, Sun, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AppLanguage, ThemeMode } from '../utils/i18n';
import { getFeatureTourSteps } from '../utils/tour';

interface FeatureTourProps {
  open: boolean;
  lang: AppLanguage;
  theme: ThemeMode;
  onLanguageChange: (nextLang: AppLanguage) => void;
  onSelectTheme: (nextTheme: ThemeMode) => void;
  onFinish: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const SPOTLIGHT_PAD = 6;
const POPOVER_MAX_WIDTH = 344;
const POPOVER_EST_HEIGHT = 250;
const EDGE_MARGIN = 16;

export const FeatureTour: React.FC<FeatureTourProps> = ({
  open,
  lang,
  theme,
  onLanguageChange,
  onSelectTheme,
  onFinish,
}) => {
  const steps = useMemo(() => getFeatureTourSteps(lang), [lang]);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const measureTarget = useCallback(
    (allowScroll: boolean) => {
      if (!open || !currentStep) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });

      const el = document.querySelector<HTMLElement>(currentStep.targetSelector);
      if (!el) {
        setRect(null);
        return;
      }

      const raw = el.getBoundingClientRect();
      const isOffscreen =
        raw.height === 0 ||
        raw.width === 0 ||
        raw.top < 72 ||
        raw.bottom > vh - 24;

      const isFixedTarget =
        currentStep.id === 'language' ||
        currentStep.id === 'profile' ||
        currentStep.id === 'theme' ||
        currentStep.id === 'tabs';

      if (allowScroll && isOffscreen && !isFixedTarget) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      const box = el.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) {
        setRect(null);
        return;
      }

      setRect({
        top: Math.max(4, box.top - SPOTLIGHT_PAD),
        left: Math.max(4, box.left - SPOTLIGHT_PAD),
        width: Math.min(vw - 8, box.width + SPOTLIGHT_PAD * 2),
        height: box.height + SPOTLIGHT_PAD * 2,
      });
    },
    [open, currentStep]
  );

  useEffect(() => {
    if (!open) return;
    measureTarget(true);

    const t1 = window.setTimeout(() => measureTarget(false), 120);
    const t2 = window.setTimeout(() => measureTarget(false), 360);

    const handleSync = () => measureTarget(false);
    window.addEventListener('resize', handleSync);
    window.addEventListener('scroll', handleSync, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', handleSync);
      window.removeEventListener('scroll', handleSync, true);
    };
  }, [open, stepIndex, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isLast) onFinish();
        else setStepIndex((i) => Math.min(steps.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, isLast, onFinish, steps.length]);

  if (!open || !currentStep) return null;

  const cardWidth = Math.min(POPOVER_MAX_WIDTH, viewport.w - EDGE_MARGIN * 2);

  // Position popover cleanly near the spotlighted element without overflowing viewport
  let popoverLeft = Math.round((viewport.w - cardWidth) / 2);
  let popoverStyle: React.CSSProperties = {
    top: Math.round((viewport.h - POPOVER_EST_HEIGHT) / 2),
    left: popoverLeft,
    width: cardWidth,
  };

  if (rect) {
    const centerX = rect.left + rect.width / 2;
    popoverLeft = Math.round(
      Math.max(
        EDGE_MARGIN,
        Math.min(viewport.w - cardWidth - EDGE_MARGIN, centerX - cardWidth / 2)
      )
    );

    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const preferTop =
      currentStep.placement === 'top' ||
      (spaceBelow < POPOVER_EST_HEIGHT + 24 && spaceAbove > spaceBelow);

    if (preferTop) {
      // Anchor via `bottom` so the popover always clears the target below it regardless of height
      const bottomOffset = Math.max(
        EDGE_MARGIN,
        Math.round(viewport.h - rect.top + 14)
      );
      popoverStyle = {
        bottom: bottomOffset,
        left: popoverLeft,
        width: cardWidth,
      };
    } else {
      const topOffset = Math.max(
        EDGE_MARGIN,
        Math.min(
          viewport.h - POPOVER_EST_HEIGHT - EDGE_MARGIN,
          Math.round(rect.top + rect.height + 14)
        )
      );
      popoverStyle = {
        top: topOffset,
        left: popoverLeft,
        width: cardWidth,
      };
    }
  }

  const copy =
    lang === 'uk'
      ? {
          stepOf: (cur: number, total: number) => `Крок ${cur} із ${total}`,
          skip: 'Пропустити',
          back: 'Назад',
          next: 'Далі',
          done: 'Готово',
          close: 'Закрити огляд',
        }
      : {
          stepOf: (cur: number, total: number) => `Step ${cur} of ${total}`,
          skip: 'Skip',
          back: 'Back',
          next: 'Next',
          done: 'Got it',
          close: 'Close tour',
        };

  return (
    <div
      data-testid="feature-tour-overlay"
      className="fixed inset-0 z-[70]"
      aria-live="polite"
    >
      {/* Click-shielding backdrop; when no target rect exists, dim entire screen */}
      <div
        className={`fixed inset-0 transition-opacity duration-150 ${
          rect ? 'bg-transparent' : 'bg-neutral-950/55 dark:bg-neutral-950/75 backdrop-blur-[1px]'
        }`}
        aria-hidden="true"
      />

      {/* Crisp spotlight cutout around the live target element */}
      {rect && (
        <div
          data-testid="feature-tour-spotlight"
          aria-hidden="true"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow:
              theme === 'dark'
                ? '0 0 0 9999px rgba(18, 18, 18, 0.74)'
                : '0 0 0 9999px rgba(18, 18, 18, 0.52)',
          }}
          className="pointer-events-none fixed rounded-2xl border-2 border-primary ring-4 ring-primary/30 transition-[top,left,width,height] duration-200 ease-out"
        />
      )}

      {/* Tactile tour guide popover */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feature-tour-title"
        data-testid="feature-tour-popover"
        data-step-id={currentStep.id}
        style={popoverStyle}
        className="fixed z-[75] rounded-2xl border-2 border-border bg-card p-4 text-card-foreground shadow-[0_6px_0_var(--surface-ledge)] transition-[top,bottom,left] duration-200 ease-out sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {copy.stepOf(stepIndex + 1, steps.length)}
          </span>

          <button
            type="button"
            onClick={onFinish}
            aria-label={copy.close}
            className="rounded-lg border-2 border-transparent p-1 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="feature-tour-title"
          className="mt-2.5 font-display text-base font-bold leading-snug text-foreground"
        >
          {currentStep.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
          {currentStep.description}
        </p>

        {/* Interactive inline switcher on Step 1 (Language) */}
        {currentStep.id === 'language' && (
          <div
            data-testid="feature-tour-lang-picker"
            className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-border bg-muted/70 p-1"
            role="group"
            aria-label={lang === 'uk' ? 'Оберіть мову' : 'Choose language'}
          >
            {(
              [
                { value: 'en', label: 'EN · English' },
                { value: 'uk', label: 'UA · Українська' },
              ] as const
            ).map((opt) => {
              const active = lang === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  data-testid={`feature-tour-lang-${opt.value}`}
                  onClick={() => onLanguageChange(opt.value)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 ${
                    active
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Languages className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive inline switcher on Step 2 (Theme) */}
        {currentStep.id === 'theme' && (
          <div
            data-testid="feature-tour-theme-picker"
            className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-border bg-muted/70 p-1"
            role="group"
            aria-label={lang === 'uk' ? 'Оберіть тему' : 'Choose theme'}
          >
            {(
              [
                {
                  value: 'light',
                  label: lang === 'uk' ? 'Світла' : 'Light',
                  icon: <Sun className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />,
                },
                {
                  value: 'dark',
                  label: lang === 'uk' ? 'Темна' : 'Dark',
                  icon: <Moon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />,
                },
              ] as const
            ).map((opt) => {
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  data-testid={`feature-tour-theme-${opt.value}`}
                  onClick={() => onSelectTheme(opt.value)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 ${
                    active
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Progress dots */}
        <div
          className="mt-3.5 flex items-center gap-1.5"
          role="tablist"
          aria-label={lang === 'uk' ? 'Кроки туру' : 'Tour steps'}
        >
          {steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`${idx + 1}. ${s.title}`}
              aria-selected={idx === stepIndex}
              onClick={() => setStepIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-6 bg-primary'
                  : idx < stepIndex
                    ? 'w-2 bg-primary/45 hover:bg-primary/70'
                    : 'w-2 bg-muted-foreground/25 hover:bg-muted-foreground/45'
              }`}
            />
          ))}
        </div>

        {/* Navigation controls */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="feature-tour-skip"
            onClick={onFinish}
            className="text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            {copy.skip}
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="feature-tour-prev"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.back}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              data-testid="feature-tour-next"
              onClick={() => {
                if (isLast) {
                  onFinish();
                } else {
                  setStepIndex((i) => Math.min(steps.length - 1, i + 1));
                }
              }}
              className="h-8 gap-1 px-3.5 text-xs"
            >
              {isLast ? copy.done : copy.next}
              {!isLast && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

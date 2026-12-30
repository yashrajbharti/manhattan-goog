import React from 'react';
import { ArrowUpRight, ExternalLink, Eye, EyeOff, MapPin, Search, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { ApplicationStatus, JobListing, LinkedInContact } from '../types';
import { isRemoteJob } from '../utils/filters';
import type { Dictionary } from '../utils/i18n';
import { IconTooltip } from './IconTooltip';

interface JobCardProps {
  job: JobListing;
  allContacts: LinkedInContact[];
  contactedIds: string[];
  trackerStatus?: ApplicationStatus;
  isHidden: boolean;
  isActive?: boolean;
  hasTailoredDraft?: boolean;
  translatedSummary?: string;
  t: Dictionary;
  onOpen: (jobId: string, focusContactId?: string) => void;
  onToggleHide: (jobId: string) => void;
  onHover?: (jobId: string | null) => void;
}

const STATUS_TEXT_CLS: Record<ApplicationStatus, string> = {
  Saved: 'text-primary',
  Applied: 'text-sky-700 dark:text-sky-400',
  Screening: 'text-amber-700 dark:text-amber-400',
  Interviewing: 'text-purple-700 dark:text-purple-400',
  Offered: 'text-emerald-700 dark:text-emerald-400',
  Rejected: 'text-rose-700 dark:text-rose-400',
  Withdrawn: 'text-muted-foreground',
};

function buildGeneralLinkedInSearches(job: JobListing): Array<{
  id: string;
  title: string;
  subtitle: string;
  url: string;
}> {
  const remote = isRemoteJob(job);
  const locTerm = remote ? 'United States' : 'New York';
  const locLabel = remote ? 'Remote US' : 'NYC';
  const teamKeyword =
    job.track === 'hr'
      ? 'People Operations HR'
      : 'Program Manager Project Manager';
  const recruiterKeyword =
    job.track === 'hr'
      ? 'Recruiter People Operations'
      : 'Recruiter Program Manager';

  const makeUrl = (query: string) =>
    `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(query)}`;

  return [
    {
      id: 'peers',
      title:
        job.track === 'hr'
          ? `Google People Ops & HR (${locLabel})`
          : `Google Program & Project Managers (${locLabel})`,
      subtitle: 'Search peers on LinkedIn',
      url: makeUrl(`${job.company} ${teamKeyword} ${locTerm}`),
    },
    {
      id: 'recruiters',
      title: `${job.company} Recruiters · ${job.track === 'hr' ? 'HR' : 'PM'}`,
      subtitle: 'Search recruiting team on LinkedIn',
      url: makeUrl(`${job.company} ${recruiterKeyword} ${locTerm}`),
    },
  ];
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  trackerStatus,
  isHidden,
  isActive = false,
  hasTailoredDraft = false,
  translatedSummary,
  t,
  onOpen,
  onToggleHide,
  onHover,
}) => {
  const summaryText = (translatedSummary || job.summary || '').trim();
  const linkedInSearches = buildGeneralLinkedInSearches(job);

  return (
    <Card
      role="button"
      tabIndex={0}
      data-testid={`job-card-${job.id}`}
      onClick={() => onOpen(job.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen(job.id);
        }
      }}
      onMouseEnter={() => onHover?.(job.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group/card flex min-h-[296px] cursor-pointer flex-col justify-between gap-0 rounded-2xl border-2 bg-card p-5 shadow-[0_5px_0_var(--surface-ledge)] transition-[transform,box-shadow,border-color] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:p-6 ${
        isActive
          ? 'border-primary'
          : isHidden
            ? 'border-border opacity-75 hover:border-primary/50'
            : 'border-border hover:-translate-y-0.5 hover:border-primary/65'
      }`}
    >
      <div>
        {/* Top meta line */}
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-primary">{t.tracks[job.track]}</span>
            <span aria-hidden="true">·</span>
            <span>{job.workMode}</span>
          </div>
          {trackerStatus ? (
            <span className={`text-xs font-medium ${STATUS_TEXT_CLS[trackerStatus]}`}>
              {t.statuses[trackerStatus]}
            </span>
          ) : isHidden ? (
            <span className="text-xs font-medium text-muted-foreground">
              {t.jobs.hiddenBadge}
            </span>
          ) : null}
        </div>

        {/* Role title */}
        <h3 className="mt-2.5 font-display text-base font-semibold leading-snug text-foreground sm:text-[17px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(job.id);
            }}
            className="text-left transition-colors group-hover/card:text-primary hover:text-primary"
          >
            {job.title}
          </button>
        </h3>

        {/* Location & compensation */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
            {job.neighborhood}
          </span>
          {job.salaryRange && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-foreground/85">{job.salaryRange}</span>
            </>
          )}
        </div>

        {/* Role summary */}
        {summaryText && (
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
            {summaryText}
          </p>
        )}

        {/* General LinkedIn discovery section (no specific friend names to avoid stale outreach) */}
        <div
          data-testid={`job-card-linkedin-${job.id}`}
          className="mt-4 rounded-xl border border-border/80 bg-muted/30 p-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px] font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary/85" aria-hidden="true" />
              {t.jobs.peopleAt} {job.company}
            </span>
            <span className="text-[11px] font-medium">LinkedIn</span>
          </div>

          <div className="space-y-1.5">
            {linkedInSearches.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="group/search flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card/90 px-2.5 py-1.5 text-left transition-colors hover:border-primary/55 hover:bg-card"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-primary/85"
                    aria-hidden="true"
                  >
                    <Search className="h-3 w-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground group-hover/search:text-primary">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <ExternalLink
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/65 transition-colors group-hover/search:text-primary"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t-2 border-border/80 pt-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(job.id);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold uppercase tracking-[0.03em] text-primary-foreground shadow-[0_4px_0_var(--primary-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-[var(--primary-hover)] active:translate-y-[4px] active:shadow-none whitespace-nowrap"
        >
          {hasTailoredDraft ? t.jobs.continueDraft : t.jobs.openAndTailor}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <IconTooltip label={isHidden ? t.jobs.restore : t.jobs.hide}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleHide(job.id);
            }}
            aria-label={
              isHidden
                ? `Unhide ${job.title} at ${job.company}`
                : `Hide ${job.title} at ${job.company}`
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-border bg-card px-3 text-xs font-semibold text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,color] duration-100 hover:bg-muted hover:text-foreground active:translate-y-[2px] active:shadow-none whitespace-nowrap"
          >
            {isHidden ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {t.jobs.restore}
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                {t.jobs.hide}
              </>
            )}
          </button>
        </IconTooltip>
      </div>
    </Card>
  );
};

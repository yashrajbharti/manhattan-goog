import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Columns2,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  Search,
  SearchX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type {
  ActiveTracksPair,
  ApplicationRow,
  JobListing,
  JobSource,
  JobTrack,
  JobWorkspaceState,
  JobsViewMode,
} from '../types';
import { JOB_SOURCES } from '../types';
import {
  buildGoogleCareerBoardLinks,
  filterJobs,
  type LocationScope,
} from '../utils/filters';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import {
  loadAllCachedJobTranslations,
  translateJobCardSummaries,
} from '../utils/translateClient';
import { AppSelect } from './AppSelect';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';
import { JobCard } from './JobCard';
import { ManhattanMap } from './ManhattanMap';

interface JobsTabProps {
  jobs: JobListing[];
  activeTracks: ActiveTracksPair;
  hiddenIds: string[];
  workspaces: Record<string, JobWorkspaceState>;
  applications: ApplicationRow[];
  lang: AppLanguage;
  t: Dictionary;
  onOpenJob: (jobId: string, focusContactId?: string) => void;
  onToggleHide: (jobId: string) => void;
  onOpenAddJob: () => void;
}

export const JobsTab: React.FC<JobsTabProps> = ({
  jobs,
  activeTracks,
  hiddenIds,
  workspaces,
  applications,
  lang,
  t,
  onOpenJob,
  onToggleHide,
  onOpenAddJob,
}) => {
  const [track, setTrack] = useState<JobTrack | 'all'>('all');
  const [locationScope, setLocationScope] = useState<LocationScope>('all');
  const [source, setSource] = useState<JobSource | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [viewMode, setViewMode] = useState<JobsViewMode>('list');
  const [hoveredJobId, setHoveredJobId] = useState<string | null>(null);

  useEffect(() => {
    if (track !== 'all' && !activeTracks.includes(track)) {
      setTrack('all');
    }
  }, [activeTracks, track]);

  const activeTrackJobs = useMemo(
    () => jobs.filter((j) => activeTracks.includes(j.track)),
    [jobs, activeTracks]
  );

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const statusByJobId = useMemo(() => {
    const map = new Map<string, ApplicationRow['status']>();
    for (const app of applications) {
      if (app.jobId) map.set(app.jobId, app.status);
    }
    return map;
  }, [applications]);

  const filteredJobs = useMemo(
    () =>
      filterJobs(activeTrackJobs, { track, source, locationScope, query, hiddenIds, showHidden }).sort(
        (a, b) => a.postedDaysAgo - b.postedDaysAgo
      ),
    [activeTrackJobs, track, source, locationScope, query, hiddenIds, showHidden]
  );

  const [ukSummaries, setUkSummaries] = useState<Record<string, string>>(() => {
    const cached = loadAllCachedJobTranslations('uk');
    const out: Record<string, string> = {};
    for (const [id, item] of Object.entries(cached)) {
      if (item.summary) out[id] = item.summary;
    }
    return out;
  });
  const completedSummaryIdsRef = useRef<Set<string>>(new Set(Object.keys(ukSummaries)));

  useEffect(() => {
    if (lang !== 'uk') return;
    const cached = loadAllCachedJobTranslations('uk');
    setUkSummaries((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [id, item] of Object.entries(cached)) {
        if (item.summary && next[id] !== item.summary) {
          next[id] = item.summary;
          completedSummaryIdsRef.current.add(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    const missing = filteredJobs
      .filter((j) => !cached[j.id]?.summary && !completedSummaryIdsRef.current.has(j.id))
      .slice(0, 12);
    if (missing.length === 0) return;

    let cancelled = false;
    void translateJobCardSummaries(missing, 'uk')
      .then((batch) => {
        if (cancelled) return;
        setUkSummaries((prev) => {
          const next = { ...prev };
          for (const [id, val] of Object.entries(batch)) {
            next[id] = val.summary;
            completedSummaryIdsRef.current.add(id);
          }
          return next;
        });
      })
      .catch(() => {
        // Silent fallback to original English summary
      });

    return () => {
      cancelled = true;
    };
  }, [lang, filteredJobs]);

  const activeOpenCount = activeTrackJobs.filter((j) => !hiddenSet.has(j.id)).length;
  const hiddenCount = activeTrackJobs.length - activeOpenCount;
  const hasActiveFilters =
    track !== 'all' || locationScope !== 'all' || source !== 'all' || query.trim() !== '';

  const trackFilters: Array<{ value: JobTrack | 'all'; label: string }> = [
    { value: 'all', label: t.jobs.all },
    { value: activeTracks[0], label: t.tracks[activeTracks[0]] },
    { value: activeTracks[1], label: t.tracks[activeTracks[1]] },
  ];

  const locationFilters: Array<{ value: LocationScope; label: string }> = [
    { value: 'all', label: t.jobs.locationAll },
    { value: 'nyc', label: t.jobs.locationNyc },
    { value: 'remote', label: t.jobs.locationRemote },
  ];

  const sourceOptions = useMemo(
    () => [
      { value: 'all' as const, label: t.jobs.allSources },
      ...JOB_SOURCES.map((s) => ({ value: s as JobSource | 'all', label: t.jobSources[s] })),
    ],
    [t.jobSources, t.jobs.allSources]
  );

  return (
    <section aria-label={t.jobs.heading}>
      {/* Page intro strip */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {t.jobs.heading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.jobs.subtitleForTracks(t.tracks[activeTracks[0]], t.tracks[activeTracks[1]])}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <p className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            <span className="font-mono font-medium text-foreground">
              {hasActiveFilters ? filteredJobs.length : activeOpenCount}
            </span>
            {hasActiveFilters && (
              <>
                {' / '}
                <span className="font-mono">{activeOpenCount}</span>
              </>
            )}{' '}
            {t.jobs.visible}
            {hiddenCount > 0 && (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-mono">{hiddenCount}</span> {t.jobs.hidden}
              </>
            )}
          </p>
          {hiddenCount > 0 && (
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-border bg-background px-3 text-xs font-bold text-foreground select-none hover:bg-muted/60 whitespace-nowrap">
              <input
                type="checkbox"
                checked={showHidden}
                onChange={(e) => setShowHidden(e.target.checked)}
                className="h-3.5 w-3.5 rounded-xs border-input accent-primary"
              />
              <span>{t.jobs.showHidden} ({hiddenCount})</span>
            </label>
          )}
        </div>
      </div>

      {/* Filter & view toolbar */}
      <div className="mb-5 flex flex-col gap-2.5 rounded-2xl border-2 border-border bg-card p-3 shadow-[0_4px_0_var(--surface-ledge)] lg:px-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {/* Track segmented filter (2 tracks: HR & PM) */}
          <div
            className="chips-scroll flex w-max max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border-2 border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto"
            role="group"
            aria-label={t.jobs.filterByCareerTrack}
          >
            {trackFilters.map((opt) => {
              const active = track === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTrack(opt.value)}
                  className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 transition-[transform,box-shadow,background-color,color] duration-100 ${
                    active
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Location Scope segmented filter: All / Google NYC / Remote */}
          <div
            className="chips-scroll flex w-max max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border-2 border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto"
            role="group"
            aria-label={t.jobs.filterByLocation}
          >
            {locationFilters.map((opt) => {
              const active = locationScope === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  data-testid={`location-filter-${opt.value}`}
                  onClick={() => setLocationScope(opt.value)}
                  className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 transition-[transform,box-shadow,background-color,color] duration-100 ${
                    active
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-full min-w-[180px] flex-1 sm:min-w-[220px] xl:min-w-[300px] xl:max-w-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label={t.jobs.searchPlaceholder}
              placeholder={t.jobs.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 bg-background pl-9 text-xs font-medium"
            />
          </div>

          {/* Source filter */}
          <AppSelect<JobSource | 'all'>
            value={source}
            onValueChange={setSource}
            ariaLabel={t.jobs.filterBySource}
            size="default"
            triggerClassName="h-10 bg-background px-2.5 text-xs dark:bg-background"
            options={sourceOptions}
          />
        </div>

        {/* View switcher: Cards / Split / Map */}
        <div
          data-testid="jobs-view-switcher"
          className="inline-flex w-max max-w-full shrink-0 self-start items-center gap-1 rounded-xl border-2 border-border bg-muted/70 p-1"
          role="group"
          aria-label={t.jobs.switchLayoutView}
        >
          <IconTooltip label={t.jobs.cards}>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 ${
                viewMode === 'list'
                  ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.cards}
            </button>
          </IconTooltip>
          <IconTooltip label={t.jobs.split}>
            <button
              type="button"
              aria-pressed={viewMode === 'split'}
              onClick={() => setViewMode('split')}
              className={`hidden items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 lg:inline-flex ${
                viewMode === 'split'
                  ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.split}
            </button>
          </IconTooltip>
          <IconTooltip label={t.jobs.map}>
            <button
              type="button"
              aria-pressed={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 ${
                viewMode === 'map'
                  ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.map}
            </button>
          </IconTooltip>
        </div>
      </div>

      {/* Direct Google Careers & LinkedIn links strip */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground/80">{t.jobs.liveBoardsLabel}</span>
        {buildGoogleCareerBoardLinks(track, activeTracks).map((board) => (
          <a
            key={board.name}
            href={board.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-opacity hover:opacity-80"
          >
            {board.name}
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        ))}
      </div>

      {/* Empty state */}
      {filteredJobs.length === 0 ? (
        <EmptyState
          testId="jobs-empty-state"
          icon={
            hasActiveFilters ? (
              <SearchX className="h-5 w-5" />
            ) : activeTrackJobs.length === 0 ? (
              <Briefcase className="h-5 w-5" />
            ) : (
              <EyeOff className="h-5 w-5" />
            )
          }
          title={
            activeTrackJobs.length === 0 && !hasActiveFilters ? t.jobs.emptyNoneTitle : t.jobs.emptyTitle
          }
          description={
            hasActiveFilters
              ? t.jobs.emptyFiltered
              : activeTrackJobs.length === 0
                ? t.jobs.emptyNoneDesc
                : t.jobs.emptyAllHidden
          }
          actions={
            <>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTrack('all');
                    setLocationScope('all');
                    setSource('all');
                    setQuery('');
                  }}
                >
                  {t.jobs.resetFilters}
                </Button>
              )}
              {hiddenCount > 0 && !showHidden && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHidden(true)}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.jobs.showHidden} ({hiddenCount})
                </Button>
              )}
              <Button type="button" size="sm" onClick={onOpenAddJob}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.actions.addListing}
              </Button>
            </>
          }
        />
      ) : viewMode === 'map' ? (
        <ManhattanMap
          jobs={filteredJobs}
          activeTracks={activeTracks}
          activeJobId={hoveredJobId}
          t={t}
          onSelectJob={(id) => onOpenJob(id)}
          heightClass="h-[580px]"
        />
      ) : viewMode === 'split' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-4">
            {filteredJobs.map((job) => {
              const ws = workspaces[job.id];
              const allContacts = [...job.contacts, ...(ws?.customContacts ?? [])];
              return (
                <JobCard
                  key={job.id}
                  job={job}
                  allContacts={allContacts}
                  contactedIds={ws?.contactedIds ?? []}
                  trackerStatus={statusByJobId.get(job.id)}
                  isHidden={hiddenSet.has(job.id)}
                  isActive={hoveredJobId === job.id}
                  hasTailoredDraft={Boolean(ws?.isTailored)}
                  translatedSummary={lang === 'uk' ? ukSummaries[job.id] : undefined}
                  t={t}
                  onOpen={onOpenJob}
                  onToggleHide={onToggleHide}
                  onHover={setHoveredJobId}
                />
              );
            })}
          </div>
          <div className="lg:sticky lg:top-20">
            <ManhattanMap
              jobs={filteredJobs}
              activeTracks={activeTracks}
              activeJobId={hoveredJobId}
              t={t}
              onSelectJob={(id) => onOpenJob(id)}
              heightClass="h-[calc(100vh-190px)] min-h-[460px]"
            />
          </div>
        </div>
      ) : (
        <div data-testid="jobs-grid" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredJobs.map((job) => {
            const ws = workspaces[job.id];
            const allContacts = [...job.contacts, ...(ws?.customContacts ?? [])];
            return (
              <JobCard
                key={job.id}
                job={job}
                allContacts={allContacts}
                contactedIds={ws?.contactedIds ?? []}
                trackerStatus={statusByJobId.get(job.id)}
                isHidden={hiddenSet.has(job.id)}
                hasTailoredDraft={Boolean(ws?.isTailored)}
                translatedSummary={lang === 'uk' ? ukSummaries[job.id] : undefined}
                t={t}
                onOpen={onOpenJob}
                onToggleHide={onToggleHide}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardList,
  Download,
  ExternalLink,
  Plus,
  Search,
  SearchX,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type {
  ActiveTracksPair,
  ApplicationRow,
  ApplicationStatus,
  JobTrack,
  MonthlyQuotaStatus,
} from '../types';
import { APPLICATION_STATUSES, JOB_SOURCES, TRACK_LABELS } from '../types';
import {
  applicationsToCsv,
  computeApplicationCounts,
  filterApplications,
  getTodayIso,
  isClosedStatus,
} from '../utils/filters';
import { downloadTextFile } from '../utils/pdfExport';
import type { Dictionary } from '../utils/i18n';
import { AppSelect } from './AppSelect';
import { DatePickerField } from './DatePickerField';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';
import { loadFromStorage, saveToStorage } from '../utils/storage';
import { formatProfileFileSlug, type UserProfile } from '../utils/profile';
import { TRACK_DOT_CLS, TRACK_PILL_CLS } from '../utils/tracks';

interface TrackerTabProps {
  profile: UserProfile;
  activeTracks: ActiveTracksPair;
  applications: ApplicationRow[];
  quota: MonthlyQuotaStatus;
  t: Dictionary;
  onUpdateRow: (id: string, patch: Partial<ApplicationRow>) => void;
  onAddRow: (row: Omit<ApplicationRow, 'id'>) => void;
  onDeleteRow: (id: string) => void;
  onOpenLinkedJob: (jobId: string) => void;
  onBrowseJobs?: () => void;
  showAddModal: boolean;
  onSetShowAddModal: (open: boolean) => void;
}

const STATUS_PILL_CLS: Record<ApplicationStatus, string> = {
  Saved:
    'border-purple-300/80 bg-purple-50 text-purple-800 hover:bg-purple-100/80 dark:border-purple-700/70 dark:bg-purple-950/60 dark:text-purple-200 dark:hover:bg-purple-950/80',
  Applied:
    'border-sky-300/80 bg-sky-50 text-sky-800 hover:bg-sky-100/80 dark:border-sky-700/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-950/80',
  Screening:
    'border-amber-300/80 bg-amber-50 text-amber-900 hover:bg-amber-100/80 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950/80',
  Interviewing:
    'border-violet-300/80 bg-violet-100 text-violet-900 hover:bg-violet-200/70 dark:border-violet-600/70 dark:bg-violet-950/75 dark:text-violet-200 dark:hover:bg-violet-900/70',
  Offered:
    'border-emerald-300/80 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950/80',
  Rejected:
    'border-rose-300/80 bg-rose-50 text-rose-800 hover:bg-rose-100/80 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950/80',
  Withdrawn:
    'border-zinc-300/80 bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800',
};

const TRACKER_COLUMNS_STORAGE_KEY = 'gdesk_tracker_columns_v2';
const TRACKER_COLUMNS = [
  'company',
  'role',
  'status',
  'date',
  'track',
  'source',
  'salary',
  'notes',
] as const;
type TrackerColumn = (typeof TRACKER_COLUMNS)[number];

interface StoredTrackerColumnPrefs {
  desktop: TrackerColumn[] | null;
  mobile: TrackerColumn[] | null;
}

const DEFAULT_PHONE_COLUMNS: TrackerColumn[] = [
  'role',
  'status',
  'date',
  'track',
  'salary',
  'notes',
];

function isTrackerColumn(value: unknown): value is TrackerColumn {
  return typeof value === 'string' && TRACKER_COLUMNS.some((column) => column === value);
}

function sanitizeColumnList(value: unknown): TrackerColumn[] | null {
  if (!Array.isArray(value) || !value.every(isTrackerColumn)) return null;
  const ordered = TRACKER_COLUMNS.filter((column) => value.includes(column));
  return ordered.length > 0 ? ordered : null;
}

function localizeJobSource(source: string, t: Dictionary): string {
  const canonicalSource = JOB_SOURCES.find((knownSource) => knownSource === source);
  return canonicalSource ? t.jobSources[canonicalSource] : source;
}

function normalizeJobSource(source: string, t: Dictionary): string {
  const canonicalSource = JOB_SOURCES.find(
    (knownSource) => t.jobSources[knownSource] === source
  );
  return canonicalSource ?? source;
}

function readStoredTrackerColumns(): StoredTrackerColumnPrefs {
  const stored = loadFromStorage<unknown>(TRACKER_COLUMNS_STORAGE_KEY, null);
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    const obj = stored as { desktop?: unknown; mobile?: unknown };
    return {
      desktop: sanitizeColumnList(obj.desktop),
      mobile: sanitizeColumnList(obj.mobile),
    };
  }
  return { desktop: null, mobile: null };
}

export const TrackerTab: React.FC<TrackerTabProps> = ({
  profile,
  activeTracks,
  applications,
  quota,
  t,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onOpenLinkedJob,
  onBrowseJobs,
  showAddModal,
  onSetShowAddModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [trackFilter, setTrackFilter] = useState<JobTrack | 'all'>('all');
  const [query, setQuery] = useState('');
  const [columnPrefs, setColumnPrefs] = useState<StoredTrackerColumnPrefs>(
    readStoredTrackerColumns
  );
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const [activeColumnIndex, setActiveColumnIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia('(min-width: 768px)').matches
  );
  const [columnPreferencesError, setColumnPreferencesError] = useState(false);
  const columnsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const columnOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mediaQuery.matches);
    sync();
    mediaQuery.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mediaQuery.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  // Add-row modal state
  const [company, setCompany] = useState('Google');
  const [role, setRole] = useState('');
  const [track, setTrack] = useState<JobTrack>(activeTracks[0]);
  const [status, setStatus] = useState<ApplicationStatus>('Saved');
  const [dateApplied, setDateApplied] = useState(getTodayIso());
  const [resumeUsed, setResumeUsed] = useState(TRACK_LABELS[activeTracks[0]]);
  const [source, setSource] = useState('Google Careers');
  const [salary, setSalary] = useState('');
  const [neighborhood, setNeighborhood] = useState('Google NYC · Chelsea (111 8th Ave)');
  const [url, setUrl] = useState('');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (trackFilter !== 'all' && !activeTracks.includes(trackFilter)) {
      setTrackFilter('all');
    }
    if (!activeTracks.includes(track)) {
      setTrack(activeTracks[0]);
      setResumeUsed(TRACK_LABELS[activeTracks[0]]);
    }
  }, [activeTracks, trackFilter, track]);

  const activeApplications = useMemo(
    () => applications.filter((row) => activeTracks.includes(row.track)),
    [applications, activeTracks]
  );

  const counts = useMemo(() => computeApplicationCounts(activeApplications), [activeApplications]);

  const filteredRows = useMemo(
    () =>
      filterApplications(activeApplications, {
        status: statusFilter,
        track: trackFilter,
        query,
      }),
    [activeApplications, statusFilter, trackFilter, query]
  );

  const statusOptions = useMemo(
    () => APPLICATION_STATUSES.map((s) => ({ value: s, label: t.statuses[s] })),
    [t.statuses]
  );

  const statusFilterOptions = useMemo(
    () => [{ value: 'all' as const, label: t.tracker.allStatuses }, ...statusOptions],
    [t.tracker.allStatuses, statusOptions]
  );

  const trackFullOptions = useMemo(
    () => activeTracks.map((tr) => ({ value: tr, label: t.tracks[tr] })),
    [activeTracks, t.tracks]
  );

  const trackShortOptions = useMemo(
    () => activeTracks.map((tr) => ({ value: tr, label: t.tracksShort[tr] })),
    [activeTracks, t.tracksShort]
  );

  const trackFilterOptions = useMemo(
    () => [{ value: 'all' as const, label: t.tracker.allTracks }, ...trackFullOptions],
    [t.tracker.allTracks, trackFullOptions]
  );

  const getLiveViewportKey = (): keyof StoredTrackerColumnPrefs =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
      ? 'desktop'
      : 'mobile';

  const viewportKey: keyof StoredTrackerColumnPrefs = isDesktop ? 'desktop' : 'mobile';
  const defaultColumnsForKey = (key: keyof StoredTrackerColumnPrefs) =>
    key === 'desktop' ? [...TRACKER_COLUMNS] : [...DEFAULT_PHONE_COLUMNS];
  const activeSelectedColumns = columnPrefs[viewportKey];
  const visibleColumns = activeSelectedColumns ?? defaultColumnsForKey(viewportKey);
  const isColumnVisible = (column: TrackerColumn) => visibleColumns.includes(column);

  const handleToggleColumn = (column: TrackerColumn) => {
    const liveKey = getLiveViewportKey();
    const current = columnPrefs[liveKey] ?? defaultColumnsForKey(liveKey);
    const isChecked = current.includes(column);
    // Guard: never allow collapsing the table down to 0 visible columns
    if (isChecked && current.length <= 1) {
      return;
    }
    const next = isChecked
      ? current.filter((item) => item !== column)
      : [...current, column];
    const ordered = TRACKER_COLUMNS.filter((item) => next.includes(item));
    const nextPrefs: StoredTrackerColumnPrefs = {
      ...columnPrefs,
      [liveKey]: ordered,
    };
    if (saveToStorage(TRACKER_COLUMNS_STORAGE_KEY, nextPrefs)) {
      setColumnPrefs(nextPrefs);
      setIsDesktop(liveKey === 'desktop');
      setColumnPreferencesError(false);
    } else {
      setColumnPreferencesError(true);
    }
  };

  const focusColumnOption = (index: number) => {
    setActiveColumnIndex(index);
    if (!columnsMenuOpen) setColumnsMenuOpen(true);
    window.setTimeout(() => columnOptionRefs.current[index]?.focus(), 0);
  };

  const closeColumnsMenuAndFocusTrigger = () => {
    setColumnsMenuOpen(false);
    window.setTimeout(() => columnsTriggerRef.current?.focus(), 0);
  };

  const handleColumnOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (index + direction + TRACKER_COLUMNS.length) % TRACKER_COLUMNS.length;
      setActiveColumnIndex(nextIndex);
      columnOptionRefs.current[nextIndex]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveColumnIndex(0);
      columnOptionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = TRACKER_COLUMNS.length - 1;
      setActiveColumnIndex(last);
      columnOptionRefs.current[last]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeColumnsMenuAndFocusTrigger();
    }
  };

  const handleResetColumns = () => {
    const liveKey = getLiveViewportKey();
    const nextPrefs: StoredTrackerColumnPrefs = {
      ...columnPrefs,
      [liveKey]: null,
    };
    try {
      if (nextPrefs.desktop === null && nextPrefs.mobile === null) {
        window.localStorage.removeItem(TRACKER_COLUMNS_STORAGE_KEY);
      } else {
        if (!saveToStorage(TRACKER_COLUMNS_STORAGE_KEY, nextPrefs)) {
          setColumnPreferencesError(true);
          return;
        }
      }
      setColumnPrefs(nextPrefs);
      setColumnPreferencesError(false);
    } catch (error) {
      console.error('Unable to reset tracker column preferences.', error);
      setColumnPreferencesError(true);
    }
  };

  const resetForm = () => {
    setCompany('Google');
    setRole('');
    setTrack(activeTracks[0]);
    setStatus('Saved');
    setDateApplied(getTodayIso());
    setResumeUsed(TRACK_LABELS[activeTracks[0]]);
    setSource('Google Careers');
    setSalary('');
    setNeighborhood('Google NYC · Chelsea (111 8th Ave)');
    setUrl('');
    setContact('');
    setNotes('');
    setFormError('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      setFormError(t.tracker.validationRequired);
      return;
    }
    const safeUrl = url.trim()
      ? url.trim().startsWith('http')
        ? url.trim()
        : `https://${url.trim()}`
      : '';

    onAddRow({
      company: company.trim(),
      role: role.trim(),
      track,
      status,
      dateApplied: dateApplied || getTodayIso(),
      resumeUsed: resumeUsed.trim() || TRACK_LABELS[track],
      source: source.trim() || 'Direct',
      salary: salary.trim(),
      neighborhood: neighborhood.trim() || 'Manhattan',
      url: safeUrl,
      contact: contact.trim(),
      notes: notes.trim(),
    });
    resetForm();
    onSetShowAddModal(false);
  };

  const handleExportCsv = () => {
    const csv = applicationsToCsv(filteredRows);
    downloadTextFile(
      csv,
      `${formatProfileFileSlug(profile.fullName)}_google_applications_${getTodayIso()}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const summaryItems: Array<{ label: string; value: number; filter: ApplicationStatus | 'all' }> = [
    { label: t.tracker.total, value: counts.total, filter: 'all' },
    { label: t.statuses.Saved, value: counts.Saved, filter: 'Saved' },
    { label: t.statuses.Applied, value: counts.Applied, filter: 'Applied' },
    { label: t.statuses.Screening, value: counts.Screening, filter: 'Screening' },
    { label: t.statuses.Interviewing, value: counts.Interviewing, filter: 'Interviewing' },
    { label: t.statuses.Offered, value: counts.Offered, filter: 'Offered' },
    { label: t.statuses.Rejected, value: counts.Rejected, filter: 'Rejected' },
  ];

  const firstClosedIndex = useMemo(
    () => filteredRows.findIndex((r) => isClosedStatus(r.status)),
    [filteredRows]
  );

  return (
    <section aria-label={t.tracker.heading}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {t.tracker.heading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.tracker.subtitleForTracks(t.tracks[activeTracks[0]], t.tracks[activeTracks[1]])}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={activeApplications.length === 0}
          className="text-xs"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {t.tracker.exportCsv}
        </Button>
      </div>

      {/* Compact 30-day rolling quota bar */}
      <div
        data-testid="tracker-quota-card"
        className={`mb-4 rounded-2xl border-2 px-4 py-3 shadow-[0_4px_0_var(--surface-ledge)] transition-colors ${
          quota.isAtLimit
            ? 'border-amber-400/60 bg-amber-50/75 dark:border-amber-500/45 dark:bg-amber-950/30'
            : 'border-border bg-card'
        }`}
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CalendarClock
              className={`h-4 w-4 shrink-0 ${
                quota.isAtLimit ? 'text-amber-600 dark:text-amber-400' : 'text-primary'
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="text-xs font-semibold text-foreground">{t.quota.title}</span>
              <span
                data-testid="tracker-quota-value"
                className={`font-mono text-xs font-semibold tabular-nums ${
                  quota.isAtLimit
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-primary'
                }`}
              >
                {t.quota.usedOfLimit(quota.used, quota.limit)}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end shrink-0">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: quota.limit }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 w-8 rounded-full transition-colors ${
                    i < quota.used
                      ? quota.isAtLimit
                        ? 'bg-amber-500'
                        : 'bg-primary'
                      : 'bg-muted'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11.5px] font-medium text-muted-foreground">
              {quota.isAtLimit
                ? quota.nextSlotUnlockDate
                  ? `${t.quota.limitReached} · ${t.quota.nextUnlock(quota.nextSlotUnlockDate)}`
                  : t.quota.limitReached
                : t.quota.remainingSlots(quota.remaining)}
            </span>
          </div>
        </div>
      </div>

      {/* Flat unboxed summary strip */}
      <div className="mb-5 grid grid-cols-3 gap-x-5 gap-y-3 border-y border-border py-3.5 sm:grid-cols-7">
        {summaryItems.map((item) => {
          const active = statusFilter === item.filter;
          return (
            <button
              key={item.filter}
              type="button"
              onClick={() => setStatusFilter(item.filter)}
              className={`text-left transition-opacity ${
                active ? 'opacity-100' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span
                className={`block text-xs ${
                  active ? 'font-semibold text-primary' : 'text-muted-foreground'
                }`}
              >
                {item.label}
              </span>
              <span className="mt-0.5 block font-mono text-xl font-medium tabular-nums text-foreground">
                {item.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label={t.tracker.searchApplications}
              placeholder={t.tracker.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 bg-card pl-9 text-xs font-medium"
            />
          </div>

          <AppSelect<ApplicationStatus | 'all'>
            value={statusFilter}
            onValueChange={setStatusFilter}
            ariaLabel={t.tracker.filterByStatus}
            size="default"
            triggerClassName="h-10 gap-1 px-2 text-xs sm:gap-2 sm:px-3"
            options={statusFilterOptions}
          />

          <AppSelect<JobTrack | 'all'>
            value={trackFilter}
            onValueChange={setTrackFilter}
            ariaLabel={t.tracker.filterByTrack}
            size="default"
            triggerClassName="h-10 gap-1 px-2 text-xs sm:gap-2 sm:px-3"
            options={trackFilterOptions}
          />

          <Popover open={columnsMenuOpen} onOpenChange={setColumnsMenuOpen}>
            <PopoverTrigger
              render={
                <Button
                  ref={columnsTriggerRef}
                  type="button"
                  variant="outline"
                  aria-label={`${t.tracker.columns} (${visibleColumns.length}/${TRACKER_COLUMNS.length})`}
                  data-testid="tracker-columns-trigger"
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                      event.preventDefault();
                      focusColumnOption(
                        event.key === 'ArrowDown' ? 0 : TRACKER_COLUMNS.length - 1
                      );
                    }
                  }}
                  className="h-10 gap-1 px-2 text-xs font-semibold sm:gap-1.5 sm:px-3 bg-card text-foreground border-border hover:bg-muted/50 dark:bg-card dark:hover:bg-muted/60 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/20 aria-expanded:bg-card dark:aria-expanded:bg-card aria-expanded:hover:bg-muted/50 dark:aria-expanded:hover:bg-muted/60 active:translate-y-[2px] active:shadow-[0_1px_0_var(--surface-ledge)]"
                >
                  <span>{t.tracker.columns}</span>
                  <span
                    data-testid="tracker-columns-count"
                    className="rounded-md border border-border bg-muted/80 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-foreground tabular-nums"
                  >
                    {visibleColumns.length}/{TRACKER_COLUMNS.length}
                  </span>
                  <ChevronDown className="h-4 w-4 text-current" aria-hidden="true" />
                </Button>
              }
            />
            <PopoverContent
              align="start"
              sideOffset={6}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  closeColumnsMenuAndFocusTrigger();
                }
              }}
              className="w-56 gap-0 rounded-xl border-2 border-border bg-popover p-1.5 text-popover-foreground shadow-[0_5px_0_var(--surface-ledge)] ring-0"
            >
              <div role="menu" aria-label={t.tracker.columns} className="space-y-1">
                {TRACKER_COLUMNS.map((column, index) => {
                  const isChecked = visibleColumns.includes(column);
                  const isLastSelected = isChecked && visibleColumns.length <= 1;
                  return (
                    <button
                      key={column}
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={isChecked}
                      aria-disabled={isLastSelected || undefined}
                      data-testid={`tracker-column-${column}`}
                      tabIndex={activeColumnIndex === index ? 0 : -1}
                      onClick={() => handleToggleColumn(column)}
                      onKeyDown={(event) => handleColumnOptionKeyDown(event, index)}
                      onFocus={() => setActiveColumnIndex(index)}
                      ref={(element) => {
                        columnOptionRefs.current[index] = element;
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/55 ${
                        isChecked
                          ? isLastSelected
                            ? 'cursor-not-allowed bg-accent/80 font-semibold text-accent-foreground opacity-75'
                            : 'cursor-pointer bg-accent font-semibold text-accent-foreground hover:bg-primary/15'
                          : 'cursor-pointer bg-transparent font-medium text-muted-foreground hover:bg-muted/75 hover:text-foreground'
                      }`}
                    >
                      <span>{t.tracker.cols[column]}</span>
                      <span
                        aria-hidden="true"
                        className="flex h-4 w-4 shrink-0 items-center justify-center text-primary"
                      >
                        {isChecked && <Check className="h-4 w-4 stroke-[2.25]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 border-t-2 border-border/75 pt-2 pb-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="tracker-columns-reset"
                  onClick={handleResetColumns}
                  disabled={activeSelectedColumns === null}
                  className="h-9 w-full text-xs"
                >
                  {t.tracker.resetColumns}
                </Button>
              </div>
              {columnPreferencesError && (
                <p role="alert" className="px-1 pt-1 text-[11px] text-destructive">
                  {t.tracker.columnPreferencesError}
                </p>
              )}
            </PopoverContent>
          </Popover>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          {t.tracker.showingOf}{' '}
          <span className="font-mono font-medium text-foreground">{filteredRows.length}</span> /{' '}
          <span className="font-mono">{activeApplications.length}</span>
        </p>
      </div>

      {/* Sheet table */}
      {filteredRows.length === 0 ? (
        <EmptyState
          testId="tracker-empty-state"
          icon={
            activeApplications.length === 0 ? (
              <ClipboardList className="h-5 w-5" />
            ) : (
              <SearchX className="h-5 w-5" />
            )
          }
          title={
            activeApplications.length === 0 ? t.tracker.emptyNoneTitle : t.tracker.emptyFilteredTitle
          }
          description={
            activeApplications.length === 0 ? t.tracker.emptyNoneDesc : t.tracker.emptyFilteredDesc
          }
          actions={
            <>
              {activeApplications.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setTrackFilter('all');
                    setQuery('');
                  }}
                >
                  {t.jobs.resetFilters}
                </Button>
              )}
              {activeApplications.length === 0 && onBrowseJobs && (
                <Button type="button" variant="outline" size="sm" onClick={onBrowseJobs}>
                  <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.tracker.browseJobsBtn}
                </Button>
              )}
              <Button type="button" size="sm" onClick={() => onSetShowAddModal(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.actions.addApplication}
              </Button>
            </>
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-[0_5px_0_var(--surface-ledge)]">
            <Table className="w-full table-fixed text-xs">
              <TableHeader>
                <TableRow className="border-b-2 border-border bg-muted/70 hover:bg-muted/70">
                  {isColumnVisible('company') && (
                    <TableHead className="h-9 w-[120px] px-0.5 text-[11px] font-medium text-muted-foreground md:w-[130px] md:px-1.5">
                      {t.tracker.cols.company}
                    </TableHead>
                  )}
                  {isColumnVisible('role') && (
                    <TableHead className="h-9 w-[140px] pl-2 pr-1 text-[11px] font-medium text-muted-foreground md:w-[180px] md:px-2">
                      {t.tracker.cols.role}
                    </TableHead>
                  )}
                  {isColumnVisible('status') && (
                    <TableHead className="h-9 w-[110px] px-0.5 text-[11px] font-medium text-muted-foreground md:w-[140px] md:px-1.5">
                      {t.tracker.cols.status}
                    </TableHead>
                  )}
                  {isColumnVisible('date') && (
                    <TableHead className="h-9 w-[140px] px-0.5 md:px-1.5 text-[11px] font-medium text-muted-foreground">
                      {t.tracker.cols.date}
                    </TableHead>
                  )}
                  {isColumnVisible('track') && (
                    <TableHead className="h-9 w-[80px] px-0.5 text-[11px] font-medium text-muted-foreground md:w-[125px] md:px-1.5">
                      {t.tracker.cols.track}
                    </TableHead>
                  )}
                  {isColumnVisible('source') && (
                    <TableHead className="h-9 w-[130px] px-0.5 text-[11px] font-medium text-muted-foreground md:px-1.5">
                      {t.tracker.cols.source}
                    </TableHead>
                  )}
                  {isColumnVisible('salary') && (
                    <TableHead className="h-9 w-[100px] px-0.5 text-[11px] font-medium text-muted-foreground md:w-[120px] md:px-1.5">
                      {t.tracker.cols.salary}
                    </TableHead>
                  )}
                  {isColumnVisible('notes') && (
                    <TableHead className="h-9 w-[130px] px-0.5 text-[11px] font-medium text-muted-foreground md:w-[200px] md:px-1.5">
                      {t.tracker.cols.notes}
                    </TableHead>
                  )}
                  <TableHead className="h-9 w-[50px] bg-muted/90 pl-0.5 pr-2 md:px-1.5 text-right">
                    <span className="sr-only">{t.tracker.cols.actions}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row, idx) => {
                  const closed = isClosedStatus(row.status);
                  const isFirstClosedDivider = firstClosedIndex > 0 && idx === firstClosedIndex;
                  const rowBg =
                    idx % 2 === 0
                      ? 'bg-card'
                      : 'bg-slate-50 dark:bg-[#1B1F25]';

                  return (
                    <TableRow
                      key={row.id}
                      data-status={row.status}
                      className={`group border-b border-border/70 transition-none hover:bg-accent dark:hover:bg-[#102F2B] ${rowBg} ${
                        closed ? 'opacity-70 hover:opacity-100' : ''
                      } ${isFirstClosedDivider ? 'border-t-2 border-t-border' : ''}`}
                    >
                      {isColumnVisible('company') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1">
                          <input
                            type="text"
                            title={row.company}
                            aria-label={t.tracker.companyForRole(row.role)}
                            value={row.company}
                            onChange={(e) => onUpdateRow(row.id, { company: e.target.value })}
                            className="w-full truncate rounded-xs bg-transparent px-0.5 py-1 text-xs font-medium text-foreground hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary md:px-1"
                          />
                        </TableCell>
                      )}
                      {isColumnVisible('role') && (
                        <TableCell className="pl-2 pr-0.5 py-1.5 md:px-1.5">
                          <div className="flex items-center gap-0.5">
                            <input
                              type="text"
                              title={row.role}
                              aria-label={t.tracker.roleAtCompany(row.company)}
                              value={row.role}
                              onChange={(e) => onUpdateRow(row.id, { role: e.target.value })}
                              className="w-full truncate rounded-xs bg-transparent px-0.5 py-1 text-xs text-foreground/90 hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary md:px-1"
                            />
                            {row.jobId && (
                              <IconTooltip label={t.jobs.openJobWorkspace}>
                                <button
                                  type="button"
                                  aria-label={t.tracker.openWorkspaceForRole(
                                    row.role,
                                    row.company
                                  )}
                                  onClick={() => onOpenLinkedJob(row.jobId!)}
                                  className="shrink-0 rounded-xs p-1 text-muted-foreground hover:text-primary"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </button>
                              </IconTooltip>
                            )}
                          </div>
                        </TableCell>
                      )}

                      {/* Custom Pill UI status selector */}
                      {isColumnVisible('status') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1.5">
                          <AppSelect<ApplicationStatus>
                            value={row.status}
                            onValueChange={(next) => onUpdateRow(row.id, { status: next })}
                            ariaLabel={t.tracker.statusForRole(row.role, row.company)}
                            size="sm"
                            triggerClassName={`h-6 w-auto max-w-full rounded-full border py-0.5 pl-1.5 pr-1.5 text-[11px] font-medium leading-tight shadow-none md:pl-2.5 md:pr-2 ${STATUS_PILL_CLS[row.status]}`}
                            contentClassName="min-w-[140px]"
                            options={statusOptions}
                          />
                        </TableCell>
                      )}

                      {isColumnVisible('date') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1">
                          <DatePickerField
                            compact
                            value={row.dateApplied}
                            onChange={(iso) => onUpdateRow(row.id, { dateApplied: iso })}
                            dateLocale={t.dateLocale}
                            ariaLabel={t.tracker.dateAppliedForCompany(row.company)}
                            placeholder={t.tracker.pickDate}
                          />
                        </TableCell>
                      )}

                      {/* Map-color-coded Track selector (replaces redundant Resume column) */}
                      {isColumnVisible('track') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1.5">
                          <AppSelect<JobTrack>
                            value={row.track}
                            onValueChange={(next) =>
                              onUpdateRow(row.id, { track: next, resumeUsed: TRACK_LABELS[next] })
                            }
                            ariaLabel={t.tracker.trackForRole(row.role, row.company)}
                            size="sm"
                            leadingIcon={
                              <span
                                className={`inline-block h-2 w-2 shrink-0 rounded-full ${TRACK_DOT_CLS[row.track]}`}
                                aria-hidden="true"
                              />
                            }
                            triggerClassName={`h-6 w-auto max-w-full rounded-full border py-0.5 pl-1.5 pr-1.5 text-[11px] font-medium leading-tight shadow-none md:pl-2 md:pr-2 ${TRACK_PILL_CLS[row.track]}`}
                            contentClassName="min-w-[126px]"
                            options={trackShortOptions}
                          />
                        </TableCell>
                      )}

                      {isColumnVisible('source') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1">
                          <input
                            type="text"
                            title={localizeJobSource(row.source, t)}
                            aria-label={t.tracker.sourceForCompany(row.company)}
                            value={localizeJobSource(row.source, t)}
                            onChange={(e) =>
                              onUpdateRow(row.id, {
                                source: normalizeJobSource(e.target.value, t),
                              })
                            }
                            className="w-full truncate rounded-xs bg-transparent px-0.5 py-1 text-xs text-muted-foreground hover:bg-background/80 focus:bg-background focus:text-foreground focus:outline-1 focus:outline-primary md:px-1"
                          />
                        </TableCell>
                      )}

                      {isColumnVisible('salary') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1">
                          <input
                            type="text"
                            title={row.salary}
                            aria-label={t.tracker.salaryForCompany(row.company)}
                            value={row.salary}
                            placeholder="—"
                            onChange={(e) => onUpdateRow(row.id, { salary: e.target.value })}
                            className="w-full truncate rounded-xs bg-transparent px-0.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground hover:bg-background/80 focus:bg-background focus:text-foreground focus:outline-1 focus:outline-primary md:px-1"
                          />
                        </TableCell>
                      )}

                      {isColumnVisible('notes') && (
                        <TableCell className="px-0.5 py-1.5 md:px-1">
                          <input
                            type="text"
                            title={row.notes}
                            aria-label={t.tracker.notesForCompany(row.company)}
                            value={row.notes}
                            placeholder="..."
                            onChange={(e) => onUpdateRow(row.id, { notes: e.target.value })}
                            className="w-full truncate rounded-xs bg-transparent px-0.5 py-1 text-xs text-foreground/90 hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary md:px-1"
                          />
                        </TableCell>
                      )}

                      <TableCell className="pl-0.5 pr-2 py-1.5 text-right whitespace-nowrap md:px-1.5">
                        <IconTooltip label={t.actions.delete} side="left">
                          <button
                            type="button"
                            aria-label={t.tracker.deleteApplicationForRole(
                              row.role,
                              row.company
                            )}
                            onClick={() => onDeleteRow(row.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-border bg-card text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </IconTooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* shadcn Dialog for adding manual row */}
      <Dialog
        open={showAddModal}
        onOpenChange={(open) => {
          if (!open) resetForm();
          onSetShowAddModal(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">{t.tracker.addModalTitle}</DialogTitle>
            <DialogDescription>{t.tracker.addModalDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-3" noValidate>
            {formError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="aa-company" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.company} *
                </label>
                <Input
                  id="aa-company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    setFormError('');
                  }}
                  placeholder={t.tracker.companyPlaceholder}
                />
              </div>
              <div>
                <label htmlFor="aa-role" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.role} *
                </label>
                <Input
                  id="aa-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    setFormError('');
                  }}
                  placeholder={t.tracker.rolePlaceholder}
                />
              </div>
              <div>
                <label htmlFor="aa-track" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.track}
                </label>
                <AppSelect<JobTrack>
                  id="aa-track"
                  value={track}
                  onValueChange={(next) => {
                    setTrack(next);
                    setResumeUsed(TRACK_LABELS[next]);
                  }}
                  ariaLabel={t.tracker.cols.track}
                  triggerClassName="h-10 w-full bg-card px-3 text-sm dark:bg-card"
                  options={trackFullOptions}
                />
              </div>
              <div>
                <label htmlFor="aa-status" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.status}
                </label>
                <AppSelect<ApplicationStatus>
                  id="aa-status"
                  value={status}
                  onValueChange={setStatus}
                  ariaLabel={t.tracker.cols.status}
                  triggerClassName="h-10 w-full bg-card px-3 text-sm dark:bg-card"
                  options={statusOptions}
                />
              </div>
              <div>
                <label htmlFor="aa-date" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.date}
                </label>
                <DatePickerField
                  id="aa-date"
                  value={dateApplied}
                  onChange={setDateApplied}
                  dateLocale={t.dateLocale}
                  ariaLabel={t.tracker.cols.date}
                  placeholder={t.tracker.pickDate}
                />
              </div>
              <div>
                <label htmlFor="aa-resume" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.resume}
                </label>
                <Input
                  id="aa-resume"
                  type="text"
                  value={resumeUsed}
                  onChange={(e) => setResumeUsed(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="aa-source" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.source}
                </label>
                <Input
                  id="aa-source"
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder={t.tracker.sourcePlaceholder}
                />
              </div>
              <div>
                <label htmlFor="aa-salary" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.salary}
                </label>
                <Input
                  id="aa-salary"
                  type="text"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder={t.tracker.salaryPlaceholder}
                />
              </div>
              <div>
                <label htmlFor="aa-hood" className="mb-1 block text-xs font-medium text-foreground">
                  {t.addJob.neighborhood}
                </label>
                <Input
                  id="aa-hood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="aa-contact" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.contactReferral}
                </label>
                <Input
                  id="aa-contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={t.tracker.optionalPlaceholder}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="aa-url" className="mb-1 block text-xs font-medium text-foreground">
                  {t.addJob.postingUrl}
                </label>
                <Input
                  id="aa-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={t.tracker.urlPlaceholder}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="aa-notes" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.notes}
                </label>
                <Textarea
                  id="aa-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.tracker.notesPlaceholder}
                />
              </div>
            </div>

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm();
                  onSetShowAddModal(false);
                }}
              >
                {t.actions.cancel}
              </Button>
              <Button type="submit">{t.tracker.saveRow}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};

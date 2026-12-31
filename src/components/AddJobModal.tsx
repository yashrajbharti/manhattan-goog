import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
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
import type { ActiveTracksPair, JobListing, JobSource, JobTrack, WorkMode } from '../types';
import { GOOGLE_LOCATIONS, JOB_SOURCES } from '../types';
import type { Dictionary } from '../utils/i18n';
import { parseLinkedInJobPaste } from '../utils/jobParser';
import { AppSelect } from './AppSelect';

interface AddJobModalProps {
  open: boolean;
  activeTracks: ActiveTracksPair;
  t: Dictionary;
  onClose: () => void;
  onAdd: (job: JobListing) => void;
}

const labelCls = 'block text-xs font-medium text-foreground mb-1';
const fieldSelectCls = 'h-10 w-full bg-card px-3 text-sm dark:bg-card';

export const AddJobModal: React.FC<AddJobModalProps> = ({
  open,
  activeTracks,
  t,
  onClose,
  onAdd,
}) => {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('Google');
  const [track, setTrack] = useState<JobTrack>(activeTracks[0]);
  const [neighborhood, setNeighborhood] = useState(GOOGLE_LOCATIONS[0].name);
  const [address, setAddress] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [salaryRange, setSalaryRange] = useState('');
  const [source, setSource] = useState<JobSource>('Google Careers');
  const [applyUrl, setApplyUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [parsedReqs, setParsedReqs] = useState<string[]>([]);
  const [parsedDesc, setParsedDesc] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeTracks.includes(track)) {
      setTrack(activeTracks[0]);
    }
  }, [activeTracks, track]);

  const trackOptions = useMemo(
    () =>
      activeTracks.map((tr) => ({
        value: tr,
        label: t.tracks[tr],
      })),
    [activeTracks, t.tracks]
  );

  const locationOptions = useMemo(
    () => GOOGLE_LOCATIONS.map((n) => ({ value: n.name, label: n.name })),
    []
  );

  const workModeOptions = useMemo(
    () => [
      { value: 'Hybrid' as WorkMode, label: t.workModes.Hybrid },
      { value: 'Remote' as WorkMode, label: t.workModes.Remote },
      { value: 'On-site' as WorkMode, label: t.workModes['On-site'] },
    ],
    [t.workModes]
  );

  const sourceOptions = useMemo(
    () => JOB_SOURCES.map((s) => ({ value: s, label: t.jobSources[s] })),
    [t.jobSources]
  );

  const reset = () => {
    setTitle('');
    setCompany('Google');
    setTrack(activeTracks[0]);
    setNeighborhood(GOOGLE_LOCATIONS[0].name);
    setAddress('');
    setWorkMode('Hybrid');
    setSalaryRange('');
    setSource('Google Careers');
    setApplyUrl('');
    setSummary('');
    setPasteText('');
    setParsedReqs([]);
    setParsedDesc([]);
    setError('');
  };

  const handleAutoFillFromPaste = () => {
    if (!pasteText.trim()) return;
    const parsed = parseLinkedInJobPaste(pasteText);
    if (parsed.title) setTitle(parsed.title);
    setCompany(parsed.company || 'Google');
    setTrack(activeTracks.includes(parsed.track) ? parsed.track : activeTracks[0]);
    setNeighborhood(parsed.neighborhood);
    setWorkMode(parsed.workMode);
    setSource(parsed.source);
    if (parsed.salaryRange) setSalaryRange(parsed.salaryRange);
    if (parsed.applyUrl) setApplyUrl(parsed.applyUrl);
    if (parsed.summary) setSummary(parsed.summary);
    setParsedDesc(parsed.description);
    setParsedReqs(parsed.requirements);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim()) {
      setError(t.addJob.validationRequired);
      return;
    }

    const loc =
      GOOGLE_LOCATIONS.find((n) => n.name === neighborhood) ?? GOOGLE_LOCATIONS[0];
    const resolvedWorkMode: WorkMode = /remote/i.test(loc.name) ? 'Remote' : workMode;

    const safeUrl = applyUrl.trim()
      ? applyUrl.trim().startsWith('http')
        ? applyUrl.trim()
        : `https://${applyUrl.trim()}`
      : `https://www.google.com/about/careers/applications/jobs/results?q=${encodeURIComponent(title.trim())}`;

    const newJob: JobListing = {
      id: `job-custom-${Date.now()}`,
      title: title.trim(),
      company: company.trim(),
      track,
      neighborhood: loc.name,
      address: address.trim() || loc.address,
      lat: loc.lat,
      lng: loc.lng,
      workMode: resolvedWorkMode,
      salaryRange: salaryRange.trim() || 'See posting',
      employmentType: 'Full-time',
      source,
      postedLabel: 'Added manually',
      postedDaysAgo: 0,
      applyUrl: safeUrl,
      summary:
        summary.trim() || `${title.trim()} opportunity at ${company.trim()} (${loc.name}).`,
      description:
        parsedDesc.length > 0
          ? parsedDesc
          : summary.trim()
            ? summary
                .trim()
                .split(/\n+/)
                .filter(Boolean)
            : ['Review full qualifications on Google Careers before submitting.'],
      requirements: parsedReqs,
      keywords: [track, ...title.toLowerCase().split(/\s+/).filter((w) => w.length > 2)],
      contacts: [],
      isCustom: true,
    };

    reset();
    onAdd(newJob);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">{t.addJob.title}</DialogTitle>
          <DialogDescription>{t.addJob.desc}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="rounded-lg border border-primary/20 bg-primary/[0.03] p-3 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="nj-quick-paste"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {t.addJob.quickPasteLabel}
              </label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="linkedin-autofill-btn"
                disabled={!pasteText.trim()}
                onClick={handleAutoFillFromPaste}
                className="h-6 bg-background/60 text-[11px] dark:bg-background/35"
              >
                {t.addJob.autoFillBtn}
              </Button>
            </div>
            <Textarea
              id="nj-quick-paste"
              data-testid="linkedin-quick-paste"
              rows={2}
              placeholder={t.addJob.quickPastePlaceholder}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="min-h-0 bg-background/55 text-xs dark:bg-background/35"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-title">
                {t.addJob.jobTitle}
              </label>
              <Input
                id="nj-title"
                type="text"
                required
                placeholder={t.addJob.jobTitlePlaceholder}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-company">
                {t.addJob.company}
              </label>
              <Input
                id="nj-company"
                type="text"
                required
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-track">
                {t.addJob.track}
              </label>
              <AppSelect<JobTrack>
                id="nj-track"
                value={track}
                onValueChange={setTrack}
                ariaLabel={t.addJob.track}
                triggerClassName={fieldSelectCls}
                options={trackOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-hood">
                {t.addJob.neighborhood}
              </label>
              <AppSelect<string>
                id="nj-hood"
                value={neighborhood}
                onValueChange={(nextLoc) => {
                  setNeighborhood(nextLoc);
                  if (/remote/i.test(nextLoc)) setWorkMode('Remote');
                }}
                ariaLabel={t.addJob.neighborhood}
                triggerClassName={fieldSelectCls}
                options={locationOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-mode">
                {t.addJob.workSchedule}
              </label>
              <AppSelect<WorkMode>
                id="nj-mode"
                value={workMode}
                onValueChange={setWorkMode}
                ariaLabel={t.addJob.workSchedule}
                triggerClassName={fieldSelectCls}
                options={workModeOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-source">
                {t.addJob.source}
              </label>
              <AppSelect<JobSource>
                id="nj-source"
                value={source}
                onValueChange={setSource}
                ariaLabel={t.addJob.source}
                triggerClassName={fieldSelectCls}
                options={sourceOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-salary">
                {t.addJob.salaryRange}
              </label>
              <Input
                id="nj-salary"
                type="text"
                placeholder={t.addJob.salaryPlaceholder}
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-address">
                {t.addJob.streetAddress}
              </label>
              <Input
                id="nj-address"
                type="text"
                placeholder={t.addJob.addressPlaceholder}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-url">
                {t.addJob.postingUrl}
              </label>
              <Input
                id="nj-url"
                type="url"
                placeholder="https://www.google.com/about/careers/applications/jobs/results/..."
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-summary">
                {t.addJob.summary}
              </label>
              <Textarea
                id="nj-summary"
                rows={3}
                placeholder={t.addJob.summaryPlaceholder}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              {t.actions.cancel}
            </Button>
            <Button type="submit">{t.addJob.saveListing}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

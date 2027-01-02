import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Columns2, Download, Eye, Loader2, Pencil, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type {
  ActiveTracksPair,
  CoverLetterTemplate,
  FormFillField,
  JobTrack,
  ResumeData,
  ResumeTailorStyle,
} from '../types';
import {
  buildDefaultCoverTemplateForProfile,
  buildDefaultFormFillFieldsForProfile,
  buildDefaultResumesForProfile,
  formatProfileFileSlug,
  type UserProfile,
} from '../utils/profile';
import { applyResumeStyleToBase, findPlaceholders } from '../utils/tailor';
import {
  buildCoverLetterTemplateText,
  buildResumeFilename,
  downloadCoverLetterTemplatePdf,
  downloadResumePdf,
  downloadTextFile,
} from '../utils/pdfExport';
import type { Dictionary } from '../utils/i18n';
import { localizeKnownErrorMessage } from '../utils/i18n';
import {
  aiGenerateCoverTemplate,
  aiRefineBaseResume,
  useBrowserAiWorker,
} from '../utils/aiClient';
import { FormFillPanel } from './FormFillPanel';
import { IconTooltip } from './IconTooltip';
import { ResumeEditorForm } from './ResumeEditorForm';
import { ResumePreview } from './ResumePreview';
import { WorkerProgressBar } from './WorkerProgressBar';
import { extractResumeText, parseResumeText, ResumeImportError } from '../utils/resumeImport';

interface ResumesTabProps {
  profile: UserProfile;
  activeTracks: ActiveTracksPair;
  resumes: Record<JobTrack, ResumeData>;
  coverLetterTemplate: CoverLetterTemplate;
  formFillFields: FormFillField[];
  lastSavedLabel: string;
  t: Dictionary;
  onShowUndoToast?: (message: string, onUndo: () => void) => void;
  onUpdateResume: (track: JobTrack, next: ResumeData) => void;
  onUpdateCoverTemplate: (next: CoverLetterTemplate) => void;
  onUpdateFormFillFields: (next: FormFillField[]) => void;
}

type StudioSection = JobTrack | 'cover-template' | 'form-fill';
type ResumeViewMode = 'preview' | 'split' | 'edit';

export const ResumesTab: React.FC<ResumesTabProps> = ({
  profile,
  activeTracks,
  resumes,
  coverLetterTemplate,
  formFillFields,
  lastSavedLabel,
  t,
  onShowUndoToast,
  onUpdateResume,
  onUpdateCoverTemplate,
  onUpdateFormFillFields,
}) => {
  const [active, setActive] = useState<StudioSection>(activeTracks[0]);
  const [viewMode, setViewMode] = useState<ResumeViewMode>('preview');
  const [confirmReset, setConfirmReset] = useState(false);
  const [tplPrompt, setTplPrompt] = useState('');
  const [tplLoading, setTplLoading] = useState(false);
  const [tplReveal, setTplReveal] = useState(false);
  const [tplError, setTplError] = useState('');
  const [resumeStyle, setResumeStyle] = useState<ResumeTailorStyle>('balanced');
  const [resumePrompt, setResumePrompt] = useState('');
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeReveal, setResumeReveal] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [resumeImportLoading, setResumeImportLoading] = useState(false);
  const [resumeImportError, setResumeImportError] = useState('');
  const [resumeImportStatus, setResumeImportStatus] = useState('');
  const resumeFileInputRef = useRef<HTMLInputElement | null>(null);
  const aiWorker = useBrowserAiWorker();

  // If user swaps active tracks from the top bar while viewing a deselected track resume, switch cleanly
  useEffect(() => {
    if (
      active !== 'cover-template' &&
      active !== 'form-fill' &&
      !activeTracks.includes(active)
    ) {
      setActive(activeTracks[0]);
      setConfirmReset(false);
    }
  }, [active, activeTracks]);

  const isResumeTrack = active !== 'cover-template' && active !== 'form-fill';
  const activeResume = isResumeTrack ? resumes[active] : resumes[activeTracks[0]];
  const placeholders = useMemo(() => findPlaceholders(activeResume), [activeResume]);

  const handleApplyBaseStyle = (style: ResumeTailorStyle) => {
    setResumeStyle(style);
    if (!isResumeTrack) return;
    const styled = applyResumeStyleToBase(resumes[active], style);
    onUpdateResume(active, styled);
    setResumeReveal(true);
    window.setTimeout(() => setResumeReveal(false), 1100);
  };

  const handleRefineBaseResume = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isResumeTrack) return;
    setResumeLoading(true);
    setResumeError('');
    try {
      const nextResume = await aiRefineBaseResume({
        baseResume: resumes[active],
        style: resumeStyle,
        instruction: resumePrompt.trim() || undefined,
      });
      onUpdateResume(active, nextResume);
      setResumeReveal(true);
      window.setTimeout(() => setResumeReveal(false), 1200);
    } catch (err) {
      setResumeError(
        err instanceof Error
          ? localizeKnownErrorMessage(err.message, t)
          : t.errors.baseResumeRefinementFailed
      );
    } finally {
      setResumeLoading(false);
    }
  };

  const handleGenerateCoverTemplate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!tplPrompt.trim()) return;
    setTplLoading(true);
    setTplError('');
    try {
      const nextTemplate = await aiGenerateCoverTemplate({
        currentTemplate: coverLetterTemplate,
        instruction: tplPrompt.trim(),
        candidateName: resumes[activeTracks[0]].fullName || profile.fullName,
      });
      onUpdateCoverTemplate(nextTemplate);
      setTplReveal(true);
      window.setTimeout(() => setTplReveal(false), 1200);
    } catch (err) {
      setTplError(
        err instanceof Error
          ? localizeKnownErrorMessage(err.message, t)
          : t.errors.coverTemplateGenerationFailed
      );
    } finally {
      setTplLoading(false);
    }
  };

  const handleReset = () => {
    if (active === 'cover-template') {
      onUpdateCoverTemplate(buildDefaultCoverTemplateForProfile(profile));
      setTplError('');
    } else if (active === 'form-fill') {
      onUpdateFormFillFields(buildDefaultFormFillFieldsForProfile(profile));
    } else {
      const defaults = buildDefaultResumesForProfile(profile);
      onUpdateResume(active, defaults[active]);
    }
    setConfirmReset(false);
  };

  const handleResumeImport = async (file: File) => {
    if (!isResumeTrack) return;
    setResumeImportLoading(true);
    setResumeImportError('');
    setResumeImportStatus('');
    try {
      const text = await extractResumeText(file);
      const parsed = parseResumeText(text);
      const hasResumeContent =
        parsed.fullName ||
        parsed.email ||
        parsed.phone ||
        parsed.about ||
        parsed.summary?.length ||
        parsed.skills?.length ||
        parsed.experience?.length ||
        parsed.education?.length ||
        parsed.extracurricular?.length ||
        parsed.links?.length;
      if (!hasResumeContent) throw new ResumeImportError('noText');

      const previousResume = resumes[active];
      onUpdateResume(active, {
        ...previousResume,
        fullName: parsed.fullName ?? '',
        headline: parsed.headline ?? '',
        location: parsed.location ?? '',
        phone: parsed.phone ?? '',
        email: parsed.email ?? '',
        linkedinUrl: parsed.linkedinUrl ?? '',
        workAuth: parsed.workAuth ?? '',
        about: parsed.about ?? '',
        summary: parsed.summary ?? [],
        skills: parsed.skills ?? [],
        experience: parsed.experience ?? [],
        education: parsed.education ?? [],
        languages: parsed.languages ?? [],
        extracurricular: parsed.extracurricular ?? [],
        links: parsed.links ?? [],
        originalPdfPath: '',
        originalPdfName: file.name,
        updatedAt: new Date().toISOString(),
      });
      onShowUndoToast?.(t.resumes.resumeImportUndo, () => onUpdateResume(active, previousResume));
      setResumeImportStatus(t.resumes.resumeImportSuccess(file.name));
    } catch (error) {
      const code = error instanceof ResumeImportError ? error.code : undefined;
      setResumeImportError(
        code === 'unsupported'
          ? t.resumes.resumeImportUnsupported
          : code === 'tooLarge'
            ? t.resumes.resumeImportTooLarge
            : code === 'noText'
              ? t.resumes.resumeImportNoText
              : t.resumes.resumeImportFailed
      );
    } finally {
      setResumeImportLoading(false);
    }
  };

  return (
    <section aria-label={t.resumes.heading}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {t.resumes.heading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.resumes.subtitleForTracks(t.tracks[activeTracks[0]], t.tracks[activeTracks[1]])}
          </p>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {lastSavedLabel}
        </span>
      </div>

      {/* Selector & action bar */}
      <div className="mb-5 rounded-2xl border-2 border-border bg-card p-3 shadow-[0_4px_0_var(--surface-ledge)] lg:px-3.5">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between xl:gap-3">
          <div
          className="grid w-full grid-cols-2 gap-1 rounded-xl border-2 border-border bg-muted/70 p-1 md:grid-cols-4 xl:inline-flex xl:w-auto xl:shrink-0"
          role="tablist"
          aria-label={t.resumes.selectBaseDocument}
        >
          {(
            [
              {
                id: activeTracks[0],
                label:
                  activeTracks[0] === 'hr'
                    ? t.tracksShort.hr
                    : t.tracks[activeTracks[0]],
              },
              {
                id: activeTracks[1],
                label:
                  activeTracks[1] === 'hr'
                    ? t.tracksShort.hr
                    : t.tracks[activeTracks[1]],
              },
              { id: 'cover-template', label: t.resumes.coverTemplateTab },
              { id: 'form-fill', label: t.resumes.formFillTab },
            ] as Array<{ id: StudioSection; label: string }>
          ).map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActive(item.id);
                  setConfirmReset(false);
                }}
                className={`truncate rounded-lg border-2 px-2 py-1.5 text-center text-xs font-bold transition-[transform,box-shadow,background-color,color] duration-100 xl:px-3 xl:whitespace-nowrap xl:shrink-0 ${
                  isActive
                    ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 xl:w-auto xl:flex-nowrap xl:justify-end">
          {isResumeTrack && (
            <div
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-border bg-muted/70 p-1"
              role="group"
              aria-label={t.resumes.resumeViewMode}
            >
              <IconTooltip label={t.resumes.livePreview}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'preview'}
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                    viewMode === 'preview'
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.livePreview}
                </button>
              </IconTooltip>
              <IconTooltip label={t.resumes.split}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'split'}
                  onClick={() => setViewMode('split')}
                  className={`hidden items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap xl:inline-flex ${
                    viewMode === 'split'
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.split}
                </button>
              </IconTooltip>
              <IconTooltip label={t.resumes.edit}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'edit'}
                  onClick={() => setViewMode('edit')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                    viewMode === 'edit'
                      ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.edit}
                </button>
              </IconTooltip>
            </div>
          )}

          <div
            className={cn(
              'flex shrink-0 items-center',
              isResumeTrack ? 'sm:ml-auto xl:ml-0' : 'ml-auto xl:ml-0'
            )}
          >
            <IconTooltip label={t.resumes.restoreDefaults}>
              <Button
                variant="outline"
                size="sm"
                data-testid="resume-reset-btn"
                aria-expanded={confirmReset}
                aria-label={t.actions.reset}
                onClick={() => setConfirmReset((v) => !v)}
                className={cn(
                  'h-9 w-9 shrink-0 px-0 text-xs 2xl:w-auto 2xl:px-2.5',
                  confirmReset
                    ? 'border-destructive/65 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">{t.actions.reset}</span>
              </Button>
            </IconTooltip>
          </div>

          {isResumeTrack && (
            <div
              className={cn(
                'grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:items-center xl:flex-nowrap',
                activeResume.originalPdfPath ? 'grid-cols-2' : 'grid-cols-1'
              )}
            >
              <input
                ref={resumeFileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="sr-only"
                aria-label={t.resumes.uploadResume}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (file) void handleResumeImport(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={resumeImportLoading}
                onClick={() => resumeFileInputRef.current?.click()}
                className="col-span-full w-full shrink-0 text-xs whitespace-nowrap sm:col-span-1 sm:w-auto"
              >
                {resumeImportLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {resumeImportLoading ? t.resumes.importingResume : t.resumes.uploadResume}
              </Button>
              {activeResume.originalPdfPath && (
                <IconTooltip label={t.actions.originalPdf}>
                  <a
                    href={activeResume.originalPdfPath}
                    download={activeResume.originalPdfName}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'w-full shrink-0 text-xs whitespace-nowrap sm:w-auto'
                    )}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.actions.originalPdf}
                  </a>
                </IconTooltip>
              )}
              <IconTooltip label={t.actions.downloadPdf}>
                <Button
                  size="sm"
                  onClick={() =>
                    downloadResumePdf(activeResume, buildResumeFilename(activeResume))
                  }
                  className="w-full shrink-0 text-xs whitespace-nowrap sm:w-auto"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.actions.downloadPdf}
                </Button>
              </IconTooltip>
            </div>
          )}

          {active === 'cover-template' && (
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center xl:flex-nowrap">
              <IconTooltip label={t.detail.downloadTxt}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadTextFile(
                      buildCoverLetterTemplateText(coverLetterTemplate, resumes.hr),
                      `${formatProfileFileSlug(resumes.hr.fullName || profile.fullName)}_cover_letter_template.txt`
                    )
                  }
                  className="w-full shrink-0 text-xs whitespace-nowrap sm:w-auto"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.detail.downloadTxt}
                </Button>
              </IconTooltip>
              <IconTooltip label={t.actions.downloadPdf}>
                <Button
                  size="sm"
                  onClick={() =>
                    downloadCoverLetterTemplatePdf(coverLetterTemplate, resumes.hr)
                  }
                  className="w-full shrink-0 text-xs whitespace-nowrap sm:w-auto"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.actions.downloadPdf}
                </Button>
              </IconTooltip>
            </div>
          )}
        </div>
        </div>

        {isResumeTrack && (
          <p className="mt-2 text-[11px] text-muted-foreground">{t.resumes.resumeImportHint}</p>
        )}
        {resumeImportError && (
          <p role="alert" className="mt-2 text-xs font-medium text-destructive">
            {resumeImportError}
          </p>
        )}
        {resumeImportStatus && (
          <p role="status" className="mt-2 text-xs font-medium text-primary">
            {resumeImportStatus}
          </p>
        )}

        {confirmReset && (
          <div
            role="alert"
            data-testid="confirm-reset-bar"
            className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border-2 border-destructive/45 bg-destructive/[0.06] px-3.5 py-2.5 text-xs"
          >
            <span className="inline-flex items-center gap-2 font-bold text-foreground">
              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
              {t.resumes.restoreDefaults}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmReset(false)}>
                {t.actions.cancel}
              </Button>
              <Button variant="destructive" size="sm" onClick={handleReset}>
                {t.actions.confirm}
              </Button>
            </div>
          </div>
        )}
      </div>

      {active === 'form-fill' ? (
        <div className="mx-auto max-w-3xl rounded-2xl border-2 border-border bg-card p-6 shadow-[0_5px_0_var(--surface-ledge)]">
          <h2 className="font-display text-base font-bold text-foreground">
            {t.resumes.formFillHeading}
          </h2>
          <div className="mt-2">
            <FormFillPanel
              baseFields={formFillFields}
              t={t}
              onShowUndoToast={onShowUndoToast}
              onUpdateBaseFields={onUpdateFormFillFields}
            />
          </div>
        </div>
      ) : active === 'cover-template' ? (
        <div className="mx-auto max-w-2xl rounded-2xl border-2 border-border bg-card p-6 shadow-[0_5px_0_var(--surface-ledge)]">
          <h2 className="font-display text-base font-bold text-foreground">
            {t.resumes.templateHeading}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.resumes.templateDesc}{' '}
            <code className="font-mono text-[11px] text-foreground">{'{{role}}'}</code> /{' '}
            <code className="font-mono text-[11px] text-foreground">{'{{company}}'}</code>.
          </p>

          <div className="mt-4">
            <form
              onSubmit={handleGenerateCoverTemplate}
              className="rounded-xl border-2 border-primary/30 bg-primary/[0.04] p-3 dark:border-primary/35 dark:bg-primary/[0.06]"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  type="text"
                  aria-label={t.resumes.coverLetterPromptLabel}
                  data-testid="cover-template-ai-input"
                  placeholder={t.resumes.templateAiPlaceholder}
                  value={tplPrompt}
                  onChange={(e) => setTplPrompt(e.target.value)}
                  className="h-9 flex-1 bg-card text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={tplLoading || !tplPrompt.trim()}
                  data-loading={tplLoading ? 'true' : undefined}
                  className="ai-cta-btn h-9 shrink-0 text-xs"
                >
                  {tplLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      {t.resumes.templateAiGenerating}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.resumes.templateAiGenerate}
                    </>
                  )}
                </Button>
              </div>
              <WorkerProgressBar
                workerState={aiWorker.workerState}
                workerProgress={aiWorker.workerProgress}
                workerStatusText={aiWorker.workerStatusText}
                t={t}
              />
            </form>
            {tplError && (
              <p
                role="alert"
                className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {tplError}
              </p>
            )}
          </div>

          <div
            className={`relative mt-5 space-y-4 overflow-hidden rounded-lg p-1 transition-all ${
              tplLoading ? 'ring-2 ring-primary/40' : tplReveal ? 'ring-2 ring-primary/35' : ''
            }`}
          >
            <div>
              <label htmlFor="tpl-greeting" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.greetingDefault}
              </label>
              <Input
                id="tpl-greeting"
                type="text"
                value={coverLetterTemplate.greetingDefault}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, greetingDefault: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-opening" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.openingSentence}
              </label>
              <Textarea
                id="tpl-opening"
                rows={2}
                value={coverLetterTemplate.openingStyle}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, openingStyle: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-closing" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.closingParagraph}
              </label>
              <Textarea
                id="tpl-closing"
                rows={3}
                value={coverLetterTemplate.closingLine}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, closingLine: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-extra" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.extraNote}
              </label>
              <Textarea
                id="tpl-extra"
                rows={2}
                placeholder={t.resumes.availabilityPlaceholder}
                value={coverLetterTemplate.customNote}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, customNote: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-signoff" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.signOff}
              </label>
              <Input
                id="tpl-signoff"
                type="text"
                value={coverLetterTemplate.signOff}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, signOff: e.target.value })
                }
                className="w-48"
              />
            </div>

            {tplLoading && (
              <div
                aria-live="polite"
                className="ai-brutalist-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl"
              >
                <div className="flex w-60 flex-col gap-2.5 rounded-2xl border-2 border-primary bg-card p-4 shadow-[0_5px_0_var(--primary-ledge)]">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-primary bg-primary text-primary-foreground">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-extrabold uppercase tracking-[0.04em] text-foreground">
                      {t.resumes.templateAiGenerating}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-lg border-2 border-border bg-muted">
                    <div className="ai-brutalist-bar h-full w-full" />
                  </div>
                </div>
              </div>
            )}

            {!tplLoading && tplReveal && (
              <div
                aria-hidden="true"
                className="ai-reveal-flash pointer-events-none absolute inset-0 z-20 rounded-lg"
              />
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Base resume tailor options + in-browser AI bar */}
          <div className="mb-4 rounded-2xl border-2 border-border bg-card p-4 shadow-[0_4px_0_var(--surface-ledge)]">
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-foreground/80">
                {t.detail.tailorFocus}:
              </span>
              <div
                className="grid w-full grid-cols-2 gap-1 rounded-xl border-2 border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto"
                role="group"
                aria-label={t.detail.tailorFocus}
              >
                {(['balanced', 'impact', 'keywords', 'concise'] as ResumeTailorStyle[]).map(
                  (style) => (
                    <button
                      key={style}
                      type="button"
                      data-testid={`base-resume-style-${style}`}
                      aria-pressed={resumeStyle === style}
                      onClick={() => handleApplyBaseStyle(style)}
                      className={`rounded-lg border-2 px-2.5 py-1.5 text-center text-xs font-bold transition-[transform,box-shadow,background-color,color] duration-100 sm:px-3 sm:py-1 ${
                        resumeStyle === style
                          ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t.resumeStyles[style]}
                    </button>
                  )
                )}
              </div>
            </div>
            <form
              onSubmit={handleRefineBaseResume}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <Input
                type="text"
                aria-label={t.resumes.baseResumePromptLabel}
                data-testid="base-resume-ai-input"
                placeholder={t.resumes.resumeAiPlaceholder}
                value={resumePrompt}
                onChange={(e) => setResumePrompt(e.target.value)}
                className="h-9 flex-1 bg-card text-xs"
              />
              <Button
                type="submit"
                size="sm"
                disabled={resumeLoading}
                data-loading={resumeLoading ? 'true' : undefined}
                className="ai-cta-btn h-9 shrink-0 text-xs"
              >
                {resumeLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {t.detail.refiningWithAi}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.detail.refineWithAi}
                  </>
                )}
              </Button>
            </form>
            <WorkerProgressBar
              workerState={aiWorker.workerState}
              workerProgress={aiWorker.workerProgress}
              workerStatusText={aiWorker.workerStatusText}
              t={t}
            />
            {resumeError && (
              <p
                role="alert"
                className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {resumeError}
              </p>
            )}
          </div>

          {placeholders.length > 0 && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <p>
                <strong className="font-medium">
                  {placeholders.length} placeholder{placeholders.length === 1 ? '' : 's'}:
                </strong>{' '}
                {placeholders.join(', ')}.
              </p>
            </div>
          )}

          <div
            className={`relative overflow-hidden rounded-xl transition-all ${
              resumeLoading ? 'ring-2 ring-primary/40' : resumeReveal ? 'ring-2 ring-primary/35' : ''
            }`}
          >
            {viewMode === 'preview' ? (
              <div className="rounded-2xl border-2 border-border bg-muted/50 p-4 shadow-[0_5px_0_var(--surface-ledge)] sm:p-8 dark:bg-muted/20">
                <ResumePreview resume={activeResume} t={t} />
              </div>
            ) : viewMode === 'edit' ? (
              <div className="mx-auto max-w-3xl rounded-2xl border-2 border-border bg-card p-6 shadow-[0_5px_0_var(--surface-ledge)]">
                <ResumeEditorForm
                  resume={activeResume}
                  onChange={(next) => onUpdateResume(active, next)}
                  t={t}
                  onShowUndoToast={onShowUndoToast}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
                <div className="rounded-2xl border-2 border-border bg-card p-5 shadow-[0_5px_0_var(--surface-ledge)]">
                  <ResumeEditorForm
                    resume={activeResume}
                    onChange={(next) => onUpdateResume(active, next)}
                    t={t}
                    onShowUndoToast={onShowUndoToast}
                  />
                </div>
                <div className="xl:sticky xl:top-20">
                  <ResumePreview resume={activeResume} t={t} />
                </div>
              </div>
            )}

            {resumeLoading && (
              <div
                aria-live="polite"
                className="ai-brutalist-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl"
              >
                <div className="flex w-60 flex-col gap-2.5 rounded-2xl border-2 border-primary bg-card p-4 shadow-[0_5px_0_var(--primary-ledge)]">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-primary bg-primary text-primary-foreground">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-extrabold uppercase tracking-[0.04em] text-foreground">
                      {t.detail.refiningWithAi}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-lg border-2 border-border bg-muted">
                    <div className="ai-brutalist-bar h-full w-full" />
                  </div>
                </div>
              </div>
            )}

            {!resumeLoading && resumeReveal && (
              <div
                aria-hidden="true"
                className="ai-reveal-flash pointer-events-none absolute inset-0 z-20 rounded-xl"
              />
            )}
          </div>
        </>
      )}
    </section>
  );
};

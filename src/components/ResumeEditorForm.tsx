import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import type { ResumeData } from '../types';
import { type Dictionary, TRANSLATIONS } from '../utils/i18n';
import { IconTooltip } from './IconTooltip';

interface ResumeEditorFormProps {
  resume: ResumeData;
  onChange: (next: ResumeData) => void;
  compact?: boolean;
  t?: Dictionary;
  onShowUndoToast?: (message: string, onUndo: () => void) => void;
}

const labelCls = 'block text-xs font-medium text-muted-foreground mb-1';

export const ResumeEditorForm: React.FC<ResumeEditorFormProps> = ({
  resume,
  onChange,
  compact = false,
  t = TRANSLATIONS.en,
  onShowUndoToast,
}) => {
  const s = t.resumes.sections;
  const update = (patch: Partial<ResumeData>) => onChange({ ...resume, ...patch });

  return (
    <div className={compact ? 'space-y-6' : 'space-y-7'}>
      {/* Header */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-foreground">{s.headerContact}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor={`res-name-${resume.id}`}>
              {s.fullName}
            </label>
            <Input
              id={`res-name-${resume.id}`}
              type="text"
              value={resume.fullName}
              onChange={(e) => update({ fullName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-loc-${resume.id}`}>
              {s.location}
            </label>
            <Input
              id={`res-loc-${resume.id}`}
              type="text"
              value={resume.location}
              onChange={(e) => update({ location: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor={`res-headline-${resume.id}`}>
              {s.headline}
            </label>
            <Input
              id={`res-headline-${resume.id}`}
              type="text"
              value={resume.headline}
              onChange={(e) => update({ headline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-phone-${resume.id}`}>
              {s.phone}
            </label>
            <Input
              id={`res-phone-${resume.id}`}
              type="text"
              value={resume.phone}
              onChange={(e) => update({ phone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-email-${resume.id}`}>
              {s.email}
            </label>
            <Input
              id={`res-email-${resume.id}`}
              type="email"
              value={resume.email}
              onChange={(e) => update({ email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-auth-${resume.id}`}>
              {s.workAuth}
            </label>
            <Input
              id={`res-auth-${resume.id}`}
              type="text"
              value={resume.workAuth}
              onChange={(e) => update({ workAuth: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-li-${resume.id}`}>
              {s.linkedinUrl}
            </label>
            <Input
              id={`res-li-${resume.id}`}
              type="url"
              placeholder="linkedin.com/in/..."
              value={resume.linkedinUrl}
              onChange={(e) => update({ linkedinUrl: e.target.value })}
            />
          </div>
        </div>
      </section>

      <Separator />

      {/* Links */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.links}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                links: [...resume.links, { id: `link-${Date.now()}`, label: '', url: '' }],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addLink}
          </Button>
        </div>
        {resume.links.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground">
            <span>{s.emptyLinks}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  links: [{ id: `link-${Date.now()}`, label: '', url: '' }],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addLink}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {resume.links.map((link, idx) => (
              <div key={link.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <Input
                  aria-label={s.linkLabelField(idx + 1)}
                  type="text"
                  placeholder={s.linkLabelPlaceholder}
                  value={link.label}
                  onChange={(e) =>
                    update({
                      links: resume.links.map((item) =>
                        item.id === link.id ? { ...item, label: e.target.value } : item
                      ),
                    })
                  }
                />
                <Input
                  aria-label={s.linkUrlField(idx + 1)}
                  type="url"
                  placeholder={s.linkUrlPlaceholder}
                  value={link.url}
                  onChange={(e) =>
                    update({
                      links: resume.links.map((item) =>
                        item.id === link.id ? { ...item, url: e.target.value } : item
                      ),
                    })
                  }
                />
                <IconTooltip label={s.remove}>
                  <button
                    type="button"
                    aria-label={s.removeLink(link.label || s.linkLabelPlaceholder)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ links: resume.links.filter((item) => item.id !== link.id) });
                      onShowUndoToast?.(t.toasts.removedItem(s.removeLink(link.label)), () =>
                        onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center justify-self-end rounded-xl border-2 border-border bg-card text-muted-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_3px_0_rgba(220,38,38,0.28)] active:translate-y-[3px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </IconTooltip>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* About */}
      <section>
        <label
          className="mb-2 block text-sm font-semibold text-foreground"
          htmlFor={`res-about-${resume.id}`}
        >
          {s.about}
        </label>
        <Textarea
          id={`res-about-${resume.id}`}
          rows={3}
          className="leading-relaxed"
          value={resume.about}
          onChange={(e) => update({ about: e.target.value })}
        />
      </section>

      <Separator />

      {/* Summary */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.summaryBullets}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => update({ summary: [...resume.summary, ''] })}
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addBullet}
          </Button>
        </div>
        {resume.summary.length === 0 ? (
          <div
            data-testid="resume-empty-summary"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptySummary}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => update({ summary: [''] })}
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addBullet}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {resume.summary.map((bullet, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Textarea
                  aria-label={s.summaryBulletField(idx + 1)}
                  rows={2}
                  className="min-h-12 leading-snug"
                  value={bullet}
                  onChange={(e) => {
                    const next = [...resume.summary];
                    next[idx] = e.target.value;
                    update({ summary: next });
                  }}
                />
                <IconTooltip label={s.remove}>
                  <button
                    type="button"
                    aria-label={s.removeSummaryBullet(idx + 1)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ summary: resume.summary.filter((_, i) => i !== idx) });
                      onShowUndoToast?.(t.toasts.removedItem(s.removeSummaryBullet(idx + 1)), () =>
                       onChange(snapshot)
                      );
                    }}
                    className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-border bg-card text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </IconTooltip>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Skills */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.skills}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                skills: [
                  ...resume.skills,
                  { id: `sk-${Date.now()}`, label: s.newSkillCategory, items: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addGroup}
          </Button>
        </div>
        {resume.skills.length === 0 ? (
          <div
            data-testid="resume-empty-skills"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptySkills}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  skills: [{ id: `sk-${Date.now()}`, label: s.newSkillCategory, items: '' }],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addGroup}
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {resume.skills.map((group, idx) => (
              <div key={group.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_1fr_auto]">
                <Input
                  aria-label={s.skillCategoryField(idx + 1)}
                  type="text"
                  value={group.label}
                  onChange={(e) => {
                    const next = resume.skills.map((sk) =>
                      sk.id === group.id ? { ...sk, label: e.target.value } : sk
                    );
                    update({ skills: next });
                  }}
                />
                <Input
                  aria-label={s.skillsInCategory(group.label)}
                  type="text"
                  value={group.items}
                  onChange={(e) => {
                    const next = resume.skills.map((sk) =>
                      sk.id === group.id ? { ...sk, items: e.target.value } : sk
                    );
                    update({ skills: next });
                  }}
                />
                <IconTooltip label={s.remove}>
                  <button
                    type="button"
                    aria-label={s.removeSkillGroup(group.label)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ skills: resume.skills.filter((sk) => sk.id !== group.id) });
                      onShowUndoToast?.(t.toasts.removedItem(s.removeSkillGroup(group.label)), () =>
                       onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center justify-self-end rounded-xl border-2 border-border bg-card text-muted-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_3px_0_rgba(220,38,38,0.28)] active:translate-y-[3px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </IconTooltip>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Experience */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.experience}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                experience: [
                  ...resume.experience,
                  {
                    id: `exp-${Date.now()}`,
                    role: s.newExperienceRole,
                    focus: '',
                    company: s.newExperienceCompany,
                    dates: s.newExperienceDates,
                    bullets: [''],
                  },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addRole}
          </Button>
        </div>
        {resume.experience.length === 0 ? (
          <div
            data-testid="resume-empty-experience"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyExperience}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  experience: [
                    {
                      id: `exp-${Date.now()}`,
                      role: s.newExperienceRole,
                      focus: '',
                      company: s.newExperienceCompany,
                      dates: s.newExperienceDates,
                      bullets: [''],
                    },
                  ],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addRole}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {resume.experience.map((exp, eIdx) => (
              <div
                key={exp.id}
                className="space-y-2.5 border-b border-border/60 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    #{eIdx + 1} · {exp.company || s.untitled}
                  </span>
                  <button
                    type="button"
                    aria-label={s.removeRole(exp.role, exp.company)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ experience: resume.experience.filter((x) => x.id !== exp.id) });
                      onShowUndoToast?.(t.toasts.removedItem(s.removeRole(exp.role, exp.company)), () =>
                       onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {s.remove}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    aria-label={s.roleTitleField(eIdx + 1)}
                    type="text"
                    placeholder={s.roleTitlePlaceholder}
                    value={exp.role}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={s.focusField(eIdx + 1)}
                    type="text"
                    placeholder={s.focusPlaceholder}
                    value={exp.focus}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, focus: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={s.companyField(eIdx + 1)}
                    type="text"
                    placeholder={s.companyPlaceholder}
                    value={exp.company}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={s.datesField(eIdx + 1)}
                    type="text"
                    placeholder={s.datesPlaceholder}
                    value={exp.dates}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, dates: e.target.value } : x
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 pt-1">
                  {exp.bullets.length === 0 && (
                    <p className="rounded-md border border-dashed border-border/80 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                      {s.emptyBullets}
                    </p>
                  )}
                  {exp.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <Textarea
                        aria-label={s.experienceBullet(exp.company, bIdx + 1)}
                        rows={2}
                        className="min-h-12 text-[13px] leading-snug"
                        value={bullet}
                        onChange={(e) => {
                          const nextBullets = [...exp.bullets];
                          nextBullets[bIdx] = e.target.value;
                          update({
                            experience: resume.experience.map((x) =>
                              x.id === exp.id ? { ...x, bullets: nextBullets } : x
                            ),
                          });
                        }}
                      />
                      <IconTooltip label={s.remove}>
                        <button
                          type="button"
                          aria-label={s.removeExperienceBullet(exp.company, bIdx + 1)}
                          onClick={() => {
                            const snapshot = resume;
                            update({
                              experience: resume.experience.map((x) =>
                                x.id === exp.id
                                  ? { ...x, bullets: x.bullets.filter((_, i) => i !== bIdx) }
                                  : x
                              ),
                            });
                            onShowUndoToast?.(
                              t.toasts.removedItem(s.removeExperienceBullet(exp.company, bIdx + 1)),
                              () => onChange(snapshot)
                            );
                          }}
                          className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-border bg-card text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </IconTooltip>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, bullets: [...x.bullets, ''] } : x
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                    {s.addBullet}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Extracurricular */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.extracurricular}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                extracurricular: [
                  ...resume.extracurricular,
                  {
                    id: `activity-${Date.now()}`,
                    role: '',
                    organization: '',
                    dates: '',
                    bullets: [''],
                  },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addActivity}
          </Button>
        </div>
        {resume.extracurricular.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground">
            <span>{s.emptyExtracurricular}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  extracurricular: [
                    {
                      id: `activity-${Date.now()}`,
                      role: '',
                      organization: '',
                      dates: '',
                      bullets: [''],
                    },
                  ],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addActivity}
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            {resume.extracurricular.map((activity, idx) => (
              <div
                key={activity.id}
                className="space-y-2.5 border-b border-border/60 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    #{idx + 1} · {activity.organization || s.untitled}
                  </span>
                  <button
                    type="button"
                    aria-label={s.removeActivity(activity.role, activity.organization)}
                    onClick={() => {
                      const snapshot = resume;
                      update({
                        extracurricular: resume.extracurricular.filter(
                          (item) => item.id !== activity.id
                        ),
                      });
                      onShowUndoToast?.(
                        t.toasts.removedItem(
                          s.removeActivity(activity.role, activity.organization)
                        ),
                        () => onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.remove}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Input
                    aria-label={s.activityRoleField(idx + 1)}
                    type="text"
                    placeholder={s.activityRolePlaceholder}
                    value={activity.role}
                    onChange={(e) =>
                      update({
                        extracurricular: resume.extracurricular.map((item) =>
                          item.id === activity.id ? { ...item, role: e.target.value } : item
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={s.activityOrganizationField(idx + 1)}
                    type="text"
                    placeholder={s.activityOrganizationPlaceholder}
                    value={activity.organization}
                    onChange={(e) =>
                      update({
                        extracurricular: resume.extracurricular.map((item) =>
                          item.id === activity.id
                            ? { ...item, organization: e.target.value }
                            : item
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={s.activityDatesField(idx + 1)}
                    type="text"
                    placeholder={s.datesPlaceholder}
                    value={activity.dates}
                    onChange={(e) =>
                      update({
                        extracurricular: resume.extracurricular.map((item) =>
                          item.id === activity.id ? { ...item, dates: e.target.value } : item
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  {activity.bullets.map((bullet, bulletIndex) => (
                    <Textarea
                      key={bulletIndex}
                      aria-label={s.activityBullet(activity.organization, bulletIndex + 1)}
                      rows={2}
                      value={bullet}
                      onChange={(e) => {
                        const bullets = [...activity.bullets];
                        bullets[bulletIndex] = e.target.value;
                        update({
                          extracurricular: resume.extracurricular.map((item) =>
                            item.id === activity.id ? { ...item, bullets } : item
                          ),
                        });
                      }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        extracurricular: resume.extracurricular.map((item) =>
                          item.id === activity.id
                            ? { ...item, bullets: [...item.bullets, ''] }
                            : item
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                    {s.addBullet}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Education */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.education}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                education: [
                  ...resume.education,
                  { id: `ed-${Date.now()}`, degree: '', institution: '', year: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addEducation}
          </Button>
        </div>
        {resume.education.length === 0 ? (
          <div
            data-testid="resume-empty-education"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyEducation}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  education: [
                    { id: `ed-${Date.now()}`, degree: '', institution: '', year: '' },
                  ],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addEducation}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {resume.education.map((ed, idx) => (
              <div key={ed.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_110px_auto]">
                <Input
                  aria-label={s.degreeField(idx + 1)}
                  type="text"
                  placeholder={s.degreePlaceholder}
                  value={ed.degree}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, degree: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={s.institutionField(idx + 1)}
                  type="text"
                  placeholder={s.institutionPlaceholder}
                  value={ed.institution}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, institution: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={s.yearField(idx + 1)}
                  type="text"
                  placeholder={s.yearPlaceholder}
                  value={ed.year}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, year: e.target.value } : x
                      ),
                    })
                  }
                />
                <IconTooltip label={s.remove}>
                  <button
                    type="button"
                    aria-label={s.removeEducation(idx + 1)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ education: resume.education.filter((x) => x.id !== ed.id) });
                      onShowUndoToast?.(t.toasts.removedItem(s.removeEducation(idx + 1)), () =>
                        onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center justify-self-end rounded-xl border-2 border-border bg-card text-muted-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_3px_0_rgba(220,38,38,0.28)] active:translate-y-[3px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </IconTooltip>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Languages */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.languages}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                languages: [
                  ...resume.languages,
                  { id: `lang-${Date.now()}`, language: '', level: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addLanguage}
          </Button>
        </div>
        {resume.languages.length === 0 ? (
          <div
            data-testid="resume-empty-languages"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyLanguages}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  languages: [{ id: `lang-${Date.now()}`, language: '', level: '' }],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addLanguage}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {resume.languages.map((l, idx) => (
              <div key={l.id} className="flex items-center gap-1.5">
                <Input
                  aria-label={s.languageField(idx + 1)}
                  type="text"
                  placeholder={s.languagePlaceholder}
                  value={l.language}
                  onChange={(e) =>
                    update({
                      languages: resume.languages.map((x) =>
                        x.id === l.id ? { ...x, language: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={s.languageLevel(l.language || s.languagePlaceholder)}
                  type="text"
                  placeholder={s.levelPlaceholder}
                  value={l.level}
                  onChange={(e) =>
                    update({
                      languages: resume.languages.map((x) =>
                        x.id === l.id ? { ...x, level: e.target.value } : x
                      ),
                    })
                  }
                />
                <IconTooltip label={s.remove}>
                  <button
                    type="button"
                    aria-label={s.removeLanguage(l.language || s.languagePlaceholder)}
                    onClick={() => {
                      const snapshot = resume;
                      update({ languages: resume.languages.filter((x) => x.id !== l.id) });
                      onShowUndoToast?.(
                        t.toasts.removedItem(
                          s.removeLanguage(l.language || s.languagePlaceholder)
                        ),
                        () => onChange(snapshot)
                      );
                    }}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-card text-muted-foreground shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_3px_0_rgba(220,38,38,0.28)] active:translate-y-[3px] active:shadow-none dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </IconTooltip>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

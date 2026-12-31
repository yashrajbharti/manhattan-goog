import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type {
  ActiveTracksPair,
  ConnectionRecord,
  ConnectionStatus,
  GoogleNetworkContact,
} from '../types';
import {
  buildDiscoveryPresetsForProfile,
  buildFeaturedContactsForProfile,
  getFirstName,
  type UserProfile,
} from '../utils/profile';
import { getInitials } from '../utils/filters';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import { AppSelect } from './AppSelect';
import { CircularProgressRing } from './CircularProgressRing';

interface GoogleNetworkPanelProps {
  profile: UserProfile;
  activeTracks: ActiveTracksPair;
  customContacts: GoogleNetworkContact[];
  connectionRecords: Record<string, ConnectionRecord>;
  connectionsDone: number;
  connectionsGoal: number;
  lang: AppLanguage;
  t: Dictionary;
  onUpdateConnection: (contactId: string, patch: Partial<ConnectionRecord>) => void;
  onAddCustomContact: (contact: GoogleNetworkContact) => void;
  onDeleteCustomContact: (contactId: string) => void;
}

const STATUS_OPTIONS: ConnectionStatus[] = [
  'not_started',
  'requested',
  'connected',
  'chatted',
];

export const GoogleNetworkPanel: React.FC<GoogleNetworkPanelProps> = ({
  profile,
  activeTracks,
  customContacts,
  connectionRecords,
  connectionsDone,
  connectionsGoal,
  lang,
  t,
  onUpdateConnection,
  onAddCustomContact,
  onDeleteCustomContact,
}) => {
  const g = t.grind;
  const featuredContacts = buildFeaturedContactsForProfile(profile, activeTracks);
  const discoveryPresets = buildDiscoveryPresetsForProfile(profile, activeTracks);
  const candidateFirstName = getFirstName(profile.fullName);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const handleCopyNote = async (contact: GoogleNetworkContact) => {
    const rec = connectionRecords[contact.id];
    const msg = rec?.customNote ?? contact.defaultMessage;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedId(contact.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const first = trimmedName.split(/\s+/)[0] || trimmedName;
    const trimmedUrl = newUrl.trim();
    const linkedinSearchUrl = /^https?:\/\/(www\.)?linkedin\.com\//i.test(trimmedUrl)
      ? trimmedUrl
      : `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${trimmedName} Google`)}`;

    const created: GoogleNetworkContact = {
      id: `g-custom-${Date.now()}`,
      name: trimmedName,
      roleHint: newRole.trim() || 'Googler · LinkedIn',
      teamFocus: 'both',
      locationHint: 'Google Network',
      linkedinSearchUrl,
      defaultMessage: `Hi ${first}! I'm ${candidateFirstName}, preparing for Google ${t.tracks[activeTracks[0]]} and ${t.tracks[activeTracks[1]]} roles (NYC or Remote). Would love to connect on LinkedIn and hear about your experience at Google!`,
      isCustom: true,
    };

    onAddCustomContact(created);
    setNewName('');
    setNewRole('');
    setNewUrl('');
    setShowAddForm(false);
  };

  const renderContactCard = (contact: GoogleNetworkContact) => {
    const rec = connectionRecords[contact.id];
    const status: ConnectionStatus = rec?.status ?? 'not_started';
    const note = rec?.customNote ?? contact.defaultMessage;
    const isReached = status !== 'not_started';

    return (
      <article
        key={contact.id}
        data-testid={`google-contact-${contact.id}`}
        className={`rounded-2xl border-2 p-4 shadow-[0_4px_0_var(--surface-ledge)] transition-colors sm:p-5 ${
          isReached
            ? 'border-primary/50 bg-primary/[0.04]'
            : 'border-border bg-card'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                isReached
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground'
              }`}
              aria-hidden="true"
            >
              {getInitials(contact.name)}
            </span>
            <div>
              <h4 className="text-sm font-semibold text-foreground">{contact.name}</h4>
              <p className="text-xs text-muted-foreground">
                {contact.roleHint} · {contact.locationHint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <AppSelect<ConnectionStatus>
              value={status}
              onValueChange={(nextStatus) =>
                onUpdateConnection(contact.id, {
                  status: nextStatus,
                  updatedAt: new Date().toISOString(),
                })
              }
              ariaLabel={`Connection status for ${contact.name}`}
              size="sm"
              triggerClassName="h-8 min-w-[140px] text-xs"
              options={STATUS_OPTIONS.map((st) => ({
                value: st,
                label: t.connectionStatuses[st],
              }))}
            />
            {contact.isCustom && (
              <button
                type="button"
                aria-label={g.removeContact(contact.name)}
                onClick={() => onDeleteCustomContact(contact.id)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-border bg-card text-muted-foreground shadow-[0_2px_0_var(--surface-ledge)] transition-[transform,box-shadow,background-color,border-color,color] duration-100 hover:border-destructive/60 hover:bg-red-50 hover:text-destructive hover:shadow-[0_2px_0_rgba(220,38,38,0.28)] active:translate-y-[2px] active:shadow-none dark:hover:bg-red-950"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Editable <300-char LinkedIn intro note */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>{g.introNote}</span>
            <span className="font-mono tabular-nums">
              {note.length}/300 {t.detail.charsLimit}
            </span>
          </div>
          <Textarea
            aria-label={g.linkedinIntroFor(contact.name)}
            rows={2}
            value={note}
            onChange={(e) =>
              onUpdateConnection(contact.id, {
                customNote: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            className="min-h-[64px] text-xs leading-relaxed"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyNote(contact)}
            >
              {copiedId === contact.id ? (
                <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedId === contact.id ? g.copiedIntro : g.copyIntro}
            </Button>
            {rec?.customNote !== undefined && rec.customNote !== contact.defaultMessage && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onUpdateConnection(contact.id, { customNote: undefined })}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {g.resetNote}
              </Button>
            )}
          </div>

          <a
            href={contact.linkedinSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold uppercase tracking-[0.03em] text-primary-foreground shadow-[0_4px_0_var(--primary-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-[var(--primary-hover)] active:translate-y-[4px] active:shadow-none"
          >
            {g.openLinkedIn}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Intro & Add Contact Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card p-4 shadow-[0_4px_0_var(--surface-ledge)] sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">{g.connectionsHeading}</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {g.connectionsSubtitle}
          </p>
        </div>

        <Button
          type="button"
          variant={showAddForm ? 'outline' : 'default'}
          size="default"
          onClick={() => setShowAddForm((v) => !v)}
          className="text-xs uppercase tracking-[0.03em]"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {g.addGoogleContact}
        </Button>
      </div>

      {/* Add new Googler inline form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl border-2 border-primary/45 bg-card p-4 shadow-[0_4px_0_var(--surface-ledge)]"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={g.contactNamePlaceholder}
              aria-label={g.contactNamePlaceholder}
            />
            <Input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder={g.contactRolePlaceholder}
              aria-label={g.contactRolePlaceholder}
            />
            <Input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder={g.contactUrlPlaceholder}
              aria-label={g.contactUrlPlaceholder}
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowAddForm(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.detail.saveContact}
            </Button>
          </div>
        </form>
      )}

      {/* Featured Google Friends */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="font-display text-base font-semibold text-foreground">
              {g.featuredFriendsHeading}
            </h3>
            <span
              data-testid="friends-progress-connected"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground sm:text-[13px]"
            >
              <CircularProgressRing value={connectionsDone} max={connectionsGoal} />
              <span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {connectionsDone}/{connectionsGoal}
                </span>{' '}
                {lang === 'uk'
                  ? connectionsDone >= connectionsGoal
                    ? 'контактів, чудова робота!'
                    : 'контактів, продовжуй!'
                  : connectionsDone >= connectionsGoal
                    ? 'connected, nice work!'
                    : 'connected, keep going!'}
              </span>
            </span>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {featuredContacts.length} people
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {featuredContacts.map(renderContactCard)}
        </div>
      </section>

      {/* Custom added Google contacts */}
      {customContacts.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-foreground">
            {g.customNetworkHeading}
          </h3>
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {customContacts.map(renderContactCard)}
          </div>
        </section>
      )}

      {/* Discover more Googlers on LinkedIn */}
      <section className="space-y-3 rounded-2xl border-2 border-border bg-card p-5 shadow-[0_4px_0_var(--surface-ledge)]">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-foreground">
            {g.discoverMoreHeading}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {discoveryPresets.map((preset) => (
            <a
              key={preset.id}
              href={preset.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border-2 border-border bg-background/80 p-3.5 shadow-[0_3px_0_var(--surface-ledge)] transition-[transform,box-shadow,border-color,background-color] duration-100 hover:border-primary/60 hover:bg-primary/[0.04] active:translate-y-[3px] active:shadow-none"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground group-hover:text-primary">
                    {preset.label}
                  </span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {preset.subtitle}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};

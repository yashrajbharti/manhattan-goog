import type {
  ActiveTracksPair,
  ApplicationRow,
  ApplicationStatus,
  JobListing,
  JobSource,
  JobTrack,
} from '../types';
import { APPLICATION_STATUSES, DEFAULT_ACTIVE_TRACKS } from '../types';

export type LocationScope = 'all' | 'nyc' | 'remote';

export interface JobFilterParams {
  track: JobTrack | 'all';
  source: JobSource | 'all';
  locationScope?: LocationScope;
  query: string;
  hiddenIds: string[];
  showHidden: boolean;
}

export function isRemoteJob(job: Pick<JobListing, 'workMode' | 'neighborhood' | 'address'>): boolean {
  return (
    job.workMode === 'Remote' ||
    /remote/i.test(job.neighborhood) ||
    /remote/i.test(job.address)
  );
}

export function filterJobs(jobs: JobListing[], params: JobFilterParams): JobListing[] {
  const hiddenSet = new Set(params.hiddenIds);
  const q = params.query.trim().toLowerCase();
  const locScope = params.locationScope ?? 'all';

  return jobs.filter((job) => {
    if (!params.showHidden && hiddenSet.has(job.id)) return false;
    if (params.track !== 'all' && job.track !== params.track) return false;
    if (params.source !== 'all' && job.source !== params.source) return false;
    if (locScope === 'remote' && !isRemoteJob(job)) return false;
    if (locScope === 'nyc' && isRemoteJob(job)) return false;
    if (!q) return true;

    const haystack = [
      job.title,
      job.company,
      job.neighborhood,
      job.address,
      job.source,
      job.workMode,
      job.summary,
      ...job.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export interface ApplicationFilterParams {
  status: ApplicationStatus | 'all';
  track: JobTrack | 'all';
  query: string;
}

export const STATUS_SORT_ORDER: Record<ApplicationStatus, number> = {
  Offered: 0,
  Interviewing: 1,
  Screening: 2,
  Applied: 3,
  Saved: 4,
  Withdrawn: 5,
  Rejected: 6,
};

export function isClosedStatus(status: ApplicationStatus): boolean {
  return status === 'Rejected' || status === 'Withdrawn';
}

export function sortApplications(apps: ApplicationRow[]): ApplicationRow[] {
  return apps
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const aClosed = isClosedStatus(a.row.status) ? 1 : 0;
      const bClosed = isClosedStatus(b.row.status) ? 1 : 0;
      if (aClosed !== bClosed) return aClosed - bClosed;

      const rankDiff = STATUS_SORT_ORDER[a.row.status] - STATUS_SORT_ORDER[b.row.status];
      if (rankDiff !== 0) return rankDiff;

      return a.index - b.index;
    })
    .map((entry) => entry.row);
}

export function filterApplications(
  apps: ApplicationRow[],
  params: ApplicationFilterParams
): ApplicationRow[] {
  const q = params.query.trim().toLowerCase();
  const matched = apps.filter((row) => {
    if (params.status !== 'all' && row.status !== params.status) return false;
    if (params.track !== 'all' && row.track !== params.track) return false;
    if (!q) return true;

    const haystack = [
      row.company,
      row.role,
      row.neighborhood,
      row.source,
      row.contact,
      row.notes,
      row.resumeUsed,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
  return sortApplications(matched);
}

export function computeApplicationCounts(
  apps: ApplicationRow[]
): Record<ApplicationStatus, number> & { total: number } {
  const counts = {
    total: apps.length,
    Saved: 0,
    Applied: 0,
    Screening: 0,
    Interviewing: 0,
    Offered: 0,
    Rejected: 0,
    Withdrawn: 0,
  };

  for (const row of apps) {
    if (APPLICATION_STATUSES.includes(row.status)) {
      counts[row.status] += 1;
    }
  }
  return counts;
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function applicationsToCsv(apps: ApplicationRow[]): string {
  const headers = [
    'Company',
    'Role',
    'Track',
    'Status',
    'Date Applied',
    'Resume Used',
    'Source',
    'Salary',
    'Location',
    'URL',
    'Contact',
    'Notes',
  ];

  const rows = apps.map((a) =>
    [
      a.company,
      a.role,
      a.track.toUpperCase(),
      a.status,
      a.dateApplied,
      a.resumeUsed,
      a.source,
      a.salary,
      a.neighborhood,
      a.url,
      a.contact,
      a.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getInitials(name: string): string {
  const clean = name
    .replace(/^Dr\.\s+/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/,.*$/, '')
    .trim();
  const parts = clean
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z\u0400-\u04FF]+|[^a-zA-Z\u0400-\u04FF]+$/g, ''))
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sortContacts<T extends { id: string }>(
  contacts: T[],
  contactedIds: readonly string[]
): T[] {
  const contactedSet = new Set(contactedIds);
  return contacts
    .map((contact, index) => ({
      contact,
      index,
      messaged: contactedSet.has(contact.id) ? 1 : 0,
    }))
    .sort((a, b) => {
      if (a.messaged !== b.messaged) return a.messaged - b.messaged;
      return a.index - b.index;
    })
    .map((entry) => entry.contact);
}

/**
 * Returns a direct LinkedIn profile URL if saved (`linkedin.com/in/...`) or a public
 * LinkedIn People Search URL targeting that person/role at Google.
 */
export function resolveLinkedInContactUrl(
  contact: { name?: string; role: string; linkedinUrl: string },
  company: string
): string {
  const trimmed = (contact.linkedinUrl || '').trim();
  if (/^https?:\/\/(www\.)?linkedin\.com\/(in|search)\//i.test(trimmed)) {
    return trimmed;
  }
  const target = contact.name?.trim() || contact.role.split(',')[0].trim();
  const q = encodeURIComponent(`${target} ${company || 'Google'}`);
  return `https://www.linkedin.com/search/results/people/?keywords=${q}`;
}

/**
 * Builds a Google Maps search link for a Google NYC office address.
 */
export function buildGoogleMapsUrl(company: string, address: string): string {
  const cleanCompany = (company || 'Google').trim();
  const cleanAddress = (address || '').trim();
  const query = cleanAddress && !/remote/i.test(cleanAddress)
    ? cleanCompany && !cleanAddress.toLowerCase().includes(cleanCompany.toLowerCase())
      ? `${cleanCompany}, ${cleanAddress}`
      : cleanAddress
    : 'Google NYC, 111 8th Ave, New York, NY 10011';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface LiveJobBoardLink {
  name: string;
  url: string;
}

/**
 * Returns live public Google Careers & LinkedIn search URLs scoped to the selected track(s).
 */
export function buildGoogleCareerBoardLinks(
  track: JobTrack | 'all',
  activeTracks: ActiveTracksPair = DEFAULT_ACTIVE_TRACKS
): LiveJobBoardLink[] {
  const queryByTrack: Record<JobTrack, string> = {
    hr: 'People Operations OR Human Resources OR Recruiting Coordinator',
    pm: 'Project Manager OR Program Manager OR Product Operations',
    eng: 'Software Engineer OR Full Stack Engineer OR Site Reliability Engineer',
    design: 'Product Designer OR UX Designer OR Interaction Designer',
  };

  const q =
    track === 'all'
      ? `${queryByTrack[activeTracks[0]]} OR ${queryByTrack[activeTracks[1]]}`
      : queryByTrack[track];

  return [
    {
      name: 'Google Careers · NYC',
      url: `https://www.google.com/about/careers/applications/jobs/results?q=${encodeURIComponent(q)}&location=${encodeURIComponent('New York, NY, USA')}`,
    },
    {
      name: 'Google Careers · Remote / US',
      url: `https://www.google.com/about/careers/applications/jobs/results?q=${encodeURIComponent(`${q} Remote`)}`,
    },
    {
      name: 'LinkedIn · Google Jobs',
      url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`Google ${q}`)}&location=${encodeURIComponent('New York, NY')}`,
    },
  ];
}

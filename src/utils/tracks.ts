import {
  ALL_JOB_TRACKS,
  DEFAULT_ACTIVE_TRACKS,
  type ActiveTracksPair,
  type InterviewCategory,
  type JobTrack,
} from '../types';

export const ACTIVE_TRACKS_STORAGE_KEY = 'gdesk_active_tracks_v1';

export const TRACK_COLORS: Record<JobTrack, string> = {
  hr: '#8B5CF6',
  pm: '#EA580C',
  eng: '#0284C7',
  design: '#DB2777',
};

export const TRACK_PILL_CLS: Record<JobTrack, string> = {
  hr: 'border-violet-400/50 bg-violet-500/10 text-violet-800 hover:bg-violet-500/18 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/24',
  pm: 'border-orange-500/45 bg-orange-500/10 text-orange-800 hover:bg-orange-500/18 dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-200 dark:hover:bg-orange-500/24',
  eng: 'border-sky-500/45 bg-sky-500/10 text-sky-800 hover:bg-sky-500/18 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/24',
  design:
    'border-pink-500/45 bg-pink-500/10 text-pink-800 hover:bg-pink-500/18 dark:border-pink-400/35 dark:bg-pink-500/15 dark:text-pink-200 dark:hover:bg-pink-500/24',
};

export const TRACK_DOT_CLS: Record<JobTrack, string> = {
  hr: 'bg-[#8B5CF6]',
  pm: 'bg-[#EA580C]',
  eng: 'bg-[#0284C7]',
  design: 'bg-[#DB2777]',
};

export const ROLE_CATEGORY_BY_TRACK: Record<JobTrack, InterviewCategory> = {
  hr: 'hr_role',
  pm: 'pm_role',
  eng: 'eng_role',
  design: 'design_role',
};

export function isJobTrack(value: unknown): value is JobTrack {
  return typeof value === 'string' && ALL_JOB_TRACKS.includes(value as JobTrack);
}

/**
 * Ensures active tracks are always strictly 2 distinct valid JobTracks,
 * defaulting to ['hr', 'pm'].
 */
export function normalizeActiveTracks(input: unknown): ActiveTracksPair {
  if (!Array.isArray(input)) return [...DEFAULT_ACTIVE_TRACKS] as ActiveTracksPair;
  const unique: JobTrack[] = [];
  for (const item of input) {
    if (isJobTrack(item) && !unique.includes(item)) {
      unique.push(item);
      if (unique.length === 2) break;
    }
  }
  if (unique.length === 2) {
    return [unique[0], unique[1]];
  }
  for (const fallback of DEFAULT_ACTIVE_TRACKS) {
    if (!unique.includes(fallback)) {
      unique.push(fallback);
      if (unique.length === 2) break;
    }
  }
  for (const fallback of ALL_JOB_TRACKS) {
    if (!unique.includes(fallback)) {
      unique.push(fallback);
      if (unique.length === 2) break;
    }
  }
  return [unique[0], unique[1]];
}

/**
 * Handles interactive 2-track selection inside the header picker:
 * - Unchecking one of 2 selected tracks leaves 1 pending track so the user can pick a replacement.
 * - Unchecking the last remaining track is blocked (minimum 1 in draft).
 * - Clicking a 3rd track while 2 are selected replaces the oldest selected track immediately.
 * Returns { draft, committed } where committed is non-null whenever exactly 2 tracks are selected.
 */
export function applyTrackDraftToggle(
  draft: readonly JobTrack[],
  clicked: JobTrack
): { draft: JobTrack[]; committed: ActiveTracksPair | null } {
  if (draft.includes(clicked)) {
    if (draft.length <= 1) {
      return { draft: [...draft], committed: null };
    }
    const next = draft.filter((t) => t !== clicked);
    return { draft: next, committed: null };
  }

  if (draft.length === 0) {
    return { draft: [clicked], committed: null };
  }

  if (draft.length === 1) {
    const pair: ActiveTracksPair = [draft[0], clicked];
    return { draft: pair, committed: pair };
  }

  // Already have 2 tracks selected: keep the most recently selected and add clicked
  const pair: ActiveTracksPair = [draft[draft.length - 1], clicked];
  return { draft: pair, committed: pair };
}

export function isDefaultActiveTracks(tracks: readonly JobTrack[]): boolean {
  return (
    tracks.length === 2 &&
    tracks.includes(DEFAULT_ACTIVE_TRACKS[0]) &&
    tracks.includes(DEFAULT_ACTIVE_TRACKS[1])
  );
}

/**
 * Returns the 2 active tracks in canonical display order (HR, PM, ENG, Design).
 */
export function sortActiveTracksForDisplay(tracks: ActiveTracksPair): ActiveTracksPair {
  const ordered = ALL_JOB_TRACKS.filter((t) => tracks.includes(t));
  return [ordered[0] ?? 'hr', ordered[1] ?? 'pm'];
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  Flame,
  Languages,
  Mic,
  Moon,
  Plus,
  Sun,
  Table2,
  User,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import type {
  ActiveTracksPair,
  AppTab,
  ApplicationRow,
  ConnectionRecord,
  CoverLetterTemplate,
  FormFillField,
  GoogleNetworkContact,
  InterviewPracticeAttempt,
  JobListing,
  JobTrack,
  JobWorkspaceState,
  ResumeData,
} from './types';
import { DEFAULT_ACTIVE_TRACKS } from './types';
import { INITIAL_APPLICATIONS } from './data/initialJobs';
import { loadFromStorage, saveToStorage } from './utils/storage';
import {
  cloneResume,
  generateCommonQA,
  generateCoverLetter,
  generateQuestionsToAsk,
} from './utils/tailor';
import { getTodayIso } from './utils/filters';
import {
  type AppLanguage,
  type ThemeMode,
  resolveInitialLanguage,
  resolveInitialTheme,
  TRANSLATIONS,
} from './utils/i18n';
import { mergeFormFillDefaults } from './utils/formFill';
import { getAccentThemeColor, getTabAccent } from './utils/accent';
import {
  computeRolling30DayGoogleQuota,
  DAILY_GRIND_STORAGE_KEY,
  normalizeDailyGrindRecord,
  type DailyGrindRecord,
} from './utils/dailyGrind';
import {
  computeStreakStats,
  normalizeStreakHistory,
  recordStreakActivity,
  STREAK_HISTORY_STORAGE_KEY,
  type StreakHistoryMap,
} from './utils/streak';
import {
  loadFeatureTourCompleted,
  markFeatureTourCompleted,
} from './utils/tour';
import {
  buildDefaultCoverTemplateForProfile,
  buildDefaultFormFillFieldsForProfile,
  buildDefaultResumesForProfile,
  buildInitialJobsForProfile,
  buildProfileEmail,
  DEFAULT_GENERAL_NAME,
  getFirstName,
  loadStoredUserProfile,
  profileStorageKey,
  resolveUserProfile,
  saveStoredUserProfile,
  type UserProfile,
} from './utils/profile';
import {
  ACTIVE_TRACKS_STORAGE_KEY,
  normalizeActiveTracks,
  sortActiveTracksForDisplay,
} from './utils/tracks';
import { AppSelect } from './components/AppSelect';
import { DailyGrindMode } from './components/DailyGrindMode';
import { FeatureTour } from './components/FeatureTour';
import { IconTooltip } from './components/IconTooltip';
import { JobsTab } from './components/JobsTab';
import { JobDetailView } from './components/JobDetailView';
import { ProfileGateModal } from './components/ProfileGateModal';
import { ResumesTab } from './components/ResumesTab';
import { TrackerTab } from './components/TrackerTab';
import { AddJobModal } from './components/AddJobModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const STORAGE_KEYS = {
  theme: 'mdesk_theme_v1',
  accent: 'mdesk_accent_v1',
  lang: 'mdesk_lang_v1',
  resumes: 'gdesk_base_resumes_v1',
  coverTemplate: 'gdesk_cover_template_v1',
  formFill: 'gdesk_form_fill_v1',
  customJobs: 'gdesk_custom_jobs_v1',
  hiddenIds: 'gdesk_hidden_jobs_v1',
  workspaces: 'gdesk_job_workspaces_v1',
  applications: 'gdesk_applications_v1',
  interviewAttempts: 'gdesk_interview_attempts_v1',
  customContacts: 'gdesk_custom_contacts_v1',
  connectionRecords: 'gdesk_connection_records_v1',
};

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function mergeDefaultResumes(
  saved: Partial<Record<JobTrack, ResumeData>>,
  defaults: Record<JobTrack, ResumeData>
): Record<JobTrack, ResumeData> {
  return {
    hr: saved.hr ? { ...defaults.hr, ...saved.hr } : cloneResume(defaults.hr),
    pm: saved.pm ? { ...defaults.pm, ...saved.pm } : cloneResume(defaults.pm),
    eng: saved.eng ? { ...defaults.eng, ...saved.eng } : cloneResume(defaults.eng),
    design: saved.design ? { ...defaults.design, ...saved.design } : cloneResume(defaults.design),
  };
}

interface ProfileWorkspaceSnapshot {
  activeTracks: ActiveTracksPair;
  dailyGrind: DailyGrindRecord;
  streakHistory: StreakHistoryMap;
  interviewAttempts: Record<string, InterviewPracticeAttempt>;
  customContacts: GoogleNetworkContact[];
  connectionRecords: Record<string, ConnectionRecord>;
  resumes: Record<JobTrack, ResumeData>;
  coverLetterTemplate: CoverLetterTemplate;
  formFillFields: FormFillField[];
  customJobs: JobListing[];
  hiddenIds: string[];
  workspaces: Record<string, JobWorkspaceState>;
  applications: ApplicationRow[];
}

const TRACKS_SEEDED_STORAGE_KEY = 'gdesk_apps_seeded_4tracks_v2';

function loadApplicationsWithTrackMigration(mode: UserProfile['mode']): ApplicationRow[] {
  const appsKey = profileStorageKey(STORAGE_KEYS.applications, mode);
  const saved = loadFromStorage<ApplicationRow[]>(appsKey, INITIAL_APPLICATIONS);
  if (typeof window === 'undefined') return saved;
  const seedFlagKey = profileStorageKey(TRACKS_SEEDED_STORAGE_KEY, mode);
  try {
    if (window.localStorage.getItem(seedFlagKey) === '1') {
      return saved;
    }
    const existingJobIds = new Set(saved.map((row) => row.jobId).filter(Boolean));
    const missingStarterRows = INITIAL_APPLICATIONS.filter(
      (row) => row.jobId && !existingJobIds.has(row.jobId) && (row.track === 'eng' || row.track === 'design')
    );
    const merged = missingStarterRows.length > 0 ? [...saved, ...missingStarterRows] : saved;
    if (missingStarterRows.length > 0) {
      saveToStorage(appsKey, merged);
    }
    window.localStorage.setItem(seedFlagKey, '1');
    return merged;
  } catch {
    return saved;
  }
}

function loadProfileWorkspaceSnapshot(profile: UserProfile): ProfileWorkspaceSnapshot {
  const mode = profile.mode;
  const defaultResumes = buildDefaultResumesForProfile(profile);
  const defaultCover = buildDefaultCoverTemplateForProfile(profile);
  const defaultFormFill = buildDefaultFormFillFieldsForProfile(profile);

  const activeTracks = normalizeActiveTracks(
    loadFromStorage<unknown>(
      profileStorageKey(ACTIVE_TRACKS_STORAGE_KEY, mode),
      DEFAULT_ACTIVE_TRACKS
    )
  );

  const dailyGrind = normalizeDailyGrindRecord(
    loadFromStorage<Partial<DailyGrindRecord> | null>(
      profileStorageKey(DAILY_GRIND_STORAGE_KEY, mode),
      null
    )
  );
  const streakHistory = normalizeStreakHistory(
    loadFromStorage<StreakHistoryMap>(
      profileStorageKey(STREAK_HISTORY_STORAGE_KEY, mode),
      {}
    ),
    dailyGrind
  );

  return {
    activeTracks,
    dailyGrind,
    streakHistory,
    interviewAttempts: loadFromStorage<Record<string, InterviewPracticeAttempt>>(
      profileStorageKey(STORAGE_KEYS.interviewAttempts, mode),
      {}
    ),
    customContacts: loadFromStorage<GoogleNetworkContact[]>(
      profileStorageKey(STORAGE_KEYS.customContacts, mode),
      []
    ),
    connectionRecords: loadFromStorage<Record<string, ConnectionRecord>>(
      profileStorageKey(STORAGE_KEYS.connectionRecords, mode),
      {}
    ),
    resumes: mergeDefaultResumes(
      loadFromStorage<Partial<Record<JobTrack, ResumeData>>>(
        profileStorageKey(STORAGE_KEYS.resumes, mode),
        {}
      ),
      defaultResumes
    ),
    coverLetterTemplate: loadFromStorage<CoverLetterTemplate>(
      profileStorageKey(STORAGE_KEYS.coverTemplate, mode),
      defaultCover
    ),
    formFillFields: mergeFormFillDefaults(
      loadFromStorage<FormFillField[]>(
        profileStorageKey(STORAGE_KEYS.formFill, mode),
        defaultFormFill
      ),
      defaultFormFill
    ),
    customJobs: loadFromStorage<JobListing[]>(
      profileStorageKey(STORAGE_KEYS.customJobs, mode),
      []
    ),
    hiddenIds: loadFromStorage<string[]>(
      profileStorageKey(STORAGE_KEYS.hiddenIds, mode),
      []
    ),
    workspaces: loadFromStorage<Record<string, JobWorkspaceState>>(
      profileStorageKey(STORAGE_KEYS.workspaces, mode),
      {}
    ),
    applications: loadApplicationsWithTrackMigration(mode),
  };
}

function personalizeGeneralSnapshot(
  snapshot: ProfileWorkspaceSnapshot,
  prevProfile: UserProfile | null,
  nextProfile: UserProfile
): ProfileWorkspaceSnapshot {
  if (nextProfile.mode !== 'general') return snapshot;
  const replaceableNames = new Set<string>([DEFAULT_GENERAL_NAME]);
  const replaceableEmails = new Set<string>([buildProfileEmail(DEFAULT_GENERAL_NAME)]);
  if (prevProfile && prevProfile.mode === 'general') {
    replaceableNames.add(prevProfile.fullName);
    replaceableEmails.add(buildProfileEmail(prevProfile.fullName));
  }
  const nextName = nextProfile.fullName;
  const nextEmail = buildProfileEmail(nextName);

  const patchResume = (resume: ResumeData): ResumeData => ({
    ...resume,
    fullName: replaceableNames.has(resume.fullName) ? nextName : resume.fullName,
    email: replaceableEmails.has(resume.email) ? nextEmail : resume.email,
  });

  const nextWorkspaces: Record<string, JobWorkspaceState> = {};
  for (const [id, ws] of Object.entries(snapshot.workspaces)) {
    nextWorkspaces[id] = {
      ...ws,
      tailoredResume: patchResume(ws.tailoredResume),
    };
  }

  return {
    ...snapshot,
    resumes: {
      hr: patchResume(snapshot.resumes.hr),
      pm: patchResume(snapshot.resumes.pm),
      eng: patchResume(snapshot.resumes.eng),
      design: patchResume(snapshot.resumes.design),
    },
    formFillFields: snapshot.formFillFields.map((f) => {
      if (f.id === 'ff-full-name' && replaceableNames.has(f.value)) {
        return { ...f, value: nextName };
      }
      if (f.id === 'ff-email' && replaceableEmails.has(f.value)) {
        return { ...f, value: nextEmail };
      }
      return f;
    }),
    workspaces: nextWorkspaces,
  };
}

function readStoredThemeOverride(): ThemeMode | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.theme);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

function readSystemDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function readInitialLanguage(): AppLanguage {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEYS.lang);
  } catch {
    stored = null;
  }
  const sysLangs =
    typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : [];
  return resolveInitialLanguage(stored, sysLangs);
}

const ManhattanGoogIcon: React.FC = () => (
  <span
    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs transition-colors duration-200 sm:h-8 sm:w-8"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2.5V6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M9.5 20V8.5L12 6L14.5 8.5V20"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 20V12.5H9.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 11H19.5V20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 20H21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  </span>
);

export function App() {
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(readStoredThemeOverride);
  const [systemDark, setSystemDark] = useState<boolean>(readSystemDark);
  const [lang, setLang] = useState<AppLanguage>(readInitialLanguage);
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [focusContactId, setFocusContactId] = useState<string | undefined>(undefined);
  const [showAddJobModal, setShowAddJobModal] = useState(false);
  const [showAddAppModal, setShowAddAppModal] = useState(false);
  const [showFeatureTour, setShowFeatureTour] = useState(false);
  const [practiceResetSignal, setPracticeResetSignal] = useState(0);
  const [openStreakSignal, setOpenStreakSignal] = useState(0);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [undoBanner, setUndoBanner] = useState<{ message: string; onUndo: () => void } | null>(
    null
  );
  const [progressToast, setProgressToast] = useState<{
    kind: 'warmup' | 'connections';
    title: string;
    detail: string;
    completed: boolean;
    streakLit?: boolean;
  } | null>(null);

  const [storedProfile, setStoredProfile] = useState<UserProfile | null>(loadStoredUserProfile);
  const activeProfile = useMemo<UserProfile>(
    () => storedProfile ?? { fullName: DEFAULT_GENERAL_NAME, mode: 'general' },
    [storedProfile]
  );
  const [showProfileSwitcher, setShowProfileSwitcher] = useState(false);

  const [initialSnapshot] = useState<ProfileWorkspaceSnapshot>(() =>
    loadProfileWorkspaceSnapshot(
      loadStoredUserProfile() ?? { fullName: DEFAULT_GENERAL_NAME, mode: 'general' }
    )
  );

  const [activeTracks, setActiveTracks] = useState<ActiveTracksPair>(
    initialSnapshot.activeTracks
  );
  const displayActiveTracks = useMemo(
    () => sortActiveTracksForDisplay(activeTracks),
    [activeTracks]
  );

  const [dailyGrind, setDailyGrind] = useState<DailyGrindRecord>(initialSnapshot.dailyGrind);
  const [streakHistory, setStreakHistory] = useState<StreakHistoryMap>(
    initialSnapshot.streakHistory
  );
  const [interviewAttempts, setInterviewAttempts] = useState<
    Record<string, InterviewPracticeAttempt>
  >(initialSnapshot.interviewAttempts);
  const [customContacts, setCustomContacts] = useState<GoogleNetworkContact[]>(
    initialSnapshot.customContacts
  );
  const [connectionRecords, setConnectionRecords] = useState<Record<string, ConnectionRecord>>(
    initialSnapshot.connectionRecords
  );
  const [resumes, setResumes] = useState<Record<JobTrack, ResumeData>>(initialSnapshot.resumes);
  const [coverLetterTemplate, setCoverLetterTemplate] = useState<CoverLetterTemplate>(
    initialSnapshot.coverLetterTemplate
  );
  const [formFillFields, setFormFillFields] = useState<FormFillField[]>(
    initialSnapshot.formFillFields
  );
  const [customJobs, setCustomJobs] = useState<JobListing[]>(initialSnapshot.customJobs);
  const [hiddenIds, setHiddenIds] = useState<string[]>(initialSnapshot.hiddenIds);
  const [workspaces, setWorkspaces] = useState<Record<string, JobWorkspaceState>>(
    initialSnapshot.workspaces
  );
  const [applications, setApplications] = useState<ApplicationRow[]>(
    initialSnapshot.applications
  );

  const theme: ThemeMode = resolveInitialTheme(themeOverride, systemDark);
  const t = TRANSLATIONS[lang];

  const allJobs = useMemo(() => {
    const seen = new Set<string>();
    const merged: JobListing[] = [];
    for (const j of [...customJobs, ...buildInitialJobsForProfile(activeProfile)]) {
      const key = `${j.company.toLowerCase()}::${j.title.toLowerCase()}`;
      if (seen.has(j.id) || seen.has(key)) continue;
      seen.add(j.id);
      seen.add(key);
      merged.push(j);
    }
    return merged;
  }, [customJobs, activeProfile]);

  const googleQuota = useMemo(
    () => computeRolling30DayGoogleQuota(applications),
    [applications]
  );

  // Listen to OS color scheme changes so default system theme stays reactive until overridden
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const activeAccent = getTabAccent(activeTab);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', activeAccent);
    const themeColorHex = getAccentThemeColor(activeAccent, theme);
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = themeColorHex;
  }, [activeAccent, theme]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(ACTIVE_TRACKS_STORAGE_KEY, storedProfile.mode),
      activeTracks
    );
  }, [activeTracks, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.resumes, storedProfile.mode), resumes);
  }, [resumes, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(STORAGE_KEYS.coverTemplate, storedProfile.mode),
      coverLetterTemplate
    );
  }, [coverLetterTemplate, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.formFill, storedProfile.mode), formFillFields);
  }, [formFillFields, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.customJobs, storedProfile.mode), customJobs);
  }, [customJobs, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.hiddenIds, storedProfile.mode), hiddenIds);
  }, [hiddenIds, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.workspaces, storedProfile.mode), workspaces);
  }, [workspaces, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(STORAGE_KEYS.applications, storedProfile.mode), applications);
  }, [applications, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(profileStorageKey(DAILY_GRIND_STORAGE_KEY, storedProfile.mode), dailyGrind);
  }, [dailyGrind, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(STREAK_HISTORY_STORAGE_KEY, storedProfile.mode),
      streakHistory
    );
  }, [streakHistory, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(STORAGE_KEYS.interviewAttempts, storedProfile.mode),
      interviewAttempts
    );
  }, [interviewAttempts, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(STORAGE_KEYS.customContacts, storedProfile.mode),
      customContacts
    );
  }, [customContacts, storedProfile]);

  useEffect(() => {
    if (!storedProfile) return;
    saveToStorage(
      profileStorageKey(STORAGE_KEYS.connectionRecords, storedProfile.mode),
      connectionRecords
    );
  }, [connectionRecords, storedProfile]);

  const handleSelectProfile = useCallback(
    (rawName: string, selectedTracks: ActiveTracksPair) => {
      const nextProfile = resolveUserProfile(rawName);
      saveStoredUserProfile(nextProfile);
      const loaded = loadProfileWorkspaceSnapshot(nextProfile);
      const personalized = personalizeGeneralSnapshot(loaded, storedProfile, nextProfile);
      const normalizedTracks = normalizeActiveTracks(selectedTracks);

      setActiveTracks(normalizedTracks);
      setDailyGrind(personalized.dailyGrind);
      setStreakHistory(personalized.streakHistory);
      setInterviewAttempts(personalized.interviewAttempts);
      setCustomContacts(personalized.customContacts);
      setConnectionRecords(personalized.connectionRecords);
      setResumes(personalized.resumes);
      setCoverLetterTemplate(personalized.coverLetterTemplate);
      setFormFillFields(personalized.formFillFields);
      setCustomJobs(personalized.customJobs);
      setHiddenIds(personalized.hiddenIds);
      setWorkspaces(personalized.workspaces);
      setApplications(personalized.applications);
      setStoredProfile(nextProfile);
      setShowProfileSwitcher(false);
      setLastSavedTime(null);
      if (storedProfile && storedProfile.mode !== nextProfile.mode) {
        setSelectedJobId(null);
        setFocusContactId(undefined);
        setUndoBanner(null);
        setProgressToast(null);
      } else if (selectedJobId) {
        const openJob = allJobs.find((j) => j.id === selectedJobId);
        if (openJob && !normalizedTracks.includes(openJob.track)) {
          setSelectedJobId(null);
          setFocusContactId(undefined);
        }
      }
    },
    [storedProfile, allJobs, selectedJobId]
  );

  const showToastWithUndo = useCallback((message: string, onUndo: () => void) => {
    setUndoBanner({
      message,
      onUndo: () => {
        onUndo();
        setUndoBanner(null);
      },
    });
  }, []);

  useEffect(() => {
    if (!undoBanner) return;
    const timer = window.setTimeout(() => setUndoBanner(null), 6500);
    return () => window.clearTimeout(timer);
  }, [undoBanner]);

  useEffect(() => {
    if (!progressToast) return;
    const duration = progressToast.streakLit ? 6000 : 4500;
    const timer = window.setTimeout(() => setProgressToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [progressToast]);

  const handleViewStreakFromToast = useCallback(() => {
    setActiveTab('practice');
    setSelectedJobId(null);
    setOpenStreakSignal((n) => n + 1);
    setProgressToast(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // First-time feature discovery tour (waits until pre-screen profile is chosen, persists in localStorage)
  useEffect(() => {
    if (!storedProfile || loadFeatureTourCompleted()) return;
    const timer = window.setTimeout(() => setShowFeatureTour(true), 350);
    return () => window.clearTimeout(timer);
  }, [storedProfile]);

  const handleFinishFeatureTour = useCallback(() => {
    markFeatureTourCompleted();
    setShowFeatureTour(false);
  }, []);

  const handleStartFeatureTour = useCallback(() => {
    setActiveTab('practice');
    setSelectedJobId(null);
    setFocusContactId(undefined);
    setPracticeResetSignal((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setShowFeatureTour(true), 90);
  }, []);

  const handleRecordPractice = useCallback(
    (attempt: InterviewPracticeAttempt) => {
      setInterviewAttempts((prev) => ({
        ...prev,
        [attempt.questionId]: attempt,
      }));
      const normalized = normalizeDailyGrindRecord(dailyGrind);
      const nextIds = normalized.practicedQuestionIdsToday.includes(attempt.questionId)
        ? normalized.practicedQuestionIdsToday
        : [...normalized.practicedQuestionIdsToday, attempt.questionId];
      const done = nextIds.length;
      const goal = normalized.questionsGoal;
      const wasTodayActive = computeStreakStats(streakHistory, normalized.date).practicedToday;
      const nextStreakHistory = recordStreakActivity(streakHistory, normalized.date, {
        questionId: attempt.questionId,
      });
      const nextStreakDays = computeStreakStats(nextStreakHistory, normalized.date).currentStreak;
      const streakWord =
        lang === 'uk'
          ? `${nextStreakDays} дн. серія`
          : nextStreakDays === 1
            ? '1 day streak'
            : `${nextStreakDays} day streak`;

      setDailyGrind({ ...normalized, practicedQuestionIdsToday: nextIds });
      setStreakHistory(nextStreakHistory);
      setProgressToast({
        kind: 'warmup',
        title:
          done >= goal
            ? lang === 'uk'
              ? 'Щоденну розминку виконано!'
              : 'Daily warmup complete!'
            : !wasTodayActive
              ? lang === 'uk'
                ? `Серію запалено · ${streakWord}!`
                : `${streakWord} lit up!`
              : t.grind.tabWarmup,
        detail:
          done >= goal
            ? `${t.grind.questionsToday(done, goal)} · ${streakWord}`
            : t.grind.questionsToday(done, goal),
        completed: done >= goal,
        streakLit: !wasTodayActive || done >= goal,
      });
    },
    [dailyGrind, streakHistory, lang, t]
  );

  const handleUpdateConnection = useCallback(
    (contactId: string, patch: Partial<ConnectionRecord>) => {
      setConnectionRecords((prev) => {
        const current: ConnectionRecord = prev[contactId] ?? {
          status: 'not_started',
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          [contactId]: {
            ...current,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        };
      });

      if (patch.status && patch.status !== 'not_started') {
        const normalized = normalizeDailyGrindRecord(dailyGrind);
        const nextIds = normalized.reachedOutContactIdsToday.includes(contactId)
          ? normalized.reachedOutContactIdsToday
          : [...normalized.reachedOutContactIdsToday, contactId];
        const done = nextIds.length;
        const goal = normalized.connectionsGoal;
        const wasTodayActive = computeStreakStats(streakHistory, normalized.date).practicedToday;
        const nextStreakHistory = recordStreakActivity(streakHistory, normalized.date, {
          contactId,
        });
        const nextStreakDays = computeStreakStats(nextStreakHistory, normalized.date).currentStreak;
        const streakWord =
          lang === 'uk'
            ? `${nextStreakDays} дн. серія`
            : nextStreakDays === 1
              ? '1 day streak'
              : `${nextStreakDays} day streak`;

        setDailyGrind({ ...normalized, reachedOutContactIdsToday: nextIds });
        setStreakHistory(nextStreakHistory);
        setProgressToast({
          kind: 'connections',
          title:
            done >= goal
              ? lang === 'uk'
                ? 'Ціль контактів виконано!'
                : 'Connections goal complete!'
              : !wasTodayActive
                ? lang === 'uk'
                  ? `Серію запалено · ${streakWord}!`
                  : `${streakWord} lit up!`
                : t.grind.tabConnections,
          detail:
            done >= goal
              ? `${t.grind.connectionsToday(done, goal)} · ${streakWord}`
              : t.grind.connectionsToday(done, goal),
          completed: done >= goal,
          streakLit: !wasTodayActive || done >= goal,
        });
      }
    },
    [dailyGrind, streakHistory, lang, t]
  );

  const handleAddCustomContact = useCallback((contact: GoogleNetworkContact) => {
    setCustomContacts((prev) => [contact, ...prev]);
  }, []);

  const handleDeleteCustomContact = useCallback((contactId: string) => {
    const removed = customContacts.find((contact) => contact.id === contactId);
    if (!removed) return;
    const removedIndex = customContacts.findIndex((contact) => contact.id === contactId);
    setCustomContacts((prev) => prev.filter((contact) => contact.id !== contactId));
    showToastWithUndo(t.toasts.removedItem(removed.name), () => {
      setCustomContacts((prev) => {
        if (prev.some((contact) => contact.id === removed.id)) return prev;
        const next = [...prev];
        next.splice(Math.max(0, Math.min(removedIndex, next.length)), 0, removed);
        return next;
      });
      setUndoBanner(null);
    });
  }, [customContacts, showToastWithUndo, t.toasts]);

  const ensureWorkspace = useCallback(
    (job: JobListing): JobWorkspaceState => {
      const existing = workspaces[job.id];
      if (existing) return existing;
      const base = resumes[job.track];
      return {
        selectedTrack: job.track,
        tailoredResume: cloneResume(base),
        isTailored: false,
        coverLetter: generateCoverLetter(base, job, coverLetterTemplate, { tone: 'direct' }),
        coverLetterTone: 'direct',
        hiringManager: '',
        qa: generateCommonQA(base, job),
        questionsToAsk: generateQuestionsToAsk(job),
        contactedIds: [],
        customContacts: [],
        updatedAt: new Date().toISOString(),
      };
    },
    [workspaces, resumes, coverLetterTemplate]
  );

  const handleOpenJob = (jobId: string, contactId?: string) => {
    const job = allJobs.find((j) => j.id === jobId);
    if (!job) return;
    if (!workspaces[jobId]) {
      const created = ensureWorkspace(job);
      setWorkspaces((prev) => ({ ...prev, [jobId]: created }));
    }
    setFocusContactId(contactId);
    setSelectedJobId(jobId);
    setActiveTab('jobs');
  };

  const handleUpdateWorkspace = (jobId: string, next: JobWorkspaceState) => {
    setWorkspaces((prev) => ({ ...prev, [jobId]: next }));
  };

  const handleToggleHide = (jobId: string) => {
    const job = allJobs.find((j) => j.id === jobId);
    const wasHidden = hiddenIds.includes(jobId);
    setHiddenIds((prev) =>
      wasHidden ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
    if (!wasHidden && job) {
      showToastWithUndo(t.toasts.hidden(job.company), () => {
        setHiddenIds((prev) => prev.filter((id) => id !== jobId));
        setUndoBanner(null);
      });
    }
  };

  const handleMarkApplied = (job: JobListing, resumeUsed: string) => {
    const existingRow = applications.find((r) => r.jobId === job.id);
    const today = getTodayIso();

    if (existingRow) {
      const snapshot = { ...existingRow };
      setApplications((prev) =>
        prev.map((r) =>
          r.id === existingRow.id
            ? { ...r, status: 'Applied', dateApplied: today, resumeUsed }
            : r
        )
      );
      setHiddenIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
      setSelectedJobId(null);

      showToastWithUndo(t.toasts.markedApplied(job.company), () => {
        setApplications((prev) => prev.map((r) => (r.id === snapshot.id ? snapshot : r)));
        setHiddenIds((prev) => prev.filter((id) => id !== job.id));
        setUndoBanner(null);
      });
      return;
    }

    const newRow: ApplicationRow = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      company: job.company,
      role: job.title,
      track: job.track,
      status: 'Applied',
      dateApplied: today,
      resumeUsed,
      source: job.source,
      salary: job.salaryRange,
      neighborhood: job.neighborhood,
      url: job.applyUrl,
      contact: '',
      notes: '',
    };

    setApplications((prev) => [newRow, ...prev]);
    setHiddenIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
    setSelectedJobId(null);

    showToastWithUndo(t.toasts.loggedApplied(job.company), () => {
      setApplications((prev) => prev.filter((r) => r.id !== newRow.id));
      setHiddenIds((prev) => prev.filter((id) => id !== job.id));
      setUndoBanner(null);
    });
  };

  const handleAddJob = (job: JobListing) => {
    const created = ensureWorkspace(job);
    setCustomJobs((prev) => [job, ...prev]);
    setWorkspaces((prev) => ({ ...prev, [job.id]: created }));
    setApplications((prev) => {
      if (prev.some((r) => r.jobId === job.id)) return prev;
      const savedRow: ApplicationRow = {
        id: `app-${Date.now()}`,
        jobId: job.id,
        company: job.company,
        role: job.title,
        track: job.track,
        status: 'Saved',
        dateApplied: getTodayIso(),
        resumeUsed: resumes[job.track].label,
        source: job.source,
        salary: job.salaryRange,
        neighborhood: job.neighborhood,
        url: job.applyUrl,
        contact: '',
        notes: '',
      };
      return [savedRow, ...prev];
    });
    setShowAddJobModal(false);
    setFocusContactId(undefined);
    setSelectedJobId(job.id);
    setActiveTab('jobs');
  };

  const handleUpdateResume = (track: JobTrack, next: ResumeData) => {
    setResumes((prev) => ({
      ...prev,
      [track]: { ...next, updatedAt: new Date().toISOString() },
    }));
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateCoverTemplate = (next: CoverLetterTemplate) => {
    setCoverLetterTemplate({ ...next, updatedAt: new Date().toISOString() });
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateFormFillFields = (next: FormFillField[]) => {
    setFormFillFields(next);
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateAppRow = (id: string, patch: Partial<ApplicationRow>) => {
    setApplications((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextStatus = patch.status ?? r.status;
        const needsDate =
          patch.status !== undefined &&
          nextStatus !== 'Saved' &&
          !r.dateApplied &&
          !patch.dateApplied;
        return {
          ...r,
          ...patch,
          ...(needsDate ? { dateApplied: getTodayIso() } : {}),
        };
      })
    );
  };

  const handleAddAppRow = (row: Omit<ApplicationRow, 'id'>) => {
    setApplications((prev) => [{ ...row, id: `app-${Date.now()}` }, ...prev]);
  };

  const handleDeleteAppRow = (id: string) => {
    const removed = applications.find((r) => r.id === id);
    if (!removed) return;
    setApplications((prev) => prev.filter((r) => r.id !== id));
    showToastWithUndo(t.toasts.removedRow(removed.company), () => {
      setApplications((prev) => [removed, ...prev]);
      setUndoBanner(null);
    });
  };

  const selectedJob = selectedJobId
    ? allJobs.find((j) => j.id === selectedJobId) ?? null
    : null;

  const selectedJobTrackerStatus = selectedJob
    ? applications.find((a) => a.jobId === selectedJob.id)?.status
    : undefined;

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    inactiveTint: string;
  }> = [
    {
      id: 'practice',
      label: t.nav.practice,
      mobileLabel: t.nav.practice,
      icon: <Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />,
      inactiveTint: 'hover:text-rose-600 dark:hover:text-rose-400',
    },
    {
      id: 'jobs',
      label: t.nav.jobs,
      mobileLabel: lang === 'uk' ? 'Ролі' : 'Roles',
      icon: <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />,
      inactiveTint: 'hover:text-amber-600 dark:hover:text-amber-400',
    },
    {
      id: 'resumes',
      label: t.nav.resumes,
      mobileLabel: t.nav.resumes,
      icon: <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />,
      inactiveTint: 'hover:text-blue-600 dark:hover:text-blue-400',
    },
    {
      id: 'tracker',
      label: t.nav.tracker,
      mobileLabel: t.nav.tracker,
      icon: <Table2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />,
      inactiveTint: 'hover:text-emerald-600 dark:hover:text-emerald-400',
    },
  ];

  const handleHeaderPrimaryAction = () => {
    if (activeTab === 'tracker') {
      setShowAddAppModal(true);
    } else {
      setShowAddJobModal(true);
    }
  };

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    setSelectedJobId(null);
    setFocusContactId(undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectTheme = (next: ThemeMode) => {
    setThemeOverride(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleTheme = () => {
    selectTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch {
      // ignore storage errors
    }
  };

  const lastSavedLabel = lastSavedTime
    ? `${t.resumes.savedLocally} · ${lastSavedTime}`
    : t.resumes.savedLocally;

  return (
    <TooltipProvider delay={180}>
      <div className="min-h-screen bg-background text-foreground transition-colors duration-150">
        {/* Clean top bar: Brand mark + Language + Theme + Primary action */}
        <header className="sticky top-0 z-30 border-b-2 border-border bg-card/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-1.5 px-2.5 sm:h-[68px] sm:gap-4 sm:px-6">
            <button
              type="button"
              data-testid="brand-logo-btn"
              onClick={() => {
                switchTab('practice');
                setPracticeResetSignal((n) => n + 1);
              }}
              aria-label={t.brandName}
              className="inline-flex min-w-0 items-center gap-1.5 text-left whitespace-nowrap sm:shrink-0 sm:gap-2.5"
            >
              <ManhattanGoogIcon />
              <span className="truncate font-display text-[14px] font-bold tracking-tight text-foreground sm:text-[18px]">
                <span className="hidden min-[340px]:inline sm:hidden">{t.brandShort}</span>
                <span className="hidden sm:inline">{t.brandName}</span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
              <div data-testid="tour-language" className="shrink-0">
                <AppSelect<AppLanguage>
                  value={lang}
                  onValueChange={handleLanguageChange}
                  ariaLabel={t.actions.switchLanguage}
                  size="default"
                  align="end"
                  leadingIcon={<Languages className="h-4 w-4 text-primary" aria-hidden="true" />}
                  triggerLabel={
                    <>
                      <span className="sm:hidden">{lang === 'uk' ? 'UA' : 'EN'}</span>
                      <span className="hidden sm:inline">
                        {lang === 'uk' ? 'UA · Українська' : 'EN · English'}
                      </span>
                    </>
                  }
                  triggerClassName="h-9 gap-1 rounded-xl border-2 border-border bg-card px-2 text-xs font-bold sm:h-10 sm:gap-1.5 sm:px-3"
                  contentClassName="min-w-[150px]"
                  options={[
                    { value: 'en', label: 'EN · English' },
                    { value: 'uk', label: 'UA · Українська' },
                  ]}
                />
              </div>

              <PWAInstallButton t={t} />

              <IconTooltip
                label={
                  lang === 'uk'
                    ? `${activeProfile.fullName} · ${t.tracksShort[displayActiveTracks[0]]} & ${t.tracksShort[displayActiveTracks[1]]} · Профіль`
                    : `${activeProfile.fullName} · ${t.tracksShort[displayActiveTracks[0]]} & ${t.tracksShort[displayActiveTracks[1]]} · Edit profile`
                }
                side="bottom"
              >
                <Button
                  variant="outline"
                  size="default"
                  data-testid="open-profile-switcher-btn"
                  onClick={() => setShowProfileSwitcher(true)}
                  aria-label={
                    lang === 'uk'
                      ? `Профіль та напрями (${activeProfile.fullName})`
                      : `Profile & tracks (${activeProfile.fullName})`
                  }
                  className="h-9 w-9 shrink-0 gap-1.5 px-0 text-xs font-bold sm:h-10 sm:w-10 lg:w-auto lg:max-w-[200px] lg:px-3"
                >
                  <User className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="hidden truncate lg:inline">
                    {getFirstName(activeProfile.fullName)}
                  </span>
                </Button>
              </IconTooltip>

              <IconTooltip
                label={lang === 'uk' ? 'Огляд функцій' : 'Quick tour'}
                side="bottom"
              >
                <Button
                  variant="outline"
                  size="icon"
                  data-testid="open-feature-tour-btn"
                  onClick={handleStartFeatureTour}
                  aria-label={lang === 'uk' ? 'Огляд функцій' : 'Start feature tour'}
                  className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
                >
                  <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
                </Button>
              </IconTooltip>

              <IconTooltip
                label={theme === 'dark' ? t.actions.switchToLight : t.actions.switchToDark}
                side="bottom"
              >
                <Button
                  variant="outline"
                  size="icon"
                  data-testid="tour-theme"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? t.actions.switchToLight : t.actions.switchToDark}
                  className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-white" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
                  )}
                </Button>
              </IconTooltip>

              <IconTooltip
                label={activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing}
                side="bottom"
              >
                <Button
                  size="default"
                  onClick={handleHeaderPrimaryAction}
                  aria-label={
                    activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing
                  }
                  className="h-9 w-9 px-0 text-xs font-bold uppercase tracking-[0.03em] whitespace-nowrap shrink-0 md:h-10 md:w-auto md:px-4"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden md:inline">
                    {activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing}
                  </span>
                </Button>
              </IconTooltip>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1280px] px-4 pt-3.5 pb-28 sm:px-6 sm:pt-5 sm:pb-32">
          {activeTab === 'practice' ? (
            <DailyGrindMode
              profile={activeProfile}
              activeTracks={displayActiveTracks}
              dailyGrind={dailyGrind}
              streakHistory={streakHistory}
              attempts={interviewAttempts}
              customContacts={customContacts}
              connectionRecords={connectionRecords}
              lang={lang}
              t={t}
              resetToWarmupSignal={practiceResetSignal}
              openStreakSignal={openStreakSignal}
              onRecordPractice={handleRecordPractice}
              onUpdateConnection={handleUpdateConnection}
              onAddCustomContact={handleAddCustomContact}
              onDeleteCustomContact={handleDeleteCustomContact}
            />
          ) : activeTab === 'jobs' && selectedJob ? (
            <JobDetailView
              job={selectedJob}
              activeTracks={displayActiveTracks}
              baseResumes={resumes}
              coverLetterTemplate={coverLetterTemplate}
              baseFormFillFields={formFillFields}
              workspace={workspaces[selectedJob.id] ?? ensureWorkspace(selectedJob)}
              trackerStatus={selectedJobTrackerStatus}
              quota={googleQuota}
              isHidden={hiddenIds.includes(selectedJob.id)}
              focusContactId={focusContactId}
              lang={lang}
              t={t}
              onShowUndoToast={showToastWithUndo}
              onUpdateWorkspace={handleUpdateWorkspace}
              onUpdateBaseFormFillFields={handleUpdateFormFillFields}
              onMarkApplied={handleMarkApplied}
              onToggleHide={handleToggleHide}
              onBack={() => {
                setSelectedJobId(null);
                setFocusContactId(undefined);
              }}
            />
          ) : activeTab === 'jobs' ? (
            <JobsTab
              jobs={allJobs}
              activeTracks={displayActiveTracks}
              hiddenIds={hiddenIds}
              workspaces={workspaces}
              applications={applications}
              lang={lang}
              t={t}
              onOpenJob={handleOpenJob}
              onToggleHide={handleToggleHide}
              onOpenAddJob={() => setShowAddJobModal(true)}
            />
          ) : activeTab === 'resumes' ? (
            <ResumesTab
              key={activeProfile.mode}
              profile={activeProfile}
              activeTracks={displayActiveTracks}
              resumes={resumes}
              coverLetterTemplate={coverLetterTemplate}
              formFillFields={formFillFields}
              lastSavedLabel={lastSavedLabel}
              t={t}
              onShowUndoToast={showToastWithUndo}
              onUpdateResume={handleUpdateResume}
              onUpdateCoverTemplate={handleUpdateCoverTemplate}
              onUpdateFormFillFields={handleUpdateFormFillFields}
            />
          ) : (
            <TrackerTab
              profile={activeProfile}
              activeTracks={displayActiveTracks}
              applications={applications}
              quota={googleQuota}
              t={t}
              onUpdateRow={handleUpdateAppRow}
              onAddRow={handleAddAppRow}
              onDeleteRow={handleDeleteAppRow}
              onOpenLinkedJob={(jobId) => handleOpenJob(jobId)}
              onBrowseJobs={() => switchTab('jobs')}
              showAddModal={showAddAppModal}
              onSetShowAddModal={setShowAddAppModal}
            />
          )}
        </main>

        {/* Floating 4-item bottom navigation dock — Tactile Brutalist with horizontal scroll on small screens */}
        <nav
          aria-label={t.nav.primarySections}
          role="tablist"
          data-testid="floating-bottom-nav"
          className="fixed bottom-3.5 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-2xl border-2 border-border bg-card/95 px-1 pt-1 pb-1.5 shadow-[0_5px_0_var(--surface-ledge)] backdrop-blur-md transition-all [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:bottom-4 sm:gap-1.5 sm:px-1.5 sm:pt-1.5 sm:pb-2"
        >
          {navItems.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={`nav-tab-${tab.id}`}
                aria-selected={isActive}
                onClick={() => switchTab(tab.id)}
                className={`relative z-10 inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11.5px] font-bold whitespace-nowrap shrink-0 transition-[transform,box-shadow,background-color,color] duration-100 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-[0_3px_0_var(--primary-ledge)] active:translate-y-[3px] active:shadow-none'
                    : `text-muted-foreground hover:bg-muted/80 hover:text-foreground active:translate-y-px ${tab.inactiveTint}`
                }`}
              >
                {tab.icon}
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <AddJobModal
          open={showAddJobModal}
          activeTracks={displayActiveTracks}
          t={t}
          onClose={() => setShowAddJobModal(false)}
          onAdd={handleAddJob}
        />

        <OfflineIndicator t={t} />

        <FeatureTour
          open={showFeatureTour}
          lang={lang}
          theme={theme}
          onLanguageChange={handleLanguageChange}
          onSelectTheme={selectTheme}
          onFinish={handleFinishFeatureTour}
        />

        <ProfileGateModal
          open={!storedProfile || showProfileSwitcher}
          dismissible={Boolean(storedProfile)}
          initialName={storedProfile?.fullName ?? ''}
          initialTracks={storedProfile ? activeTracks : DEFAULT_ACTIVE_TRACKS}
          lang={lang}
          theme={theme}
          t={t}
          onLanguageChange={handleLanguageChange}
          onToggleTheme={toggleTheme}
          onSubmitProfile={handleSelectProfile}
          onClose={() => setShowProfileSwitcher(false)}
        />

        {/* Neo-brutalist floating toast stack positioned above the floating dock */}
        {(progressToast || undoBanner) && (
          <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2.5 sm:bottom-24 sm:right-6">
            {progressToast && (
              <div
                role="status"
                aria-live="polite"
                data-testid="progress-toast"
                className={`pointer-events-auto flex items-center gap-3 rounded-2xl border-2 bg-card/95 px-4 py-3 text-xs backdrop-blur-md ${
                  progressToast.completed || progressToast.streakLit
                    ? 'border-primary shadow-[0_4px_0_var(--primary-ledge)]'
                    : 'border-border shadow-[0_4px_0_var(--surface-ledge)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 ${
                    progressToast.completed || progressToast.streakLit
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-primary/30 bg-primary/12 text-primary'
                  }`}
                >
                  {progressToast.completed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : progressToast.streakLit ? (
                    <Flame className="h-4 w-4 fill-current" />
                  ) : progressToast.kind === 'warmup' ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <Users className="h-4 w-4" />
                  )}
                </span>
                <div className="leading-tight">
                  <p className="text-[13px] font-bold text-foreground">{progressToast.title}</p>
                  <p className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-primary">
                    {progressToast.detail}
                  </p>
                </div>
                {progressToast.streakLit && (
                  <button
                    type="button"
                    data-testid="progress-toast-view-streak"
                    onClick={handleViewStreakFromToast}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border-2 border-primary bg-primary px-3 text-[11px] font-bold uppercase tracking-[0.03em] text-primary-foreground shadow-[0_3px_0_var(--primary-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-[var(--primary-hover)] active:translate-y-[3px] active:shadow-none whitespace-nowrap"
                  >
                    {lang === 'uk' ? 'Серія' : 'View streak'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProgressToast(null)}
                  aria-label={t.actions.close}
                  className="ml-1 rounded-lg border-2 border-transparent p-1 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {undoBanner && (
              <div
                role="status"
                aria-live="polite"
                data-testid="undo-toast"
                className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-border bg-card/95 px-4 py-3 text-xs text-foreground shadow-[0_4px_0_var(--surface-ledge)] backdrop-blur-md"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-primary/35 bg-primary/12 text-primary"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <span className="text-[13px] font-bold leading-snug text-foreground">
                  {undoBanner.message}
                </span>
                <button
                  type="button"
                  onClick={undoBanner.onUndo}
                  className="inline-flex h-8 shrink-0 items-center rounded-xl border-2 border-primary bg-primary px-3 text-[11px] font-bold uppercase tracking-[0.03em] text-primary-foreground shadow-[0_3px_0_var(--primary-ledge)] transition-[transform,box-shadow,background-color] duration-100 hover:bg-[var(--primary-hover)] active:translate-y-[3px] active:shadow-none"
                >
                  {t.actions.undo}
                </button>
                <button
                  type="button"
                  onClick={() => setUndoBanner(null)}
                  aria-label={t.actions.close}
                  className="rounded-lg border-2 border-transparent p-1 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

export default App;

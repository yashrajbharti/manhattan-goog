import type {
  ApplicationStatus,
  ConnectionStatus,
  CoverLetterTone,
  InterviewCategory,
  JobTrack,
  JobSource,
  ResumeTailorStyle,
  WorkMode,
} from '../types';
import { INTERVIEW_QUESTIONS } from '../data/interviewQuestions';

const QUESTION_COUNT = INTERVIEW_QUESTIONS.length;
type FormFillFieldCopy = { label: string; placeholder: string };

function compactToastSubject(value: string): string {
  const subject = value
    .replace(/^(?:remove|delete|видалити|вилучити)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return subject.length > 36 ? `${subject.slice(0, 35).trimEnd()}…` : subject;
}

export type AppLanguage = 'en' | 'uk';
export type ThemeMode = 'light' | 'dark';

export function resolveInitialLanguage(
  stored: string | null | undefined,
  systemLanguages?: readonly string[]
): AppLanguage {
  if (stored === 'en' || stored === 'uk') return stored;
  if (systemLanguages && systemLanguages.length > 0) {
    for (const lang of systemLanguages) {
      if (lang.toLowerCase().startsWith('uk')) return 'uk';
    }
  }
  return 'en';
}

export function resolveInitialTheme(
  stored: string | null | undefined,
  systemPrefersDark: boolean
): ThemeMode {
  if (stored === 'light' || stored === 'dark') return stored;
  return systemPrefersDark ? 'dark' : 'light';
}

export interface Dictionary {
  brandName: string;
  brandShort: string;
  dateLocale: 'en-US' | 'uk-UA';
  errors: {
    webWorkersUnsupported: string;
    browserAiGenerationFailed: string;
    browserAiWorkerFailed: string;
    browserAiTimedOut: string;
    webAudioUnavailable: string;
    transcriptionTimedOut: string;
    shortAiDraft: string;
    aiModelInitializationFailed: string;
    speechTranscriptionFailed: string;
    aiRefinementFailed: string;
    baseResumeRefinementFailed: string;
    coverTemplateGenerationFailed: string;
    transcriptionFailed: string;
    answerJudgmentFailed: string;
  };
  nav: {
    practice: string;
    jobs: string;
    resumes: string;
    tracker: string;
    primarySections: string;
  };
  actions: {
    addListing: string;
    addApplication: string;
    switchToDark: string;
    switchToLight: string;
    switchLanguage: string;
    accentColor: string;
    cancel: string;
    save: string;
    confirm: string;
    reset: string;
    undo: string;
    delete: string;
    copy: string;
    copied: string;
    downloadPdf: string;
    originalPdf: string;
    installApp: string;
    iosInstallTitle: string;
    iosInstallDesc: string;
    iosInstallStep1: string;
    iosInstallStep2: string;
    close: string;
    offlineBanner: string;
  };
  tracks: Record<JobTrack, string>;
  tracksShort: Record<JobTrack, string>;
  trackPicker: {
    ariaLabel: string;
    tooltip: (t1: string, t2: string) => string;
    heading: string;
    pickOneMore: string;
    helper: string;
    resetDefaults: string;
  };
  workModes: Record<WorkMode, string>;
  statuses: Record<ApplicationStatus, string>;
  jobSources: Record<JobSource, string>;
  connectionStatuses: Record<ConnectionStatus, string>;
  interviewCategories: Record<InterviewCategory, string>;
  tones: Record<CoverLetterTone, string>;
  resumeStyles: Record<ResumeTailorStyle, string>;
  quota: {
    title: string;
    usedOfLimit: (used: number, limit: number) => string;
    remainingSlots: (remaining: number) => string;
    limitReached: string;
    nextUnlock: (dateIso: string) => string;
    helperNote: string;
    applyLimitWarning: (dateIso: string | null) => string;
  };
  jobs: {
    heading: string;
    subtitle: string;
    subtitleForTracks: (t1: string, t2: string) => string;
    visible: string;
    hidden: string;
    all: string;
    locationAll: string;
    locationNyc: string;
    locationRemote: string;
    searchPlaceholder: string;
    filterByCareerTrack: string;
    filterByLocation: string;
    filterBySource: string;
    switchLayoutView: string;
    interactiveMap: string;
    allSources: string;
    showHidden: string;
    cards: string;
    split: string;
    map: string;
    emptyTitle: string;
    emptyFiltered: string;
    emptyAllHidden: string;
    emptyNoneTitle: string;
    emptyNoneDesc: string;
    mapEmptyTitle: string;
    mapEmptyDesc: string;
    resetFilters: string;
    peopleAt: string;
    openAndTailor: string;
    continueDraft: string;
    hide: string;
    restore: string;
    hiddenBadge: string;
    pinsInManhattan: string;
    pinInManhattan: string;
    remoteRolesNote: (count: number) => string;
    openJobWorkspace: string;
    mapLegend: string;
    liveBoardsLabel: string;
    linkedinPeersTitle: (track: JobTrack, location: string) => string;
    linkedinPeersSubtitle: string;
    linkedinRecruitersTitle: (company: string, track: string) => string;
    linkedinRecruitersSubtitle: string;
    hideRole: (title: string, company: string) => string;
    restoreRole: (title: string, company: string) => string;
  };
  detail: {
    backToJobs: string;
    hideListing: string;
    restoreListing: string;
    openInGoogleMaps: string;
    markAppliedHide: string;
    applyOn: string;
    tracked: string;
    jobWorkspace: (title: string, company: string) => string;
    confirmApplicationStatus: string;
    appliedPromptTitle: string;
    appliedPromptBody: string;
    yesApplied: string;
    notYet: string;
    roleOverview: string;
    requirements: string;
    translatingJob: string;
    showOriginalEn: string;
    showUkrainian: string;
    translateError: string;
    linkedinHeading: string;
    linkedinSubtitle: string;
    addPerson: string;
    contactFullName: string;
    contactFullNamePlaceholder: string;
    contactRole: string;
    contactRolePlaceholder: string;
    contactLinkedInProfile: string;
    contactLinkedInPlaceholder: string;
    outreachNote: string;
    outreachContextPlaceholder: string;
    applicationKitSections: string;
    selectBaseResumeTrack: string;
    localKeywordReorderHint: string;
    aiResumeRefinementInstruction: string;
    aiCoverLetterRefinementInstruction: string;
    newPortalQuestion: string;
    portalQuestionPlaceholder: string;
    answerDraft: string;
    answerDraftPlaceholder: string;
    deleteQuestion: (question: string) => string;
    removeQuestion: (question: string) => string;
    noContactsTitle: string;
    noContacts: string;
    noDescriptionTitle: string;
    noDescriptionDesc: string;
    viewOriginalPosting: string;
    messaged: string;
    copyIntroNote: string;
    copiedNote: string;
    findOnLinkedIn: string;
    browseCompanyLinkedIn: string;
    sampleMessageLabel: string;
    copyMessage: string;
    copiedMessage: string;
    resetMessage: string;
    charsLimit: string;
    saveContact: string;
    tabResume: string;
    tabCoverLetter: string;
    tabQa: string;
    tabQuestionsToAsk: string;
    tabFormFill: string;
    baseResume: string;
    tailorToJob: string;
    retailorToJob: string;
    refineWithAi: string;
    refiningWithAi: string;
    aiPromptPlaceholder: string;
    tailorFocus: string;
    syncBase: string;
    preview: string;
    edit: string;
    tailoredNote: string;
    baseCopyNote: string;
    copyText: string;
    tone: string;
    hiringManager: string;
    hiringTeamPlaceholder: string;
    regenerate: string;
    emptyCoverLetterHint: string;
    generateDraft: string;
    wordsSaved: string;
    copyLetter: string;
    downloadTxt: string;
    qaHint: string;
    addQuestion: string;
    emptyQaTitle: string;
    emptyQaDesc: string;
    restoreDefaultQa: string;
    askHint: string;
    addAskPlaceholder: string;
    emptyAskTitle: string;
    emptyAskDesc: string;
    add: string;
    formFillHint: string;
    addField: string;
    customFieldLabel: string;
    customFieldLabelPlaceholder: string;
    customFieldDefaultValue: string;
    customFieldDefaultPlaceholder: string;
    emptyFormFillTitle: string;
    emptyFormFillDesc: string;
    saveAsDefault: string;
    savedAsDefault: string;
    resetFallback: string;
    copyField: (label: string) => string;
    saveFieldAsDefault: (label: string) => string;
    resetFieldToFallback: (label: string) => string;
    deleteField: (label: string) => string;
    sourceJobCustom: string;
    sourceSavedDefault: string;
    sourceAutoJob: string;
    sourceEmpty: string;
  };
  resumes: {
    heading: string;
    subtitle: string;
    subtitleForTracks: (t1: string, t2: string) => string;
    savedLocally: string;
    coverTemplateTab: string;
    formFillTab: string;
    formFillHeading: string;
    formFillDesc: string;
    livePreview: string;
    split: string;
    edit: string;
    restoreDefaults: string;
    templateHeading: string;
    templateDesc: string;
    templateAiPlaceholder: string;
    resumeAiPlaceholder: string;
    selectBaseDocument: string;
    resumeViewMode: string;
    coverLetterPromptLabel: string;
    baseResumePromptLabel: string;
    availabilityPlaceholder: string;
    resumePreview: (name: string) => string;
    templateAiGenerate: string;
    templateAiGenerating: string;
    uploadResume: string;
    importingResume: string;
    resumeImportHint: string;
    resumeImportSuccess: (name: string) => string;
    resumeImportUndo: string;
    resumeImportFailed: string;
    resumeImportUnsupported: string;
    resumeImportTooLarge: string;
    resumeImportNoText: string;
    greetingDefault: string;
    openingSentence: string;
    closingParagraph: string;
    extraNote: string;
    signOff: string;
    sections: {
      headerContact: string;
      fullName: string;
      location: string;
      headline: string;
      phone: string;
      email: string;
      workAuth: string;
      linkedinUrl: string;
      links: string;
      addLink: string;
      emptyLinks: string;
      about: string;
      summaryBullets: string;
      addBullet: string;
      skills: string;
      addGroup: string;
      experience: string;
      addRole: string;
      remove: string;
      education: string;
      addEducation: string;
      extracurricular: string;
      addActivity: string;
      emptyExtracurricular: string;
      languages: string;
      addLanguage: string;
      emptySummary: string;
      emptySkills: string;
      emptyExperience: string;
      emptyBullets: string;
      emptyEducation: string;
      emptyLanguages: string;
      untitled: string;
      roleTitlePlaceholder: string;
      focusPlaceholder: string;
      companyPlaceholder: string;
      datesPlaceholder: string;
      degreePlaceholder: string;
      institutionPlaceholder: string;
      yearPlaceholder: string;
      linkLabelPlaceholder: string;
      linkUrlPlaceholder: string;
      activityRolePlaceholder: string;
      activityOrganizationPlaceholder: string;
      languagePlaceholder: string;
      levelPlaceholder: string;
      newSkillCategory: string;
      newExperienceRole: string;
      newExperienceCompany: string;
      newExperienceDates: string;
      summaryBulletField: (index: number) => string;
      removeSummaryBullet: (index: number) => string;
      skillCategoryField: (index: number) => string;
      skillsInCategory: (category: string) => string;
      removeSkillGroup: (category: string) => string;
      removeRole: (role: string, company: string) => string;
      removeLink: (label: string) => string;
      linkLabelField: (index: number) => string;
      linkUrlField: (index: number) => string;
      roleTitleField: (index: number) => string;
      focusField: (index: number) => string;
      companyField: (index: number) => string;
      datesField: (index: number) => string;
      experienceBullet: (company: string, index: number) => string;
      removeExperienceBullet: (company: string, index: number) => string;
      degreeField: (index: number) => string;
      institutionField: (index: number) => string;
      yearField: (index: number) => string;
      removeEducation: (index: number) => string;
      removeActivity: (role: string, organization: string) => string;
      activityRoleField: (index: number) => string;
      activityOrganizationField: (index: number) => string;
      activityDatesField: (index: number) => string;
      activityBullet: (organization: string, index: number) => string;
      languageField: (index: number) => string;
      languageLevel: (language: string) => string;
      removeLanguage: (language: string) => string;
    };
  };
  tracker: {
    heading: string;
    subtitle: string;
    subtitleForTracks: (t1: string, t2: string) => string;
    exportCsv: string;
    total: string;
    searchPlaceholder: string;
    allStatuses: string;
    allTracks: string;
    columns: string;
    resetColumns: string;
    columnPreferencesError: string;
    showingOf: string;
    pickDate: string;
    searchApplications: string;
    filterByStatus: string;
    filterByTrack: string;
    companyForRole: (role: string) => string;
    roleAtCompany: (company: string) => string;
    openWorkspaceForRole: (role: string, company: string) => string;
    statusForRole: (role: string, company: string) => string;
    dateAppliedForCompany: (company: string) => string;
    trackForRole: (role: string, company: string) => string;
    sourceForCompany: (company: string) => string;
    salaryForCompany: (company: string) => string;
    notesForCompany: (company: string) => string;
    deleteApplicationForRole: (role: string, company: string) => string;
    companyPlaceholder: string;
    rolePlaceholder: string;
    sourcePlaceholder: string;
    salaryPlaceholder: string;
    contactReferral: string;
    optionalPlaceholder: string;
    urlPlaceholder: string;
    notesPlaceholder: string;
    emptyNoneTitle: string;
    emptyNoneDesc: string;
    emptyFilteredTitle: string;
    emptyFilteredDesc: string;
    browseJobsBtn: string;
    cols: {
      company: string;
      role: string;
      track: string;
      status: string;
      date: string;
      resume: string;
      source: string;
      salary: string;
      notes: string;
      actions: string;
    };
    addModalTitle: string;
    addModalDesc: string;
    saveRow: string;
    validationRequired: string;
  };
  addJob: {
    title: string;
    desc: string;
    jobTitle: string;
    jobTitlePlaceholder: string;
    company: string;
    track: string;
    neighborhood: string;
    workSchedule: string;
    source: string;
    salaryRange: string;
    salaryPlaceholder: string;
    streetAddress: string;
    addressPlaceholder: string;
    postingUrl: string;
    summary: string;
    summaryPlaceholder: string;
    saveListing: string;
    validationRequired: string;
    quickPasteLabel: string;
    quickPastePlaceholder: string;
    autoFillBtn: string;
  };
  formFillFields: Partial<Record<string, FormFillFieldCopy>>;
  toasts: {
    hidden: (company: string) => string;
    markedApplied: (company: string) => string;
    loggedApplied: (company: string) => string;
    removedRow: (company: string) => string;
    removedItem: (item: string) => string;
  };
  grind: {
    heading: string;
    subtitle: string;
    tabWarmup: string;
    tabConnections: string;
    tabStreak: string;
    questionsToday: (done: number, goal: number) => string;
    connectionsToday: (done: number, goal: number) => string;
    warmupSubSession: string;
    warmupSubBank: (total: number) => string;
    filterInterviewTrack: string;
    customPractice: string;
    selectReadAloudVoice: string;
    warmupProgress: string;
    jumpToQuestion: (index: number) => string;
    tapToSpeak: string;
    clearAnswer: string;
    backToWarmup: string;
    filterQuestionCategory: string;
    hideCompletedQuestions: (count: number) => string;
    questionBankCount: (filtered: number, total: number) => string;
    completed: string;
    markComplete: string;
    whyGoogleAsks: string;
    keyTerms: string;
    newSession: string;
    questionOf: (idx: number, total: number) => string;
    listenQuestion: string;
    stopReading: string;
    hintToggle: string;
    whatGoogleLooksFor: string;
    speakAnswer: string;
    stopRecording: string;
    transcribing: string;
    answerPlaceholder: string;
    answerLabel: string;
    judgeWithAi: string;
    judgingWithAi: string;
    showModelAnswer: string;
    hideModelAnswer: string;
    nextQuestion: string;
    prevQuestion: string;
    finishSession: string;
    sessionCompleteTitle: string;
    sessionCompleteDesc: (count: number) => string;
    startFreshSession: string;
    browseAllBank: string;
    instantInsights: string;
    wordsCount: string;
    estTime: string;
    jobTermsUsed: string;
    fillerWords: string;
    noFillers: string;
    mostUsedWords: string;
    aiCoachTitle: string;
    strengths: string;
    improvements: string;
    polishedSample: string;
    followUpLabel: string;
    practiceFollowUp: string;
    searchQuestionsPlaceholder: string;
    allCategories: string;
    practiceThis: string;
    practicedBadge: string;
    connectionsHeading: string;
    connectionsSubtitle: string;
    introNote: string;
    removeContact: (name: string) => string;
    linkedinIntroFor: (name: string) => string;
    featuredFriendsHeading: string;
    discoverMoreHeading: string;
    discoverMoreSubtitle: string;
    addGoogleContact: string;
    contactNamePlaceholder: string;
    contactRolePlaceholder: string;
    contactUrlPlaceholder: string;
    openLinkedIn: string;
    copyIntro: string;
    copiedIntro: string;
    resetNote: string;
    customNetworkHeading: string;
    rubricClarity: string;
    rubricStructure: string;
    rubricRole: string;
    rubricGoogleyness: string;
    workerRunning: string;
    workerLoading: string;
    workerGenerating: string;
    workerTranscribing: string;
  };
}

const KNOWN_ERROR_KEYS: Record<string, keyof Dictionary['errors']> = {
  'Web Workers are not supported in this browser.': 'webWorkersUnsupported',
  'In-browser AI generation failed.': 'browserAiGenerationFailed',
  'In-browser AI worker error.': 'browserAiWorkerFailed',
  'In-browser AI timed out.': 'browserAiTimedOut',
  'Web Audio API unavailable for local transcription.': 'webAudioUnavailable',
  'Local speech transcription timed out.': 'transcriptionTimedOut',
  'Browser AI returned too short a draft. Try again with a short instruction.': 'shortAiDraft',
  'Failed to initialize in-browser AI model.': 'aiModelInitializationFailed',
  'In-browser speech transcription failed.': 'speechTranscriptionFailed',
  'AI refinement failed.': 'aiRefinementFailed',
  'Could not refine base resume.': 'baseResumeRefinementFailed',
  'Could not generate cover letter template.': 'coverTemplateGenerationFailed',
  'Transcription failed.': 'transcriptionFailed',
  'Unable to judge your answer right now.': 'answerJudgmentFailed',
};

export function localizeKnownErrorMessage(message: string, t: Dictionary): string {
  const key = KNOWN_ERROR_KEYS[message];
  return key ? t.errors[key] : message;
}

export const TRANSLATIONS: Record<AppLanguage, Dictionary> = {
  en: {
    brandName: 'Manhattan Goog',
    brandShort: 'Manhattan Goog',
    dateLocale: 'en-US',
    errors: {
      webWorkersUnsupported: 'Web Workers are not supported in this browser.',
      browserAiGenerationFailed: 'In-browser AI generation failed.',
      browserAiWorkerFailed: 'In-browser AI worker error.',
      browserAiTimedOut: 'In-browser AI timed out.',
      webAudioUnavailable: 'Web Audio API unavailable for local transcription.',
      transcriptionTimedOut: 'Local speech transcription timed out.',
      shortAiDraft: 'Browser AI returned too short a draft. Try again with a short instruction.',
      aiModelInitializationFailed: 'Failed to initialize in-browser AI model.',
      speechTranscriptionFailed: 'In-browser speech transcription failed.',
      aiRefinementFailed: 'AI refinement failed.',
      baseResumeRefinementFailed: 'Could not refine base resume.',
      coverTemplateGenerationFailed: 'Could not generate cover letter template.',
      transcriptionFailed: 'Transcription failed.',
      answerJudgmentFailed: 'Unable to judge your answer right now.',
    },
    nav: {
      practice: 'Interview',
      jobs: 'Roles',
      resumes: 'Resumes',
      tracker: 'Tracker',
      primarySections: 'Primary sections',
    },
    actions: {
      addListing: 'Add Google role',
      addApplication: 'Add application',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
      switchLanguage: 'Switch language',
      accentColor: 'Accent color',
      cancel: 'Cancel',
      save: 'Save',
      confirm: 'Confirm',
      reset: 'Reset',
      undo: 'Undo',
      delete: 'Delete',
      copy: 'Copy',
      copied: 'Copied',
      downloadPdf: 'Download PDF',
      originalPdf: 'Original PDF',
      installApp: 'Install app',
      iosInstallTitle: 'Install on iPhone / iPad',
      iosInstallDesc: 'Add Manhattan Goog to your home screen for quick daily interview practice.',
      iosInstallStep1: 'Tap the Share button in the Safari toolbar.',
      iosInstallStep2: 'Scroll down and tap Add to Home Screen.',
      close: 'Close',
      offlineBanner: 'Offline · Saved data',
    },
    tracks: {
      hr: 'HR & People Ops',
      pm: 'Project Manager',
      eng: 'Software Engineer',
      design: 'Product Designer',
    },
    tracksShort: {
      hr: 'HR',
      pm: 'PM',
      eng: 'ENG',
      design: 'Design',
    },
    trackPicker: {
      ariaLabel: 'Select 2 active tracks',
      tooltip: (t1, t2) => `Active tracks: ${t1} & ${t2} (pick any 2)`,
      heading: 'Active tracks',
      pickOneMore: 'Pick 1 more track',
      helper: '2 tracks active at a time',
      resetDefaults: 'Reset to HR & PM',
    },
    workModes: {
      'On-site': 'On-site',
      Hybrid: 'Hybrid',
      Remote: 'Remote',
    },
    statuses: {
      Saved: 'Saved',
      Applied: 'Applied',
      Screening: 'Screening',
      Interviewing: 'Interviewing',
      Offered: 'Offered',
      Rejected: 'Rejected',
      Withdrawn: 'Withdrawn',
    },
    jobSources: {
      'Google Careers': 'Google Careers',
      LinkedIn: 'LinkedIn',
      Referral: 'Referral',
      Direct: 'Direct',
    },
    connectionStatuses: {
      not_started: 'Not reached out',
      requested: 'Request sent',
      connected: 'Connected',
      chatted: 'Coffee chat',
    },
    interviewCategories: {
      background: 'Background',
      behavioral: 'Behavioral (STAR)',
      hr_role: 'HR & People Ops',
      pm_role: 'Project & Program Mgmt',
      eng_role: 'Engineering & Systems',
      design_role: 'Design & UX',
      situational: 'Situational (GCA)',
      googleyness: 'Googleyness & Leadership',
    },
    tones: {
      direct: 'Direct',
      warm: 'Warm',
      executive: 'Executive',
    },
    resumeStyles: {
      balanced: 'Balanced',
      impact: 'Impact',
      keywords: 'ATS Keywords',
      concise: 'Concise',
    },
    quota: {
      title: 'Google 30-day application limit',
      usedOfLimit: (used, limit) => `${used} / ${limit} used in last 30 days`,
      remainingSlots: (remaining) =>
        remaining === 1 ? '1 slot remaining' : `${remaining} slots remaining`,
      limitReached: '3-role monthly cap reached',
      nextUnlock: (dateIso) => `Next slot opens ${dateIso}`,
      helperNote: 'Google allows up to 3 applications within any rolling 30-day window. Pick your strongest matches carefully.',
      applyLimitWarning: (dateIso) =>
        dateIso
          ? `Heads up: You have already logged 3 Google applications in the last 30 days. Your next slot opens on ${dateIso}.`
          : 'Heads up: You have already logged 3 Google applications in the last 30 days.',
    },
    jobs: {
      heading: 'Google roles',
      subtitle: 'NYC & Remote · HR and Project Manager',
      subtitleForTracks: (t1, t2) => `NYC & Remote · ${t1} & ${t2}`,
      visible: 'visible',
      hidden: 'hidden',
      all: 'All',
      locationAll: 'All',
      locationNyc: 'Google NYC',
      locationRemote: 'Remote',
      searchPlaceholder: 'Search roles, teams, skills...',
      filterByCareerTrack: 'Filter by career track',
      filterByLocation: 'Filter by location',
      filterBySource: 'Filter by job source',
      switchLayoutView: 'Switch layout view',
      interactiveMap: 'Interactive Google NYC campuses map',
      allSources: 'All sources',
      showHidden: 'Show hidden',
      cards: 'Cards',
      split: 'Split',
      map: 'Map',
      emptyTitle: 'No matching Google roles',
      emptyFiltered: 'Try clearing your search or switching the track and location filters.',
      emptyAllHidden: 'All current roles are hidden. Reveal hidden roles or paste a new Google opening.',
      emptyNoneTitle: 'No Google roles saved yet',
      emptyNoneDesc: 'Paste a live opening from Google Careers or LinkedIn to start preparing.',
      mapEmptyTitle: 'No NYC office pins for this filter',
      mapEmptyDesc: 'Switch location to Google NYC or NYC + Remote to see Manhattan campus pins.',
      resetFilters: 'Reset filters',
      peopleAt: 'People at',
      openAndTailor: 'Open & prep',
      continueDraft: 'Continue prep',
      hide: 'Hide',
      restore: 'Unhide',
      hiddenBadge: 'Hidden',
      pinsInManhattan: 'Google NYC campus roles',
      pinInManhattan: 'Google NYC campus role',
      remoteRolesNote: (count) =>
        count === 1 ? '1 Remote role also matches' : `${count} Remote roles also match`,
      openJobWorkspace: 'Open role workspace',
      mapLegend: 'Google NYC Campuses',
      liveBoardsLabel: 'Google Careers:',
      linkedinPeersTitle: (track, location) =>
        track === 'hr'
          ? `Google People Ops & HR (${location})`
          : track === 'pm'
            ? `Google Program & Project Managers (${location})`
            : track === 'eng'
              ? `Google Software Engineers (${location})`
              : `Google Product & UX Designers (${location})`,
      linkedinPeersSubtitle: 'Search peers on LinkedIn',
      linkedinRecruitersTitle: (company, track) => `${company} Recruiters · ${track}`,
      linkedinRecruitersSubtitle: 'Search recruiting team on LinkedIn',
      hideRole: (title, company) => `Hide ${title} at ${company}`,
      restoreRole: (title, company) => `Unhide ${title} at ${company}`,
    },
    detail: {
      backToJobs: 'Back to Google roles',
      hideListing: 'Hide role',
      restoreListing: 'Unhide role',
      openInGoogleMaps: 'Open campus in Maps',
      markAppliedHide: 'Mark applied & hide',
      applyOn: 'Search / Apply on',
      tracked: 'Tracked',
      jobWorkspace: (title, company) => `${title} at ${company} workspace`,
      confirmApplicationStatus: 'Confirm application status',
      appliedPromptTitle: 'Did you submit this Google application?',
      appliedPromptBody:
        'Confirming logs this role as Applied in your Tracker (counting toward Google’s 3-per-30-day limit) and hides it from the feed.',
      yesApplied: 'Yes, I applied',
      notYet: 'Not yet, keep open',
      roleOverview: 'Role overview',
      requirements: 'Qualifications',
      translatingJob: 'Translating...',
      showOriginalEn: 'Show English',
      showUkrainian: 'Translate to UA',
      translateError: 'Could not translate right now.',
      linkedinHeading: 'LinkedIn contacts',
      linkedinSubtitle: 'Copy a short note and connect on LinkedIn.',
      addPerson: 'Add person',
      contactFullName: 'Contact full name',
      contactFullNamePlaceholder: 'Full name *',
      contactRole: 'Contact role',
      contactRolePlaceholder: 'Role / title *',
      contactLinkedInProfile: 'LinkedIn profile URL',
      contactLinkedInPlaceholder: 'LinkedIn URL (optional)',
      outreachNote: 'Outreach note',
      outreachContextPlaceholder: 'Context (e.g. hiring manager)',
      applicationKitSections: 'Application kit sections',
      selectBaseResumeTrack: 'Select base resume track',
      localKeywordReorderHint: 'Instant local keyword reorder using your base resume',
      aiResumeRefinementInstruction: 'AI resume refinement instruction',
      aiCoverLetterRefinementInstruction: 'AI cover letter refinement instruction',
      newPortalQuestion: 'New portal question',
      portalQuestionPlaceholder: 'Question from application form *',
      answerDraft: 'Answer draft',
      answerDraftPlaceholder: 'Draft your answer...',
      deleteQuestion: (question) => `Delete question ${question}`,
      removeQuestion: (question) => `Remove question: ${question}`,
      noContactsTitle: 'No contacts attached yet',
      noContacts: 'Search Googlers on LinkedIn or add a contact manually.',
      noDescriptionTitle: 'No description saved yet',
      noDescriptionDesc: 'Open Google Careers to review the live requisition before applying.',
      viewOriginalPosting: 'Open Google Careers',
      messaged: 'Messaged',
      copyIntroNote: 'Copy intro note',
      copiedNote: 'Copied note',
      findOnLinkedIn: 'Find on LinkedIn',
      browseCompanyLinkedIn: 'Search Googlers on LinkedIn',
      sampleMessageLabel: 'Personal LinkedIn intro note',
      copyMessage: 'Copy message',
      copiedMessage: 'Copied',
      resetMessage: 'Reset message',
      charsLimit: 'chars',
      saveContact: 'Save contact',
      tabResume: 'Tailored resume',
      tabCoverLetter: 'Cover letter',
      tabQa: 'Common Q&A',
      tabQuestionsToAsk: 'Questions to ask',
      tabFormFill: 'Form fill',
      baseResume: 'Base resume:',
      tailorToJob: 'Quick tailor',
      retailorToJob: 'Re-tailor',
      refineWithAi: 'Refine with AI',
      refiningWithAi: 'Refining...',
      aiPromptPlaceholder: 'Optional instruction (e.g. emphasize onboarding & compliance metrics)...',
      tailorFocus: 'Tailor style',
      syncBase: 'Sync base',
      preview: 'Preview',
      edit: 'Edit',
      tailoredNote: 'Tailored draft · edits stay on this role only',
      baseCopyNote: 'Using base copy · edit freely without changing your 2 base resumes',
      copyText: 'Copy text',
      tone: 'Tone',
      hiringManager: 'Hiring manager (optional)',
      hiringTeamPlaceholder: 'Hiring Team',
      regenerate: 'Regenerate',
      emptyCoverLetterHint: 'Your cover letter draft is empty. Generate a tailored draft in one click.',
      generateDraft: 'Generate draft',
      wordsSaved: 'words · saved locally',
      copyLetter: 'Copy letter',
      downloadTxt: 'Download .txt',
      qaHint: 'Common application & screening Q&A for manual copy-and-paste. Review and edit before submitting.',
      addQuestion: 'Add question',
      emptyQaTitle: 'No Q&A saved yet',
      emptyQaDesc: 'Add custom screening questions or restore the tailored Google HR/PM defaults.',
      restoreDefaultQa: 'Restore defaults',
      askHint: 'Smart questions to ask your interviewer.',
      addAskPlaceholder: 'Add a question to ask the interviewer...',
      emptyAskTitle: 'No interviewer questions yet',
      emptyAskDesc: 'Add your own question or restore the defaults.',
      add: 'Add',
      formFillHint:
        'Common application fields with 1-click copy. Edits here override only this role unless saved as your global default.',
      addField: 'Add field',
      customFieldLabel: 'Custom field label',
      customFieldLabelPlaceholder: 'Field label (e.g. Portfolio, License #, Reference) *',
      customFieldDefaultValue: 'Custom field default value',
      customFieldDefaultPlaceholder: 'Default answer (saved locally)',
      emptyFormFillTitle: 'No form-fill fields yet',
      emptyFormFillDesc: 'Add reusable details like work authorization, LinkedIn URL, or compensation.',
      saveAsDefault: 'Save as default',
      savedAsDefault: 'Default saved',
      resetFallback: 'Reset to fallback',
      sourceJobCustom: 'Role custom',
      sourceSavedDefault: 'Saved default',
      sourceAutoJob: 'Auto from role',
      sourceEmpty: 'Fill in',
      copyField: (label) => `Copy ${label}`,
      saveFieldAsDefault: (label) => `Save ${label} as default`,
      resetFieldToFallback: (label) => `Reset ${label} to fallback`,
      deleteField: (label) => `Delete ${label}`,
    },
    resumes: {
      heading: 'Resumes',
      subtitle: 'HR & People Ops and Project Manager',
      subtitleForTracks: (t1, t2) => `${t1} & ${t2}`,
      savedLocally: 'Saved',
      coverTemplateTab: 'Cover letter',
      formFillTab: 'Form fill',
      formFillHeading: 'Application defaults',
      formFillDesc: 'Saved locally and reused across roles.',
      livePreview: 'Preview',
      split: 'Split',
      edit: 'Edit',
      restoreDefaults: 'Restore defaults?',
      templateHeading: 'Cover letter template',
      templateDesc: 'Used for new role drafts.',
      templateAiPlaceholder:
        'Target Google team & experience (e.g. Google NYC People Ops · onboarding & compliance)...',
      resumeAiPlaceholder: 'Target Google role or skills to highlight...',
      selectBaseDocument: 'Select base document',
      resumeViewMode: 'Resume view mode',
      coverLetterPromptLabel: 'Company name, role info, and experience to generate base cover letter',
      baseResumePromptLabel: 'Prompt to refine base resume',
      availabilityPlaceholder:
        'e.g. Available for hybrid work in Google NYC (Chelsea / Pier 57) or remote collaboration across US and EMEA time zones.',
      resumePreview: (name) => `${name} resume preview`,
      templateAiGenerate: 'Generate base',
      templateAiGenerating: 'Generating...',
      uploadResume: 'Upload resume',
      importingResume: 'Parsing resume...',
      resumeImportHint: 'PDF, DOCX, or TXT · text-based PDFs up to 15 MB',
      resumeImportSuccess: (name) => `Imported ${compactToastSubject(name)}. Check fields.`,
      resumeImportUndo: 'Resume imported',
      resumeImportFailed: 'Could not parse this resume. Try another file.',
      resumeImportUnsupported: 'Choose a PDF, DOCX, or TXT file.',
      resumeImportTooLarge: 'This file is too large. The limit is 15 MB and 80 PDF pages.',
      resumeImportNoText: 'No readable resume text was found. Scanned/image-only PDFs are not supported.',
      greetingDefault: 'Default greeting name',
      openingSentence: 'Opening sentence',
      closingParagraph: 'Closing paragraph',
      extraNote: 'Optional extra note (included in every letter)',
      signOff: 'Sign-off',
      sections: {
        headerContact: 'Header & contact',
        fullName: 'Full name',
        location: 'Location',
        headline: 'Headline',
        phone: 'Phone',
        email: 'Email',
        workAuth: 'Work authorization',
        linkedinUrl: 'LinkedIn URL (optional)',
        links: 'Links',
        addLink: 'Add link',
        emptyLinks: 'No other links listed yet.',
        about: 'About',
        summaryBullets: 'Summary bullets',
        addBullet: 'Add bullet',
        skills: 'Skills',
        addGroup: 'Add group',
        experience: 'Experience',
        addRole: 'Add role',
        remove: 'Remove',
        education: 'Education',
        addEducation: 'Add education',
        extracurricular: 'Extracurricular',
        addActivity: 'Add activity',
        emptyExtracurricular: 'No extracurricular activities listed yet.',
        languages: 'Languages',
        addLanguage: 'Add language',
        emptySummary: 'No summary bullets yet. Add highlights tailored to Google HR or PM roles.',
        emptySkills: 'No skill groups yet. Add tools, systems, or operational skills.',
        emptyExperience: 'No work experience entries yet. Add your first role to populate the resume.',
        emptyBullets: 'No achievement bullets yet for this role.',
        emptyEducation: 'No education entries yet.',
        emptyLanguages: 'No languages listed yet.',
        untitled: 'Untitled',
        roleTitlePlaceholder: 'Role title',
        focusPlaceholder: 'Focus (optional)',
        companyPlaceholder: 'Company',
        datesPlaceholder: 'Dates',
        degreePlaceholder: 'Degree',
        institutionPlaceholder: 'Institution',
        yearPlaceholder: 'Year',
        linkLabelPlaceholder: 'Portfolio',
        linkUrlPlaceholder: 'https://example.com',
        activityRolePlaceholder: 'Activity or role',
        activityOrganizationPlaceholder: 'Organization',
        languagePlaceholder: 'Language',
        levelPlaceholder: 'Level',
        newSkillCategory: 'Category',
        newExperienceRole: 'Role title',
        newExperienceCompany: 'Company',
        newExperienceDates: 'MM/YYYY – Present',
        summaryBulletField: (index) => `Summary bullet ${index}`,
        removeSummaryBullet: (index) => `Remove summary bullet ${index}`,
        skillCategoryField: (index) => `Skill category ${index}`,
        skillsInCategory: (category) => `Skills in ${category}`,
        removeSkillGroup: (category) => `Remove skill group ${category}`,
        removeRole: (role, company) => `Remove role ${role} at ${company}`,
        removeLink: (label) => `Remove ${label || 'link'}`,
        linkLabelField: (index) => `Link ${index} label`,
        linkUrlField: (index) => `Link ${index} URL`,
        roleTitleField: (index) => `Role title ${index}`,
        focusField: (index) => `Focus ${index}`,
        companyField: (index) => `Company ${index}`,
        datesField: (index) => `Dates ${index}`,
        experienceBullet: (company, index) => `${company} bullet ${index}`,
        removeExperienceBullet: (company, index) => `Remove ${company} bullet ${index}`,
        degreeField: (index) => `Degree ${index}`,
        institutionField: (index) => `Institution ${index}`,
        yearField: (index) => `Year ${index}`,
        removeEducation: (index) => `Remove education ${index}`,
        removeActivity: (role, organization) =>
          `Remove ${role || 'activity'}${organization ? ` at ${organization}` : ''}`,
        activityRoleField: (index) => `Activity ${index} role`,
        activityOrganizationField: (index) => `Activity ${index} organization`,
        activityDatesField: (index) => `Activity ${index} dates`,
        activityBullet: (organization, index) =>
          `${organization || 'Activity'} bullet ${index}`,
        languageField: (index) => `Language ${index}`,
        languageLevel: (language) => `${language} level`,
        removeLanguage: (language) => `Remove ${language}`,
      },
    },
    tracker: {
      heading: 'Application tracker',
      subtitle: 'Google NYC & Remote · HR and PM',
      subtitleForTracks: (t1, t2) => `Google NYC & Remote · ${t1} & ${t2}`,
      exportCsv: 'Export CSV',
      total: 'Total',
      searchPlaceholder: 'Search role, location, notes...',
      allStatuses: 'All statuses',
      allTracks: 'All tracks',
      columns: 'Columns',
      resetColumns: 'Use defaults',
      columnPreferencesError: 'Could not save column preferences. Check your browser storage settings.',
      showingOf: 'Showing',
      pickDate: 'Pick date',
      searchApplications: 'Search applications',
      filterByStatus: 'Filter tracker by status',
      filterByTrack: 'Filter tracker by track',
      companyForRole: (role) => `Company for ${role}`,
      roleAtCompany: (company) => `Role at ${company}`,
      openWorkspaceForRole: (role, company) => `Open workspace for ${role} at ${company}`,
      statusForRole: (role, company) => `Status for ${role} at ${company}`,
      dateAppliedForCompany: (company) => `Date applied for ${company}`,
      trackForRole: (role, company) => `Track for ${role} at ${company}`,
      sourceForCompany: (company) => `Source for ${company}`,
      salaryForCompany: (company) => `Salary for ${company}`,
      notesForCompany: (company) => `Notes for ${company}`,
      deleteApplicationForRole: (role, company) => `Delete application for ${role} at ${company}`,
      companyPlaceholder: 'Google',
      rolePlaceholder: 'e.g. People Operations Specialist',
      sourcePlaceholder: 'Google Careers, LinkedIn...',
      salaryPlaceholder: '$110,000–$165,000',
      contactReferral: 'Contact / referral',
      optionalPlaceholder: 'Optional',
      urlPlaceholder: 'https://...',
      notesPlaceholder: 'Next steps, recruiter info...',
      emptyNoneTitle: 'No Google applications logged yet',
      emptyNoneDesc: 'Mark a role as applied from Google Roles or log an application manually.',
      emptyFilteredTitle: 'No matching rows',
      emptyFilteredDesc: 'Clear your filters to see all tracked Google roles.',
      browseJobsBtn: 'Browse Google roles',
      cols: {
        company: 'Company',
        role: 'Role',
        track: 'Track',
        status: 'Status',
        date: 'Date',
        resume: 'Resume',
        source: 'Source',
        salary: 'Salary',
        notes: 'Notes',
        actions: 'Actions',
      },
      addModalTitle: 'Add Google application',
      addModalDesc: 'Log a Google HR or Project Manager application to track status and your 30-day limit.',
      saveRow: 'Save row',
      validationRequired: 'Please enter both company and role.',
    },
    addJob: {
      title: 'Add Google role',
      desc: 'Paste an active Google Careers or LinkedIn posting to prep Common Q&A, tailor your HR or PM resume, and track it.',
      jobTitle: 'Google role title *',
      jobTitlePlaceholder: 'e.g. People Operations Specialist',
      company: 'Company *',
      track: 'Track',
      neighborhood: 'Google NYC campus or Remote',
      workSchedule: 'Work schedule',
      source: 'Source',
      salaryRange: 'Salary range',
      salaryPlaceholder: 'e.g. $115,000–$150,000',
      streetAddress: 'Office / location note',
      addressPlaceholder: 'e.g. 111 8th Ave, New York, NY 10011 or Remote US',
      postingUrl: 'Google Careers / LinkedIn URL',
      summary: 'Summary / pasted description',
      summaryPlaceholder: 'Paste role summary or qualifications...',
      saveListing: 'Save Google role',
      validationRequired: 'Please enter both a role title and company name.',
      quickPasteLabel: 'Quick paste from Google Careers or LinkedIn',
      quickPastePlaceholder:
        'Paste a Google Careers or LinkedIn job page (title, NYC/Remote location, salary, URL, and qualifications) to auto-fill below...',
      autoFillBtn: 'Auto-fill fields',
    },
    formFillFields: {
      'ff-full-name': { label: 'Full legal name', placeholder: 'Full legal name' },
      'ff-email': { label: 'Email address', placeholder: 'you@example.com' },
      'ff-phone': { label: 'Phone number', placeholder: '(555) 000-0000' },
      'ff-street': {
        label: 'Street address',
        placeholder: 'Add your street & apartment (saved locally)',
      },
      'ff-city-state': { label: 'City & State', placeholder: 'New York, NY' },
      'ff-zip': {
        label: 'ZIP / Postal code',
        placeholder: 'Add ZIP code (e.g. 10011)',
      },
      'ff-linkedin': { label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...' },
      'ff-work-auth': {
        label: 'Authorized to work in the U.S.?',
        placeholder: 'Yes / No',
      },
      'ff-visa': {
        label: 'Will you now or in the future require visa sponsorship?',
        placeholder: 'No',
      },
      'ff-education': {
        label: 'Highest level of education',
        placeholder: 'Degree & school',
      },
      'ff-recent-employer': {
        label: 'Current / most recent employer & title',
        placeholder: 'Company — Title',
      },
      'ff-languages': { label: 'Languages spoken', placeholder: 'Languages' },
      'ff-years': {
        label: 'Relevant years of experience',
        placeholder: 'Auto-filled by track if blank',
      },
      'ff-start-date': {
        label: 'Earliest start date / notice period',
        placeholder: 'e.g. Immediate / 2 weeks',
      },
      'ff-salary': {
        label: 'Desired salary / compensation',
        placeholder: 'Auto-uses job range when blank',
      },
      'ff-commute': {
        label: 'Work location readiness (Google NYC / Remote)',
        placeholder: 'Auto-uses job location & schedule',
      },
      'ff-source': {
        label: 'How did you hear about this position?',
        placeholder: 'Auto-uses listing source when blank',
      },
    },
    toasts: {
      hidden: (company) => `Hidden ${compactToastSubject(company)}.`,
      markedApplied: (company) => `Applied ${compactToastSubject(company)}.`,
      loggedApplied: (company) => `Added ${compactToastSubject(company)} to tracker.`,
      removedRow: (company) => `Removed ${compactToastSubject(company)} from tracker.`,
      removedItem: (item) => `Removed ${compactToastSubject(item)}.`,
    },
    grind: {
      heading: 'Daily interview practice',
      subtitle: `${QUESTION_COUNT} Google HR & PM questions and LinkedIn connections.`,
      tabWarmup: 'Interview Warmup',
      tabConnections: 'Connections',
      tabStreak: 'Streak',
      questionsToday: (done, goal) => `${done}/${goal} Q&A`,
      connectionsToday: (done, goal) => `${done}/${goal} connections`,
      warmupSubSession: '5-Question Warmup',
      warmupSubBank: (total) => `All ${total} Q&A`,
      filterInterviewTrack: 'Filter by interview track',
      customPractice: 'Custom practice',
      selectReadAloudVoice: 'Select neural read-aloud voice',
      warmupProgress: 'Warmup progress',
      jumpToQuestion: (index) => `Jump to question ${index}`,
      tapToSpeak: 'Tap to speak',
      clearAnswer: 'Clear',
      backToWarmup: 'Back to 5-question warmup',
      filterQuestionCategory: 'Filter question category',
      hideCompletedQuestions: (count) => `Hide completed (${count})`,
      questionBankCount: (filtered, total) => `${filtered} / ${total} Q&A`,
      completed: 'Completed',
      markComplete: 'Mark complete',
      whyGoogleAsks: 'Why Google asks this:',
      keyTerms: 'Key terms:',
      newSession: 'New set',
      questionOf: (idx, total) => `Question ${idx} of ${total}`,
      listenQuestion: 'Read aloud',
      stopReading: 'Stop audio',
      hintToggle: 'What Google looks for',
      whatGoogleLooksFor: 'Key talking points',
      speakAnswer: 'Speak answer',
      stopRecording: 'Stop mic',
      transcribing: 'Transcribing audio...',
      answerPlaceholder: 'Speak or type your answer...',
      answerLabel: 'Your interview answer',
      judgeWithAi: 'Check with AI',
      judgingWithAi: 'Checking...',
      showModelAnswer: 'Model answer',
      hideModelAnswer: 'Hide answer',
      nextQuestion: 'Next',
      prevQuestion: 'Previous',
      finishSession: 'Finish warmup',
      sessionCompleteTitle: 'Warmup session complete!',
      sessionCompleteDesc: (count) =>
        `You practiced ${count} ${count === 1 ? 'question' : 'questions'} in this session.`,
      startFreshSession: 'Start another 5-question warmup',
      browseAllBank: `Explore all ${QUESTION_COUNT} Q&A`,
      instantInsights: 'Warmup insights',
      wordsCount: 'Words',
      estTime: 'Pace',
      jobTermsUsed: 'Key terms',
      fillerWords: 'Fillers',
      noFillers: 'None detected',
      mostUsedWords: 'Repeated (3+)',
      aiCoachTitle: 'AI Coach verdict',
      strengths: 'What worked well',
      improvements: 'How to make it stronger',
      polishedSample: 'Upgraded spoken phrasing',
      followUpLabel: 'Likely follow-up',
      practiceFollowUp: 'Practice this follow-up',
      searchQuestionsPlaceholder: `Search ${QUESTION_COUNT} HR, PM & conflict Q&A...`,
      allCategories: 'All categories',
      practiceThis: 'Practice',
      practicedBadge: 'Practiced',
      connectionsHeading: 'Connect with Googlers',
      connectionsSubtitle: 'Copy a short note and reach out directly on LinkedIn.',
      introNote: 'Intro note',
      removeContact: (name) => `Remove ${name}`,
      linkedinIntroFor: (name) => `LinkedIn intro note for ${name}`,
      featuredFriendsHeading: 'Google friends',
      discoverMoreHeading: 'Discover more on LinkedIn',
      discoverMoreSubtitle: '',
      addGoogleContact: 'Add someone new',
      contactNamePlaceholder: 'Full name (e.g. Alex Chen)',
      contactRolePlaceholder: 'Team / role (e.g. People Ops · NYC)',
      contactUrlPlaceholder: 'LinkedIn profile URL (optional — auto-searches if blank)',
      openLinkedIn: 'Open on LinkedIn',
      copyIntro: 'Copy note',
      copiedIntro: 'Copied',
      resetNote: 'Reset note',
      customNetworkHeading: 'Your added Google contacts',
      rubricClarity: 'Clarity',
      rubricStructure: 'STAR Structure',
      rubricRole: 'Role Knowledge',
      rubricGoogleyness: 'Googleyness',
      workerRunning: 'Running in background worker...',
      workerLoading: 'Loading the AI model...',
      workerGenerating: 'Generating with AI in the background...',
      workerTranscribing: 'Transcribing speech in the browser...',
    },
  },

  uk: {
    brandName: 'Manhattan Goog',
    brandShort: 'Manhattan Goog',
    dateLocale: 'uk-UA',
    errors: {
      webWorkersUnsupported: 'У цьому браузері не підтримуються Web Workers.',
      browserAiGenerationFailed: 'Не вдалося згенерувати текст за допомогою AI у браузері.',
      browserAiWorkerFailed: 'Помилка фонового AI-процесу браузера.',
      browserAiTimedOut: 'Час очікування відповіді AI у браузері минув.',
      webAudioUnavailable: 'Web Audio API недоступний для локального розпізнавання мовлення.',
      transcriptionTimedOut: 'Час очікування локального розпізнавання мовлення минув.',
      shortAiDraft: 'Чернетка AI надто коротка. Спробуйте ще раз із короткою вказівкою.',
      aiModelInitializationFailed: 'Не вдалося ініціалізувати модель AI у браузері.',
      speechTranscriptionFailed: 'Не вдалося розпізнати мовлення у браузері.',
      aiRefinementFailed: 'Не вдалося вдосконалити текст за допомогою AI.',
      baseResumeRefinementFailed: 'Не вдалося вдосконалити базове резюме.',
      coverTemplateGenerationFailed: 'Не вдалося створити шаблон супровідного листа.',
      transcriptionFailed: 'Не вдалося розпізнати мовлення.',
      answerJudgmentFailed: 'Не вдалося оцінити вашу відповідь зараз.',
    },
    nav: {
      practice: 'Інтерв’ю',
      jobs: 'Ролі',
      resumes: 'Резюме',
      tracker: 'Трекер',
      primarySections: 'Основні розділи',
    },
    actions: {
      addListing: 'Додати роль Google',
      addApplication: 'Додати заявку',
      switchToDark: 'Увімкнути темну тему',
      switchToLight: 'Увімкнути світлу тему',
      switchLanguage: 'Змінити мову',
      accentColor: 'Колір акценту',
      cancel: 'Скасувати',
      save: 'Зберегти',
      confirm: 'Підтвердити',
      reset: 'Скинути',
      undo: 'Повернути',
      delete: 'Видалити',
      copy: 'Копіювати',
      copied: 'Скопійовано',
      downloadPdf: 'Завантажити PDF',
      originalPdf: 'Оригінал PDF',
      installApp: 'Встановити',
      iosInstallTitle: 'Встановити на iPhone / iPad',
      iosInstallDesc: 'Додайте Manhattan Goog на головний екран для щоденної практики інтерв’ю.',
      iosInstallStep1: 'Натисніть кнопку «Поділитися» на панелі Safari.',
      iosInstallStep2: 'Прокрутіть униз і виберіть «На початковий екран».',
      close: 'Закрити',
      offlineBanner: 'Офлайн · Збережені дані',
    },
    tracks: {
      hr: 'HR та People Ops',
      pm: 'Менеджер проєктів',
      eng: 'Інженер ПЗ',
      design: 'Продуктовий дизайнер',
    },
    tracksShort: {
      hr: 'HR',
      pm: 'PM',
      eng: 'ENG',
      design: 'Дизайн',
    },
    trackPicker: {
      ariaLabel: 'Обрати 2 активні напрями',
      tooltip: (t1, t2) => `Активні напрями: ${t1} і ${t2} (оберіть 2)`,
      heading: 'Активні напрями',
      pickOneMore: 'Оберіть ще 1 напрям',
      helper: 'Завжди активні 2 напрями',
      resetDefaults: 'Скинути до HR і PM',
    },
    workModes: {
      'On-site': 'На місці',
      Hybrid: 'Гібридний формат',
      Remote: 'Віддалено',
    },
    statuses: {
      Saved: 'Збережено',
      Applied: 'Подано',
      Screening: 'Скринінг',
      Interviewing: 'Співбесіда',
      Offered: 'Офер',
      Rejected: 'Відмова',
      Withdrawn: 'Скасовано',
    },
    jobSources: {
      'Google Careers': 'Google Careers',
      LinkedIn: 'LinkedIn',
      Referral: 'Рекомендація',
      Direct: 'Напряму',
    },
    connectionStatuses: {
      not_started: 'Ще не писала',
      requested: 'Запит надіслано',
      connected: 'У контактах',
      chatted: 'Поспілкувались',
    },
    interviewCategories: {
      background: 'Про себе та досвід',
      behavioral: 'Поведінкові (STAR)',
      hr_role: 'HR та People Ops',
      pm_role: 'Project / Program Mgmt',
      eng_role: 'Інженерія та системи',
      design_role: 'Дизайн та UX',
      situational: 'Ситуаційні (GCA)',
      googleyness: 'Googleyness та лідерство',
    },
    tones: {
      direct: 'Діловий',
      warm: 'Теплий',
      executive: 'Впевнений',
    },
    resumeStyles: {
      balanced: 'Баланс',
      impact: 'Результати',
      keywords: 'ATS-слова',
      concise: 'Стисло',
    },
    quota: {
      title: 'Ліміт Google: 3 заявки за 30 днів',
      usedOfLimit: (used, limit) => `${used} / ${limit} використано за 30 днів`,
      remainingSlots: (remaining) =>
        remaining === 1 ? 'Залишився 1 слот' : `Залишилось ${remaining} слоти`,
      limitReached: 'Місячний ліміт (3 ролі) досягнуто',
      nextUnlock: (dateIso) => `Наступний слот відкриється ${dateIso}`,
      helperNote: 'Google дозволяє до 3 заявок протягом будь-яких 30 днів. Обирайте найсильніші збіги.',
      applyLimitWarning: (dateIso) =>
        dateIso
          ? `Увага: Ви вже зафіксували 3 заявки в Google за останні 30 днів. Наступний слот відкриється ${dateIso}.`
          : 'Увага: Ви вже зафіксували 3 заявки в Google за останні 30 днів.',
    },
    jobs: {
      heading: 'Ролі Google',
      subtitle: 'Нью-Йорк і віддалено · HR та менеджер проєктів',
      subtitleForTracks: (t1, t2) => `Нью-Йорк і віддалено · ${t1} і ${t2}`,
      visible: 'активних',
      hidden: 'прихованих',
      all: 'Усі',
      locationAll: 'Усі',
      locationNyc: 'Google Нью-Йорк',
      locationRemote: 'Віддалено',
      searchPlaceholder: 'Пошук ролей, команд, навичок...',
      filterByCareerTrack: 'Фільтр за напрямом кар’єри',
      filterByLocation: 'Фільтр за локацією',
      filterBySource: 'Фільтр за джерелом вакансії',
      switchLayoutView: 'Змінити вигляд',
      interactiveMap: 'Інтерактивна мапа кампусів Google у Нью-Йорку',
      allSources: 'Усі джерела',
      showHidden: 'Показати приховані',
      cards: 'Картки',
      split: 'Поряд',
      map: 'Карта',
      emptyTitle: 'Відповідних ролей Google не знайдено',
      emptyFiltered: 'Спробуйте очистити пошук або змінити фільтр напряму чи локації.',
      emptyAllHidden: 'Усі поточні ролі приховано. Покажіть приховані або додайте нову.',
      emptyNoneTitle: 'Ролей Google ще немає',
      emptyNoneDesc: 'Вставте активне оголошення з Google Careers або LinkedIn.',
      mapEmptyTitle: 'Немає офісних точок NYC для цього фільтра',
      mapEmptyDesc: 'Оберіть Google NYC або NYC + Remote, щоб побачити кампуси в Мангеттені.',
      resetFilters: 'Скинути фільтри',
      peopleAt: 'Люди в',
      openAndTailor: 'Відкрити й підготуватись',
      continueDraft: 'Продовжити підготовку',
      hide: 'Сховати',
      restore: 'Показати',
      hiddenBadge: 'Приховано',
      pinsInManhattan: 'ролей в офісах Google NYC',
      pinInManhattan: 'роль в офісі Google NYC',
      remoteRolesNote: (count) => `Також відповідає Remote-ролей: ${count}`,
      openJobWorkspace: 'Відкрити роль',
      mapLegend: 'Кампуси Google NYC',
      liveBoardsLabel: 'Google Careers:',
      linkedinPeersTitle: (track, location) =>
        track === 'hr'
          ? `Google HR та People Ops (${location})`
          : track === 'pm'
            ? `Менеджери програм і проєктів Google (${location})`
            : track === 'eng'
              ? `Інженери ПЗ Google (${location})`
              : `Продуктові та UX-дизайнери Google (${location})`,
      linkedinPeersSubtitle: 'Пошук колег у LinkedIn',
      linkedinRecruitersTitle: (company, track) => `Рекрутери · ${track} · ${company}`,
      linkedinRecruitersSubtitle: 'Пошук команди рекрутингу в LinkedIn',
      hideRole: (title, company) => `Сховати ${title} у ${company}`,
      restoreRole: (title, company) => `Показати ${title} у ${company}`,
    },
    detail: {
      backToJobs: 'Назад до ролей Google',
      hideListing: 'Сховати роль',
      restoreListing: 'Показати роль',
      openInGoogleMaps: 'Відкрити кампус на карті',
      markAppliedHide: 'Подано і сховати',
      applyOn: 'Пошук / Подача на',
      tracked: 'У трекері',
      jobWorkspace: (title, company) => `Робочий простір для ролі ${title} у ${company}`,
      confirmApplicationStatus: 'Підтвердження статусу заявки',
      appliedPromptTitle: 'Ви вже надіслали заявку в Google?',
      appliedPromptBody:
        'Підтвердження додасть роль як «Подано» у трекер (врахує у ліміті 3/30 днів) та приховає зі стрічки.',
      yesApplied: 'Так, подано',
      notYet: 'Ще ні, залишити',
      roleOverview: 'Огляд ролі',
      requirements: 'Вимоги',
      translatingJob: 'Перекладаємо...',
      showOriginalEn: 'Оригінал (EN)',
      showUkrainian: 'Переклад (UA)',
      translateError: 'Не вдалося перекласти опис.',
      linkedinHeading: 'Контакти у LinkedIn',
      linkedinSubtitle: 'Скопіюйте привітання та напишіть у LinkedIn.',
      addPerson: 'Додати контакт',
      contactFullName: 'Повне ім’я контакту',
      contactFullNamePlaceholder: 'Ім’я та прізвище *',
      contactRole: 'Посада контакту',
      contactRolePlaceholder: 'Посада / роль *',
      contactLinkedInProfile: 'Профіль LinkedIn',
      contactLinkedInPlaceholder: 'Посилання LinkedIn (необов’язково)',
      outreachNote: 'Нотатка для звернення',
      outreachContextPlaceholder: 'Контекст (напр., менеджер з найму)',
      applicationKitSections: 'Розділи набору заявки',
      selectBaseResumeTrack: 'Обрати напрям базового резюме',
      localKeywordReorderHint: 'Миттєво впорядкувати ключові слова за базовим резюме локально',
      aiResumeRefinementInstruction: 'Вказівка для AI щодо вдосконалення резюме',
      aiCoverLetterRefinementInstruction: 'Вказівка для AI щодо вдосконалення супровідного листа',
      newPortalQuestion: 'Нове питання з анкети',
      portalQuestionPlaceholder: 'Питання з форми заявки *',
      answerDraft: 'Чернетка відповіді',
      answerDraftPlaceholder: 'Напишіть чернетку відповіді...',
      deleteQuestion: (question) => `Видалити питання ${question}`,
      removeQuestion: (question) => `Видалити питання: ${question}`,
      noContactsTitle: 'Контактів ще немає',
      noContacts: 'Знайдіть співробітників Google у LinkedIn або додайте вручну.',
      noDescriptionTitle: 'Опис ролі ще не додано',
      noDescriptionDesc: 'Відкрийте Google Careers, щоб переглянути актуальні вимоги.',
      viewOriginalPosting: 'Відкрити Google Careers',
      messaged: 'Написано',
      copyIntroNote: 'Копіювати привітання',
      copiedNote: 'Скопійовано',
      findOnLinkedIn: 'Знайти в LinkedIn',
      browseCompanyLinkedIn: 'Пошук співробітників Google',
      sampleMessageLabel: 'Особисте привітання для LinkedIn',
      copyMessage: 'Копіювати',
      copiedMessage: 'Скопійовано',
      resetMessage: 'Скинути',
      charsLimit: 'симв.',
      saveContact: 'Зберегти контакт',
      tabResume: 'Адаптована версія',
      tabCoverLetter: 'Супровідний лист',
      tabQa: 'Типові питання',
      tabQuestionsToAsk: 'Що запитати',
      tabFormFill: 'Поля анкети',
      baseResume: 'Базове резюме:',
      tailorToJob: 'Швидка адаптація',
      retailorToJob: 'Переадаптувати',
      refineWithAi: 'Покращити з AI',
      refiningWithAi: 'Покращую...',
      aiPromptPlaceholder: 'Побажання для AI (напр., підкреслити онбординг та комплаєнс)...',
      tailorFocus: 'Стиль адаптації',
      syncBase: 'Скинути до бази',
      preview: 'Перегляд',
      edit: 'Редагувати',
      tailoredNote: 'Адаптована чернетка · зміни лише для цієї ролі',
      baseCopyNote: 'Базова копія · редагуйте вільно без змін у 2 базових резюме',
      copyText: 'Копіювати текст',
      tone: 'Тон',
      hiringManager: 'Менеджер з найму (необов’язково)',
      hiringTeamPlaceholder: 'Команда з найму',
      regenerate: 'Перегенерувати',
      emptyCoverLetterHint: 'Чернетка листа порожня. Згенеруйте адаптований варіант в один клік.',
      generateDraft: 'Згенерувати чернетку',
      wordsSaved: 'слів · збережено локально',
      copyLetter: 'Копіювати лист',
      downloadTxt: 'Завантажити .txt',
      qaHint: 'Типові питання для анкет та скринінгу. Перегляньте та відредагуйте перед копіюванням.',
      addQuestion: 'Додати питання',
      emptyQaTitle: 'Питань ще немає',
      emptyQaDesc: 'Додайте власне питання або відновіть готові відповіді Google HR/PM.',
      restoreDefaultQa: 'Відновити базові',
      askHint: 'Сильні питання для інтерв’юера.',
      addAskPlaceholder: 'Додати питання до інтерв’юера...',
      emptyAskTitle: 'Питань до інтерв’юера ще немає',
      emptyAskDesc: 'Додайте власне питання або відновіть базові.',
      add: 'Додати',
      formFillHint:
        'Типові поля анкет для копіювання в 1 клік. Зміни тут діють лише для цієї ролі, або збережіть як базові.',
      addField: 'Додати поле',
      customFieldLabel: 'Назва користувацького поля',
      customFieldLabelPlaceholder: 'Назва поля (напр., портфоліо, ліцензія, рекомендація) *',
      customFieldDefaultValue: 'Значення поля за замовчуванням',
      customFieldDefaultPlaceholder: 'Відповідь за замовчуванням (зберігається локально)',
      emptyFormFillTitle: 'Полів ще немає',
      emptyFormFillDesc: 'Додайте дані, які часто запитують в анкетах (LinkedIn, дозвіл на роботу, зарплата).',
      saveAsDefault: 'Зберегти як базове',
      savedAsDefault: 'Збережено',
      resetFallback: 'Повернути базове',
      sourceJobCustom: 'Для ролі',
      sourceSavedDefault: 'Базове',
      sourceAutoJob: 'Авто з ролі',
      sourceEmpty: 'Заповнити',
      copyField: (label) => `Копіювати ${label}`,
      saveFieldAsDefault: (label) => `Зберегти ${label} як базове`,
      resetFieldToFallback: (label) => `Відновити базове значення для ${label}`,
      deleteField: (label) => `Видалити ${label}`,
    },
    resumes: {
      heading: 'Резюме',
      subtitle: 'HR та Project Manager',
      subtitleForTracks: (t1, t2) => `${t1} і ${t2}`,
      savedLocally: 'Збережено',
      coverTemplateTab: 'Шаблон листа',
      formFillTab: 'Поля анкети',
      formFillHeading: 'Базові поля анкети',
      formFillDesc: 'Зберігається локально для всіх ролей.',
      livePreview: 'Перегляд',
      split: 'Поряд',
      edit: 'Редагувати',
      restoreDefaults: 'Відновити оригінал?',
      templateHeading: 'Шаблон листа',
      templateDesc: 'Для нових чернеток.',
      templateAiPlaceholder: 'Команда Google та досвід (напр., Google NYC People Ops · комплаєнс)...',
      resumeAiPlaceholder: 'Цільова роль Google або досягнення для підсилення цього базового резюме...',
      selectBaseDocument: 'Обрати базовий документ',
      resumeViewMode: 'Режим перегляду резюме',
      coverLetterPromptLabel: 'Назва компанії, посада й досвід для базового супровідного листа',
      baseResumePromptLabel: 'Вказівка для вдосконалення базового резюме',
      availabilityPlaceholder:
        'Напр., готова працювати в офісі Google NYC (Chelsea / Pier 57) або віддалено зі США та EMEA.',
      resumePreview: (name) => `Попередній перегляд резюме: ${name}`,
      templateAiGenerate: 'Згенерувати базу',
      templateAiGenerating: 'Генерація...',
      uploadResume: 'Завантажити резюме',
      importingResume: 'Аналіз резюме...',
      resumeImportHint: 'PDF, DOCX або TXT · текстові PDF до 15 МБ',
      resumeImportSuccess: (name) => `Імпортовано ${compactToastSubject(name)}. Перевірте поля.`,
      resumeImportUndo: 'Резюме імпортовано',
      resumeImportFailed: 'Не вдалося розпізнати резюме. Спробуйте інший файл.',
      resumeImportUnsupported: 'Оберіть файл PDF, DOCX або TXT.',
      resumeImportTooLarge: 'Файл завеликий. Максимум — 15 МБ і 80 сторінок PDF.',
      resumeImportNoText: 'Не знайдено текст резюме. PDF зі сканованим зображенням не підтримується.',
      greetingDefault: 'Привітання за замовчуванням',
      openingSentence: 'Вступне речення',
      closingParagraph: 'Заключний абзац',
      extraNote: 'Додаткова примітка (додається до кожного листа)',
      signOff: 'Підпис',
      sections: {
        headerContact: 'Заголовок і контакти',
        fullName: 'Повне ім’я',
        location: 'Локація',
        headline: 'Заголовок профілю',
        phone: 'Телефон',
        email: 'Електронна пошта',
        workAuth: 'Дозвіл на роботу',
        linkedinUrl: 'Посилання LinkedIn (необов’язково)',
        links: 'Посилання',
        addLink: 'Додати посилання',
        emptyLinks: 'Інших посилань ще немає.',
        about: 'Про мене',
        summaryBullets: 'Ключові пункти',
        addBullet: 'Додати пункт',
        skills: 'Навички',
        addGroup: 'Додати групу',
        experience: 'Досвід роботи',
        addRole: 'Додати посаду',
        remove: 'Видалити',
        education: 'Освіта',
        addEducation: 'Додати освіту',
        extracurricular: 'Позанавчальна діяльність',
        addActivity: 'Додати діяльність',
        emptyExtracurricular: 'Позанавчальну діяльність ще не додано.',
        languages: 'Мови',
        addLanguage: 'Додати мову',
        emptySummary: 'Ключових пунктів ще немає.',
        emptySkills: 'Груп навичок ще немає.',
        emptyExperience: 'Досвіду роботи ще немає.',
        emptyBullets: 'Для цієї посади ще немає пунктів.',
        emptyEducation: 'Записів про освіту ще немає.',
        emptyLanguages: 'Мови ще не додано.',
        untitled: 'Без назви',
        roleTitlePlaceholder: 'Назва посади',
        focusPlaceholder: 'Фокус (необов’язково)',
        companyPlaceholder: 'Компанія',
        datesPlaceholder: 'Дати',
        degreePlaceholder: 'Ступінь',
        institutionPlaceholder: 'Заклад освіти',
        yearPlaceholder: 'Рік',
        linkLabelPlaceholder: 'Портфоліо',
        linkUrlPlaceholder: 'https://example.com',
        activityRolePlaceholder: 'Діяльність або роль',
        activityOrganizationPlaceholder: 'Організація',
        languagePlaceholder: 'Мова',
        levelPlaceholder: 'Рівень',
        newSkillCategory: 'Категорія',
        newExperienceRole: 'Назва посади',
        newExperienceCompany: 'Компанія',
        newExperienceDates: 'ММ/РРРР – дотепер',
        summaryBulletField: (index) => `Пункт резюме ${index}`,
        removeSummaryBullet: (index) => `Видалити пункт резюме ${index}`,
        skillCategoryField: (index) => `Категорія навичок ${index}`,
        skillsInCategory: (category) => `Навички в категорії ${category}`,
        removeSkillGroup: (category) => `Видалити групу навичок ${category}`,
        removeRole: (role, company) => `Видалити посаду ${role} у ${company}`,
        removeLink: (label) => `Видалити ${label || 'посилання'}`,
        linkLabelField: (index) => `Назва посилання ${index}`,
        linkUrlField: (index) => `URL посилання ${index}`,
        roleTitleField: (index) => `Назва посади ${index}`,
        focusField: (index) => `Фокус ${index}`,
        companyField: (index) => `Компанія ${index}`,
        datesField: (index) => `Дати ${index}`,
        experienceBullet: (company, index) => `${company}, пункт ${index}`,
        removeExperienceBullet: (company, index) => `Видалити пункт ${index} для ${company}`,
        degreeField: (index) => `Ступінь ${index}`,
        institutionField: (index) => `Заклад освіти ${index}`,
        yearField: (index) => `Рік ${index}`,
        removeEducation: (index) => `Видалити запис про освіту ${index}`,
        removeActivity: (role, organization) =>
          `Видалити ${role || 'діяльність'}${organization ? ` в ${organization}` : ''}`,
        activityRoleField: (index) => `Роль у діяльності ${index}`,
        activityOrganizationField: (index) => `Організація діяльності ${index}`,
        activityDatesField: (index) => `Дати діяльності ${index}`,
        activityBullet: (organization, index) =>
          `${organization || 'Діяльність'}, пункт ${index}`,
        languageField: (index) => `Мова ${index}`,
        languageLevel: (language) => `Рівень володіння мовою ${language}`,
        removeLanguage: (language) => `Видалити мову ${language}`,
      },
    },
    tracker: {
      heading: 'Трекер заявок',
      subtitle: 'Google NYC та Remote · HR і PM',
      subtitleForTracks: (t1, t2) => `Google NYC та Remote · ${t1} і ${t2}`,
      exportCsv: 'Експорт CSV',
      total: 'Усього',
      searchPlaceholder: 'Пошук посади, локації, нотаток...',
      allStatuses: 'Усі статуси',
      allTracks: 'Усі напрями',
      columns: 'Стовпці',
      resetColumns: 'За замовчуванням',
      columnPreferencesError: 'Не вдалося зберегти налаштування стовпців. Перевірте сховище браузера.',
      showingOf: 'Показано',
      pickDate: 'Обрати дату',
      searchApplications: 'Пошук заявок',
      filterByStatus: 'Фільтр трекера за статусом',
      filterByTrack: 'Фільтр трекера за напрямом',
      companyForRole: (role) => `Компанія для посади ${role}`,
      roleAtCompany: (company) => `Посада в компанії ${company}`,
      openWorkspaceForRole: (role, company) => `Відкрити робочий простір для ${role} у ${company}`,
      statusForRole: (role, company) => `Статус ${role} у компанії ${company}`,
      dateAppliedForCompany: (company) => `Дата подання заявки до ${company}`,
      trackForRole: (role, company) => `Напрям ${role} у компанії ${company}`,
      sourceForCompany: (company) => `Джерело вакансії ${company}`,
      salaryForCompany: (company) => `Зарплата для ${company}`,
      notesForCompany: (company) => `Нотатки для ${company}`,
      deleteApplicationForRole: (role, company) => `Видалити заявку ${role} у компанії ${company}`,
      companyPlaceholder: 'Google',
      rolePlaceholder: 'напр., People Operations Specialist',
      sourcePlaceholder: 'Google Careers, LinkedIn...',
      salaryPlaceholder: '$110,000–$165,000',
      contactReferral: 'Контакт / рекомендація',
      optionalPlaceholder: 'Необов’язково',
      urlPlaceholder: 'https://...',
      notesPlaceholder: 'Наступні кроки, контакт рекрутера...',
      emptyNoneTitle: 'Заявок Google ще немає',
      emptyNoneDesc: 'Позначте роль як подану на вкладці «Ролі Google» або додайте рядок вручну.',
      emptyFilteredTitle: 'Збігів не знайдено',
      emptyFilteredDesc: 'Скиньте фільтри, щоб побачити всі відстежувані ролі.',
      browseJobsBtn: 'Переглянути ролі Google',
      cols: {
        company: 'Компанія',
        role: 'Посада',
        track: 'Напрям',
        status: 'Статус',
        date: 'Дата',
        resume: 'Резюме',
        source: 'Джерело',
        salary: 'Зарплата',
        notes: 'Нотатки',
        actions: 'Дії',
      },
      addModalTitle: 'Додати заявку Google',
      addModalDesc: 'Додайте позицію Google HR або PM для відстеження статусу та ліміту 3/30 днів.',
      saveRow: 'Зберегти рядок',
      validationRequired: 'Введіть назву компанії та посаду.',
    },
    addJob: {
      title: 'Додати роль Google',
      desc: 'Вставте актуальну вакансію з Google Careers або LinkedIn, щоб підготувати питання й резюме.',
      jobTitle: 'Назва посади Google *',
      jobTitlePlaceholder: 'Напр., People Operations Specialist',
      company: 'Компанія *',
      track: 'Напрям',
      neighborhood: 'Кампус Google NYC або Remote',
      workSchedule: 'Формат роботи',
      source: 'Джерело',
      salaryRange: 'Зарплата',
      salaryPlaceholder: 'Напр., $115,000–$150,000',
      streetAddress: 'Офіс / локація',
      addressPlaceholder: 'Напр., 111 8th Ave, New York, NY 10011 або Remote US',
      postingUrl: 'Посилання Google Careers / LinkedIn',
      summary: 'Опис або нотатки',
      summaryPlaceholder: 'Вставте опис посади або вимоги...',
      saveListing: 'Зберегти роль Google',
      validationRequired: 'Введіть назву посади та компанію.',
      quickPasteLabel: 'Швидка вставка з Google Careers або LinkedIn',
      quickPastePlaceholder:
        'Скопіюйте вакансію з Google Careers чи LinkedIn (назва, NYC/Remote, зарплата, посилання, вимоги) і вставте сюди...',
      autoFillBtn: 'Автозаповнити',
    },
    formFillFields: {
      'ff-full-name': { label: 'Повне офіційне ім’я', placeholder: 'Повне офіційне ім’я' },
      'ff-email': { label: 'Електронна пошта', placeholder: 'you@example.com' },
      'ff-phone': { label: 'Номер телефону', placeholder: '(555) 000-0000' },
      'ff-street': {
        label: 'Адреса',
        placeholder: 'Вкажіть вулицю та номер квартири (зберігається локально)',
      },
      'ff-city-state': { label: 'Місто та штат', placeholder: 'New York, NY' },
      'ff-zip': {
        label: 'Поштовий індекс',
        placeholder: 'Вкажіть ZIP-код (напр., 10011)',
      },
      'ff-linkedin': { label: 'Посилання LinkedIn', placeholder: 'https://linkedin.com/in/...' },
      'ff-work-auth': {
        label: 'Маєте дозвіл на роботу у США?',
        placeholder: 'Так / Ні',
      },
      'ff-visa': {
        label: 'Чи знадобиться вам візове спонсорство зараз або в майбутньому?',
        placeholder: 'Ні',
      },
      'ff-education': {
        label: 'Найвищий рівень освіти',
        placeholder: 'Ступінь та заклад освіти',
      },
      'ff-recent-employer': {
        label: 'Поточний / останній роботодавець і посада',
        placeholder: 'Компанія — посада',
      },
      'ff-languages': { label: 'Мови', placeholder: 'Мови' },
      'ff-years': {
        label: 'Роки відповідного досвіду',
        placeholder: 'Автозаповнення за напрямом, якщо поле порожнє',
      },
      'ff-start-date': {
        label: 'Найраніша дата початку / термін попередження',
        placeholder: 'Напр., негайно / за 2 тижні',
      },
      'ff-salary': {
        label: 'Бажана зарплата / винагорода',
        placeholder: 'Буде використано діапазон зарплати вакансії, якщо поле порожнє',
      },
      'ff-commute': {
        label: 'Готовність до локації (Google NYC / віддалено)',
        placeholder: 'Буде використано локацію та формат роботи вакансії',
      },
      'ff-source': {
        label: 'Звідки ви дізналися про цю вакансію?',
        placeholder: 'Буде використано джерело вакансії, якщо поле порожнє',
      },
    },
    toasts: {
      hidden: (company) => `${compactToastSubject(company)} приховано.`,
      markedApplied: (company) => `Заявку ${compactToastSubject(company)} подано.`,
      loggedApplied: (company) => `${compactToastSubject(company)} додано до трекера.`,
      removedRow: (company) => `${compactToastSubject(company)} видалено з трекера.`,
      removedItem: (item) => `${compactToastSubject(item)} видалено.`,
    },
    grind: {
      heading: 'Щоденна практика інтерв’ю',
      subtitle: `${QUESTION_COUNT} питань Google HR і PM та контакти LinkedIn.`,
      tabWarmup: 'Розминка до інтерв’ю',
      tabConnections: 'Контакти',
      tabStreak: 'Серія',
      questionsToday: (done, goal) => `${done}/${goal} питань`,
      connectionsToday: (done, goal) => `${done}/${goal} контактів`,
      warmupSubSession: '5 питань',
      warmupSubBank: (total) => `Банк питань (${total})`,
      filterInterviewTrack: 'Фільтр за напрямом інтерв’ю',
      customPractice: 'Власна практика',
      selectReadAloudVoice: 'Оберіть голос для озвучення',
      warmupProgress: 'Прогрес розминки',
      jumpToQuestion: (index) => `Перейти до питання ${index}`,
      tapToSpeak: 'Натисніть, щоб говорити',
      clearAnswer: 'Очистити',
      backToWarmup: 'Повернутися до розминки з 5 питань',
      filterQuestionCategory: 'Фільтр категорії питань',
      hideCompletedQuestions: (count) => `Сховати завершені (${count})`,
      questionBankCount: (filtered, total) => `${filtered} / ${total} запитань`,
      completed: 'Завершено',
      markComplete: 'Позначити завершеним',
      whyGoogleAsks: 'Чому Google запитує про це:',
      keyTerms: 'Ключові терміни:',
      newSession: 'Новий набір',
      questionOf: (idx, total) => `Питання ${idx} із ${total}`,
      listenQuestion: 'Озвучити',
      stopReading: 'Зупинити',
      hintToggle: 'Що шукає Google',
      whatGoogleLooksFor: 'Ключові акценти',
      speakAnswer: 'Говорити відповідь',
      stopRecording: 'Зупинити',
      transcribing: 'Розпізнаємо голос...',
      answerPlaceholder: 'Говоріть або введіть відповідь...',
      answerLabel: 'Ваша відповідь на інтерв’ю',
      judgeWithAi: 'Перевірити з AI',
      judgingWithAi: 'Перевіряємо...',
      showModelAnswer: 'Зразок відповіді',
      hideModelAnswer: 'Сховати зразок',
      nextQuestion: 'Наступне',
      prevQuestion: 'Попереднє',
      finishSession: 'Завершити',
      sessionCompleteTitle: 'Сесію завершено!',
      sessionCompleteDesc: (count) => `Ви пропрацювали ${count} питань у цій сесії.`,
      startFreshSession: 'Нова сесія (5 питань)',
      browseAllBank: `Усі ${QUESTION_COUNT} питань`,
      instantInsights: 'Аналіз відповіді',
      wordsCount: 'Слів',
      estTime: 'Темп',
      jobTermsUsed: 'Ключові терміни',
      fillerWords: 'Паразити',
      noFillers: 'Не виявлено',
      mostUsedWords: 'Повтори (3+)',
      aiCoachTitle: 'Оцінка AI-коуча',
      strengths: 'Сильні сторони',
      improvements: 'Як підсилити',
      polishedSample: 'Покращене формулювання',
      followUpLabel: 'Ймовірне уточнення',
      practiceFollowUp: 'Потренувати уточнення',
      searchQuestionsPlaceholder: `Пошук серед ${QUESTION_COUNT} питань...`,
      allCategories: 'Усі категорії',
      practiceThis: 'Тренувати',
      practicedBadge: 'Пройдено',
      connectionsHeading: 'Контакти в Google',
      connectionsSubtitle: 'Скопіюйте привітання та напишіть у LinkedIn.',
      introNote: 'Привітальне повідомлення',
      removeContact: (name) => `Видалити контакт ${name}`,
      linkedinIntroFor: (name) => `Привітання LinkedIn для ${name}`,
      featuredFriendsHeading: 'Друзі з Google',
      discoverMoreHeading: 'Більше у LinkedIn',
      discoverMoreSubtitle: '',
      addGoogleContact: 'Додати новий контакт',
      contactNamePlaceholder: 'Ім’я та прізвище (напр. Alex Chen)',
      contactRolePlaceholder: 'Команда / роль (напр. People Ops · NYC)',
      contactUrlPlaceholder: 'Посилання LinkedIn (необов’язково — автопошук, якщо порожньо)',
      openLinkedIn: 'Відкрити в LinkedIn',
      copyIntro: 'Копіювати текст',
      copiedIntro: 'Скопійовано',
      resetNote: 'Скинути текст',
      customNetworkHeading: 'Ваші додані контакти Google',
      rubricClarity: 'Чіткість',
      rubricStructure: 'Структура STAR',
      rubricRole: 'Знання ролі',
      rubricGoogleyness: 'Googleyness',
      workerRunning: 'Працює у фоновому процесі...',
      workerLoading: 'Завантаження моделі AI...',
      workerGenerating: 'AI генерує відповідь у фоновому режимі...',
      workerTranscribing: 'Розпізнаємо мовлення у браузері...',
    },
  },
};

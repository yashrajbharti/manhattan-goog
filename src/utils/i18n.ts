import type {
  ApplicationStatus,
  ConnectionStatus,
  CoverLetterTone,
  InterviewCategory,
  JobTrack,
  ResumeTailorStyle,
} from '../types';
import { INTERVIEW_QUESTIONS } from '../data/interviewQuestions';

const QUESTION_COUNT = INTERVIEW_QUESTIONS.length;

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
  nav: {
    practice: string;
    jobs: string;
    resumes: string;
    tracker: string;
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
  statuses: Record<ApplicationStatus, string>;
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
    visible: string;
    hidden: string;
    all: string;
    locationAll: string;
    locationNyc: string;
    locationRemote: string;
    searchPlaceholder: string;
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
  };
  detail: {
    backToJobs: string;
    hideListing: string;
    restoreListing: string;
    openInGoogleMaps: string;
    markAppliedHide: string;
    applyOn: string;
    tracked: string;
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
    emptyFormFillTitle: string;
    emptyFormFillDesc: string;
    saveAsDefault: string;
    savedAsDefault: string;
    resetFallback: string;
    sourceJobCustom: string;
    sourceSavedDefault: string;
    sourceAutoJob: string;
    sourceEmpty: string;
  };
  resumes: {
    heading: string;
    subtitle: string;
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
    templateAiGenerate: string;
    templateAiGenerating: string;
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
      languages: string;
      addLanguage: string;
      emptySummary: string;
      emptySkills: string;
      emptyExperience: string;
      emptyBullets: string;
      emptyEducation: string;
      emptyLanguages: string;
    };
  };
  tracker: {
    heading: string;
    subtitle: string;
    exportCsv: string;
    total: string;
    searchPlaceholder: string;
    allStatuses: string;
    allTracks: string;
    showingOf: string;
    pickDate: string;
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
    company: string;
    track: string;
    neighborhood: string;
    workSchedule: string;
    source: string;
    salaryRange: string;
    streetAddress: string;
    postingUrl: string;
    summary: string;
    saveListing: string;
    validationRequired: string;
    quickPasteLabel: string;
    quickPastePlaceholder: string;
    autoFillBtn: string;
  };
  toasts: {
    hidden: (company: string) => string;
    markedApplied: (company: string) => string;
    loggedApplied: (company: string) => string;
    removedRow: (company: string) => string;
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
  };
}

export const TRANSLATIONS: Record<AppLanguage, Dictionary> = {
  en: {
    brandName: 'Manhattan Goog',
    brandShort: 'Manhattan Goog',
    nav: {
      practice: 'Interview',
      jobs: 'Roles',
      resumes: 'Resumes',
      tracker: 'Tracker',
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
      offlineBanner: 'Offline mode · Using saved data',
    },
    tracks: {
      hr: 'HR & People Ops',
      pm: 'Project Manager',
    },
    tracksShort: {
      hr: 'HR',
      pm: 'PM',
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
      visible: 'visible',
      hidden: 'hidden',
      all: 'All',
      locationAll: 'NYC + Remote',
      locationNyc: 'Google NYC',
      locationRemote: 'Remote',
      searchPlaceholder: 'Search Google HR, People Ops, PM, remote...',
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
    },
    detail: {
      backToJobs: 'Back to Google roles',
      hideListing: 'Hide role',
      restoreListing: 'Unhide role',
      openInGoogleMaps: 'Open campus in Maps',
      markAppliedHide: 'Mark applied & hide',
      applyOn: 'Search / Apply on',
      tracked: 'Tracked',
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
      emptyFormFillTitle: 'No form-fill fields yet',
      emptyFormFillDesc: 'Add reusable details like work authorization, LinkedIn URL, or compensation.',
      saveAsDefault: 'Save as default',
      savedAsDefault: 'Default saved',
      resetFallback: 'Reset to fallback',
      sourceJobCustom: 'Role custom',
      sourceSavedDefault: 'Saved default',
      sourceAutoJob: 'Auto from role',
      sourceEmpty: 'Fill in',
    },
    resumes: {
      heading: 'Resumes',
      subtitle: 'HR & People Ops and Project Manager',
      savedLocally: 'Saved locally',
      coverTemplateTab: 'Cover letter template',
      formFillTab: 'Form fill profile',
      formFillHeading: 'Application defaults',
      formFillDesc: 'Saved locally and reused across roles.',
      livePreview: 'Live preview',
      split: 'Split',
      edit: 'Edit',
      restoreDefaults: 'Restore defaults?',
      templateHeading: 'Cover letter template',
      templateDesc: 'Used for new role drafts.',
      templateAiPlaceholder:
        'Target Google team & experience (e.g. Google NYC People Ops · onboarding & compliance)...',
      resumeAiPlaceholder: 'Target Google role or skills to highlight...',
      templateAiGenerate: 'Generate base',
      templateAiGenerating: 'Generating...',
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
        languages: 'Languages',
        addLanguage: 'Add language',
        emptySummary: 'No summary bullets yet. Add highlights tailored to Google HR or PM roles.',
        emptySkills: 'No skill groups yet. Add tools, systems, or operational skills.',
        emptyExperience: 'No work experience entries yet. Add your first role to populate the resume.',
        emptyBullets: 'No achievement bullets yet for this role.',
        emptyEducation: 'No education entries yet.',
        emptyLanguages: 'No languages listed yet.',
      },
    },
    tracker: {
      heading: 'Application tracker',
      subtitle: 'Google NYC & Remote · HR and PM',
      exportCsv: 'Export CSV',
      total: 'Total',
      searchPlaceholder: 'Search role, location, notes...',
      allStatuses: 'All statuses',
      allTracks: 'All tracks',
      showingOf: 'Showing',
      pickDate: 'Pick date',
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
      company: 'Company *',
      track: 'Track',
      neighborhood: 'Google NYC campus or Remote',
      workSchedule: 'Work schedule',
      source: 'Source',
      salaryRange: 'Salary range',
      streetAddress: 'Office / location note',
      postingUrl: 'Google Careers / LinkedIn URL',
      summary: 'Summary / pasted description',
      saveListing: 'Save Google role',
      validationRequired: 'Please enter both a role title and company name.',
      quickPasteLabel: 'Quick paste from Google Careers or LinkedIn',
      quickPastePlaceholder:
        'Paste a Google Careers or LinkedIn job page (title, NYC/Remote location, salary, URL, and qualifications) to auto-fill below...',
      autoFillBtn: 'Auto-fill fields',
    },
    toasts: {
      hidden: (company) => `Hidden ${company} role from the feed.`,
      markedApplied: (company) => `Marked ${company} role as Applied and hid it from the feed.`,
      loggedApplied: (company) => `Logged ${company} application in Tracker.`,
      removedRow: (company) => `Removed ${company} row from tracker.`,
    },
    grind: {
      heading: 'Daily interview practice',
      subtitle: `${QUESTION_COUNT} Google HR & PM questions and LinkedIn connections.`,
      tabWarmup: 'Interview Warmup',
      tabConnections: 'Connections',
      tabStreak: 'Streak',
      questionsToday: (done, goal) => `${done} / ${goal} Q&A today`,
      connectionsToday: (done, goal) => `${done} / ${goal} connections today`,
      warmupSubSession: '5-Question Warmup',
      warmupSubBank: (total) => `All ${total} Q&A`,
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
    },
  },

  uk: {
    brandName: 'Manhattan Goog',
    brandShort: 'Manhattan Goog',
    nav: {
      practice: 'Інтерв’ю',
      jobs: 'Ролі',
      resumes: 'Резюме',
      tracker: 'Трекер',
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
      offlineBanner: 'Офлайн-режим · Збережені дані',
    },
    tracks: {
      hr: 'HR та People Ops',
      pm: 'Project Manager',
    },
    tracksShort: {
      hr: 'HR',
      pm: 'PM',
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
      subtitle: 'NYC та Remote · HR і Project Manager',
      visible: 'активних',
      hidden: 'прихованих',
      all: 'Усі',
      locationAll: 'NYC + Remote',
      locationNyc: 'Google NYC',
      locationRemote: 'Remote',
      searchPlaceholder: 'Пошук Google HR, People Ops, PM, remote...',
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
    },
    detail: {
      backToJobs: 'Назад до ролей Google',
      hideListing: 'Сховати роль',
      restoreListing: 'Показати роль',
      openInGoogleMaps: 'Відкрити кампус на карті',
      markAppliedHide: 'Подано і сховати',
      applyOn: 'Пошук / Подача на',
      tracked: 'У трекері',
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
      emptyFormFillTitle: 'Полів ще немає',
      emptyFormFillDesc: 'Додайте дані, які часто запитують в анкетах (LinkedIn, дозвіл на роботу, зарплата).',
      saveAsDefault: 'Зберегти як базове',
      savedAsDefault: 'Збережено',
      resetFallback: 'Повернути базове',
      sourceJobCustom: 'Для ролі',
      sourceSavedDefault: 'Базове',
      sourceAutoJob: 'Авто з ролі',
      sourceEmpty: 'Заповнити',
    },
    resumes: {
      heading: 'Резюме',
      subtitle: 'HR та Project Manager',
      savedLocally: 'Збережено локально',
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
      templateAiGenerate: 'Згенерувати базу',
      templateAiGenerating: 'Генерація...',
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
        languages: 'Мови',
        addLanguage: 'Додати мову',
        emptySummary: 'Ключових пунктів ще немає.',
        emptySkills: 'Груп навичок ще немає.',
        emptyExperience: 'Досвіду роботи ще немає.',
        emptyBullets: 'Для цієї посади ще немає пунктів.',
        emptyEducation: 'Записів про освіту ще немає.',
        emptyLanguages: 'Мови ще не додано.',
      },
    },
    tracker: {
      heading: 'Трекер заявок',
      subtitle: 'Google NYC та Remote · HR і PM',
      exportCsv: 'Експорт CSV',
      total: 'Усього',
      searchPlaceholder: 'Пошук посади, локації, нотаток...',
      allStatuses: 'Усі статуси',
      allTracks: 'Усі напрями',
      showingOf: 'Показано',
      pickDate: 'Обрати дату',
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
      company: 'Компанія *',
      track: 'Напрям',
      neighborhood: 'Кампус Google NYC або Remote',
      workSchedule: 'Формат роботи',
      source: 'Джерело',
      salaryRange: 'Зарплата',
      streetAddress: 'Офіс / локація',
      postingUrl: 'Посилання Google Careers / LinkedIn',
      summary: 'Опис або нотатки',
      saveListing: 'Зберегти роль Google',
      validationRequired: 'Введіть назву посади та компанію.',
      quickPasteLabel: 'Швидка вставка з Google Careers або LinkedIn',
      quickPastePlaceholder:
        'Скопіюйте вакансію з Google Careers чи LinkedIn (назва, NYC/Remote, зарплата, посилання, вимоги) і вставте сюди...',
      autoFillBtn: 'Автозаповнити',
    },
    toasts: {
      hidden: (company) => `Роль ${company} приховано зі стрічки.`,
      markedApplied: (company) => `Роль ${company} позначено як «Подано» та приховано.`,
      loggedApplied: (company) => `Заявку ${company} додано до трекера.`,
      removedRow: (company) => `Рядок ${company} видалено з трекера.`,
    },
    grind: {
      heading: 'Щоденна практика інтерв’ю',
      subtitle: `${QUESTION_COUNT} питань Google HR і PM та контакти LinkedIn.`,
      tabWarmup: 'Interview Warmup',
      tabConnections: 'Контакти',
      tabStreak: 'Серія',
      questionsToday: (done, goal) => `${done} / ${goal} питань сьогодні`,
      connectionsToday: (done, goal) => `${done} / ${goal} контактів сьогодні`,
      warmupSubSession: '5 питань',
      warmupSubBank: (total) => `Усі ${total} Q&A`,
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
    },
  },
};

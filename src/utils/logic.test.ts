import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_COVER_LETTER_TEMPLATE, DEFAULT_RESUMES } from '../data/defaultResumes';
import { INITIAL_APPLICATIONS, INITIAL_JOBS } from '../data/initialJobs';
import { INTERVIEW_QUESTIONS } from '../data/interviewQuestions';
import { FEATURED_GOOGLE_CONTACTS, LINKEDIN_DISCOVERY_PRESETS } from '../data/googleNetwork';
import {
  analyzeSpokenAnswerLocally,
  evaluateInterviewAnswerLocally,
  filterInterviewQuestions,
  pickWarmupSession,
  toggleCompletedQuestionId,
} from './interviewCoach';
import { parseInterviewPolishOutput } from './aiClient';
import { TRANSLATIONS } from './i18n';
import {
  computeRolling30DayGoogleQuota,
  normalizeDailyGrindRecord,
} from './dailyGrind';
import {
  buildGoogleCareerBoardLinks,
  computeApplicationCounts,
  filterJobs,
  isRemoteJob,
} from './filters';
import {
  findPlaceholders,
  generateCommonQA,
  generateCoverLetter,
  generateQuestionsToAsk,
  tailorResumeForJob,
} from './tailor';
import {
  applyTrackDraftToggle,
  isDefaultActiveTracks,
  normalizeActiveTracks,
  sortActiveTracksForDisplay,
} from './tracks';
import { classifyJobTrack, parseLinkedInJobPaste } from './jobParser';
import { parseResumeText } from './resumeImport';
import {
  classifySelectedStreakDay,
  computeStreakStats,
  normalizeStreakHistory,
  recordStreakActivity,
} from './streak';
import { selectBestNaturalVoice } from './speechVoice';
import {
  buildTtsCacheKey,
  concatFloat32WithPause,
  DEFAULT_KOKORO_VOICE,
  isIosDevice,
  KOKORO_VOICES,
  resolveStoredKokoroVoice,
  splitTextForSpeech,
} from './kokoroTts';
import {
  FEATURE_TOUR_STORAGE_KEY,
  getFeatureTourSteps,
  shouldAutoStartFeatureTour,
} from './tour';
import {
  ANASTASIIA_CANONICAL_NAME,
  buildDefaultCoverTemplateForProfile,
  buildDefaultFormFillFieldsForProfile,
  buildDefaultResumesForProfile,
  buildDiscoveryPresetsForProfile,
  buildFeaturedContactsForProfile,
  buildInitialJobsForProfile,
  DEFAULT_GENERAL_NAME,
  isAnastasiiaProfileName,
  profileStorageKey,
  resolveUserProfile,
} from './profile';
import type { ApplicationRow, InterviewCategory } from '../types';

describe('Google Prep · Base Resumes (4 Tracks, 2 Active at a Time)', () => {
  it('contains all 4 base resume tracks: hr, pm, eng, and design', () => {
    const keys = Object.keys(DEFAULT_RESUMES).sort();
    assert.deepEqual(keys, ['design', 'eng', 'hr', 'pm']);
  });

  it('has zero placeholders and preserves authentic candidate info', () => {
    for (const track of ['hr', 'pm', 'eng', 'design'] as const) {
      const resume = DEFAULT_RESUMES[track];
      assert.equal(resume.fullName, 'Anastasiia Khalkovska');
      assert.deepEqual(findPlaceholders(resume), []);
      assert.ok(resume.experience.length >= 2);
      assert.ok(resume.skills.length >= 2);
      const totalSkills = resume.skills.reduce((sum, g) => sum + g.items.length, 0);
      assert.ok(totalSkills >= 6);
    }
  });
});

describe('Resume import parsing', () => {
  it('extracts contact details and structures common resume sections', () => {
    const parsed = parseResumeText(`Alex Morgan
Product Manager
Brooklyn, NY
212-555-0123 | alex.morgan@example.com | linkedin.com/in/alexmorgan
Portfolio: https://alexmorgan.dev
GitHub: github.com/alexmorgan

PROFESSIONAL SUMMARY
Product leader who builds useful tools and improves customer outcomes.

CORE SKILLS
Product strategy, Roadmapping, SQL

WORK EXPERIENCE
Senior Product Manager | Acme Inc.
Jan 2022 - Present
• Led a cross-functional team to launch a new product.
• Increased activation by 18%.
Project Manager | Beta Co.
03/2019 - 12/2021
• Delivered a customer research program at https://case.example.com/story.

EDUCATION
Bachelor of Science, State University, 2018

LANGUAGES
English — Fluent
Spanish (Conversational)`);

    assert.equal(parsed.fullName, 'Alex Morgan');
    assert.equal(parsed.headline, 'Product Manager');
    assert.equal(parsed.location, 'Brooklyn, NY');
    assert.equal(parsed.email, 'alex.morgan@example.com');
    assert.equal(parsed.linkedinUrl, 'https://linkedin.com/in/alexmorgan');
    assert.deepEqual(
      parsed.links?.map(({ label, url }) => [label, url]),
      [
        ['Portfolio', 'https://alexmorgan.dev/'],
        ['GitHub', 'https://github.com/alexmorgan'],
      ]
    );
    assert.equal(parsed.summary?.[0], 'Product leader who builds useful tools and improves customer outcomes.');
    assert.deepEqual(parsed.skills?.[0], {
      id: 'import-skill-1',
      label: 'Core Skills',
      items: 'Product strategy, Roadmapping, SQL',
    });
    assert.equal(parsed.experience?.length, 2);
    assert.deepEqual(parsed.experience?.[0], {
      id: 'import-experience-1',
      role: 'Senior Product Manager',
      focus: '',
      company: 'Acme Inc.',
      dates: 'Jan 2022 - Present',
      bullets: [
        'Led a cross-functional team to launch a new product.',
        'Increased activation by 18%.',
      ],
    });
    assert.equal(parsed.education?.[0].degree, 'Bachelor of Science');
    assert.equal(parsed.education?.[0].institution, 'State University');
    assert.equal(parsed.education?.[0].year, '2018');
    assert.deepEqual(
      parsed.languages?.map(({ language, level }) => [language, level]),
      [
        ['English', 'Fluent'],
        ['Spanish', 'Conversational'],
      ]
    );
  });

  it('keeps social links out of the headline and stops parsing at other section headings', () => {
    const parsed = parseResumeText(`Alex Morgan
Portfolio | LinkedIn | GitHub
Lisbon, Portugal

EXPERIENCE
Senior Product Manager | Acme Inc.
Jan 2022 - Present
• Led a cross-functional team.
Google Summer of Code Mentor at Liquid Galaxy | Senior UX Engineer
Apr 2020 - Dec 2021
• Improved the user experience.
Acme Research
Research Scientist
Jan 2018 - Dec 2019
• Built research prototypes.

EXTRACURRICULAR
Student Mentor | Campus Group
Jan 2019 - Dec 2019
• Mentored students.

UNRECOGNIZED SECTION
This content should not be imported as experience or education.

EDUCATION
Bachelor of Science, State University, 2018`);

    assert.equal(parsed.fullName, 'Alex Morgan');
    assert.equal(parsed.headline, undefined);
    assert.equal(parsed.location, 'Lisbon, Portugal');
    assert.equal(parsed.experience?.length, 3);
    assert.deepEqual(
      parsed.experience?.map(({ role, company }) => [role, company]),
      [
        ['Senior Product Manager', 'Acme Inc.'],
        ['Senior UX Engineer', 'Liquid Galaxy'],
        ['Research Scientist', 'Acme Research'],
      ]
    );
    assert.equal(parsed.education?.length, 1);
    assert.equal(parsed.education?.[0].degree, 'Bachelor of Science');
    assert.equal(parsed.education?.[0].institution, 'State University');
    assert.deepEqual(
      parsed.extracurricular?.map(({ role, organization }) => [role, organization]),
      [['Student Mentor', 'Campus Group']]
    );
  });
});

describe('Toast copy', () => {
  it('keeps undo, action, and progress messages concise in both languages', () => {
    const en = TRANSLATIONS.en;
    const uk = TRANSLATIONS.uk;
    assert.equal(en.toasts.removedItem('Remove summary bullet 2'), 'Removed summary bullet 2.');
    assert.equal(en.toasts.markedApplied('Acme'), 'Applied Acme.');
    assert.equal(en.grind.questionsToday(3, 5), '3/5 Q&A');
    assert.equal(uk.grind.connectionsToday(2, 4), '2/4 контактів');
    assert.equal(
      en.toasts.removedItem(
        en.resumes.sections.removeLanguage(en.resumes.sections.languagePlaceholder)
      ),
      'Removed Language.'
    );
    assert.ok(en.toasts.removedItem('A'.repeat(120)).length <= 50);
    assert.ok(uk.toasts.removedItem('А'.repeat(120)).length <= 50);
  });
});

describe('Google Prep · 160+ Interview Warmup Question Bank', () => {
  it('provides at least 160 unique public Google HR & PM questions with model answers and workplace conflict coverage', () => {
    assert.ok(
      INTERVIEW_QUESTIONS.length >= 160,
      `Expected >= 160 questions, got ${INTERVIEW_QUESTIONS.length}`
    );

    const conflictQuestions = INTERVIEW_QUESTIONS.filter((q) =>
      /conflict|disagree|difficult|pushback|friction|mediat|tension|feedback|blame|undermin|escalat/i.test(
        `${q.question} ${q.keyTerms.join(' ')}`
      )
    );
    assert.ok(
      conflictQuestions.length >= 30,
      `Expected >= 30 conflict & difficult-conversation questions, got ${conflictQuestions.length}`
    );

    const ids = new Set<string>();
    const categories = new Set<InterviewCategory>();
    const tracks = new Set<string>();

    for (const q of INTERVIEW_QUESTIONS) {
      assert.ok(!ids.has(q.id), `Duplicate question ID: ${q.id}`);
      ids.add(q.id);
      categories.add(q.category);
      tracks.add(q.track);
      assert.ok(q.question.trim().length >= 15, `Short question: ${q.id}`);
      assert.ok(q.sampleAnswer.trim().length >= 80, `Short sampleAnswer: ${q.id}`);
      assert.ok(q.keyTerms.length >= 3, `Too few keyTerms: ${q.id}`);
      assert.ok(q.talkingPoints.length >= 2, `Too few talkingPoints: ${q.id}`);
    }

    assert.equal(categories.size, 8, 'Should cover all 8 interview categories');
    assert.ok(tracks.has('hr'));
    assert.ok(tracks.has('pm'));
    assert.ok(tracks.has('eng'));
    assert.ok(tracks.has('design'));
    assert.ok(tracks.has('both'));
  });

  it('analyzes spoken answers locally for terms, fillers, STAR & metrics', () => {
    const sampleQ = INTERVIEW_QUESTIONS.find((q) => q.track === 'hr')!;
    const transcript = `Um, when I led ${sampleQ.keyTerms[0]} and ${sampleQ.keyTerms[1]} at my previous company, I basically built a tracker that reduced turnaround time by 35% across 40 staff members. As a result, managers had clear KPIs and zero missed compliance dates.`;
    const insights = analyzeSpokenAnswerLocally(transcript, sampleQ.keyTerms);

    assert.ok(insights.wordCount >= 30);
    assert.ok(insights.fillerCounts.some((f) => f.word === 'um'));
    assert.ok(insights.fillerCounts.some((f) => f.word === 'basically'));
    assert.equal(insights.hasQuantifiedMetric, true);
    assert.equal(insights.hasStarSignals.situation, true);
    assert.equal(insights.hasStarSignals.action, true);
    assert.equal(insights.hasStarSignals.result, true);
    assert.ok(insights.matchedTerms.length >= 2);
  });

  it('evaluates interview answers locally across all 4 Google rubrics and parses AI polish output cleanly', () => {
    const sampleQ = INTERVIEW_QUESTIONS.find((q) => q.id === 'bh-23')!;
    const strongAnswer =
      'During a tight compliance launch, a teammate became frustrated about review delays. I stepped aside privately, listened to their deadline pressure, and aligned on a shared 5-point intake checklist with clear handoffs. As a result, we cut back-and-forth rework by 45% across 18 staff members and hit 100% on-time delivery with stronger team trust.';
    const strong = evaluateInterviewAnswerLocally({
      question: sampleQ.question,
      category: sampleQ.category,
      track: sampleQ.track,
      answer: strongAnswer,
      keyTerms: sampleQ.keyTerms,
      talkingPoints: sampleQ.talkingPoints,
      lang: 'en',
    });
    assert.ok(strong.overallScore >= 7, `Expected >= 7, got ${strong.overallScore}`);
    assert.ok(strong.verdict === 'Strong Hire Signal' || strong.verdict === 'Hire Signal');
    assert.ok(strong.rubricScores.structure >= 4);
    assert.ok(strong.strengths.length >= 1);
    assert.ok(strong.improvements.length >= 1);
    assert.ok(strong.polishedSample.length >= 40);
    assert.ok(strong.followUpQuestion.endsWith('?'));

    const brief = evaluateInterviewAnswerLocally({
      question: sampleQ.question,
      category: sampleQ.category,
      track: sampleQ.track,
      answer: 'Um I basically talked to them and it worked out.',
      keyTerms: sampleQ.keyTerms,
      talkingPoints: sampleQ.talkingPoints,
      lang: 'uk',
    });
    assert.equal(brief.verdict, 'Too Brief');
    assert.ok(brief.overallScore < strong.overallScore);
    assert.ok(/[А-Яа-яІіЇїЄє]/.test(brief.summary));

    // Fluent off-topic story containing STAR verbs + numbers must be flagged Off-Topic
    const pastaOffTopic = evaluateInterviewAnswerLocally({
      question: sampleQ.question,
      whyAsked: sampleQ.whyAsked,
      category: sampleQ.category,
      track: sampleQ.track,
      answer:
        'When I made pasta for my family last Sunday, I built a really nice tomato sauce with 3 cloves of garlic and 2 cans of San Marzano tomatoes. I partnered with my brother in the kitchen and set up the table so that dinner was ready on time within 45 minutes. Everyone loved the result and we saved 50 dollars compared to eating out.',
      keyTerms: sampleQ.keyTerms,
      talkingPoints: sampleQ.talkingPoints,
      sampleAnswer: sampleQ.sampleAnswer,
      lang: 'en',
    });
    assert.equal(pastaOffTopic.verdict, 'Off-Topic');
    assert.ok(
      pastaOffTopic.overallScore <= 3.0,
      `Expected off-topic score <= 3.0, got ${pastaOffTopic.overallScore}`
    );
    assert.equal(pastaOffTopic.rubricScores.roleKnowledge, 1);
    assert.equal(pastaOffTopic.rubricScores.googleyness, 1);
    assert.equal(pastaOffTopic.relevance?.onTopic, false);
    assert.equal(pastaOffTopic.relevance?.method, 'lexical');
    assert.ok(!pastaOffTopic.strengths.some((s) => /Strong STAR|stays focused/i.test(s)));

    // Semantic embedding similarity < 0.24 flags wrong-topic answers even with some workplace words
    const semanticOffTopic = evaluateInterviewAnswerLocally({
      question: sampleQ.question,
      whyAsked: sampleQ.whyAsked,
      category: sampleQ.category,
      track: sampleQ.track,
      answer:
        'I enjoy organizing my home desk and testing different mechanical keyboards every quarter because typing comfortably makes my mornings feel more productive and calm.',
      keyTerms: sampleQ.keyTerms,
      talkingPoints: sampleQ.talkingPoints,
      sampleAnswer: sampleQ.sampleAnswer,
      semanticSimilarity: 0.14,
      lang: 'uk',
    });
    assert.equal(semanticOffTopic.verdict, 'Off-Topic');
    assert.equal(semanticOffTopic.relevance?.onTopic, false);
    assert.equal(semanticOffTopic.relevance?.method, 'semantic');
    assert.ok(semanticOffTopic.overallScore <= 3.0);
    assert.ok(/[А-Яа-яІіЇїЄє]/.test(semanticOffTopic.summary));

    // Plain-English on-topic answer with strong semantic similarity is NOT flagged Off-Topic
    const plainOnTopic = evaluateInterviewAnswerLocally({
      question: sampleQ.question,
      whyAsked: sampleQ.whyAsked,
      category: sampleQ.category,
      track: sampleQ.track,
      answer:
        'Last quarter two leads on my team strongly disagreed about delaying our release for extra testing. I met with each of them privately to listen to their concerns, mapped out customer risks on a shared doc, and proposed a phased rollout where core workflows shipped on time while lower-risk items got an extra week. Both aligned and we launched with zero severe bugs.',
      keyTerms: sampleQ.keyTerms,
      talkingPoints: sampleQ.talkingPoints,
      sampleAnswer: sampleQ.sampleAnswer,
      semanticSimilarity: 0.56,
      lang: 'en',
    });
    assert.notEqual(plainOnTopic.verdict, 'Off-Topic');
    assert.equal(plainOnTopic.relevance?.onTopic, true);
    assert.equal(plainOnTopic.relevance?.method, 'semantic');
    assert.ok(plainOnTopic.overallScore >= 7.0);

    const parsed = parseInterviewPolishOutput(
      'SUMMARY: Clear STAR narrative with strong de-escalation and measurable impact.\nPOLISHED: During a critical compliance launch, I de-escalated a heated disagreement privately and co-created a 5-point checklist that cut rework by 45%.'
    );
    assert.ok(parsed.summary?.includes('STAR'));
    assert.ok(parsed.polishedSample?.includes('45%'));
  });

  it('picks a balanced 5-question warmup session prioritizing unpracticed questions', () => {
    const practiced = ['bg-01', 'hr-01', 'pm-01', 'bh-01', 'gl-01'];
    const session = pickWarmupSession(INTERVIEW_QUESTIONS, 'all', 5, practiced);
    assert.equal(session.length, 5);
    const uniqueIds = new Set(session.map((q) => q.id));
    assert.equal(uniqueIds.size, 5);
    assert.ok(
      session.every((q) => !practiced.includes(q.id)),
      'Should prefer unpracticed questions when enough remain'
    );
  });

  it('toggles explicit completed status and optionally hides completed questions in the Q&A bank', () => {
    const firstId = INTERVIEW_QUESTIONS[0].id;
    const marked = toggleCompletedQuestionId([], firstId);
    assert.deepEqual(marked, [firstId]);

    // By default completed questions stay visible so users can redo them anytime (scoped to default HR + PM)
    const defaultScopedCount = INTERVIEW_QUESTIONS.filter(
      (q) => q.track === 'both' || q.track === 'hr' || q.track === 'pm'
    ).length;
    const visibleAll = filterInterviewQuestions(INTERVIEW_QUESTIONS, {
      track: 'all',
      category: 'all',
      query: '',
      completedIds: marked,
      hideCompleted: false,
    });
    assert.equal(visibleAll.length, defaultScopedCount);

    // When Hide completed is toggled on, completed questions are excluded
    const hiddenCompleted = filterInterviewQuestions(INTERVIEW_QUESTIONS, {
      track: 'all',
      category: 'all',
      query: '',
      completedIds: marked,
      hideCompleted: true,
    });
    assert.equal(hiddenCompleted.length, defaultScopedCount - 1);
    assert.ok(!hiddenCompleted.some((q) => q.id === firstId));

    // Toggling again unmarks completion cleanly
    assert.deepEqual(toggleCompletedQuestionId(marked, firstId), []);
  });
});

describe('Google Prep · Friends & LinkedIn Networking', () => {
  it('includes all 5 named Google friends with public LinkedIn search URLs', () => {
    const names = FEATURED_GOOGLE_CONTACTS.map((c) => c.name);
    for (const expected of [
      'Lukasz Foretek',
      'Patricia Bautista Cruz',
      'Kass Dhillon',
      'Gabor Mayer',
      'Dirk Ginader',
    ]) {
      assert.ok(names.includes(expected), `Missing featured Google friend: ${expected}`);
    }
    for (const c of FEATURED_GOOGLE_CONTACTS) {
      assert.ok(c.linkedinSearchUrl.startsWith('https://www.linkedin.com/search/results/people/'));
      assert.ok(c.defaultMessage.length > 30 && c.defaultMessage.length <= 300);
    }
    assert.ok(LINKEDIN_DISCOVERY_PRESETS.length >= 4);
  });
});

describe('Google Prep · Rolling 30-Day 3-Application Quota', () => {
  const makeRow = (
    id: string,
    status: ApplicationRow['status'],
    dateApplied: string
  ): ApplicationRow => ({
    id,
    company: 'Google',
    role: 'Program Manager',
    track: 'pm',
    status,
    dateApplied,
    resumeUsed: 'Project Manager',
    source: 'Google Careers',
    salary: '$140,000–$190,000',
    neighborhood: 'Google NYC · Chelsea (111 8th Ave)',
    url: 'https://www.google.com/about/careers/applications/',
    contact: '',
    notes: '',
  });

  it('ignores Saved rows and counts only submitted apps within 30 days', () => {
    const rows: ApplicationRow[] = [
      makeRow('1', 'Saved', '2026-05-10'),
      makeRow('2', 'Applied', '2026-05-01'),
      makeRow('3', 'Screening', '2026-04-01'), // 40 days old -> outside 30-day window
    ];
    const quota = computeRolling30DayGoogleQuota(rows, '2026-05-11');
    assert.equal(quota.used, 1);
    assert.equal(quota.remaining, 2);
    assert.equal(quota.isAtLimit, false);
    assert.equal(quota.nextSlotUnlockDate, null);
  });

  it('detects 3/3 limit and calculates exact next slot unlock date', () => {
    const rows: ApplicationRow[] = [
      makeRow('1', 'Applied', '2026-04-20'),
      makeRow('2', 'Interviewing', '2026-05-01'),
      makeRow('3', 'Applied', '2026-05-08'),
    ];
    const quota = computeRolling30DayGoogleQuota(rows, '2026-05-10');
    assert.equal(quota.used, 3);
    assert.equal(quota.remaining, 0);
    assert.equal(quota.isAtLimit, true);
    // 2026-04-20 + 30 days = 2026-05-20
    assert.equal(quota.nextSlotUnlockDate, '2026-05-20');
  });

  it('normalizes Daily Grind record across date rollovers', () => {
    const stale = normalizeDailyGrindRecord(
      {
        date: '2026-01-01',
        questionsGoal: 6,
        connectionsGoal: 3,
        practicedQuestionIdsToday: ['bg-01'],
        reachedOutContactIdsToday: ['g-lukasz'],
      },
      '2026-05-10'
    );
    assert.equal(stale.date, '2026-05-10');
    assert.equal(stale.questionsGoal, 6);
    assert.equal(stale.connectionsGoal, 3);
    assert.deepEqual(stale.practicedQuestionIdsToday, []);
    assert.deepEqual(stale.reachedOutContactIdsToday, []);
  });
});

describe('Google Prep · Roles Filtering, Tailoring & Common Q&A', () => {
  it('contains Google roles across all 4 tracks (HR, PM, ENG, Design) in NYC and Remote', () => {
    assert.ok(INITIAL_JOBS.length >= 22);
    assert.ok(INITIAL_JOBS.every((j) => j.company === 'Google'));
    assert.ok(
      INITIAL_JOBS.every(
        (j) => j.track === 'hr' || j.track === 'pm' || j.track === 'eng' || j.track === 'design'
      )
    );
    assert.ok(INITIAL_JOBS.some((j) => j.track === 'eng'));
    assert.ok(INITIAL_JOBS.some((j) => j.track === 'design'));
    assert.ok(INITIAL_JOBS.some((j) => isRemoteJob(j)));
    assert.ok(INITIAL_JOBS.some((j) => !isRemoteJob(j)));
  });

  it('filters by track and NYC vs Remote location scope', () => {
    const nycHr = filterJobs(INITIAL_JOBS, {
      track: 'hr',
      locationScope: 'nyc',
      query: '',
      source: 'all',
      hiddenIds: [],
      showHidden: false,
    });
    assert.ok(nycHr.length >= 1);
    assert.ok(nycHr.every((j) => j.track === 'hr' && !isRemoteJob(j)));

    const remoteAll = filterJobs(INITIAL_JOBS, {
      track: 'all',
      locationScope: 'remote',
      query: '',
      source: 'all',
      hiddenIds: [],
      showHidden: false,
    });
    assert.ok(remoteAll.length >= 1);
    assert.ok(remoteAll.every((j) => isRemoteJob(j)));
  });

  it('tailors resumes, cover letters, and Common Q&A cleanly for Google roles', () => {
    const job = INITIAL_JOBS[0];
    const base = DEFAULT_RESUMES[job.track];
    const tailored = tailorResumeForJob(base, job, 'keywords');
    assert.equal(tailored.fullName, 'Anastasiia Khalkovska');

    const letter = generateCoverLetter(base, job, DEFAULT_COVER_LETTER_TEMPLATE, {
      tone: 'direct',
    });
    assert.ok(letter.includes('Google'));
    assert.ok(letter.includes(job.title));

    const qa = generateCommonQA(base, job);
    assert.ok(qa.length >= 5);
    assert.ok(qa.every((item) => item.question.length > 5 && item.answer.length > 10));

    const hrJob = INITIAL_JOBS.find((j) => j.track === 'hr')!;
    const pmJob = INITIAL_JOBS.find((j) => j.track === 'pm')!;
    const hrAsk = generateQuestionsToAsk(hrJob);
    const pmAsk = generateQuestionsToAsk(pmJob);
    assert.ok(hrAsk.length >= 8);
    assert.ok(hrAsk.some((q) => q.question.includes('first 90 days')));
    assert.ok(hrAsk.some((q) => q.question.includes('measured against')));
    assert.ok(hrAsk.some((q) => q.question.includes('main challenges')));
    assert.ok(hrAsk.some((q) => q.question.includes('exceed your expectations')));
    assert.notEqual(
      hrAsk.find((q) => q.tag === 'Partners')?.question,
      pmAsk.find((q) => q.tag === 'Partners')?.question
    );
  });

  it('builds Google Careers links and parses pasted Google postings', () => {
    const links = buildGoogleCareerBoardLinks('hr');
    assert.ok(links.length >= 2);
    assert.ok(links.some((l) => l.url.includes('google.com/about/careers')));

    const parsed = parseLinkedInJobPaste(
      'People Partner, Cloud\nGoogle\nNew York, NY (Hybrid)\n$135,000 - $195,000\nAbout the job\nPartner with leaders on organizational design, talent planning, and performance management.'
    );
    assert.equal(parsed.company, 'Google');
    assert.equal(parsed.track, 'hr');
    assert.equal(parsed.workMode, 'Hybrid');
  });

  it('counts initial applications accurately', () => {
    const counts = computeApplicationCounts(INITIAL_APPLICATIONS);
    assert.equal(counts.total, INITIAL_APPLICATIONS.length);
  });
});

describe('Google Prep · Daily Practice Streak, Freeze Gaps & 7-Day Strip', () => {
  it('bridges up to 3-day gaps with blue streak freeze and breaks on 4+ day gaps', () => {
    let history = normalizeStreakHistory({});
    history = recordStreakActivity(history, '2026-05-01', { questionId: 'bg-01' });
    // 4-day gap (May 2, 3, 4, 5) -> breaks streak, NOT frozen
    history = recordStreakActivity(history, '2026-05-06', { questionId: 'bg-02' });
    // 2-day gap (May 7, 8) -> bridged with blue freeze!
    history = recordStreakActivity(history, '2026-05-09', { contactId: 'g-lukasz' });

    // On May 10 before practicing today, May 6 + May 9 are bridged (currentStreak = 2, frozen = May 7, 8)
    const beforeToday = computeStreakStats(history, '2026-05-10');
    assert.equal(beforeToday.currentStreak, 2);
    assert.equal(beforeToday.longestStreak, 2);
    assert.equal(beforeToday.totalActiveDays, 3);
    assert.equal(beforeToday.practicedToday, false);
    assert.deepEqual(beforeToday.frozenDateIsos, ['2026-05-07', '2026-05-08']);
    assert.equal(beforeToday.last7Days.length, 7);
    assert.equal(beforeToday.last7Days[6].dateIso, '2026-05-10');
    assert.equal(beforeToday.last7Days[6].status, 'empty');
    assert.equal(beforeToday.last7Days[5].status, 'active'); // May 9
    assert.equal(beforeToday.last7Days[4].status, 'frozen'); // May 8
    assert.equal(beforeToday.last7Days[3].status, 'frozen'); // May 7

    // Practicing on May 10 bumps current streak to 3 and lights up today
    const afterToday = computeStreakStats(
      recordStreakActivity(history, '2026-05-10', { questionId: 'gl-01' }),
      '2026-05-10'
    );
    assert.equal(afterToday.currentStreak, 3);
    assert.equal(afterToday.practicedToday, true);
    assert.equal(afterToday.last7Days[6].status, 'active');

    // A 3-day gap (May 10 -> May 14; missed 11, 12, 13) is also protected by blue freeze
    const withThreeDayFreeze = computeStreakStats(
      recordStreakActivity(
        recordStreakActivity(history, '2026-05-10', { questionId: 'gl-01' }),
        '2026-05-14',
        { questionId: 'hr-02' }
      ),
      '2026-05-14'
    );
    assert.equal(withThreeDayFreeze.currentStreak, 4);
    assert.ok(withThreeDayFreeze.frozenDateIsos.includes('2026-05-11'));
    assert.ok(withThreeDayFreeze.frozenDateIsos.includes('2026-05-12'));
    assert.ok(withThreeDayFreeze.frozenDateIsos.includes('2026-05-13'));
  });

  it('classifies future dates separately from past rest days', () => {
    assert.equal(classifySelectedStreakDay('2026-05-15', '2026-05-14', false, false), 'future');
    assert.equal(classifySelectedStreakDay('2026-05-14', '2026-05-14', false, false), 'today');
    assert.equal(classifySelectedStreakDay('2026-05-13', '2026-05-14', false, false), 'past');
    assert.equal(classifySelectedStreakDay('2026-05-13', '2026-05-14', false, true), 'frozen');
    assert.equal(classifySelectedStreakDay('2026-05-14', '2026-05-14', true, false), 'active');
  });
});

describe('Google Prep · Natural Speech Voice Selection', () => {
  it('prefers neural/natural US English voices over robotic legacy OS voices', () => {
    const picked = selectBestNaturalVoice([
      { name: 'eSpeak English', lang: 'en-US', localService: true, default: true },
      { name: 'Fred', lang: 'en-US', localService: true },
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Amélie', lang: 'fr-FR', localService: true },
    ]);
    assert.equal(picked?.name, 'Google US English');

    const macPicked = selectBestNaturalVoice([
      { name: 'Albert', lang: 'en-US', localService: true, default: true },
      { name: 'Samantha (Enhanced)', lang: 'en-US', localService: true },
    ]);
    assert.equal(macPicked?.name, 'Samantha (Enhanced)');

    assert.equal(
      selectBestNaturalVoice([{ name: 'Amélie', lang: 'fr-FR' }], 'en'),
      null
    );
  });

  it('splits sentences, builds stable Kokoro cache keys, concatenates PCM with pauses, and detects iOS', () => {
    assert.ok(KOKORO_VOICES.length >= 6);
    assert.equal(resolveStoredKokoroVoice(null), DEFAULT_KOKORO_VOICE);
    assert.equal(resolveStoredKokoroVoice('unknown_voice'), DEFAULT_KOKORO_VOICE);
    assert.equal(resolveStoredKokoroVoice('am_michael'), 'am_michael');

    assert.deepEqual(
      splitTextForSpeech('Tell me about a conflict at work. How did you resolve it?'),
      ['Tell me about a conflict at work.', 'How did you resolve it?']
    );
    assert.equal(
      buildTtsCacheKey('af_heart', '  Why   Google?  '),
      'af_heart|Why Google?'
    );

    const a = new Float32Array([0.25, 0.5]);
    const b = new Float32Array([-0.25, -0.5]);
    const merged = concatFloat32WithPause([a, b], 1000, 0.01);
    assert.equal(merged.length, 2 + 10 + 2);
    assert.equal(merged[0], 0.25);
    assert.equal(merged[2], 0);
    assert.equal(merged[12], -0.25);

    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)' }), true);
    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 }), true);
    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 }), false);
  });
});

describe('Google Prep · First-Time Feature Discovery Tour', () => {
  it('auto-starts only when not yet completed and covers all 8 required highlights in EN & UA', () => {
    assert.equal(FEATURE_TOUR_STORAGE_KEY, 'gdesk_feature_tour_v1');
    assert.equal(shouldAutoStartFeatureTour(null), true);
    assert.equal(shouldAutoStartFeatureTour(undefined), true);
    assert.equal(shouldAutoStartFeatureTour(''), true);
    assert.equal(shouldAutoStartFeatureTour('completed'), false);

    const enSteps = getFeatureTourSteps('en');
    const ukSteps = getFeatureTourSteps('uk');
    assert.deepEqual(
      enSteps.map((s) => s.id),
      ['language', 'profile', 'theme', 'warmup', 'connections', 'streak', 'bank', 'tabs']
    );
    assert.deepEqual(
      ukSteps.map((s) => s.id),
      ['language', 'profile', 'theme', 'warmup', 'connections', 'streak', 'bank', 'tabs']
    );
    assert.ok(enSteps.every((s) => s.title.length > 3 && s.description.length > 15));
    assert.ok(ukSteps.every((s) => s.title.length > 3 && s.description.length > 15));
    assert.ok(enSteps.find((s) => s.id === 'bank')!.title.includes(String(INTERVIEW_QUESTIONS.length)));
  });
});

describe('Google Prep · User Profile Generalization (John Doe) & Anastasiia Match', () => {
  it('defaults blank names to John Doe, personalizes arbitrary names, and matches Anastasiia Khalkovska case-insensitively', () => {
    assert.deepEqual(resolveUserProfile(''), { fullName: DEFAULT_GENERAL_NAME, mode: 'general' });
    assert.deepEqual(resolveUserProfile('   '), { fullName: DEFAULT_GENERAL_NAME, mode: 'general' });
    assert.deepEqual(resolveUserProfile('  Jane   Smith '), {
      fullName: 'Jane Smith',
      mode: 'general',
    });
    assert.deepEqual(resolveUserProfile('  anastasiia   khalkovska '), {
      fullName: ANASTASIIA_CANONICAL_NAME,
      mode: 'anastasiia',
    });
    assert.equal(isAnastasiiaProfileName('ANASTASIIA KHALKOVSKA'), true);
    assert.equal(isAnastasiiaProfileName('John Doe'), false);

    // Storage isolation preserves Anastasiia original keys and namespaces general users
    assert.equal(profileStorageKey('gdesk_base_resumes_v1', 'anastasiia'), 'gdesk_base_resumes_v1');
    assert.equal(
      profileStorageKey('gdesk_base_resumes_v1', 'general'),
      'general_gdesk_base_resumes_v1'
    );
  });

  it('builds completely generalized John Doe / custom resumes, form fill, cover letters, Q&A, jobs, and connections with zero personal leakage', () => {
    const john = resolveUserProfile('');
    const resumes = buildDefaultResumesForProfile(john);
    const coverTpl = buildDefaultCoverTemplateForProfile(john);
    const formFill = buildDefaultFormFillFieldsForProfile(john);
    const contacts = buildFeaturedContactsForProfile(john);
    const presets = buildDiscoveryPresetsForProfile(john);
    const jobs = buildInitialJobsForProfile(john);

    for (const track of ['hr', 'pm'] as const) {
      assert.equal(resumes[track].fullName, 'John Doe');
      assert.equal(resumes[track].email, 'john.doe@example.com');
      assert.equal(resumes[track].location, 'New York, NY');
      assert.equal(resumes[track].originalPdfPath, '');
      assert.deepEqual(findPlaceholders(resumes[track]), []);
      const blob = JSON.stringify(resumes[track]);
      assert.ok(!/anastasiia|khalkovska|brooklyn|astra true care|morion|nurturing angels/i.test(blob));
    }

    assert.equal(formFill.find((f) => f.id === 'ff-full-name')?.value, 'John Doe');
    assert.equal(formFill.find((f) => f.id === 'ff-email')?.value, 'john.doe@example.com');
    assert.ok(!/anastasiia|khalkovska|brooklyn|astra true care/i.test(JSON.stringify(formFill)));

    // Cover letter and Common Q&A generated for John Doe contain zero Anastasiia companies
    const sampleHrJob = jobs.find((j) => j.track === 'hr')!;
    const samplePmJob = jobs.find((j) => j.track === 'pm')!;
    const johnHrLetter = generateCoverLetter(resumes.hr, sampleHrJob, coverTpl, { tone: 'direct' });
    const johnPmQa = generateCommonQA(resumes.pm, samplePmJob);
    assert.ok(johnHrLetter.includes('John Doe'));
    assert.ok(!/anastasiia|khalkovska|brooklyn|astra true care|morion|abbott/i.test(johnHrLetter));
    assert.ok(!/anastasiia|khalkovska|brooklyn|astra true care|morion|abbott/i.test(JSON.stringify(johnPmQa)));

    // General connections & jobs omit Anastasiia's 5 personal friends and Ukrainian community preset
    assert.ok(contacts.length >= 3);
    assert.ok(!contacts.some((c) => /lukasz|patricia|kass|gabor|dirk/i.test(c.name)));
    assert.ok(!presets.some((p) => p.id === 'disc-ukraine'));
    assert.ok(!/anastasiia|lukasz|patricia|kass dhillon|gabor|dirk/i.test(JSON.stringify(jobs)));
  });

  it('preserves 100% of Anastasiia Khalkovska original experience when her name is entered', () => {
    const anastasiia = resolveUserProfile('Anastasiia Khalkovska');
    const resumes = buildDefaultResumesForProfile(anastasiia);
    const contacts = buildFeaturedContactsForProfile(anastasiia);
    const presets = buildDiscoveryPresetsForProfile(anastasiia);
    const jobs = buildInitialJobsForProfile(anastasiia);

    assert.equal(resumes.hr.fullName, 'Anastasiia Khalkovska');
    assert.equal(resumes.hr.email, 'khalkovska2497@gmail.com');
    assert.equal(resumes.hr.location, 'Brooklyn, NY');
    assert.ok(resumes.hr.originalPdfPath.includes('Khalkovska_Anastasiia_HR'));
    assert.ok(contacts.some((c) => c.name === 'Lukasz Foretek'));
    assert.equal(contacts.length, 5);
    assert.ok(presets.some((p) => p.id === 'disc-ukraine'));
    assert.ok(jobs.some((j) => j.contacts.some((c) => c.name === 'Lukasz Foretek')));
  });
});

describe('Google Prep · Active 2-Track Selector (HR, PM, Engineer, Designer)', () => {
  it('defaults to HR + PM, enforces strictly 2 unique tracks, and supports both uncheck+pick and direct swap', () => {
    assert.deepEqual(normalizeActiveTracks(null), ['hr', 'pm']);
    assert.deepEqual(normalizeActiveTracks(['eng']), ['eng', 'hr']);
    assert.deepEqual(normalizeActiveTracks(['eng', 'design', 'pm']), ['eng', 'design']);
    assert.equal(isDefaultActiveTracks(['hr', 'pm']), true);
    assert.equal(isDefaultActiveTracks(['eng', 'design']), false);

    // Unchecking one of 2 leaves 1 pending draft without committing yet
    const step1 = applyTrackDraftToggle(['hr', 'pm'], 'hr');
    assert.deepEqual(step1.draft, ['pm']);
    assert.equal(step1.committed, null);

    // Cannot uncheck the final remaining draft track
    const blocked = applyTrackDraftToggle(['pm'], 'pm');
    assert.deepEqual(blocked.draft, ['pm']);
    assert.equal(blocked.committed, null);

    // Picking Engineer commits ['pm', 'eng']
    const step2 = applyTrackDraftToggle(step1.draft, 'eng');
    assert.deepEqual(step2.committed, ['pm', 'eng']);

    // Direct click on Designer while 2 are active swaps out the oldest track immediately
    const step3 = applyTrackDraftToggle(['pm', 'eng'], 'design');
    assert.deepEqual(step3.committed, ['eng', 'design']);
    assert.deepEqual(sortActiveTracksForDisplay(['design', 'eng']), ['eng', 'design']);
  });

  it('scopes interview warmup, question bank, career links, job classifier, and starter contacts to the 2 active tracks', () => {
    const pair = ['eng', 'design'] as const;
    const session = pickWarmupSession(INTERVIEW_QUESTIONS, 'all', 5, [], 0, [], [...pair]);
    assert.equal(session.length, 5);
    assert.ok(session.some((q) => q.category === 'eng_role'));
    assert.ok(session.some((q) => q.category === 'design_role'));
    assert.ok(session.every((q) => q.track === 'both' || q.track === 'eng' || q.track === 'design'));

    const bank = filterInterviewQuestions(INTERVIEW_QUESTIONS, {
      track: 'all',
      activeTracks: [...pair],
      category: 'all',
      query: '',
    });
    assert.ok(bank.some((q) => q.track === 'eng'));
    assert.ok(bank.some((q) => q.track === 'design'));
    assert.ok(!bank.some((q) => q.track === 'hr' || q.track === 'pm'));

    assert.equal(classifyJobTrack('Senior Software Engineer, Cloud'), 'eng');
    assert.equal(classifyJobTrack('Staff Product Designer, Workspace'), 'design');

    const john = resolveUserProfile('John Doe');
    const contacts = buildFeaturedContactsForProfile(john, [...pair]);
    assert.ok(contacts.some((c) => c.teamFocus === 'eng'));
    assert.ok(contacts.some((c) => c.teamFocus === 'design'));
    assert.ok(!contacts.some((c) => c.teamFocus === 'hr' || c.teamFocus === 'pm'));

    const presets = buildDiscoveryPresetsForProfile(john, [...pair]);
    assert.ok(presets.some((p) => p.track === 'eng'));
    assert.ok(presets.some((p) => p.track === 'design'));
    assert.ok(!presets.some((p) => p.track === 'hr' || p.track === 'pm'));
  });
});

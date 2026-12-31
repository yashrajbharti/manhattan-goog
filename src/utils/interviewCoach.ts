import {
  DEFAULT_ACTIVE_TRACKS,
  type ActiveTracksPair,
  type InterviewJudgeFeedback,
  type InterviewQuestion,
  type JobTrack,
} from '../types';
import { ROLE_CATEGORY_BY_TRACK } from './tracks';
import {
  aiComputeAnswerRelevance,
  aiPolishInterviewAnswer,
  aiTranscribeAudioInBrowser,
} from './aiClient';
import type { AppLanguage } from './i18n';

export interface LocalSpeechAnalysis {
  wordCount: number;
  estimatedSeconds: number;
  matchedTerms: string[];
  missedTerms: string[];
  fillerCounts: Array<{ word: string; count: number }>;
  totalFillers: number;
  mostUsedWords: Array<{ word: string; count: number }>;
  hasQuantifiedMetric: boolean;
  hasStarSignals: {
    situation: boolean;
    action: boolean;
    result: boolean;
  };
}

const FILLER_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'um', regex: /\bum+\b/gi },
  { label: 'uh', regex: /\buh+\b/gi },
  { label: 'like', regex: /\blike\b/gi },
  { label: 'basically', regex: /\bbasically\b/gi },
  { label: 'actually', regex: /\bactually\b/gi },
  { label: 'you know', regex: /\byou know\b/gi },
  { label: 'sort of', regex: /\bsort of\b/gi },
  { label: 'kind of', regex: /\bkind of\b/gi },
  { label: 'literally', regex: /\bliterally\b/gi },
  { label: 'just', regex: /\bjust\b/gi },
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'were', 'was',
  'are', 'but', 'not', 'you', 'your', 'they', 'their', 'them', 'our', 'out',
  'into', 'about', 'what', 'when', 'where', 'which', 'while', 'would', 'could',
  'should', 'there', 'then', 'than', 'also', 'very', 'more', 'some', 'such',
  'been', 'being', 'will', 'each', 'make', 'made', 'had', 'has', 'all', 'can',
  'how', 'who', 'why', 'its', 'one', 'two', 'first', 'over', 'after', 'before',
]);

export function analyzeSpokenAnswerLocally(
  answer: string,
  keyTerms: string[] = []
): LocalSpeechAnalysis {
  const cleaned = answer.trim();
  if (!cleaned) {
    return {
      wordCount: 0,
      estimatedSeconds: 0,
      matchedTerms: [],
      missedTerms: [...keyTerms],
      fillerCounts: [],
      totalFillers: 0,
      mostUsedWords: [],
      hasQuantifiedMetric: false,
      hasStarSignals: { situation: false, action: false, result: false },
    };
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  // Average natural interview speaking pace ~135 words/min (~2.25 words/sec)
  const estimatedSeconds = Math.max(1, Math.round(wordCount / 2.25));

  const lower = cleaned.toLowerCase();

  const matchedTerms: string[] = [];
  const missedTerms: string[] = [];
  for (const term of keyTerms) {
    const normalized = term.toLowerCase().trim();
    if (!normalized) continue;
    // Match full phrase or root stem (first 5+ chars for longer single words)
    const root =
      !normalized.includes(' ') && normalized.length >= 6
        ? normalized.slice(0, normalized.length - 1)
        : normalized;
    if (lower.includes(normalized) || lower.includes(root)) {
      matchedTerms.push(term);
    } else {
      missedTerms.push(term);
    }
  }

  const fillerCounts: Array<{ word: string; count: number }> = [];
  let totalFillers = 0;
  for (const f of FILLER_PATTERNS) {
    const matches = cleaned.match(f.regex);
    if (matches && matches.length > 0) {
      fillerCounts.push({ word: f.label, count: matches.length });
      totalFillers += matches.length;
    }
  }
  fillerCounts.sort((a, b) => b.count - a.count);

  const freq = new Map<string, number>();
  for (const raw of words) {
    const w = raw.toLowerCase().replace(/[^a-z0-9'-]/g, '');
    if (w.length < 4 || STOP_WORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const mostUsedWords = Array.from(freq.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  const hasQuantifiedMetric = /\b\d+(%|x|\+|\s*(weeks?|days?|months?|hours?|people|hires?|teams?|quarters?|minutes?))?\b/i.test(
    cleaned
  );

  const hasStarSignals = {
    situation: /\b(when|during|while|at my|in my|situation|faced|noticed|challenge|project)\b/i.test(cleaned),
    action: /\b(i\s+(led|built|created|designed|proposed|aligned|coordinated|partnered|implemented|set up|organized|scheduled|reviewed|met|listened|escalated|coached|standardized|mapped))\b/i.test(
      cleaned
    ),
    result: /\b(result|outcome|reduced|improved|increased|cut|saved|launched|achieved|dropped|jumped|so that|within|on time|on schedule|100%)\b/i.test(
      cleaned
    ),
  };

  return {
    wordCount,
    estimatedSeconds,
    matchedTerms,
    missedTerms,
    fillerCounts,
    totalFillers,
    mostUsedWords,
    hasQuantifiedMetric,
    hasStarSignals,
  };
}

export const COMPLETED_QUESTIONS_STORAGE_KEY = 'gdesk_completed_interview_questions_v1';

export function toggleCompletedQuestionId(
  completedIds: string[],
  questionId: string
): string[] {
  if (completedIds.includes(questionId)) {
    return completedIds.filter((id) => id !== questionId);
  }
  return [...completedIds, questionId];
}

export function filterInterviewQuestions(
  questions: InterviewQuestion[],
  opts: {
    track: JobTrack | 'all';
    activeTracks?: ActiveTracksPair;
    category: InterviewQuestion['category'] | 'all';
    query: string;
    completedIds?: string[];
    hideCompleted?: boolean;
  }
): InterviewQuestion[] {
  const q = opts.query.trim().toLowerCase();
  const completedSet = new Set(opts.completedIds ?? []);
  const activeTracks = opts.activeTracks ?? DEFAULT_ACTIVE_TRACKS;
  return questions.filter((item) => {
    if (opts.track === 'all') {
      if (item.track !== 'both' && !activeTracks.includes(item.track)) {
        return false;
      }
    } else if (item.track !== 'both' && item.track !== opts.track) {
      return false;
    }
    if (opts.category !== 'all' && item.category !== opts.category) return false;
    if (opts.hideCompleted && completedSet.has(item.id)) return false;
    if (!q) return true;
    const blob = [
      item.question,
      item.sampleAnswer,
      item.whyAsked,
      ...item.keyTerms,
      ...item.talkingPoints,
    ]
      .join(' ')
      .toLowerCase();
    return blob.includes(q);
  });
}

/**
 * Picks a balanced 5-question Interview Warmup session (Background, Behavioral,
 * Role-Related, Situational, Googleyness), prioritizing unpracticed & uncompleted questions.
 */
export function pickWarmupSession(
  questions: InterviewQuestion[],
  track: JobTrack | 'all',
  count = 5,
  practicedIds: string[] = [],
  seedOffset = 0,
  completedIds: string[] = [],
  activeTracks: ActiveTracksPair = DEFAULT_ACTIVE_TRACKS
): InterviewQuestion[] {
  const doneSet = new Set([...practicedIds, ...completedIds]);
  const completedSet = new Set(completedIds);
  const eligible = questions.filter((q) => {
    if (track === 'all') {
      return q.track === 'both' || activeTracks.includes(q.track);
    }
    return q.track === 'both' || q.track === track;
  });

  const targetCategories: Array<InterviewQuestion['category']> =
    track === 'all'
      ? [
          'background',
          ROLE_CATEGORY_BY_TRACK[activeTracks[0]],
          ROLE_CATEGORY_BY_TRACK[activeTracks[1]],
          'behavioral',
          'googleyness',
        ]
      : ['background', ROLE_CATEGORY_BY_TRACK[track], 'behavioral', 'situational', 'googleyness'];

  const picked: InterviewQuestion[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < Math.min(count, targetCategories.length); i++) {
    const cat = targetCategories[i];
    const pool = eligible.filter((q) => q.category === cat && !usedIds.has(q.id));
    if (pool.length === 0) continue;
    const fresh = pool.filter((q) => !doneSet.has(q.id));
    const notCompleted = pool.filter((q) => !completedSet.has(q.id));
    const source = fresh.length > 0 ? fresh : notCompleted.length > 0 ? notCompleted : pool;
    const chosen = source[(seedOffset + i) % source.length];
    picked.push(chosen);
    usedIds.add(chosen.id);
  }

  // Top up if count > 5 or a category was empty
  if (picked.length < count) {
    const remaining = eligible.filter((q) => !usedIds.has(q.id));
    const sorted = [
      ...remaining.filter((q) => !doneSet.has(q.id)),
      ...remaining.filter((q) => doneSet.has(q.id) && !completedSet.has(q.id)),
      ...remaining.filter((q) => completedSet.has(q.id)),
    ];
    for (const q of sorted) {
      if (picked.length >= count) break;
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  return picked;
}

const GOOGLEYNESS_COLLAB_RE =
  /\b(partnered|aligned|listened|collaborat\w*|cross-functional|empathy|inclusive|inclusion|psychological safety|consensus|feedback|mentor\w*|coach\w*|respect\w*|team\w*|stakeholder\w*)\b/gi;
const GOOGLEYNESS_OWNER_RE =
  /\b(owned|ownership|initiated|proactive\w*|stepped up|accountab\w*|proposed|volunteered|transparent\w*|trade-off\w*|ambigu\w*|iterat\w*|retrospective|blameless|learned|data-driven)\b/gi;
const FILLER_STRIP_RE = /\b(um+|uh+|basically|literally|you know|sort of|kind of)\b,?\s*/gi;

const WORKPLACE_CONTEXT_RE =
  /\b(team\w*|manager\w*|stakeholder\w*|client\w*|customer\w*|employee\w*|candidate\w*|recruiter\w*|hiring|hire[ds]?|onboard\w*|project\w*|program\w*|roadmap\w*|deadline\w*|deliverable\w*|milestone\w*|sprint\w*|launch\w*|process\w*|workflow\w*|polic(?:y|ies)|compliance|audit\w*|metric\w*|kpi\w*|okr\w*|sla\w*|slo\w*|dashboard\w*|spreadsheet\w*|hris|budget\w*|scope|risk\w*|escalat\w*|conflict\w*|disagree\w*|feedback|colleague\w*|coworker\w*|leadership|exec\w*|cross-functional|engineer\w*|designer\w*|design\w*|product\w*|operations?|quarter\w*|q[1-4]|organization\w*|company|role\w*|career\w*|interview\w*|google|promotion\w*|train(?:ing|ed)|mentor\w*|coach\w*|priorit\w*|trade-?off\w*|ambigu\w*|root cause|retrospective\w*|postmortem\w*|automat\w*|data|report\w*|sql|nosql|python|typescript|javascript|react|golang|excel|jira|asana|figma|slack|doc\w*|ticket\w*|queue\w*|backlog|intake|rework|handoff\w*|vendor\w*|legal|hr|pm|payroll|benefit\w*|review\w*|release\w*|bug\w*|qa|api\w*|grpc|rest|cache|caching|latency|p95|p99|database\w*|schema|migration\w*|kubernetes|docker|ci\/cd|deploy\w*|rollback|incident\w*|outage\w*|observability|trace\w*|telemetry|prototyp\w*|wireframe\w*|usability|accessibility|wcag|a11y|research\w*|critique\w*|token\w*|component\w*|hierarchy|interface\w*|ux|ui|rfc\w*)\b/gi;

const RELEVANCE_STOP_WORDS = new Set([
  ...STOP_WORDS,
  'time', 'times', 'tell', 'describe', 'share', 'example', 'walk', 'through',
  'situation', 'something', 'things', 'thing', 'really', 'nice', 'good', 'great',
  'best', 'better', 'everyone', 'loved', 'love', 'like', 'enjoy', 'happy', 'always',
  'never', 'around', 'because', 'last', 'next', 'past', 'year', 'week', 'weeks',
  'month', 'months', 'days', 'hours', 'minutes', 'seconds', 'dollars', 'money',
  'started', 'finished', 'ready', 'helped', 'worked', 'working', 'partnered',
  'built', 'build', 'result', 'results', 'saved', 'save', 'within', 'going',
  'went', 'came', 'come', 'give', 'gave', 'take', 'took', 'keep', 'kept',
  'used', 'using', 'think', 'thought', 'know', 'knew', 'want', 'wanted',
  'need', 'needed', 'feel', 'felt', 'look', 'looked', 'find', 'found',
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
  'weekend', 'weekends', 'morning', 'evening', 'night', 'today', 'yesterday',
  'talk', 'talked', 'said', 'saying', 'told', 'asked', 'person', 'people',
  'handle', 'handled', 'approach', 'different', 'important', 'specific',
]);

const SHORT_DOMAIN_TOKENS = new Set([
  'hr', 'pm', 'qa', 'ui', 'ux', 'ai', 'ml', 'sql', 'kpi', 'okr', 'sla', 'slo', 'roi',
  'ats', 'pii', 'ada', 'eeo', 'i-9', 'w-4', 'e-verify', 'q1', 'q2', 'q3', 'q4',
  'api', 'sdk', 'css', 'dom', 'sre', 'rfc', 'uxr', 'a11y', 'wcag', 'lcp', 'inp', 'p95', 'p99',
]);

function stemToken(raw: string): string {
  const token = raw.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  if (!token) return '';
  if (SHORT_DOMAIN_TOKENS.has(token)) return token;
  if (token.length < 4 || RELEVANCE_STOP_WORDS.has(token)) return '';
  if (/^\d+$/.test(token)) return '';
  if (token.length >= 7) {
    const stripped = token.replace(
      /(ingly|ation|ments|ment|ities|ness|ings|ing|ied|ies|ers|ed|es|s)$/,
      ''
    );
    if (stripped.length >= 4) return stripped;
  } else if (token.length >= 5) {
    const stripped = token.replace(/(ing|ed|es|s)$/, '');
    if (stripped.length >= 4) return stripped;
  }
  return token;
}

export function extractContentStems(text: string): Set<string> {
  const out = new Set<string>();
  if (!text) return out;
  const parts = text.toLowerCase().split(/[^a-z0-9-]+/);
  for (const part of parts) {
    if (!part) continue;
    const stemmed = stemToken(part);
    if (stemmed) out.add(stemmed);
  }
  return out;
}

export interface AnswerRelevanceAssessment {
  onTopic: boolean;
  score: number;
  method: 'semantic' | 'lexical';
  lexicalScore: number;
  workplaceHits: number;
  questionOverlap: number;
  talkingPointOverlap: number;
  sampleOverlap: number;
}

export function assessAnswerRelevance(
  payload: {
    question: string;
    whyAsked?: string;
    answer: string;
    keyTerms: string[];
    talkingPoints: string[];
    sampleAnswer?: string;
    semanticSimilarity?: number;
  },
  analysis: LocalSpeechAnalysis
): AnswerRelevanceAssessment {
  const answerStems = extractContentStems(payload.answer);
  const questionStems = extractContentStems(`${payload.question} ${payload.whyAsked ?? ''}`);
  const sampleStems = extractContentStems(payload.sampleAnswer ?? '');

  let questionOverlap = 0;
  for (const stem of questionStems) {
    if (answerStems.has(stem)) questionOverlap += 1;
  }

  let sampleOverlap = 0;
  for (const stem of sampleStems) {
    if (answerStems.has(stem)) sampleOverlap += 1;
  }

  let talkingPointOverlap = 0;
  for (const tp of payload.talkingPoints) {
    const tpStems = extractContentStems(tp);
    let hit = false;
    for (const stem of tpStems) {
      if (answerStems.has(stem)) {
        hit = true;
        break;
      }
    }
    if (hit) talkingPointOverlap += 1;
  }

  const keyTermHits = analysis.matchedTerms.length;
  const workplaceHits = new Set(
    (payload.answer.match(WORKPLACE_CONTEXT_RE) ?? []).map((w) => w.toLowerCase())
  ).size;

  const termComponent = Math.min(1, keyTermHits / 3) * 0.34;
  const tpComponent =
    payload.talkingPoints.length > 0
      ? Math.min(1, talkingPointOverlap / Math.min(3, payload.talkingPoints.length)) * 0.24
      : 0;
  const qComponent =
    questionStems.size > 0
      ? Math.min(1, questionOverlap / Math.min(3, questionStems.size)) * 0.22
      : 0;
  const sampleComponent =
    sampleStems.size > 0
      ? Math.min(1, sampleOverlap / Math.min(5, sampleStems.size)) * 0.1
      : 0;
  const workComponent = Math.min(1, workplaceHits / 3) * 0.2;

  const lexicalScore = clampScore(
    Math.round(
      (termComponent + tpComponent + qComponent + sampleComponent + workComponent) * 1000
    ) / 1000,
    0,
    1
  );

  // Short fragments (< 14 words) are judged as "Too Brief" rather than "Off-Topic"
  // unless an embedding model explicitly confirms severe semantic mismatch.
  const hasSemantic =
    typeof payload.semanticSimilarity === 'number' && Number.isFinite(payload.semanticSimilarity);

  if (hasSemantic) {
    const sim = clampScore(Math.round(payload.semanticSimilarity! * 1000) / 1000, 0, 1);
    if (analysis.wordCount < 14) {
      const clearlyUnrelated =
        sim < 0.18 && keyTermHits === 0 && questionOverlap === 0 && workplaceHits === 0;
      return {
        onTopic: !clearlyUnrelated,
        score: sim,
        method: 'semantic',
        lexicalScore,
        workplaceHits,
        questionOverlap,
        talkingPointOverlap,
        sampleOverlap,
      };
    }

    let onTopic: boolean;
    if (sim >= 0.34) {
      onTopic = true;
    } else if (sim < 0.24) {
      onTopic = keyTermHits >= 2 && workplaceHits >= 2;
    } else {
      onTopic =
        keyTermHits >= 1 ||
        talkingPointOverlap >= 1 ||
        (questionOverlap >= 1 && workplaceHits >= 1) ||
        workplaceHits >= 3;
    }

    return {
      onTopic,
      score: sim,
      method: 'semantic',
      lexicalScore,
      workplaceHits,
      questionOverlap,
      talkingPointOverlap,
      sampleOverlap,
    };
  }

  if (analysis.wordCount < 14) {
    return {
      onTopic: true,
      score: lexicalScore,
      method: 'lexical',
      lexicalScore,
      workplaceHits,
      questionOverlap,
      talkingPointOverlap,
      sampleOverlap,
    };
  }

  const hasDirectPromptSignal =
    keyTermHits >= 1 ||
    talkingPointOverlap >= 1 ||
    questionOverlap >= 1 ||
    sampleOverlap >= 2;
  const onTopic = hasDirectPromptSignal
    ? workplaceHits >= 1 || keyTermHits >= 1 || questionOverlap >= 1 || talkingPointOverlap >= 2
    : workplaceHits >= 3;

  return {
    onTopic,
    score: lexicalScore,
    method: 'lexical',
    lexicalScore,
    workplaceHits,
    questionOverlap,
    talkingPointOverlap,
    sampleOverlap,
  };
}

function buildOffTopicStarterSample(
  question: string,
  talkingPoints: string[],
  keyTerms: string[],
  lang: AppLanguage
): string {
  const cleanPoints = talkingPoints
    .slice(0, 2)
    .map((tp) => tp.trim().replace(/\.$/, ''))
    .filter(Boolean);
  if (lang === 'uk') {
    const guide =
      cleanPoints.length > 0
        ? `Орієнтуйтеся на ці акценти: ${cleanPoints.join('; ')}.`
        : keyTerms.length > 0
          ? `Прив’яжіть приклад до: ${keyTerms.slice(0, 3).join(', ')}.`
          : '';
    return `Поверніться безпосередньо до запитання («${question}»): коротко опишіть реальний робочий контекст (Situation), ваші конкретні кроки (Action) та вимірюваний результат у цифрах (Result). ${guide}`.trim();
  }
  const guide =
    cleanPoints.length > 0
      ? `Focus directly on these angles: ${cleanPoints.join('; ')}.`
      : keyTerms.length > 0
        ? `Anchor your story around: ${keyTerms.slice(0, 3).join(', ')}.`
        : '';
  return `Pivot directly back to "${question}": open with a real work or project context (Situation), walk through the exact steps you owned (Action), and close with a measurable outcome (Result). ${guide}`.trim();
}

function buildOffTopicFollowUp(question: string, lang: AppLanguage): string {
  return lang === 'uk'
    ? `Повернімося безпосередньо до запитання: який реальний робочий або проєктний приклад ви можете навести у відповідь на «${question}»?`
    : `Let's reset and answer the interviewer's prompt directly: what specific work or project example best answers "${question}"?`;
}

function clampScore(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildLocalPolishedSample(
  answer: string,
  analysis: LocalSpeechAnalysis,
  talkingPoints: string[]
): string {
  const cleaned = answer
    .replace(FILLER_STRIP_RE, '')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const cap = s.charAt(0).toUpperCase() + s.slice(1);
      return /[.!?]$/.test(cap) ? cap : `${cap}.`;
    });

  const core = sentences.slice(0, 4).join(' ');
  const addons: string[] = [];

  if (!analysis.hasStarSignals.result || !analysis.hasQuantifiedMetric) {
    addons.push(
      'As a measurable result, this improved team turnaround time and gave stakeholders clear, reliable visibility.'
    );
  }
  if (!analysis.hasStarSignals.action && talkingPoints[0]) {
    addons.push(`To drive alignment, I focused directly on ${talkingPoints[0].toLowerCase().replace(/\.$/, '')}.`);
  }

  return [core, ...addons].filter(Boolean).join(' ').trim();
}

function buildTailoredFollowUp(
  category: string,
  analysis: LocalSpeechAnalysis,
  lang: AppLanguage
): string {
  if (!analysis.hasQuantifiedMetric) {
    return lang === 'uk'
      ? 'Якою конкретною метрикою ви вимірювали успіх і як змінилися показники до та після?'
      : 'What specific metric did you track to measure success, and what changed before versus after?';
  }
  if (!analysis.hasStarSignals.result) {
    return lang === 'uk'
      ? 'Яким був фінальний вимірюваний результат для команди чи бізнесу, і що б ви зробили інакше вдруге?'
      : 'What was the final measurable outcome for the team, and what would you do differently next time?';
  }
  switch (category) {
    case 'hr_role':
      return lang === 'uk'
        ? 'Як би ви адаптували цей підхід для розподіленої команди Google у кількох часових поясах із різними правилами комплаєнсу?'
        : 'How would you scale this People Ops approach across distributed Google NYC and Remote teams with varying compliance rules?';
    case 'pm_role':
      return lang === 'uk'
        ? 'Який найскладніший компроміс між термінами, обсягом і якістю вам довелося узгодити зі стейкхолдерами?'
        : 'What was the toughest trade-off between timeline, scope, and quality you had to negotiate with senior stakeholders?';
    case 'situational':
      return lang === 'uk'
        ? 'Що б ви змінили у своєму плані, якби ключовий партнер раптово відмовився підтримувати запропонований підхід?'
        : 'How would your plan change if a key partner pushed back strongly against your proposal two weeks before launch?';
    case 'googleyness':
      return lang === 'uk'
        ? 'Як ви переконалися, що тихіші або віддалені учасники команди також були почуті під час прийняття рішення?'
        : 'How did you ensure quieter or remote teammates felt safe speaking up and shaping the final decision?';
    default:
      return lang === 'uk'
        ? 'Яку головну перешкоду чи незгоду ви зустріли в цій ситуації та як саме переконали опонентів?'
        : 'What was the biggest pushback or risk you encountered in that situation, and how did you earn alignment?';
  }
}

/**
 * Deterministic, zero-hallucination Google Interview Rubric evaluator
 * (Clarity, STAR Structure, Role-Related Knowledge, Googleyness).
 * Runs 100% locally in the browser and in Node tests.
 */
export function evaluateInterviewAnswerLocally(payload: {
  question: string;
  whyAsked?: string;
  category: string;
  track: string;
  answer: string;
  keyTerms: string[];
  talkingPoints: string[];
  sampleAnswer?: string;
  semanticSimilarity?: number;
  lang: AppLanguage;
}): InterviewJudgeFeedback {
  const analysis = analyzeSpokenAnswerLocally(payload.answer, payload.keyTerms);
  const relevance = assessAnswerRelevance(payload, analysis);
  const uk = payload.lang === 'uk';

  // 1. Clarity (1-5): pacing sweet spot (40-190 words), low filler ratio, concise delivery
  const fillerRatio = analysis.wordCount > 0 ? analysis.totalFillers / analysis.wordCount : 0;
  let clarity = 3;
  if (analysis.wordCount >= 45 && analysis.wordCount <= 190) clarity += 1;
  else if (analysis.wordCount < 22) clarity -= 1.5;
  else if (analysis.wordCount > 260) clarity -= 0.5;
  if (analysis.totalFillers === 0 && analysis.wordCount >= 30) clarity += 1;
  else if (fillerRatio > 0.06) clarity -= 1;
  else if (analysis.totalFillers <= 2 && analysis.wordCount >= 45) clarity += 0.5;
  if (analysis.mostUsedWords.length >= 3) clarity -= 0.5;
  clarity = clampScore(Math.round(clarity), 1, 5);

  // 2. STAR Structure (1-5): Situation + Action + Result + Quantified Metric
  const starCount =
    Number(analysis.hasStarSignals.situation) +
    Number(analysis.hasStarSignals.action) +
    Number(analysis.hasStarSignals.result);
  let structure = 1 + starCount + (analysis.hasQuantifiedMetric ? 1 : 0);
  if (analysis.wordCount < 20) structure = Math.min(structure, 2);
  structure = clampScore(Math.round(structure), 1, 5);

  // 3. Role-Related Knowledge (1-5): keyTerms hit rate + talkingPoints overlap + semantic relevance
  const termRatio =
    payload.keyTerms.length > 0
      ? analysis.matchedTerms.length / Math.min(payload.keyTerms.length, 6)
      : 0.5;
  const answerStems = extractContentStems(payload.answer);
  const addressedTalkingPoints: string[] = [];
  const unaddressedTalkingPoints: string[] = [];
  for (const tp of payload.talkingPoints) {
    const tpStems = extractContentStems(tp);
    let hit = false;
    for (const stem of tpStems) {
      if (answerStems.has(stem)) {
        hit = true;
        break;
      }
    }
    if (hit) addressedTalkingPoints.push(tp);
    else unaddressedTalkingPoints.push(tp);
  }
  const tpRatio =
    payload.talkingPoints.length > 0
      ? addressedTalkingPoints.length / payload.talkingPoints.length
      : 0.5;

  let roleKnowledge = 1.5 + termRatio * 2.2 + tpRatio * 1.4;
  if (relevance.method === 'semantic' && relevance.score >= 0.48) {
    roleKnowledge += 0.5;
  }
  if (analysis.hasQuantifiedMetric) roleKnowledge += 0.3;
  if (analysis.wordCount < 20) roleKnowledge = Math.min(roleKnowledge, 2);
  roleKnowledge = clampScore(Math.round(roleKnowledge), 1, 5);

  // 4. Googleyness (1-5): collaboration, empathy, ownership, ambiguity navigation
  const collabHits = new Set(
    (payload.answer.match(GOOGLEYNESS_COLLAB_RE) ?? []).map((w) => w.toLowerCase())
  ).size;
  const ownerHits = new Set(
    (payload.answer.match(GOOGLEYNESS_OWNER_RE) ?? []).map((w) => w.toLowerCase())
  ).size;
  let googleyness =
    2 +
    Math.min(1.5, collabHits * 0.65) +
    Math.min(1.5, ownerHits * 0.65) +
    (analysis.hasStarSignals.action ? 0.3 : 0);
  if (analysis.wordCount < 20) googleyness = Math.min(googleyness, 2);
  googleyness = clampScore(Math.round(googleyness), 1, 5);

  // Hard off-topic gate: never award Hire/Strong Hire or false praise for off-topic speech
  if (!relevance.onTopic) {
    const cappedClarity = clampScore(Math.min(clarity, 2), 1, 2);
    const cappedStructure = clampScore(Math.min(structure, 2), 1, 2);
    const cappedRole = 1;
    const cappedGoogleyness = 1;
    const cappedOverall = clampScore(
      Math.round(((cappedClarity + cappedStructure + cappedRole + cappedGoogleyness) / 4) * 2 * 10) /
        10,
      1,
      3
    );

    const shortPrompt =
      payload.question.length > 96
        ? `${payload.question.slice(0, 93).trim()}...`
        : payload.question;

    const offTopicStrengths: string[] = [];
    if (analysis.totalFillers === 0 && analysis.wordCount >= 25) {
      offTopicStrengths.push(
        uk
          ? `Вільна подача без слів-паразитів (~${analysis.estimatedSeconds} с) — тепер спрямуйте цю ж впевненість у релевантний робочий приклад.`
          : `Smooth delivery with zero filler words (~${analysis.estimatedSeconds}s)—now channel that same poise into an example that directly answers the question.`
      );
    } else {
      offTopicStrengths.push(
        uk
          ? 'Ви швидко сформулювали думку — тепер сфокусуйтеся саме на суті інтерв’ю-запитання.'
          : 'You spoke freely without freezing—now refocus your next attempt directly on what the interviewer asked.'
      );
    }

    const offTopicImprovements: string[] = [
      uk
        ? `Відповідайте безпосередньо на поставлене запитання («${shortPrompt}»), спираючись на реальний робочий або проєктний досвід.`
        : `Answer the actual question asked ("${shortPrompt}") using a concrete work, internship, or project example.`,
    ];
    if (payload.talkingPoints.length > 0) {
      offTopicImprovements.push(
        uk
          ? `Орієнтуйтеся на ключові акценти, які шукає інтерв’юер: ${payload.talkingPoints.slice(0, 2).join(' · ')}.`
          : `Anchor on what Google interviewers look for here: ${payload.talkingPoints.slice(0, 2).join(' · ')}.`
      );
    }
    if (payload.keyTerms.length > 0) {
      offTopicImprovements.push(
        uk
          ? `Якщо це відповідає вашому досвіду, зачепіть релевантні поняття ролі: ${payload.keyTerms.slice(0, 4).join(', ')}.`
          : `Ground your answer in role-relevant concepts where truthful: ${payload.keyTerms.slice(0, 4).join(', ')}.`
      );
    }

    const offTopicSummary = uk
      ? `Ця відповідь виглядає не по темі запитання («${shortPrompt}», ${cappedOverall}/10). Навіть із плавною подачею інтерв’юер Google оцінить нерелевантну розповідь як No Hire — перебудуйте відповідь навколо реального робочого прикладу за структурою STAR.`
      : `This response appears off-topic for "${shortPrompt}" (${cappedOverall}/10). Even with smooth pacing, a Google interviewer cannot award credit when the story doesn't address the prompt—pivot to a concrete work or project example that directly answers the question.`;

    return {
      overallScore: cappedOverall,
      verdict: 'Off-Topic',
      summary: offTopicSummary,
      rubricScores: {
        clarity: cappedClarity,
        structure: cappedStructure,
        roleKnowledge: cappedRole,
        googleyness: cappedGoogleyness,
      },
      strengths: offTopicStrengths,
      improvements: offTopicImprovements.slice(0, 3),
      matchedTerms: analysis.matchedTerms,
      missingPoints:
        payload.talkingPoints.length > 0
          ? payload.talkingPoints.slice(0, 3)
          : payload.keyTerms.slice(0, 3).map((term) =>
              uk ? `Розкрити аспект: ${term}` : `Address directly: ${term}`
            ),
      polishedSample: buildOffTopicStarterSample(
        payload.question,
        payload.talkingPoints,
        payload.keyTerms,
        payload.lang
      ),
      followUpQuestion: buildOffTopicFollowUp(payload.question, payload.lang),
      relevance: {
        onTopic: false,
        score: relevance.score,
        method: relevance.method,
      },
    };
  }

  const avgFive = (clarity + structure + roleKnowledge + googleyness) / 4;
  const overallScore = clampScore(Math.round(avgFive * 2 * 10) / 10, 1, 10);

  let verdict: InterviewJudgeFeedback['verdict'];
  if (analysis.wordCount < 22 || overallScore < 4.5) {
    verdict = 'Too Brief';
  } else if (overallScore >= 8.2) {
    verdict = 'Strong Hire Signal';
  } else if (overallScore >= 6.4) {
    verdict = 'Hire Signal';
  } else {
    verdict = 'Needs Polish';
  }

  // Concrete Strengths
  const strengths: string[] = [];
  if (starCount === 3) {
    strengths.push(
      uk
        ? 'Чітка структура STAR: ви послідовно описали контекст, власні дії та результат.'
        : 'Strong STAR arc: you clearly connected the situation, your direct actions, and the outcome.'
    );
  } else if (analysis.hasStarSignals.action) {
    strengths.push(
      uk
        ? 'Ви чітко підкреслили особисту відповідальність і конкретні дії (“I led / built / aligned”).'
        : 'Clear personal ownership—you highlighted the specific actions you personally drove.'
    );
  }
  if (analysis.hasQuantifiedMetric) {
    strengths.push(
      uk
        ? 'Підкріпили відповідь конкретними цифрами та вимірюваним результатом.'
        : 'Grounded your impact with concrete metrics, making your outcome credible and memorable.'
    );
  }
  if (analysis.matchedTerms.length >= 2) {
    strengths.push(
      uk
        ? `Природно використали ключові терміни ролі: ${analysis.matchedTerms.slice(0, 4).join(', ')}.`
        : `Naturally wove in role-relevant terms: ${analysis.matchedTerms.slice(0, 4).join(', ')}.`
    );
  }
  if (analysis.totalFillers === 0 && analysis.wordCount >= 35) {
    strengths.push(
      uk
        ? `Чиста подача без слів-паразитів і комфортний темп (~${analysis.estimatedSeconds} с).`
        : `Clean, confident delivery with zero filler words and a focused ~${analysis.estimatedSeconds}s pace.`
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      uk
        ? 'Гарний початок — відповідь сфокусована на суті запитання.'
        : 'Solid starting point that stays focused on the core interview prompt.'
    );
  }

  // Actionable Improvements
  const improvements: string[] = [];
  if (analysis.wordCount < 40) {
    improvements.push(
      uk
        ? `Відповідь досить коротка (${analysis.wordCount} слів / ~${analysis.estimatedSeconds} с) — розгорніть до 60–140 слів (30–60 с) з конкретним прикладом.`
        : `Your answer is brief (${analysis.wordCount} words / ~${analysis.estimatedSeconds}s)—aim for 60–140 words (30–60s) with one concrete example.`
    );
  } else if (analysis.wordCount > 220) {
    improvements.push(
      uk
        ? `Спробуйте скоротити відповідь (${analysis.wordCount} слів / ~${analysis.estimatedSeconds} с) до 60–90 секунд, винісши результат у фінальне речення.`
        : `Trim the response (${analysis.wordCount} words / ~${analysis.estimatedSeconds}s) toward 60–90 seconds so your key outcome lands crisply.`
    );
  }
  if (!analysis.hasQuantifiedMetric) {
    improvements.push(
      uk
        ? 'Додайте хоча б одну цифру результату (напр., % економії часу, кількість людей чи скорочення помилок).'
        : 'Add at least one quantified result (e.g. % time saved, team size affected, SLA improvement, or error reduction).'
    );
  }
  if (!analysis.hasStarSignals.result) {
    improvements.push(
      uk
        ? 'Завершіть відповідь чітким підсумком: що саме змінилося для команди, стейкхолдерів або бізнесу.'
        : 'Close with a sharper Result statement explaining what concretely improved for the team or business.'
    );
  }
  if (analysis.totalFillers > 0) {
    const topFillers = analysis.fillerCounts
      .slice(0, 3)
      .map((f) => `"${f.word}" ×${f.count}`)
      .join(', ');
    improvements.push(
      uk
        ? `Зменшіть слова-паразити (${topFillers}) — коротка пауза звучить значно впевненіше.`
        : `Cut filler words (${topFillers})—a half-second pause sounds noticeably more executive.`
    );
  }
  if (analysis.missedTerms.length > 0 && analysis.matchedTerms.length < 3) {
    improvements.push(
      uk
        ? `Посильте профільний словник, якщо це доречно до вашого досвіду: ${analysis.missedTerms.slice(0, 3).join(', ')}.`
        : `Consider weaving in role concepts where truthful: ${analysis.missedTerms.slice(0, 3).join(', ')}.`
    );
  }
  if (improvements.length === 0) {
    improvements.push(
      uk
        ? 'Коротко згадайте компроміс або ризик, який ви зважували — інтерв’юери Google дуже цінують таку глибину.'
        : 'Briefly mention one trade-off or risk you weighed—Google interviewers love seeing structured judgment.'
    );
  }

  const missingPoints =
    unaddressedTalkingPoints.length > 0
      ? unaddressedTalkingPoints.slice(0, 3)
      : analysis.missedTerms.slice(0, 3).map((term) =>
          uk ? `Розкрити аспект: ${term}` : `Highlight angle: ${term}`
        );

  const summary = uk
    ? verdict === 'Strong Hire Signal'
      ? `Сильна, структурована відповідь (~${analysis.estimatedSeconds} с) з чіткою власною роллю та вимірюваним результатом (${overallScore}/10). Додайте коротку згадку про компроміси, щоб звучати ще переконливіше на рівні Google.`
      : verdict === 'Hire Signal'
        ? `Переконлива відповідь (~${analysis.estimatedSeconds} с, ${overallScore}/10) із хорошою релевантністю до ролі. Підсильте фінальний результат цифрами та згадайте 1–2 пропущені акценти нижче.`
        : verdict === 'Needs Polish'
          ? `Гарна основа (${overallScore}/10), але відповіді бракує повної структури STAR та вимірюваного результату. Сфокусуйтеся на конкретних діях і цифрах впливу.`
          : `Відповідь занадто коротка (${analysis.wordCount} слів) для повної оцінки. Додайте контекст, ваші конкретні кроки та вимірюваний результат за структурою STAR.`
    : verdict === 'Strong Hire Signal'
      ? `Strong, well-paced answer (~${analysis.estimatedSeconds}s, ${overallScore}/10) with clear ownership, structured flow, and measurable impact. Briefly naming a trade-off you navigated would elevate it even further for Google interviewers.`
      : verdict === 'Hire Signal'
        ? `Solid interview response (~${analysis.estimatedSeconds}s, ${overallScore}/10) with clear role relevance. Tightening your quantified outcome and hitting one or two unaddressed talking points below will push this into Strong Hire territory.`
        : verdict === 'Needs Polish'
          ? `Good direction (${overallScore}/10), but a Google interviewer would probe for tighter STAR structure and clearer measurable impact. Sharpen your specific actions and close with concrete numbers.`
          : `Too brief (${analysis.wordCount} words) for an interviewer to score your depth reliably. Expand to 60–120 words covering the situation, what you specifically drove, and the measurable result.`;

  return {
    overallScore,
    verdict,
    summary,
    rubricScores: {
      clarity,
      structure,
      roleKnowledge,
      googleyness,
    },
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
    matchedTerms: analysis.matchedTerms,
    missingPoints,
    polishedSample: buildLocalPolishedSample(payload.answer, analysis, payload.talkingPoints),
    followUpQuestion: buildTailoredFollowUp(payload.category, analysis, payload.lang),
    relevance: {
      onTopic: true,
      score: relevance.score,
      method: relevance.method,
    },
  };
}

/**
 * 100% in-browser AI Interview Coach:
 * 1. Measures true semantic relevance via Xenova/all-MiniLM-L6-v2 embeddings in the
 *    Web Worker (falling back cleanly to the lexical/domain relevance gate offline).
 * 2. Scores all 4 Google rubrics deterministically and flags off-topic answers honestly.
 * 3. For on-topic answers, refines the coaching summary and spoken upgrade via
 *    SmolLM2-360M-Instruct in the Web Worker with instant local fallback.
 */
export async function judgeInterviewAnswer(payload: {
  question: string;
  whyAsked?: string;
  category: string;
  track: string;
  answer: string;
  keyTerms: string[];
  talkingPoints: string[];
  sampleAnswer?: string;
  lang: AppLanguage;
}): Promise<InterviewJudgeFeedback> {
  const canUseWorker =
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    payload.answer.trim().length >= 20;

  let semanticSimilarity: number | undefined;
  if (canUseWorker) {
    const references = [
      [payload.question, payload.whyAsked].filter(Boolean).join(' '),
      payload.talkingPoints.length > 0
        ? `${payload.question} ${payload.talkingPoints.join('. ')} ${payload.keyTerms.join(', ')}`
        : '',
      payload.sampleAnswer ?? '',
    ].filter((ref) => ref.trim().length > 0);

    try {
      const rel = await aiComputeAnswerRelevance({
        answer: payload.answer,
        references,
      });
      if (Number.isFinite(rel.maxSimilarity)) {
        semanticSimilarity = rel.maxSimilarity;
      }
    } catch {
      // Offline or model unavailable -> fall back cleanly to deterministic lexical gate
    }
  }

  const base = evaluateInterviewAnswerLocally({
    ...payload,
    semanticSimilarity,
  });

  // Never polish or praise off-topic answers, or ultra-short / non-browser inputs
  if (!canUseWorker || payload.answer.trim().length < 25 || base.verdict === 'Off-Topic') {
    return base;
  }

  const trackLabel =
    payload.track === 'hr'
      ? 'Google People Operations / HR'
      : payload.track === 'pm'
        ? 'Google Project / Program Manager'
        : 'Google HR & Project Management';

  try {
    const missed = payload.keyTerms.filter((t) => !base.matchedTerms.includes(t));
    const polished = await aiPolishInterviewAnswer({
      question: payload.question,
      answer: payload.answer,
      trackLabel,
      missedTerms: missed,
    });

    return {
      ...base,
      // Keep Ukrainian summary clean when UI is in Ukrainian; apply English AI polish cleanly
      summary:
        payload.lang === 'en' && polished.summary ? polished.summary : base.summary,
      polishedSample: polished.polishedSample || base.polishedSample,
    };
  } catch {
    // Offline or worker unavailable -> return grounded local rubric verdict seamlessly
    return base;
  }
}

/**
 * 100% in-browser fallback audio transcription using Whisper-tiny via Web Worker
 * when native browser SpeechRecognition is unavailable.
 */
export async function transcribeInterviewAudioBlob(audioBlob: Blob): Promise<string> {
  return aiTranscribeAudioInBrowser(audioBlob);
}

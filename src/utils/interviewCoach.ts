import type {
  InterviewJudgeFeedback,
  InterviewQuestion,
  JobTrack,
} from '../types';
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
    category: InterviewQuestion['category'] | 'all';
    query: string;
    completedIds?: string[];
    hideCompleted?: boolean;
  }
): InterviewQuestion[] {
  const q = opts.query.trim().toLowerCase();
  const completedSet = new Set(opts.completedIds ?? []);
  return questions.filter((item) => {
    if (opts.track !== 'all' && item.track !== 'both' && item.track !== opts.track) {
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
  completedIds: string[] = []
): InterviewQuestion[] {
  const doneSet = new Set([...practicedIds, ...completedIds]);
  const completedSet = new Set(completedIds);
  const eligible = questions.filter((q) => {
    if (track === 'all') return true;
    return q.track === 'both' || q.track === track;
  });

  const targetCategories: Array<InterviewQuestion['category']> =
    track === 'hr'
      ? ['background', 'hr_role', 'behavioral', 'situational', 'googleyness']
      : track === 'pm'
        ? ['background', 'pm_role', 'behavioral', 'situational', 'googleyness']
        : ['background', 'hr_role', 'pm_role', 'behavioral', 'googleyness'];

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

export async function judgeInterviewAnswer(payload: {
  question: string;
  category: string;
  track: string;
  answer: string;
  keyTerms: string[];
  talkingPoints: string[];
  lang: AppLanguage;
}): Promise<InterviewJudgeFeedback> {
  const res = await fetch('/api/interview/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    feedback?: InterviewJudgeFeedback;
    error?: string;
  };
  if (!res.ok || !data.feedback) {
    throw new Error(data.error || 'Unable to evaluate answer right now.');
  }
  return data.feedback;
}

export async function transcribeInterviewAudio(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const res = await fetch('/api/interview/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    transcript?: string;
    error?: string;
  };
  if (!res.ok || typeof data.transcript !== 'string') {
    throw new Error(data.error || 'Unable to transcribe audio right now.');
  }
  return data.transcript;
}

export async function synthesizeInterviewSpeech(
  text: string,
  signal?: AbortSignal
): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch('/api/interview/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  const data = (await res.json().catch(() => ({}))) as {
    audioBase64?: string;
    mimeType?: string;
    error?: string;
  };
  if (!res.ok || !data.audioBase64) {
    throw new Error(data.error || 'Unable to synthesize speech right now.');
  }
  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType || 'audio/wav',
  };
}

import { useEffect, useState } from 'react';
import type {
  CoverLetterTemplate,
  CoverLetterTone,
  JobListing,
  ResumeData,
  ResumeTailorStyle,
} from '../types';
import { applyResumeStyleToBase, tailorResumeForJob } from './tailor';

export type WorkerState = 'idle' | 'loading' | 'ready' | 'generating' | 'error';

export function cleanAiPlainText(raw: string): string {
  return (raw || '')
    .replace(/^```[\w-]*\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(
      /^(?:here(?:'s| is) (?:the |your )?(?:revised|updated|refined|tailored)[^:\n]*:\s*)/i,
      ''
    )
    .replace(/^["“]|["”]$/g, '')
    .trim();
}

export function parseCoverTemplateParts(
  raw: string,
  fallback: CoverLetterTemplate
): CoverLetterTemplate {
  const cleaned = cleanAiPlainText(raw);
  const openingMatch = cleaned.match(/OPENING:\s*([\s\S]*?)(?=\n\s*CLOSING:|$)/i);
  const closingMatch = cleaned.match(/CLOSING:\s*([\s\S]*?)(?=\n\s*SIGNOFF:|$)/i);
  const signOffMatch = cleaned.match(/SIGNOFF:\s*([^\n]+)/i);

  const opening = openingMatch?.[1]?.trim() || '';
  const closing = closingMatch?.[1]?.trim() || '';
  const signOff = signOffMatch?.[1]?.trim() || fallback.signOff;

  if (!opening && !closing && cleaned.length > 20) {
    const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
    const first = sentences.slice(0, 2).join(' ');
    const rest = sentences.slice(2, 4).join(' ');
    return {
      ...fallback,
      openingStyle: first || fallback.openingStyle,
      closingLine: rest || fallback.closingLine,
    };
  }

  return {
    ...fallback,
    openingStyle: opening || fallback.openingStyle,
    closingLine: closing || fallback.closingLine,
    signOff: signOff || fallback.signOff,
  };
}

// --- Shared reactive Web Worker state ---

interface WorkerSnapshot {
  workerState: WorkerState;
  workerProgress: number;
  workerStatusText: string;
}

const listeners = new Set<() => void>();

let snapshot: WorkerSnapshot = {
  workerState: 'idle',
  workerProgress: 0,
  workerStatusText: '',
};

function notify() {
  for (const fn of listeners) fn();
}

function updateSnapshot(patch: Partial<WorkerSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  notify();
}

// --- Dedicated background Web Worker singleton ---

let workerInstance: Worker | null = null;
const pendingRequests = new Map<
  string,
  { resolve: (text: string) => void; reject: (err: Error) => void }
>();
let requestCounter = 0;

function ensureWorker(): Worker {
  if (workerInstance) return workerInstance;
  if (typeof Worker === 'undefined') {
    throw new Error('Web Workers are not supported in this browser.');
  }

  const worker = new Worker(new URL('../workers/localAiWorker.ts', import.meta.url), {
    type: 'module',
  });

  worker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as {
      type: string;
      requestId?: string;
      percent?: number;
      status?: string;
      text?: string;
      error?: string;
    };
    if (!data) return;

    if (data.type === 'progress') {
      updateSnapshot({
        workerState: 'loading',
        workerProgress: typeof data.percent === 'number' ? data.percent : snapshot.workerProgress,
        workerStatusText: data.status || 'Loading in-browser AI...',
      });
    } else if (data.type === 'ready') {
      updateSnapshot({
        workerState: 'ready',
        workerProgress: 100,
        workerStatusText: 'Browser AI ready',
      });
    } else if (data.type === 'generating') {
      updateSnapshot({
        workerState: 'generating',
        workerStatusText: 'Writing in background worker...',
      });
    } else if (data.type === 'result' && data.requestId) {
      updateSnapshot({ workerState: 'ready', workerStatusText: 'Browser AI ready' });
      const pending = pendingRequests.get(data.requestId);
      if (pending) {
        pendingRequests.delete(data.requestId);
        pending.resolve(data.text || '');
      }
    } else if (data.type === 'error' && data.requestId) {
      updateSnapshot({ workerState: 'error', workerStatusText: '' });
      const pending = pendingRequests.get(data.requestId);
      if (pending) {
        pendingRequests.delete(data.requestId);
        pending.reject(new Error(data.error || 'In-browser AI generation failed.'));
      }
    } else if (data.type === 'init-error') {
      updateSnapshot({ workerState: 'error', workerStatusText: '' });
    }
  });

  worker.addEventListener('error', (err) => {
    updateSnapshot({ workerState: 'error', workerStatusText: '' });
    for (const [id, pending] of pendingRequests.entries()) {
      pendingRequests.delete(id);
      pending.reject(new Error(err.message || 'In-browser AI worker error.'));
    }
  });

  workerInstance = worker;
  return worker;
}

function runInBrowserWorker(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  maxNewTokens = 200,
  timeoutMs = 35_000
): Promise<string> {
  const worker = ensureWorker();
  const requestId = `req-${++requestCounter}`;
  if (snapshot.workerState === 'idle' || snapshot.workerState === 'error') {
    updateSnapshot({
      workerState: 'loading',
      workerProgress: 2,
      workerStatusText: 'Loading small AI in background worker...',
    });
  } else {
    updateSnapshot({
      workerState: 'generating',
      workerStatusText: 'Writing in background worker...',
    });
  }

  return new Promise<string>((resolve, reject) => {
    const timer =
      typeof window !== 'undefined' && timeoutMs > 0
        ? window.setTimeout(() => {
            if (pendingRequests.has(requestId)) {
              pendingRequests.delete(requestId);
              reject(new Error('In-browser AI timed out.'));
            }
          }, timeoutMs)
        : null;

    pendingRequests.set(requestId, {
      resolve: (text) => {
        if (timer !== null) window.clearTimeout(timer);
        resolve(text);
      },
      reject: (err) => {
        if (timer !== null) window.clearTimeout(timer);
        reject(err);
      },
    });
    worker.postMessage({
      type: 'generate',
      requestId,
      messages,
      maxNewTokens,
    });
  });
}

async function decodeBlobTo16kMono(blob: Blob): Promise<Float32Array> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API unavailable for local transcription.');
  }
  const arrayBuffer = await blob.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const targetRate = 16000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
    if (typeof OfflineAudioContext !== 'undefined') {
      const offline = new OfflineAudioContext(1, frameCount, targetRate);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      return rendered.getChannelData(0).slice();
    }
    // Simple mono downmix fallback
    const channel = decoded.getChannelData(0);
    if (decoded.sampleRate === targetRate) return channel.slice();
    const ratio = decoded.sampleRate / targetRate;
    const out = new Float32Array(Math.floor(channel.length / ratio));
    for (let i = 0; i < out.length; i++) {
      out[i] = channel[Math.min(channel.length - 1, Math.floor(i * ratio))];
    }
    return out;
  } finally {
    void ctx.close().catch(() => {});
  }
}

export async function aiTranscribeAudioInBrowser(blob: Blob): Promise<string> {
  const pcm = await decodeBlobTo16kMono(blob);
  const worker = ensureWorker();
  const requestId = `asr-${++requestCounter}`;
  updateSnapshot({
    workerState: 'loading',
    workerProgress: 5,
    workerStatusText: 'Transcribing speech in browser...',
  });

  return new Promise<string>((resolve, reject) => {
    const timer =
      typeof window !== 'undefined'
        ? window.setTimeout(() => {
            if (pendingRequests.has(requestId)) {
              pendingRequests.delete(requestId);
              reject(new Error('Local speech transcription timed out.'));
            }
          }, 45_000)
        : null;

    pendingRequests.set(requestId, {
      resolve: (text) => {
        if (timer !== null) window.clearTimeout(timer);
        resolve(cleanAiPlainText(text));
      },
      reject: (err) => {
        if (timer !== null) window.clearTimeout(timer);
        reject(err);
      },
    });

    worker.postMessage(
      {
        type: 'transcribe',
        requestId,
        audio: pcm,
      },
      [pcm.buffer]
    );
  });
}

export function useBrowserAiWorker(): WorkerSnapshot {
  const [state, setState] = useState<WorkerSnapshot>(snapshot);

  useEffect(() => {
    const onChange = () => setState(snapshot);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return state;
}

const STYLE_GUIDANCE: Record<ResumeTailorStyle, string> = {
  balanced: 'Keep a clear, well-rounded balance of domain expertise, compliance accuracy, and results.',
  impact: 'Emphasize measurable outcomes, numbers, audit accuracy, and operational impact.',
  keywords: 'Weave in exact job-relevant healthcare, compliance, and delivery keywords naturally.',
  concise: 'Keep it ultra-crisp, tight, and executive in 2 short sentences.',
};

// --- Pure In-Browser Web Worker AI operations ---

export async function aiTailorResume(params: {
  baseResume: ResumeData;
  job: JobListing;
  style?: ResumeTailorStyle;
  instruction?: string;
}): Promise<ResumeData> {
  const style = params.style ?? 'balanced';
  const ranked = tailorResumeForJob(params.baseResume, params.job, style);

  const rawAbout = await runInBrowserWorker(
    [
      {
        role: 'system',
        content:
          'You are an honest NYC resume editor. Rewrite the candidate About paragraph in 2-3 concise sentences tailored to the target job. Never invent employers, degrees, or numbers. Output only the rewritten paragraph.',
      },
      {
        role: 'user',
        content: [
          `Target role: ${params.job.title} at ${params.job.company} (${params.job.neighborhood}).`,
          `Style focus: ${STYLE_GUIDANCE[style]}`,
          `Role summary: ${params.job.summary}`,
          params.instruction ? `Extra guidance: ${params.instruction}` : '',
          `Current About: ${ranked.about}`,
          `Truthful highlights: ${ranked.summary.slice(0, 2).join(' ')}`,
          'Write the improved About paragraph:',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ],
    150
  );

  const cleanedAbout = cleanAiPlainText(rawAbout);
  return {
    ...ranked,
    about: cleanedAbout.length >= 40 ? cleanedAbout : ranked.about,
  };
}

export async function aiRefineBaseResume(params: {
  baseResume: ResumeData;
  style?: ResumeTailorStyle;
  instruction?: string;
}): Promise<ResumeData> {
  const style = params.style ?? 'balanced';
  const styled = applyResumeStyleToBase(params.baseResume, style);

  const rawAbout = await runInBrowserWorker(
    [
      {
        role: 'system',
        content:
          'You are an honest NYC resume editor. Rewrite the candidate About paragraph in 2-3 clear sentences based on the user guidance. Never invent employers, degrees, or metrics not in the resume. Output only the rewritten paragraph.',
      },
      {
        role: 'user',
        content: [
          `Resume track: ${styled.label} (${styled.headline}).`,
          `Style focus: ${STYLE_GUIDANCE[style]}`,
          params.instruction ? `Target company, role, or experience focus: ${params.instruction}` : '',
          `Current About: ${styled.about}`,
          `Truthful highlights: ${styled.summary.slice(0, 2).join(' ')}`,
          'Write the refined About paragraph:',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ],
    150
  );

  const cleanedAbout = cleanAiPlainText(rawAbout);
  return {
    ...styled,
    about: cleanedAbout.length >= 40 ? cleanedAbout : styled.about,
  };
}

export async function aiRefineCoverLetter(params: {
  baseResume: ResumeData;
  job: JobListing;
  currentLetter: string;
  tone: CoverLetterTone;
  hiringManager: string;
  instruction?: string;
}): Promise<string> {
  const lines = params.currentLetter.split('\n');
  const dearIdx = lines.findIndex((l) => /^Dear\s+/i.test(l.trim()));
  const signIdx = lines.findIndex((l) =>
    /^(Sincerely|Warm regards|Best regards|Kind regards|Regards),?$/i.test(l.trim())
  );

  const headerLines = dearIdx >= 0 ? lines.slice(0, dearIdx + 1) : [];
  const footerLines = signIdx >= 0 ? lines.slice(signIdx) : [];
  const currentBody =
    dearIdx >= 0 && signIdx > dearIdx
      ? lines.slice(dearIdx + 1, signIdx).join('\n').trim()
      : params.currentLetter;

  const rawBody = await runInBrowserWorker(
    [
      {
        role: 'system',
        content:
          'You write concise, natural cover letter body paragraphs for Google NYC and Remote HR, People Operations, and Project Management roles. Never invent experience or credentials. Write 2-3 short plain-text paragraphs with no greeting and no sign-off.',
      },
      {
        role: 'user',
        content: [
          `Role: ${params.job.title} at ${params.job.company} (${params.job.neighborhood}). Tone: ${params.tone}.`,
          params.instruction
            ? `User instruction: ${params.instruction}`
            : 'Make it tighter, clearer, and tailored to the role.',
          `Current body:\n${currentBody.slice(0, 1200)}`,
          'Rewrite the body paragraphs now:',
        ].join('\n'),
      },
    ],
    240
  );

  const cleanedBody = cleanAiPlainText(rawBody);
  if (cleanedBody.length < 40) {
    throw new Error('Browser AI returned too short a draft. Try again with a short instruction.');
  }

  if (headerLines.length > 0 && footerLines.length > 0) {
    return [...headerLines, '', cleanedBody, '', ...footerLines].join('\n');
  }
  return cleanedBody;
}

export async function aiGenerateCoverTemplate(params: {
  currentTemplate: CoverLetterTemplate;
  instruction: string;
  candidateName?: string;
}): Promise<CoverLetterTemplate> {
  const who = params.candidateName?.trim() || 'the candidate';
  const raw = await runInBrowserWorker(
    [
      {
        role: 'system',
        content: `Rewrite ${who}’s cover letter opening and closing paragraphs for Google NYC & Remote HR and Project Management roles (New York hybrid or remote, U.S. work authorized, no sponsorship). If the user gave a specific company/role, mention them naturally; otherwise keep {{role}} and {{company}} placeholders. Reply strictly in this format:\nOPENING: <1-2 sentences>\nCLOSING: <1-2 sentences>\nSIGNOFF: <e.g. Warm regards,>`,
      },
      {
        role: 'user',
        content: [
          `Company, role, and experience info: ${params.instruction}`,
          `Current opening: ${params.currentTemplate.openingStyle}`,
          `Current closing: ${params.currentTemplate.closingLine}`,
        ].join('\n'),
      },
    ],
    180
  );

  return parseCoverTemplateParts(raw, params.currentTemplate);
}

export function parseInterviewPolishOutput(raw: string): {
  summary?: string;
  polishedSample?: string;
} {
  const cleaned = cleanAiPlainText(raw);
  const summaryMatch = cleaned.match(/SUMMARY:\s*([\s\S]*?)(?=\n\s*POLISHED:|$)/i);
  const polishedMatch = cleaned.match(/POLISHED:\s*([\s\S]*)$/i);

  const sanitize = (text: string | undefined): string | undefined => {
    if (!text) return undefined;
    const trimmed = text
      .replace(/^\s*[-*•]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (trimmed.length < 35 || trimmed.length > 900) return undefined;
    if (/^(n\/a|none|here is|sure,)/i.test(trimmed)) return undefined;
    return trimmed;
  };

  return {
    summary: sanitize(summaryMatch?.[1]),
    polishedSample: sanitize(polishedMatch?.[1]),
  };
}

export interface SemanticRelevanceResult {
  maxSimilarity: number;
  meanSimilarity: number;
  similarities: number[];
}

export async function aiComputeAnswerRelevance(params: {
  answer: string;
  references: string[];
  timeoutMs?: number;
}): Promise<SemanticRelevanceResult> {
  const worker = ensureWorker();
  const requestId = `req-${++requestCounter}`;
  const timeoutMs = params.timeoutMs ?? 20_000;

  if (snapshot.workerState === 'idle' || snapshot.workerState === 'error') {
    updateSnapshot({
      workerState: 'loading',
      workerProgress: 2,
      workerStatusText: 'Loading relevance model in background worker...',
    });
  } else {
    updateSnapshot({
      workerState: 'generating',
      workerStatusText: 'Checking answer relevance...',
    });
  }

  const raw = await new Promise<string>((resolve, reject) => {
    const timer =
      typeof window !== 'undefined' && timeoutMs > 0
        ? window.setTimeout(() => {
            if (pendingRequests.has(requestId)) {
              pendingRequests.delete(requestId);
              reject(new Error('In-browser relevance check timed out.'));
            }
          }, timeoutMs)
        : null;

    pendingRequests.set(requestId, {
      resolve: (text) => {
        if (timer !== null) window.clearTimeout(timer);
        resolve(text);
      },
      reject: (err) => {
        if (timer !== null) window.clearTimeout(timer);
        reject(err);
      },
    });

    worker.postMessage({
      type: 'embed-similarity',
      requestId,
      answer: params.answer.slice(0, 1800),
      references: params.references.map((r) => r.slice(0, 1200)).filter(Boolean),
    });
  });

  const parsed = JSON.parse(raw) as Partial<SemanticRelevanceResult>;
  return {
    maxSimilarity: typeof parsed.maxSimilarity === 'number' ? parsed.maxSimilarity : 0,
    meanSimilarity: typeof parsed.meanSimilarity === 'number' ? parsed.meanSimilarity : 0,
    similarities: Array.isArray(parsed.similarities) ? parsed.similarities : [],
  };
}

export async function aiPolishInterviewAnswer(params: {
  question: string;
  answer: string;
  trackLabel: string;
  missedTerms: string[];
}): Promise<{ summary?: string; polishedSample?: string }> {
  const raw = await runInBrowserWorker(
    [
      {
        role: 'system',
        content:
          'You are a concise, honest Google interview coach. Keep only the candidate truthful facts—never invent employers, numbers, or achievements. If the candidate answer does not actually address the interview question, state that plainly instead of praising it. Reply strictly in this format:\nSUMMARY: <2 crisp coaching sentences evaluating relevance, clarity, STAR structure, and impact>\nPOLISHED: <3-4 tight, natural spoken sentences upgrading the candidate own answer in crisp English>',
      },
      {
        role: 'user',
        content: [
          `Track: ${params.trackLabel}`,
          `Question: ${params.question}`,
          params.missedTerms.length > 0
            ? `Useful role terms to consider weaving in if truthful: ${params.missedTerms.slice(0, 4).join(', ')}`
            : '',
          `Candidate answer: ${params.answer.slice(0, 1200)}`,
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ],
    220,
    25_000
  );

  return parseInterviewPolishOutput(raw);
}

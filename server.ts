import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.use(express.json({ limit: '12mb' }));
const httpServer = http.createServer(app);

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

function getAudioAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

function extractInteractionText(interaction: unknown): string {
  const obj = interaction as {
    output_text?: string;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (typeof obj?.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj?.outputs)) {
    const texts = obj.outputs
      .filter((o) => o && o.type === 'text' && typeof o.text === 'string')
      .map((o) => o.text!.trim())
      .filter(Boolean);
    if (texts.length > 0) return texts.join('\n');
  }
  return '';
}

const INTERVIEW_JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    overallScore: {
      type: 'number',
      description: 'Overall interview readiness score from 1 to 10.',
    },
    verdict: {
      type: 'string',
      enum: ['Strong Hire Signal', 'Hire Signal', 'Needs Polish', 'Too Brief'],
    },
    summary: {
      type: 'string',
      description: '2-3 crisp sentences summarizing how a Google interviewer would evaluate this spoken response.',
    },
    rubricScores: {
      type: 'object',
      properties: {
        clarity: { type: 'number', description: 'Score 1-5 on clarity, conciseness, and executive communication.' },
        structure: { type: 'number', description: 'Score 1-5 on STAR/logical structure and measurable outcomes.' },
        roleKnowledge: { type: 'number', description: 'Score 1-5 on Role-Related Knowledge (HR/People Ops or Project/Program Management).' },
        googleyness: { type: 'number', description: 'Score 1-5 on collaboration, ownership, ambiguity navigation, and user/employee empathy.' },
      },
      required: ['clarity', 'structure', 'roleKnowledge', 'googleyness'],
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: '2-3 concrete strengths observed directly in the candidate answer.',
    },
    improvements: {
      type: 'array',
      items: { type: 'string' },
      description: '2-3 specific, actionable improvements to elevate the answer for Google interviews.',
    },
    matchedTerms: {
      type: 'array',
      items: { type: 'string' },
      description: 'Role-relevant concepts or terms the candidate naturally used.',
    },
    missingPoints: {
      type: 'array',
      items: { type: 'string' },
      description: '1-3 key angles, metrics, or trade-offs that would make the answer noticeably stronger.',
    },
    polishedSample: {
      type: 'string',
      description: 'A tight, natural 4-6 sentence spoken upgrade of the candidate own answer (keeping their truthful facts).',
    },
    followUpQuestion: {
      type: 'string',
      description: 'One realistic follow-up probing question a Google interviewer would ask next.',
    },
  },
  required: [
    'overallScore',
    'verdict',
    'summary',
    'rubricScores',
    'strengths',
    'improvements',
    'matchedTerms',
    'missingPoints',
    'polishedSample',
    'followUpQuestion',
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/interview/judge', async (req, res) => {
  try {
    const {
      question,
      category,
      track,
      answer,
      keyTerms = [],
      talkingPoints = [],
      lang = 'en',
    } = req.body ?? {};

    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Interview question is required.' });
      return;
    }
    if (typeof answer !== 'string' || answer.trim().length < 8) {
      res.status(400).json({ error: 'Please speak or write at least a couple of sentences before requesting AI coaching.' });
      return;
    }

    const ai = getAiClient();
    const trackLabel =
      track === 'hr'
        ? 'Google People Operations / HR Specialist'
        : track === 'pm'
          ? 'Google Project / Program Manager'
          : 'Google HR & Project Management';

    const languageDirective =
      lang === 'uk'
        ? 'Write your coaching feedback (summary, strengths, improvements, missingPoints, followUpQuestion) in natural Ukrainian, while keeping polishedSample in crisp interview-ready English (since Google NYC/US interviews are in English).'
        : 'Write all feedback in clear, encouraging, direct English.';

    const systemInstruction = [
      'You are an experienced, supportive interview coach modeled after Google Interview Warmup and public Google hiring rubrics (General Cognitive Ability, Role-Related Knowledge, Leadership, and Googleyness).',
      'Use ONLY publicly known Google interview best practices (structured STAR answers, quantifying impact, navigating ambiguity, stakeholder alignment, user/employee-first thinking). Never claim confidential or internal Google information.',
      'Be honest and specific: quote or reference actual details from the candidate answer. Do not invent fake achievements in polishedSample—upgrade the structure, clarity, and impact framing of what the candidate actually said.',
      languageDirective,
    ].join(' ');

    const userPrompt = [
      `Target Role Track: ${trackLabel}`,
      `Question Category: ${String(category || 'general')}`,
      `Interview Question: ${question.trim()}`,
      Array.isArray(keyTerms) && keyTerms.length > 0
        ? `Relevant Role Terms to watch for: ${keyTerms.slice(0, 12).join(', ')}`
        : '',
      Array.isArray(talkingPoints) && talkingPoints.length > 0
        ? `Helpful Talking Points: ${talkingPoints.slice(0, 6).join(' | ')}`
        : '',
      '',
      `Candidate Spoken/Typed Answer:`,
      answer.trim().slice(0, 6000),
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: systemInstruction,
      input: userPrompt,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: INTERVIEW_JUDGE_SCHEMA,
      },
    } as Parameters<typeof ai.interactions.create>[0]);

    const raw = extractInteractionText(interaction);
    if (!raw) {
      res.status(502).json({ error: 'AI coach returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({ feedback: parsed });
  } catch (err) {
    console.error('Error in /api/interview/judge:', err);
    const message =
      err instanceof Error && err.message.includes('GEMINI_API_KEY')
        ? 'AI coach is not configured on the server.'
        : 'Unable to judge answer right now. Please try again in a moment.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/interview/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType } = req.body ?? {};
    if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }
    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

    const audioAi = getAudioAiClient();
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      store: false,
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: safeMime,
        },
        {
          type: 'text',
          text: 'Transcribe this spoken interview practice answer accurately verbatim with clean punctuation. Output only the spoken words without extra commentary.',
        },
      ],
    } as Parameters<typeof audioAi.interactions.create>[0]);

    const transcript = extractInteractionText(interaction);
    res.json({ transcript });
  } catch (err) {
    console.error('Error in /api/interview/transcribe:', err);
    res.status(502).json({
      error: 'Unable to transcribe audio right now. You can also type or edit your answer directly.',
    });
  }
});

const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
const MAX_TTS_CACHE_ITEMS = 120;

app.post('/api/interview/tts', async (req, res) => {
  try {
    const { text } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Text to read aloud is required.' });
      return;
    }

    const cleanedText = text.trim().slice(0, 1200);
    const cached = ttsCache.get(cleanedText);
    if (cached) {
      res.json(cached);
      return;
    }

    const audioAi = getAudioAiClient();
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      store: false,
      input: [
        {
          type: 'text',
          text: cleanedText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, natural, conversational interviewer asking a question clearly at a comfortable pace',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: 'Kore',
          },
        ],
      },
    } as Parameters<typeof audioAi.interactions.create>[0]);

    const audio = (
      interaction as { output_audio?: { data?: string; mime_type?: string } }
    ).output_audio;

    if (!audio?.data) {
      res.status(502).json({ error: 'No speech audio returned.' });
      return;
    }

    const payload = {
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    };

    if (ttsCache.size >= MAX_TTS_CACHE_ITEMS) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cleanedText, payload);

    res.json(payload);
  } catch (err) {
    console.error('Error in /api/interview/tts:', err);
    res.status(502).json({
      error: 'Natural voice synthesis is temporarily unavailable.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    if (disableHmr) {
      const noHmrViteClient = `
const sheetsMap = new Map();
let lastInsertedStyle;
function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`;
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(noHmrViteClient);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ...(disableHmr ? { ws: false } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Google Prep & Roles server listening on http://localhost:${PORT}`);
  });
}

startServer();

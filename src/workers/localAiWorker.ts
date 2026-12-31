/// <reference lib="webworker" />

import { env, pipeline } from '@huggingface/transformers';

// Always fetch quantized ONNX weights from Hugging Face CDN and cache in browser storage.
env.allowLocalModels = false;
env.useBrowserCache = true;

const MODEL_ID = 'HuggingFaceTB/SmolLM2-360M-Instruct';
const WHISPER_MODEL_ID = 'Xenova/whisper-tiny.en';
const EMBEDDING_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

type WorkerRequest =
  | { type: 'init' }
  | {
      type: 'generate';
      requestId: string;
      messages: ChatMessage[];
      maxNewTokens?: number;
    }
  | {
      type: 'transcribe';
      requestId: string;
      audio: Float32Array;
    }
  | {
      type: 'embed-similarity';
      requestId: string;
      answer: string;
      references: string[];
    };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let generatorPromise: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let transcriberPromise: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let embedderPromise: Promise<any> | null = null;
let loadedDevice: 'webgpu' | 'wasm' = 'wasm';

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (nav?.gpu?.requestAdapter) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back to WASM silently
  }
  return 'wasm';
}

function createProgressReporter(label: string) {
  const fileProgress = new Map<string, { loaded: number; total: number }>();
  return (info: {
    status?: string;
    file?: string;
    loaded?: number;
    total?: number;
    progress?: number;
  }) => {
    if (
      info.file &&
      typeof info.loaded === 'number' &&
      typeof info.total === 'number' &&
      info.total > 0
    ) {
      fileProgress.set(info.file, { loaded: info.loaded, total: info.total });
      let sumLoaded = 0;
      let sumTotal = 0;
      for (const entry of fileProgress.values()) {
        sumLoaded += entry.loaded;
        sumTotal += entry.total;
      }
      const pct = Math.max(2, Math.min(99, Math.round((sumLoaded / sumTotal) * 100)));
      self.postMessage({
        type: 'progress',
        percent: pct,
        status: `Downloading ${label} (${pct}%)...`,
      });
    } else if (typeof info.progress === 'number') {
      const pct = Math.max(2, Math.min(99, Math.round(info.progress)));
      self.postMessage({
        type: 'progress',
        percent: pct,
        status: `Loading ${label} (${pct}%)...`,
      });
    }
  };
}

async function getGenerator() {
  if (!generatorPromise) {
    generatorPromise = (async () => {
      loadedDevice = await detectDevice();
      self.postMessage({
        type: 'progress',
        percent: 2,
        status: `Loading small AI model (${loadedDevice.toUpperCase()})...`,
      });

      const pipe = await pipeline('text-generation', MODEL_ID, {
        dtype: 'q4',
        device: loadedDevice,
        progress_callback: createProgressReporter('small AI'),
      });

      self.postMessage({
        type: 'ready',
        model: MODEL_ID,
        device: loadedDevice,
      });
      return pipe;
    })().catch((err) => {
      generatorPromise = null;
      throw err;
    });
  }
  return generatorPromise;
}

async function getTranscriber() {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      self.postMessage({
        type: 'progress',
        percent: 2,
        status: 'Loading speech-to-text model (WASM)...',
      });

      const pipe = await pipeline('automatic-speech-recognition', WHISPER_MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: createProgressReporter('speech model'),
      });

      self.postMessage({
        type: 'ready',
        model: WHISPER_MODEL_ID,
        device: 'wasm',
      });
      return pipe;
    })().catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }
  return transcriberPromise;
}

async function getEmbedder() {
  if (!embedderPromise) {
    embedderPromise = (async () => {
      self.postMessage({
        type: 'progress',
        percent: 2,
        status: 'Loading relevance model (WASM)...',
      });

      const pipe = await pipeline('feature-extraction', EMBEDDING_MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: createProgressReporter('relevance model'),
      });

      self.postMessage({
        type: 'ready',
        model: EMBEDDING_MODEL_ID,
        device: 'wasm',
      });
      return pipe;
    })().catch((err) => {
      embedderPromise = null;
      throw err;
    });
  }
  return embedderPromise;
}

function dotProduct(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function tensorToRows(output: any): number[][] {
  if (!output) return [];
  if (typeof output.tolist === 'function') {
    const raw = output.tolist();
    if (Array.isArray(raw) && raw.length > 0) {
      if (typeof raw[0] === 'number') return [raw as number[]];
      if (Array.isArray(raw[0])) return raw as number[][];
    }
  }
  if (output.data && Array.isArray(output.dims) && output.dims.length === 2) {
    const [rows, cols] = output.dims as [number, number];
    const flat = Array.from(output.data as ArrayLike<number>);
    const matrix: number[][] = [];
    for (let r = 0; r < rows; r++) {
      matrix.push(flat.slice(r * cols, (r + 1) * cols));
    }
    return matrix;
  }
  return [];
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    try {
      await getGenerator();
    } catch (err) {
      self.postMessage({
        type: 'init-error',
        error: err instanceof Error ? err.message : 'Failed to initialize in-browser AI model.',
      });
    }
    return;
  }

  if (msg.type === 'generate') {
    try {
      const pipe = await getGenerator();
      self.postMessage({
        type: 'generating',
        requestId: msg.requestId,
      });

      const output = await pipe(msg.messages, {
        max_new_tokens: msg.maxNewTokens ?? 220,
        do_sample: true,
        temperature: 0.45,
        top_p: 0.9,
        repetition_penalty: 1.12,
        return_full_text: false,
      });

      let text = '';
      const first = Array.isArray(output) ? output[0] : output;
      const generated = first?.generated_text;
      if (typeof generated === 'string') {
        text = generated;
      } else if (Array.isArray(generated) && generated.length > 0) {
        const last = generated[generated.length - 1];
        text = typeof last?.content === 'string' ? last.content : String(last ?? '');
      }

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text: text.trim(),
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'In-browser AI generation failed.',
      });
    }
    return;
  }

  if (msg.type === 'transcribe') {
    try {
      const pipe = await getTranscriber();
      self.postMessage({
        type: 'generating',
        requestId: msg.requestId,
      });

      const output = await pipe(msg.audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
      });
      const text =
        typeof output?.text === 'string'
          ? output.text.trim()
          : Array.isArray(output) && typeof output[0]?.text === 'string'
            ? output[0].text.trim()
            : '';

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text,
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'In-browser speech transcription failed.',
      });
    }
    return;
  }

  if (msg.type === 'embed-similarity') {
    try {
      const refs = msg.references.map((r) => r.trim()).filter(Boolean);
      const answer = msg.answer.trim();
      if (!answer || refs.length === 0) {
        self.postMessage({
          type: 'result',
          requestId: msg.requestId,
          text: JSON.stringify({ maxSimilarity: 0, meanSimilarity: 0, similarities: [] }),
        });
        return;
      }

      const pipe = await getEmbedder();
      self.postMessage({
        type: 'generating',
        requestId: msg.requestId,
      });

      const output = await pipe([answer, ...refs], {
        pooling: 'mean',
        normalize: true,
      });
      const rows = tensorToRows(output);
      if (rows.length < 2) {
        throw new Error('Embedding model returned unexpected shape.');
      }
      const answerVec = rows[0];
      const similarities = rows.slice(1).map((refVec) => {
        const sim = dotProduct(answerVec, refVec);
        return Number.isFinite(sim) ? Math.max(-1, Math.min(1, sim)) : 0;
      });
      const maxSimilarity = Math.max(...similarities);
      const meanSimilarity =
        similarities.reduce((acc, v) => acc + v, 0) / Math.max(1, similarities.length);

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text: JSON.stringify({
          maxSimilarity: Math.round(maxSimilarity * 1000) / 1000,
          meanSimilarity: Math.round(meanSimilarity * 1000) / 1000,
          similarities: similarities.map((s) => Math.round(s * 1000) / 1000),
        }),
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'In-browser relevance check failed.',
      });
    }
  }
});

import { loadBrowserSpeechVoices, selectBestNaturalVoice } from './speechVoice';

export type KokoroVoiceId =
  | 'af_heart'
  | 'af_bella'
  | 'am_michael'
  | 'am_adam'
  | 'am_puck'
  | 'am_fenrir';

export interface KokoroVoiceOption {
  id: KokoroVoiceId;
  label: string;
}

export const KOKORO_VOICES: readonly KokoroVoiceOption[] = [
  { id: 'af_heart', label: 'Heart (US)' },
  { id: 'af_bella', label: 'Bella (US)' },
  { id: 'am_michael', label: 'Michael (US)' },
  { id: 'am_adam', label: 'Adam (US)' },
  { id: 'am_puck', label: 'Puck (US)' },
  { id: 'am_fenrir', label: 'Fenrir (US)' },
];

export const DEFAULT_KOKORO_VOICE: KokoroVoiceId = 'af_heart';
export const KOKORO_VOICE_STORAGE_KEY = 'gdesk_kokoro_voice_v1';

const IDB_NAME = 'gdesk_kokoro_audio_v1';
const IDB_STORE = 'clips';
const MAX_IDB_CLIPS = 250;
const KOKORO_CDN_URL = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const KOKORO_GEN_TIMEOUT_MS = 45_000;

export interface CachedAudioClip {
  samples: Float32Array;
  sampleRate: number;
  createdAt: number;
}

export type TtsEngineUsed = 'kokoro-cache' | 'kokoro-worker' | 'webspeech';

export interface SpeakCallbacks {
  onStatus?: (status: {
    phase: 'loading' | 'generating' | 'playing' | 'idle';
    downloadProgress?: number;
    engine?: TtsEngineUsed;
  }) => void;
  onEnd?: () => void;
}

export function resolveStoredKokoroVoice(stored: string | null | undefined): KokoroVoiceId {
  if (stored && KOKORO_VOICES.some((v) => v.id === stored)) {
    return stored as KokoroVoiceId;
  }
  return DEFAULT_KOKORO_VOICE;
}

export function normalizeSpeechText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 1200);
}

export function splitTextForSpeech(text: string): string[] {
  const cleaned = normalizeSpeechText(text);
  if (!cleaned) return [];
  const raw = cleaned.match(/[^.?!]+[.?!]*/g) ?? [cleaned];
  return raw.map((part) => part.trim()).filter(Boolean);
}

export function buildTtsCacheKey(voice: KokoroVoiceId, text: string): string {
  return `${voice}|${normalizeSpeechText(text)}`;
}

export function isIosDevice(
  nav: { userAgent?: string; platform?: string; maxTouchPoints?: number } | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined
): boolean {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  return (
    /iP(hone|ad|od)/i.test(ua) ||
    (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1)
  );
}

export function concatFloat32WithPause(
  chunks: Float32Array[],
  sampleRate: number,
  pauseSeconds = 0.22
): Float32Array {
  if (chunks.length === 0) return new Float32Array(0);
  if (chunks.length === 1) return chunks[0];
  const pauseSamples = Math.max(0, Math.round(sampleRate * pauseSeconds));
  const totalLen =
    chunks.reduce((sum, arr) => sum + arr.length, 0) +
    pauseSamples * (chunks.length - 1);
  const out = new Float32Array(totalLen);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].length;
    if (i < chunks.length - 1) {
      offset += pauseSamples;
    }
  }
  return out;
}

// =========================================================================
// IndexedDB Persistent Clip Cache
// =========================================================================

const memoryCache = new Map<string, CachedAudioClip>();
let idbPromise: Promise<IDBDatabase | null> | null = null;

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

async function getCachedClip(key: string): Promise<CachedAudioClip | null> {
  const mem = memoryCache.get(key);
  if (mem) return mem;

  const db = await openAudioDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        const val = req.result as
          | { samples?: Float32Array; sampleRate?: number; createdAt?: number }
          | undefined;
        if (val && val.samples instanceof Float32Array && typeof val.sampleRate === 'number') {
          const clip: CachedAudioClip = {
            samples: val.samples,
            sampleRate: val.sampleRate,
            createdAt: val.createdAt ?? Date.now(),
          };
          memoryCache.set(key, clip);
          resolve(clip);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveCachedClip(key: string, clip: CachedAudioClip): Promise<void> {
  memoryCache.set(key, clip);
  const db = await openAudioDb();
  if (!db) return;

  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.put(clip, key);

    // Lightweight eviction if the IndexedDB cache grows beyond MAX_IDB_CLIPS
    const countReq = store.count();
    countReq.onsuccess = () => {
      if (countReq.result > MAX_IDB_CLIPS) {
        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
          const overflow = keysReq.result.length - MAX_IDB_CLIPS;
          for (let i = 0; i < overflow; i++) {
            store.delete(keysReq.result[i]);
          }
        };
      }
    };
  } catch {
    // ignore storage quota / private-mode errors
  }
}

// =========================================================================
// Inline Module Web Worker for Kokoro-82M (0 KB Vite Bundle Overhead)
// =========================================================================

interface WorkerClipMessage {
  type: 'clip';
  id: number;
  samples: Float32Array | null;
  sampleRate?: number;
  error?: string;
}

interface WorkerProgressMessage {
  type: 'progress';
  progress: number;
}

interface WorkerReadyMessage {
  type: 'ready';
}

interface WorkerFailMessage {
  type: 'fail';
  error: string;
}

type KokoroWorkerOutMessage =
  | WorkerClipMessage
  | WorkerProgressMessage
  | WorkerReadyMessage
  | WorkerFailMessage;

let workerInstance: Worker | null = null;
let workerReadyPromise: Promise<void> | null = null;
let workerFailed = false;
let workerReqId = 0;
let latestDownloadPct = 0;

const pendingClipResolvers = new Map<
  number,
  (result: { samples: Float32Array; sampleRate: number } | null) => void
>();
const progressListeners = new Set<(pct: number) => void>();

function buildKokoroWorkerSource(): string {
  return `
let tts = null;
let queue = Promise.resolve();

self.onmessage = (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'init') {
    (async () => {
      try {
        const mod = await import(${JSON.stringify(KOKORO_CDN_URL)});
        const KokoroTTS = mod.KokoroTTS;
        if (!KokoroTTS) throw new Error('KokoroTTS export unavailable');
        const fileProgress = new Map();
        tts = await KokoroTTS.from_pretrained(${JSON.stringify(KOKORO_MODEL_ID)}, {
          dtype: 'q8',
          device: 'wasm',
          progress_callback: (info) => {
            if (!info) return;
            if (typeof info.progress === 'number') {
              const fileKey = info.file || 'model';
              fileProgress.set(fileKey, Math.max(0, Math.min(100, info.progress)));
              let sum = 0;
              for (const val of fileProgress.values()) sum += val;
              const avg = Math.round(sum / Math.max(1, fileProgress.size));
              self.postMessage({ type: 'progress', progress: avg });
            }
          },
        });
        self.postMessage({ type: 'ready' });
      } catch (err) {
        self.postMessage({ type: 'fail', error: String(err) });
      }
    })();
    return;
  }

  if (msg.type === 'gen') {
    queue = queue.then(async () => {
      try {
        if (!tts) throw new Error('Kokoro TTS not initialized');
        const audio = await tts.generate(msg.text, { voice: msg.voice });
        const samples = audio && audio.audio instanceof Float32Array
          ? audio.audio
          : new Float32Array(audio?.audio || []);
        const sampleRate = typeof audio?.sampling_rate === 'number' ? audio.sampling_rate : 24000;
        self.postMessage(
          { type: 'clip', id: msg.id, samples, sampleRate },
          [samples.buffer]
        );
      } catch (err) {
        self.postMessage({ type: 'clip', id: msg.id, samples: null, error: String(err) });
      }
    });
  }
};
`;
}

function ensureKokoroWorker(): Promise<void> {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return Promise.reject(new Error('Web Workers unavailable'));
  }
  if (isIosDevice()) {
    return Promise.reject(new Error('Skipping WASM Kokoro on iOS to preserve Safari memory'));
  }
  if (workerFailed) {
    return Promise.reject(new Error('Kokoro worker previously failed'));
  }
  if (workerReadyPromise) return workerReadyPromise;

  workerReadyPromise = new Promise<void>((resolve, reject) => {
    try {
      const blob = new Blob([buildKokoroWorkerSource()], { type: 'text/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      const worker = new Worker(blobUrl, { type: 'module' });
      URL.revokeObjectURL(blobUrl);
      workerInstance = worker;

      let settled = false;

      worker.onmessage = (event: MessageEvent<KokoroWorkerOutMessage>) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'progress') {
          latestDownloadPct = Math.max(latestDownloadPct, Math.min(99, msg.progress));
          for (const listener of progressListeners) {
            listener(latestDownloadPct);
          }
        } else if (msg.type === 'ready') {
          latestDownloadPct = 100;
          if (!settled) {
            settled = true;
            resolve();
          }
        } else if (msg.type === 'fail') {
          workerFailed = true;
          workerReadyPromise = null;
          worker.terminate();
          workerInstance = null;
          if (!settled) {
            settled = true;
            reject(new Error(msg.error || 'Kokoro worker init failed'));
          }
        } else if (msg.type === 'clip') {
          const resolver = pendingClipResolvers.get(msg.id);
          if (resolver) {
            pendingClipResolvers.delete(msg.id);
            resolver(
              msg.samples && msg.samples.length > 0
                ? { samples: msg.samples, sampleRate: msg.sampleRate || 24000 }
                : null
            );
          }
        }
      };

      worker.onerror = (ev) => {
        workerFailed = true;
        workerReadyPromise = null;
        worker.terminate();
        workerInstance = null;
        for (const resolver of pendingClipResolvers.values()) {
          resolver(null);
        }
        pendingClipResolvers.clear();
        if (!settled) {
          settled = true;
          reject(new Error(ev.message || 'Kokoro worker error'));
        }
      };

      worker.postMessage({ type: 'init' });
    } catch (err) {
      workerFailed = true;
      workerReadyPromise = null;
      reject(err);
    }
  });

  return workerReadyPromise;
}

async function generateSentenceClip(
  voice: KokoroVoiceId,
  sentence: string
): Promise<{ samples: Float32Array; sampleRate: number }> {
  await ensureKokoroWorker();
  if (!workerInstance) throw new Error('Kokoro worker unavailable');

  const id = ++workerReqId;
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      pendingClipResolvers.delete(id);
      reject(new Error('Kokoro TTS generation timed out'));
    }, KOKORO_GEN_TIMEOUT_MS);

    pendingClipResolvers.set(id, (result) => {
      window.clearTimeout(timer);
      if (result) {
        resolve(result);
      } else {
        reject(new Error('Kokoro TTS returned empty audio'));
      }
    });

    workerInstance!.postMessage({ type: 'gen', id, voice, text: sentence });
  });
}

async function getOrSynthesizeClip(
  text: string,
  voice: KokoroVoiceId,
  onDownloadProgress?: (pct: number) => void
): Promise<{ clip: CachedAudioClip; fromCache: boolean }> {
  const key = buildTtsCacheKey(voice, text);
  const existing = await getCachedClip(key);
  if (existing) {
    return { clip: existing, fromCache: true };
  }

  const sentences = splitTextForSpeech(text);
  if (sentences.length === 0) {
    throw new Error('No text to synthesize');
  }

  if (onDownloadProgress) {
    progressListeners.add(onDownloadProgress);
    if (latestDownloadPct > 0 && latestDownloadPct < 100) {
      onDownloadProgress(latestDownloadPct);
    }
  }

  try {
    const chunks: Float32Array[] = [];
    let sampleRate = 24000;
    for (const sentence of sentences) {
      const generated = await generateSentenceClip(voice, sentence);
      sampleRate = generated.sampleRate;
      chunks.push(generated.samples);
    }
    const merged = concatFloat32WithPause(chunks, sampleRate, 0.22);
    const clip: CachedAudioClip = {
      samples: merged,
      sampleRate,
      createdAt: Date.now(),
    };
    await saveCachedClip(key, clip);
    return { clip, fromCache: false };
  } finally {
    if (onDownloadProgress) {
      progressListeners.delete(onDownloadProgress);
    }
  }
}

// =========================================================================
// Web Audio Playback + Smart Web Speech Fallback
// =========================================================================

let audioContext: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let playbackToken = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

/**
 * Unlocks Web Audio synchronously inside a user click/tap gesture so audio can play
 * cleanly after async Kokoro WASM download/generation finishes.
 */
export function unlockWebAudio(): void {
  try {
    const ac = getAudioContext();
    if (!ac) return;
    if (ac.state === 'suspended') {
      void ac.resume();
    }
    const buffer = ac.createBuffer(1, 1, 22050);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    src.start(0);
  } catch {
    // ignore unlock failures
  }
}

export function stopInBrowserReadAloud(): void {
  playbackToken++;
  if (activeSourceNode) {
    try {
      activeSourceNode.onended = null;
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {
      // ignore already-stopped nodes
    }
    activeSourceNode = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

async function playPcmClip(
  clip: CachedAudioClip,
  token: number
): Promise<void> {
  const ac = getAudioContext();
  if (!ac) throw new Error('AudioContext unavailable');
  if (ac.state === 'suspended') {
    await ac.resume();
  }
  if (token !== playbackToken) return;
  if (ac.state !== 'running') {
    throw new Error('AudioContext locked');
  }

  return new Promise<void>((resolve, reject) => {
    try {
      const audioBuffer = ac.createBuffer(1, clip.samples.length, clip.sampleRate);
      audioBuffer.getChannelData(0).set(clip.samples);
      const source = ac.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ac.destination);
      activeSourceNode = source;

      const safetyMs = Math.ceil((clip.samples.length / clip.sampleRate) * 1000) + 1500;
      const safetyTimer = window.setTimeout(() => {
        if (activeSourceNode === source) activeSourceNode = null;
        resolve();
      }, safetyMs);

      source.onended = () => {
        window.clearTimeout(safetyTimer);
        if (activeSourceNode === source) activeSourceNode = null;
        resolve();
      };

      source.start(0);
    } catch (err) {
      reject(err);
    }
  });
}

async function speakWithWebSpeechFallback(
  text: string,
  token: number
): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const voices = await loadBrowserSpeechVoices(500);
  if (token !== playbackToken) return;

  const bestVoice = selectBestNaturalVoice(voices, 'en');
  return new Promise<void>((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = bestVoice?.lang || 'en-US';
    if (bestVoice) {
      utter.voice = bestVoice;
    }
    utter.rate = 0.96;
    utter.pitch = 1.0;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  });
}

/**
 * 100% in-browser Read Aloud:
 * 1. Instant hit from memory / IndexedDB cache (works offline & across refreshes)
 * 2. Kokoro-82M neural TTS running inside a Web Worker (zero API key, caches to IndexedDB)
 * 3. Automatic fallback to ranked natural browser SpeechSynthesis (iOS / offline / errors)
 */
export async function speakInBrowser(
  text: string,
  voice: KokoroVoiceId = DEFAULT_KOKORO_VOICE,
  callbacks: SpeakCallbacks = {}
): Promise<void> {
  const cleaned = normalizeSpeechText(text);
  if (!cleaned) {
    callbacks.onStatus?.({ phase: 'idle' });
    callbacks.onEnd?.();
    return;
  }

  stopInBrowserReadAloud();
  const token = playbackToken;

  // Unlock AudioContext immediately inside the click handler gesture
  unlockWebAudio();

  const key = buildTtsCacheKey(voice, cleaned);
  const fastHit = await getCachedClip(key);
  if (token !== playbackToken) return;

  if (fastHit) {
    try {
      callbacks.onStatus?.({ phase: 'playing', engine: 'kokoro-cache' });
      await playPcmClip(fastHit, token);
      if (token === playbackToken) {
        callbacks.onStatus?.({ phase: 'idle' });
        callbacks.onEnd?.();
      }
      return;
    } catch {
      // fall through to Web Speech if Web Audio fails
    }
  }

  if (!isIosDevice() && !workerFailed) {
    callbacks.onStatus?.({
      phase: latestDownloadPct >= 100 ? 'generating' : 'loading',
      downloadProgress: latestDownloadPct > 0 && latestDownloadPct < 100 ? latestDownloadPct : undefined,
      engine: 'kokoro-worker',
    });

    try {
      const { clip, fromCache } = await getOrSynthesizeClip(cleaned, voice, (pct) => {
        if (token !== playbackToken) return;
        callbacks.onStatus?.({
          phase: pct >= 99 ? 'generating' : 'loading',
          downloadProgress: pct,
          engine: 'kokoro-worker',
        });
      });

      if (token !== playbackToken) return;

      callbacks.onStatus?.({
        phase: 'playing',
        engine: fromCache ? 'kokoro-cache' : 'kokoro-worker',
      });
      await playPcmClip(clip, token);
      if (token === playbackToken) {
        callbacks.onStatus?.({ phase: 'idle' });
        callbacks.onEnd?.();
      }
      return;
    } catch {
      // Seamless fallback to smart ranked browser SpeechSynthesis below
    }
  }

  if (token !== playbackToken) return;
  callbacks.onStatus?.({ phase: 'playing', engine: 'webspeech' });
  await speakWithWebSpeechFallback(cleaned, token);
  if (token === playbackToken) {
    callbacks.onStatus?.({ phase: 'idle' });
    callbacks.onEnd?.();
  }
}

/**
 * Quietly pre-generates and caches an upcoming question into IndexedDB once the
 * Kokoro worker is already loaded (no-op if Kokoro hasn't been initialized yet).
 */
export function prefetchKokoroClipIfReady(
  text: string,
  voice: KokoroVoiceId = DEFAULT_KOKORO_VOICE
): void {
  if (!workerReadyPromise || workerFailed || isIosDevice() || latestDownloadPct < 100) return;
  const cleaned = normalizeSpeechText(text);
  if (!cleaned) return;
  void getOrSynthesizeClip(cleaned, voice).catch(() => {
    // Silent background prefetch
  });
}

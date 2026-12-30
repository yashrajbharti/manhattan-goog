export interface SpeechSynthesisVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const ROBOTIC_VOICE_PATTERNS = [
  /espeak/i,
  /\balbert\b/i,
  /\bfred\b/i,
  /\bzarvox\b/i,
  /\btrinoids\b/i,
  /\bbells\b/i,
  /\bboing\b/i,
  /\bbubbles\b/i,
  /\bcellos\b/i,
  /\bderanged\b/i,
  /\bgood news\b/i,
  /\bhysterical\b/i,
  /\bjunior\b/i,
  /\bkathy\b/i,
  /\bpipe organ\b/i,
  /\bwhisper\b/i,
  /\bcompact\b/i,
  /microsoft david/i,
  /microsoft zira/i,
  /microsoft mark/i,
];

const PREFERRED_VOICE_PATTERNS: Array<{ pattern: RegExp; score: number }> = [
  { pattern: /google us english/i, score: 120 },
  { pattern: /microsoft aria.*online.*natural/i, score: 118 },
  { pattern: /microsoft jenny.*online.*natural/i, score: 116 },
  { pattern: /microsoft guy.*online.*natural/i, score: 114 },
  { pattern: /(ava|zoe|allison|samantha|nicky|evan).*(premium|enhanced)/i, score: 112 },
  { pattern: /online\s*\(natural\)/i, score: 110 },
  { pattern: /\b(neural|natural)\b/i, score: 105 },
  { pattern: /\b(premium|enhanced)\b/i, score: 98 },
  { pattern: /google uk english/i, score: 95 },
  { pattern: /\bsiri\b/i, score: 92 },
  { pattern: /\b(samantha|ava|allison|alex|daniel|karen|moira|tessa)\b/i, score: 80 },
];

export function scoreSpeechVoice(
  voice: SpeechSynthesisVoiceLike,
  langPrefix = 'en'
): number {
  const normalizedLang = (voice.lang || '').toLowerCase();
  const prefix = langPrefix.toLowerCase();
  if (!normalizedLang.startsWith(prefix)) {
    return -1000;
  }

  let score = 0;

  if (normalizedLang === 'en-us' || normalizedLang === 'en_us') {
    score += 18;
  } else if (normalizedLang.startsWith('en-gb') || normalizedLang.startsWith('en-au')) {
    score += 10;
  }

  for (const bad of ROBOTIC_VOICE_PATTERNS) {
    if (bad.test(voice.name)) {
      score -= 120;
      break;
    }
  }

  for (const { pattern, score: bonus } of PREFERRED_VOICE_PATTERNS) {
    if (pattern.test(voice.name)) {
      score += bonus;
      break;
    }
  }

  // Cloud / network voices on desktop Chrome & Edge are typically neural rather than legacy OS synth
  if (voice.localService === false) {
    score += 20;
  }

  if (voice.default) {
    score += 4;
  }

  return score;
}

export function selectBestNaturalVoice<T extends SpeechSynthesisVoiceLike>(
  voices: readonly T[],
  langPrefix = 'en'
): T | null {
  if (!voices || voices.length === 0) return null;

  let best: T | null = null;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const score = scoreSpeechVoice(voice, langPrefix);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return bestScore > -1000 ? best : null;
}

export function loadBrowserSpeechVoices(timeoutMs = 600): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      resolve(window.speechSynthesis.getVoices());
    };
    const onVoicesChanged = () => finish();
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    window.setTimeout(finish, timeoutMs);
  });
}

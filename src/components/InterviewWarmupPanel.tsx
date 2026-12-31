import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Info,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type {
  ActiveTracksPair,
  InterviewCategory,
  InterviewJudgeFeedback,
  InterviewPracticeAttempt,
  InterviewQuestion,
  JobTrack,
} from '../types';
import { ROLE_CATEGORY_BY_TRACK } from '../utils/tracks';
import { INTERVIEW_QUESTIONS } from '../data/interviewQuestions';
import {
  analyzeSpokenAnswerLocally,
  COMPLETED_QUESTIONS_STORAGE_KEY,
  filterInterviewQuestions,
  judgeInterviewAnswer,
  pickWarmupSession,
  toggleCompletedQuestionId,
  transcribeInterviewAudioBlob,
} from '../utils/interviewCoach';
import { useBrowserAiWorker } from '../utils/aiClient';
import {
  isIosDevice,
  KOKORO_VOICE_STORAGE_KEY,
  KOKORO_VOICES,
  type KokoroVoiceId,
  prefetchKokoroClipIfReady,
  resolveStoredKokoroVoice,
  speakInBrowser,
  stopInBrowserReadAloud,
} from '../utils/kokoroTts';
import { getTodayIso } from '../utils/filters';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import { localizeKnownErrorMessage } from '../utils/i18n';
import { AppSelect } from './AppSelect';
import { IconTooltip } from './IconTooltip';
import { WorkerProgressBar } from './WorkerProgressBar';

interface InterviewWarmupPanelProps {
  activeTracks: ActiveTracksPair;
  attempts: Record<string, InterviewPracticeAttempt>;
  practicedTodayIds: string[];
  lang: AppLanguage;
  t: Dictionary;
  resetToSessionSignal?: number;
  onRecordPractice: (attempt: InterviewPracticeAttempt) => void;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type WarmupSubMode = 'session' | 'bank';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const InterviewWarmupPanel: React.FC<InterviewWarmupPanelProps> = ({
  activeTracks,
  attempts,
  practicedTodayIds,
  lang,
  t,
  resetToSessionSignal = 0,
  onRecordPractice,
}) => {
  const g = t.grind;
  const [subMode, setSubMode] = useState<WarmupSubMode>('session');

  useEffect(() => {
    if (resetToSessionSignal > 0) {
      setSubMode('session');
    }
  }, [resetToSessionSignal]);
  const [trackFilter, setTrackFilter] = useState<JobTrack | 'all'>('all');
  const [sessionSeed, setSessionSeed] = useState(0);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);

  // Active custom question (when jumping from the Q&A bank or practicing a follow-up)
  const [customActiveQuestion, setCustomActiveQuestion] = useState<InterviewQuestion | null>(null);

  // Bank filter & explicit completion state
  const [bankSearch, setBankSearch] = useState('');
  const [bankCategory, setBankCategory] = useState<InterviewCategory | 'all'>('all');

  const activeCategories = useMemo<InterviewCategory[]>(
    () => [
      'background',
      'behavioral',
      ROLE_CATEGORY_BY_TRACK[activeTracks[0]],
      ROLE_CATEGORY_BY_TRACK[activeTracks[1]],
      'situational',
      'googleyness',
    ],
    [activeTracks]
  );

  // Reset track & category filters cleanly if the user swaps out an active track from the header
  useEffect(() => {
    if (trackFilter !== 'all' && !activeTracks.includes(trackFilter)) {
      setTrackFilter('all');
      setSessionIndex(0);
      setSessionDone(false);
    }
    if (bankCategory !== 'all' && !activeCategories.includes(bankCategory)) {
      setBankCategory('all');
    }
  }, [activeTracks, activeCategories, trackFilter, bankCategory]);
  const [expandedBankIds, setExpandedBankIds] = useState<Record<string, boolean>>({});
  const [hideCompletedInBank, setHideCompletedInBank] = useState(false);
  const [completedQuestionIds, setCompletedQuestionIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(COMPLETED_QUESTIONS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        COMPLETED_QUESTIONS_STORAGE_KEY,
        JSON.stringify(completedQuestionIds)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [completedQuestionIds]);

  const completedSet = useMemo(() => new Set(completedQuestionIds), [completedQuestionIds]);

  const handleToggleQuestionComplete = (questionId: string) => {
    setCompletedQuestionIds((prev) => toggleCompletedQuestionId(prev, questionId));
  };

  // Practice studio state
  const [answerText, setAnswerText] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'webspeech' | 'audio' | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const [speechDownloadPct, setSpeechDownloadPct] = useState<number | null>(null);
  const [kokoroVoice, setKokoroVoice] = useState<KokoroVoiceId>(() => {
    try {
      return resolveStoredKokoroVoice(window.localStorage.getItem(KOKORO_VOICE_STORAGE_KEY));
    } catch {
      return resolveStoredKokoroVoice(null);
    }
  });
  const [showHint, setShowHint] = useState(false);
  const [showModelAnswer, setShowModelAnswer] = useState(false);

  const [judging, setJudging] = useState(false);
  const [judgeError, setJudgeError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<InterviewJudgeFeedback | null>(null);
  const [copiedPolished, setCopiedPolished] = useState(false);
  const aiWorker = useBrowserAiWorker();

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const baseAnswerAtRecordStartRef = useRef('');
  const finalSpeechBufferRef = useRef('');
  const showVoicePicker = useMemo(() => !isIosDevice(), []);

  const practicedAllIds = useMemo(() => Object.keys(attempts), [attempts]);
  const practicedAllIdsRef = useRef<string[]>(practicedAllIds);
  practicedAllIdsRef.current = practicedAllIds;
  const completedIdsRef = useRef<string[]>(completedQuestionIds);
  completedIdsRef.current = completedQuestionIds;

  // Keep the 5-question session stable while practicing so Check with AI
  // never swaps out the current question or clears the AI Coach verdict.
  const sessionQuestions = useMemo(
    () =>
      pickWarmupSession(
        INTERVIEW_QUESTIONS,
        trackFilter,
        5,
        practicedAllIdsRef.current,
        sessionSeed,
        completedIdsRef.current,
        activeTracks
      ),
    [trackFilter, sessionSeed, activeTracks]
  );

  const activeQuestion: InterviewQuestion =
    customActiveQuestion ??
    sessionQuestions[Math.min(sessionIndex, Math.max(0, sessionQuestions.length - 1))] ??
    INTERVIEW_QUESTIONS[0];

  const stopReadAloud = () => {
    stopInBrowserReadAloud();
    setIsLoadingSpeech(false);
    setSpeechDownloadPct(null);
    setIsSpeakingQuestion(false);
  };

  // Hydrate saved answer/feedback when activeQuestion changes
  useEffect(() => {
    stopReadAloud();
    const saved = attempts[activeQuestion.id];
    setAnswerText(saved?.answer ?? '');
    setFeedback(saved?.feedback ?? null);
    setJudgeError(null);
    setMicError(null);
    setInterimTranscript('');
    setShowHint(false);
    setShowModelAnswer(false);
    setCopiedPolished(false);
  }, [activeQuestion.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recording duration timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  // Cleanup speech synthesis, audio & mic on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      stopInBrowserReadAloud();
    };
  }, []);

  const combinedAnswer = interimTranscript
    ? `${answerText.trim()}${answerText.trim() ? ' ' : ''}${interimTranscript}`.trim()
    : answerText;

  const localAnalysis = useMemo(
    () => analyzeSpokenAnswerLocally(combinedAnswer, activeQuestion.keyTerms),
    [combinedAnswer, activeQuestion.keyTerms]
  );

  const scopedBankTotal = useMemo(
    () =>
      INTERVIEW_QUESTIONS.filter(
        (q) => q.track === 'both' || activeTracks.includes(q.track)
      ).length,
    [activeTracks]
  );

  const filteredBank = useMemo(
    () =>
      filterInterviewQuestions(INTERVIEW_QUESTIONS, {
        track: trackFilter,
        activeTracks,
        category: bankCategory,
        query: bankSearch,
        completedIds: completedQuestionIds,
        hideCompleted: hideCompletedInBank,
      }),
    [trackFilter, activeTracks, bankCategory, bankSearch, completedQuestionIds, hideCompletedInBank]
  );

  const handleVoiceChange = (nextVoice: KokoroVoiceId) => {
    stopReadAloud();
    setKokoroVoice(nextVoice);
    try {
      window.localStorage.setItem(KOKORO_VOICE_STORAGE_KEY, nextVoice);
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleReadAloud = async () => {
    if (typeof window === 'undefined') return;
    if (isSpeakingQuestion || isLoadingSpeech) {
      stopReadAloud();
      return;
    }

    const questionText = activeQuestion.question.trim();
    if (!questionText) return;

    const upcomingQuestion = !customActiveQuestion
      ? sessionQuestions[sessionIndex + 1]?.question
      : undefined;

    await speakInBrowser(questionText, kokoroVoice, {
      onStatus: ({ phase, downloadProgress, engine }) => {
        if (phase === 'loading' || phase === 'generating') {
          setIsLoadingSpeech(true);
          setIsSpeakingQuestion(false);
          setSpeechDownloadPct(
            phase === 'loading' && typeof downloadProgress === 'number'
              ? downloadProgress
              : null
          );
        } else if (phase === 'playing') {
          setIsLoadingSpeech(false);
          setSpeechDownloadPct(null);
          setIsSpeakingQuestion(true);
          if (
            upcomingQuestion &&
            (engine === 'kokoro-worker' || engine === 'kokoro-cache')
          ) {
            prefetchKokoroClipIfReady(upcomingQuestion, kokoroVoice);
          }
        } else {
          setIsLoadingSpeech(false);
          setSpeechDownloadPct(null);
          setIsSpeakingQuestion(false);
        }
      },
      onEnd: () => {
        setIsLoadingSpeech(false);
        setSpeechDownloadPct(null);
        setIsSpeakingQuestion(false);
      },
    });
  };

  const stopRecording = () => {
    if (recordingMode === 'webspeech' && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setIsRecording(false);
      setRecordingMode(null);
      setInterimTranscript('');
      return;
    }
    if (recordingMode === 'audio' && mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      setIsRecording(false);
      setRecordingMode(null);
    }
  };

  const startAudioRecorderFallback = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setMicError(
          lang === 'uk'
            ? 'Мікрофон недоступний у цьому браузері. Ви можете ввести відповідь текстом нижче.'
            : 'Microphone capture is unavailable in this browser. You can type your answer directly below.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 200) return;
        setIsTranscribing(true);
        setMicError(null);
        try {
          const transcript = await transcribeInterviewAudioBlob(blob);
          if (transcript.trim()) {
            setAnswerText((prev) => (prev.trim() ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
          }
        } catch (err) {
          setMicError(
            err instanceof Error
              ? localizeKnownErrorMessage(err.message, t)
              : t.errors.transcriptionFailed
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingMode('audio');
      setMicError(null);
    } catch {
      setMicError(
        lang === 'uk'
          ? 'Доступ до мікрофона відхилено. Дозвольте мікрофон або введіть відповідь текстом.'
          : 'Microphone permission was blocked or unavailable. Allow mic access or type your answer below.'
      );
    }
  };

  const handleToggleMic = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    setMicError(null);

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        baseAnswerAtRecordStartRef.current = answerText.trim();
        finalSpeechBufferRef.current = '';

        rec.onresult = (event) => {
          let interim = '';
          let addedFinal = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res[0]?.transcript ?? '';
            if (res.isFinal) {
              addedFinal += `${piece} `;
            } else {
              interim += piece;
            }
          }
          if (addedFinal.trim()) {
            finalSpeechBufferRef.current = `${finalSpeechBufferRef.current} ${addedFinal}`.trim();
            const merged = [baseAnswerAtRecordStartRef.current, finalSpeechBufferRef.current]
              .filter(Boolean)
              .join(' ');
            setAnswerText(merged);
          }
          setInterimTranscript(interim.trim());
        };

        rec.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMicError(
              lang === 'uk'
                ? 'Доступ до мікрофона заборонено. Ви можете ввести відповідь текстом.'
                : 'Microphone permission was denied. You can allow mic access or type your answer directly.'
            );
          } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setMicError(`Speech recognition issue (${event.error}). You can edit or type directly.`);
          }
          setIsRecording(false);
          setRecordingMode(null);
          setInterimTranscript('');
        };

        rec.onend = () => {
          setIsRecording(false);
          setRecordingMode(null);
          setInterimTranscript('');
        };

        recognitionRef.current = rec;
        rec.start();
        setIsRecording(true);
        setRecordingMode('webspeech');
        return;
      } catch {
        // Fall through to MediaRecorder fallback
      }
    }

    await startAudioRecorderFallback();
  };

  const handleJudgeAnswer = async () => {
    if (isRecording) stopRecording();
    const cleaned = combinedAnswer.trim();
    if (cleaned.length < 8) {
      setJudgeError(
        lang === 'uk'
          ? 'Скажіть або напишіть принаймні пару речень перед оцінкою AI-коучем.'
          : 'Speak or write at least a couple of sentences before asking the AI Coach to judge.'
      );
      return;
    }

    setJudging(true);
    setJudgeError(null);
    try {
      const result = await judgeInterviewAnswer({
        question: activeQuestion.question,
        whyAsked: activeQuestion.whyAsked,
        category: activeQuestion.category,
        track: activeQuestion.track,
        answer: cleaned,
        keyTerms: activeQuestion.keyTerms,
        talkingPoints: activeQuestion.talkingPoints,
        sampleAnswer: activeQuestion.sampleAnswer,
        lang,
      });
      setFeedback(result);
      onRecordPractice({
        questionId: activeQuestion.id,
        answer: cleaned,
        feedback: result,
        practicedAt: new Date().toISOString(),
        dateIso: getTodayIso(),
      });
    } catch (err) {
      setJudgeError(
        err instanceof Error
          ? localizeKnownErrorMessage(err.message, t)
          : t.errors.answerJudgmentFailed
      );
    } finally {
      setJudging(false);
    }
  };

  const handleStartFreshSession = () => {
    setCustomActiveQuestion(null);
    setSessionSeed((s) => s + 1);
    setSessionIndex(0);
    setSessionDone(false);
    setSubMode('session');
  };

  const handlePracticeBankQuestion = (q: InterviewQuestion) => {
    setCustomActiveQuestion(q);
    setSessionDone(false);
    setSubMode('session');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeFollowUp = (followUpText: string) => {
    const followUpQ: InterviewQuestion = {
      id: `${activeQuestion.id}-followup-${Date.now()}`,
      track: activeQuestion.track,
      category: activeQuestion.category,
      question: followUpText,
      whyAsked: 'Probing follow-up generated from your previous answer to test depth and clarity.',
      keyTerms: activeQuestion.keyTerms,
      talkingPoints: [
        'Reference a concrete example or trade-off directly',
        'Keep your follow-up crisp (30–60 seconds)',
        'End with the measurable lesson or outcome',
      ],
      sampleAnswer:
        'Anchor directly on the specific detail the interviewer probed, explain the trade-off you weighed, and close with the concrete metric or safeguard you put in place.',
    };
    setCustomActiveQuestion(followUpQ);
    setAnswerText('');
    setFeedback(null);
    setSessionDone(false);
    setSubMode('session');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextSessionQuestion = () => {
    if (isRecording) stopRecording();
    const cleaned = combinedAnswer.trim();
    if (cleaned.length >= 8) {
      const todayIso = getTodayIso();
      const existing = attempts[activeQuestion.id];
      const alreadyRecordedSameToday =
        practicedTodayIds.includes(activeQuestion.id) &&
        existing?.dateIso === todayIso &&
        existing?.answer.trim() === cleaned;
      if (!alreadyRecordedSameToday) {
        onRecordPractice({
          questionId: activeQuestion.id,
          answer: cleaned,
          feedback: feedback ?? existing?.feedback,
          practicedAt: new Date().toISOString(),
          dateIso: todayIso,
        });
      }
    }
    if (customActiveQuestion) {
      setCustomActiveQuestion(null);
      return;
    }
    if (sessionIndex + 1 >= sessionQuestions.length) {
      setSessionDone(true);
    } else {
      setSessionIndex((idx) => idx + 1);
    }
  };

  const handleCopyPolished = async () => {
    if (!feedback?.polishedSample) return;
    try {
      await navigator.clipboard.writeText(feedback.polishedSample);
      setCopiedPolished(true);
      window.setTimeout(() => setCopiedPolished(false), 1800);
    } catch {
      // ignore
    }
  };

  const verdictBadgeClass = (verdict: InterviewJudgeFeedback['verdict']) => {
    switch (verdict) {
      case 'Strong Hire Signal':
        return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
      case 'Hire Signal':
        return 'border-primary/35 bg-primary/12 text-primary';
      case 'Needs Polish':
        return 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300';
      case 'Off-Topic':
        return 'border-destructive/45 bg-destructive/12 text-destructive';
      default:
        return 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300';
    }
  };

  const verdictLabel = (verdict: InterviewJudgeFeedback['verdict']) => {
    if (lang !== 'uk') return verdict;
    switch (verdict) {
      case 'Strong Hire Signal':
        return 'Сильний сигнал (Strong Hire)';
      case 'Hire Signal':
        return 'Позитивний сигнал (Hire)';
      case 'Needs Polish':
        return 'Потребує доопрацювання';
      case 'Off-Topic':
        return 'Не по темі';
      default:
        return 'Занадто коротко';
    }
  };

  const rubricItems = feedback
    ? [
        { label: g.rubricClarity, score: feedback.rubricScores.clarity },
        { label: g.rubricStructure, score: feedback.rubricScores.structure },
        { label: g.rubricRole, score: feedback.rubricScores.roleKnowledge },
        { label: g.rubricGoogleyness, score: feedback.rubricScores.googleyness },
      ]
    : [];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact unboxed control strip: Track filter + Warmup / 108 Bank switcher */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5">
        <div
          className="grid w-full grid-cols-3 gap-1 rounded-xl border-2 border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto"
          role="group"
          aria-label={g.filterInterviewTrack}
        >
          {(
            [
              {
                id: 'all' as const,
                mobileLabel: t.jobs.all,
                label: t.jobs.all,
              },
              {
                id: activeTracks[0],
                mobileLabel: t.tracksShort[activeTracks[0]],
                label: t.tracks[activeTracks[0]],
              },
              {
                id: activeTracks[1],
                mobileLabel: t.tracksShort[activeTracks[1]],
                label: t.tracks[activeTracks[1]],
              },
            ]
          ).map((opt) => {
            const active = trackFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTrackFilter(opt.id);
                  setSessionIndex(0);
                  setSessionDone(false);
                }}
                className={`rounded-lg border-2 px-2 py-1.5 text-center text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 sm:px-3 ${
                  active
                    ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className="sm:hidden">{opt.mobileLabel}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid w-full grid-cols-2 gap-1 rounded-xl border-2 border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setSubMode('session')}
            className={`rounded-lg border-2 px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 sm:px-3.5 ${
              subMode === 'session'
                ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <span className="sm:hidden">{lang === 'uk' ? '5 питань' : '5-Q Warmup'}</span>
            <span className="hidden sm:inline">{g.warmupSubSession}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('bank')}
            data-testid="open-question-bank-btn"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-100 sm:px-3.5 ${
              subMode === 'bank'
                ? 'border-border bg-card text-foreground shadow-[0_2px_0_var(--surface-ledge)]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">
              {lang === 'uk'
                ? `Усі ${scopedBankTotal} Q&A`
                : `${scopedBankTotal} Q&A Bank`}
            </span>
            <span className="hidden sm:inline">
              {g.warmupSubBank(scopedBankTotal)}
            </span>
          </button>
        </div>
      </div>

      {subMode === 'session' ? (
        sessionDone ? (
          <div
            data-testid="warmup-session-complete"
            className="rounded-2xl border-2 border-border bg-card p-8 text-center shadow-[0_5px_0_var(--surface-ledge)] sm:p-10"
          >
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-primary/40 bg-primary/15 text-primary">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground">
              {g.sessionCompleteTitle}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
              {g.sessionCompleteDesc(sessionQuestions.length)}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button type="button" size="lg" onClick={handleStartFreshSession}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {g.startFreshSession}
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={() => setSubMode('bank')}>
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {g.browseAllBank}
              </Button>
            </div>
          </div>
        ) : (
          /* SINGLE UNIFIED INTERVIEW WARMUP CARD */
          <section
            data-testid="interview-warmup-card"
            className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-[0_5px_0_var(--surface-ledge)]"
          >
            {/* Card Header: Question counter + category + Read aloud / Shuffle */}
            <div className="px-4 pt-3.5 pb-2.5 sm:px-8 sm:pt-5 sm:pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-primary tabular-nums">
                    {customActiveQuestion
                      ? g.customPractice
                      : g.questionOf(sessionIndex + 1, sessionQuestions.length)}
                  </span>
                  <span className="text-muted-foreground" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-foreground">
                    {t.interviewCategories[activeQuestion.category]}
                  </span>
                  <span className="text-muted-foreground" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-muted-foreground">
                    {activeQuestion.track === 'both'
                      ? `${t.tracksShort[activeTracks[0]]} & ${t.tracksShort[activeTracks[1]]}`
                      : t.tracksShort[activeQuestion.track]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    data-testid="read-aloud-btn"
                    onClick={() => void handleToggleReadAloud()}
                    aria-label={isSpeakingQuestion || isLoadingSpeech ? g.stopReading : g.listenQuestion}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {isLoadingSpeech ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                    ) : isSpeakingQuestion ? (
                      <VolumeX className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    )}
                    {isLoadingSpeech
                      ? speechDownloadPct !== null
                        ? lang === 'uk'
                          ? `Голос ${speechDownloadPct}%...`
                          : `Loading voice ${speechDownloadPct}%...`
                        : lang === 'uk'
                          ? 'Озвучення...'
                          : 'Preparing audio...'
                      : isSpeakingQuestion
                        ? g.stopReading
                        : g.listenQuestion}
                  </Button>
                  {showVoicePicker && (
                    <AppSelect<KokoroVoiceId>
                      value={kokoroVoice}
                      onValueChange={handleVoiceChange}
                      ariaLabel={g.selectReadAloudVoice}
                      size="sm"
                      align="end"
                      triggerLabel={
                        KOKORO_VOICES.find((v) => v.id === kokoroVoice)?.label.split(' ')[0] ??
                        'Heart'
                      }
                      triggerClassName="h-7 gap-1 rounded-lg border border-border/80 bg-muted/40 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground shadow-none hover:bg-muted/80 hover:text-foreground"
                      contentClassName="min-w-[132px]"
                      options={KOKORO_VOICES.map((v) => ({ value: v.id, label: v.label }))}
                    />
                  )}
                  <IconTooltip label={g.newSession} side="bottom">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      data-testid="new-set-btn"
                      onClick={handleStartFreshSession}
                      aria-label={g.newSession}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{g.newSession}</span>
                    </Button>
                  </IconTooltip>
                </div>
              </div>

              {/* Thin 5-segment progress rail */}
              {!customActiveQuestion && (
                <div
                  className="mt-3 flex items-center gap-1.5"
                  aria-label={g.warmupProgress}
                >
                  {sessionQuestions.map((sq, idx) => {
                    const done = Boolean(attempts[sq.id]?.feedback);
                    const current = idx === sessionIndex;
                    return (
                      <button
                        key={sq.id}
                        type="button"
                        onClick={() => setSessionIndex(idx)}
                        aria-label={g.jumpToQuestion(idx + 1)}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          current
                            ? 'bg-primary'
                            : done
                              ? 'bg-primary/55'
                              : 'bg-muted hover:bg-muted-foreground/30'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Centered Question Stage + Big Circular Speak Hero Button */}
            <div className="px-4 pt-2 pb-4 sm:px-10 sm:pt-4 sm:pb-5">
              <div className="mx-auto max-w-2xl text-center">
                <h2
                  data-testid="active-interview-question"
                  className="font-display text-lg font-semibold leading-snug tracking-tight text-balance text-foreground sm:text-2xl"
                >
                  {activeQuestion.question}
                </h2>

                {/* Subtle centered helper disclosures */}
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
                  <button
                    type="button"
                    data-testid="hint-toggle-btn"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Info className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {g.hintToggle}
                    {showHint ? (
                      <ChevronUp className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>

                  <span className="hidden text-border sm:inline" aria-hidden="true">
                    |
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowModelAnswer((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {showModelAnswer ? g.hideModelAnswer : g.showModelAnswer}
                  </button>
                </div>
              </div>

              {showHint && (
                <div
                  data-testid="hint-box"
                  className="mx-auto mt-3.5 max-w-2xl rounded-xl border border-primary/25 bg-primary/[0.05] p-3.5 text-left text-xs"
                >
                  <p className="font-semibold text-primary">{g.whatGoogleLooksFor}</p>
                  <p className="mt-1 text-muted-foreground">{activeQuestion.whyAsked}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-foreground/90">
                    {activeQuestion.talkingPoints.map((tp, i) => (
                      <li key={i}>{tp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {showModelAnswer && (
                <div className="mx-auto mt-3.5 max-w-2xl rounded-xl border border-primary/25 bg-primary/[0.05] p-3.5 text-left text-xs leading-relaxed">
                  <p className="font-semibold text-primary">
                    {lang === 'uk' ? 'Зразок відповіді' : 'Model answer'}
                  </p>
                  <p className="mt-1.5 text-foreground/90">{activeQuestion.sampleAnswer}</p>
                </div>
              )}

              {/* Big Circular Center Mic Button (Google Interview Warmup Signature Control) */}
              <div className="my-3 flex flex-col items-center justify-center sm:my-4">
                <div className="relative flex items-center justify-center">
                  {isRecording && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-3 rounded-full bg-destructive/20 animate-ping"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void handleToggleMic()}
                    disabled={isTranscribing}
                    data-testid="mic-record-btn"
                    aria-label={
                      isTranscribing
                        ? g.transcribing
                        : isRecording
                          ? g.stopRecording
                          : g.speakAnswer
                    }
                    className={`relative z-10 inline-flex h-[76px] w-[76px] items-center justify-center rounded-full transition-[transform,box-shadow,background-color] duration-100 ease-out focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/20 sm:h-24 sm:w-24 ${
                      isRecording
                        ? 'bg-destructive text-white shadow-[0_6px_0_var(--destructive-ledge)] active:translate-y-[6px] active:shadow-none'
                        : 'bg-primary text-primary-foreground shadow-[0_6px_0_var(--primary-ledge)] hover:bg-[var(--primary-hover)] active:translate-y-[6px] active:shadow-none'
                    } disabled:pointer-events-none disabled:opacity-60`}
                  >
                    {isTranscribing ? (
                      <Loader2 className="h-9 w-9 animate-spin sm:h-10 sm:w-10" aria-hidden="true" />
                    ) : isRecording ? (
                      <Square className="h-8 w-8 fill-current sm:h-9 sm:w-9" aria-hidden="true" />
                    ) : (
                      <Mic className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="mt-2.5 text-center">
                  {isTranscribing ? (
                    <p className="text-xs font-medium text-primary">{g.transcribing}</p>
                  ) : isRecording ? (
                    <p className="text-xs font-semibold text-destructive">
                      {g.stopRecording}{' '}
                      <span className="ml-1 font-mono tabular-nums">
                        {formatTimer(recordingSeconds)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-muted-foreground">
                      {g.tapToSpeak}
                    </p>
                  )}
                </div>
              </div>

              {micError && (
                <div
                  role="alert"
                  className="mx-auto mb-3 flex max-w-2xl items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  <MicOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{micError}</span>
                </div>
              )}

              {/* Seamless Transcript / Answer Editor */}
              <div className="mx-auto max-w-2xl space-y-2">
                <Textarea
                  data-testid="interview-answer-textarea"
                  aria-label={g.answerLabel}
                  rows={2}
                  value={combinedAnswer}
                  onChange={(e) => {
                    setInterimTranscript('');
                    setAnswerText(e.target.value);
                  }}
                  placeholder={g.answerPlaceholder}
                  className="min-h-[70px] resize-y rounded-xl bg-muted/25 text-sm leading-relaxed focus-visible:bg-card"
                />

                {judgeError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{judgeError}</span>
                  </div>
                )}

                {/* Primary CTA: Oversized tactile brutalist Check with AI button */}
                <div className="flex justify-center pt-1.5">
                  <Button
                    type="button"
                    onClick={() => void handleJudgeAnswer()}
                    disabled={judging || isTranscribing}
                    data-testid="judge-answer-btn"
                    className="h-13 gap-2.5 rounded-[18px] px-10 text-base font-bold uppercase tracking-[0.04em] shadow-[0_6px_0_var(--primary-ledge)] active:not-aria-[haspopup]:translate-y-[6px] active:not-aria-[haspopup]:shadow-[0_0_0_var(--primary-ledge)]"
                  >
                    {judging ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    )}
                    {judging ? g.judgingWithAi : g.judgeWithAi}
                  </Button>
                </div>

                {(judging || isTranscribing) && (
                  <WorkerProgressBar
                    workerState={aiWorker.workerState}
                    workerProgress={aiWorker.workerProgress}
                    workerStatusText={aiWorker.workerStatusText}
                    t={t}
                  />
                )}

                {/* Secondary Navigation Row below: Previous / Clear / Next */}
                <div
                  data-testid="warmup-nav-row"
                  className="flex flex-wrap items-center justify-center gap-3 pt-2.5"
                >
                  {!customActiveQuestion && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      disabled={sessionIndex === 0}
                      data-testid="prev-question-btn"
                      onClick={() => setSessionIndex((i) => Math.max(0, i - 1))}
                      className="min-w-[120px] uppercase tracking-[0.03em] text-xs"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      {g.prevQuestion}
                    </Button>
                  )}

                  {answerText.trim().length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={() => {
                        setAnswerText('');
                        setInterimTranscript('');
                        setFeedback(null);
                        setJudgeError(null);
                      }}
                      className="uppercase tracking-[0.03em] text-xs text-muted-foreground hover:text-foreground"
                    >
                      {g.clearAnswer}
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    data-testid="next-question-btn"
                    onClick={handleNextSessionQuestion}
                    className="min-w-[120px] uppercase tracking-[0.03em] text-xs"
                  >
                    {customActiveQuestion
                      ? g.backToWarmup
                      : sessionIndex + 1 >= sessionQuestions.length
                        ? g.finishSession
                        : g.nextQuestion}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>

            {/* BOTTOM OF THE SAME CARD: Live Warmup Insights */}
            <div
              data-testid="warmup-insights-footer"
              className="border-t-2 border-border bg-muted/35 px-5 py-4 sm:px-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-tight text-foreground sm:text-sm">
                  {g.instantInsights}
                </h3>
                <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                  <span>
                    {g.wordsCount}:{' '}
                    <strong className="font-semibold text-foreground">
                      {localAnalysis.wordCount}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {g.estTime}:{' '}
                    <strong className="font-semibold text-foreground">
                      {localAnalysis.estimatedSeconds}s
                    </strong>
                  </span>
                </div>
              </div>

              {/* 4-column STAR & Metrics readiness strip */}
              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                {[
                  { label: 'Situation', ok: localAnalysis.hasStarSignals.situation },
                  { label: 'Action', ok: localAnalysis.hasStarSignals.action },
                  { label: 'Result', ok: localAnalysis.hasStarSignals.result },
                  { label: 'Metrics', ok: localAnalysis.hasQuantifiedMetric },
                ].map((sig) => (
                  <div
                    key={sig.label}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 font-medium transition-colors ${
                      sig.ok
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-border/80 bg-card/70 text-muted-foreground'
                    }`}
                  >
                    {sig.ok && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                    <span>{sig.label}</span>
                  </div>
                ))}
              </div>

              {/* Detailed terms, fillers & repeated words appear once the user starts answering */}
              {localAnalysis.wordCount > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{g.jobTermsUsed}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activeQuestion.keyTerms.map((term) => {
                        const matched = localAnalysis.matchedTerms.includes(term);
                        return (
                          <span
                            key={term}
                            className={`rounded-md border px-2 py-0.5 text-xs ${
                              matched
                                ? 'border-emerald-500/35 bg-emerald-500/12 font-medium text-emerald-700 dark:text-emerald-300'
                                : 'border-border/80 bg-card/70 text-muted-foreground'
                            }`}
                          >
                            {matched ? '✓ ' : ''}
                            {term}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{g.fillerWords}</p>
                      {localAnalysis.fillerCounts.length === 0 ? (
                        <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                          {g.noFillers}
                        </p>
                      ) : (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {localAnalysis.fillerCounts.slice(0, 5).map((f) => (
                            <span
                              key={f.word}
                              className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-800 dark:text-amber-300 tabular-nums"
                            >
                              “{f.word}” ×{f.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{g.mostUsedWords}</p>
                      {localAnalysis.mostUsedWords.length === 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {localAnalysis.wordCount > 10 ? 'Good variety' : '—'}
                        </p>
                      ) : (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {localAnalysis.mostUsedWords.map((w) => (
                            <span
                              key={w.word}
                              className="rounded-md border border-border bg-card/80 px-2 py-0.5 text-xs text-foreground/85 tabular-nums"
                            >
                              {w.word} ×{w.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AI Interview Coach Verdict — Expands cleanly at the bottom of the same card */}
            {feedback && (
              <div
                data-testid="ai-coach-panel"
                className="border-t border-border bg-card px-5 py-5 sm:px-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-foreground">{g.aiCoachTitle}</h3>
                  </div>
                  <span
                    data-testid="ai-verdict-badge"
                    className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${verdictBadgeClass(
                      feedback.verdict
                    )}`}
                  >
                    {verdictLabel(feedback.verdict)} · {feedback.overallScore}/10
                  </span>
                </div>

                <div className="mt-3.5 space-y-4 text-xs">
                  <p className="text-sm leading-relaxed text-foreground/95">{feedback.summary}</p>

                  {/* 4 Google Rubric Bars */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {rubricItems.map((item) => {
                      const clamped = Math.max(0, Math.min(5, Number(item.score) || 0));
                      return (
                        <div
                          key={item.label}
                          className="rounded-lg border border-border/75 bg-muted/25 p-2.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-medium text-foreground">{item.label}</span>
                            <span className="font-mono font-semibold text-primary tabular-nums">
                              {clamped}/5
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${(clamped / 5) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {g.strengths}
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-foreground/90">
                        {feedback.strengths.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400">
                        {g.improvements}
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-foreground/90">
                        {feedback.improvements.map((imp, idx) => (
                          <li key={idx}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Polished Sample / On-topic Starter */}
                  {feedback.polishedSample && (
                    <div
                      className={`rounded-xl border p-3.5 ${
                        feedback.verdict === 'Off-Topic'
                          ? 'border-destructive/30 bg-destructive/[0.04]'
                          : 'border-primary/25 bg-primary/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`font-semibold ${
                            feedback.verdict === 'Off-Topic' ? 'text-destructive' : 'text-primary'
                          }`}
                        >
                          {feedback.verdict === 'Off-Topic'
                            ? lang === 'uk'
                              ? 'Як повернутися до теми запитання'
                              : 'How to pivot back on-topic'
                            : g.polishedSample}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleCopyPolished()}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/10"
                        >
                          {copiedPolished ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                          {copiedPolished ? t.actions.copied : t.actions.copy}
                        </button>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-foreground/90">
                        {feedback.polishedSample}
                      </p>
                    </div>
                  )}

                  {/* Follow-up Question */}
                  {feedback.followUpQuestion && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/35 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {g.followUpLabel}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-foreground">
                          {feedback.followUpQuestion}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handlePracticeFollowUp(feedback.followUpQuestion)}
                      >
                        {g.practiceFollowUp}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )
      ) : (
        /* 108 QUESTION & ANSWER BANK */
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border-2 border-border bg-card p-3.5 shadow-[0_4px_0_var(--surface-ledge)]">
            <div className="relative w-full min-w-[200px] flex-1 sm:w-auto">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder={g.searchQuestionsPlaceholder}
                aria-label={g.searchQuestionsPlaceholder}
                className="pl-9"
              />
            </div>

            <AppSelect<InterviewCategory | 'all'>
              value={bankCategory}
              onValueChange={setBankCategory}
              ariaLabel={g.filterQuestionCategory}
              triggerClassName="w-full min-w-[180px] sm:w-auto"
              options={[
                { value: 'all', label: g.allCategories },
                ...activeCategories.map((c) => ({
                  value: c,
                  label: t.interviewCategories[c],
                })),
              ]}
            />

            {completedQuestionIds.length > 0 && (
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-border bg-background px-3 text-xs font-bold text-foreground select-none hover:bg-muted/60">
                <input
                  type="checkbox"
                  data-testid="hide-completed-questions-toggle"
                  checked={hideCompletedInBank}
                  onChange={(e) => setHideCompletedInBank(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-xs border-input accent-primary"
                />
                <span>
                  {g.hideCompletedQuestions(completedQuestionIds.length)}
                </span>
              </label>
            )}

            <span
              data-testid="question-bank-count"
              className="ml-auto text-xs font-bold text-muted-foreground tabular-nums"
            >
              {g.questionBankCount(filteredBank.length, scopedBankTotal)}
            </span>
          </div>

          <div className="space-y-3">
            {filteredBank.map((q, index) => {
              const expanded = Boolean(expandedBankIds[q.id]);
              const practiced = Boolean(attempts[q.id]);
              const isCompleted = completedSet.has(q.id);
              return (
                <article
                  key={q.id}
                  data-testid={`bank-question-${q.id}`}
                  data-completed={isCompleted ? 'true' : 'false'}
                  className={`rounded-2xl border-2 bg-card p-4 shadow-[0_4px_0_var(--surface-ledge)] transition-colors ${
                    isCompleted
                      ? 'border-emerald-500/45 bg-emerald-500/[0.03] dark:border-emerald-500/35'
                      : 'border-border hover:border-primary/45'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono font-bold text-primary tabular-nums">
                          #{String(index + 1).padStart(3, '0')}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-foreground/85">
                          {t.interviewCategories[q.category]}
                        </span>
                        <span>·</span>
                        <span>
                          {q.track === 'both'
                            ? `${t.tracksShort[activeTracks[0]]} & ${t.tracksShort[activeTracks[1]]}`
                            : t.tracksShort[q.track]}
                        </span>
                        {practiced && (
                          <span className="inline-flex items-center gap-1 font-semibold text-primary">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {g.practicedBadge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold leading-snug text-foreground">
                        {q.question}
                      </h3>
                    </div>

                    <div className="flex flex-wrap shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                          setExpandedBankIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="h-8 rounded-xl px-2.5 text-xs font-bold"
                      >
                        {expanded ? g.hideModelAnswer : g.showModelAnswer}
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </Button>

                      <button
                        type="button"
                        aria-pressed={isCompleted}
                        data-testid={`mark-complete-${q.id}`}
                        onClick={() => handleToggleQuestionComplete(q.id)}
                        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-100 active:translate-y-[3px] active:shadow-none ${
                          isCompleted
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-[0_3px_0_#047857] hover:bg-emerald-500'
                            : 'border-border bg-card text-foreground shadow-[0_3px_0_var(--surface-ledge)] hover:border-emerald-500/60 hover:bg-muted/60'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 opacity-65" aria-hidden="true" />
                        )}
                        {isCompleted
                          ? g.completed
                          : g.markComplete}
                      </button>

                      <Button
                        type="button"
                        size="xs"
                        onClick={() => handlePracticeBankQuestion(q)}
                        className="h-8 rounded-xl px-3 text-xs font-bold shadow-[0_3px_0_var(--primary-ledge)] active:not-aria-[haspopup]:translate-y-[3px] active:not-aria-[haspopup]:shadow-none"
                      >
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        {g.practiceThis}
                      </Button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-3 space-y-2.5 border-t-2 border-border/70 pt-3 text-xs">
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">{g.whyGoogleAsks}</strong>{' '}
                        {q.whyAsked}
                      </p>
                      <div className="rounded-xl border-2 border-primary/25 bg-primary/5 p-3 leading-relaxed text-foreground/95">
                        <p className="mb-1 text-[11px] font-bold text-primary">
                          {lang === 'uk' ? 'Зразок відповіді' : 'Model answer'}
                        </p>
                        {q.sampleAnswer}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {g.keyTerms}
                        </span>
                        {q.keyTerms.map((kt) => (
                          <span
                            key={kt}
                            className="rounded-lg border border-border bg-muted/45 px-2 py-0.5 text-[11px] font-medium text-foreground/85"
                          >
                            {kt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

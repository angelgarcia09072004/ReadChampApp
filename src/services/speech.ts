export interface SpeechEvaluationResult {
  status: 'correct' | 'incorrect' | 'unclear';
  transcript?: string;
  accuracy?: number;
  missedWords?: string[];
  message: string;
}

export interface WordTokenSpan {
  word: string;
  index: number;
  start: number;
  end: number;
}

interface TtsWordTiming {
  index: number;
  startSec: number;
  endSec: number;
}

interface CachedTtsClip {
  audioBase64: string;
  mimeType: string;
  wordTimings: TtsWordTiming[];
}

const ttsCache = new Map<string, CachedTtsClip>();
let cachedServerAiStatus: boolean | null = null;

let activePlaybackId = 0;
let activePlaybackTimers: number[] = [];
let activeAudioElement: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeRafId: number | null = null;

const getApiBase = (): string =>
  (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const clearPlaybackResources = () => {
  if (typeof window === 'undefined') return;
  for (const id of activePlaybackTimers) {
    window.clearTimeout(id);
  }
  activePlaybackTimers = [];

  if (activeRafId !== null) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }

  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioElement = null;
  }

  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
};

const selectChildFriendlyVoice = (): SpeechSynthesisVoice | null => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const preferredPatterns = [
    /google us english/i,
    /samantha/i,
    /jenny/i,
    /aria/i,
    /zira/i,
    /karen/i,
    /victoria/i,
    /natural.*en-us/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = voices.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0]
  );
};

export const speakText = (text: string, rate = 0.78, pitch = 1.08): void => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  try {
    activePlaybackId += 1;
    clearPlaybackResources();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = selectChildFriendlyVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US';
    utterance.rate = rate;
    utterance.pitch = pitch;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
};

export const stopSpeech = (): void => {
  activePlaybackId += 1;
  clearPlaybackResources();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
};

export const getWordSpans = (text: string): WordTokenSpan[] => {
  const spans: WordTokenSpan[] = [];
  const regex = /\S+/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = regex.exec(text)) !== null) {
    spans.push({
      word: match[0],
      index: idx,
      start: match.index,
      end: match.index + match[0].length,
    });
    idx += 1;
  }
  return spans;
};

const base64ToBlob = (base64: string, mimeType: string): Blob => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
};

const formatWordForSpokenTts = (rawWord: string): string => {
  const clean = rawWord.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '');
  if (!clean) return rawWord;
  // Pronounce standalone lowercase article "a" naturally ("uh") instead of letter "AY"
  if (rawWord === 'a') return 'uh';
  return clean;
};

const estimateWordFallbackMs = (word: string, rate: number): number => {
  const clean = word.replace(/[^a-z0-9]/gi, '');
  const charCount = Math.max(2, clean.length);
  const punctuationPause = /[.,!?;:]$/.test(word) ? 160 : 0;
  const speedFactor = 0.72 / Math.max(0.5, Math.min(1.2, rate));
  return Math.round((320 + charCount * 85 + punctuationPause) * speedFactor);
};

export interface SpeakWordSyncOptions {
  rate?: number;
  pitch?: number;
  voiceSource?: 'ai' | 'teacher';
  audioUri?: string | null;
  onWordIndex: (index: number) => void;
  onEnd?: () => void;
}

const isRunningInIframe = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

const getMicDeniedMessage = (): string =>
  isRunningInIframe()
    ? 'Microphone access was blocked by this preview iframe. Open the Development App URL in a new browser tab, allow microphone access in the browser address bar, and try again!'
    : 'Microphone permission was denied. Please allow mic access in your browser address bar and try again!';

const computeWeightedWordTimings = (
  words: string[],
  durationSec: number
): TtsWordTiming[] => {
  if (words.length === 0) return [];
  const safeDuration = Math.max(0.4, durationSec);
  const weights = words.map((w) => {
    const clean = w.replace(/[^a-z0-9]/gi, '');
    const vowelGroups = (clean.toLowerCase().match(/[aeiouy]+/g) || []).length;
    const base = Math.max(1.2, vowelGroups * 1.1 + clean.length * 0.25);
    const punct = /[.,!?;:]$/.test(w) ? 0.4 : 0;
    return base + punct;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return words.map((w, i) => {
    const span = (weights[i] / totalWeight) * safeDuration;
    const startSec = Number(cursor.toFixed(3));
    cursor += span;
    const endSec = Number(cursor.toFixed(3));
    return { index: i, startSec, endSec };
  });
};

const computeDecodedBufferWordTimings = (
  buffer: AudioBuffer,
  words: string[]
): TtsWordTiming[] => {
  if (words.length === 0) return [];
  const totalDuration = buffer.duration;
  const sampleRate = buffer.sampleRate || 24000;
  const channel = buffer.getChannelData(0);
  const totalSamples = channel.length;

  if (!totalSamples || !totalDuration) {
    return computeWeightedWordTimings(words, 2.5);
  }

  const frameSize = Math.max(1, Math.floor(sampleRate * 0.015));
  const frameDuration = frameSize / sampleRate;
  const frameRms: number[] = [];
  let maxRms = 0;

  for (let s = 0; s < totalSamples; s += frameSize) {
    const end = Math.min(totalSamples, s + frameSize);
    let sumSq = 0;
    for (let i = s; i < end; i++) {
      const sample = channel[i];
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - s));
    frameRms.push(rms);
    if (rms > maxRms) maxRms = rms;
  }

  const speechThreshold = maxRms * 0.08;
  let firstFrame = frameRms.findIndex((r) => r >= speechThreshold);
  let lastFrame = frameRms.length - 1;
  while (lastFrame > 0 && frameRms[lastFrame] < speechThreshold) {
    lastFrame -= 1;
  }
  if (firstFrame < 0) firstFrame = 0;
  if (lastFrame <= firstFrame) lastFrame = frameRms.length - 1;

  const tStart = firstFrame * frameDuration;
  const tEnd = Math.min(totalDuration, (lastFrame + 1) * frameDuration);
  const speechDuration = Math.max(0.3, tEnd - tStart);

  const weights = words.map((w) => {
    const clean = w.replace(/[^a-z0-9]/gi, '');
    const vowelGroups = (clean.toLowerCase().match(/[aeiouy]+/g) || []).length;
    const base = Math.max(1.2, vowelGroups * 1.1 + clean.length * 0.25);
    const punct = /[.,!?;:]$/.test(w) ? 0.45 : 0;
    return base + punct;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const boundaries: number[] = [tStart];
  let cumWeight = 0;
  for (let i = 0; i < words.length - 1; i++) {
    cumWeight += weights[i];
    const expectedTime = tStart + (cumWeight / totalWeight) * speechDuration;
    const wordSpanSec = (weights[i] / totalWeight) * speechDuration;
    const searchHalfSec = Math.min(0.24, wordSpanSec * 0.35);

    const minFrame = Math.max(
      firstFrame + 1,
      Math.floor((expectedTime - searchHalfSec) / frameDuration)
    );
    const maxFrame = Math.min(
      lastFrame - 1,
      Math.ceil((expectedTime + searchHalfSec) / frameDuration)
    );

    let bestFrame = Math.round(expectedTime / frameDuration);
    let minEnergy = Number.POSITIVE_INFINITY;
    for (let f = minFrame; f <= maxFrame; f++) {
      if (frameRms[f] < minEnergy) {
        minEnergy = frameRms[f];
        bestFrame = f;
      }
    }

    const snapped = Math.max(
      boundaries[boundaries.length - 1] + 0.08,
      Math.min(tEnd - 0.08 * (words.length - 1 - i), bestFrame * frameDuration)
    );
    boundaries.push(snapped);
  }
  boundaries.push(tEnd);

  return words.map((_, i) => ({
    index: i,
    startSec: Number(boundaries[i].toFixed(3)),
    endSec: Number(boundaries[i + 1].toFixed(3)),
  }));
};

const recordedTimingCache = new Map<string, TtsWordTiming[]>();

const playRecordedAudioWithWordSync = async (
  audioUri: string,
  text: string,
  spans: WordTokenSpan[],
  runId: number,
  onWordIndex: (index: number) => void,
  onEnd?: () => void
): Promise<boolean> => {
  if (runId !== activePlaybackId || !audioUri) return false;

  const words = spans.map((s) => s.word);
  const cacheKey = `${audioUri.slice(0, 120)}::${audioUri.length}::${text}`;
  let timings = recordedTimingCache.get(cacheKey);

  if (!timings) {
    try {
      const response = await fetch(audioUri);
      const arrayBuf = await response.arrayBuffer();
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        const ctx = new AudioCtxCtor();
        try {
          const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
          timings = computeDecodedBufferWordTimings(decoded, words);
          recordedTimingCache.set(cacheKey, timings);
        } finally {
          void ctx.close().catch(() => {});
        }
      }
    } catch {
      // Fallback to duration-weighted timings on audio loadedmetadata
    }
  }

  if (runId !== activePlaybackId) return true;

  try {
    const audio = new Audio(audioUri);
    activeAudioElement = audio;
    let activeTimings = timings || computeWeightedWordTimings(words, 2.5);
    let lastEmitted = -1;
    let ended = false;

    const finish = () => {
      if (ended || runId !== activePlaybackId) return;
      ended = true;
      clearPlaybackResources();
      onWordIndex(-1);
      onEnd?.();
    };

    audio.onloadedmetadata = () => {
      if (!timings && Number.isFinite(audio.duration) && audio.duration > 0.2) {
        activeTimings = computeWeightedWordTimings(words, audio.duration);
        recordedTimingCache.set(cacheKey, activeTimings);
      }
    };

    const tick = () => {
      if (ended || runId !== activePlaybackId) return;
      const t = audio.currentTime;
      let currentIdx = -1;
      for (const wt of activeTimings) {
        if (t >= wt.startSec && t <= wt.endSec) {
          currentIdx = wt.index;
          break;
        }
        if (t > wt.endSec) {
          currentIdx = wt.index;
        }
      }
      if (currentIdx !== lastEmitted) {
        lastEmitted = currentIdx;
        onWordIndex(currentIdx);
      }
      if (!audio.paused && !audio.ended) {
        activeRafId = window.requestAnimationFrame(tick);
      }
    };

    audio.onplay = () => {
      if (runId !== activePlaybackId) return;
      if (activeTimings.length > 0) {
        lastEmitted = 0;
        onWordIndex(0);
      }
      activeRafId = window.requestAnimationFrame(tick);
    };

    audio.onended = finish;
    audio.onerror = finish;

    await audio.play();
    return true;
  } catch {
    clearPlaybackResources();
    return false;
  }
};

const playGeminiClipWithExactSync = async (
  clip: CachedTtsClip,
  runId: number,
  onWordIndex: (index: number) => void,
  onEnd?: () => void
): Promise<boolean> => {
  if (runId !== activePlaybackId) return true;

  try {
    const blob = base64ToBlob(clip.audioBase64, clip.mimeType || 'audio/wav');
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudioElement = audio;

    let lastEmitted = -1;
    let ended = false;

    const finish = () => {
      if (ended || runId !== activePlaybackId) return;
      ended = true;
      clearPlaybackResources();
      onWordIndex(-1);
      onEnd?.();
    };

    const tick = () => {
      if (ended || runId !== activePlaybackId) return;
      const t = audio.currentTime;
      let currentIdx = -1;

      for (const wt of clip.wordTimings) {
        if (t >= wt.startSec && t <= wt.endSec) {
          currentIdx = wt.index;
          break;
        }
        if (t > wt.endSec) {
          currentIdx = wt.index;
        }
      }

      if (currentIdx !== lastEmitted) {
        lastEmitted = currentIdx;
        onWordIndex(currentIdx);
      }

      if (!audio.paused && !audio.ended) {
        activeRafId = window.requestAnimationFrame(tick);
      }
    };

    audio.onplay = () => {
      if (runId !== activePlaybackId) return;
      if (clip.wordTimings.length > 0) {
        lastEmitted = 0;
        onWordIndex(0);
      }
      activeRafId = window.requestAnimationFrame(tick);
    };

    audio.onended = finish;
    audio.onerror = finish;

    await audio.play();
    return true;
  } catch {
    clearPlaybackResources();
    return false;
  }
};

const speakWordsSequentially = (
  spans: WordTokenSpan[],
  runId: number,
  rate: number,
  pitch: number,
  onWordIndex: (index: number) => void,
  onEnd?: () => void
) => {
  const canUseTts = typeof window !== 'undefined' && 'speechSynthesis' in window;
  let currentStep = 0;
  let finished = false;

  const finishAll = () => {
    if (finished || runId !== activePlaybackId) return;
    finished = true;
    clearPlaybackResources();
    onWordIndex(-1);
    onEnd?.();
  };

  const stepNextWord = () => {
    if (finished || runId !== activePlaybackId) return;
    if (currentStep >= spans.length) {
      finishAll();
      return;
    }

    const idx = currentStep;
    const span = spans[idx];
    const spokenText = formatWordForSpokenTts(span.word);
    const hasSentencePause = /[.,!?;:]$/.test(span.word);
    const interWordPauseMs = hasSentencePause ? 170 : 65;

    if (!canUseTts) {
      onWordIndex(idx);
      const tId = window.setTimeout(() => {
        currentStep += 1;
        stepNextWord();
      }, estimateWordFallbackMs(span.word, rate));
      activePlaybackTimers.push(tId);
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(spokenText);
      const voice = selectChildFriendlyVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = 'en-US';
      utterance.rate = rate;
      utterance.pitch = pitch;

      let wordStarted = false;
      let wordDone = false;

      const advanceAfterWord = () => {
        if (wordDone || runId !== activePlaybackId || finished) return;
        wordDone = true;
        currentStep += 1;
        const pauseTimer = window.setTimeout(stepNextWord, interWordPauseMs);
        activePlaybackTimers.push(pauseTimer);
      };

      utterance.onstart = () => {
        if (runId !== activePlaybackId || finished || wordDone) return;
        wordStarted = true;
        onWordIndex(idx);
      };

      utterance.onend = () => {
        advanceAfterWord();
      };

      utterance.onerror = () => {
        advanceAfterWord();
      };

      // Highlight fallback if voice engine omits onstart
      const startKick = window.setTimeout(() => {
        if (!wordStarted && !wordDone && runId === activePlaybackId && !finished) {
          wordStarted = true;
          onWordIndex(idx);
        }
      }, 140);
      activePlaybackTimers.push(startKick);

      // Watchdog in case a headless/muted browser never fires onend
      const maxWordMs = Math.max(2200, estimateWordFallbackMs(span.word, rate) + 1400);
      const watchdog = window.setTimeout(() => {
        if (!wordDone && runId === activePlaybackId && !finished) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
          advanceAfterWord();
        }
      }, maxWordMs);
      activePlaybackTimers.push(watchdog);

      window.speechSynthesis.speak(utterance);
    } catch {
      onWordIndex(idx);
      const tId = window.setTimeout(() => {
        currentStep += 1;
        stepNextWord();
      }, estimateWordFallbackMs(span.word, rate));
      activePlaybackTimers.push(tId);
    }
  };

  stepNextWord();
};

export const speakSentenceWithWordSync = (
  text: string,
  {
    rate = 0.72,
    pitch = 1.08,
    voiceSource = 'ai',
    audioUri = null,
    onWordIndex,
    onEnd,
  }: SpeakWordSyncOptions
): (() => void) => {
  stopSpeech();

  const spans = getWordSpans(text);
  if (spans.length === 0 || typeof window === 'undefined') {
    onWordIndex(-1);
    onEnd?.();
    return () => {};
  }

  const runId = ++activePlaybackId;
  const trimmed = text.trim();

  // Play Professor/Teacher recorded voice with energy-aligned word highlighting when selected
  if (voiceSource === 'teacher' && audioUri) {
    void playRecordedAudioWithWordSync(
      audioUri,
      trimmed,
      spans,
      runId,
      onWordIndex,
      onEnd
    ).then((ok) => {
      if (!ok && runId === activePlaybackId) {
        onWordIndex(-1);
        onEnd?.();
      }
    });

    return () => {
      if (runId === activePlaybackId) {
        stopSpeech();
        onWordIndex(-1);
      }
    };
  }

  const cachedClip = ttsCache.get(trimmed);

  if (cachedClip) {
    void playGeminiClipWithExactSync(cachedClip, runId, onWordIndex, onEnd).then((ok) => {
      if (!ok && runId === activePlaybackId) {
        speakWordsSequentially(spans, runId, rate, pitch, onWordIndex, onEnd);
      }
    });
  } else {
    void (async () => {
      const ttsController =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      const ttsTimeoutId =
        ttsController && typeof window !== 'undefined'
          ? window.setTimeout(() => ttsController.abort(), 3500)
          : null;
      try {
        const res = await fetch(`${getApiBase()}/api/speech/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: trimmed }),
          signal: ttsController?.signal,
        });
        if (ttsTimeoutId !== null) window.clearTimeout(ttsTimeoutId);
        if (runId !== activePlaybackId) return;
        if (res.ok) {
          const payload = (await res.json()) as {
            available?: boolean;
            audioBase64?: string;
            mimeType?: string;
            wordTimings?: TtsWordTiming[];
          };
          if (
            payload.available &&
            payload.audioBase64 &&
            Array.isArray(payload.wordTimings)
          ) {
            const clip: CachedTtsClip = {
              audioBase64: payload.audioBase64,
              mimeType: payload.mimeType || 'audio/wav',
              wordTimings: payload.wordTimings,
            };
            ttsCache.set(trimmed, clip);
            const played = await playGeminiClipWithExactSync(
              clip,
              runId,
              onWordIndex,
              onEnd
            );
            if (played) return;
          }
        }
      } catch {
        // Fallback to synchronized per-word browser voice
      } finally {
        if (ttsTimeoutId !== null && typeof window !== 'undefined') {
          window.clearTimeout(ttsTimeoutId);
        }
      }
      if (runId === activePlaybackId) {
        speakWordsSequentially(spans, runId, rate, pitch, onWordIndex, onEnd);
      }
    })();
  }

  return () => {
    if (runId === activePlaybackId) {
      stopSpeech();
      onWordIndex(-1);
    }
  };
};

const HOMOPHONE_GROUPS: Record<string, string> = {
  red: 'red',
  read: 'red',
  ball: 'ball',
  bawl: 'ball',
  for: 'for',
  four: 'for',
  fore: 'for',
  to: 'to',
  too: 'to',
  two: 'to',
  see: 'see',
  sea: 'see',
  sun: 'sun',
  son: 'sun',
  one: 'one',
  won: 'one',
  blue: 'blue',
  blew: 'blue',
  here: 'here',
  hear: 'here',
  know: 'know',
  no: 'know',
  hi: 'hi',
  high: 'hi',
  bye: 'by',
  by: 'by',
  buy: 'by',
  ate: 'ate',
  eight: 'ate',
};

const normalizeWordToken = (word: string): string => {
  const lower = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!lower) return '';
  return HOMOPHONE_GROUPS[lower] || lower;
};

const normalizeWords = (str: string): string[] =>
  str
    .trim()
    .split(/\s+/)
    .map(normalizeWordToken)
    .filter(Boolean);

const stripOuterPunctuation = (word: string): string =>
  word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '');

export const evaluateSpokenTranscript = (
  transcript: string,
  targetSentence: string
): SpeechEvaluationResult => {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return {
      status: 'unclear',
      message: 'We could not hear any words. Please try again!',
    };
  }

  const rawTargetWords = targetSentence
    .trim()
    .split(/\s+/)
    .map(stripOuterPunctuation)
    .filter(Boolean);
  const targetTokens = rawTargetWords.map(normalizeWordToken);
  const spokenWords = normalizeWords(trimmed);

  if (spokenWords.length === 0) {
    return {
      status: 'unclear',
      message: 'We could not hear any words. Please try again!',
    };
  }

  let spokenCursor = 0;
  let matched = 0;
  const missedWords: string[] = [];

  for (let i = 0; i < rawTargetWords.length; i++) {
    const targetToken = targetTokens[i];
    if (!targetToken) continue;
    let foundIdx = -1;
    for (let j = spokenCursor; j < spokenWords.length; j++) {
      if (spokenWords[j] === targetToken) {
        foundIdx = j;
        break;
      }
    }
    if (foundIdx !== -1) {
      matched += 1;
      spokenCursor = foundIdx + 1;
    } else {
      missedWords.push(rawTargetWords[i]);
    }
  }

  const totalTarget = Math.max(1, targetTokens.filter(Boolean).length);
  const accuracyPct = Math.round((matched / totalTarget) * 100);
  const tooManyExtraWords = spokenWords.length > totalTarget + 3;

  if (missedWords.length === 0 && !tooManyExtraWords) {
    return {
      status: 'correct',
      transcript: trimmed,
      accuracy: 100,
      message: 'Great reading!',
    };
  }

  let message = 'Try again, you can do it! Read each word carefully.';
  if (missedWords.length === 1) {
    message = `Try again, you can do it! Check the word: "${missedWords[0]}".`;
  } else if (missedWords.length > 1) {
    const preview = missedWords
      .slice(0, 3)
      .map((w) => `"${w}"`)
      .join(', ');
    message = `Try again, you can do it! Practice these words: ${preview}.`;
  } else if (tooManyExtraWords) {
    message = 'Try again, you can do it! Read only the sentence shown.';
  }

  return {
    status: 'incorrect',
    transcript: trimmed,
    accuracy: accuracyPct,
    missedWords,
    message,
  };
};

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult extends ArrayLike<BrowserSpeechRecognitionAlternative> {
  isFinal?: boolean;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<BrowserSpeechRecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const isSpeechRecognitionSupported = (): boolean => {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
};

export const createSpeechRecognition = (): BrowserSpeechRecognition | null => {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  rec.continuous = true;
  return rec;
};

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });

const checkServerAiAvailable = async (): Promise<boolean> => {
  if (cachedServerAiStatus !== null) return cachedServerAiStatus;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 2500)
      : null;
  try {
    const res = await fetch(`${getApiBase()}/api/speech/status`, {
      signal: controller?.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as { geminiConfigured?: boolean };
      cachedServerAiStatus = Boolean(data.geminiConfigured);
      return cachedServerAiStatus;
    }
  } catch {
    // Fall back gracefully when offline or server is unreachable (e.g. standalone APK)
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    }
  }
  return false;
};

export interface ReadingCaptureSession {
  stopAndEvaluate: (targetSentence: string) => Promise<SpeechEvaluationResult>;
  cancel: () => void;
}

export const startReadingCapture = async (options?: {
  onVolumeLevel?: (level: number) => void;
}): Promise<
  | { ok: true; session: ReadingCaptureSession }
  | { ok: false; message: string }
> => {
  if (typeof window === 'undefined') {
    return {
      ok: false,
      message: 'Microphone is unavailable in this environment. Please try again!',
    };
  }

  // Wait briefly after stopSpeech() so speaker audio never triggers mic echo
  stopSpeech();
  await new Promise<void>((r) => window.setTimeout(r, 250));

  const serverAiAvailable = await checkServerAiAvailable();
  const canRecordMedia =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  // MODE A: Server AI audio transcription active -> use pure MediaRecorder (no dual-mic conflict!)
  if (serverAiAvailable && canRecordMedia) {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      return {
        ok: false,
        message: getMicDeniedMessage(),
      };
    }

    let audioCtx: AudioContext | null = null;
    let meterInterval: number | null = null;
    let peakRms = 0;
    const chunks: BlobPart[] = [];

    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        audioCtx = new AudioCtxCtor();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const dataArr = new Float32Array(analyser.fftSize);
        meterInterval = window.setInterval(() => {
          analyser.getFloatTimeDomainData(dataArr);
          let sumSq = 0;
          for (let i = 0; i < dataArr.length; i++) {
            sumSq += dataArr[i] * dataArr[i];
          }
          const rms = Math.sqrt(sumSq / dataArr.length);
          if (rms > peakRms) peakRms = rms;
          options?.onVolumeLevel?.(Math.min(1, rms * 10));
        }, 70);
      }
    } catch {
      // Metering optional
    }

    const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
    const mediaRecorder = chosenMime
      ? new MediaRecorder(stream, { mimeType: chosenMime })
      : new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    mediaRecorder.start(200);

    const cleanup = () => {
      options?.onVolumeLevel?.(0);
      if (meterInterval !== null) {
        window.clearInterval(meterInterval);
        meterInterval = null;
      }
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      stream.getTracks().forEach((t) => t.stop());
    };

    const stopRecorder = (): Promise<Blob | null> =>
      new Promise((resolve) => {
        if (mediaRecorder.state === 'inactive') {
          resolve(chunks.length > 0 ? new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' }) : null);
          return;
        }
        mediaRecorder.onstop = () => {
          resolve(
            chunks.length > 0
              ? new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
              : null
          );
        };
        try {
          mediaRecorder.stop();
        } catch {
          resolve(null);
        }
      });

    return {
      ok: true,
      session: {
        cancel: () => {
          if (mediaRecorder.state !== 'inactive') {
            try {
              mediaRecorder.stop();
            } catch {
              // ignore
            }
          }
          cleanup();
        },
        stopAndEvaluate: async (targetSentence: string): Promise<SpeechEvaluationResult> => {
          const audioBlob = await stopRecorder();
          cleanup();

          if (peakRms < 0.005 || !audioBlob || audioBlob.size === 0) {
            return {
              status: 'unclear',
              message:
                'We could not hear your voice clearly. Speak closer to the microphone and try again!',
            };
          }

          try {
            const audioBase64 = await blobToBase64(audioBlob);
            const res = await fetch(`${getApiBase()}/api/speech/evaluate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64,
                mimeType: audioBlob.type || 'audio/webm',
                targetSentence,
                peakRms,
              }),
            });

            if (res.ok) {
              const payload = (await res.json()) as SpeechEvaluationResult & {
                geminiUnavailable?: boolean;
              };
              if (payload.geminiUnavailable) {
                cachedServerAiStatus = false;
              }
              if (payload && payload.status) return payload;
            }
          } catch {
            // network fallback handled below
          }

          return {
            status: 'unclear',
            message:
              'We could not verify your voice right now. Please try again!',
          };
        },
      },
    };
  }

  // MODE B: Single clean SpeechRecognition pipeline (no competing MediaRecorder stream!)
  const recognition = createSpeechRecognition();
  if (!recognition) {
    return {
      ok: false,
      message:
        'Voice recognition requires microphone access in a supported browser (such as Chrome or Edge). Please check your browser settings and try again!',
    };
  }

  let finalTranscript = '';
  let interimTranscript = '';
  const altTranscripts: string[] = [];
  let speechRecError: string | null = null;
  let endedPromiseResolve: (() => void) | null = null;

  recognition.onresult = (event) => {
    let finals = '';
    let interims = '';
    const altSet = new Set<string>();

    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      const primary = (res[0]?.transcript || '').trim();
      if (!primary) continue;
      if (res.isFinal) {
        const currentFinals = finals.trim();
        if (
          currentFinals &&
          primary.toLowerCase().startsWith(currentFinals.toLowerCase())
        ) {
          finals = `${primary} `;
        } else {
          finals += `${primary} `;
        }
      } else {
        interims += `${primary} `;
      }
      for (let a = 0; a < res.length; a++) {
        const alt = res[a]?.transcript?.trim();
        if (alt) altSet.add(alt);
      }
    }

    finalTranscript = finals.trim();
    interimTranscript = interims.trim();
    altTranscripts.splice(0, altTranscripts.length, ...Array.from(altSet));
    options?.onVolumeLevel?.(0.75);
  };

  recognition.onerror = (ev) => {
    speechRecError = ev.error || 'speech-error';
  };

  recognition.onend = () => {
    endedPromiseResolve?.();
  };

  try {
    recognition.start();
  } catch {
    return {
      ok: false,
      message:
        'Microphone could not start. Please allow microphone permission and try again!',
    };
  }

  return {
    ok: true,
    session: {
      cancel: () => {
        options?.onVolumeLevel?.(0);
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      },
      stopAndEvaluate: async (targetSentence: string): Promise<SpeechEvaluationResult> => {
        options?.onVolumeLevel?.(0);
        await new Promise<void>((resolve) => {
          endedPromiseResolve = resolve;
          try {
            recognition.stop();
          } catch {
            resolve();
            return;
          }
          window.setTimeout(resolve, 450);
        });

        const primaryTranscript = (finalTranscript || interimTranscript).trim();
        const candidates = [primaryTranscript, ...altTranscripts].filter(Boolean);

        if (
          speechRecError === 'not-allowed' ||
          speechRecError === 'service-not-allowed'
        ) {
          return {
            status: 'unclear',
            message: getMicDeniedMessage(),
          };
        }

        if (
          !primaryTranscript &&
          (speechRecError === 'audio-capture' ||
            speechRecError === 'no-speech' ||
            speechRecError === 'network' ||
            speechRecError === 'aborted')
        ) {
          return {
            status: 'unclear',
            message:
              'We could not hear your voice clearly or background noise was too loud. Please try again!',
          };
        }

        if (candidates.length === 0) {
          return {
            status: 'unclear',
            message:
              'We could not hear any words. Speak clearly near your microphone and try again!',
          };
        }

        // Score locally and pick highest-matching hypothesis
        let best = evaluateSpokenTranscript(candidates[0], targetSentence);
        for (let i = 1; i < candidates.length; i++) {
          const next = evaluateSpokenTranscript(candidates[i], targetSentence);
          if (next.status === 'correct' && best.status !== 'correct') {
            best = next;
          } else if ((next.accuracy || 0) > (best.accuracy || 0) && next.status !== 'unclear') {
            best = next;
          }
        }
        return best;
      },
    },
  };
};

export interface TeacherRecordingSession {
  stop: () => Promise<{ dataUrl: string; durationSec: number } | null>;
  cancel: () => void;
}

const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });

export const startTeacherVoiceRecording = async (options?: {
  onVolumeLevel?: (level: number) => void;
}): Promise<
  | { ok: true; session: TeacherRecordingSession }
  | { ok: false; message: string }
> => {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    return {
      ok: false,
      message:
        'Voice recording is unavailable in this browser. You can upload an audio file instead!',
    };
  }

  stopSpeech();

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch {
    return {
      ok: false,
      message: `${getMicDeniedMessage()} Or upload an audio file directly below!`,
    };
  }

  let audioCtx: AudioContext | null = null;
  let meterInterval: number | null = null;
  const startedAt = Date.now();
  const chunks: BlobPart[] = [];

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtxCtor) {
      audioCtx = new AudioCtxCtor();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const dataArr = new Float32Array(analyser.fftSize);
      meterInterval = window.setInterval(() => {
        analyser.getFloatTimeDomainData(dataArr);
        let sumSq = 0;
        for (let i = 0; i < dataArr.length; i++) {
          sumSq += dataArr[i] * dataArr[i];
        }
        const rms = Math.sqrt(sumSq / dataArr.length);
        options?.onVolumeLevel?.(Math.min(1, rms * 10));
      }, 70);
    }
  } catch {
    // Metering optional
  }

  const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
  const recorderOptions: MediaRecorderOptions = {
    audioBitsPerSecond: 24000,
    ...(chosenMime ? { mimeType: chosenMime } : {}),
  };
  const mediaRecorder = new MediaRecorder(stream, recorderOptions);

  mediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  mediaRecorder.start(200);

  const cleanup = () => {
    options?.onVolumeLevel?.(0);
    if (meterInterval !== null) {
      window.clearInterval(meterInterval);
      meterInterval = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    stream.getTracks().forEach((t) => t.stop());
  };

  return {
    ok: true,
    session: {
      cancel: () => {
        if (mediaRecorder.state !== 'inactive') {
          try {
            mediaRecorder.stop();
          } catch {
            // ignore
          }
        }
        cleanup();
      },
      stop: async () => {
        const blob = await new Promise<Blob | null>((resolve) => {
          if (mediaRecorder.state === 'inactive') {
            resolve(
              chunks.length > 0
                ? new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
                : null
            );
            return;
          }
          mediaRecorder.onstop = () => {
            resolve(
              chunks.length > 0
                ? new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
                : null
            );
          };
          try {
            mediaRecorder.stop();
          } catch {
            resolve(null);
          }
        });
        cleanup();
        if (!blob || blob.size === 0) return null;
        const dataUrl = await blobToDataUrl(blob);
        const durationSec = Math.max(0.5, (Date.now() - startedAt) / 1000);
        return { dataUrl, durationSec };
      },
    },
  };
};

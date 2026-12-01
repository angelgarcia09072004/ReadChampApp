import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/wave',
  'audio/mp3',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
]);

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

const evaluateTranscriptAgainstTarget = (
  transcript: string,
  targetSentence: string
): {
  status: 'correct' | 'incorrect' | 'unclear';
  transcript?: string;
  accuracy: number;
  missedWords?: string[];
  message: string;
} => {
  const trimmed = transcript.trim();
  if (
    !trimmed ||
    trimmed === '[UNCLEAR]' ||
    trimmed.toUpperCase().includes('[UNCLEAR]')
  ) {
    return {
      status: 'unclear',
      accuracy: 0,
      message: 'We could not hear your words clearly. Please try again!',
    };
  }

  const rawTargetWords = targetSentence
    .trim()
    .split(/\s+/)
    .map(stripOuterPunctuation)
    .filter(Boolean);
  const targetTokens = rawTargetWords.map(normalizeWordToken);
  const spokenWords = normalizeWords(trimmed);

  if (targetTokens.length === 0 || targetTokens.some((t) => !t)) {
    const cleanTargetWords = targetTokens.filter(Boolean);
    if (cleanTargetWords.length === 0) {
      return {
        status: 'unclear',
        accuracy: 0,
        message: 'Target reading sentence is missing.',
      };
    }
  }

  if (spokenWords.length === 0) {
    return {
      status: 'unclear',
      accuracy: 0,
      message: 'We could not hear any words. Please try again!',
    };
  }

  // Strict ordered subsequence check: every target word must be spoken in order.
  // Allows minor self-corrections (e.g., "yellow... red") up to +3 extra words,
  // while rejecting substitutions ("ben has a yellow ball" for "Ben has a red ball.").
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

const evaluateBestHypothesis = (
  candidates: string[],
  targetSentence: string
) => {
  const cleanCandidates = candidates.map((c) => c.trim()).filter(Boolean);
  if (cleanCandidates.length === 0) {
    return {
      status: 'unclear' as const,
      accuracy: 0,
      message: 'We could not hear any words clearly. Please try again!',
    };
  }

  let best = evaluateTranscriptAgainstTarget(cleanCandidates[0], targetSentence);
  for (let i = 1; i < cleanCandidates.length; i++) {
    const next = evaluateTranscriptAgainstTarget(cleanCandidates[i], targetSentence);
    if (next.status === 'correct' && best.status !== 'correct') {
      best = next;
    } else if (next.accuracy > best.accuracy && next.status !== 'unclear') {
      best = next;
    }
  }
  return best;
};

const cleanMimeType = (rawMime: string): string => {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIME_TYPES.has(base)) return base;
  if (base.startsWith('audio/')) return 'audio/webm';
  return '';
};

const getUsableGeminiKey = (): string => {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  if (!raw || raw.length < 12) return '';
  const upper = raw.toUpperCase();
  if (
    upper.includes('YOUR_API_KEY') ||
    upper.includes('PLACEHOLDER') ||
    upper === 'UNDEFINED' ||
    upper === 'NULL'
  ) {
    return '';
  }
  return raw;
};

let geminiOperational: boolean | null = null;

const createGeminiClient = (apiKey: string) =>
  new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

const isAuthOrKeyError = (err: unknown): boolean => {
  const e = err as { status?: number; message?: string };
  const status = e?.status;
  const msg = String(e?.message || '').toUpperCase();
  return (
    status === 401 ||
    status === 403 ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API KEY NOT VALID')
  );
};

const ensureWavBase64 = (base64Data: string, mimeType?: string): { wavBase64: string; wavBuffer: Buffer } => {
  const rawBuf = Buffer.from(base64Data, 'base64');
  if (rawBuf.length >= 4 && rawBuf.toString('ascii', 0, 4) === 'RIFF') {
    return { wavBase64: base64Data, wavBuffer: rawBuf };
  }
  // Wrap raw 24kHz mono 16-bit PCM with a 44-byte RIFF/WAV header if needed
  const sampleRate = mimeType && /16000/.test(mimeType) ? 16000 : 24000;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + rawBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(rawBuf.length, 40);
  const full = Buffer.concat([header, rawBuf]);
  return { wavBase64: full.toString('base64'), wavBuffer: full };
};

const computeWavWordTimings = (
  wavBuffer: Buffer,
  words: string[]
): Array<{ index: number; startSec: number; endSec: number }> => {
  if (words.length === 0) return [];

  // Parse RIFF header to locate sample rate & data chunk cleanly
  let sampleRate = 24000;
  let dataStart = 44;
  let dataLength = Math.max(0, wavBuffer.length - 44);

  if (wavBuffer.length >= 44 && wavBuffer.toString('ascii', 0, 4) === 'RIFF') {
    sampleRate = wavBuffer.readUInt32LE(24) || 24000;
    let offset = 12;
    while (offset + 8 <= wavBuffer.length) {
      const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
      const chunkSize = wavBuffer.readUInt32LE(offset + 4);
      if (chunkId === 'data') {
        dataStart = offset + 8;
        dataLength = Math.min(chunkSize, wavBuffer.length - dataStart);
        break;
      }
      offset += 8 + chunkSize;
    }
  }

  const totalSamples = Math.floor(dataLength / 2);
  const totalDuration = totalSamples / sampleRate;
  if (totalSamples === 0 || totalDuration <= 0) {
    return words.map((_, i) => ({ index: i, startSec: i * 0.5, endSec: (i + 1) * 0.5 }));
  }

  // Compute 15ms RMS energy envelope
  const frameSize = Math.max(1, Math.floor(sampleRate * 0.015));
  const frameDuration = frameSize / sampleRate;
  const frameRms: number[] = [];
  let maxRms = 0;

  for (let s = 0; s < totalSamples; s += frameSize) {
    const end = Math.min(totalSamples, s + frameSize);
    let sumSq = 0;
    for (let i = s; i < end; i++) {
      const sample = wavBuffer.readInt16LE(dataStart + i * 2) / 32768;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - s));
    frameRms.push(rms);
    if (rms > maxRms) maxRms = rms;
  }

  const speechThreshold = maxRms * 0.07;
  let firstFrame = frameRms.findIndex((r) => r >= speechThreshold);
  let lastFrame = frameRms.length - 1;
  while (lastFrame > 0 && frameRms[lastFrame] < speechThreshold) {
    lastFrame -= 1;
  }
  if (firstFrame < 0) firstFrame = 0;
  if (lastFrame <= firstFrame) lastFrame = frameRms.length - 1;

  const tStart = firstFrame * frameDuration;
  const tEnd = Math.min(totalDuration, (lastFrame + 1) * frameDuration);
  const speechDuration = Math.max(0.25, tEnd - tStart);

  // Syllable/character weight per word
  const weights = words.map((w) => {
    const clean = w.replace(/[^a-z0-9]/gi, '');
    const vowelGroups = (clean.toLowerCase().match(/[aeiouy]+/g) || []).length;
    const base = Math.max(1.2, vowelGroups * 1.1 + clean.length * 0.25);
    const punct = /[.,!?;:]$/.test(w) ? 0.45 : 0;
    return base + punct;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  // Snap internal word boundaries to local energy valleys in the real PCM envelope
  const boundaries: number[] = [tStart];
  let cumWeight = 0;
  for (let i = 0; i < words.length - 1; i++) {
    cumWeight += weights[i];
    const expectedTime = tStart + (cumWeight / totalWeight) * speechDuration;
    const wordSpanSec = (weights[i] / totalWeight) * speechDuration;
    const searchHalfSec = Math.min(0.22, wordSpanSec * 0.35);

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

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.use('/api', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/speech/status', (_req, res) => {
    const key = getUsableGeminiKey();
    res.json({
      geminiConfigured: Boolean(key) && geminiOperational !== false,
    });
  });

  app.post('/api/speech/tts', async (req, res) => {
    try {
      const body = req.body as { text?: unknown };
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > 500) {
        res.status(400).json({ available: false, error: 'Invalid sentence text.' });
        return;
      }

      const geminiKey = getUsableGeminiKey();
      if (!geminiKey) {
        res.json({ available: false, reason: 'no_key' });
        return;
      }

      const ai = createGeminiClient(geminiKey);
      const ttsConfig = {
        responseModalities: ['AUDIO'] as string[],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      };

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style:
                      'Warm, gentle, slow Grade 1 reading teacher pronouncing each word clearly and distinctly for a young child',
                  },
                },
              ],
            },
          ],
          config: ttsConfig,
        });
      } catch (metaErr) {
        const metaMsg = metaErr instanceof Error ? metaErr.message : String(metaErr);
        if (!metaMsg.includes('speechMetadata')) throw metaErr;
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [{ text }],
            },
          ],
          config: ttsConfig,
        });
      }

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;
      if (!base64Audio) {
        res.json({ available: false, reason: 'no_audio' });
        return;
      }

      geminiOperational = true;
      const { wavBase64, wavBuffer } = ensureWavBase64(
        base64Audio,
        audioPart?.inlineData?.mimeType
      );
      const words = text.split(/\s+/).filter(Boolean);
      const wordTimings = computeWavWordTimings(wavBuffer, words);

      res.json({
        available: true,
        audioBase64: wavBase64,
        mimeType: 'audio/wav',
        wordTimings,
      });
    } catch (err) {
      if (isAuthOrKeyError(err)) {
        geminiOperational = false;
      }
      const errMsg = err instanceof Error ? err.message : 'TTS unavailable';
      console.error('Gemini TTS error:', errMsg);
      res.json({ available: false, reason: 'api_error' });
    }
  });

  app.post('/api/speech/evaluate', async (req, res) => {
    try {
      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        targetSentence?: unknown;
        browserTranscript?: unknown;
        transcript?: unknown;
        alternatives?: unknown;
        peakRms?: unknown;
      };

      const targetSentence =
        typeof body.targetSentence === 'string' ? body.targetSentence.trim() : '';
      if (!targetSentence || targetSentence.length > 500) {
        res.status(400).json({
          status: 'unclear',
          accuracy: 0,
          message: 'Target reading sentence is missing.',
        });
        return;
      }

      const browserTranscript =
        typeof body.browserTranscript === 'string'
          ? body.browserTranscript.trim()
          : typeof body.transcript === 'string'
            ? body.transcript.trim()
            : '';
      const alternatives = Array.isArray(body.alternatives)
        ? body.alternatives.filter((a): a is string => typeof a === 'string')
        : [];
      const audioBase64 =
        typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : '';
      const mimeType = cleanMimeType(rawMime);
      const peakRms = typeof body.peakRms === 'number' ? body.peakRms : null;

      if (peakRms !== null && peakRms < 0.005 && !browserTranscript) {
        res.json({
          status: 'unclear',
          accuracy: 0,
          message:
            'Your microphone did not catch your voice. Move closer and try again!',
        });
        return;
      }

      const geminiKey = getUsableGeminiKey();
      let geminiUnavailable = false;

      if (geminiKey && audioBase64 && mimeType) {
        if (audioBase64.length > 10_000_000) {
          res.status(413).json({
            status: 'unclear',
            accuracy: 0,
            message: 'Recording was too long. Please read one sentence and try again!',
          });
          return;
        }

        try {
          const ai = createGeminiClient(geminiKey);

          const response = await ai.models.generateContent({
            model: 'gemini-3.5-transcribe',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: audioBase64,
                  },
                },
                {
                  text:
                    'Transcribe only the clearly spoken English words from this Grade 1 student reading aloud. ' +
                    'Do not guess or autocomplete words from context. ' +
                    'If the audio is silent, inaudible, only background noise, or too unclear to recognize words, respond with exactly: [UNCLEAR]',
                },
              ],
            },
          });

          geminiOperational = true;
          const aiText = (response.text || '').trim();
          const evaluation = evaluateTranscriptAgainstTarget(aiText, targetSentence);
          res.json({
            ...evaluation,
            engine: 'gemini-transcribe',
          });
          return;
        } catch (aiErr) {
          if (isAuthOrKeyError(aiErr)) {
            geminiOperational = false;
            geminiUnavailable = true;
          }
          console.error('Gemini transcription error:', aiErr);
        }
      }

      const candidates = [browserTranscript, ...alternatives].filter(Boolean);
      if (candidates.length > 0) {
        const evaluation = evaluateBestHypothesis(candidates, targetSentence);
        res.json({
          ...evaluation,
          engine: 'browser-speech',
        });
        return;
      }

      res.json({
        status: 'unclear',
        accuracy: 0,
        ...(geminiUnavailable ? { geminiUnavailable: true } : {}),
        message:
          'We could not hear your voice clearly or background noise was too loud. Please try again!',
      });
    } catch (err) {
      console.error('Speech evaluation route error:', err);
      res.status(200).json({
        status: 'unclear',
        accuracy: 0,
        message: 'Microphone could not verify your voice right now. Please try again!',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReadChamp server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start ReadChamp server:', err);
  process.exit(1);
});

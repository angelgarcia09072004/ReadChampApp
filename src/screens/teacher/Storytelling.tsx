import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  PlusCircle,
  XCircle,
  Volume2,
  Image as ImageIcon,
  CheckCircle2,
  HelpCircle,
  Shuffle,
  List,
  Images,
  Mic,
  Trash2,
  Rocket,
  Check,
  Circle,
  Square,
  PlayCircle,
  Upload,
} from 'lucide-react';
import {
  NavigationProp,
  QuizItem,
  ReadingActivityMode,
  StoryContent,
  StorySentence,
  VoiceSourceMode,
} from '../../types';
import { cleanRoomKey, useReadChampStore } from '../../services/store';
import {
  speakSentenceWithWordSync,
  speakText,
  startTeacherVoiceRecording,
  stopSpeech,
  TeacherRecordingSession,
} from '../../services/speech';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';
import { COLORS } from '../../theme';

const ACCENT_COLOR = '#FFD54F';
const CHARCOAL = '#37474F';
const CHARCOAL_LIGHT = '#263238';
const GOLD_DARK = '#D4AF37';

const getDefaultLevelContent = (levelId: number): StoryContent => {
  const num = Number(levelId) || 1;
  if (num === 1) {
    return {
      title: 'Ben and the Red Ball',
      sentences: [
        {
          id: 's1',
          text: 'Ben has a red ball.',
          illustrationUri: null,
          vocabWords: ['red', 'ball.'],
        },
        {
          id: 's2',
          text: 'He played outside today.',
          illustrationUri: null,
          vocabWords: ['played', 'outside'],
        },
        {
          id: 's3',
          text: 'The ball bounced high.',
          illustrationUri: null,
          vocabWords: ['bounced', 'high.'],
        },
      ],
      quizzes: [
        {
          id: 'q1',
          type: 'picture_comp',
          question: "What color is Ben's ball?",
          choices: ['Blue', 'Red', 'Green'],
          correctIndex: 1,
        },
        {
          id: 'q2',
          type: 'sequence',
          question: 'What happened first?',
          choices: ['Ben found the ball', 'Ben played outside', 'Ben smiled'],
          correctIndex: 1,
        },
        {
          id: 'q3',
          type: 'vocab_match',
          question: 'Which picture shows BALL?',
          choice1Uri: null,
          choice2Uri: null,
          choice3Uri: null,
          correctIndex: 1,
        },
        {
          id: 'q4',
          type: 'read_aloud',
          targetSentence: 'Ben has a red ball.',
        },
      ],
    };
  }
  if (num === 2) {
    return {
      title: 'The Little Yellow Bird',
      sentences: [
        {
          id: 's1',
          text: 'A little bird sang a sweet song.',
          illustrationUri: null,
          vocabWords: ['bird', 'sang', 'song.'],
        },
        {
          id: 's2',
          text: 'It sat on a tall green tree.',
          illustrationUri: null,
          vocabWords: ['tall', 'green', 'tree.'],
        },
        {
          id: 's3',
          text: 'It flew high up in the blue sky.',
          illustrationUri: null,
          vocabWords: ['flew', 'blue', 'sky.'],
        },
      ],
      quizzes: [
        {
          id: 'q1',
          type: 'picture_comp',
          question: 'What color was the bird?',
          choices: ['Blue', 'Yellow', 'Red'],
          correctIndex: 1,
        },
        {
          id: 'q2',
          type: 'sequence',
          question: 'What did the bird do first?',
          choices: ['It flew away', 'It sang a song', 'It slept'],
          correctIndex: 1,
        },
        {
          id: 'q3',
          type: 'vocab_match',
          question: 'Which picture shows TREE?',
          choice1Uri: null,
          choice2Uri: null,
          choice3Uri: null,
          correctIndex: 1,
        },
        {
          id: 'q4',
          type: 'read_aloud',
          targetSentence: 'A little bird sang a sweet song.',
        },
      ],
    };
  }
  return {
    title: '',
    sentences: [
      { id: 's1', text: '', illustrationUri: null, vocabWords: [] },
      { id: 's2', text: '', illustrationUri: null, vocabWords: [] },
      { id: 's3', text: '', illustrationUri: null, vocabWords: [] },
    ],
    quizzes: [
      {
        id: 'q1',
        type: 'picture_comp',
        question: '',
        choices: ['', '', ''],
        correctIndex: 0,
      },
      {
        id: 'q2',
        type: 'sequence',
        question: '',
        choices: ['', '', ''],
        correctIndex: 0,
      },
      {
        id: 'q3',
        type: 'vocab_match',
        question: '',
        choice1Uri: null,
        choice2Uri: null,
        choice3Uri: null,
        correctIndex: 0,
      },
      { id: 'q4', type: 'read_aloud', targetSentence: '' },
    ],
  };
};

const readImageFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });

const readAudioFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read audio file'));
    reader.readAsDataURL(file);
  });

const StudentPreview: React.FC<{
  title: string;
  sentences: StorySentence[];
  readingMode: ReadingActivityMode;
}> = ({ title, sentences, readingMode }) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setCurrentPage(0);
    setActiveWordIdx(-1);
    setIsPlaying(false);
    stopSpeech();
  }, [sentences.length, readingMode]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const activeSentence = sentences[currentPage];
  if (!activeSentence) return null;
  const words = (activeSentence.text || '').trim().split(/\s+/).filter(Boolean);
  const isProfVoice =
    activeSentence.voiceSource === 'teacher' &&
    Boolean(activeSentence.teacherAudioUri);

  const handleTogglePreviewAudio = () => {
    if (readingMode !== 'ai_voice' || !activeSentence.text.trim()) return;
    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
      setActiveWordIdx(-1);
      return;
    }
    setIsPlaying(true);
    speakSentenceWithWordSync(activeSentence.text, {
      rate: 0.68,
      pitch: 1.08,
      voiceSource: isProfVoice ? 'teacher' : 'ai',
      audioUri: activeSentence.teacherAudioUri,
      onWordIndex: (idx) => setActiveWordIdx(idx),
      onEnd: () => {
        setActiveWordIdx(-1);
        setIsPlaying(false);
      },
    });
  };

  return (
    <div
      style={{
        background: CHARCOAL,
        borderRadius: 22,
        padding: 14,
        margin: '14px 0',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <div
          style={{
            width: 24,
            height: 1.5,
            background: ACCENT_COLOR,
            opacity: 0.5,
          }}
        />
        <span
          style={{
            fontSize: 9,
            fontWeight: 900,
            color: ACCENT_COLOR,
            letterSpacing: 2,
          }}
        >
          STUDENT VIEW PREVIEW
        </span>
        <div
          style={{
            width: 24,
            height: 1.5,
            background: ACCENT_COLOR,
            opacity: 0.5,
          }}
        />
      </div>

      <div style={{ borderRadius: 18, overflow: 'hidden' }}>
        <div
          style={{
            background: `linear-gradient(135deg, ${CHARCOAL}, ${CHARCOAL_LIGHT})`,
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255,213,79,0.2)',
            fontSize: 14,
            fontWeight: 900,
            color: ACCENT_COLOR,
            textAlign: 'center',
          }}
        >
          &ldquo;{title || 'Untitled Story'}&rdquo;
        </div>

        <div
          style={{
            background: '#FFFFFF',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              height: 130,
              background: '#F8FBFF',
              border: '2px solid #E3F2FD',
              borderRadius: 16,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden',
              marginBottom: 12,
            }}
          >
            {activeSentence.illustrationUri ? (
              <img
                src={activeSentence.illustrationUri}
                alt={`Page ${currentPage + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    background: 'rgba(255,213,79,0.12)',
                    padding: 10,
                    borderRadius: 12,
                  }}
                >
                  <ImageIcon size={26} color={ACCENT_COLOR} />
                </div>
                <span style={{ fontSize: 10, color: '#90A4AE', fontWeight: 700 }}>
                  Page {currentPage + 1} Illustration
                </span>
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 6,
              marginBottom: 12,
            }}
          >
            {words.length > 0 ? (
              words.map((word, idx) => {
                const cleanWord = word
                  .toLowerCase()
                  .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');
                const isVocab = activeSentence.vocabWords.some(
                  (v) =>
                    v.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '') ===
                    cleanWord
                );
                const isSpoken = activeWordIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (readingMode === 'ai_voice') {
                        speakText(cleanWord, 0.72, 1.08);
                      }
                    }}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 12,
                      border: `1.5px solid ${
                        isSpoken ? '#F59E0B' : isVocab ? CHARCOAL : '#E0E0E0'
                      }`,
                      background: isSpoken
                        ? '#FFD93D'
                        : isVocab
                          ? CHARCOAL
                          : '#FFFFFF',
                      fontSize: 13,
                      fontWeight: 800,
                      color: isSpoken
                        ? '#1A202C'
                        : isVocab
                          ? ACCENT_COLOR
                          : '#37474F',
                      transition: 'all 0.12s ease',
                    }}
                  >
                    {word}
                  </button>
                );
              })
            ) : (
              <div style={{ fontSize: 12, color: '#90A4AE', fontWeight: 700 }}>
                No sentence text typed yet.
              </div>
            )}
          </div>

          {readingMode === 'ai_voice' ? (
            <button
              type="button"
              onClick={handleTogglePreviewAudio}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                background: isPlaying ? '#1E62D0' : CHARCOAL,
                padding: '8px 12px',
                borderRadius: 12,
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  background: 'rgba(255,213,79,0.15)',
                  padding: 5,
                  borderRadius: 8,
                  display: 'flex',
                }}
              >
                <Volume2 size={14} color={ACCENT_COLOR} />
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                {isPlaying
                  ? `Playing ${isProfVoice ? 'Prof Voice' : 'AI Voice'} (tap to stop)...`
                  : `Test ${isProfVoice ? 'Prof Voice' : 'AI Voice'} & synchronized word highlighting`}
              </span>
            </button>
          ) : (
            <div
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                background: '#EEF2FF',
                border: '1px solid #C7D2FE',
                padding: '8px 12px',
                borderRadius: 12,
                marginBottom: 10,
              }}
            >
              <Mic size={14} color="#4338CA" />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#3730A3',
                }}
              >
                Student Independent Reading (no AI voice playback)
              </span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              borderTop: '1px solid #ECEFF1',
              paddingTop: 10,
            }}
          >
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              style={{
                padding: 7,
                background: '#F5F5F5',
                borderRadius: 10,
                opacity: currentPage === 0 ? 0.3 : 1,
              }}
            >
              <ArrowLeft size={18} color={CHARCOAL} />
            </button>
            <div
              style={{
                background: CHARCOAL,
                padding: '5px 14px',
                borderRadius: 10,
                fontSize: 11,
                fontWeight: 800,
                color: ACCENT_COLOR,
              }}
            >
              {currentPage + 1} / {sentences.length}
            </div>
            <button
              type="button"
              disabled={currentPage === sentences.length - 1}
              onClick={() =>
                setCurrentPage((p) => Math.min(sentences.length - 1, p + 1))
              }
              style={{
                padding: 7,
                background: '#F5F5F5',
                borderRadius: 10,
                opacity: currentPage === sentences.length - 1 ? 0.3 : 1,
              }}
            >
              <ArrowRight size={18} color={CHARCOAL} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StorytellingProps {
  navigation: NavigationProp;
  roomName?: string;
  levelId?: number;
  teacherId?: string | null;
  mode?: 'reading' | 'quiz';
}

export const Storytelling: React.FC<StorytellingProps> = ({
  navigation,
  roomName = 'ROOM 1',
  levelId = 1,
  teacherId = null,
  mode = 'reading',
}) => {
  const { data, currentUser, saveStoryModule } = useReadChampStore();
  const isReadingMode = mode === 'reading';
  const lvlNum = Number(levelId) || 1;
  const cleanRoom = cleanRoomKey(roomName);
  const docKey = `story_${cleanRoom}_lvl_${lvlNum}`;
  const activeTeacherId = teacherId || currentUser?.teacherId || null;

  const fallback = getDefaultLevelContent(lvlNum);
  const savedDoc = data.levelDocs[docKey];

  const [title, setTitle] = useState<string>(savedDoc?.title ?? fallback.title);
  const [sentences, setSentences] = useState<StorySentence[]>(
    savedDoc?.sentences ?? fallback.sentences
  );
  const [quizzes, setQuizzes] = useState<QuizItem[]>(
    savedDoc?.quizzes ?? fallback.quizzes
  );
  const [readingMode, setReadingMode] = useState<ReadingActivityMode>(
    savedDoc?.readingMode === 'independent' ? 'independent' : 'ai_voice'
  );
  const [isSaved, setIsSaved] = useState<boolean>(
    savedDoc
      ? Boolean(isReadingMode ? savedDoc.readingSaved : savedDoc.quizSaved)
      : lvlNum <= 2
  );

  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const [recordingTargetKey, setRecordingTargetKey] = useState<string | null>(null);
  const [teacherMicLevel, setTeacherMicLevel] = useState(0);
  const [playingTargetKey, setPlayingTargetKey] = useState<string | null>(null);
  const [testWordIndex, setTestWordIndex] = useState(-1);
  const teacherRecorderRef = React.useRef<TeacherRecordingSession | null>(null);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (teacherRecorderRef.current) {
        teacherRecorderRef.current.cancel();
        teacherRecorderRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const existing = data.levelDocs[docKey];
    const def = getDefaultLevelContent(lvlNum);
    if (existing) {
      setTitle(existing.title ?? def.title);
      setSentences(existing.sentences ?? def.sentences);
      setQuizzes(existing.quizzes ?? def.quizzes);
      setReadingMode(
        existing.readingMode === 'independent' ? 'independent' : 'ai_voice'
      );
      setIsSaved(
        Boolean(isReadingMode ? existing.readingSaved : existing.quizSaved)
      );
    } else {
      setTitle(def.title);
      setSentences(def.sentences);
      setQuizzes(def.quizzes);
      setReadingMode('ai_voice');
      setIsSaved(lvlNum <= 2);
    }
  }, [data.levelDocs, docKey, lvlNum, isReadingMode]);

  const handleSelectReadingMode = (nextMode: ReadingActivityMode) => {
    setReadingMode(nextMode);
    if (isReadingMode && isReadingReady) {
      saveStoryModule(roomName, lvlNum, activeTeacherId, 'reading', {
        title,
        sentences,
        readingMode: nextMode,
      });
    } else if (!isReadingMode && isQuizReady) {
      saveStoryModule(roomName, lvlNum, activeTeacherId, 'quiz', {
        quizzes,
        readingMode: nextMode,
      });
    }
  };

  const applyTeacherAudioToTarget = (
    target: { kind: 'sentence'; id: string } | { kind: 'read_aloud' },
    voiceSource: VoiceSourceMode,
    audioUri?: string | null
  ) => {
    if (target.kind === 'sentence') {
      setSentences((prev) =>
        prev.map((s) =>
          s.id === target.id
            ? {
                ...s,
                voiceSource,
                ...(audioUri !== undefined ? { teacherAudioUri: audioUri } : {}),
              }
            : s
        )
      );
    } else {
      setQuizzes((prev) =>
        prev.map((q, idx) =>
          idx === 3 && q.type === 'read_aloud'
            ? {
                ...q,
                voiceSource,
                ...(audioUri !== undefined ? { teacherAudioUri: audioUri } : {}),
              }
            : q
        )
      );
    }
  };

  const handleToggleTeacherRecord = async (
    target: { kind: 'sentence'; id: string } | { kind: 'read_aloud' }
  ) => {
    const key = target.kind === 'read_aloud' ? 'read_aloud' : `sentence_${target.id}`;
    stopSpeech();
    setPlayingTargetKey(null);
    setTestWordIndex(-1);

    if (recordingTargetKey === key) {
      const session = teacherRecorderRef.current;
      teacherRecorderRef.current = null;
      setRecordingTargetKey(null);
      setTeacherMicLevel(0);
      if (!session) return;
      const recorded = await session.stop();
      if (!recorded) {
        setNotice({
          title: 'Recording Empty',
          body: 'No audio was captured. Please try recording again!',
        });
        return;
      }
      if (recorded.dataUrl.length > 480_000) {
        setNotice({
          title: 'Recording Too Long',
          body: 'Please keep your sentence recording under 15 seconds so it syncs fast.',
        });
        return;
      }
      applyTeacherAudioToTarget(target, 'teacher', recorded.dataUrl);
      return;
    }

    if (recordingTargetKey && teacherRecorderRef.current) {
      teacherRecorderRef.current.cancel();
      teacherRecorderRef.current = null;
      setRecordingTargetKey(null);
      setTeacherMicLevel(0);
    }

    const res = await startTeacherVoiceRecording({
      onVolumeLevel: (lvl) => setTeacherMicLevel(lvl),
    });
    if (!res.ok) {
      setNotice({
        title: 'Microphone Unavailable',
        body: res.message,
      });
      return;
    }
    teacherRecorderRef.current = res.session;
    setRecordingTargetKey(key);
  };

  const handleUploadTeacherAudio = async (
    target: { kind: 'sentence'; id: string } | { kind: 'read_aloud' },
    file?: File | null
  ) => {
    if (!file) return;
    if (file.size > 400 * 1024) {
      setNotice({
        title: 'Audio File Too Large',
        body: 'Please select a short sentence recording under 400 KB.',
      });
      return;
    }
    try {
      const dataUrl = await readAudioFileAsDataUrl(file);
      applyTeacherAudioToTarget(target, 'teacher', dataUrl);
    } catch {
      setNotice({
        title: 'Upload Failed',
        body: 'Could not load the selected audio file.',
      });
    }
  };

  const handleTestPlayTarget = (
    targetKey: string,
    text: string,
    voiceSource?: VoiceSourceMode,
    audioUri?: string | null
  ) => {
    if (!text.trim()) return;
    if (playingTargetKey === targetKey) {
      stopSpeech();
      setPlayingTargetKey(null);
      setTestWordIndex(-1);
      return;
    }
    setPlayingTargetKey(targetKey);
    speakSentenceWithWordSync(text, {
      rate: 0.68,
      pitch: 1.08,
      voiceSource: voiceSource === 'teacher' && audioUri ? 'teacher' : 'ai',
      audioUri,
      onWordIndex: (idx) => {
        if (targetKey === 'read_aloud') setTestWordIndex(idx);
      },
      onEnd: () => {
        setPlayingTargetKey(null);
        setTestWordIndex(-1);
      },
    });
  };

  const handleUpdateSentenceText = (id: string, text: string) =>
    setSentences((prev) =>
      prev.map((s) => (s.id === id ? { ...s, text, vocabWords: [] } : s))
    );

  const handleToggleVocab = (sentenceId: string, word: string) =>
    setSentences((prev) =>
      prev.map((s) => {
        if (s.id !== sentenceId) return s;
        const exists = s.vocabWords.includes(word);
        return {
          ...s,
          vocabWords: exists
            ? s.vocabWords.filter((v) => v !== word)
            : [...s.vocabWords, word],
        };
      })
    );

  const handlePickIllustration = async (id: string, file?: File | null) => {
    if (!file) return;
    try {
      const uri = await readImageFileAsDataUrl(file);
      setSentences((prev) =>
        prev.map((s) => (s.id === id ? { ...s, illustrationUri: uri } : s))
      );
    } catch {
      setNotice({
        title: 'Upload Failed',
        body: 'Could not load the selected image file.',
      });
    }
  };

  const handleAddSentence = () => {
    if (sentences.length >= 6) {
      setNotice({
        title: 'Limit Reached',
        body: 'Stories are limited to a maximum of 6 sentences.',
      });
      return;
    }
    setSentences((prev) => [
      ...prev,
      {
        id: `s${Date.now()}`,
        text: '',
        illustrationUri: null,
        vocabWords: [],
      },
    ]);
  };

  const handleRemoveSentence = (id: string) => {
    if (sentences.length <= 3) {
      setNotice({
        title: 'Required Length',
        body: 'Stories must contain at least 3 sentences.',
      });
      return;
    }
    setSentences((prev) => prev.filter((s) => s.id !== id));
  };

  const updateQuizItem = (index: number, patch: Partial<QuizItem>) => {
    setQuizzes((prev) =>
      prev.map((q, idx) => (idx === index ? ({ ...q, ...patch } as QuizItem) : q))
    );
  };

  const handlePickQuizImage = async (
    index: number,
    choiceKey: 'choice1Uri' | 'choice2Uri' | 'choice3Uri',
    file?: File | null
  ) => {
    if (!file) return;
    try {
      const uri = await readImageFileAsDataUrl(file);
      updateQuizItem(index, { [choiceKey]: uri } as Partial<QuizItem>);
    } catch {
      setNotice({
        title: 'Upload Failed',
        body: 'Could not load the selected image file.',
      });
    }
  };

  const handleShuffleQuizChoices = (quizIndex: number) => {
    const quiz = quizzes[quizIndex];
    if (!quiz) return;
    if (quiz.type === 'picture_comp' || quiz.type === 'sequence') {
      const originalChoices = [...quiz.choices];
      const correctItem = originalChoices[quiz.correctIndex];
      const shuffledChoices = [...originalChoices];
      for (let i = shuffledChoices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledChoices[i], shuffledChoices[j]] = [
          shuffledChoices[j],
          shuffledChoices[i],
        ];
      }
      const newCorrectIndex = shuffledChoices.indexOf(correctItem);
      updateQuizItem(quizIndex, {
        choices: shuffledChoices,
        correctIndex: newCorrectIndex,
      });
    } else if (quiz.type === 'vocab_match') {
      const originalItems = [
        { uri: quiz.choice1Uri, index: 0 },
        { uri: quiz.choice2Uri, index: 1 },
        { uri: quiz.choice3Uri, index: 2 },
      ];
      const shuffled = [...originalItems];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const newCorrectIndex = shuffled.findIndex(
        (x) => x.index === quiz.correctIndex
      );
      updateQuizItem(quizIndex, {
        choice1Uri: shuffled[0].uri,
        choice2Uri: shuffled[1].uri,
        choice3Uri: shuffled[2].uri,
        correctIndex: newCorrectIndex,
      });
    }
  };

  const handlePerformClear = () => {
    if (isReadingMode) {
      setTitle('');
      setSentences([
        { id: 's1', text: '', illustrationUri: null, vocabWords: [] },
        { id: 's2', text: '', illustrationUri: null, vocabWords: [] },
        { id: 's3', text: '', illustrationUri: null, vocabWords: [] },
      ]);
    } else {
      setQuizzes([
        {
          id: 'q1',
          type: 'picture_comp',
          question: '',
          choices: ['', '', ''],
          correctIndex: 0,
        },
        {
          id: 'q2',
          type: 'sequence',
          question: '',
          choices: ['', '', ''],
          correctIndex: 0,
        },
        {
          id: 'q3',
          type: 'vocab_match',
          question: '',
          choice1Uri: null,
          choice2Uri: null,
          choice3Uri: null,
          correctIndex: 0,
        },
        { id: 'q4', type: 'read_aloud', targetSentence: '' },
      ]);
    }
    setIsSaved(false);
    setConfirmClearModal(false);
  };

  const q0 = quizzes[0]?.type === 'picture_comp' ? quizzes[0] : null;
  const q1 = quizzes[1]?.type === 'sequence' ? quizzes[1] : null;
  const q2 = quizzes[2]?.type === 'vocab_match' ? quizzes[2] : null;
  const q3 = quizzes[3]?.type === 'read_aloud' ? quizzes[3] : null;

  const isReadingReady =
    title.trim().length > 0 && sentences.every((s) => s.text.trim().length > 0);
  const isQuizReady =
    (q0?.question?.trim().length ?? 0) > 0 ||
    (q3?.targetSentence?.trim().length ?? 0) > 0;
  const isComplete = isReadingMode ? isReadingReady : isQuizReady;

  const handleSaveToCloud = () => {
    if (!isComplete) {
      setNotice({
        title: 'Incomplete',
        body: isReadingMode
          ? 'Please add a story title and fill in the reading pages.'
          : 'Please add at least one quiz question before saving.',
      });
      return;
    }

    if (isReadingMode) {
      saveStoryModule(roomName, lvlNum, activeTeacherId, 'reading', {
        title,
        sentences,
        readingMode,
      });
    } else {
      saveStoryModule(roomName, lvlNum, activeTeacherId, 'quiz', {
        quizzes,
        readingMode,
      });
    }

    setIsSaved(true);
    setNotice({
      title: 'Saved! 🎉',
      body: isReadingMode
        ? `Practice Reading (${readingMode === 'ai_voice' ? 'AI Voice Reading' : 'Student Independent Reading'}) for Level ${lvlNum} is now synced to ${roomName}.`
        : `Level ${lvlNum} Quiz (Q${lvlNum}) is now synced to ${roomName}.`,
    });
  };

  return (
    <div className="rc-screen rc-light-slate-bg">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '14px 18px',
          alignItems: 'center',
          background: '#FFFFFF',
          borderBottom: '1px solid #ECEFF1',
        }}
      >
        <button
          type="button"
          onClick={() => navigation.goBack()}
          style={{
            background: '#FFFFFF',
            padding: 9,
            borderRadius: 13,
            border: '1px solid #E2E8F0',
            display: 'flex',
          }}
        >
          <ArrowLeft size={20} color={CHARCOAL} />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: GOLD_DARK,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {roomName} • LEVEL {lvlNum}
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 900,
              color: CHARCOAL,
              marginTop: 1,
            }}
          >
            {isReadingMode ? 'Practice Reading' : 'Start Quiz Module'}
          </div>
        </div>
        <div style={{ width: 40 }} />
      </div>

      {/* Progress Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '10px 16px',
          gap: 10,
          background: '#FFFFFF',
          borderBottom: '1px solid #ECEFF1',
        }}
      >
        <div
          style={{
            flex: 1,
            height: 6,
            background: '#E2E8F0',
            borderRadius: 99,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: 6,
              borderRadius: 99,
              background: ACCENT_COLOR,
              width: isSaved ? '100%' : '20%',
            }}
          />
        </div>
        <div style={{ fontSize: 13 }}>
          <span style={{ fontWeight: 900, color: ACCENT_COLOR }}>
            {isSaved ? 1 : 0}
          </span>
          <span style={{ fontWeight: 600, color: '#64748B', fontSize: 12 }}>
            /1 saved
          </span>
        </div>
      </div>

      <div style={{ flex: 1, padding: '14px 16px 100px' }}>
        <div
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderLeft: `4px solid ${ACCENT_COLOR}`,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          }}
        >
          <div style={{ paddingTop: 14, background: '#FFFFFF' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0 14px 12px',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background: 'rgba(255, 213, 79, 0.12)',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  border: '1px solid rgba(255, 213, 79, 0.25)',
                  fontSize: 13,
                  fontWeight: 900,
                  color: CHARCOAL,
                }}
              >
                {isReadingMode ? `L${lvlNum}` : `Q${lvlNum}`}
              </div>
              <div style={{ flex: 1 }}>
                {isSaved && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(76,175,80,0.12)',
                      padding: '2px 7px',
                      borderRadius: 20,
                      marginBottom: 3,
                    }}
                  >
                    <CheckCircle2 size={11} color="#4CAF50" />
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 900,
                        color: '#4CAF50',
                        letterSpacing: 0.8,
                      }}
                    >
                      SAVED
                    </span>
                  </div>
                )}
                <div style={{ fontSize: 12, fontWeight: 700, color: CHARCOAL }}>
                  {isReadingMode
                    ? `${title ? `"${title}"` : 'No Title'} · ${sentences.length} pages`
                    : `Level ${lvlNum} Quiz · 4 items`}
                </div>
              </div>
            </div>
            <div style={{ height: 3, background: '#F1F5F9' }}>
              <div
                style={{
                  height: 3,
                  background: ACCENT_COLOR,
                  width: isComplete ? '100%' : '20%',
                }}
              />
            </div>
          </div>

          <div style={{ padding: 16 }}>
            {/* Reading Activity Mode Setting (synced to Student Dashboard & Lesson) */}
            <div
              style={{
                background: '#F8FAFC',
                borderRadius: 16,
                padding: 14,
                marginBottom: 16,
                border: '1px solid #E2E8F0',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  color: '#78909C',
                  letterSpacing: 1.2,
                  marginBottom: 8,
                }}
              >
                READING ACTIVITY SETTINGS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => handleSelectReadingMode('ai_voice')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 14,
                    background:
                      readingMode === 'ai_voice' ? CHARCOAL : '#FFFFFF',
                    border: `1.5px solid ${
                      readingMode === 'ai_voice' ? CHARCOAL : '#CFD8DC'
                    }`,
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background:
                        readingMode === 'ai_voice'
                          ? 'rgba(255,213,79,0.18)'
                          : '#EEF2FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Volume2
                      size={18}
                      color={
                        readingMode === 'ai_voice' ? ACCENT_COLOR : '#1E62D0'
                      }
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 900,
                        color:
                          readingMode === 'ai_voice' ? '#FFFFFF' : CHARCOAL,
                      }}
                    >
                      AI Voice Reading
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color:
                          readingMode === 'ai_voice'
                            ? 'rgba(255,255,255,0.78)'
                            : '#64748B',
                        marginTop: 2,
                      }}
                    >
                      AI reads aloud slowly with word-by-word highlighting
                    </div>
                  </div>
                  {readingMode === 'ai_voice' ? (
                    <CheckCircle2 size={18} color={ACCENT_COLOR} />
                  ) : (
                    <Circle size={18} color="#B0BEC5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectReadingMode('independent')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 14,
                    background:
                      readingMode === 'independent' ? CHARCOAL : '#FFFFFF',
                    border: `1.5px solid ${
                      readingMode === 'independent' ? CHARCOAL : '#CFD8DC'
                    }`,
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background:
                        readingMode === 'independent'
                          ? 'rgba(255,213,79,0.18)'
                          : '#FFF1F2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Mic
                      size={18}
                      color={
                        readingMode === 'independent'
                          ? ACCENT_COLOR
                          : '#E53935'
                      }
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 900,
                        color:
                          readingMode === 'independent' ? '#FFFFFF' : CHARCOAL,
                      }}
                    >
                      Student Independent Reading
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color:
                          readingMode === 'independent'
                            ? 'rgba(255,255,255,0.78)'
                            : '#64748B',
                        marginTop: 2,
                      }}
                    >
                      Student reads using the microphone without AI voice playback
                    </div>
                  </div>
                  {readingMode === 'independent' ? (
                    <CheckCircle2 size={18} color={ACCENT_COLOR} />
                  ) : (
                    <Circle size={18} color="#B0BEC5" />
                  )}
                </button>
              </div>
            </div>

            {isReadingMode ? (
              <>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    color: '#78909C',
                    letterSpacing: 1.2,
                    marginBottom: 8,
                  }}
                >
                  STORY TITLE
                </div>
                <div
                  style={{
                    background: '#F8FAFC',
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 14,
                    border: '1px solid #E8ECF0',
                  }}
                >
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Type story title..."
                    style={{
                      width: '100%',
                      height: 46,
                      background: '#FFFFFF',
                      border: '1.5px solid #CFD8DC',
                      borderRadius: 12,
                      padding: '0 14px',
                      fontSize: 14,
                      fontWeight: 700,
                      color: CHARCOAL,
                      outline: 'none',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 900,
                      color: '#78909C',
                      letterSpacing: 1.2,
                    }}
                  >
                    READING PAGES ({sentences.length}/6)
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSentence}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(255,213,79,0.12)',
                      padding: '5px 10px',
                      borderRadius: 10,
                      border: '1px solid rgba(255,213,79,0.25)',
                      fontSize: 11,
                      fontWeight: 800,
                      color: CHARCOAL,
                    }}
                  >
                    <PlusCircle size={15} />
                    <span>Add Page</span>
                  </button>
                </div>

                {sentences.map((sentence, sIdx) => (
                  <div
                    key={sentence.id}
                    style={{
                      background: '#FAFBFC',
                      borderRadius: 18,
                      padding: 14,
                      marginBottom: 10,
                      border: '1px solid #E8ECF0',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 10,
                      }}
                    >
                      <div
                        style={{
                          background: CHARCOAL,
                          padding: '4px 10px',
                          borderRadius: 8,
                          fontSize: 10,
                          fontWeight: 900,
                          color: ACCENT_COLOR,
                          letterSpacing: 1,
                        }}
                      >
                        PG {sIdx + 1}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSentence(sentence.id)}
                        aria-label="Remove page"
                      >
                        <XCircle size={20} color="#FF5252" />
                      </button>
                    </div>

                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: '#78909C',
                        marginBottom: 5,
                      }}
                    >
                      Sentence Text
                    </div>
                    <textarea
                      rows={2}
                      value={sentence.text}
                      onChange={(e) =>
                        handleUpdateSentenceText(sentence.id, e.target.value)
                      }
                      placeholder="Type sentence here..."
                      style={{
                        width: '100%',
                        background: '#FFFFFF',
                        border: '1.5px solid #CFD8DC',
                        borderRadius: 12,
                        padding: '10px 14px',
                        fontSize: 14,
                        fontWeight: 600,
                        color: CHARCOAL,
                        resize: 'none',
                        outline: 'none',
                      }}
                    />

                    <div
                      style={{
                        marginTop: 10,
                        background:
                          readingMode === 'ai_voice'
                            ? 'rgba(255,213,79,0.08)'
                            : '#EEF2FF',
                        padding: '8px 10px',
                        borderRadius: 10,
                        border:
                          readingMode === 'ai_voice'
                            ? '1px solid rgba(255,213,79,0.28)'
                            : '1px solid #C7D2FE',
                      }}
                    >
                      {readingMode === 'ai_voice' ? (
                        <>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 900,
                                color: '#64748B',
                                letterSpacing: 0.6,
                              }}
                            >
                              PAGE VOICE SOURCE
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  applyTeacherAudioToTarget(
                                    { kind: 'sentence', id: sentence.id },
                                    'ai'
                                  )
                                }
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: 8,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background:
                                    (sentence.voiceSource || 'ai') === 'ai'
                                      ? CHARCOAL
                                      : '#FFFFFF',
                                  color:
                                    (sentence.voiceSource || 'ai') === 'ai'
                                      ? ACCENT_COLOR
                                      : '#64748B',
                                  border: '1px solid #CBD5E1',
                                }}
                              >
                                AI Voice
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  applyTeacherAudioToTarget(
                                    { kind: 'sentence', id: sentence.id },
                                    'teacher'
                                  )
                                }
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: 8,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background:
                                    sentence.voiceSource === 'teacher'
                                      ? CHARCOAL
                                      : '#FFFFFF',
                                  color:
                                    sentence.voiceSource === 'teacher'
                                      ? ACCENT_COLOR
                                      : '#64748B',
                                  border: '1px solid #CBD5E1',
                                }}
                              >
                                Prof Voice
                              </button>
                            </div>
                          </div>

                          {sentence.voiceSource === 'teacher' && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 6,
                                marginTop: 8,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleTeacherRecord({
                                    kind: 'sentence',
                                    id: sentence.id,
                                  })
                                }
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '6px 10px',
                                  borderRadius: 9,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background:
                                    recordingTargetKey === `sentence_${sentence.id}`
                                      ? '#4CAF50'
                                      : '#E53935',
                                  color: '#FFFFFF',
                                }}
                              >
                                {recordingTargetKey ===
                                `sentence_${sentence.id}` ? (
                                  <Square size={12} fill="#FFFFFF" />
                                ) : (
                                  <Mic size={12} />
                                )}
                                <span>
                                  {recordingTargetKey ===
                                  `sentence_${sentence.id}`
                                    ? 'Stop Recording'
                                    : sentence.teacherAudioUri
                                      ? 'Re-record'
                                      : 'Record Voice'}
                                </span>
                              </button>

                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '6px 10px',
                                  borderRadius: 9,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background: '#FFFFFF',
                                  color: CHARCOAL,
                                  border: '1px solid #CBD5E1',
                                  cursor: 'pointer',
                                }}
                              >
                                <Upload size={12} />
                                <span>Upload</span>
                                <input
                                  type="file"
                                  accept="audio/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    void handleUploadTeacherAudio(
                                      { kind: 'sentence', id: sentence.id },
                                      e.target.files?.[0]
                                    )
                                  }
                                />
                              </label>

                              {sentence.teacherAudioUri && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleTestPlayTarget(
                                        `sentence_${sentence.id}`,
                                        sentence.text || 'Preview',
                                        'teacher',
                                        sentence.teacherAudioUri
                                      )
                                    }
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      padding: '6px 10px',
                                      borderRadius: 9,
                                      fontSize: 11,
                                      fontWeight: 800,
                                      background: '#1E62D0',
                                      color: '#FFFFFF',
                                    }}
                                  >
                                    {playingTargetKey ===
                                    `sentence_${sentence.id}` ? (
                                      <Square size={12} fill="#FFFFFF" />
                                    ) : (
                                      <PlayCircle size={12} />
                                    )}
                                    <span>
                                      {playingTargetKey ===
                                      `sentence_${sentence.id}`
                                        ? 'Stop'
                                        : 'Play'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyTeacherAudioToTarget(
                                        { kind: 'sentence', id: sentence.id },
                                        'ai',
                                        null
                                      )
                                    }
                                    aria-label="Delete recorded page audio"
                                    style={{
                                      padding: '6px 8px',
                                      borderRadius: 9,
                                      background: '#FFF5F5',
                                      border: '1px solid #FFCDD2',
                                      color: '#E53935',
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Mic size={13} color="#4338CA" />
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: '#3730A3',
                            }}
                          >
                            Student will read this sentence independently with the mic (no voice playback)
                          </span>
                        </div>
                      )}
                    </div>

                    {sentence.text.trim().length > 0 && (
                      <div
                        style={{
                          marginTop: 10,
                          background: '#F1F3F4',
                          borderRadius: 12,
                          padding: 10,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 9,
                            color: '#78909C',
                            fontWeight: 700,
                            marginBottom: 8,
                          }}
                        >
                          Tap words to mark as vocabulary:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {sentence.text
                            .split(' ')
                            .filter(Boolean)
                            .map((word, wordIdx) => {
                              const isHighlighted =
                                sentence.vocabWords.includes(word);
                              return (
                                <button
                                  key={wordIdx}
                                  type="button"
                                  onClick={() =>
                                    handleToggleVocab(sentence.id, word)
                                  }
                                  style={{
                                    background: isHighlighted
                                      ? CHARCOAL
                                      : '#FFFFFF',
                                    border: `1px solid ${
                                      isHighlighted ? CHARCOAL : '#CFD8DC'
                                    }`,
                                    padding: '4px 9px',
                                    borderRadius: 8,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: isHighlighted
                                      ? ACCENT_COLOR
                                      : '#546E7A',
                                  }}
                                >
                                  {word}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        border: `1.5px solid ${
                          sentence.illustrationUri ? '#A5D6A7' : '#CFD8DC'
                        }`,
                        background: sentence.illustrationUri
                          ? '#F1FBF2'
                          : '#FFFFFF',
                        padding: '11px 0',
                        borderRadius: 12,
                        marginTop: 12,
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 800,
                        color: CHARCOAL,
                      }}
                    >
                      <ImageIcon
                        size={17}
                        color={
                          sentence.illustrationUri ? '#4CAF50' : CHARCOAL_LIGHT
                        }
                      />
                      <span>
                        {sentence.illustrationUri
                          ? 'Illustration Added ✓'
                          : 'Add Page Illustration'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) =>
                          handlePickIllustration(
                            sentence.id,
                            e.target.files?.[0]
                          )
                        }
                      />
                    </label>
                  </div>
                ))}

                <StudentPreview
                  title={title}
                  sentences={sentences}
                  readingMode={readingMode}
                />
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    color: '#78909C',
                    letterSpacing: 1.2,
                    marginBottom: 10,
                  }}
                >
                  LEVEL {lvlNum} QUIZ MANAGEMENT (Q{lvlNum})
                </div>

                {/* 1. Picture Comprehension */}
                {q0 && (
                  <div
                    style={{
                      borderRadius: 18,
                      marginBottom: 12,
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '11px 14px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #ECEFF1',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <HelpCircle size={16} color={GOLD_DARK} />
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 900,
                            color: CHARCOAL,
                          }}
                        >
                          1. PICTURE COMPREHENSION
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleShuffleQuizChoices(0)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 800,
                          color: GOLD_DARK,
                        }}
                      >
                        <Shuffle size={12} />
                        <span>Shuffle</span>
                      </button>
                    </div>
                    <div style={{ padding: 12 }}>
                      <input
                        type="text"
                        value={q0.question}
                        onChange={(e) =>
                          updateQuizItem(0, { question: e.target.value })
                        }
                        placeholder="Question (e.g. What color was the bird?)"
                        style={{
                          width: '100%',
                          height: 44,
                          background: '#F8FBFF',
                          border: '1.5px solid #CFD8DC',
                          borderRadius: 10,
                          padding: '0 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 10,
                          outline: 'none',
                        }}
                      />
                      {q0.choices.map((choice, cIdx) => {
                        const isCorr = q0.correctIndex === cIdx;
                        return (
                          <div
                            key={cIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateQuizItem(0, { correctIndex: cIdx })
                              }
                            >
                              {isCorr ? (
                                <CheckCircle2 size={20} color={GOLD_DARK} />
                              ) : (
                                <Circle size={20} color="#B0BEC5" />
                              )}
                            </button>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => {
                                const updatedChoices = [...q0.choices];
                                updatedChoices[cIdx] = e.target.value;
                                updateQuizItem(0, { choices: updatedChoices });
                              }}
                              placeholder={`Choice ${cIdx + 1}`}
                              style={{
                                flex: 1,
                                height: 40,
                                background: '#FFFFFF',
                                border: `1.5px solid ${
                                  isCorr ? GOLD_DARK : '#CFD8DC'
                                }`,
                                borderRadius: 10,
                                padding: '0 10px',
                                fontSize: 13,
                                fontWeight: 700,
                                outline: 'none',
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Sequence Quiz */}
                {q1 && (
                  <div
                    style={{
                      borderRadius: 18,
                      marginBottom: 12,
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '11px 14px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #ECEFF1',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <List size={16} color={GOLD_DARK} />
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 900,
                            color: CHARCOAL,
                          }}
                        >
                          2. SEQUENCE QUIZ
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleShuffleQuizChoices(1)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 800,
                          color: GOLD_DARK,
                        }}
                      >
                        <Shuffle size={12} />
                        <span>Shuffle</span>
                      </button>
                    </div>
                    <div style={{ padding: 12 }}>
                      <input
                        type="text"
                        value={q1.question}
                        onChange={(e) =>
                          updateQuizItem(1, { question: e.target.value })
                        }
                        placeholder="Instruction (e.g. What happened first?)"
                        style={{
                          width: '100%',
                          height: 44,
                          background: '#F8FBFF',
                          border: '1.5px solid #CFD8DC',
                          borderRadius: 10,
                          padding: '0 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 10,
                          outline: 'none',
                        }}
                      />
                      {q1.choices.map((choice, cIdx) => {
                        const isCorr = q1.correctIndex === cIdx;
                        return (
                          <div
                            key={cIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateQuizItem(1, { correctIndex: cIdx })
                              }
                              style={{
                                width: 24,
                                height: 24,
                                borderRadius: 12,
                                background: isCorr ? CHARCOAL : '#ECEFF1',
                                color: isCorr ? ACCENT_COLOR : '#78909C',
                                fontSize: 11,
                                fontWeight: 900,
                              }}
                            >
                              {cIdx + 1}
                            </button>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => {
                                const updatedChoices = [...q1.choices];
                                updatedChoices[cIdx] = e.target.value;
                                updateQuizItem(1, { choices: updatedChoices });
                              }}
                              placeholder={`Event ${cIdx + 1}`}
                              style={{
                                flex: 1,
                                height: 40,
                                background: '#FFFFFF',
                                border: `1.5px solid ${
                                  isCorr ? GOLD_DARK : '#CFD8DC'
                                }`,
                                borderRadius: 10,
                                padding: '0 10px',
                                fontSize: 13,
                                fontWeight: 700,
                                outline: 'none',
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Vocabulary Match */}
                {q2 && (
                  <div
                    style={{
                      borderRadius: 18,
                      marginBottom: 12,
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '11px 14px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #ECEFF1',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Images size={16} color={GOLD_DARK} />
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 900,
                            color: CHARCOAL,
                          }}
                        >
                          3. VOCABULARY MATCH
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleShuffleQuizChoices(2)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 800,
                          color: GOLD_DARK,
                        }}
                      >
                        <Shuffle size={12} />
                        <span>Shuffle</span>
                      </button>
                    </div>
                    <div style={{ padding: 12 }}>
                      <input
                        type="text"
                        value={q2.question}
                        onChange={(e) =>
                          updateQuizItem(2, { question: e.target.value })
                        }
                        placeholder="Question (e.g. Which picture shows TREE?)"
                        style={{
                          width: '100%',
                          height: 44,
                          background: '#F8FBFF',
                          border: '1.5px solid #CFD8DC',
                          borderRadius: 10,
                          padding: '0 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 12,
                          outline: 'none',
                        }}
                      />
                      <div style={{ display: 'flex', gap: 10 }}>
                        {(
                          ['choice1Uri', 'choice2Uri', 'choice3Uri'] as const
                        ).map((key, idx) => {
                          const uri = q2[key];
                          const isCorrect = q2.correctIndex === idx;
                          return (
                            <div
                              key={key}
                              style={{
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuizItem(2, { correctIndex: idx })
                                }
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 12,
                                  background: isCorrect ? ACCENT_COLOR : '#ECEFF1',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                                aria-label={`Mark picture ${idx + 1} correct`}
                              >
                                <Check size={12} color={CHARCOAL} />
                              </button>
                              <label
                                style={{
                                  width: '100%',
                                  height: 78,
                                  borderRadius: 14,
                                  border: `2px dashed ${
                                    isCorrect ? GOLD_DARK : '#CFD8DC'
                                  }`,
                                  background: '#F8FAFC',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  overflow: 'hidden',
                                  cursor: 'pointer',
                                  fontSize: 20,
                                  color: '#90A4AE',
                                }}
                              >
                                {uri ? (
                                  <img
                                    src={uri}
                                    alt={`Choice ${idx + 1}`}
                                    style={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'cover',
                                    }}
                                  />
                                ) : (
                                  '+'
                                )}
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    handlePickQuizImage(
                                      2,
                                      key,
                                      e.target.files?.[0]
                                    )
                                  }
                                />
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Read Aloud */}
                {q3 && (
                  <div
                    style={{
                      borderRadius: 18,
                      marginBottom: 12,
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '11px 14px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #ECEFF1',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Mic size={16} color={GOLD_DARK} />
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 900,
                            color: CHARCOAL,
                          }}
                        >
                          4. READ ALOUD CHALLENGE
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 8,
                          background:
                            q3.voiceSource === 'teacher' && q3.teacherAudioUri
                              ? '#E8F5E9'
                              : '#E6F2FF',
                          color:
                            q3.voiceSource === 'teacher' && q3.teacherAudioUri
                              ? '#2E7D32'
                              : '#1E62D0',
                        }}
                      >
                        {q3.voiceSource === 'teacher'
                          ? q3.teacherAudioUri
                            ? 'Prof Voice Ready'
                            : 'Prof Voice'
                          : 'AI Voice'}
                      </span>
                    </div>
                    <div style={{ padding: 12 }}>
                      <input
                        type="text"
                        value={q3.targetSentence}
                        onChange={(e) =>
                          updateQuizItem(3, { targetSentence: e.target.value })
                        }
                        placeholder="Target Sentence..."
                        style={{
                          width: '100%',
                          height: 44,
                          background: '#F8FBFF',
                          border: '1.5px solid #CFD8DC',
                          borderRadius: 10,
                          padding: '0 12px',
                          fontSize: 13,
                          fontWeight: 700,
                          outline: 'none',
                          marginBottom: 12,
                        }}
                      />

                      {/* Choose AI Voice or Prof Recorded Voice */}
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 900,
                          color: '#78909C',
                          letterSpacing: 0.9,
                          marginBottom: 8,
                        }}
                      >
                        SAMPLE VOICE FOR STUDENTS
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                        <button
                          type="button"
                          onClick={() =>
                            applyTeacherAudioToTarget({ kind: 'read_aloud' }, 'ai')
                          }
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '10px 10px',
                            borderRadius: 12,
                            fontSize: 12,
                            fontWeight: 800,
                            background:
                              (q3.voiceSource || 'ai') === 'ai'
                                ? CHARCOAL
                                : '#FFFFFF',
                            color:
                              (q3.voiceSource || 'ai') === 'ai'
                                ? ACCENT_COLOR
                                : '#546E7A',
                            border: `1.5px solid ${
                              (q3.voiceSource || 'ai') === 'ai'
                                ? CHARCOAL
                                : '#CFD8DC'
                            }`,
                          }}
                        >
                          <Volume2 size={15} />
                          <span>AI Voice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            applyTeacherAudioToTarget(
                              { kind: 'read_aloud' },
                              'teacher'
                            )
                          }
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '10px 10px',
                            borderRadius: 12,
                            fontSize: 12,
                            fontWeight: 800,
                            background:
                              q3.voiceSource === 'teacher'
                                ? CHARCOAL
                                : '#FFFFFF',
                            color:
                              q3.voiceSource === 'teacher'
                                ? ACCENT_COLOR
                                : '#546E7A',
                            border: `1.5px solid ${
                              q3.voiceSource === 'teacher'
                                ? CHARCOAL
                                : '#CFD8DC'
                            }`,
                          }}
                        >
                          <Mic size={15} />
                          <span>Prof Voice</span>
                        </button>
                      </div>

                      {q3.voiceSource === 'teacher' && (
                        <div
                          style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: 12,
                            padding: 10,
                            marginBottom: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void handleToggleTeacherRecord({
                                  kind: 'read_aloud',
                                })
                              }
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '9px 14px',
                                borderRadius: 10,
                                fontSize: 12,
                                fontWeight: 900,
                                background:
                                  recordingTargetKey === 'read_aloud'
                                    ? '#4CAF50'
                                    : '#E53935',
                                color: '#FFFFFF',
                              }}
                            >
                              {recordingTargetKey === 'read_aloud' ? (
                                <Square size={14} fill="#FFFFFF" />
                              ) : (
                                <Mic size={14} />
                              )}
                              <span>
                                {recordingTargetKey === 'read_aloud'
                                  ? 'Stop Recording'
                                  : q3.teacherAudioUri
                                    ? 'Re-record Prof Voice'
                                    : 'Record Prof Voice'}
                              </span>
                            </button>

                            <label
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '9px 12px',
                                borderRadius: 10,
                                fontSize: 12,
                                fontWeight: 800,
                                background: '#FFFFFF',
                                color: CHARCOAL,
                                border: '1px solid #CBD5E1',
                                cursor: 'pointer',
                              }}
                            >
                              <Upload size={14} />
                              <span>Upload Audio</span>
                              <input
                                type="file"
                                accept="audio/*"
                                style={{ display: 'none' }}
                                onChange={(e) =>
                                  void handleUploadTeacherAudio(
                                    { kind: 'read_aloud' },
                                    e.target.files?.[0]
                                  )
                                }
                              />
                            </label>

                            {q3.teacherAudioUri && (
                              <button
                                type="button"
                                onClick={() =>
                                  applyTeacherAudioToTarget(
                                    { kind: 'read_aloud' },
                                    'ai',
                                    null
                                  )
                                }
                                aria-label="Remove recorded audio"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '9px 10px',
                                  borderRadius: 10,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background: '#FFF5F5',
                                  border: '1px solid #FFCDD2',
                                  color: '#E53935',
                                }}
                              >
                                <Trash2 size={13} />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>

                          {recordingTargetKey === 'read_aloud' && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                marginTop: 8,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: '#2E7D32',
                                }}
                              >
                                Recording...
                              </span>
                              {[0.15, 0.3, 0.45, 0.6].map((th, i) => (
                                <div
                                  key={i}
                                  style={{
                                    width: 6,
                                    height:
                                      teacherMicLevel >= th
                                        ? 14
                                        : 6,
                                    borderRadius: 3,
                                    background:
                                      teacherMicLevel >= th
                                        ? '#4CAF50'
                                        : '#CBD5E1',
                                  }}
                                />
                              ))}
                            </div>
                          )}

                          {!q3.teacherAudioUri &&
                            recordingTargetKey !== 'read_aloud' && (
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: '#64748B',
                                  marginTop: 6,
                                }}
                              >
                                Record yourself reading the sentence clearly (or upload an audio clip) so students hear your voice.
                              </div>
                            )}
                        </div>
                      )}

                      {q3.targetSentence.trim() && (
                        <div
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: 12,
                            padding: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 5,
                              marginBottom: 8,
                            }}
                          >
                            {q3.targetSentence
                              .trim()
                              .split(/\s+/)
                              .filter(Boolean)
                              .map((w, idx) => {
                                const isActive =
                                  playingTargetKey === 'read_aloud' &&
                                  testWordIndex === idx;
                                return (
                                  <span
                                    key={idx}
                                    style={{
                                      padding: '3px 8px',
                                      borderRadius: 8,
                                      fontSize: 12,
                                      fontWeight: 800,
                                      background: isActive
                                        ? '#FFD93D'
                                        : '#F8FAFC',
                                      border: `1px solid ${
                                        isActive ? '#F59E0B' : '#E2E8F0'
                                      }`,
                                      color: CHARCOAL,
                                    }}
                                  >
                                    {w}
                                  </span>
                                );
                              })}
                          </div>
                          <button
                            type="button"
                            disabled={
                              q3.voiceSource === 'teacher' &&
                              !q3.teacherAudioUri
                            }
                            onClick={() =>
                              handleTestPlayTarget(
                                'read_aloud',
                                q3.targetSentence,
                                q3.voiceSource,
                                q3.teacherAudioUri
                              )
                            }
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              padding: '8px 12px',
                              borderRadius: 10,
                              fontSize: 12,
                              fontWeight: 800,
                              background:
                                playingTargetKey === 'read_aloud'
                                  ? '#F59E0B'
                                  : '#1E62D0',
                              color: '#FFFFFF',
                              opacity:
                                q3.voiceSource === 'teacher' &&
                                !q3.teacherAudioUri
                                  ? 0.45
                                  : 1,
                            }}
                          >
                            {playingTargetKey === 'read_aloud' ? (
                              <Square size={14} fill="#FFFFFF" />
                            ) : (
                              <PlayCircle size={15} />
                            )}
                            <span>
                              {playingTargetKey === 'read_aloud'
                                ? 'Stop Preview'
                                : q3.voiceSource === 'teacher'
                                  ? 'Test Prof Voice & Highlighting'
                                  : 'Test AI Voice & Highlighting'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <button
                type="button"
                onClick={() => setConfirmClearModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: '#FFF5F5',
                  border: '1px solid #FFCDD2',
                  color: '#E53935',
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                <Trash2 size={15} />
                <span>Clear</span>
              </button>

              <button
                type="button"
                disabled={!isComplete}
                onClick={handleSaveToCloud}
                style={{
                  flex: 1,
                  borderRadius: 14,
                  padding: '12px 16px',
                  background: isComplete
                    ? `linear-gradient(90deg, ${CHARCOAL}, ${CHARCOAL_LIGHT})`
                    : '#E2E8F0',
                  color: isComplete ? ACCENT_COLOR : '#94A3B8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontWeight: 900,
                  fontSize: 13,
                }}
              >
                <CheckCircle2 size={16} />
                <span>
                  {isReadingMode ? 'Save Reading' : `Save Q${lvlNum}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div
        className="rc-sticky-bottom-bar"
        style={{ display: 'flex', alignItems: 'center', gap: 12 }}
      >
        <div style={{ fontSize: 15, fontWeight: 900 }}>
          <span style={{ color: CHARCOAL }}>{isSaved ? 1 : 0}</span>
          <span style={{ color: '#94A3B8', fontSize: 12 }}>/1</span>
        </div>
        <button
          type="button"
          onClick={handleSaveToCloud}
          style={{
            flex: 1,
            borderRadius: 16,
            padding: '14px 0',
            background: isComplete
              ? `linear-gradient(90deg, ${CHARCOAL}, ${CHARCOAL_LIGHT})`
              : '#E2E8F0',
            color: isComplete ? ACCENT_COLOR : '#94A3B8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontWeight: 900,
            fontSize: 14,
          }}
        >
          <Rocket size={18} />
          <span>
            {isReadingMode
              ? `Save Level ${lvlNum} Reading`
              : `Save Level ${lvlNum} Quiz`}
          </span>
        </button>
      </div>

      <AppModal
        visible={confirmClearModal}
        onClose={() => setConfirmClearModal(false)}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontWeight: 900,
              color: COLORS.text,
              marginBottom: 8,
            }}
          >
            {isReadingMode
              ? 'Clear Reading Exercise'
              : `Clear Level ${lvlNum} Quiz`}
          </div>
          <div style={{ fontSize: 13, color: '#546E7A', marginBottom: 18 }}>
            {isReadingMode
              ? `Erase the story title and pages for Level ${lvlNum}?`
              : `Erase the quiz questions for Level ${lvlNum} (Q${lvlNum})?`}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => setConfirmClearModal(false)}
              style={{
                flex: 1,
                background: '#ECEFF1',
                padding: 12,
                borderRadius: 14,
                fontWeight: 900,
                color: '#455A64',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePerformClear}
              style={{
                flex: 1,
                background: '#E53935',
                padding: 12,
                borderRadius: 14,
                fontWeight: 900,
                color: '#FFFFFF',
              }}
            >
              Clear
            </button>
          </div>
        </div>
      </AppModal>

      <AppModal visible={Boolean(notice)} onClose={() => setNotice(null)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 19,
              fontWeight: 900,
              color: COLORS.text,
              marginBottom: 8,
            }}
          >
            {notice?.title}
          </div>
          <div
            style={{
              fontSize: 14,
              color: '#546E7A',
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            {notice?.body}
          </div>
          <GameButton
            title="OK"
            color={COLORS.primary}
            onPress={() => setNotice(null)}
          />
        </div>
      </AppModal>
    </div>
  );
};

export default Storytelling;

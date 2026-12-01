import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Heart,
  GraduationCap,
  Gamepad2,
  BookOpen,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Volume2,
  Mic,
  Square,
  PlayCircle,
  Trophy,
  PartyPopper,
  HeartCrack,
  MicOff,
  Rocket,
  Flame,
  Crown,
  Compass,
  Star,
  Image as ImageIcon,
} from 'lucide-react';
import {
  BadgeDetail,
  LetterPair,
  NavigationProp,
  ReadingActivityMode,
  StoryContent,
} from '../../types';
import {
  cleanRoomKey,
  useReadChampStore,
} from '../../services/store';
import {
  ReadingCaptureSession,
  speakSentenceWithWordSync,
  speakText,
  startReadingCapture,
  stopSpeech,
} from '../../services/speech';
import AppModal from '../../components/AppModal';

const CONGRATS = ['AWESOME!', 'GREAT JOB!', 'VERY GOOD!', 'PERFECT!', 'FANTASTIC!'];

const DEFAULT_LETTER_QUESTIONS: Array<{ id: string; number: number; pairs: LetterPair[] }> = [
  {
    id: 'q1',
    number: 1,
    pairs: [
      { pairId: 'p1', uppercase: 'A', lowercase: 'a' },
      { pairId: 'p2', uppercase: 'B', lowercase: 'b' },
      { pairId: 'p3', uppercase: 'C', lowercase: 'c' },
    ],
  },
  {
    id: 'q2',
    number: 2,
    pairs: [
      { pairId: 'p1', uppercase: 'S', lowercase: 's' },
      { pairId: 'p2', uppercase: 'M', lowercase: 'm' },
      { pairId: 'p3', uppercase: 'T', lowercase: 't' },
    ],
  },
];

const DEFAULT_PICTURE_QUESTIONS = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  if (num === 1) {
    return {
      id: `q${num}`,
      number: num,
      emoji: '🍎',
      imageUri: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=300',
      correctWord: 'Apple',
      distractor1: 'Banana',
      distractor2: 'Orange',
    };
  }
  if (num === 2) {
    return {
      id: `q${num}`,
      number: num,
      emoji: '🍌',
      imageUri: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=300',
      correctWord: 'Banana',
      distractor1: 'Apple',
      distractor2: 'Orange',
    };
  }
  return {
    id: `q${num}`,
    number: num,
    emoji: '🍎',
    imageUri: null as string | null,
    correctWord: '',
    distractor1: '',
    distractor2: '',
  };
});

const DEFAULT_WORD_QUESTIONS = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  if (num === 1) {
    return {
      id: 'q1',
      number: 1,
      targetWord: 'CAT',
      correctMatchWord: '',
      distractorWord1: '',
      distractorWord2: '',
      correctImageUri: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200',
      distractor1ImageUri: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200',
      distractor2ImageUri: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?w=200',
    };
  }
  if (num === 2) {
    return {
      id: 'q2',
      number: 2,
      targetWord: 'DOG',
      correctMatchWord: '',
      distractorWord1: '',
      distractorWord2: '',
      correctImageUri: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200',
      distractor1ImageUri: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200',
      distractor2ImageUri: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?w=200',
    };
  }
  return {
    id: `q${num}`,
    number: num,
    targetWord: '',
    correctMatchWord: '',
    distractorWord1: '',
    distractorWord2: '',
    correctImageUri: null as string | null,
    distractor1ImageUri: null as string | null,
    distractor2ImageUri: null as string | null,
  };
});

const DEFAULT_NUMBER_QUESTIONS = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  if (num === 1) {
    return {
      id: 'q1',
      number: 1,
      targetNumber: '3',
      correctWord: 'Three',
      distractor1: 'Two',
      distractor2: 'Four',
    };
  }
  if (num === 2) {
    return {
      id: 'q2',
      number: 2,
      targetNumber: '5',
      correctWord: 'Five',
      distractor1: 'Four',
      distractor2: 'Six',
    };
  }
  return {
    id: `q${num}`,
    number: num,
    targetNumber: '',
    correctWord: '',
    distractor1: '',
    distractor2: '',
  };
});

const DEFAULT_SOUND_QUESTIONS = [
  {
    id: 'q1',
    number: 1,
    audioUri: 'Banana',
    optionalImageUri: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=300',
    correctWord: 'Banana',
    distractor1: 'Apple',
    distractor2: 'Orange',
  },
  {
    id: 'q2',
    number: 2,
    audioUri: 'Apple',
    optionalImageUri: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=300',
    correctWord: 'Apple',
    distractor1: 'Banana',
    distractor2: 'Orange',
  },
];

const DEFAULT_STORY_QUESTIONS: Array<StoryContent & { id: string; number: number }> = [
  {
    id: 'story_1',
    number: 1,
    title: 'Ben and the Red Ball',
    sentences: [
      { id: 's1', text: 'Ben has a red ball.', illustrationUri: null, vocabWords: ['red', 'ball'] },
      { id: 's2', text: 'He played outside today.', illustrationUri: null, vocabWords: ['played', 'outside'] },
      { id: 's3', text: 'The ball bounced high.', illustrationUri: null, vocabWords: ['bounced', 'high'] },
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
        choices: ['Ben played outside', 'Ben found the ball', 'Ben smiled'],
        correctIndex: 0,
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
      { id: 'q4', type: 'read_aloud', targetSentence: 'Ben has a red ball.' },
    ],
  },
  {
    id: 'story_2',
    number: 2,
    title: 'The Little Yellow Bird',
    sentences: [
      { id: 's1', text: 'A little bird sang a sweet song.', illustrationUri: null, vocabWords: ['bird', 'sang', 'song'] },
      { id: 's2', text: 'It sat on a tall green tree.', illustrationUri: null, vocabWords: ['tall', 'green', 'tree'] },
      { id: 's3', text: 'It flew high up in the blue sky.', illustrationUri: null, vocabWords: ['flew', 'blue', 'sky'] },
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
      { id: 'q4', type: 'read_aloud', targetSentence: 'A little bird sang a sweet song.' },
    ],
  },
];

const shuffleArray = <T,>(arr: T[]): T[] => {
  const list = [...arr];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

type StageType =
  | 'exercise_intro'
  | 'exercise'
  | 'story_intro'
  | 'story'
  | 'quiz_intro'
  | 'quiz';

interface LessonScreenProps {
  navigation: NavigationProp;
  levelId?: number;
  roomName?: string;
}

const renderBadgeIcon = (icon: BadgeDetail['icon'], size: number, color: string) => {
  switch (icon) {
    case 'rocket-launch':
      return <Rocket size={size} color={color} />;
    case 'fire':
      return <Flame size={size} color={color} />;
    case 'crown':
      return <Crown size={size} color={color} />;
    case 'compass':
      return <Compass size={size} color={color} />;
    case 'star-circle':
      return <Star size={size} color={color} fill={color} />;
    default:
      return <Trophy size={size} color={color} />;
  }
};

export const LessonScreen: React.FC<LessonScreenProps> = ({
  navigation,
  levelId = 1,
  roomName = 'ROOM 1',
}) => {
  const { data, currentUser, recordLevelCompletion, claimBadge } = useReadChampStore();
  const cleanRoom = cleanRoomKey(roomName);
  const lvlNum = Number(levelId) || 1;

  // Resolve active questions from store or defaults
  const activePairs = useMemo(() => {
    const doc = data.levelDocs[`letter_${cleanRoom}_lvl_${lvlNum}`];
    if (doc?.pairs && Array.isArray(doc.pairs) && doc.pairs.length > 0) {
      return doc.pairs as LetterPair[];
    }
    const found = DEFAULT_LETTER_QUESTIONS.find((q) => q.number === lvlNum);
    return (found || DEFAULT_LETTER_QUESTIONS[0]).pairs;
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const activePicQuestion = useMemo(() => {
    const doc = data.levelDocs[`picture_${cleanRoom}_lvl_${lvlNum}`];
    if (doc?.pairs && Array.isArray(doc.pairs) && doc.pairs.length > 0) {
      const picPairs = doc.pairs as Array<{ emoji: string; word: string }>;
      return {
        id: `q${lvlNum}`,
        number: lvlNum,
        emoji: picPairs[0].emoji || '🍎',
        imageUri: null as string | null,
        correctWord: picPairs[0].word,
        distractor1: picPairs[1]?.word || 'Orange',
        distractor2: picPairs[2]?.word || 'Banana',
      };
    }
    return (
      DEFAULT_PICTURE_QUESTIONS.find((q) => q.number === lvlNum && (q.imageUri || q.correctWord)) ||
      DEFAULT_PICTURE_QUESTIONS[0]
    );
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const activeWordQuestion = useMemo(() => {
    const doc = data.levelDocs[`word_${cleanRoom}_lvl_${lvlNum}`];
    if (doc?.pairs && Array.isArray(doc.pairs) && doc.pairs.length > 0) {
      const wordPairs = doc.pairs as Array<{ wordA: string; wordB: string }>;
      return {
        id: `q${lvlNum}`,
        number: lvlNum,
        targetWord: wordPairs[0].wordA,
        correctMatchWord: wordPairs[0].wordB,
        distractorWord1: wordPairs[1]?.wordB || 'Small',
        distractorWord2: wordPairs[2]?.wordB || 'Slow',
        correctImageUri: null as string | null,
        distractor1ImageUri: null as string | null,
        distractor2ImageUri: null as string | null,
      };
    }
    return (
      DEFAULT_WORD_QUESTIONS.find((q) => q.number === lvlNum && q.targetWord) ||
      DEFAULT_WORD_QUESTIONS[0]
    );
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const activeNumQuestion = useMemo(() => {
    const doc = data.levelDocs[`number_${cleanRoom}_lvl_${lvlNum}`];
    if (doc?.pairs && Array.isArray(doc.pairs) && doc.pairs.length > 0) {
      const numPairs = doc.pairs as Array<{ num: string; word: string }>;
      return {
        id: `q${lvlNum}`,
        number: lvlNum,
        targetNumber: numPairs[0].num,
        correctWord: numPairs[0].word,
        distractor1: numPairs[1]?.word || 'Two',
        distractor2: numPairs[2]?.word || 'Three',
      };
    }
    return (
      DEFAULT_NUMBER_QUESTIONS.find((q) => q.number === lvlNum && q.targetNumber) ||
      DEFAULT_NUMBER_QUESTIONS[0]
    );
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const activeSoundQuestion = useMemo(() => {
    const doc = data.levelDocs[`sound_${cleanRoom}_lvl_${lvlNum}`];
    if (doc?.items && Array.isArray(doc.items) && doc.items.length > 0) {
      const first = doc.items[0];
      return {
        id: 'q1',
        number: lvlNum,
        audioUri: first.word,
        optionalImageUri: null as string | null,
        correctWord: first.word,
        distractor1: first.distractor1,
        distractor2: first.distractor2,
      };
    }
    return (
      DEFAULT_SOUND_QUESTIONS.find((q) => q.number === lvlNum) || DEFAULT_SOUND_QUESTIONS[0]
    );
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const activeStory = useMemo(() => {
    const doc = data.levelDocs[`story_${cleanRoom}_lvl_${lvlNum}`];
    const fallback =
      DEFAULT_STORY_QUESTIONS.find((s) => s.number === lvlNum) || DEFAULT_STORY_QUESTIONS[0];
    if (doc) {
      return {
        id: `story_${lvlNum}`,
        number: lvlNum,
        title: doc.title || fallback.title,
        sentences: doc.sentences || fallback.sentences,
        quizzes: doc.quizzes || fallback.quizzes,
        readingMode: (doc.readingMode === 'independent' ? 'independent' : 'ai_voice') as ReadingActivityMode,
      };
    }
    return {
      ...fallback,
      readingMode: 'ai_voice' as ReadingActivityMode,
    };
  }, [cleanRoom, data.levelDocs, lvlNum]);

  const [stage, setStage] = useState<StageType>('exercise_intro');
  const [currentSubStep, setCurrentSubStep] = useState(0);
  const [storySentenceIndex, setStorySentenceIndex] = useState(0);

  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showReward, setShowReward] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [lives, setLives] = useState(5);
  const [xpEarned, setXpEarned] = useState(0);
  const [score, setScore] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [heardTranscript, setHeardTranscript] = useState('');
  const [feedbackDetail, setFeedbackDetail] = useState('');

  // Read-aloud & synchronized audio playback state
  const [isRecording, setIsRecording] = useState(false);
  const [isCheckingVoice, setIsCheckingVoice] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [unclearVoiceMsg, setUnclearVoiceMsg] = useState<string | null>(null);
  const captureSessionRef = useRef<ReadingCaptureSession | null>(null);

  // Victory / Badge states
  const [awardedXP, setAwardedXP] = useState(0);
  const [isNewBestRun, setIsNewBestRun] = useState(false);
  const [finalRunScore, setFinalRunScore] = useState(0);
  const [pendingBadges, setPendingBadges] = useState<BadgeDetail[]>([]);
  const [claimIndex, setClaimIndex] = useState(0);
  const [showBadgeClaim, setShowBadgeClaim] = useState(false);

  // Letter matching board state
  const [connections, setConnections] = useState<Array<{ from: string; to: string; color: string }>>([]);
  const [selectedLeftNode, setSelectedLeftNode] = useState<string | null>(null);
  const [activeDragLine, setActiveDragLine] = useState<{
    fromNode: string;
    startPt: { x: number; y: number };
    endPt: { x: number; y: number };
  } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [highlightedWordIndex, setHighlightedWordIndex] = useState(-1);
  const [readAloudHighlightIndex, setReadAloudHighlightIndex] = useState(-1);

  const leftItems = useMemo(() => activePairs.map((p) => p.uppercase), [activePairs]);
  const [rightItems, setRightItems] = useState<string[]>([]);

  useEffect(() => {
    if (activePairs.length > 0) {
      setRightItems(shuffleArray(activePairs.map((p) => p.lowercase)));
    }
  }, [activePairs]);

  const picChoices = useMemo(
    () =>
      shuffleArray(
        [
          { text: activePicQuestion.correctWord, isCorrect: true },
          { text: activePicQuestion.distractor1, isCorrect: false },
          { text: activePicQuestion.distractor2, isCorrect: false },
        ].filter((c) => c.text?.trim())
      ),
    [activePicQuestion]
  );

  const wordTextChoices = useMemo(() => {
    if (!activeWordQuestion.correctMatchWord) return [];
    return shuffleArray(
      [
        { text: activeWordQuestion.correctMatchWord, isCorrect: true },
        { text: activeWordQuestion.distractorWord1, isCorrect: false },
        { text: activeWordQuestion.distractorWord2, isCorrect: false },
      ].filter((o) => o.text?.trim())
    );
  }, [activeWordQuestion]);

  const wordChoices = useMemo(
    () =>
      shuffleArray(
        [
          { uri: activeWordQuestion.correctImageUri, isCorrect: true },
          { uri: activeWordQuestion.distractor1ImageUri, isCorrect: false },
          { uri: activeWordQuestion.distractor2ImageUri, isCorrect: false },
        ].filter((c) => c.uri)
      ),
    [activeWordQuestion]
  );

  const numChoices = useMemo(
    () =>
      shuffleArray(
        [
          { text: activeNumQuestion.correctWord, isCorrect: true },
          { text: activeNumQuestion.distractor1, isCorrect: false },
          { text: activeNumQuestion.distractor2, isCorrect: false },
        ].filter((c) => c.text?.trim())
      ),
    [activeNumQuestion]
  );

  const soundChoices = useMemo(
    () =>
      shuffleArray(
        [
          { text: activeSoundQuestion.correctWord, isCorrect: true },
          { text: activeSoundQuestion.distractor1, isCorrect: false },
          { text: activeSoundQuestion.distractor2, isCorrect: false },
        ].filter((c) => c.text?.trim())
      ),
    [activeSoundQuestion]
  );

  const quiz1Choices = useMemo(() => {
    const q = activeStory.quizzes[0];
    if (!q || !('choices' in q)) return [];
    return shuffleArray(
      q.choices.map((choice, index) => ({
        text: choice,
        isCorrect: index === q.correctIndex,
      }))
    );
  }, [activeStory]);

  const quiz2Choices = useMemo(() => {
    const q = activeStory.quizzes[1];
    if (!q || !('choices' in q)) return [];
    return shuffleArray(
      q.choices.map((choice, index) => ({
        text: choice,
        isCorrect: index === q.correctIndex,
      }))
    );
  }, [activeStory]);

  const quiz3Choices = useMemo(() => {
    const q = activeStory.quizzes[2];
    if (!q || q.type !== 'vocab_match') return [];
    return shuffleArray([
      { uri: q.choice1Uri, isCorrect: q.correctIndex === 0, fallbackEmoji: '🚗' },
      { uri: q.choice2Uri, isCorrect: q.correctIndex === 1, fallbackEmoji: '🏀' },
      { uri: q.choice3Uri, isCorrect: q.correctIndex === 2, fallbackEmoji: '🍪' },
    ]);
  }, [activeStory]);

  const leftCoords = useMemo(() => {
    const coords: Record<string, { x: number; y: number }> = {};
    leftItems.forEach((item, index) => {
      coords[item] = { x: 50, y: 60 + index * 110 };
    });
    return coords;
  }, [leftItems]);

  const rightCoords = useMemo(() => {
    const coords: Record<string, { x: number; y: number }> = {};
    rightItems.forEach((item, index) => {
      coords[item] = { x: 240, y: 60 + index * 110 };
    });
    return coords;
  }, [rightItems]);

  const correctMatches = useMemo(() => {
    const map: Record<string, string> = {};
    activePairs.forEach((p) => {
      map[p.uppercase] = p.lowercase;
    });
    return map;
  }, [activePairs]);

  const lineColors = useMemo(() => {
    const colors: Record<string, string> = {};
    const palette = ['#FF6B6B', '#9B51E0', '#2F80ED', '#F59E0B', '#10B981', '#EC4899'];
    leftItems.forEach((item, index) => {
      colors[item] = palette[index % palette.length];
    });
    return colors;
  }, [leftItems]);

  useEffect(() => {
    setConnections([]);
    setActiveDragLine(null);
    setSelectedLeftNode(null);
    setIsPlayingAudio(false);
    setMicLevel(0);
    setHighlightedWordIndex(-1);
    setReadAloudHighlightIndex(-1);
    if (captureSessionRef.current) {
      captureSessionRef.current.cancel();
      captureSessionRef.current = null;
      setIsRecording(false);
      setIsCheckingVoice(false);
    }
  }, [currentSubStep, stage, storySentenceIndex]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (captureSessionRef.current) {
        captureSessionRef.current.cancel();
        captureSessionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (stage === 'exercise_intro') {
      speakText("Welcome! Let's have fun first with the Matchy-Matchy Game! Are you ready?", 0.8);
    } else if (stage === 'exercise') {
      if (currentSubStep === 0)
        speakText('Connect the big letters to the small letters! You can drag them, or tap them!', 0.8);
      if (currentSubStep === 1) speakText('Tap the word that matches the picture!', 0.8);
      if (currentSubStep === 2) speakText('Which word matches?', 0.8);
      if (currentSubStep === 3) speakText('Match the number to the correct word!', 0.8);
      if (currentSubStep === 4) speakText('Listen closely and choose the correct word!', 0.8);
    } else if (stage === 'story_intro') {
      speakText("Great job! Now let's read the story together. Are you ready to read?", 0.8);
    } else if (stage === 'story') {
      if (activeStory.readingMode === 'ai_voice') {
        speakText(
          `Let's read ${activeStory.title} together. Tap Play Audio or any word to hear it slowly!`,
          0.78
        );
      } else {
        stopSpeech();
      }
    } else if (stage === 'quiz_intro') {
      speakText("Let's check what you learned! Are you ready for the quiz?", 0.8);
    } else if (stage === 'quiz') {
      const q0 = activeStory.quizzes[0];
      const q1 = activeStory.quizzes[1];
      const q2 = activeStory.quizzes[2];
      if (currentSubStep === 0)
        speakText((q0 && 'question' in q0 && q0.question) || 'Comprehension question!', 0.8);
      if (currentSubStep === 1)
        speakText((q1 && 'question' in q1 && q1.question) || 'What happened first in our story?', 0.8);
      if (currentSubStep === 2)
        speakText((q2 && 'question' in q2 && q2.question) || 'Which picture shows the word?', 0.8);
      if (currentSubStep === 3) {
        if (activeStory.readingMode === 'independent') {
          speakText(
            'Independent Reading Challenge! Tap the red microphone and read the sentence aloud!',
            0.78
          );
        } else {
          speakText(
            'Read Aloud Challenge! Tap Play Audio to listen first, then tap the microphone and read aloud!',
            0.78
          );
        }
      }
    }
    return () => {
      stopSpeech();
      setIsPlayingAudio(false);
    };
  }, [stage, currentSubStep, storySentenceIndex, activeStory]);

  const handleAnswer = (answer: boolean, transcriptNote = '', detailNote = '') => {
    setHeardTranscript(transcriptNote);
    setFeedbackDetail(detailNote);
    if (answer) {
      const randomMsg = CONGRATS[Math.floor(Math.random() * CONGRATS.length)];
      setFeedbackMsg(randomMsg);
      setIsCorrect(true);
      setXpEarned((prev) => prev + 10);
      setScore((prev) => prev + 100);
      speakText(randomMsg, 0.85);
    } else {
      setFeedbackMsg(detailNote ? 'TRY AGAIN, YOU CAN DO IT!' : 'TRY AGAIN!');
      if (stage === 'quiz') {
        const newLives = lives - 1;
        setLives(newLives);
        setIsCorrect(false);
        speakText(detailNote ? 'Try again, you can do it!' : "Oops! Let's try again!", 0.85);
        if (newLives <= 0) setIsGameOver(true);
      } else {
        setIsCorrect(false);
        speakText(detailNote ? 'Try again, you can do it!' : "Oops! Let's try again!", 0.85);
      }
    }
  };

  const handleCompleteMatch = (leftKey: string, rightKey: string) => {
    if (correctMatches[leftKey] === rightKey) {
      if (!connections.some((c) => c.from === leftKey)) {
        const nextList = [...connections, { from: leftKey, to: rightKey, color: lineColors[leftKey] }];
        setConnections(nextList);
        setSelectedLeftNode(null);
        if (nextList.length === activePairs.length) {
          setTimeout(() => handleAnswer(true), 450);
        } else {
          speakText('Matched! Find another one!', 0.9);
        }
      }
    } else {
      handleAnswer(false);
      setSelectedLeftNode(null);
    }
  };

  const handleRightNodePress = (rightKey: string) => {
    if (selectedLeftNode) handleCompleteMatch(selectedLeftNode, rightKey);
    else speakText(rightKey, 0.85);
  };

  const handleLeftPointerDown = (
    nodeKey: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const startPt = leftCoords[nodeKey];
    setSelectedLeftNode(nodeKey);
    setActiveDragLine({ fromNode: nodeKey, startPt, endPt: startPt });
  };

  const handleLeftPointerMove = (
    nodeKey: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!activeDragLine || activeDragLine.fromNode !== nodeKey || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setActiveDragLine({
      fromNode: nodeKey,
      startPt: leftCoords[nodeKey],
      endPt: { x, y },
    });
  };

  const handleLeftPointerUp = (
    nodeKey: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!activeDragLine || activeDragLine.fromNode !== nodeKey || !boardRef.current) {
      setActiveDragLine(null);
      return;
    }
    const rect = boardRef.current.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;
    const startPt = leftCoords[nodeKey];
    const distMoved = Math.hypot(endX - startPt.x, endY - startPt.y);

    if (distMoved < 14) {
      setSelectedLeftNode(nodeKey);
      speakText(nodeKey, 0.85);
    } else {
      let matchedRightKey: string | null = null;
      Object.keys(rightCoords).forEach((key) => {
        const rPt = rightCoords[key];
        const dist = Math.hypot(endX - rPt.x, endY - rPt.y);
        if (dist < 48) matchedRightKey = key;
      });
      if (matchedRightKey) {
        handleCompleteMatch(nodeKey, matchedRightKey);
      } else {
        setSelectedLeftNode(null);
      }
    }
    setActiveDragLine(null);
  };

  const handleWordTap = (word: string, index: number) => {
    if (activeStory.readingMode === 'independent') return;
    const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()?!]/g, '');
    setIsPlayingAudio(false);
    setHighlightedWordIndex(index);
    speakSentenceWithWordSync(cleanWord, {
      rate: 0.68,
      pitch: 1.08,
      onWordIndex: (wIdx) => {
        setHighlightedWordIndex(wIdx === -1 ? -1 : index);
      },
      onEnd: () => {
        setHighlightedWordIndex(-1);
      },
    });
  };

  const handleReadFullSentence = () => {
    if (activeStory.readingMode === 'independent') return;
    const currentSentence = activeStory.sentences[storySentenceIndex];
    if (!currentSentence) return;
    if (isPlayingAudio) {
      stopSpeech();
      setIsPlayingAudio(false);
      setHighlightedWordIndex(-1);
      return;
    }
    setIsPlayingAudio(true);
    speakSentenceWithWordSync(currentSentence.text, {
      rate: 0.68,
      pitch: 1.08,
      voiceSource:
        currentSentence.voiceSource === 'teacher' &&
        currentSentence.teacherAudioUri
          ? 'teacher'
          : 'ai',
      audioUri: currentSentence.teacherAudioUri,
      onWordIndex: (idx) => setHighlightedWordIndex(idx),
      onEnd: () => {
        setHighlightedWordIndex(-1);
        setIsPlayingAudio(false);
      },
    });
  };

  const handlePlayReadAloudAudio = (sentence: string) => {
    if (activeStory.readingMode === 'independent') return;
    if (!sentence || isRecording || isCheckingVoice) return;
    if (isPlayingAudio) {
      stopSpeech();
      setIsPlayingAudio(false);
      setReadAloudHighlightIndex(-1);
      return;
    }
    setIsPlayingAudio(true);
    speakSentenceWithWordSync(sentence, {
      rate: 0.68,
      pitch: 1.08,
      voiceSource: hasProfReadAloudVoice ? 'teacher' : 'ai',
      audioUri: readAloudQuiz?.teacherAudioUri,
      onWordIndex: (idx) => setReadAloudHighlightIndex(idx),
      onEnd: () => {
        setReadAloudHighlightIndex(-1);
        setIsPlayingAudio(false);
      },
    });
  };

  const handleToggleMic = async (targetSentence: string) => {
    if (isCheckingVoice) return;

    // Strictly separate audio playback and mic recording
    stopSpeech();
    setIsPlayingAudio(false);
    setHighlightedWordIndex(-1);
    setReadAloudHighlightIndex(-1);

    if (isRecording) {
      const activeSession = captureSessionRef.current;
      captureSessionRef.current = null;
      setIsRecording(false);
      setMicLevel(0);
      setIsCheckingVoice(true);

      if (!activeSession) {
        setIsCheckingVoice(false);
        setUnclearVoiceMsg('No speech detected from microphone. Please try again!');
        return;
      }

      try {
        const evalRes = await activeSession.stopAndEvaluate(targetSentence);
        if (evalRes.status === 'correct') {
          handleAnswer(true, evalRes.transcript ? `Heard: "${evalRes.transcript}"` : '');
        } else if (evalRes.status === 'unclear') {
          setUnclearVoiceMsg(evalRes.message);
          if (activeStory.readingMode === 'ai_voice') {
            speakText('Try again! Speak slowly and clearly!', 0.78, 1.08);
          }
        } else {
          const hintDetail = evalRes.message
            .replace(/^Try again, you can do it!\s*/i, '')
            .trim();
          handleAnswer(
            false,
            evalRes.transcript ? `Heard: "${evalRes.transcript}"` : '',
            hintDetail || 'Read every word carefully and try again!'
          );
        }
      } finally {
        setIsCheckingVoice(false);
      }
      return;
    }

    const captureRes = await startReadingCapture({
      onVolumeLevel: (lvl) => setMicLevel(lvl),
    });
    if (!captureRes.ok) {
      setUnclearVoiceMsg(captureRes.message);
      return;
    }
    captureSessionRef.current = captureRes.session;
    setIsRecording(true);
  };

  const handleVictorySave = () => {
    const computedScore = score + lives * 50;
    setFinalRunScore(computedScore);
    const res = recordLevelCompletion({
      levelId: lvlNum,
      score,
      xpEarned,
      lives,
    });
    setAwardedXP(res.awardedXP);
    setIsNewBestRun(res.isNewBest);
    setPendingBadges(res.newlyUnlockedBadges);
    setClaimIndex(0);
    setShowReward(true);
  };

  const handleNext = () => {
    setIsCorrect(null);
    setHeardTranscript('');
    setFeedbackDetail('');
    if (stage === 'exercise') {
      if (currentSubStep < 4) setCurrentSubStep((s) => s + 1);
      else setStage('story_intro');
    } else if (stage === 'quiz') {
      if (currentSubStep < 3) setCurrentSubStep((s) => s + 1);
      else handleVictorySave();
    }
  };

  const handleRewardContinue = () => {
    setShowReward(false);
    if (pendingBadges.length > 0) {
      setShowBadgeClaim(true);
    } else {
      navigation.goBack();
    }
  };

  const handleClaimCurrentBadge = () => {
    const badge = pendingBadges[claimIndex];
    if (badge && currentUser?.docId) {
      claimBadge(currentUser.docId, badge.id);
    }
    if (claimIndex + 1 < pendingBadges.length) {
      setClaimIndex((i) => i + 1);
    } else {
      setShowBadgeClaim(false);
      navigation.goBack();
    }
  };

  const progressWidth =
    stage === 'exercise'
      ? `${((currentSubStep + 1) / 10) * 100}%`
      : stage === 'story'
        ? '50%'
        : stage === 'quiz'
          ? `${((currentSubStep + 6) / 10) * 100}%`
          : '100%';

  const readAloudQuiz =
    activeStory.quizzes[3]?.type === 'read_aloud' ? activeStory.quizzes[3] : null;
  const hasProfReadAloudVoice =
    readAloudQuiz?.voiceSource === 'teacher' &&
    Boolean(readAloudQuiz?.teacherAudioUri);
  const targetReadAloud =
    readAloudQuiz?.targetSentence ||
    activeStory.sentences[0]?.text ||
    '';

  const boardHeight = Math.max(360, activePairs.length * 110 + 20);

  return (
    <div
      className="rc-screen"
      style={{ backgroundColor: '#EBF5FF', position: 'relative', overflow: 'hidden' }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '14px 20px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #D0E1FD',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          zIndex: 10,
        }}
      >
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setIsPlayingAudio(false);
            if (captureSessionRef.current) {
              captureSessionRef.current.cancel();
              captureSessionRef.current = null;
            }
            navigation.goBack();
          }}
          aria-label="Close lesson"
        >
          <X size={28} color="#B0BEC5" />
        </button>

        <div
          style={{
            flex: 1,
            height: 16,
            backgroundColor: '#F0F0F0',
            borderRadius: 10,
            margin: '0 15px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: progressWidth,
              backgroundColor: '#78C800',
              borderRadius: 10,
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        {stage === 'quiz' ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#FFF1F0',
              padding: '5px 10px',
              borderRadius: 15,
              gap: 5,
            }}
          >
            <Heart size={20} color="#FF5252" fill="#FF5252" />
            <span style={{ fontWeight: 900, color: '#FF5252', fontSize: 16 }}>{lives}</span>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#E6F2FF',
              padding: '5px 10px',
              borderRadius: 15,
              border: '1.5px solid #D0E1FD',
            }}
          >
            <GraduationCap size={18} color="#1E62D0" />
            <span style={{ fontSize: 13, fontWeight: 900, color: '#1E62D0' }}>Practice</span>
          </div>
        )}
      </div>

      {/* Decorative Background */}
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
      >
        <span style={{ position: 'absolute', top: '15%', left: '8%', color: '#FF6B6B', fontSize: 34, fontWeight: 900, opacity: 0.12 }}>A</span>
        <span style={{ position: 'absolute', top: '18%', right: '12%', color: '#4D96FF', fontSize: 34, fontWeight: 900, opacity: 0.12 }}>B</span>
        <span style={{ position: 'absolute', top: '48%', left: '6%', color: '#6BCB77', fontSize: 34, fontWeight: 900, opacity: 0.12 }}>C</span>
        <span style={{ position: 'absolute', bottom: '24%', left: '12%', color: '#4D96FF', fontSize: 34, fontWeight: 900, opacity: 0.12 }}>1</span>
        <span style={{ position: 'absolute', bottom: '20%', right: '12%', color: '#FF6B6B', fontSize: 34, fontWeight: 900, opacity: 0.12 }}>2</span>
      </div>

      {/* Main Content Stage */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 20,
          zIndex: 5,
        }}
      >
        {/* Intro Screens */}
        {(stage === 'exercise_intro' || stage === 'story_intro' || stage === 'quiz_intro') && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 35,
              padding: 30,
              textAlign: 'center',
              border: '2px solid #D0E1FD',
              borderBottom: '8px solid #B5D3F7',
              boxShadow: '0 6px 18px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: '#F8F9FA',
                border: '2px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
                color: '#1E62D0',
              }}
            >
              {stage === 'exercise_intro' && <Gamepad2 size={74} />}
              {stage === 'story_intro' && <BookOpen size={74} />}
              {stage === 'quiz_intro' && <CheckCircle2 size={74} />}
            </div>

            <h2
              style={{
                fontSize: 27,
                fontWeight: 900,
                color: '#1E62D0',
                margin: '0 0 12px',
                lineHeight: '34px',
              }}
            >
              {stage === 'exercise_intro'
                ? "Welcome! Let's have fun first with Matchy-Matchy Game!"
                : stage === 'story_intro'
                  ? "Great job! Now let's read the story together."
                  : "Let's check what you learned! Are you ready for the quiz?"}
            </h2>

            <p
              style={{
                fontSize: 17,
                fontWeight: 700,
                color: '#718096',
                lineHeight: '24px',
                margin: '0 0 28px',
              }}
            >
              {stage === 'exercise_intro'
                ? "Play games to warm up your brain! There are no penalties here, so let's have fun!"
                : stage === 'story_intro'
                  ? `We are going to read '${activeStory.title}'. You can click words to learn their sounds!`
                  : 'This is the main challenge where your hearts count. Read carefully!'}
            </p>

            <button
              type="button"
              onClick={() => {
                if (stage === 'exercise_intro') {
                  setStage('exercise');
                  setCurrentSubStep(0);
                } else if (stage === 'story_intro') {
                  setStage('story');
                  setStorySentenceIndex(0);
                } else {
                  setStage('quiz');
                  setCurrentSubStep(0);
                }
              }}
              style={{
                width: '90%',
                height: 60,
                borderRadius: 30,
                backgroundColor: '#E04A4A',
                display: 'flex',
                alignItems: 'flex-start',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: 54,
                  borderRadius: 30,
                  backgroundColor: '#FF6B6B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  color: '#FFFFFF',
                  fontSize: 19,
                  fontWeight: 900,
                }}
              >
                <span>
                  {stage === 'exercise_intro'
                    ? 'Are you ready?'
                    : stage === 'story_intro'
                      ? 'Are you ready to read?'
                      : 'Start Quiz!'}
                </span>
                <ArrowRight size={22} />
              </div>
            </button>
          </div>
        )}

        {/* Stage 2: Exercise (Matchy-Matchy) */}
        {stage === 'exercise' && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              border: '2px solid #D0E1FD',
              borderBottom: '6px solid #B5D3F7',
              boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {currentSubStep === 0 && (
              <>
                <h2
                  style={{
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#1E62D0',
                    textAlign: 'center',
                    margin: '0 0 6px',
                  }}
                >
                  Draw lines to match the letters!
                </h2>
                <p style={{ fontSize: 12, color: '#78909C', fontWeight: 700, margin: '0 0 10px' }}>
                  Drag from a big letter or tap a pair to connect!
                </p>

                <div
                  ref={boardRef}
                  style={{
                    width: 290,
                    height: boardHeight,
                    position: 'relative',
                    backgroundColor: '#FFFFFF',
                    touchAction: 'none',
                    userSelect: 'none',
                  }}
                >
                  <svg
                    width={290}
                    height={boardHeight}
                    style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }}
                  >
                    {connections.map((c, i) => {
                      const p1 = leftCoords[c.from];
                      const p2 = rightCoords[c.to];
                      if (!p1 || !p2) return null;
                      return (
                        <line
                          key={`line-${i}`}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke={c.color}
                          strokeWidth={8}
                          strokeLinecap="round"
                        />
                      );
                    })}
                    {activeDragLine && (
                      <line
                        x1={activeDragLine.startPt.x}
                        y1={activeDragLine.startPt.y}
                        x2={activeDragLine.endPt.x}
                        y2={activeDragLine.endPt.y}
                        stroke={lineColors[activeDragLine.fromNode]}
                        strokeWidth={8}
                        strokeLinecap="round"
                      />
                    )}
                  </svg>

                  {leftItems.map((item, index) => {
                    const isSelected = selectedLeftNode === item;
                    const isConnected = connections.some((c) => c.from === item);
                    return (
                      <div
                        key={`left-${item}-${index}`}
                        onPointerDown={(e) => handleLeftPointerDown(item, e)}
                        onPointerMove={(e) => handleLeftPointerMove(item, e)}
                        onPointerUp={(e) => handleLeftPointerUp(item, e)}
                        style={{
                          position: 'absolute',
                          left: 10,
                          top: 20 + index * 110,
                          width: 80,
                          height: 80,
                          borderRadius: 40,
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: isSelected
                            ? '4px solid #FFD93D'
                            : `3px solid ${isConnected ? lineColors[item] : '#E2E8F0'}`,
                          boxShadow: '0 4px 10px rgba(0,0,0,0.08)',
                          cursor: 'grab',
                          zIndex: 3,
                        }}
                      >
                        <span style={{ fontSize: 32, fontWeight: 900, color: lineColors[item] }}>
                          {item}
                        </span>
                      </div>
                    );
                  })}

                  {rightItems.map((item, index) => {
                    const isConnected = connections.some((c) => c.to === item);
                    const matchingLeft = leftItems.find((l) => correctMatches[l] === item);
                    const borderColor =
                      isConnected && matchingLeft ? lineColors[matchingLeft] : '#E2E8F0';
                    const textColor = matchingLeft ? lineColors[matchingLeft] : '#37474F';
                    return (
                      <button
                        key={`right-${item}-${index}`}
                        type="button"
                        onClick={() => handleRightNodePress(item)}
                        style={{
                          position: 'absolute',
                          right: 10,
                          top: 20 + index * 110,
                          width: 80,
                          height: 80,
                          borderRadius: 40,
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: `3px solid ${borderColor}`,
                          boxShadow: '0 4px 10px rgba(0,0,0,0.08)',
                          zIndex: 3,
                        }}
                      >
                        <span style={{ fontSize: 32, fontWeight: 900, color: textColor }}>
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {currentSubStep === 1 && (
              <>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#1E62D0', margin: '0 0 20px' }}>
                  Picture Matching
                </h2>
                <div
                  style={{
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    backgroundColor: '#F8F9FA',
                    border: '3px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 24,
                    overflow: 'hidden',
                  }}
                >
                  {activePicQuestion.imageUri ? (
                    <img
                      src={activePicQuestion.imageUri}
                      alt={activePicQuestion.correctWord}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ fontSize: 72 }}>{activePicQuestion.emoji || '🍎'}</span>
                  )}
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {picChoices.map((opt, idx) => (
                    <button
                      key={`pic-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        width: '100%',
                        height: 58,
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        fontSize: 20,
                        fontWeight: 900,
                        color: '#4A5568',
                      }}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </>
            )}

            {currentSubStep === 2 && (
              <>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#1E62D0', margin: '0 0 20px' }}>
                  Word Matching
                </h2>
                <div
                  style={{
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    backgroundColor: '#F8F9FA',
                    border: '3px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 24,
                    padding: 10,
                  }}
                >
                  <span style={{ fontSize: 38, fontWeight: 900, color: '#1E62D0' }}>
                    {activeWordQuestion.targetWord || 'WORD'}
                  </span>
                </div>
                {wordTextChoices.length > 0 ? (
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {wordTextChoices.map((opt, idx) => (
                      <button
                        key={`word-txt-${idx}`}
                        type="button"
                        onClick={() => handleAnswer(opt.isCorrect)}
                        style={{
                          width: '100%',
                          height: 58,
                          borderRadius: 20,
                          backgroundColor: '#FFFFFF',
                          border: '2px solid #D0E1FD',
                          borderBottom: '5px solid #B5D3F7',
                          fontSize: 20,
                          fontWeight: 900,
                          color: '#4A5568',
                        }}
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 10 }}>
                    {wordChoices.map((opt, idx) => (
                      <button
                        key={`word-${idx}`}
                        type="button"
                        onClick={() => handleAnswer(opt.isCorrect)}
                        style={{
                          flex: 1,
                          height: 82,
                          borderRadius: 20,
                          backgroundColor: '#FFFFFF',
                          border: '2px solid #D0E1FD',
                          borderBottom: '5px solid #B5D3F7',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {opt.uri ? (
                          <img
                            src={opt.uri}
                            alt="Choice"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <ImageIcon size={36} color="#1E62D0" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {currentSubStep === 3 && (
              <>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#1E62D0', margin: '0 0 20px' }}>
                  Number Matching
                </h2>
                <div
                  style={{
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    backgroundColor: '#F8F9FA',
                    border: '3px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 24,
                  }}
                >
                  <span style={{ fontSize: 52, fontWeight: 900, color: '#1E62D0' }}>
                    {activeNumQuestion.targetNumber || '?'}
                  </span>
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {numChoices.map((opt, idx) => (
                    <button
                      key={`num-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        width: '100%',
                        height: 58,
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        fontSize: 20,
                        fontWeight: 900,
                        color: '#4A5568',
                      }}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </>
            )}

            {currentSubStep === 4 && (
              <>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#1E62D0', margin: '0 0 20px' }}>
                  Phonics Sound Matching
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 22 }}>
                  <button
                    type="button"
                    onClick={() => speakText(activeSoundQuestion.audioUri, 0.8)}
                    aria-label="Play word sound"
                    style={{
                      width: 90,
                      height: 90,
                      borderRadius: 45,
                      backgroundColor: '#4D96FF',
                      borderBottom: '5px solid #1E62D0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                    }}
                  >
                    <Volume2 size={46} />
                  </button>
                  {activeSoundQuestion.optionalImageUri && (
                    <div
                      style={{
                        width: 90,
                        height: 90,
                        borderRadius: 16,
                        border: '2px solid #D0E1FD',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={activeSoundQuestion.optionalImageUri}
                        alt="Hint"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {soundChoices.map((opt, idx) => (
                    <button
                      key={`sound-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        width: '100%',
                        height: 58,
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        fontSize: 20,
                        fontWeight: 900,
                        color: '#4A5568',
                      }}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Stage 4: Story Reading */}
        {stage === 'story' && activeStory.sentences[storySentenceIndex] && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2
              style={{
                fontSize: 26,
                fontWeight: 900,
                color: '#1E62D0',
                textAlign: 'center',
                margin: '0 0 12px',
              }}
            >
              "{activeStory.title}"
            </h2>

            <div
              style={{
                width: '100%',
                backgroundColor: '#FFFFFF',
                padding: 22,
                borderRadius: 24,
                border: '2px solid #D0E1FD',
                marginBottom: 18,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 20,
              }}
            >
              {activeStory.sentences[storySentenceIndex].illustrationUri ? (
                <img
                  src={activeStory.sentences[storySentenceIndex].illustrationUri!}
                  alt="Story illustration"
                  style={{ width: '100%', height: 150, borderRadius: 16, objectFit: 'cover' }}
                />
              ) : (
                <div style={{ fontSize: 64 }}>🐶 🏀</div>
              )}
            </div>

            <div
              style={{
                width: '100%',
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                padding: 18,
                border: '2px solid #D0E1FD',
                marginBottom: 14,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {activeStory.sentences[storySentenceIndex].text
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map((word, idx) => {
                  const isActiveWord = highlightedWordIndex === idx;
                  return (
                    <button
                      key={`sw-${storySentenceIndex}-${idx}`}
                      type="button"
                      disabled={activeStory.readingMode === 'independent'}
                      className={`rc-word-token ${isActiveWord ? 'rc-word-active' : ''}`}
                      onClick={() => handleWordTap(word, idx)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 14,
                        backgroundColor: isActiveWord ? '#FFD93D' : '#F8F9FA',
                        border: `2px solid ${isActiveWord ? '#F59E0B' : '#E2E8F0'}`,
                        fontSize: 20,
                        fontWeight: 800,
                        color: isActiveWord ? '#1A202C' : '#2D3748',
                        cursor: activeStory.readingMode === 'independent' ? 'default' : 'pointer',
                      }}
                    >
                      {word}
                    </button>
                  );
                })}
            </div>

            {activeStory.readingMode === 'ai_voice' ? (
              <>
                <p style={{ fontSize: 14, color: '#718096', fontWeight: 700, textAlign: 'center', margin: '0 0 14px' }}>
                  {activeStory.sentences[storySentenceIndex].voiceSource === 'teacher' &&
                  activeStory.sentences[storySentenceIndex].teacherAudioUri
                    ? 'Tap Play Prof Voice to listen, or tap any word!'
                    : 'Tap Play Audio to listen slowly, or tap any word!'}
                </p>

                <button
                  type="button"
                  onClick={handleReadFullSentence}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: isPlayingAudio ? '#F59E0B' : '#1E62D0',
                    padding: '12px 26px',
                    borderRadius: 20,
                    borderBottom: `4px solid ${isPlayingAudio ? '#D97706' : '#124190'}`,
                    color: '#FFFFFF',
                    fontSize: 16,
                    fontWeight: 900,
                    marginBottom: 22,
                  }}
                >
                  {isPlayingAudio ? <Square size={18} fill="#FFFFFF" /> : <PlayCircle size={22} />}
                  <span>
                    {isPlayingAudio
                      ? 'Stop Audio'
                      : activeStory.sentences[storySentenceIndex].voiceSource === 'teacher' &&
                          activeStory.sentences[storySentenceIndex].teacherAudioUri
                        ? 'Play Prof Voice'
                        : 'Play Audio'}
                  </span>
                </button>
              </>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: '#EEF2FF',
                  border: '1.5px solid #C7D2FE',
                  padding: '10px 18px',
                  borderRadius: 16,
                  marginBottom: 22,
                  color: '#3730A3',
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                <Mic size={16} />
                <span>Independent Reading: Read this sentence aloud on your own!</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
              }}
            >
              {storySentenceIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => setStorySentenceIndex((i) => i - 1)}
                  style={{
                    width: 60,
                    height: 50,
                    borderRadius: 16,
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #D0E1FD',
                    borderBottom: '4px solid #B5D3F7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#1E62D0',
                  }}
                >
                  <ArrowLeft size={22} />
                </button>
              ) : (
                <div style={{ width: 60 }} />
              )}

              {storySentenceIndex < activeStory.sentences.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStorySentenceIndex((i) => i + 1)}
                  style={{
                    width: 60,
                    height: 50,
                    borderRadius: 16,
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #D0E1FD',
                    borderBottom: '4px solid #B5D3F7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#1E62D0',
                  }}
                >
                  <ArrowRight size={22} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStage('quiz_intro')}
                  style={{
                    backgroundColor: '#FF6B6B',
                    padding: '12px 24px',
                    borderRadius: 16,
                    borderBottom: '4px solid #E04A4A',
                    color: '#FFFFFF',
                    fontSize: 18,
                    fontWeight: 900,
                  }}
                >
                  Done Reading!
                </button>
              )}
            </div>
          </div>
        )}

        {/* Stage 6: Quiz */}
        {stage === 'quiz' && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              border: '2px solid #D0E1FD',
              borderBottom: '6px solid #B5D3F7',
              boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {currentSubStep === 0 && (
              <>
                <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1E62D0', textAlign: 'center', margin: '0 0 18px' }}>
                  {(activeStory.quizzes[0] && 'question' in activeStory.quizzes[0] && activeStory.quizzes[0].question) ||
                    'Comprehension Question'}
                </h2>
                <div
                  style={{
                    width: 130,
                    height: 130,
                    borderRadius: 65,
                    backgroundColor: '#F8F9FA',
                    border: '3px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 20,
                    fontSize: 64,
                  }}
                >
                  🏀
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {quiz1Choices.map((opt, idx) => (
                    <button
                      key={`q1-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        width: '100%',
                        height: 58,
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        fontSize: 19,
                        fontWeight: 900,
                        color: '#4A5568',
                      }}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </>
            )}

            {currentSubStep === 1 && (
              <>
                <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1E62D0', textAlign: 'center', margin: '0 0 20px' }}>
                  {(activeStory.quizzes[1] && 'question' in activeStory.quizzes[1] && activeStory.quizzes[1].question) ||
                    'What happened first?'}
                </h2>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {quiz2Choices.map((opt, idx) => (
                    <button
                      key={`q2-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        width: '100%',
                        minHeight: 58,
                        padding: '10px 14px',
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        fontSize: 18,
                        fontWeight: 900,
                        color: '#4A5568',
                      }}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              </>
            )}

            {currentSubStep === 2 && (
              <>
                <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1E62D0', textAlign: 'center', margin: '0 0 20px' }}>
                  {(activeStory.quizzes[2] && 'question' in activeStory.quizzes[2] && activeStory.quizzes[2].question) ||
                    'Which picture shows?'}
                </h2>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 10 }}>
                  {quiz3Choices.map((opt, idx) => (
                    <button
                      key={`q3-${idx}`}
                      type="button"
                      onClick={() => handleAnswer(opt.isCorrect)}
                      style={{
                        flex: 1,
                        height: 84,
                        borderRadius: 20,
                        backgroundColor: '#FFFFFF',
                        border: '2px solid #D0E1FD',
                        borderBottom: '5px solid #B5D3F7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        fontSize: 40,
                      }}
                    >
                      {opt.uri ? (
                        <img
                          src={opt.uri}
                          alt="Option"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span>{opt.fallbackEmoji}</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}

            {currentSubStep === 3 && (
              <>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 12px',
                    borderRadius: 12,
                    backgroundColor:
                      activeStory.readingMode === 'independent' ? '#EEF2FF' : '#E6F2FF',
                    color:
                      activeStory.readingMode === 'independent' ? '#3730A3' : '#1E62D0',
                    fontSize: 11,
                    fontWeight: 900,
                    marginBottom: 8,
                  }}
                >
                  {activeStory.readingMode === 'independent' ? (
                    <Mic size={13} />
                  ) : (
                    <Volume2 size={13} />
                  )}
                  <span>
                    {activeStory.readingMode === 'independent'
                      ? 'Student Independent Reading'
                      : hasProfReadAloudVoice
                        ? 'Prof Voice Reading'
                        : 'AI Voice Reading'}
                  </span>
                </div>

                <h2 style={{ fontSize: 22, fontWeight: 900, color: '#1E62D0', textAlign: 'center', margin: '0 0 8px' }}>
                  Challenge: Read Aloud!
                </h2>
                <p style={{ fontSize: 13, color: '#64748B', fontWeight: 700, textAlign: 'center', margin: '0 0 14px' }}>
                  {activeStory.readingMode === 'independent'
                    ? 'Tap the Microphone and read the sentence on your own!'
                    : hasProfReadAloudVoice
                      ? "Listen to your teacher's voice first, then tap the Microphone and read aloud!"
                      : 'Listen with Play Audio first, then tap the Microphone and read aloud!'}
                </p>

                <div
                  style={{
                    backgroundColor: '#F8FAFC',
                    padding: '18px 16px',
                    borderRadius: 20,
                    marginBottom: 20,
                    border: '2px solid #E2E8F0',
                    width: '100%',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {targetReadAloud
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((word, idx) => {
                      const isActiveWord =
                        activeStory.readingMode === 'ai_voice' &&
                        readAloudHighlightIndex === idx;
                      return (
                        <span
                          key={`ra-${idx}`}
                          className={`rc-word-token ${isActiveWord ? 'rc-word-active' : ''}`}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 14,
                            backgroundColor: isActiveWord ? '#FFD93D' : '#FFFFFF',
                            border: `2px solid ${isActiveWord ? '#F59E0B' : '#CBD5E1'}`,
                            fontSize: 22,
                            fontWeight: 900,
                            color: isActiveWord ? '#1A202C' : '#1E62D0',
                          }}
                        >
                          {word}
                        </span>
                      );
                    })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 18,
                    marginBottom: 14,
                    width: '100%',
                  }}
                >
                  {activeStory.readingMode === 'ai_voice' && (
                    <button
                      type="button"
                      disabled={isRecording || isCheckingVoice}
                      onClick={() => handlePlayReadAloudAudio(targetReadAloud)}
                      aria-label={isPlayingAudio ? 'Stop audio playback' : 'Play audio'}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        height: 62,
                        padding: '0 22px',
                        borderRadius: 22,
                        backgroundColor: isPlayingAudio ? '#F59E0B' : '#1E62D0',
                        borderBottom: `5px solid ${isPlayingAudio ? '#D97706' : '#124190'}`,
                        color: '#FFFFFF',
                        fontSize: 16,
                        fontWeight: 900,
                        opacity: isRecording || isCheckingVoice ? 0.45 : 1,
                      }}
                    >
                      {isPlayingAudio ? <Square size={20} fill="#FFFFFF" /> : <Volume2 size={24} />}
                      <span>
                        {isPlayingAudio
                          ? 'Stop Audio'
                          : hasProfReadAloudVoice
                            ? 'Play Prof Voice'
                            : 'Play Audio'}
                      </span>
                    </button>
                  )}

                  {isCheckingVoice ? (
                    <div
                      aria-label="Evaluating your reading"
                      style={{
                        width: 82,
                        height: 82,
                        borderRadius: 41,
                        backgroundColor: '#1E62D0',
                        borderBottom: '5px solid #124190',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 22,
                      }}
                    >
                      ...
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleToggleMic(targetReadAloud)}
                      aria-label={isRecording ? 'Stop recording' : 'Start microphone'}
                      className={isRecording ? 'rc-mic-pulse' : undefined}
                      style={{
                        width: 82,
                        height: 82,
                        borderRadius: 41,
                        backgroundColor: isRecording ? '#4CAF50' : '#FF6B6B',
                        borderBottom: `5px solid ${isRecording ? '#2E7D32' : '#E04A4A'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                      }}
                    >
                      {isRecording ? <Square size={32} fill="#FFFFFF" /> : <Mic size={36} />}
                    </button>
                  )}
                </div>

                {isRecording && (
                  <div
                    aria-label="Microphone volume meter"
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      gap: 5,
                      height: 22,
                      marginBottom: 8,
                    }}
                  >
                    {[0.18, 0.35, 0.55, 0.35, 0.18].map((threshold, barIdx) => {
                      const active = micLevel >= threshold;
                      const height = active ? 10 + Math.round(micLevel * 12) : 6;
                      return (
                        <div
                          key={barIdx}
                          style={{
                            width: 6,
                            height: Math.min(22, height),
                            borderRadius: 4,
                            backgroundColor: active ? '#4CAF50' : '#CBD5E1',
                            transition: 'height 0.08s ease, background-color 0.08s ease',
                          }}
                        />
                      );
                    })}
                  </div>
                )}

                <p style={{ fontSize: 14, color: '#718096', fontWeight: 700, textAlign: 'center', margin: '0 0 6px' }}>
                  {isCheckingVoice
                    ? 'Checking your reading...'
                    : isRecording
                      ? 'Listening... Tap the green button when you finish reading!'
                      : isPlayingAudio
                        ? 'Listen carefully to each highlighted word!'
                        : 'Tap the red microphone and read the sentence aloud!'}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      <AppModal visible={isCorrect !== null}>
        <div
          style={{
            backgroundColor: isCorrect ? '#78C800' : '#FF5252',
            padding: 30,
            borderRadius: 35,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 900 }}>
            {isCorrect ? feedbackMsg : feedbackMsg || 'TRY AGAIN!'}
          </div>
          {heardTranscript && (
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6 }}>{heardTranscript}</div>
          )}
          {!isCorrect && feedbackDetail && (
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 8 }}>{feedbackDetail}</div>
          )}
          {isCorrect && (
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>+10 XP ✨</div>
          )}
          <button
            type="button"
            onClick={() => {
              if (isCorrect) handleNext();
              else {
                setIsCorrect(null);
                setHeardTranscript('');
                setFeedbackDetail('');
              }
            }}
            style={{
              backgroundColor: '#FFFFFF',
              color: isCorrect ? '#78C800' : '#FF5252',
              padding: '14px 44px',
              borderRadius: 25,
              marginTop: 22,
              fontWeight: 900,
              fontSize: 14,
            }}
          >
            {isCorrect ? 'CONTINUE' : 'TRY AGAIN'}
          </button>
        </div>
      </AppModal>

      {/* Unclear Audio Modal */}
      <AppModal visible={unclearVoiceMsg !== null} onClose={() => setUnclearVoiceMsg(null)}>
        <div
          style={{
            backgroundColor: '#FFA000',
            padding: 30,
            borderRadius: 35,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <MicOff size={46} style={{ margin: '0 auto 8px' }} />
          <div style={{ fontSize: 28, fontWeight: 900 }}>TRY AGAIN!</div>
          <p style={{ fontSize: 14, fontWeight: 700, margin: '8px 0 0' }}>{unclearVoiceMsg}</p>
          <button
            type="button"
            onClick={() => setUnclearVoiceMsg(null)}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#FFA000',
              padding: '14px 40px',
              borderRadius: 25,
              marginTop: 22,
              fontWeight: 900,
            }}
          >
            TRY AGAIN
          </button>
        </div>
      </AppModal>

      {/* Game Over Modal */}
      <AppModal visible={isGameOver} darkBackdrop>
        <div
          style={{
            backgroundColor: '#FF5252',
            borderRadius: 42,
            padding: 30,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <HeartCrack size={72} style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 32, fontWeight: 900, marginTop: 10 }}>YOU LOSE!</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 10 }}>
            YOU USED ALL OF YOUR LIVES.
          </div>
          <button
            type="button"
            onClick={() => {
              setLives(5);
              setIsGameOver(false);
              setIsCorrect(null);
              setHeardTranscript('');
              setFeedbackDetail('');
              setStage('exercise_intro');
              setCurrentSubStep(0);
            }}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#FF5252',
              padding: '14px 40px',
              borderRadius: 25,
              marginTop: 24,
              fontWeight: 900,
              fontSize: 16,
            }}
          >
            TRY AGAIN
          </button>
          <div>
            <button
              type="button"
              onClick={() => navigation.goBack()}
              style={{ color: '#FFFFFF', marginTop: 18, fontWeight: 800, fontSize: 14 }}
            >
              EXIT
            </button>
          </div>
        </div>
      </AppModal>

      {/* Level Complete Modal */}
      <AppModal visible={showReward} darkBackdrop>
        <div
          style={{
            background: 'linear-gradient(135deg, #FFD700 0%, #FFA000 100%)',
            borderRadius: 42,
            padding: 30,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <PartyPopper size={56} style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 30, fontWeight: 900, marginTop: 10 }}>
            LEVEL {lvlNum} CLEAR!
          </div>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFDE7', marginTop: 6 }}>
            {isNewBestRun
              ? '✨ NEW PERSONAL BEST! ✨'
              : 'Beat your high score next time for bonus XP!'}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              margin: '20px 0',
              backgroundColor: 'rgba(255,255,255,0.2)',
              padding: 15,
              borderRadius: 20,
            }}
          >
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>SCORE</div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>{finalRunScore}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>XP EARNED</div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>+{awardedXP}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>LIVES USED</div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>{5 - lives}</div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: 20,
              borderRadius: 30,
              color: '#455A64',
            }}
          >
            <Trophy size={48} color="#FFA000" style={{ margin: '0 auto' }} />
            <div style={{ fontWeight: 900, marginTop: 10, fontSize: 16 }}>
              {pendingBadges.length > 0
                ? `${pendingBadges.length} New Badge${pendingBadges.length > 1 ? 's' : ''} Unlocked!`
                : `Level ${lvlNum} Practice Complete!`}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRewardContinue}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#FFA000',
              padding: '15px 40px',
              borderRadius: 25,
              marginTop: 22,
              fontWeight: 900,
              fontSize: 17,
            }}
          >
            {pendingBadges.length > 0 ? 'CLAIM BADGE!' : 'FINISH'}
          </button>
        </div>
      </AppModal>

      {/* Badge Claim Modal */}
      <AppModal visible={showBadgeClaim} darkBackdrop>
        {pendingBadges[claimIndex] && (
          <div
            style={{
              background: 'linear-gradient(135deg, #4FC3F7 0%, #1E88E5 100%)',
              borderRadius: 42,
              padding: 30,
              textAlign: 'center',
              color: '#FFFFFF',
            }}
          >
            <div style={{ color: '#FFF59D', fontSize: 13, fontWeight: 900, letterSpacing: 1.5 }}>
              🎉 CONGRATULATIONS! 🎉
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, marginTop: 6 }}>
              You Earned a New Badge!
            </div>

            <div
              className="rc-badge-pop"
              style={{
                margin: '24px auto',
                width: 130,
                height: 130,
                borderRadius: 65,
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '5px solid #FFD54F',
                boxShadow: '0 10px 24px rgba(0,0,0,0.2)',
              }}
            >
              {renderBadgeIcon(
                pendingBadges[claimIndex].icon,
                64,
                pendingBadges[claimIndex].color
              )}
            </div>

            <div style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 28 }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#1E62D0' }}>
                {pendingBadges[claimIndex].title}
              </div>
              <div style={{ color: '#607D8B', fontWeight: 700, marginTop: 6, fontSize: 13 }}>
                {pendingBadges[claimIndex].desc}
              </div>
            </div>

            <button
              type="button"
              onClick={handleClaimCurrentBadge}
              style={{
                backgroundColor: '#FFD54F',
                color: '#37474F',
                padding: '15px 34px',
                borderRadius: 25,
                marginTop: 22,
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              {claimIndex + 1 < pendingBadges.length
                ? 'CLAIM & NEXT BADGE'
                : 'CLAIM YOUR BADGE!'}
            </button>
          </div>
        )}
      </AppModal>
    </div>
  );
};

export default LessonScreen;

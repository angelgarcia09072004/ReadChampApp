import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  Dimensions, Modal, StatusBar, Platform, ScrollView, Animated,
  PanResponder, Image, ActivityIndicator, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import {
  useAudioRecorder,
  useAudioRecorderState,
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import { doc, getDoc, updateDoc, addDoc, collection, arrayUnion } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';

// Use 'http://10.0.2.2:8000/api' for Android Emulator (Pixel 6)
// Use 'http://192.168.8.41:8000/api' for a physical phone on the same Wi-Fi
// Use 'https://your-live-domain.com/api' when building the final APK
const LARAVEL_API_URL = 'http://10.0.2.2:8000/api';

const { width } = Dimensions.get('window');

const CONGRATS = ["AWESOME!", "GREAT JOB!", "VERY GOOD!", "PERFECT!", "FANTASTIC!"];

const getBadgeDetails = (badgeId) => {
  if (badgeId === 'streak_first_game') {
    return { id: badgeId, title: 'First Adventure!', desc: 'Completed your very first reading game!', icon: 'rocket-launch', color: '#4FC3F7' };
  }
  if (badgeId === 'streak_3_days') {
    return { id: badgeId, title: '3-Day Flame!', desc: 'Played 3 days in a row!', icon: 'fire', color: '#FF7043' };
  }
  if (badgeId === 'streak_7_days') {
    return { id: badgeId, title: 'Weekly Champ!', desc: 'Maintained a 7-day learning streak!', icon: 'crown', color: '#AB47BC' };
  }
  const expMatch = badgeId.match(/^lvl_(\d+)_explorer$/);
  if (expMatch) {
    return { id: badgeId, title: `Level ${expMatch[1]} Explorer`, desc: `Completed Level ${expMatch[1]}!`, icon: 'compass', color: '#66BB6A' };
  }
  const starMatch = badgeId.match(/^lvl_(\d+)_superstar$/);
  if (starMatch) {
    return { id: badgeId, title: `Level ${starMatch[1]} Superstar`, desc: `Finished Level ${starMatch[1]} with all 5 hearts!`, icon: 'star-circle', color: '#FFA000' };
  }
  return { id: badgeId, title: badgeId, desc: 'Awesome achievement!', icon: 'trophy-variant', color: '#FFA000' };
};

const DEFAULT_LETTER_QUESTIONS = [
  {
    id: 'q1',
    number: 1,
    pairCount: 3,
    pairs: [
      { pairId: 'p1', uppercase: 'A', lowercase: 'a' },
      { pairId: 'p2', uppercase: 'B', lowercase: 'b' },
      { pairId: 'p3', uppercase: 'C', lowercase: 'c' },
    ],
  },
  {
    id: 'q2',
    number: 2,
    pairCount: 3,
    pairs: [
      { pairId: 'p1', uppercase: 'S', lowercase: 's' },
      { pairId: 'p2', uppercase: 'M', lowercase: 'm' },
      { pairId: 'p3', uppercase: 'T', lowercase: 't' },
    ],
  }
];

const DEFAULT_PICTURE_QUESTIONS = Array.from({ length: 10 }, (_, i) => {
  const num = i + 1;
  if (num === 1) {
    return {
      id: `q${num}`,
      number: num,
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
      imageUri: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=300',
      correctWord: 'Banana',
      distractor1: 'Apple',
      distractor2: 'Orange',
    };
  }
  return {
    id: `q${num}`,
    number: num,
    imageUri: null,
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
      correctImageUri: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200',
      distractor1ImageUri: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200',
      distractor2ImageUri: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?w=200',
      saved: true,
    };
  }
  if (num === 2) {
    return {
      id: 'q2',
      number: 2,
      targetWord: 'DOG',
      correctImageUri: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200',
      distractor1ImageUri: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200',
      distractor2ImageUri: 'https://images.unsplash.com/photo-1444464666168-49d633b86797?w=200',
      saved: true,
    };
  }
  return {
    id: `q${num}`,
    number: num,
    targetWord: '',
    correctImageUri: null,
    distractor1ImageUri: null,
    distractor2ImageUri: null,
    saved: false,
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
      saved: true,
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
      saved: true,
    };
  }
  return {
    id: `q${num}`,
    number: num,
    targetNumber: '',
    correctWord: '',
    distractor1: '',
    distractor2: '',
    saved: false,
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
  }
];

const DEFAULT_STORY_QUESTIONS = [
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
      { id: 'q1', type: 'picture_comp', question: "What color is Ben's ball?", choices: ['Blue', 'Red', 'Green'], correctIndex: 1 },
      { id: 'q2', type: 'sequence', question: 'What happened first?', choices: ['Ben played outside', 'Ben found the ball', 'Ben smiled'], correctIndex: 0 },
      { id: 'q3', type: 'vocab_match', question: 'Which picture shows BALL?', choice1Uri: null, choice2Uri: null, choice3Uri: null, correctIndex: 1 },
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
      { id: 'q1', type: 'picture_comp', question: 'What color was the bird?', choices: ['Blue', 'Yellow', 'Red'], correctIndex: 1 },
      { id: 'q2', type: 'sequence', question: 'What did the bird do first?', choices: ['It flew away', 'It sang a song', 'It slept'], correctIndex: 1 },
      { id: 'q3', type: 'vocab_match', question: 'Which picture shows TREE?', choice1Uri: null, choice2Uri: null, choice3Uri: null, correctIndex: 1 },
      { id: 'q4', type: 'read_aloud', targetSentence: 'A little bird sang a sweet song.' },
    ],
  }
];

const shuffleArray = (arr) => {
  const list = [...arr];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

const hasLetterPairContent = (q) =>
  Array.isArray(q?.pairs) &&
  q.pairs.some(p => p?.uppercase?.trim() && p?.lowercase?.trim());

const getMatchingLetterQuestion = (questions, levelId) => {
  const normalizedQuestions = Array.isArray(questions) ? questions : [];
  const numericLevelId = Number(levelId);
  const directMatch = normalizedQuestions.find(
    q =>
      (q?.number === numericLevelId || q?.number === levelId || q?.id === `q${numericLevelId}` || q?.id === levelId) &&
      hasLetterPairContent(q)
  );
  if (directMatch) return directMatch;
  const firstFilled = normalizedQuestions.find(hasLetterPairContent);
  return firstFilled || normalizedQuestions[0] || DEFAULT_LETTER_QUESTIONS[0];
};

const getMatchingPictureQuestion = (questions, levelId) => {
  const normalizedQuestions = Array.isArray(questions) ? questions : [];
  const numericLevelId = Number(levelId);
  const directMatch = normalizedQuestions.find(
    q =>
      (q?.number === numericLevelId || q?.number === levelId || q?.id === `q${numericLevelId}` || q?.id === levelId) &&
      (q?.imageUri || q?.emoji || q?.correctWord?.trim())
  );
  if (directMatch) return directMatch;
  const firstFilledQuestion = normalizedQuestions.find(q => q?.imageUri || q?.emoji || q?.correctWord?.trim());
  return firstFilledQuestion || normalizedQuestions[0] || DEFAULT_PICTURE_QUESTIONS[0];
};

const getMatchingWordQuestion = (questions, levelId) => {
  const normalizedQuestions = Array.isArray(questions) ? questions : [];
  const numericLevelId = Number(levelId);
  const directMatch = normalizedQuestions.find(
    q =>
      (q?.number === numericLevelId || q?.number === levelId || q?.id === `q${numericLevelId}` || q?.id === levelId) &&
      (q?.targetWord?.trim() || q?.correctMatchWord?.trim() || q?.correctImageUri)
  );
  if (directMatch) return directMatch;
  const firstFilledQuestion = normalizedQuestions.find(
    q => q?.targetWord?.trim() || q?.correctMatchWord?.trim() || q?.correctImageUri
  );
  return firstFilledQuestion || normalizedQuestions[0] || DEFAULT_WORD_QUESTIONS[0];
};

const getMatchingNumberQuestion = (questions, levelId) => {
  const normalizedQuestions = Array.isArray(questions) ? questions : [];
  const numericLevelId = Number(levelId);
  const directMatch = normalizedQuestions.find(
    q =>
      (q?.number === numericLevelId || q?.number === levelId || q?.id === `q${numericLevelId}` || q?.id === levelId) &&
      (q?.targetNumber?.trim() || q?.correctWord?.trim())
  );
  if (directMatch) return directMatch;
  const firstFilledQuestion = normalizedQuestions.find(q => q?.targetNumber?.trim() || q?.correctWord?.trim());
  return firstFilledQuestion || normalizedQuestions[0] || DEFAULT_NUMBER_QUESTIONS[0];
};

const DrawConnectingLine = ({ p1, p2, color }) => {
  if (!p1 || !p2) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  const cx = (p1.x + p2.x) / 2;
  const cy = (p1.y + p2.y) / 2;

  return (
    <View
      style={[
        styles.drawnLineSegment,
        {
          left: cx - distance / 2,
          top: cy - 4,
          width: distance,
          backgroundColor: color,
          transform: [{ rotate: `${angle}deg` }]
        }
      ]}
    />
  );
};

const LessonScreen = ({ route, navigation }) => {
  const {
    levelId = 1,
    letterQuestions,
    pictureQuestions,
    wordQuestions,
    numberQuestions,
    soundQuestions,
    storyQuestions,
    roomName = 'ROOM 1',
  } = route.params || {};

  const [publishedLetterQuestions, setPublishedLetterQuestions] = useState(letterQuestions || null);
  const [publishedPictureQuestions, setPublishedPictureQuestions] = useState(pictureQuestions || null);
  const [publishedWordQuestions, setPublishedWordQuestions] = useState(wordQuestions || null);
  const [publishedNumberQuestions, setPublishedNumberQuestions] = useState(numberQuestions || null);
  const [publishedSoundQuestions, setPublishedSoundQuestions] = useState(soundQuestions || null);
  const [publishedStoryQuestions, setPublishedStoryQuestions] = useState(storyQuestions || null);

  useEffect(() => {
    let isActive = true;

    const loadCloudQuestions = async () => {
      try {
        const cleanRoom = (roomName || 'ROOM 1').replace(/[^a-z0-9]/gi, '_');

        const letterSnap = await getDoc(doc(db, 'levels', `letter_${cleanRoom}_lvl_${levelId}`));
        if (letterSnap.exists() && letterSnap.data().pairs && isActive) {
          setPublishedLetterQuestions([{
            id: `q${levelId}`,
            number: levelId,
            pairs: letterSnap.data().pairs
          }]);
        }

        const picSnap = await getDoc(doc(db, 'levels', `picture_${cleanRoom}_lvl_${levelId}`));
        if (picSnap.exists() && picSnap.data().pairs && isActive) {
          const picPairs = picSnap.data().pairs;
          if (picPairs.length > 0) {
            setPublishedPictureQuestions([{
              id: `q${levelId}`,
              number: levelId,
              emoji: picPairs[0].emoji || '🍎',
              imageUri: null,
              correctWord: picPairs[0].word,
              distractor1: picPairs[1]?.word || 'Orange',
              distractor2: picPairs[2]?.word || 'Banana',
            }]);
          }
        }

        const wordSnap = await getDoc(doc(db, 'levels', `word_${cleanRoom}_lvl_${levelId}`));
        if (wordSnap.exists() && wordSnap.data().pairs && isActive) {
          const wordPairs = wordSnap.data().pairs;
          if (wordPairs.length > 0) {
            setPublishedWordQuestions([{
              id: `q${levelId}`,
              number: levelId,
              targetWord: wordPairs[0].wordA,
              correctMatchWord: wordPairs[0].wordB,
              distractorWord1: wordPairs[1]?.wordB || 'Small',
              distractorWord2: wordPairs[2]?.wordB || 'Slow',
              correctImageUri: null,
              distractor1ImageUri: null,
              distractor2ImageUri: null,
            }]);
          }
        }

        const numSnap = await getDoc(doc(db, 'levels', `number_${cleanRoom}_lvl_${levelId}`));
        if (numSnap.exists() && numSnap.data().pairs && isActive) {
          const numPairs = numSnap.data().pairs;
          if (numPairs.length > 0) {
            setPublishedNumberQuestions([{
              id: `q${levelId}`,
              number: levelId,
              targetNumber: numPairs[0].num,
              correctWord: numPairs[0].word,
              distractor1: numPairs[1]?.word || 'Two',
              distractor2: numPairs[2]?.word || 'Three',
            }]);
          }
        }

        const soundSnap = await getDoc(doc(db, 'levels', `sound_${cleanRoom}_lvl_${levelId}`));
        if (soundSnap.exists() && soundSnap.data().items && isActive) {
          const soundItems = soundSnap.data().items;
          if (soundItems.length > 0) {
            setPublishedSoundQuestions(soundItems.map((item, idx) => ({
              id: `q${idx + 1}`,
              number: levelId,
              audioUri: item.word,
              correctWord: item.word,
              distractor1: item.distractor1,
              distractor2: item.distractor2
            })));
          }
        }

        const storySnap = await getDoc(doc(db, 'levels', `story_${cleanRoom}_lvl_${levelId}`));
        if (storySnap.exists() && isActive) {
          const d = storySnap.data();
          const baseDefault =
            DEFAULT_STORY_QUESTIONS.find(s => s.number === Number(levelId)) ||
            DEFAULT_STORY_QUESTIONS[0];

          setPublishedStoryQuestions([{
            id: `story_${levelId}`,
            number: Number(levelId),
            title: d.title || d.story?.title || baseDefault.title,
            sentences: d.sentences || d.story?.sentences || baseDefault.sentences,
            quizzes: d.quizzes || d.story?.quizzes || baseDefault.quizzes,
          }]);
        }
      } catch (e) {
        console.log("Using built-in level guides:", e);
      }
    };

    loadCloudQuestions();
    return () => { isActive = false; };
  }, [roomName, levelId]);

  const activeLetterQuestions = publishedLetterQuestions || letterQuestions || DEFAULT_LETTER_QUESTIONS;
  const activeLetterQuestion = getMatchingLetterQuestion(activeLetterQuestions, levelId);
  const activePairs = activeLetterQuestion.pairs || [];

  const activePicQuestion = getMatchingPictureQuestion(
    publishedPictureQuestions || pictureQuestions || DEFAULT_PICTURE_QUESTIONS,
    levelId
  );
  const activeWordQuestion = getMatchingWordQuestion(
    publishedWordQuestions || wordQuestions || DEFAULT_WORD_QUESTIONS,
    levelId
  );
  const activeNumQuestion = getMatchingNumberQuestion(
    publishedNumberQuestions || numberQuestions || DEFAULT_NUMBER_QUESTIONS,
    levelId
  );
  const activeSoundQuestion = (publishedSoundQuestions || soundQuestions || DEFAULT_SOUND_QUESTIONS).find(q => q.number === levelId) || DEFAULT_SOUND_QUESTIONS[0];

  const activeStoryQuestions = publishedStoryQuestions || storyQuestions || DEFAULT_STORY_QUESTIONS;
  const activeStory = activeStoryQuestions.find(s => s.number === levelId) || activeStoryQuestions[0];

  const [stage, setStage] = useState('exercise_intro');
  const [currentSubStep, setCurrentSubStep] = useState(0);
  const [storySentenceIndex, setStorySentenceIndex] = useState(0);

  const [isCorrect, setIsCorrect] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [lives, setLives] = useState(5);
  const [xpEarned, setXpEarned] = useState(0);
  const [score, setScore] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [heardTranscript, setHeardTranscript] = useState("");

  // AI Voice Recording States (expo-audio)
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [isCheckingVoice, setIsCheckingVoice] = useState(false);
  const [unclearVoiceMsg, setUnclearVoiceMsg] = useState(null);
  const recordStartRef = useRef(0);

  // XP, Personal Best & Badge Claim states
  const [awardedXP, setAwardedXP] = useState(0);
  const [isNewBestRun, setIsNewBestRun] = useState(false);
  const [finalRunScore, setFinalRunScore] = useState(0);
  const [pendingBadges, setPendingBadges] = useState([]);
  const [claimIndex, setClaimIndex] = useState(0);
  const [showBadgeClaim, setShowBadgeClaim] = useState(false);
  const [studentDocIdState, setStudentDocIdState] = useState(null);
  const badgeScaleAnim = useRef(new Animated.Value(0.3)).current;

  const [connections, setConnections] = useState([]);
  const [activeDragLine, setActiveDragLine] = useState(null);
  const [selectedLeftNode, setSelectedLeftNode] = useState(null);

  const leftItems = useMemo(() => activePairs.map(p => p.uppercase), [activePairs]);
  const [rightItems, setRightItems] = useState([]);

  useEffect(() => {
    if (activePairs.length > 0) {
      setRightItems(shuffleArray(activePairs.map(p => p.lowercase)));
    }
  }, [activePairs]);

  const picChoices = useMemo(() => {
    if (!activePicQuestion) return [];
    return shuffleArray([
      { text: activePicQuestion.correctWord, isCorrect: true },
      { text: activePicQuestion.distractor1, isCorrect: false },
      { text: activePicQuestion.distractor2, isCorrect: false }
    ].filter(c => c.text?.trim()));
  }, [activePicQuestion]);

  const wordTextChoices = useMemo(() => {
    if (!activeWordQuestion?.correctMatchWord) return [];
    return shuffleArray([
      { text: activeWordQuestion.correctMatchWord, isCorrect: true },
      { text: activeWordQuestion.distractorWord1, isCorrect: false },
      { text: activeWordQuestion.distractorWord2, isCorrect: false },
    ].filter(o => o.text?.trim()));
  }, [activeWordQuestion]);

  const wordChoices = useMemo(() => {
    if (!activeWordQuestion) return [];
    return shuffleArray([
      { uri: activeWordQuestion.correctImageUri, isCorrect: true },
      { uri: activeWordQuestion.distractor1ImageUri, isCorrect: false },
      { uri: activeWordQuestion.distractor2ImageUri, isCorrect: false }
    ].filter(c => c.uri));
  }, [activeWordQuestion]);

  const numChoices = useMemo(() => {
    if (!activeNumQuestion) return [];
    return shuffleArray([
      { text: activeNumQuestion.correctWord, isCorrect: true },
      { text: activeNumQuestion.distractor1, isCorrect: false },
      { text: activeNumQuestion.distractor2, isCorrect: false }
    ].filter(c => c.text?.trim()));
  }, [activeNumQuestion]);

  const soundChoices = useMemo(() => {
    if (!activeSoundQuestion) return [];
    return shuffleArray([
      { text: activeSoundQuestion.correctWord, isCorrect: true },
      { text: activeSoundQuestion.distractor1, isCorrect: false },
      { text: activeSoundQuestion.distractor2, isCorrect: false }
    ].filter(c => c.text?.trim()));
  }, [activeSoundQuestion]);

  const quiz1Choices = useMemo(() => {
    const q = activeStory?.quizzes?.[0];
    if (!q) return [];
    return shuffleArray(q.choices.map((choice, index) => ({
      text: choice,
      isCorrect: index === q.correctIndex
    })));
  }, [activeStory]);

  const quiz2Choices = useMemo(() => {
    const q = activeStory?.quizzes?.[1];
    if (!q) return [];
    return shuffleArray(q.choices.map((choice, index) => ({
      text: choice,
      isCorrect: index === q.correctIndex
    })));
  }, [activeStory]);

  const quiz3Choices = useMemo(() => {
    const q = activeStory?.quizzes?.[2];
    if (!q) return [];
    return shuffleArray([
      { uri: q.choice1Uri, isCorrect: q.correctIndex === 0, fallbackIcon: 'car-sports' },
      { uri: q.choice2Uri, isCorrect: q.correctIndex === 1, fallbackIcon: 'basketball' },
      { uri: q.choice3Uri, isCorrect: q.correctIndex === 2, fallbackIcon: 'cookie' }
    ]);
  }, [activeStory]);

  const leftCoords = useMemo(() => {
    const coords = {};
    leftItems.forEach((item, index) => {
      coords[item] = { x: 50, y: 60 + index * 120 };
    });
    return coords;
  }, [leftItems]);

  const rightCoords = useMemo(() => {
    const coords = {};
    rightItems.forEach((item, index) => {
      coords[item] = { x: 240, y: 60 + index * 120 };
    });
    return coords;
  }, [rightItems]);

  const correctMatches = useMemo(() => {
    const map = {};
    activePairs.forEach(p => { map[p.uppercase] = p.lowercase; });
    return map;
  }, [activePairs]);

  const lineColors = useMemo(() => {
    const colors = {};
    const palette = ['#FF6B6B', '#9B51E0', '#2F80ED'];
    leftItems.forEach((item, index) => {
      colors[item] = palette[index % palette.length];
    });
    return colors;
  }, [leftItems]);

  useEffect(() => {
    setConnections([]);
    setActiveDragLine(null);
    setSelectedLeftNode(null);
  }, [currentSubStep, stage]);

  const [highlightedWordIndex, setHighlightedWordIndex] = useState(-1);

  useEffect(() => {
    announceStep();
  }, [stage, currentSubStep, storySentenceIndex]);

  const speak = (text, rate = 0.8) => {
    try {
      Speech.stop();
      Speech.speak(text, { language: 'en-US', pitch: 1.15, rate });
    } catch (e) {}
  };

  const announceStep = () => {
    if (stage === 'exercise_intro') {
      speak("Welcome! Let's have fun first with the Matchy-Matchy Game! Are you ready?");
    } else if (stage === 'exercise') {
      if (currentSubStep === 0) speak("Connect the big letters to the small letters! You can drag them, or tap them!");
      if (currentSubStep === 1) speak("Tap the word that matches the picture!");
      if (currentSubStep === 2) speak("Which word matches?");
      if (currentSubStep === 3) speak("Match the number to the correct word!");
      if (currentSubStep === 4) speak("Listen closely and choose the correct word!");
    } else if (stage === 'story_intro') {
      speak("Great job! Now let's read the story together. Are you ready to read?");
    } else if (stage === 'story') {
      speak(`Let's read ${activeStory.title} together. Tap any word to hear it out loud!`);
    } else if (stage === 'quiz_intro') {
      speak("Let's check what you learned! Are you ready for the quiz?");
    } else if (stage === 'quiz') {
      if (currentSubStep === 0) speak(activeStory.quizzes[0]?.question || "Comprehension question!");
      if (currentSubStep === 1) speak(activeStory.quizzes[1]?.question || "What happened first in our story?");
      if (currentSubStep === 2) speak(activeStory.quizzes[2]?.question || "Which picture shows the word?");
      if (currentSubStep === 3) speak("Read Aloud Challenge! Tap the microphone and read the sentence out loud!");
    }
  };

  const handleAnswer = (answer, transcriptNote = "") => {
    setHeardTranscript(transcriptNote);
    if (answer) {
      const randomMsg = CONGRATS[Math.floor(Math.random() * CONGRATS.length)];
      setFeedbackMsg(randomMsg);
      setIsCorrect(true);
      setXpEarned(prev => prev + 10);
      setScore(prev => prev + 100);
      speak(randomMsg);
    } else {
      if (stage === 'quiz') {
        const newLives = lives - 1;
        setLives(newLives);
        setIsCorrect(false);
        speak("Oops! Let's try again!");
        if (newLives <= 0) setIsGameOver(true);
      } else {
        setIsCorrect(false);
        speak("Oops! Let's try again!");
      }
    }
  };

  // REAL AI VOICE RECOGNITION (expo-audio -> Laravel -> Groq Whisper)
  const handleToggleMic = async (targetSentence) => {
    if (isRecording) {
      setIsRecording(false);
      setIsCheckingVoice(true);

      try {
        const durationMs = Date.now() - recordStartRef.current;
        await audioRecorder.stop();
        const uri = audioRecorder.uri;

        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });

        // Local check: too short -> Try Again WITHOUT losing a heart (Groq handles quiet/noise)
        if (!uri || durationMs < 600) {
          setIsCheckingVoice(false);
          setUnclearVoiceMsg("Too short! Tap the mic, read the sentence, then tap Stop.");
          speak("Too short! Please try again!");
          return;
        }

        const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
        const result = await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', `${LARAVEL_API_URL}/speech/evaluate`);
          xhr.setRequestHeader('Accept', 'application/json');
          xhr.timeout = 25000;

          xhr.onload = () => {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch (parseErr) {
              reject(new Error(`HTTP ${xhr.status}: ${(xhr.responseText || '').slice(0, 80)}`));
            }
          };
          xhr.onerror = () => reject(new Error('Network error reaching Laravel server'));
          xhr.ontimeout = () => reject(new Error('Request timed out'));

          const formData = new FormData();
          formData.append('audio', {
            uri: fileUri,
            name: 'read_aloud.m4a',
            type: 'audio/m4a',
          });
          formData.append('target_sentence', targetSentence);
          xhr.send(formData);
        });
        setIsCheckingVoice(false);

        if (result.status === 'correct') {
          handleAnswer(true, result.transcript ? `Heard: "${result.transcript}"` : "");
        } else if (result.status === 'unclear') {
          setUnclearVoiceMsg(result.message || "Audio was too noisy, quiet, or unclear. Please try again!");
          speak("Try again! Speak clearly!");
        } else {
          handleAnswer(false, result.transcript ? `Heard: "${result.transcript}"` : "");
        }
      } catch (err) {
        console.log('VOICE CHECK ERROR:', err);
        setIsCheckingVoice(false);
        setUnclearVoiceMsg(`Voice check error: ${err?.message || 'Check Laravel server'}`);
      }
      return;
    }

    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Microphone Needed", "Please allow microphone permission to read aloud.");
        return;
      }

      Speech.stop();
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      recordStartRef.current = Date.now();

      try { await audioRecorder.stop(); } catch (_) {}
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
    } catch (err) {
      console.log('MIC START ERROR:', err);
      Alert.alert("Mic Error", err?.message || "Could not start microphone recording.");
    }
  };

  const handleNext = () => {
    setIsCorrect(null);
    setHeardTranscript("");
    if (stage === 'exercise') {
      if (currentSubStep < 4) {
        setCurrentSubStep(currentSubStep + 1);
      } else {
        setStage('story_intro');
      }
    } else if (stage === 'quiz') {
      if (currentSubStep < 3) {
        setCurrentSubStep(currentSubStep + 1);
      } else {
        handleVictorySave();
      }
    }
  };

  const openBadgeRevealAnimation = () => {
    badgeScaleAnim.setValue(0.3);
    Animated.spring(badgeScaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 60,
      useNativeDriver: true,
    }).start();
  };

  const handleVictorySave = async () => {
    const computedScore = score + lives * 50;
    const potentialXP = xpEarned + 20 + lives * 5;
    setFinalRunScore(computedScore);

    try {
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const user = JSON.parse(stored);
        const docId = user.docId || user.email.replace(/[^a-z0-9]/g, '_');
        setStudentDocIdState(docId);

        const userRef = doc(db, 'users', docId);
        const userSnap = await getDoc(userRef);
        const currentData = userSnap.exists() ? userSnap.data() : {};

        const bestScoresMap = currentData.levelBestScores || {};
        const bestXPMap = currentData.levelBestXP || {};
        const lvlKey = String(levelId);
        const isFirstPlay = bestScoresMap[lvlKey] === undefined;
        const prevBestScore = Number(bestScoresMap[lvlKey] || 0);
        const prevBestXP = Number(bestXPMap[lvlKey] || 0);

        const isNewBest = isFirstPlay || computedScore > prevBestScore;
        const deltaXP = isNewBest ? Math.max(isFirstPlay ? potentialXP : 10, potentialXP - prevBestXP) : 0;
        const newTotalPoints = (currentData.points || 0) + deltaXP;

        setAwardedXP(deltaXP);
        setIsNewBestRun(isNewBest);

        const now = new Date();
        const toDateKey = (d) =>
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const todayKey = toDateKey(now);
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        const yesterdayKey = toDateKey(yesterday);

        const lastDate = currentData.lastActivityDate || null;
        let newStreak = currentData.streak || 0;
        if (lastDate === todayKey) newStreak = Math.max(newStreak, 1);
        else if (lastDate === yesterdayKey) newStreak = newStreak + 1;
        else newStreak = 1;

        const prevCompleted = Array.isArray(currentData.completedLevels) ? currentData.completedLevels : [];
        const updatedCompleted = [...new Set([...prevCompleted, Number(levelId)])].sort((a, b) => a - b);
        const prevUnlocked = Array.isArray(currentData.unlockedLevels) ? currentData.unlockedLevels : [1];
        const updatedUnlocked = [...new Set([...prevUnlocked, 1, Number(levelId), Number(levelId) + 1])].sort((a, b) => a - b);

        await updateDoc(userRef, {
          points: newTotalPoints,
          streak: newStreak,
          lastActivityDate: todayKey,
          completedLevels: updatedCompleted,
          unlockedLevels: updatedUnlocked,
          completedActivitiesCount: (currentData.completedActivitiesCount || 0) + 1,
          lastCompletedLevel: Number(levelId),
          progress: Math.min(updatedCompleted.length * 20, 100),
          levelBestScores: {
            ...bestScoresMap,
            [lvlKey]: Math.max(prevBestScore, computedScore),
          },
          levelBestXP: {
            ...bestXPMap,
            [lvlKey]: Math.max(prevBestXP, potentialXP),
          },
        });

        await addDoc(collection(db, 'game_history'), {
          studentDocId: docId,
          studentEmail: currentData.email || user.email || '',
          studentName: currentData.name || user.name || 'Student',
          teacherId: currentData.teacherId || null,
          room: currentData.room || 'Unassigned',
          levelId: Number(levelId),
          score: computedScore,
          xpEarned: deltaXP,
          isNewBest,
          livesRemaining: lives,
          playedAt: now.toISOString(),
        });

        const existingBadges = Array.isArray(currentData.badges) ? currentData.badges : [];
        const eligibleIds = [`lvl_${levelId}_explorer`, 'streak_first_game'];
        if (lives === 5) eligibleIds.push(`lvl_${levelId}_superstar`);
        if (newStreak >= 3) eligibleIds.push('streak_3_days');
        if (newStreak >= 7) eligibleIds.push('streak_7_days');

        const newlyUnlocked = eligibleIds
          .filter(id => !existingBadges.includes(id))
          .map(getBadgeDetails);

        setPendingBadges(newlyUnlocked);
        setClaimIndex(0);
      }
    } catch (e) {
      console.log("Could not update progress in cloud:", e);
    }
    setShowReward(true);
  };

  const handleRewardContinue = () => {
    setShowReward(false);
    if (pendingBadges.length > 0) {
      setShowBadgeClaim(true);
      openBadgeRevealAnimation();
    } else {
      navigation.goBack();
    }
  };

  const handleClaimCurrentBadge = async () => {
    const badge = pendingBadges[claimIndex];
    try {
      if (badge && studentDocIdState) {
        await updateDoc(doc(db, 'users', studentDocIdState), {
          badges: arrayUnion(badge.id),
        });
      }
    } catch (e) {
      console.log("Could not claim badge:", e);
    }

    if (claimIndex + 1 < pendingBadges.length) {
      setClaimIndex(claimIndex + 1);
      openBadgeRevealAnimation();
    } else {
      setShowBadgeClaim(false);
      navigation.goBack();
    }
  };

  const handleFeedbackDismiss = () => {
    if (isCorrect) handleNext();
    else {
      setIsCorrect(null);
      setHeardTranscript("");
    }
  };

  const createLinePanResponder = (nodeKey) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        const startPt = leftCoords[nodeKey];
        setActiveDragLine({ fromNode: nodeKey, startPt, endPt: startPt });
        setSelectedLeftNode(nodeKey);
      },
      onPanResponderMove: (e, gestureState) => {
        const startPt = leftCoords[nodeKey];
        setActiveDragLine({
          fromNode: nodeKey,
          startPt,
          endPt: { x: startPt.x + gestureState.dx, y: startPt.y + gestureState.dy }
        });
      },
      onPanResponderRelease: (e, gestureState) => {
        const startPt = leftCoords[nodeKey];
        const endX = startPt.x + gestureState.dx;
        const endY = startPt.y + gestureState.dy;
        const isTap = Math.sqrt(gestureState.dx ** 2 + gestureState.dy ** 2) < 8;

        if (isTap) {
          setSelectedLeftNode(nodeKey);
          speak(nodeKey);
        } else {
          let matchedRightKey = null;
          Object.keys(rightCoords).forEach((key) => {
            const rPt = rightCoords[key];
            const dist = Math.sqrt((endX - rPt.x) ** 2 + (endY - rPt.y) ** 2);
            if (dist < 45) matchedRightKey = key;
          });

          if (matchedRightKey) handleCompleteMatch(nodeKey, matchedRightKey);
          else setSelectedLeftNode(null);
        }
        setActiveDragLine(null);
      }
    });
  };

  const handleRightNodePress = (rightKey) => {
    if (selectedLeftNode) handleCompleteMatch(selectedLeftNode, rightKey);
    else speak(rightKey);
  };

  const handleCompleteMatch = (leftKey, rightKey) => {
    if (correctMatches[leftKey] === rightKey) {
      const alreadyExists = connections.some(c => c.from === leftKey);
      if (!alreadyExists) {
        const newConnection = { from: leftKey, to: rightKey, color: lineColors[leftKey] };
        const newConnectionsList = [...connections, newConnection];
        setConnections(newConnectionsList);
        setSelectedLeftNode(null);

        if (newConnectionsList.length === activePairs.length) {
          setTimeout(() => handleAnswer(true), 600);
        } else {
          speak("Matched! Find another one!");
        }
      }
    } else {
      handleAnswer(false);
      setSelectedLeftNode(null);
    }
  };

  const playExerciseAudio = () => {
    if (!activeSoundQuestion?.audioUri) return;
    speak(activeSoundQuestion.audioUri, 0.8);
  };

  const handleWordTap = (word) => {
    const cleanWord = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "");
    speak(cleanWord, 0.75);
  };

  const handleReadFullSentence = () => {
    const currentSentence = activeStory.sentences[storySentenceIndex];
    if (!currentSentence) return;
    const sentence = currentSentence.text;
    const words = sentence.split(" ");
    speak(sentence, 0.8);
    words.forEach((_, index) => {
      setTimeout(() => setHighlightedWordIndex(index), index * 450);
    });
    setTimeout(() => setHighlightedWordIndex(-1), words.length * 480);
  };

  const RenderIntroScreen = ({ icon, title, description, buttonText, onStart }) => (
    <View style={styles.introContainer}>
      <View style={styles.introCard}>
        <View style={styles.introIconFrame}>
          <Ionicons name={icon} size={90} color="#1E62D0" />
        </View>
        <Text style={styles.introTitle}>{title}</Text>
        <Text style={styles.introDescription}>{description}</Text>
        <TouchableOpacity style={styles.introButton} onPress={onStart}>
          <View style={styles.introButtonInner}>
            <Text style={styles.introButtonText}>{buttonText}</Text>
            <Ionicons name="arrow-forward" size={24} color="#FFF" style={{ marginLeft: 6 }} />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );

  const RenderExercise = () => (
    <View style={styles.gameBox}>
      {currentSubStep === 0 && (
        <View style={styles.gameCardLarge}>
          <Text style={styles.instruction}>Draw lines to match the letters!</Text>
          <View style={styles.matchingBoard}>
            {connections.map((c, i) => (
              <DrawConnectingLine key={`line-${i}`} p1={leftCoords[c.from]} p2={rightCoords[c.to]} color={c.color} />
            ))}
            {activeDragLine && (
              <DrawConnectingLine p1={activeDragLine.startPt} p2={activeDragLine.endPt} color={lineColors[activeDragLine.fromNode]} />
            )}
            {leftItems.map((item, index) => {
              const isSelected = selectedLeftNode === item;
              const isConnected = connections.some(c => c.from === item);
              return (
                <View
                  key={`left-${item}-${index}`}
                  style={[
                    styles.nodeContainer,
                    { left: 10, top: 20 + index * 120 },
                    isSelected && styles.nodeSelectedGlow,
                    isConnected && { borderColor: lineColors[item] }
                  ]}
                  {...createLinePanResponder(item).panHandlers}
                >
                  <Text style={[styles.letterNodeText, { color: lineColors[item] }]}>{item}</Text>
                </View>
              );
            })}
            {rightItems.map((item, index) => {
              const isConnected = connections.some(c => c.to === item);
              const matchingLeftItem = leftItems.find(l => correctMatches[l] === item);
              const borderColor = isConnected && matchingLeftItem ? lineColors[matchingLeftItem] : '#E2E8F0';
              const textColor = matchingLeftItem ? lineColors[matchingLeftItem] : '#37474F';

              return (
                <TouchableOpacity
                  key={`right-${item}-${index}`}
                  activeOpacity={0.8}
                  onPress={() => handleRightNodePress(item)}
                  style={[styles.nodeContainer, { right: 10, top: 20 + index * 120, borderColor }]}
                >
                  <Text style={[styles.letterNodeText, { color: textColor }]}>{item}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {currentSubStep === 1 && (
        <View style={styles.gameCard}>
          <Text style={styles.instruction}>Picture Matching</Text>
          <View style={styles.focusContainer}>
            {activePicQuestion.imageUri ? (
              <Image source={{ uri: activePicQuestion.imageUri }} style={styles.focusImage} />
            ) : activePicQuestion.emoji ? (
              <Text style={{ fontSize: 72 }}>{activePicQuestion.emoji}</Text>
            ) : (
              <FontAwesome5 name="apple-alt" size={90} color="#FF5E5E" />
            )}
          </View>
          <View style={styles.optionsColumn}>
            {picChoices.map((opt, idx) => (
              <TouchableOpacity key={`pic-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                <Text style={styles.optionTextLong}>{opt.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {currentSubStep === 2 && (
        <View style={styles.gameCard}>
          <Text style={styles.instruction}>Word Matching</Text>
          <View style={styles.focusContainer}>
            <Text style={styles.bigFocusText}>{activeWordQuestion.targetWord || 'WORD'}</Text>
          </View>
          {wordTextChoices.length > 0 ? (
            <View style={styles.optionsColumn}>
              {wordTextChoices.map((opt, idx) => (
                <TouchableOpacity key={`word-txt-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                  <Text style={styles.optionTextLong}>{opt.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.optionsRow}>
              {wordChoices.map((opt, idx) => (
                <TouchableOpacity key={`word-${idx}`} style={styles.tactileIconOption} onPress={() => handleAnswer(opt.isCorrect)}>
                  {opt.uri ? (
                    <Image source={{ uri: opt.uri }} style={styles.choiceImage} />
                  ) : (
                    <Ionicons name="image-outline" size={40} color="#1E62D0" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {currentSubStep === 3 && (
        <View style={styles.gameCard}>
          <Text style={styles.instruction}>Number Matching</Text>
          <View style={styles.focusContainer}>
            <Text style={styles.bigFocusText}>{activeNumQuestion.targetNumber || '?'}</Text>
          </View>
          <View style={styles.optionsColumn}>
            {numChoices.map((opt, idx) => (
              <TouchableOpacity key={`num-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                <Text style={styles.optionTextLong}>{opt.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {currentSubStep === 4 && (
        <View style={styles.gameCard}>
          <Text style={styles.instruction}>Phonics Sound Matching</Text>
          <View style={styles.centerSectionRow}>
            <TouchableOpacity onPress={playExerciseAudio} style={styles.soundButton}>
              <Ionicons name="volume-high" size={50} color="#FFFFFF" />
            </TouchableOpacity>
            {activeSoundQuestion.optionalImageUri && (
              <View style={styles.studentOptionalImageContainer}>
                <Image source={{ uri: activeSoundQuestion.optionalImageUri }} style={styles.studentOptionalImage} />
              </View>
            )}
          </View>
          <View style={styles.optionsColumn}>
            {soundChoices.map((opt, idx) => (
              <TouchableOpacity key={`sound-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                <Text style={styles.optionTextLong}>{opt.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const RenderStory = () => {
    const currentSentence = activeStory.sentences[storySentenceIndex];
    if (!currentSentence) return null;

    return (
      <ScrollView contentContainerStyle={styles.storyScrollView}>
        <Text style={styles.storyHeaderTitle}>"{activeStory.title}"</Text>

        <View style={styles.storySceneFrame}>
          {currentSentence.illustrationUri ? (
            <Image source={{ uri: currentSentence.illustrationUri }} style={styles.storyIllustration} />
          ) : (
            <>
              <MaterialCommunityIcons name="dog" size={80} color="#8D6E63" style={{ marginRight: 25 }} />
              <Ionicons name="basketball" size={80} color="#FF6B6B" />
            </>
          )}
        </View>

        <View style={styles.sentenceWrapper}>
          <View style={styles.wordPillContainer}>
            {currentSentence.text.split(" ").map((word, idx) => (
              <TouchableOpacity
                key={`story-word-${storySentenceIndex}-${idx}`}
                onPress={() => handleWordTap(word)}
                style={[styles.wordPill, highlightedWordIndex === idx && styles.activeWordPill]}
              >
                <Text style={[styles.wordText, highlightedWordIndex === idx && styles.activeWordText]}>
                  {word}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.storyGuideText}>Tap words above to hear Champ pronounce them!</Text>

        <TouchableOpacity onPress={handleReadFullSentence} style={styles.storySpeakBtn}>
          <Ionicons name="play-circle" size={24} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.storySpeakBtnText}>Read Sentence</Text>
        </TouchableOpacity>

        <View style={styles.storyNavControls}>
          {storySentenceIndex > 0 ? (
            <TouchableOpacity onPress={() => setStorySentenceIndex(storySentenceIndex - 1)} style={styles.storyNavPill}>
              <Ionicons name="arrow-back" size={24} color="#1E62D0" />
            </TouchableOpacity>
          ) : <View style={{ width: 60 }} />}

          {storySentenceIndex < activeStory.sentences.length - 1 ? (
            <TouchableOpacity onPress={() => setStorySentenceIndex(storySentenceIndex + 1)} style={styles.storyNavPill}>
              <Ionicons name="arrow-forward" size={24} color="#1E62D0" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setStage('quiz_intro')} style={styles.startQuizBtn}>
              <Text style={styles.startQuizBtnText}>Done Reading!</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    );
  };

  const RenderQuiz = () => {
    const targetReadAloud = activeStory.quizzes[3]?.targetSentence || activeStory.sentences[0]?.text;

    return (
      <View style={styles.gameBox}>
        {currentSubStep === 0 && (
          <View style={styles.gameCard}>
            <Text style={styles.instruction}>{activeStory.quizzes[0]?.question || "Comprehension Question"}</Text>
            <View style={styles.focusContainer}>
              <Ionicons name="basketball" size={100} color="#FF6B6B" />
            </View>
            <View style={styles.optionsColumn}>
              {quiz1Choices.map((opt, idx) => (
                <TouchableOpacity key={`q1-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                  <Text style={styles.optionTextLong}>{opt.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {currentSubStep === 1 && (
          <View style={styles.gameCard}>
            <Text style={styles.instruction}>{activeStory.quizzes[1]?.question || "What happened first?"}</Text>
            <View style={styles.optionsColumn}>
              {quiz2Choices.map((opt, idx) => (
                <TouchableOpacity key={`q2-${idx}`} style={styles.tactileOptionLong} onPress={() => handleAnswer(opt.isCorrect)}>
                  <Text style={styles.optionTextLong}>{opt.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {currentSubStep === 2 && (
          <View style={styles.gameCard}>
            <Text style={styles.instruction}>{activeStory.quizzes[2]?.question || "Which picture shows?"}</Text>
            <View style={styles.optionsRow}>
              {quiz3Choices.map((opt, idx) => (
                <TouchableOpacity key={`q3-${idx}`} style={styles.tactileIconOption} onPress={() => handleAnswer(opt.isCorrect)}>
                  {opt.uri ? (
                    <Image source={{ uri: opt.uri }} style={styles.choiceImage} />
                  ) : (
                    <MaterialCommunityIcons name={opt.fallbackIcon} size={50} color="#FF6B6B" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {currentSubStep === 3 && (
          <View style={styles.gameCard}>
            <Text style={styles.instruction}>Challenge: Read Aloud!</Text>
            <View style={styles.speakingBox}>
              <Text style={styles.speakingText}>"{targetReadAloud}"</Text>
            </View>

            {isCheckingVoice ? (
              <View style={[styles.micCircleButton, { backgroundColor: '#1E62D0', borderBottomColor: '#124190' }]}>
                <ActivityIndicator size="large" color="#FFF" />
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => handleToggleMic(targetReadAloud)}
                style={[
                  styles.micCircleButton,
                  isRecording && { backgroundColor: '#4CAF50', borderBottomColor: '#2E7D32' }
                ]}
              >
                <Ionicons name={isRecording ? "stop" : "mic"} size={44} color="#FFF" />
              </TouchableOpacity>
            )}

            <Text style={styles.storyGuideText}>
              {isCheckingVoice
                ? "AI is listening & checking your reading..."
                : isRecording
                  ? "Recording... Tap again when you finish reading!"
                  : "Tap the mic and read out loud!"}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.header}>
        <TouchableOpacity
          onPress={async () => {
            Speech.stop();
            if (isRecording) {
              try { await audioRecorder.stop(); } catch (e) {}
            }
            navigation.goBack();
          }}
        >
          <Ionicons name="close" size={30} color="#B0BEC5" />
        </TouchableOpacity>
        <View style={styles.pBarBg}>
          <Animated.View
            style={[
              styles.pBarFill,
              {
                width: stage === 'exercise' ? `${((currentSubStep + 1) / 10) * 100}%` :
                  stage === 'story' ? '50%' :
                  stage === 'quiz' ? `${((currentSubStep + 6) / 10) * 100}%` : '100%'
              }
            ]}
          />
        </View>
        {stage === 'quiz' ? (
          <View style={styles.heartBox}>
            <Ionicons name="heart" size={24} color="#FF5252" />
            <Text style={styles.heartText}>{lives}</Text>
          </View>
        ) : (
          <View style={styles.practiceBadge}>
            <Ionicons name="school" size={20} color="#1E62D0" style={{ marginRight: 4 }} />
            <Text style={styles.practiceBadgeText}>Practice</Text>
          </View>
        )}
      </SafeAreaView>

      <View style={styles.bgDecorations} pointerEvents="none">
        <Text style={[styles.bgDecorLetter, { top: '15%', left: '8%', color: '#FF6B6B' }]}>A</Text>
        <Text style={[styles.bgDecorLetter, { top: '18%', right: '12%', color: '#4D96FF' }]}>B</Text>
        <Text style={[styles.bgDecorLetter, { top: '48%', left: '6%', color: '#6BCB77' }]}>C</Text>
        <Text style={[styles.bgDecorLetter, { bottom: '24%', left: '12%', color: '#4D96FF' }]}>1</Text>
        <Text style={[styles.bgDecorLetter, { bottom: '20%', right: '12%', color: '#FF6B6B' }]}>2</Text>
        <View style={[styles.bgCircle, { top: '25%', right: '20%', width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFD93D' }]} />
        <View style={[styles.bgCircle, { bottom: '38%', left: '20%', width: 22, height: 22, borderRadius: 11, backgroundColor: '#6BCB77' }]} />
      </View>

      <View style={{ flex: 1, justifyContent: 'center', zIndex: 5 }}>
        {stage === 'exercise_intro' && (
          <RenderIntroScreen
            icon="game-controller-outline"
            title="Welcome! let's have fun first with Matchy-Matchy Game!"
            description="Play games to warm up your brain! There are no penalties here, so let's have fun!"
            buttonText="Are you ready?"
            onStart={() => { setStage('exercise'); setCurrentSubStep(0); }}
          />
        )}
        {stage === 'exercise' && RenderExercise()}
        {stage === 'story_intro' && RenderIntroScreen({
          icon: "book-outline",
          title: "Great job! Now let's read the story together.",
          description: `We are going to read '${activeStory.title}'. You can click words to learn their sounds!`,
          buttonText: "Are you ready to read?",
          onStart: () => { setStage('story'); setStorySentenceIndex(0); },
        })}
        {stage === 'story' && RenderStory()}
        {stage === 'quiz_intro' && RenderIntroScreen({
          icon: "checkmark-done-circle-outline",
          title: "Let's check what you learned! Are you ready for the quiz?",
          description: "This is the main challenge where your hearts count. Read carefully!",
          buttonText: "Start Quiz!",
          onStart: () => { setStage('quiz'); setCurrentSubStep(0); },
        })}
        {stage === 'quiz' && RenderQuiz()}
      </View>

      {/* CORRECT / INCORRECT MODAL */}
      <Modal visible={isCorrect !== null} transparent animationType="fade">
        <View style={styles.centerOverlay}>
          <View style={[styles.feedbackCard, { backgroundColor: isCorrect ? '#78C800' : '#FF5252' }]}>
            <Text style={styles.feedbackText}>{isCorrect ? feedbackMsg : "TRY AGAIN!"}</Text>
            {!!heardTranscript && (
              <Text style={{ color: 'white', fontSize: 13, fontWeight: '700', marginTop: 6, textAlign: 'center' }}>
                {heardTranscript}
              </Text>
            )}
            {isCorrect && <Text style={styles.xpGain}>+10 XP ✨</Text>}
            <TouchableOpacity style={styles.popBtn} onPress={handleFeedbackDismiss}>
              <Text style={{ fontWeight: '900', color: isCorrect ? '#78C800' : '#FF5252' }}>
                {isCorrect ? "CONTINUE" : "TRY AGAIN"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* UNCLEAR / NOISY / TOO QUIET AUDIO MODAL (NO HEART LOST!) */}
      <Modal visible={unclearVoiceMsg !== null} transparent animationType="fade">
        <View style={styles.centerOverlay}>
          <View style={[styles.feedbackCard, { backgroundColor: '#FFA000' }]}>
            <Ionicons name="mic-off-outline" size={48} color="white" style={{ marginBottom: 8 }} />
            <Text style={styles.feedbackText}>TRY AGAIN!</Text>
            <Text style={{ color: 'white', fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 8 }}>
              {unclearVoiceMsg}
            </Text>
            <TouchableOpacity style={styles.popBtn} onPress={() => setUnclearVoiceMsg(null)}>
              <Text style={{ fontWeight: '900', color: '#FFA000' }}>TRY AGAIN</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isGameOver} transparent animationType="slide">
        <View style={styles.rewardOverlay}>
          <View style={[styles.rewardCard, { backgroundColor: '#FF5252' }]}>
            <Ionicons name="heart-dislike" size={80} color="white" />
            <Text style={styles.rewardTitle}>YOU LOSE!</Text>
            <Text style={styles.rewardXP}>YOU USED ALL OF YOUR LIVES.</Text>
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => { setLives(5); setIsGameOver(false); setStage('exercise_intro'); setCurrentSubStep(0); }}
            >
              <Text style={[styles.doneText, { color: '#FF5252' }]}>TRY AGAIN</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={{ color: 'white', marginTop: 20, fontWeight: 'bold' }}>EXIT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* LEVEL COMPLETE MODAL */}
      <Modal visible={showReward} transparent animationType="slide">
        <View style={styles.rewardOverlay}>
          <LinearGradient colors={['#FFD700', '#FFA000']} style={styles.rewardCard}>
            <MaterialCommunityIcons name="party-popper" size={60} color="white" />
            <Text style={styles.rewardTitle}>LEVEL {levelId} CLEAR!</Text>
            {isNewBestRun ? (
              <Text style={{ color: '#FFFDE7', fontWeight: '900', marginTop: 4 }}>✨ NEW PERSONAL BEST! ✨</Text>
            ) : (
              <Text style={{ color: '#FFFDE7', fontWeight: '700', fontSize: 12, marginTop: 4 }}>Beat your high score next time for bonus XP!</Text>
            )}
            <View style={styles.statsRow}>
              <View style={styles.statItem}><Text style={styles.statLabel}>SCORE</Text><Text style={styles.statVal}>{finalRunScore}</Text></View>
              <View style={styles.statItem}><Text style={styles.statLabel}>XP EARNED</Text><Text style={styles.statVal}>+{awardedXP}</Text></View>
              <View style={styles.statItem}><Text style={styles.statLabel}>LIVES USED</Text><Text style={styles.statVal}>{5 - lives}</Text></View>
            </View>
            <View style={styles.badgeBox}>
              <MaterialCommunityIcons name="trophy-variant" size={50} color="#FFA000" />
              <Text style={styles.badgeName}>
                {pendingBadges.length > 0
                  ? `${pendingBadges.length} New Badge${pendingBadges.length > 1 ? 's' : ''} Unlocked!`
                  : `Level ${levelId} Practice Complete!`}
              </Text>
            </View>
            <TouchableOpacity style={styles.doneBtn} onPress={handleRewardContinue}>
              <Text style={styles.doneText}>{pendingBadges.length > 0 ? 'CLAIM BADGE!' : 'FINISH'}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>

      {/* ANIMATED BADGE CLAIM MODAL */}
      <Modal visible={showBadgeClaim} transparent animationType="fade">
        <View style={styles.rewardOverlay}>
          {pendingBadges[claimIndex] && (
            <LinearGradient colors={['#4FC3F7', '#1E88E5']} style={styles.rewardCard}>
              <Text style={{ color: '#FFF59D', fontSize: 13, fontWeight: '900', letterSpacing: 1.5 }}>
                🎉 CONGRATULATIONS! 🎉
              </Text>
              <Text style={[styles.rewardTitle, { fontSize: 24, textAlign: 'center', marginTop: 6 }]}>
                You Earned a New Badge!
              </Text>

              <Animated.View
                style={{
                  transform: [{ scale: badgeScaleAnim }],
                  marginVertical: 24,
                  width: 130,
                  height: 130,
                  borderRadius: 65,
                  backgroundColor: 'white',
                  justifyContent: 'center',
                  alignItems: 'center',
                  elevation: 12,
                  borderWidth: 5,
                  borderColor: '#FFD54F',
                }}
              >
                <MaterialCommunityIcons
                  name={pendingBadges[claimIndex].icon}
                  size={70}
                  color={pendingBadges[claimIndex].color}
                />
              </Animated.View>

              <View style={styles.badgeBox}>
                <Text style={[styles.badgeName, { fontSize: 20, marginTop: 0, color: '#1E62D0' }]}>
                  {pendingBadges[claimIndex].title}
                </Text>
                <Text style={{ color: '#607D8B', fontWeight: '700', textAlign: 'center', marginTop: 6 }}>
                  {pendingBadges[claimIndex].desc}
                </Text>
              </View>

              <TouchableOpacity style={[styles.doneBtn, { backgroundColor: '#FFD54F' }]} onPress={handleClaimCurrentBadge}>
                <Text style={[styles.doneText, { color: '#37474F' }]}>
                  {claimIndex + 1 < pendingBadges.length ? 'CLAIM & NEXT BADGE' : 'CLAIM YOUR BADGE!'}
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EBF5FF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 10, paddingBottom: 15, elevation: 4, backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#D0E1FD' },
  pBarBg: { flex: 1, height: 16, backgroundColor: '#F0F0F0', borderRadius: 10, marginHorizontal: 15, overflow: 'hidden' },
  pBarFill: { height: '100%', backgroundColor: '#78C800', borderRadius: 10 },
  heartBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF1F0', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15 },
  heartText: { marginLeft: 5, fontWeight: '900', color: '#FF5252', fontSize: 16 },
  practiceBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6F2FF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15, borderWidth: 1.5, borderColor: '#D0E1FD' },
  practiceBadgeText: { fontSize: 14, fontWeight: '900', color: '#1E62D0' },
  bgDecorations: { ...StyleSheet.absoluteFillObject, zIndex: 0 },
  bgDecorLetter: { position: 'absolute', fontWeight: '900', fontSize: 34, opacity: 0.1 },
  bgCircle: { position: 'absolute', opacity: 0.15 },
  gameBox: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  instruction: { fontSize: 24, fontWeight: '900', color: '#1E62D0', textAlign: 'center', marginBottom: 20, lineHeight: 32 },
  gameCard: { width: '100%', backgroundColor: 'white', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 2, borderColor: '#D0E1FD', borderBottomWidth: 6, borderBottomColor: '#B5D3F7', elevation: 3 },
  gameCardLarge: { width: '100%', height: '92%', backgroundColor: 'white', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 2, borderColor: '#D0E1FD', borderBottomWidth: 6, borderBottomColor: '#B5D3F7', elevation: 3 },
  focusContainer: { width: 150, height: 150, borderRadius: 75, backgroundColor: '#F8F9FA', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#E2E8F0', marginBottom: 25, overflow: 'hidden' },
  focusImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  bigFocusText: { fontSize: 52, fontWeight: '900', color: '#1E62D0', textAlign: 'center' },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 10 },
  optionsColumn: { width: '100%', gap: 12, marginTop: 10 },
  tactileOptionLong: { width: '100%', height: 58, borderRadius: 20, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#D0E1FD', borderBottomWidth: 5, borderBottomColor: '#B5D3F7' },
  tactileIconOption: { width: '30%', height: 75, borderRadius: 20, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#D0E1FD', borderBottomWidth: 5, borderBottomColor: '#B5D3F7', overflow: 'hidden' },
  choiceImage: { width: '100%', height: '100%', resizeMode: 'cover', borderRadius: 18 },
  optionTextLong: { fontSize: 20, fontWeight: '900', color: '#4A5568' },
  soundButton: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#4D96FF', justifyContent: 'center', alignItems: 'center', borderBottomWidth: 5, borderBottomColor: '#1E62D0' },
  studentOptionalImageContainer: { width: 90, height: 90, borderRadius: 16, borderWidth: 2, borderColor: '#D0E1FD', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  studentOptionalImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  micCircleButton: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#FF6B6B', justifyContent: 'center', alignItems: 'center', borderBottomWidth: 5, borderBottomColor: '#E04A4A', marginBottom: 15 },
  speakingBox: { backgroundColor: '#F8F9FA', paddingVertical: 20, paddingHorizontal: 25, borderRadius: 20, marginBottom: 25, borderWidth: 2, borderColor: '#E2E8F0' },
  speakingText: { fontSize: 26, fontWeight: '900', color: '#1E62D0', textAlign: 'center' },
  centerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  feedbackCard: { width: width * 0.85, padding: 30, borderRadius: 35, alignItems: 'center', elevation: 20 },
  feedbackText: { color: 'white', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  xpGain: { color: 'white', fontSize: 18, fontWeight: 'bold', marginTop: 5 },
  popBtn: { backgroundColor: 'white', paddingHorizontal: 50, paddingVertical: 15, borderRadius: 25, marginTop: 25, borderWidth: 1, borderColor: '#E2E8F0' },
  rewardOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 30 },
  rewardCard: { borderRadius: 50, padding: 30, alignItems: 'center', width: '100%' },
  rewardTitle: { color: 'white', fontSize: 32, fontWeight: '900', marginTop: 10 },
  rewardXP: { color: 'white', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 10 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginVertical: 20, backgroundColor: 'rgba(255,255,255,0.2)', padding: 15, borderRadius: 20 },
  statItem: { alignItems: 'center' },
  statLabel: { color: 'white', fontSize: 10, fontWeight: 'bold', opacity: 0.8 },
  statVal: { color: 'white', fontSize: 18, fontWeight: '900' },
  badgeBox: { backgroundColor: 'white', padding: 20, borderRadius: 30, alignItems: 'center', width: '100%', elevation: 5 },
  badgeName: { fontWeight: '900', color: '#455A64', marginTop: 10, fontSize: 16, textAlign: 'center' },
  doneBtn: { backgroundColor: 'white', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 25, marginTop: 24 },
  doneText: { color: '#FFA000', fontWeight: '900', fontSize: 17 },
  storyScrollView: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  storyHeaderTitle: { fontSize: 28, fontWeight: '900', color: '#1E62D0', textAlign: 'center', marginBottom: 4 },
  storySceneFrame: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'white', padding: 25, borderRadius: 24, borderWidth: 2, borderColor: '#D0E1FD', marginBottom: 20, width: '100%' },
  storyIllustration: { width: '100%', height: 150, borderRadius: 18, resizeMode: 'cover' },
  sentenceWrapper: { width: '100%', backgroundColor: 'white', borderRadius: 20, padding: 20, borderWidth: 2, borderColor: '#D0E1FD', marginBottom: 15 },
  wordPillContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  wordPill: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: '#E2E8F0' },
  activeWordPill: { backgroundColor: '#FFD93D', borderColor: '#E2C010' },
  wordText: { fontSize: 20, fontWeight: '800', color: '#2D3748' },
  activeWordText: { color: '#000000' },
  storyGuideText: { fontSize: 15, color: '#718096', textAlign: 'center', marginHorizontal: 10, marginBottom: 20, fontWeight: '700' },
  storySpeakBtn: { flexDirection: 'row', backgroundColor: '#1E62D0', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 20, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#124190', marginBottom: 25 },
  storySpeakBtnText: { color: 'white', fontSize: 16, fontWeight: '900' },
  storyNavControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginTop: 10 },
  storyNavPill: { width: 60, height: 50, borderRadius: 16, backgroundColor: 'white', borderWidth: 2, borderColor: '#D0E1FD', justifyContent: 'center', alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#B5D3F7' },
  startQuizBtn: { backgroundColor: '#FF6B6B', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 16, borderBottomWidth: 4, borderBottomColor: '#E04A4A' },
  startQuizBtnText: { color: 'white', fontSize: 18, fontWeight: '900' },
  introContainer: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center', zIndex: 5 },
  introCard: { width: '100%', backgroundColor: 'white', borderRadius: 35, padding: 30, alignItems: 'center', borderWidth: 2, borderColor: '#D0E1FD', borderBottomWidth: 8, borderBottomColor: '#B5D3F7', elevation: 4 },
  introIconFrame: { width: 150, height: 150, borderRadius: 75, backgroundColor: '#F8F9FA', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#E2E8F0', marginBottom: 20 },
  introTitle: { fontSize: 30, fontWeight: '900', color: '#1E62D0', textAlign: 'center', marginBottom: 12, lineHeight: 38 },
  introDescription: { fontSize: 18, fontWeight: '800', color: '#718096', textAlign: 'center', lineHeight: 25, marginBottom: 30 },
  introButton: { width: '90%', height: 60, borderRadius: 30, backgroundColor: '#E04A4A', justifyContent: 'flex-start' },
  introButtonInner: { flex: 1, height: 54, borderRadius: 30, backgroundColor: '#FF6B6B', flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  introButtonText: { fontSize: 20, fontWeight: '950', color: '#FFFFFF' },
  matchingBoard: { width: 290, height: 360, alignSelf: 'center', position: 'relative', backgroundColor: '#FFFFFF', marginTop: 10 },
  nodeContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#E2E8F0', borderStyle: 'solid', elevation: 3, position: 'absolute' },
  nodeSelectedGlow: { borderWidth: 4, borderColor: '#FFD93D' },
  letterNodeText: { fontSize: 32, fontWeight: '900' },
  drawnLineSegment: { position: 'absolute', height: 8, borderRadius: 4, zIndex: 5 },
  centerSectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 20 },
});

export default LessonScreen;
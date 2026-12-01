export type UserRole = 'student' | 'teacher';

export interface UserAccount {
  docId: string;
  email: string;
  name: string;
  password: string;
  role: UserRole;
  createdAt?: string;
  // Teacher fields
  teacherId?: string | null;
  teacherCode?: string | null;
  // Student fields
  room?: string;
  teacherName?: string | null;
  enrollmentStatus?: 'none' | 'pending' | 'approved';
  pendingTeacherId?: string | null;
  pendingTeacherName?: string | null;
  points?: number;
  streak?: number;
  lastActivityDate?: string | null;
  badges?: string[];
  completedLevels?: number[];
  unlockedLevels?: number[];
  completedActivitiesCount?: number;
  lastCompletedLevel?: number | null;
  progress?: number;
  levelBestScores?: Record<string, number>;
  levelBestXP?: Record<string, number>;
  feedback?: string;
  feedbackStatus?: string;
  feedbackTeacherName?: string;
  feedbackUpdatedAt?: string;
}

export interface Room {
  id: string;
  name: string;
  color: string;
  teacherId: string | null;
  createdAt?: string;
}

export interface PublishedLevel {
  id: string;
  roomName: string;
  level: number;
  teacherId: string | null;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LetterPair {
  pairId?: string;
  uppercase: string;
  lowercase: string;
}

export interface PicturePair {
  emoji: string;
  word: string;
}

export interface WordPair {
  wordA: string;
  wordB: string;
}

export interface NumberPair {
  num: string;
  word: string;
}

export interface SoundItem {
  id: string;
  word: string;
  distractor1: string;
  distractor2: string;
}

export type VoiceSourceMode = 'ai' | 'teacher';

export interface StorySentence {
  id: string;
  text: string;
  illustrationUri: string | null;
  vocabWords: string[];
  voiceSource?: VoiceSourceMode;
  teacherAudioUri?: string | null;
}

export type QuizItem =
  | {
      id: string;
      type: 'picture_comp' | 'sequence';
      question: string;
      choices: string[];
      correctIndex: number;
    }
  | {
      id: string;
      type: 'vocab_match';
      question: string;
      choice1Uri: string | null;
      choice2Uri: string | null;
      choice3Uri: string | null;
      correctIndex: number;
    }
  | {
      id: string;
      type: 'read_aloud';
      targetSentence: string;
      voiceSource?: VoiceSourceMode;
      teacherAudioUri?: string | null;
    };

export type ReadingActivityMode = 'ai_voice' | 'independent';

export interface StoryContent {
  title: string;
  sentences: StorySentence[];
  quizzes: QuizItem[];
  readingMode?: ReadingActivityMode;
  readingSaved?: boolean;
  quizSaved?: boolean;
}

export interface LevelModuleData {
  letter?: { pairs: LetterPair[]; isPublished?: boolean; updatedAt?: string };
  picture?: { pairs: PicturePair[]; updatedAt?: string };
  word?: { pairs: WordPair[]; updatedAt?: string };
  number?: { pairs: NumberPair[]; updatedAt?: string };
  sound?: { items: SoundItem[]; updatedAt?: string };
  story?: StoryContent & { updatedAt?: string };
}

export interface StudentRequest {
  id: string;
  teacherId: string;
  teacherName: string;
  studentDocId: string;
  studentEmail: string;
  studentName: string;
  status: 'pending' | 'approved' | 'declined';
  assignedRoom?: string;
  requestedAt: string;
  reviewedAt?: string;
}

export interface GameHistoryEntry {
  id: string;
  studentDocId: string;
  studentEmail: string;
  studentName: string;
  teacherId: string | null;
  room: string;
  levelId: number;
  score: number;
  xpEarned: number;
  isNewBest: boolean;
  livesRemaining: number;
  playedAt: string;
}

export interface FeedbackEntry {
  id: string;
  studentDocId: string;
  studentEmail: string;
  studentName: string;
  teacherId: string | null;
  teacherName: string;
  senderRole: 'teacher' | 'student';
  senderName: string;
  statusTag: string;
  message: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BadgeDetail {
  id: string;
  title: string;
  desc: string;
  icon: 'rocket-launch' | 'fire' | 'crown' | 'compass' | 'star-circle' | 'trophy-variant';
  color: string;
  halo: string;
}

export type ScreenName =
  | 'Tutorial'
  | 'Welcome'
  | 'RoleSelection'
  | 'Login'
  | 'MainTabs'
  | 'LessonScreen'
  | 'TeacherTabs'
  | 'StudentDetail'
  | 'RoomDetail'
  | 'CreateModule'
  | 'LetterRecognition'
  | 'PictureMatching'
  | 'WordMatching'
  | 'NumberWordMatching'
  | 'Storytelling'
  | 'SoundMatching'
  | 'Analytics';

export interface RouteEntry {
  name: ScreenName;
  params?: Record<string, unknown>;
}

export interface NavigationProp {
  navigate: (name: ScreenName, params?: Record<string, unknown>) => void;
  replace: (name: ScreenName, params?: Record<string, unknown>) => void;
  goBack: () => void;
}

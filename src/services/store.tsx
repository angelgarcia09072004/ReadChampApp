import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import {
  UserAccount,
  UserRole,
  Room,
  PublishedLevel,
  ReadingActivityMode,
  LetterPair,
  PicturePair,
  WordPair,
  NumberPair,
  SoundItem,
  StoryContent,
  StudentRequest,
  GameHistoryEntry,
  FeedbackEntry,
  BadgeDetail,
} from '../types';
import { COLORS } from '../theme';

const SESSION_KEY = 'readchamp_current_user_doc_id';

export const getBadgeDetails = (badgeId: string): BadgeDetail => {
  if (badgeId === 'streak_first_game') {
    return {
      id: badgeId,
      title: 'First Adventure!',
      desc: 'Completed your very first reading game!',
      icon: 'rocket-launch',
      color: '#4FC3F7',
      halo: 'rgba(79, 195, 247, 0.22)',
    };
  }
  if (badgeId === 'streak_3_days') {
    return {
      id: badgeId,
      title: '3-Day Flame!',
      desc: 'Played 3 days in a row!',
      icon: 'fire',
      color: '#FF7043',
      halo: 'rgba(255, 112, 67, 0.22)',
    };
  }
  if (badgeId === 'streak_7_days') {
    return {
      id: badgeId,
      title: 'Weekly Champ!',
      desc: 'Maintained a 7-day learning streak!',
      icon: 'crown',
      color: '#AB47BC',
      halo: 'rgba(171, 71, 188, 0.22)',
    };
  }
  const expMatch = badgeId.match(/^lvl_(\d+)_explorer$/);
  if (expMatch) {
    return {
      id: badgeId,
      title: `Level ${expMatch[1]} Explorer`,
      desc: `Completed Level ${expMatch[1]}!`,
      icon: 'compass',
      color: '#66BB6A',
      halo: 'rgba(102, 187, 106, 0.22)',
    };
  }
  const starMatch = badgeId.match(/^lvl_(\d+)_superstar$/);
  if (starMatch) {
    return {
      id: badgeId,
      title: `Level ${starMatch[1]} Superstar`,
      desc: `Finished Level ${starMatch[1]} with all 5 hearts!`,
      icon: 'star-circle',
      color: '#FFA000',
      halo: 'rgba(255, 213, 79, 0.28)',
    };
  }
  return {
    id: badgeId,
    title: badgeId,
    desc: 'Awesome achievement!',
    icon: 'trophy-variant',
    color: '#FFA000',
    halo: 'rgba(255, 213, 79, 0.25)',
  };
};

export interface LevelDocRecord {
  id: string;
  roomName: string;
  levelId: number;
  moduleType: string;
  teacherId?: string | null;
  pairs?: unknown[];
  items?: SoundItem[];
  title?: string;
  sentences?: StoryContent['sentences'];
  quizzes?: StoryContent['quizzes'];
  readingMode?: ReadingActivityMode;
  readingSaved?: boolean;
  quizSaved?: boolean;
  isPublished?: boolean;
  updatedAt?: string;
}

interface StoreData {
  users: Record<string, UserAccount>;
  rooms: Room[];
  publishedLevels: Record<string, PublishedLevel>;
  levelDocs: Record<string, LevelDocRecord>;
  studentRequests: Record<string, StudentRequest>;
  gameHistory: GameHistoryEntry[];
  feedbacks: FeedbackEntry[];
}

const DEFAULT_FALLBACK_ROOMS: Room[] = [
  { id: '1', name: 'ROOM 1', color: COLORS.primary, teacherId: null },
  { id: '2', name: 'ROOM 2', color: COLORS.secondary, teacherId: null },
  { id: '3', name: 'ROOM 3', color: COLORS.success, teacherId: null },
];

const createEmptyStoreData = (): StoreData => ({
  users: {},
  rooms: DEFAULT_FALLBACK_ROOMS,
  publishedLevels: {},
  levelDocs: {},
  studentRequests: {},
  gameHistory: [],
  feedbacks: [],
});

const loadInitialSessionId = (): string | null => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

const toIsoString = (val: unknown): string | undefined => {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return new Date(val).toISOString();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') {
    const maybe = val as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      return maybe.toDate().toISOString();
    }
    if (typeof maybe.seconds === 'number') {
      return new Date(maybe.seconds * 1000).toISOString();
    }
  }
  return undefined;
};

const stripUndefined = <T,>(obj: T): T => {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    });
    return result as T;
  }
  return obj;
};

const mapFirestoreUser = (docId: string, raw: Record<string, unknown>): UserAccount => {
  const email = typeof raw.email === 'string' ? raw.email : '';
  const resolvedName =
    (typeof raw.name === 'string' && raw.name) ||
    (typeof raw.fullName === 'string' && raw.fullName) ||
    email.split('@')[0] ||
    'User';
  const role: UserRole = raw.role === 'teacher' ? 'teacher' : 'student';

  return {
    docId,
    email,
    name: resolvedName,
    password: typeof raw.password === 'string' ? raw.password : '',
    role,
    createdAt: toIsoString(raw.createdAt),
    teacherId: (raw.teacherId as string | null | undefined) ?? null,
    teacherCode: (raw.teacherCode as string | null | undefined) ?? null,
    room: (raw.room as string | undefined) ?? (role === 'student' ? 'Unassigned' : undefined),
    teacherName: (raw.teacherName as string | null | undefined) ?? null,
    enrollmentStatus:
      (raw.enrollmentStatus as UserAccount['enrollmentStatus'] | undefined) ??
      (role === 'student' ? 'none' : undefined),
    pendingTeacherId: (raw.pendingTeacherId as string | null | undefined) ?? null,
    pendingTeacherName: (raw.pendingTeacherName as string | null | undefined) ?? null,
    points: typeof raw.points === 'number' ? raw.points : 0,
    streak: typeof raw.streak === 'number' ? raw.streak : 0,
    lastActivityDate: (raw.lastActivityDate as string | null | undefined) ?? null,
    badges: Array.isArray(raw.badges) ? (raw.badges as string[]) : [],
    completedLevels: Array.isArray(raw.completedLevels) ? (raw.completedLevels as number[]) : [],
    unlockedLevels: Array.isArray(raw.unlockedLevels) ? (raw.unlockedLevels as number[]) : [1],
    completedActivitiesCount:
      typeof raw.completedActivitiesCount === 'number' ? raw.completedActivitiesCount : 0,
    lastCompletedLevel:
      typeof raw.lastCompletedLevel === 'number' ? raw.lastCompletedLevel : null,
    progress: typeof raw.progress === 'number' ? raw.progress : 0,
    levelBestScores:
      raw.levelBestScores && typeof raw.levelBestScores === 'object'
        ? (raw.levelBestScores as Record<string, number>)
        : {},
    levelBestXP:
      raw.levelBestXP && typeof raw.levelBestXP === 'object'
        ? (raw.levelBestXP as Record<string, number>)
        : {},
    feedback: typeof raw.feedback === 'string' ? raw.feedback : undefined,
    feedbackStatus: typeof raw.feedbackStatus === 'string' ? raw.feedbackStatus : undefined,
    feedbackTeacherName:
      typeof raw.feedbackTeacherName === 'string' ? raw.feedbackTeacherName : undefined,
    feedbackUpdatedAt: toIsoString(raw.feedbackUpdatedAt),
  };
};

export const cleanRoomKey = (roomName: string): string =>
  (roomName || 'ROOM 1').replace(/[^a-z0-9]/gi, '_');

export const emailToDocId = (email: string): string =>
  email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');

interface ReadChampContextValue {
  data: StoreData;
  currentUser: UserAccount | null;
  allUsers: UserAccount[];
  allStudents: UserAccount[];
  allTeachers: UserAccount[];
  isLoading: boolean;
  firebaseError: string | null;
  signInOrRegister: (params: {
    email: string;
    password: string;
    fullName: string;
    selectedRole: UserRole;
    overrideRole?: UserRole;
  }) => Promise<
    | { ok: true; user: UserAccount }
    | { ok: false; error: string }
    | { ok: false; roleMismatch: true; existingRole: UserRole; email: string }
  >;
  logout: () => void;
  addRoom: (roomName: string, teacherId: string | null) => void;
  deleteRoom: (roomId: string) => void;
  assignStudentToRoom: (
    studentDocId: string,
    roomName: string,
    teacher: { teacherId: string; teacherCode?: string | null; name: string }
  ) => void;
  removeStudentFromClass: (studentDocId: string) => void;
  sendTeacherRequest: (studentDocId: string, teacher: UserAccount) => 'approved' | 'pending';
  approveStudentRequest: (reqId: string, chosenRoom: string, teacherName: string) => void;
  declineStudentRequest: (reqId: string) => void;
  addLevelForRoom: (roomName: string, teacherId: string | null) => number;
  togglePublishLevel: (
    roomName: string,
    levelNum: number,
    teacherId: string | null,
    nextState?: boolean
  ) => void;
  saveLetterModule: (roomName: string, levelId: number, pairs: LetterPair[], publish?: boolean) => void;
  savePictureModule: (roomName: string, levelId: number, pairs: PicturePair[]) => void;
  saveWordModule: (roomName: string, levelId: number, pairs: WordPair[]) => void;
  saveNumberModule: (roomName: string, levelId: number, pairs: NumberPair[]) => void;
  saveSoundModule: (roomName: string, levelId: number, items: SoundItem[]) => void;
  saveStoryModule: (
    roomName: string,
    levelId: number,
    teacherId: string | null,
    mode: 'reading' | 'quiz',
    payload: Partial<StoryContent>
  ) => void;
  recordLevelCompletion: (params: {
    levelId: number;
    score: number;
    xpEarned: number;
    lives: number;
  }) => {
    awardedXP: number;
    isNewBest: boolean;
    newlyUnlockedBadges: BadgeDetail[];
  };
  claimBadge: (studentDocId: string, badgeId: string) => void;
  sendFeedback: (params: {
    studentDocId: string;
    teacherId: string | null;
    teacherName: string;
    statusTag: string;
    message: string;
    editingFeedbackId?: string | null;
  }) => void;
  resetStudentProgress: (studentDocId: string) => void;
}

const ReadChampContext = createContext<ReadChampContextValue | null>(null);

export const ReadChampProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<StoreData>(createEmptyStoreData);
  const [sessionDocId, setSessionDocId] = useState<string | null>(loadInitialSessionId);
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);
  const roomsInFirestoreRef = useRef(false);

  const reportFirestoreError = useCallback((context: string, err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Firestore error (${context}):`, err);
    setFirebaseError(`Database sync issue (${context}): ${msg}`);
  }, []);

  useEffect(() => {
    try {
      if (sessionDocId) localStorage.setItem(SESSION_KEY, sessionDocId);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }, [sessionDocId]);

  useEffect(() => {
    let settled = false;
    const markSettled = () => {
      if (!settled) {
        settled = true;
        setIsLoading(false);
      }
    };

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const nextUsers: Record<string, UserAccount> = {};
        snap.docs.forEach((docSnap) => {
          nextUsers[docSnap.id] = mapFirestoreUser(
            docSnap.id,
            docSnap.data() as Record<string, unknown>
          );
        });
        setData((prev) => ({ ...prev, users: nextUsers }));
        setFirebaseError(null);
        markSettled();
      },
      (err) => {
        reportFirestoreError('users', err);
        markSettled();
      }
    );

    const unsubRooms = onSnapshot(
      collection(db, 'rooms'),
      (snap) => {
        roomsInFirestoreRef.current = !snap.empty;
        const nextRooms: Room[] = snap.docs.map((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            name: typeof raw.name === 'string' ? raw.name : 'ROOM 1',
            color: typeof raw.color === 'string' ? raw.color : COLORS.primary,
            teacherId: (raw.teacherId as string | null | undefined) ?? null,
            createdAt: toIsoString(raw.createdAt),
          };
        });
        setData((prev) => ({
          ...prev,
          rooms: nextRooms.length > 0 ? nextRooms : DEFAULT_FALLBACK_ROOMS,
        }));
      },
      (err) => reportFirestoreError('rooms', err)
    );

    const unsubPublished = onSnapshot(
      collection(db, 'published_levels'),
      (snap) => {
        const nextPub: Record<string, PublishedLevel> = {};
        snap.docs.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          nextPub[docSnap.id] = {
            id: docSnap.id,
            roomName:
              (typeof raw.roomName === 'string' && raw.roomName) ||
              (typeof raw.room === 'string' && raw.room) ||
              'ROOM 1',
            level: Number(raw.level ?? raw.levelId ?? 1),
            teacherId: (raw.teacherId as string | null | undefined) ?? null,
            isPublished: Boolean(raw.isPublished),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        setData((prev) => ({ ...prev, publishedLevels: nextPub }));
      },
      (err) => reportFirestoreError('published_levels', err)
    );

    const unsubLevels = onSnapshot(
      collection(db, 'levels'),
      (snap) => {
        const nextDocs: Record<string, LevelDocRecord> = {};
        snap.docs.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          nextDocs[docSnap.id] = {
            id: docSnap.id,
            roomName:
              (typeof raw.roomName === 'string' && raw.roomName) ||
              (typeof raw.room === 'string' && raw.room) ||
              '',
            levelId: Number(raw.levelId ?? raw.level ?? 1),
            moduleType: typeof raw.moduleType === 'string' ? raw.moduleType : '',
            teacherId: (raw.teacherId as string | null | undefined) ?? null,
            pairs: Array.isArray(raw.pairs) ? raw.pairs : undefined,
            items: Array.isArray(raw.items) ? (raw.items as SoundItem[]) : undefined,
            title: typeof raw.title === 'string' ? raw.title : undefined,
            sentences: Array.isArray(raw.sentences)
              ? (raw.sentences as StoryContent['sentences'])
              : undefined,
            quizzes: Array.isArray(raw.quizzes)
              ? (raw.quizzes as StoryContent['quizzes'])
              : undefined,
            readingMode:
              raw.readingMode === 'independent'
                ? 'independent'
                : raw.readingMode === 'ai_voice'
                  ? 'ai_voice'
                  : undefined,
            readingSaved: typeof raw.readingSaved === 'boolean' ? raw.readingSaved : undefined,
            quizSaved: typeof raw.quizSaved === 'boolean' ? raw.quizSaved : undefined,
            isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : undefined,
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        setData((prev) => ({ ...prev, levelDocs: nextDocs }));
      },
      (err) => reportFirestoreError('levels', err)
    );

    const unsubRequests = onSnapshot(
      collection(db, 'student_requests'),
      (snap) => {
        const nextReqs: Record<string, StudentRequest> = {};
        snap.docs.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          nextReqs[docSnap.id] = {
            id: docSnap.id,
            teacherId: typeof raw.teacherId === 'string' ? raw.teacherId : '',
            teacherName: typeof raw.teacherName === 'string' ? raw.teacherName : 'Teacher',
            studentDocId: typeof raw.studentDocId === 'string' ? raw.studentDocId : '',
            studentEmail: typeof raw.studentEmail === 'string' ? raw.studentEmail : '',
            studentName: typeof raw.studentName === 'string' ? raw.studentName : 'Student',
            status:
              raw.status === 'approved' || raw.status === 'declined' ? raw.status : 'pending',
            assignedRoom: typeof raw.assignedRoom === 'string' ? raw.assignedRoom : undefined,
            requestedAt: toIsoString(raw.requestedAt) || new Date().toISOString(),
            reviewedAt: toIsoString(raw.reviewedAt),
          };
        });
        setData((prev) => ({ ...prev, studentRequests: nextReqs }));
      },
      (err) => reportFirestoreError('student_requests', err)
    );

    const unsubHistory = onSnapshot(
      collection(db, 'game_history'),
      (snap) => {
        const nextHist: GameHistoryEntry[] = snap.docs.map((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            studentDocId: typeof raw.studentDocId === 'string' ? raw.studentDocId : '',
            studentEmail: typeof raw.studentEmail === 'string' ? raw.studentEmail : '',
            studentName: typeof raw.studentName === 'string' ? raw.studentName : 'Student',
            teacherId: (raw.teacherId as string | null | undefined) ?? null,
            room: typeof raw.room === 'string' ? raw.room : 'Unassigned',
            levelId: Number(raw.levelId ?? raw.level ?? 1),
            score: typeof raw.score === 'number' ? raw.score : 0,
            xpEarned: typeof raw.xpEarned === 'number' ? raw.xpEarned : 0,
            isNewBest: Boolean(raw.isNewBest),
            livesRemaining: typeof raw.livesRemaining === 'number' ? raw.livesRemaining : 5,
            playedAt: toIsoString(raw.playedAt) || new Date().toISOString(),
          };
        });
        setData((prev) => ({ ...prev, gameHistory: nextHist }));
      },
      (err) => reportFirestoreError('game_history', err)
    );

    const unsubFeedbacks = onSnapshot(
      collection(db, 'feedbacks'),
      (snap) => {
        const nextFb: FeedbackEntry[] = snap.docs.map((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            studentDocId: typeof raw.studentDocId === 'string' ? raw.studentDocId : '',
            studentEmail: typeof raw.studentEmail === 'string' ? raw.studentEmail : '',
            studentName: typeof raw.studentName === 'string' ? raw.studentName : 'Student',
            teacherId: (raw.teacherId as string | null | undefined) ?? null,
            teacherName: typeof raw.teacherName === 'string' ? raw.teacherName : 'Teacher',
            senderRole: raw.senderRole === 'student' ? 'student' : 'teacher',
            senderName: typeof raw.senderName === 'string' ? raw.senderName : 'Teacher',
            statusTag: typeof raw.statusTag === 'string' ? raw.statusTag : 'FEEDBACK',
            message: typeof raw.message === 'string' ? raw.message : '',
            createdAt: toIsoString(raw.createdAt) || new Date().toISOString(),
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        setData((prev) => ({ ...prev, feedbacks: nextFb }));
      },
      (err) => reportFirestoreError('feedbacks', err)
    );

    return () => {
      unsubUsers();
      unsubRooms();
      unsubPublished();
      unsubLevels();
      unsubRequests();
      unsubHistory();
      unsubFeedbacks();
    };
  }, [reportFirestoreError]);

  const currentUser = sessionDocId ? data.users[sessionDocId] ?? null : null;
  const allUsers = Object.values(data.users);
  const allStudents = allUsers.filter((u) => u.role === 'student');
  const allTeachers = allUsers.filter((u) => u.role === 'teacher' && Boolean(u.teacherId));

  const makeUniqueTeacherId = useCallback((usersMap: Record<string, UserAccount>): string => {
    const used = new Set(Object.values(usersMap).map((u) => u.teacherId).filter(Boolean));
    for (let i = 0; i < 15; i++) {
      const candidate = `TCH-${Math.floor(100000 + Math.random() * 900000)}`;
      if (!used.has(candidate)) return candidate;
    }
    return `TCH-${Date.now().toString().slice(-6)}`;
  }, []);

  const makeUniqueTeacherCode = useCallback(
    (usersMap: Record<string, UserAccount>, rawName: string): string => {
      const used = new Set(Object.values(usersMap).map((u) => u.teacherCode).filter(Boolean));
      const firstToken = (rawName || 'TEACH').split(/[.\s_@-]+/)[0];
      const cleanPrefix =
        firstToken.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 8) || 'TEACH';
      for (let i = 0; i < 15; i++) {
        const candidate = `${cleanPrefix}-${Math.floor(100 + Math.random() * 900)}`;
        if (!used.has(candidate)) return candidate;
      }
      return `${cleanPrefix}-${Date.now().toString().slice(-3)}`;
    },
    []
  );

  const signInOrRegister: ReadChampContextValue['signInOrRegister'] = useCallback(
    async ({ email, password, fullName, selectedRole, overrideRole }) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const docId = emailToDocId(cleanEmail);
      const userRef = doc(db, 'users', docId);

      try {
        const snap = await getDoc(userRef);
        const existing = snap.exists()
          ? mapFirestoreUser(docId, snap.data() as Record<string, unknown>)
          : data.users[docId];

        if (existing) {
          if (existing.password && existing.password !== password) {
            return { ok: false, error: 'The password you entered does not match our records.' };
          }

          // Preserve the user's true role stored in Firebase so existing teachers/students
          // always enter the matching dashboard even if they clicked the default login path.
          const finalRole = overrideRole || existing.role || selectedRole;
          const resolvedName = cleanName || existing.name || cleanEmail.split('@')[0];
          const updated: UserAccount = {
            ...existing,
            docId,
            email: cleanEmail,
            password: existing.password || password,
            role: finalRole,
            name: resolvedName,
          };

          if (finalRole === 'teacher') {
            if (!updated.teacherId) updated.teacherId = makeUniqueTeacherId(data.users);
            if (!updated.teacherCode) {
              updated.teacherCode = makeUniqueTeacherCode(data.users, resolvedName);
            }
          } else {
            updated.room = updated.room ?? 'Unassigned';
            updated.teacherId = updated.teacherId ?? null;
            updated.enrollmentStatus = updated.enrollmentStatus ?? 'none';
            updated.points = updated.points ?? 0;
            updated.progress = updated.progress ?? 0;
            updated.unlockedLevels = updated.unlockedLevels ?? [1];
            updated.completedLevels = updated.completedLevels ?? [];
            updated.badges = updated.badges ?? [];
          }

          await setDoc(userRef, stripUndefined(updated), { merge: true });
          setData((prev) => ({
            ...prev,
            users: { ...prev.users, [docId]: updated },
          }));
          setSessionDocId(docId);
          return { ok: true, user: updated };
        }

        const defaultName = cleanName || cleanEmail.split('@')[0];
        const newUser: UserAccount = {
          docId,
          email: cleanEmail,
          name: defaultName,
          password,
          role: selectedRole,
          createdAt: new Date().toISOString(),
        };

        if (selectedRole === 'teacher') {
          newUser.teacherId = makeUniqueTeacherId(data.users);
          newUser.teacherCode = makeUniqueTeacherCode(data.users, defaultName);
        } else {
          newUser.room = 'Unassigned';
          newUser.teacherId = null;
          newUser.teacherName = null;
          newUser.enrollmentStatus = 'none';
          newUser.points = 0;
          newUser.streak = 0;
          newUser.badges = [];
          newUser.completedLevels = [];
          newUser.unlockedLevels = [1];
          newUser.progress = 0;
          newUser.levelBestScores = {};
          newUser.levelBestXP = {};
        }

        await setDoc(userRef, stripUndefined(newUser));
        setData((prev) => ({
          ...prev,
          users: { ...prev.users, [docId]: newUser },
        }));
        setSessionDocId(docId);
        return { ok: true, user: newUser };
      } catch (err) {
        reportFirestoreError('auth', err);
        return {
          ok: false,
          error:
            err instanceof Error
              ? `Unable to connect to ReadChamp database: ${err.message}`
              : 'Unable to connect to ReadChamp database.',
        };
      }
    },
    [data.users, makeUniqueTeacherCode, makeUniqueTeacherId, reportFirestoreError]
  );

  const logout = useCallback(() => {
    setSessionDocId(null);
  }, []);

  const addRoom = useCallback(
    (roomName: string, teacherId: string | null) => {
      const trimmed = roomName.trim().toUpperCase();
      if (!trimmed) return;
      const newRoom: Room = {
        id: `room_${Date.now()}`,
        name: trimmed,
        color: COLORS.primary,
        teacherId,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        rooms: [...prev.rooms, newRoom],
      }));
      void setDoc(doc(db, 'rooms', newRoom.id), stripUndefined(newRoom)).catch((err) =>
        reportFirestoreError('addRoom', err)
      );
    },
    [reportFirestoreError]
  );

  const deleteRoom = useCallback(
    (roomId: string) => {
      setData((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
      }));
      void deleteDoc(doc(db, 'rooms', roomId)).catch((err) =>
        reportFirestoreError('deleteRoom', err)
      );
    },
    [reportFirestoreError]
  );

  const assignStudentToRoom = useCallback(
    (
      studentDocId: string,
      roomName: string,
      teacher: { teacherId: string; teacherCode?: string | null; name: string }
    ) => {
      const student = data.users[studentDocId];
      if (!student) return;
      const reqId = `${teacher.teacherId}_${studentDocId}`;
      const now = new Date().toISOString();

      const updatedUserFields = {
        room: roomName,
        teacherId: teacher.teacherId,
        teacherCode: teacher.teacherCode || null,
        teacherName: teacher.name,
        enrollmentStatus: 'approved' as const,
        pendingTeacherId: null,
        pendingTeacherName: null,
      };

      const reqPayload: StudentRequest = {
        id: reqId,
        teacherId: teacher.teacherId,
        teacherName: teacher.name,
        studentDocId,
        studentEmail: student.email,
        studentName: student.name,
        status: 'approved',
        assignedRoom: roomName,
        requestedAt: data.studentRequests[reqId]?.requestedAt || now,
        reviewedAt: now,
      };

      setData((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [studentDocId]: { ...student, ...updatedUserFields },
        },
        studentRequests: {
          ...prev.studentRequests,
          [reqId]: reqPayload,
        },
      }));

      void setDoc(doc(db, 'users', studentDocId), stripUndefined(updatedUserFields), {
        merge: true,
      }).catch((err) => reportFirestoreError('assignStudentToRoom.user', err));

      void setDoc(doc(db, 'student_requests', reqId), stripUndefined(reqPayload), {
        merge: true,
      }).catch((err) => reportFirestoreError('assignStudentToRoom.req', err));
    },
    [data.studentRequests, data.users, reportFirestoreError]
  );

  const removeStudentFromClass = useCallback(
    (studentDocId: string) => {
      const student = data.users[studentDocId];
      if (!student) return;

      const clearedFields = {
        room: 'Unassigned',
        teacherId: null,
        teacherCode: null,
        teacherName: null,
        enrollmentStatus: 'none' as const,
        pendingTeacherId: null,
        pendingTeacherName: null,
      };

      setData((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [studentDocId]: { ...student, ...clearedFields },
        },
      }));

      void setDoc(doc(db, 'users', studentDocId), stripUndefined(clearedFields), {
        merge: true,
      }).catch((err) => reportFirestoreError('removeStudentFromClass', err));
    },
    [data.users, reportFirestoreError]
  );

  const sendTeacherRequest = useCallback(
    (studentDocId: string, teacher: UserAccount): 'approved' | 'pending' => {
      const student = data.users[studentDocId];
      if (!student || !teacher.teacherId) return 'pending';
      const teacherName = teacher.name || teacher.email.split('@')[0] || 'Teacher';

      if (
        student.teacherId === teacher.teacherId &&
        student.room &&
        student.room !== 'Unassigned'
      ) {
        const approvedFields = {
          enrollmentStatus: 'approved' as const,
          teacherName,
          pendingTeacherId: null,
          pendingTeacherName: null,
        };
        setData((prev) => ({
          ...prev,
          users: {
            ...prev.users,
            [studentDocId]: { ...prev.users[studentDocId], ...approvedFields },
          },
        }));
        void setDoc(doc(db, 'users', studentDocId), stripUndefined(approvedFields), {
          merge: true,
        }).catch((err) => reportFirestoreError('sendTeacherRequest.approve', err));
        return 'approved';
      }

      const reqId = `${teacher.teacherId}_${studentDocId}`;
      const now = new Date().toISOString();
      const newReq: StudentRequest = {
        id: reqId,
        teacherId: teacher.teacherId,
        teacherName,
        studentDocId,
        studentEmail: student.email,
        studentName: student.name || student.email.split('@')[0],
        status: 'pending',
        requestedAt: now,
      };
      const pendingFields = {
        pendingTeacherId: teacher.teacherId,
        pendingTeacherName: teacherName,
        enrollmentStatus: 'pending' as const,
      };

      setData((prev) => ({
        ...prev,
        studentRequests: {
          ...prev.studentRequests,
          [reqId]: newReq,
        },
        users: {
          ...prev.users,
          [studentDocId]: { ...prev.users[studentDocId], ...pendingFields },
        },
      }));

      void setDoc(doc(db, 'student_requests', reqId), stripUndefined(newReq), {
        merge: true,
      }).catch((err) => reportFirestoreError('sendTeacherRequest.req', err));

      void setDoc(doc(db, 'users', studentDocId), stripUndefined(pendingFields), {
        merge: true,
      }).catch((err) => reportFirestoreError('sendTeacherRequest.user', err));

      return 'pending';
    },
    [data.users, reportFirestoreError]
  );

  const approveStudentRequest = useCallback(
    (reqId: string, chosenRoom: string, teacherName: string) => {
      const req = data.studentRequests[reqId];
      if (!req) return;
      const student = data.users[req.studentDocId];
      const now = new Date().toISOString();

      const approvedUserFields = {
        teacherId: req.teacherId,
        teacherName,
        room: chosenRoom,
        enrollmentStatus: 'approved' as const,
        pendingTeacherId: null,
        pendingTeacherName: null,
      };

      const updatedReq: StudentRequest = {
        ...req,
        status: 'approved',
        assignedRoom: chosenRoom,
        reviewedAt: now,
      };

      setData((prev) => ({
        ...prev,
        users: student
          ? { ...prev.users, [req.studentDocId]: { ...student, ...approvedUserFields } }
          : prev.users,
        studentRequests: { ...prev.studentRequests, [reqId]: updatedReq },
      }));

      if (student) {
        void setDoc(doc(db, 'users', req.studentDocId), stripUndefined(approvedUserFields), {
          merge: true,
        }).catch((err) => reportFirestoreError('approveStudentRequest.user', err));
      }
      void setDoc(doc(db, 'student_requests', reqId), stripUndefined(updatedReq), {
        merge: true,
      }).catch((err) => reportFirestoreError('approveStudentRequest.req', err));
    },
    [data.studentRequests, data.users, reportFirestoreError]
  );

  const declineStudentRequest = useCallback(
    (reqId: string) => {
      const req = data.studentRequests[reqId];
      if (!req) return;
      const student = data.users[req.studentDocId];
      const now = new Date().toISOString();

      const declinedUserFields = {
        enrollmentStatus: 'none' as const,
        pendingTeacherId: null,
        pendingTeacherName: null,
      };

      const updatedReq: StudentRequest = {
        ...req,
        status: 'declined',
        reviewedAt: now,
      };

      setData((prev) => ({
        ...prev,
        users: student
          ? { ...prev.users, [req.studentDocId]: { ...student, ...declinedUserFields } }
          : prev.users,
        studentRequests: { ...prev.studentRequests, [reqId]: updatedReq },
      }));

      if (student) {
        void setDoc(doc(db, 'users', req.studentDocId), stripUndefined(declinedUserFields), {
          merge: true,
        }).catch((err) => reportFirestoreError('declineStudentRequest.user', err));
      }
      void setDoc(doc(db, 'student_requests', reqId), stripUndefined(updatedReq), {
        merge: true,
      }).catch((err) => reportFirestoreError('declineStudentRequest.req', err));
    },
    [data.studentRequests, data.users, reportFirestoreError]
  );

  const addLevelForRoom = useCallback(
    (roomName: string, teacherId: string | null): number => {
      const cleanRoom = cleanRoomKey(roomName);
      const existingNums = [1, 2, 3];
      Object.values(data.publishedLevels).forEach((pl) => {
        if (pl.roomName === roomName) existingNums.push(Number(pl.level));
      });
      const maxLvl = Math.max(...existingNums);
      const nextLvl = maxLvl + 1;
      const key = `${cleanRoom}_level_${nextLvl}`;
      const now = new Date().toISOString();
      const pubLevel: PublishedLevel = {
        id: key,
        roomName,
        level: nextLvl,
        teacherId,
        isPublished: false,
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        publishedLevels: { ...prev.publishedLevels, [key]: pubLevel },
      }));

      void setDoc(doc(db, 'published_levels', key), stripUndefined(pubLevel), {
        merge: true,
      }).catch((err) => reportFirestoreError('addLevelForRoom', err));

      return nextLvl;
    },
    [data.publishedLevels, reportFirestoreError]
  );

  const togglePublishLevel = useCallback(
    (roomName: string, levelNum: number, teacherId: string | null, nextState?: boolean) => {
      const cleanRoom = cleanRoomKey(roomName);
      const key = `${cleanRoom}_level_${levelNum}`;
      const current = data.publishedLevels[key]?.isPublished ?? levelNum === 1;
      const resolved = nextState !== undefined ? nextState : !current;
      const now = new Date().toISOString();
      const pubLevel: PublishedLevel = {
        id: key,
        roomName,
        level: levelNum,
        teacherId,
        isPublished: resolved,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        publishedLevels: { ...prev.publishedLevels, [key]: pubLevel },
      }));

      void setDoc(doc(db, 'published_levels', key), stripUndefined(pubLevel), {
        merge: true,
      }).catch((err) => reportFirestoreError('togglePublishLevel', err));
    },
    [data.publishedLevels, reportFirestoreError]
  );

  const saveLetterModule = useCallback(
    (roomName: string, levelId: number, pairs: LetterPair[], publish = true) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `letter_${cleanRoom}_lvl_${levelId}`;
      const pubKey = `${cleanRoom}_level_${levelId}`;
      const now = new Date().toISOString();

      const levelDoc: LevelDocRecord = {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'letter_recognition',
        pairs,
        isPublished: publish,
        updatedAt: now,
      };

      const pubDoc: PublishedLevel | null = publish
        ? {
            id: pubKey,
            roomName,
            level: levelId,
            teacherId: data.publishedLevels[pubKey]?.teacherId ?? null,
            isPublished: true,
            updatedAt: now,
          }
        : null;

      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: levelDoc },
        ...(pubDoc
          ? { publishedLevels: { ...prev.publishedLevels, [pubKey]: pubDoc } }
          : {}),
      }));

      void setDoc(doc(db, 'levels', docKey), stripUndefined(levelDoc), { merge: true }).catch(
        (err) => reportFirestoreError('saveLetterModule.level', err)
      );

      if (pubDoc) {
        void setDoc(doc(db, 'published_levels', pubKey), stripUndefined(pubDoc), {
          merge: true,
        }).catch((err) => reportFirestoreError('saveLetterModule.publish', err));
      }
    },
    [data.publishedLevels, reportFirestoreError]
  );

  const savePictureModule = useCallback(
    (roomName: string, levelId: number, pairs: PicturePair[]) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `picture_${cleanRoom}_lvl_${levelId}`;
      const levelDoc: LevelDocRecord = {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'picture_matching',
        pairs,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: levelDoc },
      }));
      void setDoc(doc(db, 'levels', docKey), stripUndefined(levelDoc), { merge: true }).catch(
        (err) => reportFirestoreError('savePictureModule', err)
      );
    },
    [reportFirestoreError]
  );

  const saveWordModule = useCallback(
    (roomName: string, levelId: number, pairs: WordPair[]) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `word_${cleanRoom}_lvl_${levelId}`;
      const levelDoc: LevelDocRecord = {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'word_matching',
        pairs,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: levelDoc },
      }));
      void setDoc(doc(db, 'levels', docKey), stripUndefined(levelDoc), { merge: true }).catch(
        (err) => reportFirestoreError('saveWordModule', err)
      );
    },
    [reportFirestoreError]
  );

  const saveNumberModule = useCallback(
    (roomName: string, levelId: number, pairs: NumberPair[]) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `number_${cleanRoom}_lvl_${levelId}`;
      const levelDoc: LevelDocRecord = {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'number_matching',
        pairs,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: levelDoc },
      }));
      void setDoc(doc(db, 'levels', docKey), stripUndefined(levelDoc), { merge: true }).catch(
        (err) => reportFirestoreError('saveNumberModule', err)
      );
    },
    [reportFirestoreError]
  );

  const saveSoundModule = useCallback(
    (roomName: string, levelId: number, items: SoundItem[]) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `sound_${cleanRoom}_lvl_${levelId}`;
      const levelDoc: LevelDocRecord = {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'sound_matching',
        items,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: levelDoc },
      }));
      void setDoc(doc(db, 'levels', docKey), stripUndefined(levelDoc), { merge: true }).catch(
        (err) => reportFirestoreError('saveSoundModule', err)
      );
    },
    [reportFirestoreError]
  );

  const saveStoryModule = useCallback(
    (
      roomName: string,
      levelId: number,
      teacherId: string | null,
      mode: 'reading' | 'quiz',
      payload: Partial<StoryContent>
    ) => {
      const cleanRoom = cleanRoomKey(roomName);
      const docKey = `story_${cleanRoom}_lvl_${levelId}`;
      const existing: LevelDocRecord = data.levelDocs[docKey] || {
        id: docKey,
        roomName,
        levelId,
        moduleType: 'storytelling',
      };

      const nextDoc: LevelDocRecord = {
        ...existing,
        teacherId,
        ...(payload.readingMode ? { readingMode: payload.readingMode } : {}),
        ...(mode === 'reading'
          ? {
              title: payload.title,
              sentences: payload.sentences,
              readingSaved: true,
            }
          : {
              quizzes: payload.quizzes,
              quizSaved: true,
            }),
        updatedAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        levelDocs: { ...prev.levelDocs, [docKey]: nextDoc },
      }));

      void setDoc(doc(db, 'levels', docKey), stripUndefined(nextDoc), { merge: true }).catch(
        (err) => reportFirestoreError('saveStoryModule', err)
      );
    },
    [data.levelDocs, reportFirestoreError]
  );

  const recordLevelCompletion: ReadChampContextValue['recordLevelCompletion'] = useCallback(
    ({ levelId, score, xpEarned, lives }) => {
      const computedScore = score + lives * 50;
      const potentialXP = xpEarned + 20 + lives * 5;

      if (!sessionDocId || !data.users[sessionDocId]) {
        const eligibleIds = [`lvl_${levelId}_explorer`, 'streak_first_game'];
        if (lives === 5) eligibleIds.push(`lvl_${levelId}_superstar`);
        return {
          awardedXP: potentialXP,
          isNewBest: true,
          newlyUnlockedBadges: eligibleIds.map(getBadgeDetails),
        };
      }

      const currentData = data.users[sessionDocId];
      const bestScoresMap = currentData.levelBestScores || {};
      const bestXPMap = currentData.levelBestXP || {};
      const lvlKey = String(levelId);
      const isFirstPlay = bestScoresMap[lvlKey] === undefined;
      const prevBestScore = Number(bestScoresMap[lvlKey] || 0);
      const prevBestXP = Number(bestXPMap[lvlKey] || 0);

      const isNewBest = isFirstPlay || computedScore > prevBestScore;
      const deltaXP = isNewBest
        ? Math.max(isFirstPlay ? potentialXP : 10, potentialXP - prevBestXP)
        : 0;
      const newTotalPoints = (currentData.points || 0) + deltaXP;

      const now = new Date();
      const toDateKey = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
      const todayKey = toDateKey(now);
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const yesterdayKey = toDateKey(yesterday);

      const lastDate = currentData.lastActivityDate || null;
      let newStreak = currentData.streak || 0;
      if (lastDate === todayKey) newStreak = Math.max(newStreak, 1);
      else if (lastDate === yesterdayKey) newStreak = newStreak + 1;
      else newStreak = 1;

      const prevCompleted = Array.isArray(currentData.completedLevels)
        ? currentData.completedLevels
        : [];
      const updatedCompleted = [...new Set([...prevCompleted, Number(levelId)])].sort(
        (a, b) => a - b
      );
      const prevUnlocked = Array.isArray(currentData.unlockedLevels)
        ? currentData.unlockedLevels
        : [1];
      const updatedUnlocked = [
        ...new Set([...prevUnlocked, 1, Number(levelId), Number(levelId) + 1]),
      ].sort((a, b) => a - b);

      const existingBadges = Array.isArray(currentData.badges) ? currentData.badges : [];
      const eligibleIds = [`lvl_${levelId}_explorer`, 'streak_first_game'];
      if (lives === 5) eligibleIds.push(`lvl_${levelId}_superstar`);
      if (newStreak >= 3) eligibleIds.push('streak_3_days');
      if (newStreak >= 7) eligibleIds.push('streak_7_days');

      const newlyUnlockedBadges = eligibleIds
        .filter((id) => !existingBadges.includes(id))
        .map(getBadgeDetails);

      const userProgressUpdates = {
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
      };

      const historyPayload = {
        studentDocId: sessionDocId,
        studentEmail: currentData.email || '',
        studentName: currentData.name || 'Student',
        teacherId: currentData.teacherId || null,
        room: currentData.room || 'Unassigned',
        levelId: Number(levelId),
        score: computedScore,
        xpEarned: deltaXP,
        isNewBest,
        livesRemaining: lives,
        playedAt: now.toISOString(),
      };

      const optimisticHistoryEntry: GameHistoryEntry = {
        id: `hist_${Date.now()}`,
        ...historyPayload,
      };

      setData((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [sessionDocId]: {
            ...prev.users[sessionDocId],
            ...userProgressUpdates,
          },
        },
        gameHistory: [optimisticHistoryEntry, ...prev.gameHistory],
      }));

      void setDoc(doc(db, 'users', sessionDocId), stripUndefined(userProgressUpdates), {
        merge: true,
      }).catch((err) => reportFirestoreError('recordLevelCompletion.user', err));

      void addDoc(collection(db, 'game_history'), stripUndefined(historyPayload)).catch((err) =>
        reportFirestoreError('recordLevelCompletion.history', err)
      );

      return { awardedXP: deltaXP, isNewBest, newlyUnlockedBadges };
    },
    [data.users, reportFirestoreError, sessionDocId]
  );

  const claimBadge = useCallback(
    (studentDocId: string, badgeId: string) => {
      const student = data.users[studentDocId];
      if (!student) return;
      const current = Array.isArray(student.badges) ? student.badges : [];
      if (current.includes(badgeId)) return;
      const nextBadges = [...current, badgeId];

      setData((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [studentDocId]: { ...student, badges: nextBadges },
        },
      }));

      void setDoc(doc(db, 'users', studentDocId), { badges: nextBadges }, { merge: true }).catch(
        (err) => reportFirestoreError('claimBadge', err)
      );
    },
    [data.users, reportFirestoreError]
  );

  const sendFeedback: ReadChampContextValue['sendFeedback'] = useCallback(
    ({ studentDocId, teacherId, teacherName, statusTag, message, editingFeedbackId }) => {
      const student = data.users[studentDocId];
      if (!student) return;
      const now = new Date().toISOString();

      const studentFeedbackSummary = {
        feedback: message,
        feedbackStatus: statusTag,
        feedbackTeacherName: `Teacher ${teacherName}`,
        feedbackUpdatedAt: now,
      };

      if (editingFeedbackId) {
        setData((prev) => ({
          ...prev,
          feedbacks: prev.feedbacks.map((fb) =>
            fb.id === editingFeedbackId ? { ...fb, statusTag, message, updatedAt: now } : fb
          ),
          users: {
            ...prev.users,
            [studentDocId]: { ...student, ...studentFeedbackSummary },
          },
        }));

        void setDoc(
          doc(db, 'feedbacks', editingFeedbackId),
          { statusTag, message, updatedAt: now },
          { merge: true }
        ).catch((err) => reportFirestoreError('sendFeedback.edit', err));
      } else {
        const newFbPayload = {
          studentDocId,
          studentEmail: student.email,
          studentName: student.name,
          teacherId,
          teacherName,
          senderRole: 'teacher' as const,
          senderName: teacherName,
          statusTag,
          message,
          createdAt: now,
        };
        const optimisticFb: FeedbackEntry = {
          id: `fb_${Date.now()}`,
          ...newFbPayload,
        };
        setData((prev) => ({
          ...prev,
          feedbacks: [optimisticFb, ...prev.feedbacks],
          users: {
            ...prev.users,
            [studentDocId]: { ...student, ...studentFeedbackSummary },
          },
        }));

        void addDoc(collection(db, 'feedbacks'), stripUndefined(newFbPayload)).catch((err) =>
          reportFirestoreError('sendFeedback.add', err)
        );
      }

      void setDoc(doc(db, 'users', studentDocId), stripUndefined(studentFeedbackSummary), {
        merge: true,
      }).catch((err) => reportFirestoreError('sendFeedback.user', err));
    },
    [data.users, reportFirestoreError]
  );

  const resetStudentProgress = useCallback(
    (studentDocId: string) => {
      const student = data.users[studentDocId];
      if (!student) return;

      const resetFields = {
        points: 0,
        streak: 0,
        lastActivityDate: null,
        unlockedLevels: [1],
        completedLevels: [],
        completedActivitiesCount: 0,
        lastCompletedLevel: null,
        progress: 0,
        badges: [],
        levelBestScores: {},
        levelBestXP: {},
      };

      setData((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [studentDocId]: { ...student, ...resetFields },
        },
        gameHistory: prev.gameHistory.filter((h) => h.studentDocId !== studentDocId),
      }));

      void setDoc(doc(db, 'users', studentDocId), stripUndefined(resetFields), {
        merge: true,
      }).catch((err) => reportFirestoreError('resetStudentProgress.user', err));

      void getDocs(
        query(collection(db, 'game_history'), where('studentDocId', '==', studentDocId))
      )
        .then(async (snap) => {
          if (snap.empty) return;
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        })
        .catch((err) => reportFirestoreError('resetStudentProgress.history', err));
    },
    [data.users, reportFirestoreError]
  );

  return (
    <ReadChampContext.Provider
      value={{
        data,
        currentUser,
        allUsers,
        allStudents,
        allTeachers,
        isLoading,
        firebaseError,
        signInOrRegister,
        logout,
        addRoom,
        deleteRoom,
        assignStudentToRoom,
        removeStudentFromClass,
        sendTeacherRequest,
        approveStudentRequest,
        declineStudentRequest,
        addLevelForRoom,
        togglePublishLevel,
        saveLetterModule,
        savePictureModule,
        saveWordModule,
        saveNumberModule,
        saveSoundModule,
        saveStoryModule,
        recordLevelCompletion,
        claimBadge,
        sendFeedback,
        resetStudentProgress,
      }}
    >
      {firebaseError && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 200,
            maxWidth: 420,
            width: 'calc(100% - 24px)',
            backgroundColor: '#FFF5F5',
            border: '1.5px solid #FFCDD2',
            color: '#C62828',
            padding: '10px 14px',
            borderRadius: 14,
            fontSize: 12,
            fontWeight: 700,
            boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span>{firebaseError}</span>
          <button
            type="button"
            onClick={() => setFirebaseError(null)}
            style={{ color: '#C62828', fontWeight: 900, fontSize: 13, padding: '2px 6px' }}
          >
            ✕
          </button>
        </div>
      )}
      {children}
    </ReadChampContext.Provider>
  );
};

export const useReadChampStore = (): ReadChampContextValue => {
  const ctx = useContext(ReadChampContext);
  if (!ctx) throw new Error('useReadChampStore must be used within ReadChampProvider');
  return ctx;
};

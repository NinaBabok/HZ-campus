import {
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { QuizSessionRecord, UserProgressStats } from '../types';

export interface UserProgressData {
  bookmarkedIds: number[];
  learnedIds: number[];
  notes: Record<number, string>;
  stats: UserProgressStats;
}

export const EMPTY_PROGRESS_STATS: UserProgressStats = {
  xp: 0,
  quizzesCompleted: 0,
  totalQuestionsAnswered: 0,
  totalCorrect: 0,
  bestScorePercent: 0,
  longestStreak: 0,
  history: [],
};

export const EMPTY_USER_PROGRESS: UserProgressData = {
  bookmarkedIds: [],
  learnedIds: [],
  notes: {},
  stats: EMPTY_PROGRESS_STATS,
};

function sanitizeIntArray(arr: unknown, maxLen = 500): number[] {
  if (!Array.isArray(arr)) return [];
  const unique = new Set<number>();
  for (const val of arr) {
    const num = Number(val);
    if (Number.isInteger(num) && num >= 0 && num <= 100000) {
      unique.add(num);
      if (unique.size >= maxLen) break;
    }
  }
  return Array.from(unique);
}

function sanitizeNotes(notes: unknown, maxEntries = 500): Record<string, string> {
  if (!notes || typeof notes !== 'object') return {};
  const result: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(notes as Record<string, unknown>)) {
    if (count >= maxEntries) break;
    if (typeof v === 'string' && v.trim().length > 0 && /^[0-9]{1,6}$/.test(k)) {
      result[k] = v.slice(0, 1000);
      count++;
    }
  }
  return result;
}

function sanitizeStatsObject(stats: Partial<UserProgressStats> | undefined) {
  const clampInt = (v: unknown, max: number) => {
    const n = Math.round(Number(v) || 0);
    return Math.min(max, Math.max(0, n));
  };
  return {
    xp: clampInt(stats?.xp, 10000000),
    quizzesCompleted: clampInt(stats?.quizzesCompleted, 1000000),
    totalQuestionsAnswered: clampInt(stats?.totalQuestionsAnswered, 10000000),
    totalCorrect: clampInt(stats?.totalCorrect, 10000000),
    bestScorePercent: clampInt(stats?.bestScorePercent, 100),
    longestStreak: clampInt(stats?.longestStreak, 10000),
  };
}

function sanitizeHistory(history: unknown, maxEntries = 50): QuizSessionRecord[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item): item is QuizSessionRecord => Boolean(item && typeof item === 'object'))
    .slice(-maxEntries)
    .map((item) => ({
      id: String(item.id || 'session_' + Date.now()).slice(0, 64),
      timestamp: Math.max(0, Math.round(Number(item.timestamp) || Date.now())),
      dateStr: String(item.dateStr || '').slice(0, 40),
      totalQuestions: Math.max(0, Math.round(Number(item.totalQuestions) || 0)),
      correctCount: Math.max(0, Math.round(Number(item.correctCount) || 0)),
      percent: Math.min(100, Math.max(0, Math.round(Number(item.percent) || 0))),
      category: String(item.category || 'Sva područja').slice(0, 100),
      part: item.part === 1 || item.part === 2 ? item.part : 'all',
      xpEarned: Math.max(0, Math.round(Number(item.xpEarned) || 0)),
    }));
}

function readLegacyLocalProgress(): {
  hasData: boolean;
  bookmarkedIds: number[];
  learnedIds: number[];
  notes: Record<string, string>;
  stats: ReturnType<typeof sanitizeStatsObject>;
  recentHistory: QuizSessionRecord[];
} {
  try {
    const rawBookmarks = localStorage.getItem('exam_bookmarked_ids');
    const rawLearned = localStorage.getItem('exam_learned_ids');
    const rawNotes = localStorage.getItem('exam_user_notes');
    const rawStats = localStorage.getItem('railway_user_progress_stats');

    const bookmarkedIds = sanitizeIntArray(rawBookmarks ? JSON.parse(rawBookmarks) : []);
    const learnedIds = sanitizeIntArray(rawLearned ? JSON.parse(rawLearned) : []);
    const notes = sanitizeNotes(rawNotes ? JSON.parse(rawNotes) : {});
    const parsedStats = rawStats ? (JSON.parse(rawStats) as UserProgressStats) : EMPTY_PROGRESS_STATS;
    const stats = sanitizeStatsObject(parsedStats);
    const recentHistory = sanitizeHistory(parsedStats.history);

    const hasData =
      bookmarkedIds.length > 0 ||
      learnedIds.length > 0 ||
      Object.keys(notes).length > 0 ||
      stats.quizzesCompleted > 0 ||
      stats.xp > 0;

    return {
      hasData,
      bookmarkedIds,
      learnedIds,
      notes,
      stats,
      recentHistory,
    };
  } catch {
    return {
      hasData: false,
      bookmarkedIds: [],
      learnedIds: [],
      notes: {},
      stats: sanitizeStatsObject(EMPTY_PROGRESS_STATS),
      recentHistory: [],
    };
  }
}

export function subscribeUserProgress(
  uid: string,
  onData: (data: UserProgressData) => void,
  onReady: () => void
): Unsubscribe {
  const path = `users/${uid}`;
  const userDocRef = doc(db, 'users', uid);
  let initialized = false;

  return onSnapshot(
    userDocRef,
    async (snapshot) => {
      if (!snapshot.exists()) {
        if (!initialized) {
          initialized = true;
          const legacy = readLegacyLocalProgress();
          const initialPayload = {
            uid,
            bookmarkedIds: legacy.hasData ? legacy.bookmarkedIds : [],
            learnedIds: legacy.hasData ? legacy.learnedIds : [],
            notes: legacy.hasData ? legacy.notes : {},
            stats: legacy.hasData ? legacy.stats : sanitizeStatsObject(EMPTY_PROGRESS_STATS),
            recentHistory: legacy.hasData ? legacy.recentHistory : [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userDocRef, initialPayload);
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, path);
          }
        }
        onReady();
        return;
      }

      const data = snapshot.data();
      const notesNumeric: Record<number, string> = {};
      if (data.notes && typeof data.notes === 'object') {
        for (const [k, v] of Object.entries(data.notes as Record<string, unknown>)) {
          const numKey = Number(k);
          if (Number.isInteger(numKey) && typeof v === 'string' && v.trim()) {
            notesNumeric[numKey] = v;
          }
        }
      }

      const rawStats = (data.stats || {}) as Partial<UserProgressStats>;
      const history = sanitizeHistory(data.recentHistory);

      onData({
        bookmarkedIds: sanitizeIntArray(data.bookmarkedIds),
        learnedIds: sanitizeIntArray(data.learnedIds),
        notes: notesNumeric,
        stats: {
          ...sanitizeStatsObject(rawStats),
          history,
        },
      });
      onReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveBookmarkedIds(uid: string, ids: number[]): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      bookmarkedIds: sanitizeIntArray(ids),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveLearnedIds(uid: string, ids: number[]): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      learnedIds: sanitizeIntArray(ids),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserNotes(uid: string, notes: Record<number, string>): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      notes: sanitizeNotes(notes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveQuizStatsAndHistory(
  uid: string,
  stats: UserProgressStats
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      stats: sanitizeStatsObject(stats),
      recentHistory: sanitizeHistory(stats.history),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

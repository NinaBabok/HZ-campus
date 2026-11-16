export interface Question {
  id: number;
  part: 1 | 2;
  category: QuestionCategory;
  question: string;
  answer: string;
  isPracticed?: boolean; // (PP) tag often found in source
}

export type QuestionCategory =
  | 'Signalizacija i signali'
  | 'Promet i pružna vozila'
  | 'Zaštitni pružni pojas i ŽCP'
  | 'Donji ustroj pruge i objekti'
  | 'Gornji ustroj kolosijeka'
  | 'Dugi tračni trak (DTT) i zavarivanje'
  | 'Zimski uvjeti i evidencija lomova'
  | 'Geometrija kolosijeka i pragovi'
  | 'SS i TK postrojenja'
  | 'Kontaktna mreža i elektroenergetika';

export type ViewMode = 'catalog' | 'reader' | 'quiz' | 'flashcards' | 'saved' | 'stats' | 'print';

export interface FilterState {
  search: string;
  part: 'all' | 1 | 2;
  category: 'all' | QuestionCategory;
  onlyBookmarked: boolean;
  onlyPP: boolean;
  hideLearned: boolean;
  numberFrom?: number;
  numberTo?: number;
}

export interface QuizSessionRecord {
  id: string;
  timestamp: number;
  dateStr: string;
  totalQuestions: number;
  correctCount: number;
  percent: number;
  category: string;
  part: 'all' | 1 | 2;
  xpEarned: number;
}

export interface UserProgressStats {
  xp: number;
  quizzesCompleted: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  bestScorePercent: number;
  longestStreak: number;
  history: QuizSessionRecord[];
}

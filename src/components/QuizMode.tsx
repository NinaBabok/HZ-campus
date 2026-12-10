import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Award, 
  ArrowRight, 
  Flame,
  Check,
  X,
  RefreshCw,
  Bookmark,
  Star,
  Filter
} from 'lucide-react';
import { Question, QuestionCategory, UserProgressStats } from '../types';
import { CATEGORIES } from '../data/questions';
import { buildQuizSet, QuizQuestionItem } from '../utils/quizEngine';

interface QuizModeProps {
  allQuestions: Question[];
  learnedIds?: Set<number>;
  onMarkLearned: (id: number) => void;
  onToggleBookmark?: (id: number) => void;
  bookmarkedIds?: Set<number>;
  initialCategory?: 'all' | QuestionCategory;
  isAuthenticated?: boolean;
  userStats?: UserProgressStats;
  onSignInWithGoogle?: () => void;
  onQuizCompleted?: (session: {
    totalQuestions: number;
    correctCount: number;
    percent: number;
    category: string;
    part: 'all' | 1 | 2;
    xpEarned: number;
    longestStreak: number;
  }) => void;
}

interface QuestionAttempt {
  item: QuizQuestionItem;
  selectedIndex: number;
  isCorrect: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizMode: React.FC<QuizModeProps> = ({ 
  allQuestions, 
  learnedIds = new Set(),
  onMarkLearned,
  onToggleBookmark,
  bookmarkedIds = new Set(),
  initialCategory = 'all',
  isAuthenticated = false,
  userStats,
  onSignInWithGoogle,
  onQuizCompleted
}) => {
  // Quiz Setup state
  const [selectedPart, setSelectedPart] = useState<'all' | 1 | 2>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | QuestionCategory>(initialCategory);
  const [onlyPP, setOnlyPP] = useState<boolean>(false);
  const [onlyUnlearned, setOnlyUnlearned] = useState<boolean>(false);
  const [questionCount, setQuestionCount] = useState<number | 'all'>(15);

  useEffect(() => {
    if (initialCategory && initialCategory !== 'all') {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (!isAuthenticated && onlyUnlearned) {
      setOnlyUnlearned(false);
    }
  }, [isAuthenticated, onlyUnlearned]);

  // Active Quiz state
  const [isQuizActive, setIsQuizActive] = useState<boolean>(false);
  const [quizItems, setQuizItems] = useState<QuizQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  
  // Score & History Tracking
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  // Review screen filter
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'correct'>('all');

  const storedStats = userStats || {
    xp: 0,
    quizzesCompleted: 0,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    bestScorePercent: 0,
    longestStreak: 0,
    history: []
  };

  // Questions matching part + PP + unlearned (used to show accurate counts per category)
  const basePool = useMemo(() => {
    return allQuestions.filter((q) => {
      if (selectedPart !== 'all' && q.part !== selectedPart) return false;
      if (onlyPP && !q.isPracticed) return false;
      if (isAuthenticated && onlyUnlearned && learnedIds.has(q.id)) return false;
      return true;
    });
  }, [allQuestions, selectedPart, onlyPP, isAuthenticated, onlyUnlearned, learnedIds]);

  const availablePool = useMemo(() => {
    if (selectedCategory === 'all') return basePool;
    return basePool.filter((q) => q.category === selectedCategory);
  }, [basePool, selectedCategory]);

  const actualQuestionCount = questionCount === 'all'
    ? availablePool.length
    : Math.min(questionCount, availablePool.length);

  // Start new quiz
  const handleStartQuiz = (customItems?: QuizQuestionItem[]) => {
    if (customItems && customItems.length > 0) {
      setQuizItems(customItems);
    } else {
      if (availablePool.length === 0) return;
      const targetCount = questionCount === 'all' ? availablePool.length : questionCount;
      const generated = buildQuizSet(availablePool, allQuestions, targetCount);
      if (generated.length === 0) return;
      setQuizItems(generated);
    }

    setCurrentIndex(0);
    setSelectedIndex(null);
    setHasAnswered(false);
    setShowExitConfirm(false);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setAttempts([]);
    setReviewFilter('all');
    setIsFinished(false);
    setIsQuizActive(true);
  };

  const currentItem = quizItems[currentIndex];

  const handleSelectOption = useCallback((index: number) => {
    if (hasAnswered || !currentItem) return;

    setSelectedIndex(index);
    setHasAnswered(true);

    const isCorrect = index === currentItem.correctIndex;

    if (isCorrect) {
      setScore(prev => prev + 1);
      setStreak(prev => {
        const nextStreak = prev + 1;
        setMaxStreak(ms => Math.max(ms, nextStreak));
        return nextStreak;
      });
      if (isAuthenticated) {
        onMarkLearned(currentItem.id);
      }
    } else {
      setStreak(0);
    }

    setAttempts(prev => [
      ...prev,
      {
        item: currentItem,
        selectedIndex: index,
        isCorrect
      }
    ]);
  }, [hasAnswered, currentItem, isAuthenticated, onMarkLearned]);

  const finishQuiz = useCallback(() => {
    // If exited before answering any question, return cleanly to setup without recording empty stats
    if (attempts.length === 0) {
      setIsQuizActive(false);
      setIsFinished(false);
      setShowExitConfirm(false);
      return;
    }

    setIsFinished(true);
    setShowExitConfirm(false);

    const answeredTotal = attempts.length;
    const finalScore = attempts.filter(a => a.isCorrect).length;
    const percent = Math.round((finalScore / answeredTotal) * 100);
    const xpEarned = finalScore * 15 + (percent >= 80 ? 50 : 20);

    if (isAuthenticated) {
      onQuizCompleted?.({
        totalQuestions: answeredTotal,
        correctCount: finalScore,
        percent,
        category: selectedCategory === 'all' ? 'Sva područja (Miješano)' : selectedCategory,
        part: selectedPart,
        xpEarned,
        longestStreak: maxStreak
      });
    }
  }, [attempts, isAuthenticated, onQuizCompleted, selectedCategory, selectedPart, maxStreak]);

  const handleNextQuestion = useCallback(() => {
    if (currentIndex + 1 < quizItems.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedIndex(null);
      setHasAnswered(false);
    } else {
      finishQuiz();
    }
  }, [currentIndex, quizItems.length, finishQuiz]);

  // Keyboard shortcuts during active quiz: 1-4 or A-D to answer, Enter/Space for next
  useEffect(() => {
    if (!isQuizActive || isFinished || !currentItem) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (!hasAnswered) {
        const keyMap: Record<string, number> = {
          '1': 0, '2': 1, '3': 2, '4': 3,
          'a': 0, 'b': 1, 'c': 2, 'd': 3,
          'A': 0, 'B': 1, 'C': 2, 'D': 3,
        };
        if (e.key in keyMap && keyMap[e.key] < currentItem.options.length) {
          e.preventDefault();
          handleSelectOption(keyMap[e.key]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextQuestion();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuizActive, isFinished, currentItem, hasAnswered, handleSelectOption, handleNextQuestion]);

  const handleRetryMissed = () => {
    const missedQuestions = attempts.filter(a => !a.isCorrect).map(a => a.item.question);
    if (missedQuestions.length === 0) return;
    const retrySet = buildQuizSet(missedQuestions, allQuestions, missedQuestions.length);
    handleStartQuiz(retrySet);
  };

  const handleResetQuizFilters = () => {
    setSelectedPart('all');
    setSelectedCategory('all');
    setOnlyPP(false);
    setOnlyUnlearned(false);
    setQuestionCount(15);
  };

  const totalInQuiz = quizItems.length;
  const answeredCount = attempts.length;
  const finalPercent = answeredCount > 0 ? Math.round((score / answeredCount) * 100) : 0;

  // Render 1: Setup / Start Screen
  if (!isQuizActive) {
    const overallAccuracy = storedStats.totalQuestionsAnswered > 0 
      ? Math.round((storedStats.totalCorrect / storedStats.totalQuestionsAnswered) * 100) 
      : 0;

    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              Kviz za vježbanje
            </h2>
            <p className="mt-2.5 text-slate-600 text-sm sm:text-base leading-relaxed">
              Vježbajte uz pitanja s višestrukim izborom (A, B, C, D) i trenutnu provjeru točnosti iz kataloga ispitnih pitanja za pomoćnika nadzornika pruga.
            </p>

            {/* User Performance Summary (Authenticated) OR Sign-in Callout */}
            {isAuthenticated && storedStats.quizzesCompleted > 0 ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 tabular-nums">
                <span>
                  Riješeno kvizova: <strong className="text-slate-900">{storedStats.quizzesCompleted}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  Ukupna točnost: <strong className="text-emerald-700">{overallAccuracy}%</strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  Najbolji rezultat: <strong className="text-amber-700">{storedStats.bestScorePercent}%</strong>
                </span>
              </div>
            ) : !isAuthenticated && onSignInWithGoogle ? (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl text-xs text-slate-700 text-left">
                <span>
                  Prijavite se Google računom kako biste trajno sačuvali statistiku i otključali <strong>Statistiku</strong>, <strong>Kartice</strong> i <strong>Spremljeno</strong>.
                </span>
                <button
                  type="button"
                  onClick={onSignInWithGoogle}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shrink-0 cursor-pointer transition-colors"
                >
                  Prijava s Googleom
                </button>
              </div>
            ) : null}
          </div>

          {/* Configuration Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {/* 1. Part Selection */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-700 mb-3">
                1. Opseg pitanja
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedPart('all')}
                  className={`w-full min-h-[40px] py-2 px-3 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer ${
                    selectedPart === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  Sva pitanja (Dio 1 + 2)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPart(1)}
                  className={`w-full min-h-[40px] py-2 px-3 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer ${
                    selectedPart === 1
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  Dio 1 (Pitanja 40–247)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPart(2)}
                  className={`w-full min-h-[40px] py-2 px-3 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer ${
                    selectedPart === 2
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  Dio 2 (Pitanja 248–497)
                </button>
              </div>
            </div>

            {/* 2. Category & Focus Selection */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
              <label htmlFor="quiz-category-select" className="block text-xs font-bold text-slate-700 mb-3">
                2. Tematsko područje
              </label>
              <select
                id="quiz-category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as 'all' | QuestionCategory)}
                className="w-full min-h-[40px] text-xs font-semibold bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 cursor-pointer"
              >
                <option value="all">Sva područja ({basePool.length})</option>
                {CATEGORIES.map(cat => {
                  const countInBase = basePool.filter(q => q.category === cat.name).length;
                  return (
                    <option key={cat.name} value={cat.name} disabled={countInBase === 0}>
                      {cat.name} ({countInBase})
                    </option>
                  );
                })}
              </select>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setOnlyPP(!onlyPP)}
                  aria-pressed={onlyPP}
                  className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    onlyPP
                      ? 'bg-amber-50 text-amber-900 border-amber-400'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Star className={`w-3.5 h-3.5 ${onlyPP ? 'fill-amber-500 text-amber-600' : 'text-slate-400'}`} />
                    <span>Samo praktični ispit (PP)</span>
                  </span>
                  <span className="font-mono text-[11px]">{onlyPP ? 'Uključeno' : 'Sva'}</span>
                </button>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setOnlyUnlearned(!onlyUnlearned)}
                    aria-pressed={onlyUnlearned}
                    className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      onlyUnlearned
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className={`w-3.5 h-3.5 ${onlyUnlearned ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span>Samo nenaučena pitanja</span>
                    </span>
                    <span className="font-mono text-[11px]">{onlyUnlearned ? 'Da' : 'Ne'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Question Count Selection */}
            <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-700 mb-3">
                3. Broj pitanja
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[10, 15, 30, 'all' as const].map(count => {
                  const label = count === 'all' ? `Sva (${availablePool.length})` : `${count} pitanja`;
                  const isSelected = questionCount === count;
                  return (
                    <button
                      key={String(count)}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer tabular-nums ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 mt-3 tabular-nums">
                Dostupno prema odabiru: <strong className="text-slate-800">{availablePool.length}</strong> pitanja
              </p>
            </div>
          </div>

          {/* Start CTA or Empty Pool Guard */}
          <div className="mt-8 text-center">
            {availablePool.length === 0 ? (
              <div className="max-w-md mx-auto p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-sm font-semibold text-slate-800 flex items-center justify-center gap-2">
                  <Filter className="w-4 h-4 text-slate-500" />
                  <span>Nema dostupnih pitanja za ovu kombinaciju filtera.</span>
                </p>
                <button
                  type="button"
                  onClick={handleResetQuizFilters}
                  className="mt-3 min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Poništi odabir i prikaži sva pitanja
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleStartQuiz()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-8 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base shadow-sm active:scale-[0.99] transition-all cursor-pointer tabular-nums"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Pokreni kviz za vježbanje ({actualQuestionCount} pitanja)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Render 2: Quiz Finished / Results & Review Screen
  if (isFinished) {
    const incorrectAttempts = attempts.filter(a => !a.isCorrect);
    const correctAttempts = attempts.filter(a => a.isCorrect);

    let feedbackTitle = 'Dobar početak';
    let feedbackColor = 'text-amber-700';

    if (finalPercent >= 90) {
      feedbackTitle = 'Izvrsno — spremni ste za ispit';
      feedbackColor = 'text-emerald-700';
    } else if (finalPercent >= 70) {
      feedbackTitle = 'Vrlo dobro — prolazan rezultat uz malo ponavljanja';
      feedbackColor = 'text-blue-700';
    } else if (finalPercent >= 50) {
      feedbackTitle = 'Dobar pokušaj — potrebno je dodatno ponavljanje';
      feedbackColor = 'text-amber-700';
    } else {
      feedbackTitle = 'Potrebno je detaljnije proučiti skriptu';
      feedbackColor = 'text-rose-700';
    }

    const displayedAttempts = attempts.filter(a => {
      if (reviewFilter === 'incorrect') return !a.isCorrect;
      if (reviewFilter === 'correct') return a.isCorrect;
      return true;
    });

    return (
      <div className="max-w-4xl mx-auto py-8 px-4 animate-fadeIn">
        {/* Results Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-amber-600">
            <Award className="w-7 h-7" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Kviz je završen
          </h2>
          <p className={`text-sm sm:text-base font-bold mt-1.5 ${feedbackColor}`}>
            {feedbackTitle}
          </p>

          {/* Big Score Display */}
          <div className="my-6">
            <div className="text-5xl sm:text-6xl font-black text-slate-900 tracking-tight font-mono tabular-nums">
              {finalPercent}%
            </div>
            <p className="text-sm font-medium text-slate-600 mt-1 tabular-nums">
              Točno odgovoreno <strong className="text-slate-900">{score}</strong> od {answeredCount} pitanja
            </p>
          </div>

          {/* Stats Summary */}
          <div className={`grid ${isAuthenticated ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-3 max-w-xl mx-auto mb-6 tabular-nums`}>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <span className="block text-2xl font-bold text-emerald-700 font-mono">{score}</span>
              <span className="text-xs text-emerald-800 font-medium">Točni odgovori</span>
            </div>
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
              <span className="block text-2xl font-bold text-rose-700 font-mono">{answeredCount - score}</span>
              <span className="text-xs text-rose-800 font-medium">Netočno</span>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <span className="block text-2xl font-bold text-amber-800 font-mono">{maxStreak}</span>
              <span className="text-xs text-amber-900 font-medium">Najdulji niz</span>
            </div>
            {isAuthenticated && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="block text-2xl font-bold text-slate-900 font-mono">{Math.max(storedStats.bestScorePercent, finalPercent)}%</span>
                <span className="text-xs text-slate-600 font-medium">Osobni rekord</span>
              </div>
            )}
          </div>

          {!isAuthenticated && onSignInWithGoogle && (
            <div className="max-w-lg mx-auto mb-6 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-700 text-left">
              <span>
                Ovaj rezultat nije trajno spremljen jer niste prijavljeni. Prijavite se Google računom za čuvanje statistike.
              </span>
              <button
                type="button"
                onClick={onSignInWithGoogle}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shrink-0 cursor-pointer"
              >
                Prijava s Googleom
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {incorrectAttempts.length > 0 && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="min-h-[44px] flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors cursor-pointer tabular-nums"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Ponovi pogreške ({incorrectAttempts.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleStartQuiz()}
              className="min-h-[44px] flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Novi kviz</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQuizActive(false)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition-colors cursor-pointer"
            >
              Postavke kviza
            </button>
          </div>
        </div>

        {/* Detailed Performance Review of Every Question */}
        <div className="mt-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Pregled riješenih pitanja
              </h3>
              <p className="text-xs text-slate-500">
                Provjerite svoje odgovore i službene odgovore iz skripte
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold tabular-nums">
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  reviewFilter === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sva ({attempts.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('incorrect')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  reviewFilter === 'incorrect' ? 'bg-white text-rose-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pogreške ({incorrectAttempts.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('correct')}
                className={`min-h-[36px] px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  reviewFilter === 'correct' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Točno ({correctAttempts.length})
              </button>
            </div>
          </div>

          {/* List of attempts */}
          <div className="space-y-4">
            {displayedAttempts.map((attempt) => {
              const q = attempt.item.question;
              const userChosenText = attempt.item.options[attempt.selectedIndex];
              const correctText = attempt.item.options[attempt.item.correctIndex];

              return (
                <div 
                  key={q.id}
                  className={`p-4 sm:p-5 rounded-xl border ${
                    attempt.isCorrect 
                      ? 'bg-emerald-50/30 border-emerald-200' 
                      : 'bg-rose-50/30 border-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                      <span className="font-mono font-bold text-slate-900">#{q.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>Dio {q.part}</span>
                      <span aria-hidden="true" className="hidden sm:inline">·</span>
                      <span className="hidden sm:inline">{q.category}</span>
                    </div>

                    <span className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                      attempt.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}>
                      {attempt.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Točno</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Pogrešno</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug mb-3">
                    {q.question}
                  </h4>

                  <div className="text-xs space-y-1.5 bg-white p-3 rounded-lg border border-slate-200">
                    {!attempt.isCorrect && (
                      <div className="text-rose-700 flex items-start gap-1.5">
                        <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Vaš odgovor: </span>
                          <span>{userChosenText}</span>
                        </div>
                      </div>
                    )}
                    <div className="text-emerald-800 flex items-start gap-1.5 font-medium">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Točan odgovor: </span>
                        <span>{correctText}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 whitespace-pre-line">
                    <strong className="text-slate-800">Službeni odgovor iz skripte: </strong>
                    <span className="font-semibold text-emerald-800">{q.answer}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Guard if quizItems somehow empty
  if (!currentItem) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center">
        <p className="text-sm text-slate-600 mb-4">Nema učitanih pitanja za kviz.</p>
        <button
          type="button"
          onClick={() => setIsQuizActive(false)}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
        >
          Povratak na postavke kviza
        </button>
      </div>
    );
  }

  // Render 3: Active Question View
  return (
    <div className="max-w-3xl mx-auto py-6 px-4 animate-fadeIn">
      {/* Top Progress and Score Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 tabular-nums">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900 font-mono">
            Pitanje {currentIndex + 1} / {totalInQuiz}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>Dio {currentItem.question.part}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-medium text-slate-700">
            Rezultat: <strong className="text-emerald-700 font-mono">{score}</strong>
            <span className="text-slate-400"> / </span>
            <span className="font-mono">{currentIndex + (hasAnswered ? 1 : 0)}</span>
          </span>

          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{streak} zaredom</span>
            </span>
          )}

          {!showExitConfirm ? (
            <button
              type="button"
              onClick={() => {
                if (attempts.length === 0) {
                  finishQuiz();
                } else {
                  setShowExitConfirm(true);
                }
              }}
              className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              Završi kviz
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={finishQuiz}
                className="min-h-[36px] px-2.5 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
              >
                Potvrdi kraj
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[36px] px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
              >
                Nastavi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-6" role="progressbar" aria-valuenow={currentIndex + (hasAnswered ? 1 : 0)} aria-valuemin={0} aria-valuemax={totalInQuiz}>
        <div 
          className="bg-amber-500 h-2 rounded-full transition-all duration-200"
          style={{ width: `${((currentIndex + (hasAnswered ? 1 : 0)) / totalInQuiz) * 100}%` }}
        />
      </div>

      {/* Main Question Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-sm">
        {/* Clean Unboxed Metadata Row */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="font-mono font-bold text-slate-900">#{currentItem.id}</span>
            <span aria-hidden="true">·</span>
            <span>{currentItem.question.category}</span>
            {currentItem.question.isPracticed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-800">Praktični ispit (PP)</span>
              </>
            )}
          </div>

          {isAuthenticated && onToggleBookmark && (
            <button
              type="button"
              onClick={() => onToggleBookmark(currentItem.id)}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                bookmarkedIds.has(currentItem.id) 
                  ? 'text-amber-600 bg-amber-50' 
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
              title={bookmarkedIds.has(currentItem.id) ? 'Ukloni iz spremljenih' : 'Spremi pitanje'}
              aria-label={bookmarkedIds.has(currentItem.id) ? 'Ukloni iz spremljenih' : 'Spremi pitanje'}
            >
              <Bookmark className={`w-4 h-4 ${bookmarkedIds.has(currentItem.id) ? 'fill-amber-500' : ''}`} />
            </button>
          )}
        </div>

        {/* Question Text */}
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
          {currentItem.cleanQuestion}
        </h3>

        {/* Multiple Choice Options List */}
        <div className="mt-6 space-y-3" role="radiogroup" aria-label="Ponuđeni odgovori">
          {currentItem.options.map((option, idx) => {
            const letter = OPTION_LETTERS[idx];
            const isSelected = selectedIndex === idx;
            const isCorrect = idx === currentItem.correctIndex;

            let buttonStyle = 'bg-slate-50 hover:bg-amber-50/70 hover:border-amber-400 text-slate-900 border-slate-200 cursor-pointer';
            let badgeStyle = 'bg-slate-200 text-slate-800 group-hover:bg-amber-500 group-hover:text-slate-950';

            if (hasAnswered) {
              if (isCorrect) {
                buttonStyle = 'bg-emerald-600 text-white border-emerald-700';
                badgeStyle = 'bg-white text-emerald-800 font-bold';
              } else if (isSelected) {
                buttonStyle = 'bg-rose-600 text-white border-rose-700';
                badgeStyle = 'bg-white text-rose-800 font-bold';
              } else {
                buttonStyle = 'bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-default';
                badgeStyle = 'bg-slate-200 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full min-h-[52px] group p-3.5 sm:p-4 rounded-xl border-2 text-left transition-colors duration-150 flex items-start gap-3 ${buttonStyle}`}
              >
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${badgeStyle}`}>
                  {letter}
                </span>

                <div className="flex-1 font-medium text-sm sm:text-base leading-snug pt-0.5">
                  {option}
                </div>

                {hasAnswered && (
                  <div className="shrink-0 pt-0.5">
                    {isCorrect && (
                      <span className="inline-flex items-center gap-1 font-bold text-xs bg-white text-emerald-800 px-2 py-0.5 rounded-md">
                        <Check className="w-3.5 h-3.5" />
                        <span>Točno</span>
                      </span>
                    )}
                    {isSelected && !isCorrect && (
                      <span className="inline-flex items-center gap-1 font-bold text-xs bg-white text-rose-800 px-2 py-0.5 rounded-md">
                        <X className="w-3.5 h-3.5" />
                        <span>Netočno</span>
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback Card after answering */}
        {hasAnswered && (
          <div className="mt-6 pt-6 border-t border-slate-100 animate-fadeIn">
            {selectedIndex === currentItem.correctIndex ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-emerald-950 text-sm">
                    Točan odgovor
                  </h4>
                  <p className="text-xs sm:text-sm text-emerald-900 mt-0.5">
                    Službeni odgovor: <strong className="text-emerald-950">{currentItem.question.answer}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-bold text-amber-950 text-sm">
                    Točan odgovor je opcija {OPTION_LETTERS[currentItem.correctIndex]}
                  </h4>
                  <div className="text-sm text-slate-900 mt-1.5 font-semibold leading-relaxed bg-white p-3 rounded-lg border border-amber-200">
                    {currentItem.options[currentItem.correctIndex]}
                  </div>
                  <div className="mt-2 text-xs text-slate-700">
                    <span className="font-semibold">Službeni odgovor iz skripte: </span>
                    <strong className="text-emerald-800">{currentItem.question.answer}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Next Question CTA */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="hidden sm:inline text-xs text-slate-500">
                Pritisnite Enter ili Razmak za nastavak
              </span>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="min-h-[44px] ml-auto flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <span>{currentIndex + 1 === totalInQuiz ? 'Pregledaj rezultat kviza' : 'Sljedeće pitanje'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {!hasAnswered && (
        <p className="text-center text-xs text-slate-500 mt-4">
          Odaberite opciju A, B, C ili D (tipke 1–4 na tipkovnici)
        </p>
      )}
    </div>
  );
};

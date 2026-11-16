import React, { useState, useEffect } from 'react';
import { 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Award, 
  ArrowRight, 
  ArrowLeft,
  Flame,
  TrendingUp,
  Tag,
  Check,
  X,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Bookmark
} from 'lucide-react';
import { Question, QuestionCategory, UserProgressStats } from '../types';
import { CATEGORIES } from '../data/questions';
import { buildQuizSet, QuizQuestionItem, cleanAnswerText } from '../utils/quizEngine';

interface QuizModeProps {
  allQuestions: Question[];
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

export const QuizMode: React.FC<QuizModeProps> = ({ 
  allQuestions, 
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
  const [questionCount, setQuestionCount] = useState<number>(15);

  useEffect(() => {
    if (initialCategory && initialCategory !== 'all') {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Active Quiz state
  const [isQuizActive, setIsQuizActive] = useState<boolean>(false);
  const [quizItems, setQuizItems] = useState<QuizQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState<boolean>(false);
  
  // Score & History Tracking
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  // Review screen filter
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'correct'>('all');

  // Synced user performance stats (persisted in Firestore when signed in)
  const storedStats = userStats || {
    xp: 0,
    quizzesCompleted: 0,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    bestScorePercent: 0,
    longestStreak: 0,
    history: []
  };

  // Start new quiz
  const handleStartQuiz = (customItems?: QuizQuestionItem[]) => {
    if (customItems && customItems.length > 0) {
      setQuizItems(customItems);
    } else {
      let pool = [...allQuestions];
      if (selectedPart !== 'all') {
        pool = pool.filter(q => q.part === selectedPart);
      }
      if (selectedCategory !== 'all') {
        pool = pool.filter(q => q.category === selectedCategory);
      }

      const generated = buildQuizSet(pool, allQuestions, questionCount);
      setQuizItems(generated);
    }

    setCurrentIndex(0);
    setSelectedIndex(null);
    setHasAnswered(false);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setAttempts([]);
    setIsFinished(false);
    setIsQuizActive(true);
  };

  const currentItem = quizItems[currentIndex];

  // Handle Option Selection (Immediate Feedback)
  const handleSelectOption = (index: number) => {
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
      // Mark as learned in app state (when authenticated)
      if (isAuthenticated) {
        onMarkLearned(currentItem.id);
      }
    } else {
      setStreak(0);
    }

    // Save attempt for review and scoring
    setAttempts(prev => [
      ...prev,
      {
        item: currentItem,
        selectedIndex: index,
        isCorrect
      }
    ]);
  };

  // Next question or finish
  const handleNextQuestion = () => {
    if (currentIndex + 1 < quizItems.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedIndex(null);
      setHasAnswered(false);
    } else {
      finishQuiz();
    }
  };

  // Finish Quiz and save statistics
  const finishQuiz = () => {
    setIsFinished(true);
    const finalScore = score;
    const percent = quizItems.length > 0 ? Math.round((finalScore / quizItems.length) * 100) : 0;

    // Calculate XP: 15 XP per correct answer + 50 XP bonus for >80% accuracy + 20 completion bonus
    const xpEarned = finalScore * 15 + (percent >= 80 ? 50 : 20);

    if (isAuthenticated) {
      onQuizCompleted?.({
        totalQuestions: quizItems.length,
        correctCount: finalScore,
        percent,
        category: selectedCategory === 'all' ? 'Sva područja (Miješano)' : selectedCategory,
        part: selectedPart,
        xpEarned,
        longestStreak: maxStreak
      });
    }
  };

  // Retry only missed questions
  const handleRetryMissed = () => {
    const missedQuestions = attempts.filter(a => !a.isCorrect).map(a => a.item.question);
    if (missedQuestions.length === 0) return;
    const retrySet = buildQuizSet(missedQuestions, allQuestions, missedQuestions.length);
    handleStartQuiz(retrySet);
  };

  // Letters for Multiple Choice
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  // Current calculations
  const totalInQuiz = quizItems.length;
  const currentProgressPercent = totalInQuiz > 0 ? Math.round(((currentIndex) / totalInQuiz) * 100) : 0;
  const finalPercent = totalInQuiz > 0 ? Math.round((score / totalInQuiz) * 100) : 0;

  // Render 1: Setup / Start Screen
  if (!isQuizActive) {
    const overallAccuracy = storedStats.totalQuestionsAnswered > 0 
      ? Math.round((storedStats.totalCorrect / storedStats.totalQuestionsAnswered) * 100) 
      : 0;

    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Main Banner Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-xl text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-950 font-bold shadow-lg shadow-amber-500/20">
            <Award className="w-8 h-8" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Kviz za vježbanje
          </h2>
          <p className="mt-2 text-slate-600 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            Vježbajte uz pitanja s višestrukim izborom (A, B, C, D) i trenutnu povratnu informaciju o točnosti. Pratite bodove i uvježbajte točne odgovore iz službenog ispitnog kataloga HŽ Infrastrukture.
          </p>

          {/* User Performance Badge Row (Authenticated) OR Sign-in Prompt */}
          {isAuthenticated && storedStats.quizzesCompleted > 0 ? (
            <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-2xl text-xs text-slate-600">
              <div>
                Riješeno kvizova: <strong className="text-slate-900">{storedStats.quizzesCompleted}</strong>
              </div>
              <span className="text-slate-300">•</span>
              <div>
                Ukupna točnost: <strong className="text-emerald-600">{overallAccuracy}%</strong>
              </div>
              <span className="text-slate-300">•</span>
              <div>
                Najbolji rezultat: <strong className="text-amber-600">{storedStats.bestScorePercent}%</strong>
              </div>
            </div>
          ) : !isAuthenticated && onSignInWithGoogle ? (
            <div className="mt-6 max-w-xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 bg-amber-50/80 border border-amber-200/90 px-4 py-3 rounded-2xl text-xs text-amber-950 text-left">
              <span>
                Želite trajno spremati rezultate, pratiti statistiku i otključati <strong>Statistiku</strong>, <strong>Kartice</strong> i <strong>Spremljeno</strong>?
              </span>
              <button
                type="button"
                onClick={onSignInWithGoogle}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 cursor-pointer transition-colors"
              >
                Prijava s Googleom
              </button>
            </div>
          ) : null}

          {/* Configuration Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-left max-w-3xl mx-auto">
            {/* Part Selection */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                1. Opseg pitanja:
              </label>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedPart('all')}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded-xl text-left transition-all cursor-pointer ${
                    selectedPart === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  Sva pitanja (Dio 1 + 2)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPart(1)}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded-xl text-left transition-all cursor-pointer ${
                    selectedPart === 1
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  Dio 1 (Pitanja 40–247)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPart(2)}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded-xl text-left transition-all cursor-pointer ${
                    selectedPart === 2
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  Dio 2 (Pitanja 248–497)
                </button>
              </div>
            </div>

            {/* Category Selection */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                2. Tematsko područje:
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as any)}
                className="w-full text-xs font-semibold bg-white border border-slate-300 rounded-xl p-2.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
              >
                <option value="all">Sva područja (Miješano)</option>
                {CATEGORIES.map(cat => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name} ({cat.count})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-2">
                Možete uvježbavati samo signale, gornji ustroj, zavarivanje DTT ili kontaktnu mrežu.
              </p>
            </div>

            {/* Question Count Selection */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                3. Broj pitanja:
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[10, 20, 30, 50].map(count => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      questionCount === count
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200/60 hover:bg-slate-100'
                    }`}
                  >
                    {count} pitanja
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Start CTA */}
          <div className="mt-8">
            <button
              onClick={() => handleStartQuiz()}
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-base shadow-xl shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Pokreni Kviz za vježbanje ({questionCount} pitanja)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render 2: Quiz Finished / Results & Review Screen
  if (isFinished) {
    const incorrectAttempts = attempts.filter(a => !a.isCorrect);
    const correctAttempts = attempts.filter(a => a.isCorrect);

    let feedbackTitle = 'Dobar početak!';
    let feedbackColor = 'text-amber-600';
    let feedbackBg = 'bg-amber-100';

    if (finalPercent >= 90) {
      feedbackTitle = 'Izvrsno! Spremni ste za službeni ispit! 🏆';
      feedbackColor = 'text-emerald-700';
      feedbackBg = 'bg-emerald-100';
    } else if (finalPercent >= 70) {
      feedbackTitle = 'Vrlo dobro! Prolazni rezultat uz malo ponavljanja! 👍';
      feedbackColor = 'text-blue-700';
      feedbackBg = 'bg-blue-100';
    } else if (finalPercent >= 50) {
      feedbackTitle = 'Dobar pokušaj, ali potrebno je još ponavljanja. 📚';
      feedbackColor = 'text-amber-700';
      feedbackBg = 'bg-amber-100';
    } else {
      feedbackTitle = 'Potrebno je detaljnije proučiti ispitnu skriptu. ⚠️';
      feedbackColor = 'text-rose-700';
      feedbackBg = 'bg-rose-100';
    }

    const displayedAttempts = attempts.filter(a => {
      if (reviewFilter === 'incorrect') return !a.isCorrect;
      if (reviewFilter === 'correct') return a.isCorrect;
      return true;
    });

    return (
      <div className="max-w-4xl mx-auto py-8 px-4 animate-fadeIn">
        {/* Results Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-xl text-center">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${feedbackBg} ${feedbackColor}`}>
            <Award className="w-10 h-10" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Kviz je završen!
          </h2>
          <p className={`text-base font-bold mt-1 ${feedbackColor}`}>
            {feedbackTitle}
          </p>

          {/* Big Score Display */}
          <div className="my-6">
            <div className="text-6xl font-black text-slate-900 tracking-tight font-mono">
              {finalPercent}%
            </div>
            <p className="text-sm font-semibold text-slate-500 mt-1">
              Točno odgovoreno <strong className="text-slate-900">{score}</strong> od {totalInQuiz} pitanja
            </p>
          </div>

          {/* Stats Badges */}
          <div className={`grid ${isAuthenticated ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-3 max-w-xl mx-auto mb-6`}>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <span className="block text-2xl font-bold text-emerald-700">{score}</span>
              <span className="text-xs text-emerald-600 font-medium">Točni odgovori</span>
            </div>
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
              <span className="block text-2xl font-bold text-rose-700">{totalInQuiz - score}</span>
              <span className="text-xs text-rose-600 font-medium">Netočno</span>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <span className="block text-2xl font-bold text-amber-700">{maxStreak}</span>
              <span className="text-xs text-amber-600 font-medium">Najdulji niz (Streak)</span>
            </div>
            {isAuthenticated && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <span className="block text-2xl font-bold text-blue-700">{Math.max(storedStats.bestScorePercent, finalPercent)}%</span>
                <span className="text-xs text-blue-600 font-medium">Osobni rekord</span>
              </div>
            )}
          </div>

          {!isAuthenticated && onSignInWithGoogle && (
            <div className="max-w-lg mx-auto mb-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-700 text-left">
              <span>
                Ovaj rezultat nije trajno spremljen jer niste prijavljeni. Prijavite se Google računom za čuvanje statistike.
              </span>
              <button
                type="button"
                onClick={onSignInWithGoogle}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 cursor-pointer"
              >
                Prijava s Googleom
              </button>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {incorrectAttempts.length > 0 && (
              <button
                onClick={handleRetryMissed}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Ponovi pogreške ({incorrectAttempts.length})</span>
              </button>
            )}

            <button
              onClick={() => handleStartQuiz()}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Novi kviz (Nova pitanja)</span>
            </button>

            <button
              onClick={() => setIsQuizActive(false)}
              className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-all cursor-pointer"
            >
              Postavke kviza
            </button>
          </div>
        </div>

        {/* Detailed Performance Review of Every Question */}
        <div className="mt-8 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Pregled riješenih pitanja
              </h3>
              <p className="text-xs text-slate-500">
                Provjerite gdje ste odgovorili točno, a gdje je napravljena pogreška
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setReviewFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  reviewFilter === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                Sva ({attempts.length})
              </button>
              <button
                onClick={() => setReviewFilter('incorrect')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  reviewFilter === 'incorrect' ? 'bg-white text-rose-600 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                Pogreške ({incorrectAttempts.length})
              </button>
              <button
                onClick={() => setReviewFilter('correct')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  reviewFilter === 'correct' ? 'bg-white text-emerald-600 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                Točno ({correctAttempts.length})
              </button>
            </div>
          </div>

          {/* List of attempts */}
          <div className="space-y-4">
            {displayedAttempts.map((attempt, idx) => {
              const q = attempt.item.question;
              const userChosenText = attempt.item.options[attempt.selectedIndex];
              const correctText = attempt.item.options[attempt.item.correctIndex];

              return (
                <div 
                  key={q.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    attempt.isCorrect 
                      ? 'bg-emerald-50/20 border-emerald-200' 
                      : 'bg-rose-50/20 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                        #{q.id}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        Dio {q.part}
                      </span>
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        {q.category}
                      </span>
                    </div>

                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      attempt.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {attempt.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Točno</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Pogrešno</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Question */}
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug mb-3">
                    {q.question}
                  </h4>

                  {/* Comparison Box */}
                  <div className="text-xs space-y-1.5 bg-white p-3 rounded-xl border border-slate-200/80">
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

                  {/* Official Catalog Answer Note */}
                  <div className="mt-2.5 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 whitespace-pre-line">
                    <strong className="text-slate-800">Službeni odgovor iz skripte: </strong>
                    <span className="font-bold text-emerald-800">{q.answer}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Render 3: Active Question View (One by one, multiple choice)
  return (
    <div className="max-w-3xl mx-auto py-6 px-4 animate-fadeIn">
      {/* Top Header with Progress and Live Scores */}
      <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900 font-mono text-sm sm:text-base">
            Pitanje {currentIndex + 1} / {totalInQuiz}
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-600">Dio {currentItem.question.part}</span>
        </div>

        {/* Live Score & Streak */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-full text-slate-700 font-semibold">
            <span>Rezultat:</span>
            <strong className="text-emerald-600">{score}</strong>
            <span className="text-slate-400">/</span>
            <span>{currentIndex + (hasAnswered ? 1 : 0)}</span>
          </div>

          {streak >= 2 && (
            <div className="flex items-center gap-1 bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-bold animate-bounce">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{streak} zaredom!</span>
            </div>
          )}

          <button
            onClick={finishQuiz}
            className="text-xs text-slate-400 hover:text-rose-600 underline cursor-pointer ml-1"
          >
            Završi
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-6">
        <div 
          className="bg-amber-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${((currentIndex + (hasAnswered ? 1 : 0)) / totalInQuiz) * 100}%` }}
        />
      </div>

      {/* Main Question Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-lg">
        {/* Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-900 text-white">
              #{currentItem.id}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
              {currentItem.question.category}
            </span>
            {currentItem.question.isPracticed && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300">
                ★ PP (Praktični ispit)
              </span>
            )}
          </div>

          {isAuthenticated && onToggleBookmark && (
            <button
              onClick={() => onToggleBookmark(currentItem.id)}
              className={`p-1.5 rounded-lg cursor-pointer ${
                bookmarkedIds.has(currentItem.id) 
                  ? 'text-amber-500 bg-amber-50' 
                  : 'text-slate-400 hover:bg-slate-100'
              }`}
              title="Spremi pitanje"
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
        <div className="mt-6 space-y-3">
          {currentItem.options.map((option, idx) => {
            const letter = OPTION_LETTERS[idx];
            const isSelected = selectedIndex === idx;
            const isCorrect = idx === currentItem.correctIndex;

            // Determine styling based on answered state
            let buttonStyle = 'bg-slate-50/80 hover:bg-amber-50/50 hover:border-amber-300 text-slate-800 border-slate-200/90';
            let badgeStyle = 'bg-slate-200 text-slate-700 group-hover:bg-amber-500 group-hover:text-slate-950';

            if (hasAnswered) {
              if (isCorrect) {
                // Correct option (highlight green)
                buttonStyle = 'bg-emerald-500 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/30';
                badgeStyle = 'bg-white text-emerald-800 font-black';
              } else if (isSelected) {
                // User picked wrong option (highlight red)
                buttonStyle = 'bg-rose-500 text-white border-rose-600 shadow-md ring-2 ring-rose-500/30';
                badgeStyle = 'bg-white text-rose-800 font-black';
              } else {
                // Other options faded
                buttonStyle = 'bg-slate-50 text-slate-400 border-slate-200 opacity-50 cursor-not-allowed';
                badgeStyle = 'bg-slate-200 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full group p-4 rounded-2xl border-2 text-left transition-all duration-200 flex items-start gap-3 cursor-pointer ${buttonStyle}`}
              >
                {/* Letter Pill */}
                <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${badgeStyle}`}>
                  {letter}
                </span>

                {/* Option Text */}
                <div className="flex-1 font-semibold text-sm sm:text-base leading-snug pt-0.5">
                  {option}
                </div>

                {/* Status Indicator Icon when answered */}
                {hasAnswered && (
                  <div className="shrink-0 pt-0.5">
                    {isCorrect && (
                      <span className="flex items-center gap-1 font-bold text-xs bg-white text-emerald-800 px-2 py-0.5 rounded-full shadow-xs">
                        <Check className="w-3.5 h-3.5" />
                        <span>Točno</span>
                      </span>
                    )}
                    {isSelected && !isCorrect && (
                      <span className="flex items-center gap-1 font-bold text-xs bg-white text-rose-800 px-2 py-0.5 rounded-full shadow-xs">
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
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-emerald-900 text-sm">
                    Izvrsno! Točan odgovor!
                  </h4>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Bod je dodan vašem rezultatu. Službeni odgovor: <strong className="text-emerald-950">{currentItem.question.answer}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-600 text-white font-bold text-xs">
                      {OPTION_LETTERS[currentItem.correctIndex]}
                    </span>
                    <h4 className="font-bold text-amber-950 text-sm">
                      Točan odgovor je pod opcijom {OPTION_LETTERS[currentItem.correctIndex]}:
                    </h4>
                  </div>
                  <div className="text-sm text-slate-950 mt-1.5 font-bold leading-relaxed bg-white/80 p-2.5 rounded-xl border border-amber-200 shadow-xs">
                    {currentItem.options[currentItem.correctIndex]}
                  </div>
                  <div className="mt-2.5 text-xs text-slate-700 bg-white/80 p-2.5 rounded-xl border border-amber-200 flex items-center gap-2">
                    <span className="font-semibold text-slate-600">Službeni odgovor iz ispitne skripte: </span>
                    <strong className="text-emerald-800 font-bold">{currentItem.question.answer}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Next Question CTA */}
            <div className="mt-5 flex justify-end">
              <button
                onClick={handleNextQuestion}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <span>{currentIndex + 1 === totalInQuiz ? 'Pregledaj rezultat kviza' : 'Sljedeće pitanje'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Hint */}
      {!hasAnswered && (
        <p className="text-center text-xs text-slate-400 mt-4">
          Odaberite opciju (A, B, C ili D) za trenutnu provjeru točnosti
        </p>
      )}
    </div>
  );
};

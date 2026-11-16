import React, { useState, useEffect, useMemo } from 'react';
import { 
  Header 
} from './components/Header';
import { 
  CatalogView 
} from './components/CatalogView';
import { 
  QuizMode 
} from './components/QuizMode';
import { 
  FlashcardMode 
} from './components/FlashcardMode';
import { 
  StatsDashboard 
} from './components/StatsDashboard';
import { 
  PdfExportModal 
} from './components/PdfExportModal';
import { 
  ReaderView 
} from './components/ReaderView';
import { 
  PrintView 
} from './components/PrintView';
import { 
  allQuestions, 
  STATS 
} from './data/questions';
import { 
  Question, 
  QuestionCategory, 
  ViewMode,
  UserProgressStats,
  QuizSessionRecord
} from './types';
import { 
  getRankForXp 
} from './utils/gamification';
import { 
  Bookmark, 
  FileDown,
  Train
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import {
  EMPTY_PROGRESS_STATS,
  saveBookmarkedIds,
  saveLearnedIds,
  saveQuizStatsAndHistory,
  saveUserNotes,
  subscribeUserProgress,
} from './services/userProgressService';

export default function App() {
  const { user, authLoading, signInWithGoogle } = useAuth();
  const isAuthenticated = Boolean(user);

  const [activeTab, setActiveTab] = useState<ViewMode>('quiz');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPart, setSelectedPart] = useState<'all' | 1 | 2>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | QuestionCategory>('all');
  const [onlyPP, setOnlyPP] = useState<boolean>(false);
  const [hideLearned, setHideLearned] = useState<boolean>(false);
  const [showAllAnswersDefault, setShowAllAnswersDefault] = useState<boolean>(true);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [quizInitialCategory, setQuizInitialCategory] = useState<'all' | QuestionCategory>('all');
  const [progressReady, setProgressReady] = useState<boolean>(false);

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<number>>(new Set());
  const [learnedIds, setLearnedIds] = useState<Set<number>>(new Set());
  const [userNotes, setUserNotes] = useState<Record<number, string>>({});
  const [progressStats, setProgressStats] = useState<UserProgressStats>(EMPTY_PROGRESS_STATS);

  // Redirect away from auth-only tabs if user signs out
  useEffect(() => {
    if (!authLoading && !user) {
      if (activeTab === 'stats' || activeTab === 'flashcards' || activeTab === 'saved') {
        setActiveTab('quiz');
      }
      if (hideLearned) {
        setHideLearned(false);
      }
    }
  }, [user, authLoading, activeTab, hideLearned]);

  // Subscribe to Firestore user progress when authenticated
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setBookmarkedIds(new Set());
      setLearnedIds(new Set());
      setUserNotes({});
      setProgressStats(EMPTY_PROGRESS_STATS);
      setProgressReady(true);
      return;
    }

    setProgressReady(false);
    const unsubscribe = subscribeUserProgress(
      user.uid,
      (data) => {
        setBookmarkedIds(new Set(data.bookmarkedIds));
        setLearnedIds(new Set(data.learnedIds));
        setUserNotes(data.notes);
        setProgressStats(data.stats);
      },
      () => {
        setProgressReady(true);
      }
    );

    return () => unsubscribe();
  }, [user, authLoading]);

  // Dynamic XP and Rank calculation
  const learnedXp = learnedIds.size * 10;
  const quizXp = progressStats.totalCorrect * 15;
  const notesXp = Object.keys(userNotes).length * 20;
  const totalXp = Math.max(progressStats.xp, learnedXp + quizXp + notesXp);
  const currentRank = getRankForXp(totalXp);

  // Toggle Handlers (persisted to Firestore when authenticated)
  const handleToggleBookmark = (id: number) => {
    if (!user) return;
    const next = new Set(bookmarkedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setBookmarkedIds(next);
    void saveBookmarkedIds(user.uid, Array.from(next));
  };

  const handleToggleLearned = (id: number) => {
    if (!user) return;
    const next = new Set(learnedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLearnedIds(next);
    void saveLearnedIds(user.uid, Array.from(next));
  };

  const handleMarkLearned = (id: number) => {
    if (!user || learnedIds.has(id)) return;
    const next = new Set(learnedIds);
    next.add(id);
    setLearnedIds(next);
    void saveLearnedIds(user.uid, Array.from(next));
  };

  const handleSaveNote = (id: number, note: string) => {
    if (!user) return;
    const next = { ...userNotes };
    if (note.trim()) {
      next[id] = note.trim().slice(0, 1000);
    } else {
      delete next[id];
    }
    setUserNotes(next);
    void saveUserNotes(user.uid, next);
  };

  const handleResetFilters = () => {
    setSelectedPart('all');
    setSelectedCategory('all');
    setOnlyPP(false);
    setHideLearned(false);
    setSearchQuery('');
  };

  // When a quiz session finishes, log it in progress history and persist to Firestore
  const handleQuizCompleted = (session: {
    totalQuestions: number;
    correctCount: number;
    percent: number;
    category: string;
    part: 'all' | 1 | 2;
    xpEarned: number;
    longestStreak: number;
  }) => {
    if (!user) return;
    const updatedRecord: QuizSessionRecord = {
      id: 'session_' + Date.now(),
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('hr-HR', {
        day: 'numeric',
        month: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      totalQuestions: session.totalQuestions,
      correctCount: session.correctCount,
      percent: session.percent,
      category: session.category,
      part: session.part,
      xpEarned: session.xpEarned
    };

    const nextStats: UserProgressStats = {
      xp: progressStats.xp + session.xpEarned,
      quizzesCompleted: progressStats.quizzesCompleted + 1,
      totalQuestionsAnswered: progressStats.totalQuestionsAnswered + session.totalQuestions,
      totalCorrect: progressStats.totalCorrect + session.correctCount,
      bestScorePercent: Math.max(progressStats.bestScorePercent, session.percent),
      longestStreak: Math.max(progressStats.longestStreak, session.longestStreak),
      history: [...(progressStats.history || []), updatedRecord].slice(-50)
    };

    setProgressStats(nextStats);
    void saveQuizStatsAndHistory(user.uid, nextStats);
  };

  const handleStartQuizCategory = (category: QuestionCategory) => {
    setQuizInitialCategory(category);
    setActiveTab('quiz');
  };

  const handleResetStats = () => {
    if (!user) return;
    setProgressStats(EMPTY_PROGRESS_STATS);
    void saveQuizStatsAndHistory(user.uid, EMPTY_PROGRESS_STATS);
  };

  // Filter questions based on state
  const filteredQuestions = useMemo(() => {
    let result = [...allQuestions];

    // Saved tab filter
    if (activeTab === 'saved') {
      result = result.filter(q => bookmarkedIds.has(q.id));
    }

    // Part filter
    if (selectedPart !== 'all') {
      result = result.filter(q => q.part === selectedPart);
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(q => q.category === selectedCategory);
    }

    // PP Practical filter
    if (onlyPP) {
      result = result.filter(q => q.isPracticed);
    }

    // Hide learned filter
    if (hideLearned) {
      result = result.filter(q => !learnedIds.has(q.id));
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const numMatch = q.match(/^#?(\d+)$/);
      if (numMatch) {
        const idNum = parseInt(numMatch[1], 10);
        result = result.filter(item => item.id === idNum);
      } else {
        result = result.filter(
          item =>
            item.question.toLowerCase().includes(q) ||
            item.answer.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
        );
      }
    }

    return result;
  }, [
    activeTab,
    selectedPart,
    selectedCategory,
    onlyPP,
    hideLearned,
    searchQuery,
    bookmarkedIds,
    learnedIds
  ]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-amber-500 selection:text-white">
      {/* App Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        learnedCount={learnedIds.size}
        totalCount={allQuestions.length}
        bookmarkedCount={bookmarkedIds.size}
        totalXp={totalXp}
        rankBadge={currentRank.badge}
        rankTitle={currentRank.title}
        onOpenPdfModal={() => setIsPdfModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 no-print">
        {activeTab === 'catalog' && (
          <CatalogView
            questions={filteredQuestions}
            totalQuestionsCount={allQuestions.length}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedPart={selectedPart}
            setSelectedPart={setSelectedPart}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onlyPP={onlyPP}
            setOnlyPP={setOnlyPP}
            hideLearned={hideLearned}
            setHideLearned={setHideLearned}
            showAllAnswersDefault={showAllAnswersDefault}
            setShowAllAnswersDefault={setShowAllAnswersDefault}
            bookmarkedIds={bookmarkedIds}
            learnedIds={learnedIds}
            userNotes={userNotes}
            onToggleBookmark={handleToggleBookmark}
            onToggleLearned={handleToggleLearned}
            onSaveNote={handleSaveNote}
            onResetFilters={handleResetFilters}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
            isAuthenticated={isAuthenticated}
            onSignIn={signInWithGoogle}
          />
        )}

        {activeTab === 'reader' && (
          <ReaderView
            questions={filteredQuestions}
            allQuestions={allQuestions}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
            bookmarkedIds={bookmarkedIds}
            learnedIds={learnedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleLearned={handleToggleLearned}
          />
        )}

        {isAuthenticated && activeTab === 'saved' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-amber-500 fill-amber-500" />
                  <span>Spremljena pitanja za ponavljanje ({filteredQuestions.length})</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Ovdje se nalaze sva pitanja koja ste označili zvjezdicom za brzi pregled
                </p>
              </div>
            </div>

            {!progressReady ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 text-sm text-slate-500">
                Učitavanje spremljenih pitanja...
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300 p-8">
                <Bookmark className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">Nema spremljenih pitanja</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Kliknite na ikonu oznake (bookmark) pored bilo kojeg pitanja u skripti kako biste ga spremili ovdje.
                </p>
                <button
                  onClick={() => setActiveTab('catalog')}
                  className="mt-4 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
                >
                  Otvori cijelu skriptu
                </button>
              </div>
            ) : (
              <CatalogView
                questions={filteredQuestions}
                totalQuestionsCount={allQuestions.length}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedPart={selectedPart}
                setSelectedPart={setSelectedPart}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                onlyPP={onlyPP}
                setOnlyPP={setOnlyPP}
                hideLearned={hideLearned}
                setHideLearned={setHideLearned}
                showAllAnswersDefault={showAllAnswersDefault}
                setShowAllAnswersDefault={setShowAllAnswersDefault}
                bookmarkedIds={bookmarkedIds}
                learnedIds={learnedIds}
                userNotes={userNotes}
                onToggleBookmark={handleToggleBookmark}
                onToggleLearned={handleToggleLearned}
                onSaveNote={handleSaveNote}
                onResetFilters={handleResetFilters}
                isAuthenticated={isAuthenticated}
              />
            )}
          </div>
        )}

        {activeTab === 'quiz' && (
          <QuizMode
            allQuestions={allQuestions}
            onMarkLearned={handleMarkLearned}
            onToggleBookmark={handleToggleBookmark}
            bookmarkedIds={bookmarkedIds}
            initialCategory={quizInitialCategory}
            isAuthenticated={isAuthenticated}
            userStats={progressStats}
            onSignInWithGoogle={signInWithGoogle}
            onQuizCompleted={handleQuizCompleted}
          />
        )}

        {isAuthenticated && activeTab === 'stats' && (
          <StatsDashboard
            allQuestions={allQuestions}
            learnedIds={learnedIds}
            userNotes={userNotes}
            stats={progressStats}
            onStartQuizCategory={handleStartQuizCategory}
            onResetStats={handleResetStats}
          />
        )}

        {isAuthenticated && activeTab === 'flashcards' && (
          <FlashcardMode
            questions={filteredQuestions.length > 0 ? filteredQuestions : allQuestions}
            bookmarkedIds={bookmarkedIds}
            learnedIds={learnedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleLearned={handleToggleLearned}
          />
        )}
      </main>

      {/* Footer with Railway Examination Reference Information */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-8 border-t border-slate-800 no-print mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-slate-800/80">
            <div>
              <div className="flex items-center gap-2 text-white font-bold text-sm mb-2">
                <Train className="w-4 h-4 text-amber-500" />
                <span>Katalog Ispitnih Pitanja</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Stručni ispit za radno mjesto: Pomoćnik voditelja nadzorne grupe / Pružni poslovođa. Obuhvaća cjelokupni katalog od pitanja 40 do 497.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-2">
                Ključni Pravilnici i Upute
              </h4>
              <ul className="space-y-1 text-slate-400 text-xs">
                <li>• Signalni i Prometni pravilnik (RH-314, RH-315)</li>
                <li>• Pravilnik RH-317 (Zaštitni pružni pojas i ŽCP)</li>
                <li>• Uputa HŽI-333 (Zimski uvjeti i rad)</li>
                <li>• Uputa HŽI-337 (Evidencija lomova i deformacija)</li>
                <li>• Upute 339a/b/c (Geometrija kolosijeka, EM-120 & TrackScan)</li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold text-xs uppercase tracking-wider mb-2">
                Funkcije za učenje i pripremu
              </h4>
              <ul className="space-y-1 text-slate-400 text-xs">
                <li>• Preuzimanje PDF formata jednim klikom</li>
                <li>• Statistika učenja, XP bodovi i željeznički rangovi</li>
                <li>• Sakrivanje odgovora za aktivno prisjećanje</li>
                <li>• Kviz za vježbanje i Kartice (Flashcards)</li>
              </ul>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-3">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="font-semibold text-amber-400">Važna napomena:</span>
              <span>Ovo nije službena skripta, to je samo pripomoć za polaganje ispita za pomoćnika nadzornika.</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button 
                onClick={() => setIsPdfModalOpen(true)}
                className="hover:text-amber-400 underline cursor-pointer text-slate-400 flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5 text-amber-500" />
                <span>Preuzmi PDF skriptu</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Action Button for PDF (Quick access across all tabs with 0 mobile header clutter) */}
      <button
        onClick={() => setIsPdfModalOpen(true)}
        title="Preuzmi PDF skriptu"
        aria-label="Preuzmi PDF"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm rounded-full shadow-xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer no-print"
      >
        <FileDown className="w-4 h-4" />
        <span className="hidden sm:inline">Preuzmi PDF</span>
        <span className="sm:hidden font-bold">PDF</span>
      </button>

      {/* Dedicated Print View Component (hidden on screen, visible on print) */}
      <PrintView questions={allQuestions} />

      {/* PDF Export Modal */}
      <PdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        questions={allQuestions}
      />
    </div>
  );
}

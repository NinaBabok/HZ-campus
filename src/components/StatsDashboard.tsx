import React, { useState } from 'react';
import { 
  Award, 
  TrendingUp, 
  Flame, 
  CheckCircle2, 
  BookOpen, 
  Target, 
  Zap, 
  RotateCcw, 
  Play, 
  HelpCircle,
  FileEdit,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  Layers,
  Train
} from 'lucide-react';
import { Question, UserProgressStats, QuestionCategory } from '../types';
import { CATEGORIES } from '../data/questions';
import { 
  getRankForXp, 
  RAILWAY_RANKS, 
  calculateAchievements, 
  calculateExamReadiness 
} from '../utils/gamification';

interface StatsDashboardProps {
  allQuestions: Question[];
  learnedIds: Set<number>;
  userNotes: Record<number, string>;
  stats: UserProgressStats;
  onStartQuizCategory: (category: QuestionCategory) => void;
  onResetStats: () => void;
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  allQuestions,
  learnedIds,
  userNotes,
  stats,
  onStartQuizCategory,
  onResetStats
}) => {
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Calculate dynamic XP
  // +10 XP per learned question, +15 XP per correct quiz question, +20 XP per note, + quiz session bonuses
  const learnedXp = learnedIds.size * 10;
  const quizXp = stats.totalCorrect * 15;
  const notesXp = Object.keys(userNotes).length * 20;
  const totalXp = Math.max(stats.xp, learnedXp + quizXp + notesXp);

  const currentRank = getRankForXp(totalXp);
  const nextRank = RAILWAY_RANKS[Math.min(RAILWAY_RANKS.length - 1, currentRank.level)];
  const isMaxRank = currentRank.level >= RAILWAY_RANKS.length;

  const xpIntoCurrentLevel = totalXp - currentRank.minXp;
  const xpNeededForLevel = nextRank ? nextRank.minXp - currentRank.minXp : 1000;
  const levelProgressPercent = isMaxRank 
    ? 100 
    : Math.min(100, Math.max(0, Math.round((xpIntoCurrentLevel / xpNeededForLevel) * 100)));

  // Overall accuracy
  const overallQuizAccuracy = stats.totalQuestionsAnswered > 0 
    ? Math.round((stats.totalCorrect / stats.totalQuestionsAnswered) * 100) 
    : 0;

  // Readiness
  const readiness = calculateExamReadiness(
    learnedIds.size,
    allQuestions.length,
    overallQuizAccuracy,
    stats.quizzesCompleted
  );

  // Badges
  const achievements = calculateAchievements(
    stats,
    learnedIds.size,
    Object.keys(userNotes).length,
    allQuestions.length
  );
  const unlockedBadgesCount = achievements.filter(b => b.unlocked).length;

  // Category breakdown
  const categoryStats = CATEGORIES.map(cat => {
    const questionsInCat = allQuestions.filter(q => q.category === cat.name);
    const learnedInCat = questionsInCat.filter(q => learnedIds.has(q.id)).length;
    const percent = Math.round((learnedInCat / questionsInCat.length) * 100);
    return {
      ...cat,
      learnedCount: learnedInCat,
      totalCount: questionsInCat.length,
      percent
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* 1. HERO CARD: Railway Rank & XP Level */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-slate-700/80 mb-8 relative overflow-hidden">
        {/* Subtle decorative background element */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-amber-500/10 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          {/* Avatar & Rank Info */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-slate-800/90 border-2 border-amber-500/40 flex items-center justify-center text-4xl sm:text-5xl shadow-xl shadow-amber-500/10 shrink-0">
              {currentRank.badge}
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold tabular-nums">
                <span className="text-amber-400">Razina {currentRank.level} od {RAILWAY_RANKS.length}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Željeznički rang</span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white mt-1 tracking-tight">
                {currentRank.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl leading-relaxed">
                {currentRank.description}
              </p>
            </div>
          </div>

          {/* XP Progress Capsule */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 sm:p-5 min-w-[280px] lg:w-80 shrink-0">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-400 font-medium">Iskustveni bodovi (XP):</span>
              <span className="font-mono font-bold text-amber-400 text-sm">
                {totalXp} XP
              </span>
            </div>

            {/* Level Bar */}
            <div className="w-full bg-slate-700/80 h-3 rounded-full overflow-hidden p-0.5">
              <div 
                className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-500 shadow-sm"
                style={{ width: `${levelProgressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>{currentRank.title}</span>
              {!isMaxRank ? (
                <span>Do sljedećeg ranga: <strong>{nextRank.minXp - totalXp} XP</strong></span>
              ) : (
                <span className="text-amber-400 font-bold">Maksimalni čin! 🏆</span>
              )}
            </div>
          </div>
        </div>

        {/* XP Points Breakdown Pills */}
        <div className="mt-6 pt-6 border-t border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Naučena pitanja: <strong>+{learnedXp} XP</strong></span>
          </div>
          <span className="text-slate-600">•</span>
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Točni odgovori u kvizu: <strong>+{quizXp} XP</strong></span>
          </div>
          <span className="text-slate-600">•</span>
          <div className="flex items-center gap-1.5">
            <FileEdit className="w-4 h-4 text-blue-400" />
            <span>Vlastite bilješke: <strong>+{notesXp} XP</strong></span>
          </div>
        </div>
      </div>

      {/* 2. KEY METRICS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Exam Readiness Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold mb-2">
            <span>Spremnost za ispit</span>
            <Target className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
              {readiness.score}%
            </span>
          </div>
          <p className={`text-xs font-semibold mt-1 ${readiness.color}`}>
            {readiness.levelText}
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${readiness.score}%` }}
            />
          </div>
        </div>

        {/* Mastered Questions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold mb-2">
            <span>Usvojeno gradivo</span>
            <BookOpen className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              {learnedIds.size}
            </span>
            <span className="text-xs text-slate-400 font-medium">od {allQuestions.length}</span>
          </div>
          <p className="text-xs text-emerald-700 font-medium mt-1 tabular-nums">
            {Math.round((learnedIds.size / allQuestions.length) * 100)}% kataloga naučeno
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${(learnedIds.size / allQuestions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Quiz Accuracy */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold mb-2">
            <span>Točnost na kvizovima</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              {overallQuizAccuracy}%
            </span>
            <span className="text-xs text-slate-400 font-medium">({stats.totalCorrect} / {stats.totalQuestionsAnswered})</span>
          </div>
          <p className="text-xs text-blue-700 font-medium mt-1 tabular-nums">
            Riješeno {stats.quizzesCompleted} kviz sesija
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div 
              className="bg-blue-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${overallQuizAccuracy}%` }}
            />
          </div>
        </div>

        {/* Longest Streak & Best Score */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold mb-2">
            <span>Najdulji niz & Rekord</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-extrabold text-slate-900 font-mono">
              {stats.longestStreak}
            </span>
            <span className="text-xs text-slate-500 font-medium">zaredom</span>
          </div>
          <p className="text-xs text-orange-700 font-medium mt-1 tabular-nums">
            Najbolji rezultat: <strong>{stats.bestScorePercent}%</strong>
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
            <div 
              className="bg-orange-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, stats.longestStreak * 10)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. CATEGORY MASTERY BREAKDOWN (THE 10 RAILWAY DISCIPLINES) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-500" />
              <span>Napredak po ispitnim cjelinama</span>
            </h3>
            <p className="text-xs text-slate-500">
              Pregled naučenih pitanja za svaku od 10 željezničkih disciplina
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryStats.map(cat => (
            <div 
              key={cat.name} 
              className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {cat.name}
                  </h4>
                  <span className="text-xs font-mono font-bold text-slate-800 shrink-0 tabular-nums">
                    {cat.percent}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-1 mb-2">
                  {cat.description}
                </p>
              </div>

              <div>
                {/* Progress bar */}
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
                  <div 
                    className="bg-amber-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>Naučeno: <strong className="text-slate-800">{cat.learnedCount}</strong> / {cat.totalCount} pitanja</span>
                  <button
                    onClick={() => onStartQuizCategory(cat.name)}
                    className="min-h-[36px] px-1.5 inline-flex items-center gap-1 font-bold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
                  >
                    <span>Vježbaj kviz</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. ACHIEVEMENTS & BADGES */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>Značke i postignuća</span>
            </h3>
            <p className="text-xs text-slate-500">
              Otključano {unlockedBadgesCount} od {achievements.length} postignuća
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map(badge => (
            <div 
              key={badge.id}
              className={`p-4 rounded-2xl border transition-all text-left ${
                badge.unlocked
                  ? 'bg-amber-50/40 border-amber-300 shadow-xs'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{badge.icon}</span>
                {badge.unlocked ? (
                  <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Otključano</span>
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                    {badge.progress}%
                  </span>
                )}
              </div>

              <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                {badge.title}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                {badge.description}
              </p>

              {!badge.unlocked && (
                <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden mt-3">
                  <div 
                    className="bg-amber-500 h-full rounded-full transition-all"
                    style={{ width: `${badge.progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. RECENT QUIZ SESSIONS HISTORY */}
      {stats.history && stats.history.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>Povijest nedavnih kvizova</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs">
                  <th className="py-2.5 font-semibold">Datum i vrijeme</th>
                  <th className="py-2.5 font-semibold">Područje</th>
                  <th className="py-2.5 font-semibold">Pitanja</th>
                  <th className="py-2.5 font-semibold">Točnost</th>
                  <th className="py-2.5 font-semibold text-right">Osvojeno XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {stats.history.slice(-6).reverse().map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 font-medium text-slate-700">{record.dateStr}</td>
                    <td className="py-3 text-slate-900 font-semibold">{record.category}</td>
                    <td className="py-3 text-slate-600">{record.correctCount} / {record.totalQuestions}</td>
                    <td className="py-3 font-bold font-mono">
                      <span className={record.percent >= 80 ? 'text-emerald-600' : record.percent >= 60 ? 'text-amber-600' : 'text-rose-600'}>
                        {record.percent}%
                      </span>
                    </td>
                    <td className="py-3 text-right font-bold text-amber-600">
                      +{record.xpEarned} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reset stats option */}
      <div className="text-center pt-4 border-t border-slate-200">
        {!showResetConfirm ? (
          <button
            onClick={() => setShowResetConfirm(true)}
            className="min-h-[40px] px-3 text-xs text-slate-500 hover:text-rose-600 underline cursor-pointer"
          >
            Resetiraj statistiku učenja
          </button>
        ) : (
          <div className="inline-flex flex-wrap items-center justify-center gap-3 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800">
            <span>Jeste li sigurni da želite obrisati sve rezultate i XP bodove?</span>
            <button
              onClick={() => {
                onResetStats();
                setShowResetConfirm(false);
              }}
              className="min-h-[36px] px-3 py-1.5 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 cursor-pointer"
            >
              Da, resetiraj
            </button>
            <button
              onClick={() => setShowResetConfirm(false)}
              className="min-h-[36px] px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Odustani
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

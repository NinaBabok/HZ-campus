import React from 'react';
import { 
  Filter, 
  Layers, 
  Eye, 
  EyeOff, 
  Star, 
  CheckCircle2, 
  RotateCcw,
  Tag,
  ArrowUpDown,
  FileDown,
  Search
} from 'lucide-react';
import { Question, QuestionCategory } from '../types';
import { QuestionCard } from './QuestionCard';
import { CATEGORIES } from '../data/questions';

interface CatalogViewProps {
  questions: Question[];
  totalQuestionsCount: number;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  selectedPart: 'all' | 1 | 2;
  setSelectedPart: (p: 'all' | 1 | 2) => void;
  selectedCategory: 'all' | QuestionCategory;
  setSelectedCategory: (c: 'all' | QuestionCategory) => void;
  onlyPP: boolean;
  setOnlyPP: (v: boolean) => void;
  hideLearned: boolean;
  setHideLearned: (v: boolean) => void;
  showAllAnswersDefault: boolean;
  setShowAllAnswersDefault: (v: boolean) => void;
  bookmarkedIds: Set<number>;
  learnedIds: Set<number>;
  userNotes: Record<number, string>;
  onToggleBookmark: (id: number) => void;
  onToggleLearned: (id: number) => void;
  onSaveNote: (id: number, note: string) => void;
  onResetFilters: () => void;
  onOpenPdfModal?: () => void;
  isAuthenticated?: boolean;
  onSignIn?: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  questions,
  totalQuestionsCount,
  searchQuery = '',
  setSearchQuery,
  selectedPart,
  setSelectedPart,
  selectedCategory,
  setSelectedCategory,
  onlyPP,
  setOnlyPP,
  hideLearned,
  setHideLearned,
  showAllAnswersDefault,
  setShowAllAnswersDefault,
  bookmarkedIds,
  learnedIds,
  userNotes,
  onToggleBookmark,
  onToggleLearned,
  onSaveNote,
  onResetFilters,
  onOpenPdfModal,
  isAuthenticated = false,
  onSignIn
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Control Panel / Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-sm mb-6 no-print">
        {/* Prominent Search Bar (Relocated from header for optimal layout and comfort) */}
        {setSearchQuery && (
          <div className="mb-4 pb-4 border-b border-slate-100">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pretraži pitanja po broju (#40, 120...) ili pojmu (npr. pragovi, skretnica, brzina)..."
                className="w-full bg-slate-50 hover:bg-white focus:bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 rounded-xl pl-10 pr-24 py-2.5 border border-slate-200 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all shadow-xs"
              />
              {searchQuery && (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
                    {questions.length} {questions.length === 1 ? 'rezultat' : 'rezultata'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-slate-600 hover:text-slate-900 bg-slate-200/80 hover:bg-slate-300 px-2 py-1 rounded-lg cursor-pointer transition-colors"
                    title="Očisti pretragu"
                  >
                    Očisti ✕
                  </button>
                </div>
              )}
            </div>
            {searchQuery && (
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 px-1">
                <span>
                  Prikazano: <strong className="text-slate-800 font-semibold">{questions.length}</strong> od <strong className="text-slate-800 font-semibold">{totalQuestionsCount}</strong> pitanja za pojam <span className="text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60">"{searchQuery}"</span>
                </span>
                <button 
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-amber-600 hover:text-amber-700 font-semibold hover:underline cursor-pointer"
                >
                  Prikaži sva pitanja
                </button>
              </div>
            )}
          </div>
        )}
        {/* Row 1: Part Toggle & Quick Switches */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          {/* Part Selection Pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setSelectedPart('all')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                selectedPart === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sva pitanja (458)
            </button>
            <button
              type="button"
              onClick={() => setSelectedPart(1)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                selectedPart === 1
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dio 1 (40–247)
            </button>
            <button
              type="button"
              onClick={() => setSelectedPart(2)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                selectedPart === 2
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dio 2 (248–497)
            </button>
          </div>

          {/* Quick Action Toggles */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            {/* Practical PP Only */}
            <button
              onClick={() => setOnlyPP(!onlyPP)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer ${
                onlyPP
                  ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyPP ? 'fill-amber-600 text-amber-600' : ''}`} />
              <span>Samo PP (Praktični)</span>
            </button>

            {/* Hide Learned (Only when signed in) */}
            {isAuthenticated && (
              <button
                onClick={() => setHideLearned(!hideLearned)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer ${
                  hideLearned
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 ${hideLearned ? 'text-emerald-600' : ''}`} />
                <span>Sakrij naučeno</span>
              </button>
            )}

            {/* Toggle All Answers */}
            <button
              onClick={() => setShowAllAnswersDefault(!showAllAnswersDefault)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              {showAllAnswersDefault ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  <span>Sakrij sve odgovore</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-amber-600" />
                  <span>Otkrij sve odgovore</span>
                </>
              )}
            </button>

            {/* Quick PDF button */}
            {onOpenPdfModal && (
              <button
                onClick={onOpenPdfModal}
                title="Preuzmi PDF format skripte"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-all cursor-pointer shadow-2xs"
              >
                <FileDown className="w-3.5 h-3.5 text-amber-600" />
                <span>Preuzmi PDF</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Category Selector */}
        <div className="pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>Područja i teme</span>
            </span>

            {(selectedCategory !== 'all' || selectedPart !== 'all' || onlyPP || hideLearned || !!searchQuery) && (
              <button
                onClick={onResetFilters}
                className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-700 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Poništi filtere</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Sve teme ({totalQuestionsCount})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat.name
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        </div>

        {/* Subtle Auth Prompt when unauthenticated */}
        {!isAuthenticated && onSignIn && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Želite spremati pitanja, pisati bilješke i označavati naučeno? Prijavite se Google računom kako bi napredak ostao trajno sačuvan.
            </span>
            <button
              type="button"
              onClick={onSignIn}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 self-start sm:self-center cursor-pointer transition-colors"
            >
              Prijava s Googleom
            </button>
          </div>
        )}
      </div>

      {/* List Count Info */}
      <div className="flex items-center justify-between mb-4 px-1">
        <p className="text-xs font-semibold text-slate-500">
          Prikazano: <strong className="text-slate-900">{questions.length}</strong> od {totalQuestionsCount} pitanja
        </p>
      </div>

      {/* Questions List */}
      {questions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300 p-8">
          <Filter className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Nema pronađenih pitanja</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Nijedno pitanje ne odgovara zadanim filterima ili pojmu pretraživanja.
          </p>
          <button
            onClick={onResetFilters}
            className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow cursor-pointer"
          >
            Poništi filtere
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              isBookmarked={bookmarkedIds.has(q.id)}
              isLearned={learnedIds.has(q.id)}
              userNote={userNotes[q.id]}
              onToggleBookmark={onToggleBookmark}
              onToggleLearned={onToggleLearned}
              onSaveNote={onSaveNote}
              showAllAnswersDefault={showAllAnswersDefault}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}
    </div>
  );
};

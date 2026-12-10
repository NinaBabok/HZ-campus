import React, { useState, useEffect } from 'react';
import { 
  RotateCw, 
  ArrowLeft, 
  ArrowRight, 
  Shuffle, 
  Bookmark, 
  CheckCircle,
  HelpCircle,
  Sparkles,
  Layers
} from 'lucide-react';
import { Question } from '../types';

interface FlashcardModeProps {
  questions: Question[];
  bookmarkedIds: Set<number>;
  learnedIds: Set<number>;
  onToggleBookmark: (id: number) => void;
  onToggleLearned: (id: number) => void;
}

export const FlashcardMode: React.FC<FlashcardModeProps> = ({
  questions,
  bookmarkedIds,
  learnedIds,
  onToggleBookmark,
  onToggleLearned
}) => {
  const [items, setItems] = useState<Question[]>(questions);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  // Sync if input changes
  useEffect(() => {
    setItems(questions);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [questions]);

  const currentQ = items[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCurrentIndex(0); // loop
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else {
      setCurrentIndex(items.length - 1);
    }
  };

  const handleShuffle = () => {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setItems(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, items.length]);

  if (!currentQ) {
    return (
      <div className="text-center py-12 text-slate-500">
        Nema dostupnih pitanja prema odabranom filteru.
      </div>
    );
  }

  const isBookmarked = bookmarkedIds.has(currentQ.id);
  const isLearned = learnedIds.has(currentQ.id);

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      {/* Top Bar with controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 tabular-nums">
          <span className="font-mono text-sm font-bold text-slate-900">
            {currentIndex + 1} / {items.length}
          </span>
          <span className="text-xs text-slate-500">kartica</span>
        </div>

        <button
          onClick={handleShuffle}
          className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Izmiješaj</span>
        </button>
      </div>

      {/* Flip Card Container */}
      <div 
        role="button"
        tabIndex={0}
        onClick={() => setIsFlipped(!isFlipped)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            setIsFlipped(prev => !prev);
          }
        }}
        className="min-h-[340px] sm:min-h-[380px] bg-white rounded-2xl border-2 border-slate-200 hover:border-amber-400 p-6 sm:p-8 shadow-sm flex flex-col justify-between cursor-pointer transition-colors duration-150 relative select-none"
      >
        {/* Top Metadata */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="font-mono font-bold text-slate-900">
              #{currentQ.id}
            </span>
            <span aria-hidden="true">·</span>
            <span>Dio {currentQ.part}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{currentQ.category}</span>
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => onToggleBookmark(currentQ.id)}
              title={isBookmarked ? 'Ukloni iz spremljenih' : 'Spremi pitanje'}
              aria-label={isBookmarked ? 'Ukloni iz spremljenih' : 'Spremi pitanje'}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg cursor-pointer ${isBookmarked ? 'text-amber-600 bg-amber-50' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onToggleLearned(currentQ.id)}
              title={isLearned ? 'Označi kao nenaučeno' : 'Označi kao naučeno'}
              aria-label={isLearned ? 'Označi kao nenaučeno' : 'Označi kao naučeno'}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg cursor-pointer ${isLearned ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              <CheckCircle className={`w-4 h-4 ${isLearned ? 'fill-emerald-600 text-white' : ''}`} />
            </button>
          </div>
        </div>

        {/* Card Center Content */}
        <div className="my-auto py-6">
          {!isFlipped ? (
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-2">
                Pitanje (kliknite za odgovor)
              </span>
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900 leading-snug">
                {currentQ.question}
              </h2>
            </div>
          ) : (
            <div className="animate-fadeIn">
              <span className="text-xs font-semibold text-amber-700 block mb-2">
                Točan odgovor
              </span>
              <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
                {currentQ.answer}
              </div>
            </div>
          )}
        </div>

        {/* Card Footer Hint */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isFlipped ? 'Kliknite za pitanje' : 'Kliknite za odgovor'}</span>
          </span>
          <span className="hidden sm:inline">Tipka Razmak (Space) okreće karticu</span>
        </div>
      </div>

      {/* Prev / Next Controls */}
      <div className="mt-6 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrev}
          className="min-h-[44px] flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Prethodna</span>
        </button>

        <button
          type="button"
          onClick={() => setIsFlipped(!isFlipped)}
          className="min-h-[44px] px-4 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
        >
          {isFlipped ? 'Prikaži pitanje' : 'Okreni karticu'}
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="min-h-[44px] flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Sljedeća</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

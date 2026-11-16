import React, { useState } from 'react';
import { 
  Bookmark, 
  CheckCircle, 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  FileEdit,
  Tag,
  Share2
} from 'lucide-react';
import { Question } from '../types';

interface QuestionCardProps {
  question: Question;
  isBookmarked: boolean;
  isLearned: boolean;
  userNote?: string;
  onToggleBookmark: (id: number) => void;
  onToggleLearned: (id: number) => void;
  onSaveNote: (id: number, note: string) => void;
  showAllAnswersDefault?: boolean;
  isAuthenticated?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  isBookmarked,
  isLearned,
  userNote,
  onToggleBookmark,
  onToggleLearned,
  onSaveNote,
  showAllAnswersDefault = true,
  isAuthenticated = false
}) => {
  const [showAnswer, setShowAnswer] = useState<boolean>(showAllAnswersDefault);
  const [copied, setCopied] = useState<boolean>(false);
  const [isEditingNote, setIsEditingNote] = useState<boolean>(false);
  const [noteText, setNoteText] = useState<string>(userNote || '');

  // Keep state synced if parent global toggle changes
  React.useEffect(() => {
    setShowAnswer(showAllAnswersDefault);
  }, [showAllAnswersDefault]);

  const handleCopy = () => {
    const textToCopy = `Pitanje ${question.id}: ${question.question}\nOdgovor: ${question.answer}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveNoteSubmit = () => {
    onSaveNote(question.id, noteText);
    setIsEditingNote(false);
  };

  // Color mapping based on category
  const getBadgeStyle = (category: string) => {
    switch (category) {
      case 'Signalizacija i signali':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Promet i pružna vozila':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Zaštitni pružni pojas i ŽCP':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Donji ustroj pruge i objekti':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Gornji ustroj kolosijeka':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Dugi tračni trak (DTT) i zavarivanje':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Zimski uvjeti i evidencija lomova':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case 'Geometrija kolosijeka i pragovi':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'SS i TK postrojenja':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Kontaktna mreža i elektroenergetika':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div 
      className={`relative rounded-2xl border transition-all duration-200 ${
        isLearned 
          ? 'bg-emerald-50/20 border-emerald-200 shadow-sm' 
          : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow-md'
      }`}
    >
      {/* Top Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-2.5 border-b border-slate-100">
        <div className="flex items-center flex-wrap gap-2">
          {/* Question Number Pill */}
          <span className="inline-flex items-center justify-center font-mono font-bold text-sm px-2.5 py-0.5 rounded-lg bg-slate-900 text-white shadow-xs">
            #{question.id}
          </span>

          {/* Part Tag */}
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
            question.part === 1 ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-purple-50 text-purple-700 border-purple-200'
          }`}>
            Dio {question.part}
          </span>

          {/* Practical Tag (PP) */}
          {question.isPracticed && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
              <span>★ PP</span>
              <span className="hidden sm:inline font-normal text-[11px]">(Pružni poslovođa)</span>
            </span>
          )}

          {/* Category */}
          <span className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${getBadgeStyle(question.category)} flex items-center gap-1`}>
            <Tag className="w-3 h-3 opacity-70" />
            <span>{question.category}</span>
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center space-x-1">
          {/* Copy */}
          <button
            onClick={handleCopy}
            title="Kopiraj pitanje i odgovor"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>

          {/* Personal tracking actions (Only for signed-in users) */}
          {isAuthenticated && (
            <>
              {/* Add / Edit Note */}
              <button
                onClick={() => setIsEditingNote(!isEditingNote)}
                title="Moja bilješka"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  userNote 
                    ? 'text-amber-600 bg-amber-50 hover:bg-amber-100' 
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileEdit className="w-4 h-4" />
              </button>

              {/* Bookmark */}
              <button
                onClick={() => onToggleBookmark(question.id)}
                title={isBookmarked ? 'Ukloni iz spremljenih' : 'Spremi pitanje'}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isBookmarked 
                    ? 'text-amber-500 hover:text-amber-600 bg-amber-50' 
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              </button>

              {/* Mark as Learned */}
              <button
                onClick={() => onToggleLearned(question.id)}
                title={isLearned ? 'Označi kao nenaučeno' : 'Označi kao naučeno'}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isLearned
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700'
                }`}
              >
                <CheckCircle className={`w-3.5 h-3.5 ${isLearned ? 'fill-white text-emerald-500' : ''}`} />
                <span className="hidden sm:inline">{isLearned ? 'Naučeno' : 'Nauči'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Question Content */}
      <div className="px-5 py-4">
        <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
          {question.question}
        </h3>

        {/* Note Display / Input (Only for signed-in users) */}
        {isAuthenticated && isEditingNote && (
          <div className="mt-3 p-3 bg-amber-50/70 border border-amber-200 rounded-xl">
            <label className="block text-xs font-bold text-amber-900 mb-1">
              Osobna bilješka za pitanje #{question.id}:
            </label>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Zapiši podsjetnik, mnemotehniku ili važnu opasku..."
              rows={2}
              className="w-full text-xs text-slate-800 bg-white border border-amber-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => setIsEditingNote(false)}
                className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
              >
                Odustani
              </button>
              <button
                onClick={handleSaveNoteSubmit}
                className="px-3 py-1 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded cursor-pointer"
              >
                Spremi bilješku
              </button>
            </div>
          </div>
        )}

        {isAuthenticated && userNote && !isEditingNote && (
          <div className="mt-2.5 px-3 py-1.5 bg-amber-50/90 border-l-3 border-amber-500 rounded-r-lg text-xs text-amber-900 flex items-start justify-between">
            <div>
              <span className="font-semibold">Moja bilješka: </span>
              <span>{userNote}</span>
            </div>
            <button 
              onClick={() => setIsEditingNote(true)} 
              className="text-[11px] text-amber-700 underline ml-2 cursor-pointer"
            >
              Uredi
            </button>
          </div>
        )}

        {/* Answer Toggle & Block */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Službeni ispitni odgovor
            </span>
            <button
              onClick={() => setShowAnswer(!showAnswer)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {showAnswer ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Sakrij odgovor</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Prikaži odgovor</span>
                </>
              )}
            </button>
          </div>

          {showAnswer ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-slate-800 text-sm leading-relaxed transition-all">
              <div className="whitespace-pre-line font-medium text-slate-900">
                {question.answer}
              </div>
            </div>
          ) : (
            <div 
              onClick={() => setShowAnswer(true)}
              className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 text-slate-400 text-xs text-center cursor-pointer hover:bg-amber-50/50 hover:border-amber-300 hover:text-amber-800 transition-all select-none"
            >
              Odgovor je skriven za samotestiranje. <strong className="underline">Klikni za prikaz odgovora</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

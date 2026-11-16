import React, { useState } from 'react';
import { 
  FileDown, 
  Printer, 
  Copy, 
  Check, 
  BookOpen, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  FileCheck2, 
  HelpCircle,
  FileText,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Question } from '../types';
import { generateQuestionsPdf, GeneratedPdfResult } from '../utils/pdfGenerator';

interface ReaderViewProps {
  questions: Question[];
  allQuestions: Question[];
  onOpenPdfModal: () => void;
  bookmarkedIds?: Set<number>;
  learnedIds?: Set<number>;
  onToggleBookmark?: (id: number) => void;
  onToggleLearned?: (id: number) => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  allQuestions,
  onOpenPdfModal
}) => {
  const [partFilter, setPartFilter] = useState<'all' | 1 | 2>('all');
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(true);
  const [fontSize, setFontSize] = useState<'normal' | 'compact'>('normal');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationProgress, setGenerationProgress] = useState<number>(0);
  const [generatedResult, setGeneratedResult] = useState<GeneratedPdfResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  // Number of questions in current selection
  const targetCount = partFilter === 'all' 
    ? allQuestions.length 
    : allQuestions.filter(q => q.part === partFilter).length;

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    setGenerationProgress(0);
    setErrorMsg(null);

    try {
      const result = await generateQuestionsPdf(allQuestions, {
        partFilter,
        includeAnswers,
        fontSize,
        onProgress: (pct) => setGenerationProgress(pct)
      });
      setGeneratedResult(result);

      // Trigger direct download
      const link = document.createElement('a');
      link.href = result.blobUrl;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('PDF generation error', err);
      setErrorMsg('Došlo je do pogreške pri generiranju PDF-a. Pokušajte ponovno.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenPreview = () => {
    if (generatedResult?.blobUrl) {
      window.open(generatedResult.blobUrl, '_blank');
    }
  };

  const handleCopyFullText = () => {
    let text = `# KATALOG ISPITNIH PITANJA I ODGOVORA\n`;
    text += `### Radno mjesto: Pomoćnik voditelja nadzorne grupe / Pružni poslovođa\n\n`;
    const targetQuestions = partFilter === 'all'
      ? allQuestions
      : allQuestions.filter(q => q.part === partFilter);
    text += `Ukupno pitanja: ${targetQuestions.length}\n\n`;

    targetQuestions.forEach(q => {
      text += `**${q.id}. ${q.question}**\n`;
      if (includeAnswers) {
        text += `*Odgovor:* ${q.answer}\n\n`;
      } else {
        text += `\n`;
      }
    });

    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-fadeIn">
      {/* Glavna kartica za PDF i Ispis (prikazano bez ponavljanja popisa pitanja ispod) */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800 mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold uppercase tracking-wider mb-3">
              <FileDown className="w-3.5 h-3.5" />
              <span>Preuzimanje skripte & PDF format</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Pripomoć za ispit s odgovorima
            </h2>
            <p className="mt-2 text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
              Ovdje možete preuzeti kompletnu skriptu u PDF formatu za ispis ili spremanje na uređaj s potpunom podrškom za hrvatske dijakritičke znakove.
              <span className="block mt-2 text-amber-300/95 text-xs sm:text-sm font-medium">
                ⚠️ Napomena: Ovo nije službena skripta, već neslužbena pripomoć za polaganje ispita za pomoćnika nadzornika.
              </span>
            </p>
          </div>

          {/* Brze radnje na vrhu */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
            <button
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-4 h-4" />
              <span>{isGenerating ? `Generiranje (${generationProgress}%)...` : 'Preuzmi PDF Skriptu'}</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 active:scale-95 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-300" />
              <span>Ispiši / Spremi kroz preglednik</span>
            </button>

            <button
              onClick={handleCopyFullText}
              className="flex items-center justify-center gap-2 px-5 py-2 rounded-2xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white font-medium text-xs transition-colors cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-semibold">Cijela skripta kopirana!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Kopiraj tekst skripte</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Postavke i prilagodba PDF dokumenta */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/90 mb-8">
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" />
              <span>Postavke i generiranje PDF-a</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Odaberite opseg i izgled dokumenta prije preuzimanja
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            UTF-8 font (č, ć, ž, š, đ)
          </span>
        </div>

        <div className="space-y-6">
          {/* Opseg / Dio */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              1. Opseg ispitnih pitanja:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => { setPartFilter('all'); setGeneratedResult(null); }}
                className={`p-3 text-left rounded-2xl border transition-all cursor-pointer ${
                  partFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="font-bold text-sm">Cijela skripta</div>
                <div className={`text-xs mt-0.5 ${partFilter === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
                  Sva pitanja ({allQuestions.length})
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setPartFilter(1); setGeneratedResult(null); }}
                className={`p-3 text-left rounded-2xl border transition-all cursor-pointer ${
                  partFilter === 1
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="font-bold text-sm">1. Dio</div>
                <div className={`text-xs mt-0.5 ${partFilter === 1 ? 'text-slate-300' : 'text-slate-500'}`}>
                  Pitanja 40 – 247 (208 pitanja)
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setPartFilter(2); setGeneratedResult(null); }}
                className={`p-3 text-left rounded-2xl border transition-all cursor-pointer ${
                  partFilter === 2
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="font-bold text-sm">2. Dio</div>
                <div className={`text-xs mt-0.5 ${partFilter === 2 ? 'text-slate-300' : 'text-slate-500'}`}>
                  Pitanja 248 – 497 (250 pitanja)
                </div>
              </button>
            </div>
          </div>

          {/* Sadržaj odgovora & Format */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                2. Prikaz odgovora:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setIncludeAnswers(true); setGeneratedResult(null); }}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    includeAnswers
                      ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ✓ S odgovorima
                </button>
                <button
                  type="button"
                  onClick={() => { setIncludeAnswers(false); setGeneratedResult(null); }}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    !includeAnswers
                      ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Prazno za vježbu
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                3. Veličina fonta i razmaka:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setFontSize('normal'); setGeneratedResult(null); }}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    fontSize === 'normal'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Standardno
                </button>
                <button
                  type="button"
                  onClick={() => { setFontSize('compact'); setGeneratedResult(null); }}
                  className={`py-2.5 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    fontSize === 'compact'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Kompaktno (manje str.)
                </button>
              </div>
            </div>
          </div>

          {/* Progress bar while generating */}
          {isGenerating && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Generiranje PDF skripte s UTF-8 fontovima...</span>
                <span>{generationProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-amber-200/70 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all duration-150 rounded-full"
                  style={{ width: `${generationProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-amber-800">
                Učitavaju se stranice i formatiraju točni odgovori...
              </p>
            </div>
          )}

          {/* Error notice */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Success state */}
          {generatedResult && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-950">
                    PDF je uspješno generiran! ({generatedResult.totalPages} str.)
                  </div>
                  <div className="text-xs text-emerald-700 font-mono mt-0.5">
                    {generatedResult.filename}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold cursor-pointer transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Otvori pregled</span>
                </button>
                <a
                  href={generatedResult.blobUrl}
                  download={generatedResult.filename}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 text-xs font-bold cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ponovno preuzmi</span>
                </a>
              </div>
            </div>
          )}

          {/* Primary Action Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-extrabold text-sm shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-5 h-5 text-amber-400" />
              <span>
                {isGenerating 
                  ? `Pripremam PDF (${generationProgress}%)...` 
                  : `Preuzmi PDF dokument (${targetCount} pitanja)`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Pregledne kartice o skripti */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold mb-1">
            <Layers className="w-4 h-4 text-amber-500" />
            <span>Ukupan opseg</span>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {allQuestions.length} pitanja
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Katalog pitanja od #40 do #497
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold mb-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Kvaliteta prikaza</span>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            UTF-8 Podrška
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Uredno iscrtani znakovi: ć, č, š, đ, ž
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold mb-1">
            <Printer className="w-4 h-4 text-blue-500" />
            <span>Format za ispis</span>
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            A4 Portret
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Naslovnica, sadržaj i numeracija
          </div>
        </div>
      </div>
    </div>
  );
};

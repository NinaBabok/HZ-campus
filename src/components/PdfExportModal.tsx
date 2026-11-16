import React, { useState } from 'react';
import { 
  FileDown, 
  Printer, 
  X, 
  Check, 
  Copy, 
  Download,
  ExternalLink,
  CheckCircle2,
  FileCheck2,
  AlertCircle
} from 'lucide-react';
import { Question } from '../types';
import { generateQuestionsPdf, GeneratedPdfResult } from '../utils/pdfGenerator';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: Question[];
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  questions
}) => {
  const [partFilter, setPartFilter] = useState<'all' | 1 | 2>('all');
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(true);
  const [fontSize, setFontSize] = useState<'normal' | 'compact'>('normal');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationProgress, setGenerationProgress] = useState<number>(0);
  const [generatedResult, setGeneratedResult] = useState<GeneratedPdfResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  if (!isOpen) return null;

  // Filter questions for modal statistics
  const targetCount = partFilter === 'all' 
    ? questions.length 
    : questions.filter(q => q.part === partFilter).length;

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    setGenerationProgress(0);
    setErrorMsg(null);

    try {
      const result = await generateQuestionsPdf(questions, {
        partFilter,
        includeAnswers,
        fontSize,
        onProgress: (pct) => setGenerationProgress(pct)
      });
      setGeneratedResult(result);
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

  const handleBrowserPrint = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const handleCopyAllText = () => {
    let text = `# KATALOG ISPITNIH PITANJA\n### Radno mjesto: Pomoćnik voditelja nadzorne grupe / Pružni poslovođa\n\n`;
    const filtered = partFilter === 'all' ? questions : questions.filter(q => q.part === partFilter);
    
    filtered.forEach(q => {
      text += `**${q.id}. ${q.question}**\n*Odgovor:* ${q.answer}\n\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full cursor-pointer transition-colors"
          title="Zatvori"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-bold shadow-md shadow-amber-500/20 shrink-0">
            <FileDown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-slate-900 leading-tight">
                Preuzmi PDF Skriptu
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                UTF-8 (č, ć, ž, š, đ)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Generiranje PDF dokumenta s potpunom podrškom za hrvatske znakove
            </p>
          </div>
        </div>

        {/* Disclaimer / Napomena */}
        <div className="mb-4 p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 leading-snug flex items-start sm:items-center gap-2">
          <span className="font-bold text-amber-800 shrink-0">⚠️ Napomena:</span>
          <span>Ovo nije službena skripta, već neslužbena pripomoć za polaganje ispita za pomoćnika nadzornika.</span>
        </div>

        {/* Settings options */}
        <div className="space-y-4 text-sm">
          {/* Opseg / Dio */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Opseg ispitnih pitanja:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { setPartFilter('all'); setGeneratedResult(null); }}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  partFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Sva ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => { setPartFilter(1); setGeneratedResult(null); }}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  partFilter === 1
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Dio 1 (40–247)
              </button>
              <button
                type="button"
                onClick={() => { setPartFilter(2); setGeneratedResult(null); }}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  partFilter === 2
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Dio 2 (248–497)
              </button>
            </div>
          </div>

          {/* Službeni odgovori vs Ispitni list */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Format ispisa:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setIncludeAnswers(true); setGeneratedResult(null); }}
                className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                  includeAnswers
                    ? 'bg-amber-50/90 border-amber-400 text-amber-950 font-bold shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">Skripta s točnim odgovorima</div>
                <div className="text-[11px] text-slate-500 font-normal mt-0.5">Kompletni odgovori za učenje</div>
              </button>
              <button
                type="button"
                onClick={() => { setIncludeAnswers(false); setGeneratedResult(null); }}
                className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                  !includeAnswers
                    ? 'bg-amber-50/90 border-amber-400 text-amber-950 font-bold shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">Prazni ispitni list</div>
                <div className="text-[11px] text-slate-500 font-normal mt-0.5">Samo pitanja s crtama za pisanje</div>
              </button>
            </div>
          </div>

          {/* Veličina pisma */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Veličina pisma:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setFontSize('normal'); setGeneratedResult(null); }}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  fontSize === 'normal'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Standardno (Udobno čitanje)
              </button>
              <button
                type="button"
                onClick={() => { setFontSize('compact'); setGeneratedResult(null); }}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  fontSize === 'compact'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Kompaktno (Manje stranica)
              </button>
            </div>
          </div>
        </div>

        {/* Progress Bar when Generating */}
        {isGenerating && (
          <div className="mt-6 p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 animate-fadeIn">
            <div className="flex justify-between items-center text-xs font-semibold text-amber-950 mb-2">
              <span>Generiranje PDF dokumenta...</span>
              <span className="font-mono font-bold text-amber-700">{generationProgress}%</span>
            </div>
            <div className="w-full bg-amber-200/60 rounded-full h-2.5 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-amber-500 to-amber-600 h-2.5 rounded-full transition-all duration-150"
                style={{ width: `${generationProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-amber-800 mt-2">
              Priprema se {targetCount} pitanja s fontom Liberation Sans (č, ć, ž, š, đ)...
            </p>
          </div>
        )}

        {/* Success confirmation */}
        {generatedResult && !isGenerating && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 animate-fadeIn">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs mb-1">
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
              <span>PDF je uspješno generiran! ({generatedResult.totalPages} stranica)</span>
            </div>
            <p className="text-[11px] text-emerald-700 mb-3">
              Preuzimanje je automatski pokrenuto. Ako se datoteka nije preuzela, upotrijebite gumbe ispod:
            </p>
            <div className="flex gap-2">
              <a
                href={generatedResult.blobUrl}
                download={generatedResult.filename}
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ponovno spremi PDF</span>
              </a>
              <button
                type="button"
                onClick={handleOpenPreview}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Otvori u novoj kartici</span>
              </button>
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 space-y-2.5">
          {/* Download Direct PDF */}
          <button
            onClick={handleDownloadPdf}
            disabled={isGenerating}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/25 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <span>Generiram PDF ({generationProgress}%)...</span>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>Preuzmi PDF datoteku ({targetCount} pitanja)</span>
              </>
            )}
          </button>

          {/* Native Print / Save As PDF */}
          <button
            onClick={handleBrowserPrint}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Ispiši putem preglednika (Ctrl+P / Spremi kao PDF)</span>
          </button>

          {/* Copy All Text */}
          <button
            onClick={handleCopyAllText}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs transition-colors cursor-pointer"
          >
            {copiedText ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700 font-bold">Kopirano u međuspremnik s dijakritičkim znakovima!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Kopiraj sav tekst za Word ili Google Docs</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

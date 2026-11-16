import React from 'react';
import { Question } from '../types';

interface PrintViewProps {
  questions: Question[];
}

export const PrintView: React.FC<PrintViewProps> = ({ questions }) => {
  const part1Questions = questions.filter(q => q.part === 1);
  const part2Questions = questions.filter(q => q.part === 2);

  return (
    <div className="print-only hidden print:block text-slate-900 bg-white p-4">
      {/* Print Cover Header */}
      <div className="border-b-2 border-slate-900 pb-6 mb-8 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500 block mb-1">
          KATALOG ISPITNIH PITANJA — NESLUŽBENA PRIPOMOĆ ZA ISPIT
        </span>
        <h1 className="text-2xl font-black text-slate-950 uppercase tracking-tight">
          Pomoćnik nadzornika pruga / Pružni poslovođa
        </h1>
        <p className="text-sm font-semibold text-slate-700 mt-2">
          Pripomoć za polaganje ispita (Pitanja 40 – 497) s točnim odgovorima
        </p>
        <p className="text-xs text-slate-500 italic mt-1">
          * Napomena: Ovo nije službena skripta, već neslužbena pripomoć za polaganje ispita za pomoćnika nadzornika.
        </p>
        <div className="mt-3 text-xs text-slate-500 flex justify-center gap-6">
          <span>Ukupno pitanja: {questions.length}</span>
          <span>Dio 1: {part1Questions.length}</span>
          <span>Dio 2: {part2Questions.length}</span>
          <span>Ispisano: {new Date().toLocaleDateString('hr-HR')}</span>
        </div>
      </div>

      {/* Part 1 */}
      {part1Questions.length > 0 && (
        <section className="mb-10">
          <div className="bg-slate-900 text-white font-bold text-sm px-4 py-2 rounded-sm mb-6 flex justify-between items-center">
            <span>DIO 1 — Pitanja 40 do 247</span>
            <span className="text-xs font-normal opacity-80">{part1Questions.length} pitanja</span>
          </div>

          <div className="space-y-4">
            {part1Questions.map(q => (
              <div 
                key={q.id} 
                className="print-item border-b border-slate-200 pb-3 break-inside-avoid"
              >
                <div className="flex items-start gap-2">
                  <span className="font-bold text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 shrink-0">
                    {q.id}.
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-900 leading-snug">
                      {q.question}
                    </p>
                    <div className="mt-1 text-xs text-slate-800 bg-slate-50 p-2 rounded border border-slate-200/80 whitespace-pre-line leading-relaxed">
                      <span className="font-semibold text-slate-900">Odgovor: </span>
                      {q.answer}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Page break between parts */}
      <div className="page-break" />

      {/* Part 2 */}
      {part2Questions.length > 0 && (
        <section className="mb-10">
          <div className="bg-slate-900 text-white font-bold text-sm px-4 py-2 rounded-sm mb-6 flex justify-between items-center">
            <span>DIO 2 — Pitanja 248 do 497</span>
            <span className="text-xs font-normal opacity-80">{part2Questions.length} pitanja</span>
          </div>

          <div className="space-y-4">
            {part2Questions.map(q => (
              <div 
                key={q.id} 
                className="print-item border-b border-slate-200 pb-3 break-inside-avoid"
              >
                <div className="flex items-start gap-2">
                  <span className="font-bold text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 shrink-0">
                    {q.id}.
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-900 leading-snug">
                      {q.question}
                    </p>
                    <div className="mt-1 text-xs text-slate-800 bg-slate-50 p-2 rounded border border-slate-200/80 whitespace-pre-line leading-relaxed">
                      <span className="font-semibold text-slate-900">Odgovor: </span>
                      {q.answer}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

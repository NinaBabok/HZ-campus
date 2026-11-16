import { jsPDF } from 'jspdf';
import { Question } from '../types';
import { LIBERATION_SANS_REGULAR, LIBERATION_SANS_BOLD } from './pdfFonts';

export interface PdfOptions {
  title?: string;
  subtitle?: string;
  includeAnswers: boolean;
  partFilter: 'all' | 1 | 2;
  categoryFilter?: string;
  fontSize?: 'normal' | 'compact';
  onProgress?: (progress: number) => void;
}

export interface GeneratedPdfResult {
  blob: Blob;
  blobUrl: string;
  filename: string;
  totalPages: number;
}

export async function generateQuestionsPdf(
  questions: Question[],
  options: PdfOptions
): Promise<GeneratedPdfResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    putOnlyUsedFonts: true
  });

  // Register embedded Liberation Sans TTF fonts with full Unicode / UTF-8 Croatian support (č, ć, ž, š, đ, Č, Ć, Ž, Š, Đ)
  doc.addFileToVFS('LiberationSans-Regular.ttf', LIBERATION_SANS_REGULAR);
  doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');
  doc.addFileToVFS('LiberationSans-Bold.ttf', LIBERATION_SANS_BOLD);
  doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');
  doc.setFont('LiberationSans', 'normal');

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm
  const cardTextWidth = contentWidth - 10; // 172mm
  const textX = margin + 5;
  const minY = 14;
  const maxY = 282;

  let currentY = margin;

  // Filter questions based on options
  let filtered = [...questions];
  if (options.partFilter !== 'all') {
    filtered = filtered.filter(q => q.part === options.partFilter);
  }
  if (options.categoryFilter && options.categoryFilter !== 'all') {
    filtered = filtered.filter(q => q.category === options.categoryFilter);
  }

  // Cover Page
  // Top header band (slate-900)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 56, 'F');

  // Accent stripe (amber-500)
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 56, pageWidth, 3.5, 'F');

  // Header Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(22);
  doc.text('KATALOG ISPITNIH PITANJA', margin, 26);

  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(226, 232, 240);
  doc.text('Radno mjesto: Pomoćnik voditelja nadzorne grupe / Pružni poslovođa', margin, 38);

  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Neslužbena pripomoć za polaganje ispita za pomoćnika nadzornika pruga', margin, 46);

  // Body of cover
  currentY = 74;
  doc.setTextColor(15, 23, 42);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(16);
  doc.text(
    options.includeAnswers ? 'PRIPOMOĆ ZA ISPIT S TOČNIM ODGOVORIMA' : 'ISPITNI LIST ZA PROVJERU ZNANJA',
    margin,
    currentY
  );

  currentY += 8;
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  const dateStr = new Date().toLocaleDateString('hr-HR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  doc.text(`Generirano: ${dateStr} • Puni UTF-8 prikaz s dijakritičkim znakovima (č, ć, ž, š, đ)`, margin, currentY);

  // Summary Information Card Box
  currentY += 12;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, contentWidth, 44, 2.5, 2.5, 'FD');

  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('SADRŽAJ SKRIPTE U OVOM DOKUMENTU:', margin + 6, currentY + 9);

  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const partText = options.partFilter === 'all' 
    ? 'DIO 1 (Pitanja 40 – 247) i DIO 2 (Pitanja 248 – 497)'
    : options.partFilter === 1 
      ? 'DIO 1 (Pitanja 40 – 247)'
      : 'DIO 2 (Pitanja 248 – 497)';

  doc.text(`• Opseg ispitnih pitanja: ${partText}`, margin + 6, currentY + 18);
  doc.text(`• Ukupan broj pitanja u izvozu: ${filtered.length}`, margin + 6, currentY + 25);
  doc.text(
    `• Tip izvoza: ${options.includeAnswers ? 'Skripta s cjelovitim službenim odgovorima' : 'Prazni ispitni list (za provjeru znanja)'}`,
    margin + 6,
    currentY + 32
  );
  doc.text(
    `• Veličina pisma: ${options.fontSize === 'compact' ? 'Kompaktno (ušteda papira)' : 'Standardno (visoka čitljivost)'}`,
    margin + 6,
    currentY + 39
  );

  // Official Railway Rules Notice Box
  currentY += 52;
  doc.setFillColor(254, 243, 199); // amber-100
  doc.setDrawColor(245, 158, 11); // amber-500
  doc.roundedRect(margin, currentY, contentWidth, 26, 2, 2, 'FD');
  doc.setTextColor(146, 64, 14); // amber-900
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(9.5);
  doc.text('VAŽNA NAPOMENA (NESLUŽBENA PRIPOMOĆ):', margin + 5, currentY + 7);
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(8.5);
  doc.text('Ovo nije službena skripta, već neslužbena pripomoć za polaganje ispita za pomoćnika nadzornika.', margin + 5, currentY + 13);
  doc.text('Pripomoć obuhvaća pitanja propisa: Signalni pravilnik, Prometni pravilnik, RH-317, RH-315, RH-314, HŽI-333, 339.', margin + 5, currentY + 18);
  doc.text('Svi znakovi hrvatske abecede (č, ć, ž, š, đ) su cjelovito prikazani u UTF-8 formatu.', margin + 5, currentY + 23);

  // Instructions for learning Box
  currentY += 34;
  doc.setFillColor(241, 245, 249); // slate-100
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(margin, currentY, contentWidth, 22, 2, 2, 'FD');
  doc.setTextColor(30, 41, 59);
  doc.setFont('LiberationSans', 'bold');
  doc.setFontSize(9);
  doc.text('SAVJETI ZA ISPIT:', margin + 5, currentY + 6);
  doc.setFont('LiberationSans', 'normal');
  doc.setFontSize(8.5);
  doc.text('1. Obratite posebnu pozornost na brzine kretanja, signalne znakove i mjere osiguranja mjesta rada.', margin + 5, currentY + 12);
  doc.text('2. Pitanja s oznakom (PP) predstavljaju specifična pitanja za radno mjesto Pružnog poslovođe.', margin + 5, currentY + 17);

  // Move to Page 2 for Questions
  doc.addPage();
  currentY = minY;

  const isCompact = options.fontSize === 'compact';
  const qFontSize = isCompact ? 9.0 : 9.5;
  const aFontSize = isCompact ? 8.5 : 9.0;
  const qLineStep = isCompact ? 3.65 : 3.9;
  const aLineStep = isCompact ? 3.4 : 3.65;

  let currentPart: 1 | 2 | null = null;
  const totalQuestions = filtered.length;

  for (let index = 0; index < totalQuestions; index++) {
    const q = filtered[index];

    // Check Part Header change
    if (q.part !== currentPart) {
      currentPart = q.part;

      if (currentY > maxY - 30) {
        doc.addPage();
        currentY = minY;
      } else {
        currentY += 3;
      }

      // Draw Section Banner
      doc.setFillColor(15, 23, 42); // slate-900
      doc.roundedRect(margin, currentY, contentWidth, 8.5, 1.5, 1.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('LiberationSans', 'bold');
      doc.setFontSize(10.5);
      doc.text(
        `DIO ${currentPart} — ${currentPart === 1 ? 'Pitanja 40 do 247' : 'Pitanja 248 do 497'}`,
        margin + 4,
        currentY + 5.8
      );

      // Accent pill on right
      doc.setFillColor(currentPart === 1 ? 37 : 217, currentPart === 1 ? 99 : 119, currentPart === 1 ? 235 : 6);
      doc.roundedRect(margin + contentWidth - 28, currentY + 1.8, 25, 5, 1, 1, 'F');
      doc.setFontSize(7.5);
      doc.text(
        currentPart === 1 ? 'DIO 1' : 'DIO 2',
        margin + contentWidth - 20,
        currentY + 5.3,
        { align: 'center' }
      );

      currentY += 12.5;
    }

    // Prepare Question text
    const qHeader = `${q.id}. ${q.question}`;
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(qFontSize);
    const qLines = doc.splitTextToSize(qHeader, cardTextWidth);
    const qHeight = qLines.length * qLineStep;

    // Prepare Answer text
    let aLines: string[] = [];
    let aHeight = 12; // default space for student writing if no answer
    if (options.includeAnswers) {
      const aText = `Odgovor: ${q.answer}`;
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(aFontSize);
      aLines = doc.splitTextToSize(aText, cardTextWidth);
      aHeight = aLines.length * aLineStep;
    }

    // Card padding and total height calculation
    const topPadding = 3.5;
    const categoryHeight = 3.0;
    const gapQtoA = 2.5;
    const bottomPadding = 3.5;
    const cardHeight = topPadding + categoryHeight + qHeight + gapQtoA + aHeight + bottomPadding;

    // Check if card fits on current page
    if (currentY + cardHeight > maxY) {
      doc.addPage();
      currentY = minY;
    }

    // Draw question card background
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, contentWidth, cardHeight, 1.5, 1.5, 'FD');

    // Left colored accent bar
    doc.setFillColor(q.part === 1 ? 37 : 217, q.part === 1 ? 99 : 119, q.part === 1 ? 235 : 6);
    doc.roundedRect(margin, currentY, 2.8, cardHeight, 1, 1, 'F');

    // Print Category badge
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`[${q.category.toUpperCase()}]`, textX, currentY + 4.8);

    // Print Question text
    doc.setFont('LiberationSans', 'bold');
    doc.setFontSize(qFontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, textX, currentY + 8.8);

    // Print Answer or write lines
    const aStartY = currentY + 8.8 + (qLines.length - 1) * qLineStep + 4.5;

    if (options.includeAnswers) {
      doc.setFont('LiberationSans', 'normal');
      doc.setFontSize(aFontSize);
      doc.setTextColor(30, 41, 59);
      doc.text(aLines, textX, aStartY);
    } else {
      // Dotted lines for student answer writing
      doc.setDrawColor(203, 213, 225);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.line(textX, aStartY + 2, textX + cardTextWidth, aStartY + 2);
      doc.line(textX, aStartY + 7, textX + cardTextWidth, aStartY + 7);
      doc.setLineDashPattern([], 0);
    }

    currentY += cardHeight + 3.0;

    // Report progress periodically
    if (options.onProgress && (index % 20 === 0 || index === totalQuestions - 1)) {
      const pct = Math.round(((index + 1) / totalQuestions) * 100);
      options.onProgress(pct);
      // Yield to main thread briefly for responsive UI
      await new Promise(r => setTimeout(r, 0));
    }
  }

  // Add Page Numbers and Running Header/Footer to all pages except cover
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);

    // Running Header
    doc.setFont('LiberationSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text('Neslužbena pripomoć za ispit — Pomoćnik nadzornika pruga / Pružni poslovođa', margin, 8.5);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, 10.5, pageWidth - margin, 10.5);

    // Running Footer
    doc.line(margin, pageHeight - 9, pageWidth - margin, pageHeight - 9);
    doc.text('Neslužbena pripomoć za ispit (Katalog ispitnih pitanja)', margin, pageHeight - 5);
    doc.text(`Stranica ${i} od ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  // Generate Blob and filename
  const filename = `Ispitna_Skripta_Pruzni_Poslovoda_${options.partFilter === 'all' ? 'Komplet' : `Dio_${options.partFilter}`}${options.includeAnswers ? '' : '_Ispitni_List'}.pdf`;
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  // Trigger standard download
  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    doc.save(filename);
  }

  return {
    blob,
    blobUrl,
    filename,
    totalPages
  };
}

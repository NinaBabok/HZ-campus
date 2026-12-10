import { Question } from '../types';

export interface QuizQuestionItem {
  id: number;
  question: Question;
  cleanQuestion: string;
  options: string[];
  correctIndex: number;
  cleanCorrectAnswer: string;
  fullOfficialAnswer: string;
}

// Fisher-Yates unbiased shuffle
function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Clean letter prefixes like "a) ", "b) ", "c) ", "d) " or quotes so multiple choice doesn't have duplicate letters
export function cleanAnswerText(raw: string): string {
  if (!raw) return '';
  let text = raw.trim();
  // Remove letter prefix e.g. "c) Polazak" or "d) Odbačaj" -> "Polazak"
  text = text.replace(/^[a-d][\)\.]\s*/i, '');
  // Remove starting/ending quotes if wrapped in » « or " "
  text = text.replace(/^[»"“](.*)[«"”]$/, '$1');
  return text.trim();
}

function normalizeForCompare(text: string): string {
  return cleanAnswerText(text).replace(/\s+/g, ' ').trim().toLowerCase();
}

// Extract official letter prefix if present (e.g. "c) Polazak" -> "C")
export function getOfficialLetter(raw: string): 'A' | 'B' | 'C' | 'D' | null {
  if (!raw) return null;
  const match = raw.trim().match(/^([a-d])[\)\.]/i);
  if (match) {
    return match[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
  }
  return null;
}

// Well-known railway signal answers for high-quality fallback distractors
const SIGNAL_DISTRACTORS = [
  'Stoj',
  'Polazak',
  'Spremno za polazak',
  'Priprema za polazak',
  'Naprijed',
  'Malo naprijed',
  'Natrag',
  'Malo natrag',
  'Lagano',
  'Odbačaj',
  'Zakoči',
  'Otpusti',
  'Slobodno',
  'Ograničena brzina, očekuj stoj',
  'Ograničena brzina, očekuj ograničenje brzine',
  'Slobodno, očekuj ograničenje brzine',
  'Slobodno, očekuj slobodno ili oprezno',
  'Oprezno, očekuj Stoj',
  'Oprezna vožnja brzinom do 20 km/h',
  'Očekuj stoj',
  'Očekuj slobodno',
  'Očekuj ograničenje brzine',
  'Manevriranje slobodno',
  'Manevriranje zabranjeno',
  'Vožnja dozvoljena',
  'Vožnja zabranjena'
];

// Speed & Dimension distractors
const NUMERIC_SPEED_DISTRACTORS = [
  '5 km/h',
  '10 km/h',
  '20 km/h',
  '30 km/h',
  '40 km/h',
  '50 km/h',
  '60 km/h',
  '80 km/h',
  '100 km/h'
];

const DISTANCE_DISTRACTORS = [
  '1,0 m',
  '2,0 m',
  '3,0 m',
  '5,0 m',
  '8 m',
  '10 m',
  '12 m',
  '15 m',
  '25 m',
  '50 m',
  '100 m',
  '400 m'
];

const YES_NO_DISTRACTORS = [
  'Da',
  'Ne',
  'Samo uz pisani nalog prometnika vlakova',
  'Samo u izvanrednim slučajevima i uz brzinu do 10 km/h'
];

export function buildQuizItem(q: Question, allQuestions: Question[]): QuizQuestionItem {
  const cleanAnswer = cleanAnswerText(q.answer);
  const lower = normalizeForCompare(cleanAnswer);

  const sameCategoryQuestions = allQuestions.filter(item => item.id !== q.id && item.category === q.category);
  const otherQuestions = allQuestions.filter(item => item.id !== q.id && item.category !== q.category);

  const candidatePool: string[] = [];
  const seenNormalized = new Set<string>([lower]);

  const addCandidate = (rawCandidate: string) => {
    const cleaned = cleanAnswerText(rawCandidate);
    const norm = normalizeForCompare(cleaned);
    if (!cleaned || !norm || seenNormalized.has(norm)) return;
    seenNormalized.add(norm);
    candidatePool.push(cleaned);
  };

  // Simple Yes/No questions
  if (lower === 'da' || lower === 'ne') {
    const distractors = YES_NO_DISTRACTORS.filter(d => normalizeForCompare(d) !== lower);
    const officialLetter = getOfficialLetter(q.answer);
    let targetIndex = officialLetter ? ['A', 'B', 'C', 'D'].indexOf(officialLetter) : Math.floor(Math.random() * 4);
    if (targetIndex < 0 || targetIndex > 3) targetIndex = 0;

    const options: string[] = new Array(4);
    options[targetIndex] = cleanAnswer;
    let distIdx = 0;
    for (let i = 0; i < 4; i++) {
      if (i !== targetIndex) {
        options[i] = distractors[distIdx] || 'Niti jedno od navedenog';
        distIdx++;
      }
    }
    return {
      id: q.id,
      question: q,
      cleanQuestion: q.question,
      options,
      correctIndex: targetIndex,
      cleanCorrectAnswer: cleanAnswer,
      fullOfficialAnswer: q.answer
    };
  }

  // Signal distractors when relevant
  const isSignal = q.category === 'Signalizacija i signali' || q.question.toLowerCase().includes('signal');
  if (isSignal) {
    for (const d of SIGNAL_DISTRACTORS) {
      const cd = normalizeForCompare(d);
      if (cd !== lower && !cd.includes(lower) && !lower.includes(cd)) {
        addCandidate(d);
      }
    }
  }

  // Speed distractors when answer contains km/h
  if (/\b\d+\s*km\/h\b/i.test(cleanAnswer) && cleanAnswer.length < 40) {
    for (const d of NUMERIC_SPEED_DISTRACTORS) {
      addCandidate(d);
    }
  }

  // Distance distractors when answer is short meter value
  if (/\b\d+(\s*,\s*\d+)?\s*m\b/i.test(cleanAnswer) && !cleanAnswer.includes('mm') && cleanAnswer.length < 25) {
    for (const d of DISTANCE_DISTRACTORS) {
      addCandidate(d);
    }
  }

  // Add answers from same category of similar length
  const shuffledSameCategory = shuffleArray(sameCategoryQuestions);
  for (const item of shuffledSameCategory) {
    const cand = cleanAnswerText(item.answer);
    if (cand && Math.abs(cand.length - cleanAnswer.length) < 120) {
      addCandidate(cand);
    }
    if (candidatePool.length >= 10) break;
  }

  // Fallback to same category without strict length filter
  if (candidatePool.length < 3) {
    for (const item of shuffledSameCategory) {
      addCandidate(item.answer);
      if (candidatePool.length >= 6) break;
    }
  }

  // Fallback to other categories if still needed
  if (candidatePool.length < 3) {
    const shuffledOthers = shuffleArray(otherQuestions);
    for (const item of shuffledOthers) {
      addCandidate(item.answer);
      if (candidatePool.length >= 6) break;
    }
  }

  const chosenDistractors = shuffleArray(candidatePool).slice(0, 3);

  const genericFallbacks = [
    'Samo uz izričito pismeno odobrenje prometnika vlakova',
    'Zabranjeno je bez prethodnog mjerenja geometrije kolosijeka',
    'Postupak se izvodi tek nakon uvođenja lagane vožnje od 20 km/h',
    'Na udaljenosti polovine zaustavnog puta ispred signala'
  ];
  for (const fallback of genericFallbacks) {
    if (chosenDistractors.length >= 3) break;
    const norm = normalizeForCompare(fallback);
    if (!seenNormalized.has(norm)) {
      seenNormalized.add(norm);
      chosenDistractors.push(fallback);
    }
  }

  // Place answer at official letter slot if catalog explicitly includes a)/b)/c)/d), otherwise randomize
  const officialLetter = getOfficialLetter(q.answer);
  let targetIndex: number;
  if (officialLetter) {
    targetIndex = ['A', 'B', 'C', 'D'].indexOf(officialLetter);
    if (targetIndex < 0 || targetIndex > 3) {
      targetIndex = Math.floor(Math.random() * 4);
    }
  } else {
    targetIndex = Math.floor(Math.random() * 4);
  }

  const options: string[] = new Array(4);
  options[targetIndex] = cleanAnswer;

  let distIndex = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== targetIndex) {
      options[i] = chosenDistractors[distIndex] || genericFallbacks[distIndex % genericFallbacks.length];
      distIndex++;
    }
  }

  return {
    id: q.id,
    question: q,
    cleanQuestion: q.question,
    options,
    correctIndex: targetIndex,
    cleanCorrectAnswer: cleanAnswer,
    fullOfficialAnswer: q.answer
  };
}

export function buildQuizSet(questions: Question[], allQuestions: Question[], count: number): QuizQuestionItem[] {
  const shuffled = shuffleArray(questions);
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));
  return selected.map(q => buildQuizItem(q, allQuestions));
}

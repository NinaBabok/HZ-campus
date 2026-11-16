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
  '»Stoj«',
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

  // Pool of candidate distractors from same category first
  const sameCategoryQuestions = allQuestions.filter(item => item.id !== q.id && item.category === q.category);
  const otherQuestions = allQuestions.filter(item => item.id !== q.id && item.category !== q.category);

  const candidatePool: string[] = [];

  // Check if it's a simple yes/no
  const lower = cleanAnswer.toLowerCase();
  if (lower === 'da' || lower === 'ne') {
    const distractors = YES_NO_DISTRACTORS.filter(d => d.toLowerCase() !== lower);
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

  // Check if signal distractor fits
  const isSignal = q.category === 'Signalizacija i signali' || q.question.toLowerCase().includes('signal');
  if (isSignal) {
    const validSignalDistractors = SIGNAL_DISTRACTORS.filter(d => {
      const cd = cleanAnswerText(d).toLowerCase();
      return cd !== lower && !cd.includes(lower) && !lower.includes(cd);
    });
    candidatePool.push(...validSignalDistractors);
  }

  // Check if speed distractor fits
  if (/\b\d+\s*km\/h\b/i.test(cleanAnswer)) {
    const validSpeeds = NUMERIC_SPEED_DISTRACTORS.filter(d => d.toLowerCase() !== lower);
    candidatePool.push(...validSpeeds);
  }

  // Check if distance distractor fits
  if (/\b\d+(\s*,\s*\d+)?\s*m\b/i.test(cleanAnswer) && !cleanAnswer.includes('mm') && cleanAnswer.length < 25) {
    const validDist = DISTANCE_DISTRACTORS.filter(d => d.toLowerCase() !== lower);
    candidatePool.push(...validDist);
  }

  // Add answers from same category
  const shuffledSameCategory = [...sameCategoryQuestions].sort(() => 0.5 - Math.random());
  for (const item of shuffledSameCategory) {
    const cand = cleanAnswerText(item.answer);
    if (cand && cand.toLowerCase() !== lower && !candidatePool.includes(cand)) {
      // Prefer answers of similar length
      if (Math.abs(cand.length - cleanAnswer.length) < 120) {
        candidatePool.push(cand);
      }
    }
    if (candidatePool.length >= 8) break;
  }

  // Add answers from other questions if still needed
  if (candidatePool.length < 4) {
    const shuffledOthers = [...otherQuestions].sort(() => 0.5 - Math.random());
    for (const item of shuffledOthers) {
      const cand = cleanAnswerText(item.answer);
      if (cand && cand.toLowerCase() !== lower && !candidatePool.includes(cand)) {
        candidatePool.push(cand);
      }
      if (candidatePool.length >= 6) break;
    }
  }

  // Pick 3 unique distractors
  const chosenDistractors: string[] = [];
  const shuffledCandidates = candidatePool.sort(() => 0.5 - Math.random());
  for (const dist of shuffledCandidates) {
    if (!chosenDistractors.includes(dist) && dist.toLowerCase() !== lower) {
      chosenDistractors.push(dist);
    }
    if (chosenDistractors.length === 3) break;
  }

  // If still fewer than 3, add generic plausible railway rules
  const genericFallbacks = [
    'Samo uz izričito pismeno odobrenje prometnika vlakova',
    'Zabranjeno je bez prethodnog mjerenja geometrije kolosijeka',
    'Postupak se izvodi tek nakon uvođenja lagane vožnje od 20 km/h',
    'Na udaljenosti polovine zaustavnog puta ispred signala'
  ];
  for (const fallback of genericFallbacks) {
    if (chosenDistractors.length >= 3) break;
    if (fallback.toLowerCase() !== lower && !chosenDistractors.includes(fallback)) {
      chosenDistractors.push(fallback);
    }
  }

  // Determine option placement:
  // If the question has an official letter in the catalog (e.g. "c) ..."),
  // place it at that exact letter slot: A = 0, B = 1, C = 2, D = 3.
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

  const correctIndex = targetIndex;

  return {
    id: q.id,
    question: q,
    cleanQuestion: q.question,
    options,
    correctIndex,
    cleanCorrectAnswer: cleanAnswer,
    fullOfficialAnswer: q.answer
  };
}

export function buildQuizSet(questions: Question[], allQuestions: Question[], count: number): QuizQuestionItem[] {
  const shuffled = [...questions].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));
  return selected.map(q => buildQuizItem(q, allQuestions));
}

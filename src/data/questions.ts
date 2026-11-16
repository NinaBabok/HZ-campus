import { Question, QuestionCategory } from '../types';
import { questionsPart1 } from './questionsPart1';
import { questionsPart2 } from './questionsPart2';

export const allQuestions: Question[] = [...questionsPart1, ...questionsPart2];

export const CATEGORIES: { name: QuestionCategory; count: number; color: string; description: string }[] = [
  {
    name: 'Signalizacija i signali',
    count: allQuestions.filter(q => q.category === 'Signalizacija i signali').length,
    color: 'emerald',
    description: 'Ručni, svjetlosni i likovni signali, predsignali, ponavljači, signalne ploče i oznake'
  },
  {
    name: 'Promet i pružna vozila',
    count: allQuestions.filter(q => q.category === 'Promet i pružna vozila').length,
    color: 'amber',
    description: 'Propisi kretanja, brzine pružnih vozila, opterećenja, nagibi i kočenje'
  },
  {
    name: 'Zaštitni pružni pojas i ŽCP',
    count: allQuestions.filter(q => q.category === 'Zaštitni pružni pojas i ŽCP').length,
    color: 'blue',
    description: 'Pravilnik RH-317, zone građenja, trokut preglednosti, ŽCP prijelazi i ograde'
  },
  {
    name: 'Donji ustroj pruge i objekti',
    count: allQuestions.filter(q => q.category === 'Donji ustroj pruge i objekti').length,
    color: 'indigo',
    description: 'Nasipi, usjeci, planum, tamponski sloj, drenaže, propusti, mostovi, tuneli, peroni'
  },
  {
    name: 'Gornji ustroj kolosijeka',
    count: allQuestions.filter(q => q.category === 'Gornji ustroj kolosijeka').length,
    color: 'violet',
    description: 'Tračnice, pragovi, zastorna prizma, širina 1435mm, nadvišenje, vitoperost, skretnice'
  },
  {
    name: 'Dugi tračni trak (DTT) i zavarivanje',
    count: allQuestions.filter(q => q.category === 'Dugi tračni trak (DTT) i zavarivanje').length,
    color: 'rose',
    description: 'Neutralna temperatura, oslobađanje naprezanja, aluminotermijsko (AT) zavarivanje, brušenje'
  },
  {
    name: 'Zimski uvjeti i evidencija lomova',
    count: allQuestions.filter(q => q.category === 'Zimski uvjeti i evidencija lomova').length,
    color: 'cyan',
    description: 'Uputa HŽI-333, evidencija puknuća HŽI-337, stupnjevi ugroženosti od snijega'
  },
  {
    name: 'Geometrija kolosijeka i pragovi',
    count: allQuestions.filter(q => q.category === 'Geometrija kolosijeka i pragovi').length,
    color: 'teal',
    description: 'Mjerna vozila EM-120 (339a), TrackScan (339b), ručna mjerila (339c), kategorije A/B/C/D i sortiranje drvenih pragova'
  },
  {
    name: 'SS i TK postrojenja',
    count: allQuestions.filter(q => q.category === 'SS i TK postrojenja').length,
    color: 'sky',
    description: 'Autostop uređaji, balize, APB, ambulantne brave, presjek skretnice, telekomunikacije, registrofon'
  },
  {
    name: 'Kontaktna mreža i elektroenergetika',
    count: allQuestions.filter(q => q.category === 'Kontaktna mreža i elektroenergetika').length,
    color: 'orange',
    description: '25 kV napajanje, povratni vod, uzemljenje, radna zona 2m/3m, sigurnosna pravila, DEEP postrojenja'
  }
];

export const STATS = {
  total: allQuestions.length,
  part1: questionsPart1.length,
  part2: questionsPart2.length,
  ppCount: allQuestions.filter(q => q.isPracticed).length
};

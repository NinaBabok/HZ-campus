import { Question, UserProgressStats } from '../types';

export interface RailwayRank {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  badge: string;
  description: string;
}

export const RAILWAY_RANKS: RailwayRank[] = [
  {
    level: 1,
    title: 'Pružni radnik pripravnik',
    minXp: 0,
    maxXp: 150,
    badge: '🔨',
    description: 'Početnik u željezničkoj infrastrukturi. Usvajanje osnova pružnih signala i alata.'
  },
  {
    level: 2,
    title: 'Ophodar pruge',
    minXp: 151,
    maxXp: 400,
    badge: '🚶‍♂️',
    description: 'Poznavanje vizualnih pregleda, ophodnje kolosijeka, slobodnog profila i oznaka.'
  },
  {
    level: 3,
    title: 'Skretničar / Čuvar prijelaza',
    minXp: 401,
    maxXp: 750,
    badge: '🚩',
    description: 'Vladanje skretničkim postrojenjima, osiguranjem ŽCP-a i signalnim znacima.'
  },
  {
    level: 4,
    title: 'Pomoćni pružni poslovođa',
    minXp: 751,
    maxXp: 1200,
    badge: '📐',
    description: 'Usvojene tolerancije geometrije kolosijeka, donji i gornji ustroj te propisi.'
  },
  {
    level: 5,
    title: 'Pružni poslovođa (Samostalni)',
    minXp: 1201,
    maxXp: 1800,
    badge: '🛤️',
    description: 'Potpuno samostalno vođenje radova održavanja, zavarivanja DTT-a i zimske službe.'
  },
  {
    level: 6,
    title: 'Pomoćnik voditelja nadzorne grupe',
    minXp: 1801,
    maxXp: 2600,
    badge: '⭐',
    description: 'Ciljano zvanje! Nadzor dionice, analiza mjernih kola EM-120 i sigurnost na 25 kV.'
  },
  {
    level: 7,
    title: 'Glavni nadzornik željezničke pruge',
    minXp: 2601,
    maxXp: 99999,
    badge: '🏆',
    description: 'Vrhunsko majstorstvo nad svim ispitnim pitanjima i željezničkim propisima HŽ-a.'
  }
];

export function getRankForXp(xp: number): RailwayRank {
  for (let i = RAILWAY_RANKS.length - 1; i >= 0; i--) {
    if (xp >= RAILWAY_RANKS[i].minXp) {
      return RAILWAY_RANKS[i];
    }
  }
  return RAILWAY_RANKS[0];
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number; // 0 to 100
}

export function calculateAchievements(
  stats: UserProgressStats,
  learnedCount: number,
  notesCount: number,
  totalQuestions: number
): AchievementBadge[] {
  return [
    {
      id: 'first_quiz',
      title: 'Prvi korak',
      description: 'Završite barem jedan kviz za vježbanje',
      icon: '🎯',
      unlocked: stats.quizzesCompleted >= 1,
      progress: Math.min(100, stats.quizzesCompleted * 100)
    },
    {
      id: 'streak_5',
      title: 'U nizu (Streak 5)',
      description: 'Odgovorite točno na 5 pitanja zaredom u kvizu',
      icon: '🔥',
      unlocked: stats.longestStreak >= 5,
      progress: Math.min(100, Math.round((stats.longestStreak / 5) * 100))
    },
    {
      id: 'streak_10',
      title: 'Vatreni niz (Streak 10)',
      description: 'Postignite nevjerojatan niz od 10 točnih odgovora',
      icon: '⚡',
      unlocked: stats.longestStreak >= 10,
      progress: Math.min(100, Math.round((stats.longestStreak / 10) * 100))
    },
    {
      id: 'knowledge_50',
      title: 'Znanje u usponu',
      description: 'Označite 50 pitanja kao naučeno',
      icon: '📚',
      unlocked: learnedCount >= 50,
      progress: Math.min(100, Math.round((learnedCount / 50) * 100))
    },
    {
      id: 'knowledge_150',
      title: 'Pola puta do cilja',
      description: 'Savladajte 150 pitanja iz ispitnog kataloga',
      icon: '🛤️',
      unlocked: learnedCount >= 150,
      progress: Math.min(100, Math.round((learnedCount / 150) * 100))
    },
    {
      id: 'quiz_master',
      title: 'Ispitni as (90%+)',
      description: 'Ostvarite rezultat od 90% ili više na kvizu',
      icon: '🎖️',
      unlocked: stats.bestScorePercent >= 90,
      progress: Math.min(100, Math.round((stats.bestScorePercent / 90) * 100))
    },
    {
      id: 'notes_creator',
      title: 'Pedantan inženjer',
      description: 'Dodajte barem 5 vlastitih bilješki uz pitanja',
      icon: '📝',
      unlocked: notesCount >= 5,
      progress: Math.min(100, Math.round((notesCount / 5) * 100))
    },
    {
      id: 'hundred_answers',
      title: 'Maratonac (100 odgovora)',
      description: 'Riješite više od 100 pitanja u kvizu za vježbanje',
      icon: '🏃‍♂️',
      unlocked: stats.totalQuestionsAnswered >= 100,
      progress: Math.min(100, Math.round((stats.totalQuestionsAnswered / 100) * 100))
    }
  ];
}

export function calculateExamReadiness(
  learnedCount: number,
  totalQuestions: number,
  quizAccuracy: number,
  quizzesCompleted: number
): { score: number; levelText: string; color: string } {
  // Weighted calculation:
  // 60% coverage of questions
  // 30% quiz accuracy
  // 10% experience bonus (quizzes taken)
  const coverageScore = (learnedCount / totalQuestions) * 100;
  const accuracyScore = quizAccuracy || 0;
  const experienceScore = Math.min(100, quizzesCompleted * 20);

  const finalScore = Math.round(
    coverageScore * 0.55 + accuracyScore * 0.35 + experienceScore * 0.10
  );

  let levelText = 'Početna priprema';
  let color = 'text-slate-600';

  if (finalScore >= 85) {
    levelText = 'Ispitno spreman! (Izvrsno)';
    color = 'text-emerald-700';
  } else if (finalScore >= 65) {
    levelText = 'Vrlo dobra pripremljenost';
    color = 'text-blue-700';
  } else if (finalScore >= 45) {
    levelText = 'Uspješan napredak (U fazi učenja)';
    color = 'text-amber-700';
  } else if (finalScore >= 20) {
    levelText = 'Osnove savladane';
    color = 'text-orange-700';
  }

  return { score: Math.min(100, Math.max(0, finalScore)), levelText, color };
}

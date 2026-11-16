import React from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  Layers, 
  Bookmark, 
  FileDown, 
  Train, 
  BarChart3,
  AlertTriangle,
  Award,
  LogOut,
  X
} from 'lucide-react';
import { ViewMode } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface HeaderProps {
  activeTab: ViewMode;
  setActiveTab: (tab: ViewMode) => void;
  learnedCount?: number;
  totalCount?: number;
  bookmarkedCount: number;
  totalXp: number;
  rankBadge?: string;
  rankTitle?: string;
  onOpenPdfModal?: () => void;
}

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  bookmarkedCount,
  totalXp,
  rankBadge,
  rankTitle,
}) => {
  const { user, authLoading, isSigningIn, authError, clearAuthError, signInWithGoogle, signOutUser } = useAuth();
  const isAuthenticated = Boolean(user);

  const userInitial = (user?.displayName || user?.email || 'K').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-slate-900 border-b border-slate-800 text-white shadow-xl no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        {/* Top Header Row: Logo, Title, and Auth/Rank */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-bold shrink-0">
              <Train className="w-5 h-5 sm:w-6 sm:h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] sm:text-xs uppercase font-extrabold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Neslužbena pripomoć za ispit
                </span>
                <span className="text-[10px] sm:text-xs text-slate-400 font-medium">Ispitna pitanja 40 – 497</span>
              </div>
              <h1 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white leading-tight">
                Pomoćnik nadzornika pruga <span className="text-slate-400 font-normal text-xs sm:text-sm hidden sm:inline">• Pružni poslovođa</span>
              </h1>
            </div>
          </div>

          {/* Auth & Rank Area */}
          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            {authLoading ? (
              <div className="h-9 w-36 rounded-xl bg-slate-800/70 animate-pulse border border-slate-700/60" />
            ) : isAuthenticated && user ? (
              <>
                {/* Quick Rank / Level Badge (Desktop / Tablet) */}
                {rankTitle && (
                  <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
                    <div className="text-base">{rankBadge || <Award className="w-4 h-4 text-amber-400" />}</div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-slate-400 leading-none">Rang korisnika</div>
                      <div className="text-xs font-bold text-amber-300 leading-tight">{rankTitle} • {totalXp} XP</div>
                    </div>
                  </div>
                )}

                {/* Signed-in User Pill + Sign Out */}
                <div className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-slate-800/90 border border-slate-700/80">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Korisnik'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-lg object-cover border border-amber-500/40"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">
                      {userInitial}
                    </div>
                  )}
                  <div className="text-left max-w-[130px] sm:max-w-[160px]">
                    <div className="text-xs font-semibold text-white truncate">
                      {user.displayName || user.email}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-medium leading-none">
                      Napredak spremljen
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={signOutUser}
                    title="Odjavi se"
                    className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-700/80 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Odjava</span>
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={isSigningIn}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                <span>{isSigningIn ? 'Prijava...' : 'Prijava s Googleom'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Auth Error Alert */}
        {authError && (
          <div className="mt-2 py-1.5 px-3 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-between gap-2 text-xs text-rose-200">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="p-0.5 text-rose-300 hover:text-white cursor-pointer"
              aria-label="Zatvori obavijest"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Jasna napomena / Disclaimer */}
        <div className="mt-2 py-1 px-2.5 sm:px-3 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs text-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <p className="text-[11px] sm:text-xs leading-tight">
            <strong className="text-amber-300">Napomena:</strong> Ovo <u>nije službena skripta</u>, to je samo pripomoć za polaganje ispita za pomoćnika nadzornika.
          </p>
        </div>

        {/* Nav Tabs Bar (Responsive Wrap, No horizontal overflow scroll on desktop) */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80">
          <nav 
            className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full"
            aria-label="Glavna navigacija aplikacije"
          >
            {/* 1. Kviz za vježbanje (Always visible) */}
            <button
              onClick={() => setActiveTab('quiz')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 ring-1 ring-amber-400'
                  : 'bg-slate-800/90 text-amber-300 hover:text-white hover:bg-slate-700/80 border border-amber-500/30'
              }`}
            >
              <HelpCircle className={`w-4 h-4 ${activeTab === 'quiz' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>Kviz za vježbanje</span>
            </button>

            {/* 2. Interaktivna Skripta (Always visible) */}
            <button
              onClick={() => setActiveTab('catalog')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Interaktivna Skripta</span>
            </button>

            {/* 3. PDF Skripta (Always visible) */}
            <button
              onClick={() => setActiveTab('reader')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'reader'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
              }`}
            >
              <FileDown className={`w-4 h-4 ${activeTab === 'reader' ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>PDF Skripta</span>
            </button>

            {/* Authenticated-only tabs: Statistika, Kartice, Spremljeno */}
            {isAuthenticated && (
              <>
                {/* 4. Statistika */}
                <button
                  onClick={() => setActiveTab('stats')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'stats'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Statistika</span>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    activeTab === 'stats'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'text-amber-300 bg-amber-500/15 border border-amber-500/30'
                  }`}>
                    {totalXp} XP
                  </span>
                </button>

                {/* 5. Kartice (Flashcards) */}
                <button
                  onClick={() => setActiveTab('flashcards')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'flashcards'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Kartice (Flashcards)</span>
                </button>

                {/* 6. Spremljeno */}
                <button
                  onClick={() => setActiveTab('saved')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${activeTab === 'saved' ? 'fill-slate-950' : bookmarkedCount > 0 ? 'text-amber-400 fill-amber-400/30' : ''}`} />
                  <span>Spremljeno ({bookmarkedCount})</span>
                </button>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};

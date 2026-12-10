import React from 'react';
import { 
  Train, 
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
}) => {
  const { user, authLoading, isSigningIn, authError, clearAuthError, signInWithGoogle, signOutUser } = useAuth();
  const isAuthenticated = Boolean(user);

  const navItems: { id: ViewMode; label: string }[] = [
    { id: 'quiz', label: 'Kviz za vježbanje' },
    { id: 'catalog', label: 'Skripta' },
    { id: 'reader', label: 'PDF' },
    ...(isAuthenticated
      ? [
          { id: 'stats' as ViewMode, label: 'Statistika' },
          { id: 'flashcards' as ViewMode, label: 'Kartice' },
          { id: 'saved' as ViewMode, label: `Spremljeno (${bookmarkedCount})` },
        ]
      : []),
  ];

  const userInitial = (user?.displayName || user?.email || 'K').charAt(0).toUpperCase();

  return (
    <header className="md:sticky md:top-0 z-30 bg-slate-900 border-b border-slate-800 text-white no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 3-Zone Top Bar (Desktop single row, Mobile stacked cleanly without sticky lock) */}
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 lg:gap-8 py-3">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('quiz')}
            className="flex items-center gap-2.5 text-left min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 shrink-0">
              <Train className="w-4 h-4 text-slate-950" />
            </span>
            <span className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap">
              Pomoćnik nadzornika pruga
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Glavna navigacija"
            className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-4 sm:gap-6 overflow-x-auto pb-1 lg:pb-0 border-t border-slate-800 lg:border-t-0 pt-2 lg:pt-0 overscroll-x-contain"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[40px] py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer tabular-nums ${
                    isActive
                      ? 'text-amber-400 border-amber-400 font-semibold'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action (Auth) */}
          <div className="order-2 lg:order-3 flex items-center shrink-0">
            {authLoading ? (
              <div className="h-10 w-32 rounded-lg bg-slate-800 animate-pulse" />
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Korisnik'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0">
                      {userInitial}
                    </span>
                  )}
                  <span className="hidden sm:inline text-xs font-medium text-slate-200 truncate max-w-[130px]">
                    {user.displayName || user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Odjava</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={isSigningIn}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                <span>{isSigningIn ? 'Prijava...' : 'Prijava s Googleom'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Auth Error Alert */}
        {authError && (
          <div className="pb-3">
            <div className="py-2 px-3 rounded-lg bg-rose-950/60 border border-rose-500/40 flex items-center justify-between gap-2 text-xs text-rose-200">
              <span>{authError}</span>
              <button
                type="button"
                onClick={clearAuthError}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center text-rose-300 hover:text-white cursor-pointer"
                aria-label="Zatvori obavijest"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

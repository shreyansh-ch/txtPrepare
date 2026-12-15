import React from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { TxtPrepareLogo } from './TxtPrepareLogo';

export type WorkspaceView = 'dashboard' | 'upload';

interface HeaderProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'upload', label: 'Upload Paper' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  isDark,
  onToggleTheme,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-white/95 dark:bg-[#060D1A]/95 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectView('dashboard')}
          className="inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] rounded-sm"
          aria-label="txtPrepare Dashboard"
        >
          <TxtPrepareLogo size="sm" hideWordmarkOnMobile />
        </button>

        <nav
          aria-label="Primary navigation"
          role="tablist"
          className="flex items-center h-full gap-5 sm:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(item.id)}
                className={`relative h-full inline-flex items-center text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                  isActive
                    ? 'text-[#0B1F3A] dark:text-white'
                    : 'text-[#5B7290] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#EAB308] dark:bg-[#FACC15]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 inline-flex items-center justify-center border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]/60 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign Out"
            className="h-8 px-2 sm:px-3 inline-flex items-center gap-1.5 text-xs font-medium border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

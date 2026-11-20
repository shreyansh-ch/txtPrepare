import React from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import type { ActiveTab } from '../types/exam';
import { TxtPrepareLogo } from './TxtPrepareLogo';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

const NAV_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'upload', label: 'Upload' },
  { id: 'material', label: 'Material' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-white/95 dark:bg-[#060D1A]/95 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] rounded-sm cursor-pointer shrink-0"
          aria-label="txtPrepare Home"
        >
          <TxtPrepareLogo size="sm" hideWordmarkOnMobile />
        </button>

        {/* Zone 2: Strictly 3 top-level navigation tabs */}
        <nav aria-label="Primary" className="flex items-center h-full gap-4 sm:gap-8">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative h-full inline-flex items-center text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] ${
                  isActive
                    ? 'text-[#0B1F3A] dark:text-white font-semibold'
                    : 'text-[#4B6382] dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-[#FACC15]'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#EAB308] dark:bg-[#FACC15]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle & Sign Out */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 inline-flex items-center justify-center border border-transparent hover:border-[#DCE3EE] dark:hover:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign Out"
            title="Sign Out"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-2 sm:px-2.5 text-xs font-medium text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] border border-[#DCE3EE] dark:border-[#1B2C4A] hover:border-[#0B1F3A] dark:hover:border-[#FACC15] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

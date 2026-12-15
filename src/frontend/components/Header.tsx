import React, { useEffect, useRef, useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { TxtPrepareLogo } from './TxtPrepareLogo';

export type WorkspaceView = 'dashboard' | 'upload' | 'material';

interface HeaderProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  userName: string;
  userEmail?: string | null;
  isDark: boolean;
  onSetTheme: (dark: boolean) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'upload', label: 'Upload' },
  { id: 'material', label: 'Material' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  userName,
  userEmail,
  isDark,
  onSetTheme,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const initial = (userName.trim().charAt(0) || 'S').toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="relative z-20 w-full bg-transparent">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectView('dashboard')}
            className="inline-flex items-center cursor-pointer rounded-[6px]"
            aria-label="txtPrepare Dashboard"
          >
            <TxtPrepareLogo size="sm" />
          </button>

          {/* Desktop centered pill navigation */}
          <nav
            aria-label="Main"
            className="hidden sm:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectView(item.id)}
                  className={`inline-flex items-center justify-center h-9 px-3.5 rounded-full text-[15px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Avatar & Dropdown Menu */}
          <div ref={menuContainerRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`Account menu for ${userName}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="w-9 h-9 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] inline-flex items-center justify-center text-[15px] font-semibold transition-opacity duration-150 hover:opacity-85 cursor-pointer"
            >
              {initial}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="tp-animate-fade tp-shadow-soft absolute right-0 top-12 w-[248px] p-2 rounded-[12px] bg-[var(--color-surface)] z-30"
              >
                <div className="px-3 pt-2 pb-3 flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium text-[var(--color-fg)] truncate">
                    {userName}
                  </span>
                  {userEmail && (
                    <span className="text-[13px] text-[var(--color-muted)] truncate">
                      {userEmail}
                    </span>
                  )}
                </div>

                <div className="px-3 pt-1 pb-3 flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[var(--color-muted)]">Theme</span>
                  <div
                    role="group"
                    aria-label="Theme"
                    className="inline-flex p-[3px] rounded-full bg-[var(--color-hover)]"
                  >
                    <button
                      type="button"
                      onClick={() => onSetTheme(false)}
                      aria-pressed={!isDark}
                      className={`h-[30px] px-3 rounded-full inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                        !isDark
                          ? 'bg-[var(--color-surface)] text-[var(--color-fg)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTheme(true)}
                      aria-pressed={isDark}
                      className={`h-[30px] px-3 rounded-full inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                        isDark
                          ? 'bg-[var(--color-surface)] text-[var(--color-fg)] shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      <span>Dark</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full h-[44px] px-3 rounded-[8px] flex items-center gap-3 text-[15px] font-normal text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 text-left cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile second-row pill navigation */}
        <div className="sm:hidden pb-2">
          <nav aria-label="Main mobile navigation" className="flex items-center justify-between gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectView(item.id)}
                  className={`flex-1 h-[44px] inline-flex items-center justify-center rounded-full text-[15px] font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};

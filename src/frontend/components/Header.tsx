import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, LayoutDashboard, LogOut, Moon, Sun, Upload } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallButton, PWAInstallGuideModal } from './PWAInstallButton';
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

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'material', label: 'Material', icon: BookOpen },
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
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const { isIOS } = usePWAInstall();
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
    <>
      <header className="sticky top-0 z-20 w-full bg-[var(--color-bg)]/90 backdrop-blur-md border-b border-[var(--color-line)]/50 pt-[env(safe-area-inset-top)]">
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

            {/* Right Install CTA + Avatar & Dropdown Menu */}
            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton variant="header" />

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

                    <PWAInstallButton
                      variant="menu"
                      onOpenGuide={() => setInstallGuideOpen(true)}
                      onAction={() => setMenuOpen(false)}
                    />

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
          </div>
        </div>
      </header>

      {/* Mobile native-app fixed bottom tab bar */}
      <nav
        aria-label="Main mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--color-line)] bg-[var(--color-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-[60px] px-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-[10px] my-1 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-[var(--color-accent-ink)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-11 h-7 rounded-full transition-colors duration-150 ${
                    isActive ? 'bg-[var(--color-accent-soft)]' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2 : 1.6} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <PWAInstallGuideModal
        open={installGuideOpen}
        isIOS={isIOS}
        onClose={() => setInstallGuideOpen(false)}
      />
    </>
  );
};

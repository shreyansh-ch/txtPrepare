import React, { useEffect, useRef, useState } from 'react';
import { LogOut, Mail } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { SPRING_GENTLE, SPRING_SNAPPY } from './motionPresets';
import { PWAInstallButton, PWAInstallGuideModal } from './PWAInstallButton';
import { TxtPrepareLogo } from './TxtPrepareLogo';

export type WorkspaceView = 'dashboard' | 'upload' | 'material';
export type ThemePreference = 'system' | 'light' | 'dark';

interface HeaderProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  userName: string;
  userEmail?: string | null;
  themePreference: ThemePreference;
  isDark: boolean;
  onSetThemePreference: (pref: ThemePreference) => void;
  onOpenContact: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: WorkspaceView; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'upload', label: 'Upload' },
  { id: 'material', label: 'Material' },
];

const THEME_OPTIONS: ReadonlyArray<{ id: ThemePreference; label: string }> = [
  { id: 'system', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  userName,
  userEmail,
  themePreference,
  isDark,
  onSetThemePreference,
  onOpenContact,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const { isIOS } = usePWAInstall();
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const initial = (userName.trim().charAt(0) || 'M').toUpperCase();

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
      <header className="sticky top-0 z-20 w-full bg-[var(--color-bg)]/95 backdrop-blur-md border-b border-[var(--color-line)]/60 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onSelectView('dashboard')}
              className="tm-press inline-flex items-center cursor-pointer rounded-[8px] whitespace-nowrap shrink-0"
              aria-label="txtMaths Dashboard"
            >
              <TxtPrepareLogo size="sm" />
            </button>

            {/* Desktop centered segmented navigation */}
            <nav
              aria-label="Main"
              className="hidden sm:inline-flex items-center p-1 rounded-[10px] bg-[var(--color-sunk)]"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                    className={`relative inline-flex items-center justify-center h-9 px-4 rounded-[8px] text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-[var(--color-fg)]'
                        : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[8px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Install CTA + Coral-soft Square Avatar Menu */}
            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton variant="header" />

              <div ref={menuContainerRef} className="relative shrink-0">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label={`Account menu for ${userName}`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="w-9 h-9 rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] inline-flex items-center justify-center text-[15px] font-semibold transition-colors duration-150 hover:opacity-90 cursor-pointer"
                >
                  {initial}
                </motion.button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, scale: 0.94, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -4 }}
                      transition={SPRING_GENTLE}
                      className="origin-top-right tm-shadow-menu absolute right-0 top-12 w-[268px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 z-30"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[15px] font-semibold text-[var(--color-fg)] truncate">
                          {userName}
                        </span>
                        <span className="text-[13px] text-[var(--color-muted)] truncate">
                          {userEmail || 'Sec 4 · SEC 2027'}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2.5">
                        <span className="text-[13px] text-[var(--color-muted)]">Theme</span>
                        <div
                          role="group"
                          aria-label="Theme"
                          className="inline-flex p-[3px] rounded-[8px] bg-[var(--color-sunk)]"
                        >
                          {THEME_OPTIONS.map((option) => {
                            const selected = themePreference === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => onSetThemePreference(option.id)}
                                aria-pressed={selected}
                                className={`relative h-[30px] px-2.5 rounded-[6px] text-[12.5px] font-medium transition-colors duration-150 cursor-pointer ${
                                  selected
                                    ? 'text-[var(--color-fg)]'
                                    : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                                }`}
                              >
                                {selected && (
                                  <motion.span
                                    layoutId="theme-active-pill"
                                    transition={SPRING_SNAPPY}
                                    className={`absolute inset-0 rounded-[6px] bg-[var(--color-surface)] ${
                                      isDark
                                        ? 'shadow-[0_1px_2px_rgba(0,0,0,0.3)]'
                                        : 'shadow-[0_1px_2px_rgba(43,69,112,0.1)]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="relative z-10">{option.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="my-3.5 border-t border-[var(--color-line)]" />

                      <div className="flex flex-col gap-1 -mx-1.5">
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
                            onOpenContact();
                          }}
                          className="tm-press w-full h-[40px] px-2.5 rounded-[8px] flex items-center gap-2.5 text-[14px] font-normal text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 text-left cursor-pointer"
                        >
                          <Mail className="w-[17px] h-[17px] text-[var(--color-muted)]" strokeWidth={1.6} aria-hidden="true" />
                          <span>Contact &amp; bug report</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onSignOut();
                          }}
                          className="tm-press w-full h-[40px] px-2.5 rounded-[8px] flex items-center gap-2.5 text-[14px] font-normal text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 text-left cursor-pointer"
                        >
                          <LogOut className="w-[17px] h-[17px] text-[var(--color-muted)]" strokeWidth={1.6} aria-hidden="true" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Mobile top segmented navigation bar */}
          <nav
            aria-label="Main mobile navigation"
            className="sm:hidden pb-3"
          >
            <div className="grid grid-cols-3 p-1 rounded-[10px] bg-[var(--color-sunk)]">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                    className={`relative h-[40px] rounded-[8px] text-[14px] font-medium transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'text-[var(--color-fg)]'
                        : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill-mobile"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-[8px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>

      <PWAInstallGuideModal
        open={installGuideOpen}
        isIOS={isIOS}
        onClose={() => setInstallGuideOpen(false)}
      />
    </>
  );
};

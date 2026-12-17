import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { EASE_OUT, SPRING_GENTLE } from './motionPresets';

interface PWAInstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  open,
  isIOS,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="fixed inset-0 bg-[var(--color-scrim)] backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={SPRING_GENTLE}
            className="relative z-10 w-full max-w-[390px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 tm-shadow-float space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] inline-flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3
                  id="pwa-install-guide-title"
                  className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]"
                >
                  {isIOS ? 'Install on iPhone / iPad' : 'Install txtMaths app'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close install instructions"
                className="tm-press w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.7} />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-[14px] text-[var(--color-muted)] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-[12px] font-medium rounded-[6px] bg-[var(--color-sunk)] text-[var(--color-fg)] px-2 py-0.5 shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>
                    Tap the <strong className="font-medium text-[var(--color-fg)] inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[12px] font-medium rounded-[6px] bg-[var(--color-sunk)] text-[var(--color-fg)] px-2 py-0.5 shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="font-medium text-[var(--color-fg)]">Add to Home Screen</strong>, then tap <strong className="font-medium text-[var(--color-fg)]">Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-[14px] text-[var(--color-muted)] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-[12px] font-medium rounded-[6px] bg-[var(--color-sunk)] text-[var(--color-fg)] px-2 py-0.5 shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <span>
                    Open txtMaths directly in Chrome, Edge, or Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[12px] font-medium rounded-[6px] bg-[var(--color-sunk)] text-[var(--color-fg)] px-2 py-0.5 shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <span>
                    Click the <strong className="font-medium text-[var(--color-fg)]">Install</strong> icon in your address bar, or select <strong className="font-medium text-[var(--color-fg)]">Install txtMaths</strong> from the browser menu.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={onClose}
              className="tm-press w-full h-[42px] rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Got it
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
  onOpenGuide?: () => void;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onOpenGuide,
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showLocalGuide, setShowLocalGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    if (onOpenGuide) {
      onOpenGuide();
    } else {
      setShowLocalGuide(true);
    }
    onAction?.();
  };

  if (variant === 'header' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => void handleClick()}
          className="w-full h-[40px] px-2.5 rounded-[8px] flex items-center gap-2.5 text-[14px] font-normal text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 text-left cursor-pointer"
        >
          <Download className="w-[17px] h-[17px] text-[var(--color-muted)]" strokeWidth={1.6} aria-hidden="true" />
          <span>Install app</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[13px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[var(--color-muted)]" strokeWidth={1.75} aria-hidden="true" />
          <span>{isIOS ? 'Add to Home' : 'Install app'}</span>
        </button>
      )}

      {!onOpenGuide && (
        <PWAInstallGuideModal
          open={showLocalGuide}
          isIOS={isIOS}
          onClose={() => setShowLocalGuide(false)}
        />
      )}
    </>
  );
};

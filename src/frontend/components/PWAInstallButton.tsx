import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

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

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
    >
      <div
        className="fixed inset-0 bg-[var(--color-scrim)] tp-animate-fade"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-[380px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 tp-shadow-soft tp-animate-fade space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] inline-flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <h3
              id="pwa-install-guide-title"
              className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]"
            >
              {isIOS ? 'Install on iPhone / iPad' : 'Install txtPrepare app'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-2.5 text-[14px] text-[var(--color-muted)] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-[12px] rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 shrink-0 mt-0.5">
                1
              </span>
              <span>
                Tap the <strong className="text-[var(--color-fg)] inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-[12px] rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 shrink-0 mt-0.5">
                2
              </span>
              <span>
                Scroll down and tap <strong className="text-[var(--color-fg)]">Add to Home Screen</strong>, then tap <strong className="text-[var(--color-fg)]">Add</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 text-[14px] text-[var(--color-muted)] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-[12px] rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 shrink-0 mt-0.5">
                1
              </span>
              <span>
                Open txtPrepare directly in Chrome, Edge, or Safari (outside an embedded preview frame).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-[12px] rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-1.5 py-0.5 shrink-0 mt-0.5">
                2
              </span>
              <span>
                Click the <strong className="text-[var(--color-fg)]">Install</strong> icon in your browser&apos;s address bar, or open the browser menu and select <strong className="text-[var(--color-fg)]">Install txtPrepare</strong> / <strong className="text-[var(--color-fg)]">Add to Home Screen</strong>.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-[42px] rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[14px] font-medium hover:opacity-85 transition-opacity cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>,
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

  // Hide completely when already running as an installed standalone app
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

  // In compact top header, show when native install prompt is ready or on iOS Safari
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
          className="w-full h-[44px] px-3 rounded-[8px] flex items-center gap-3 text-[15px] font-normal text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 text-left cursor-pointer"
        >
          <Download className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden="true" />
          <span>Install app</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[13px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[var(--color-accent-ink)]" strokeWidth={1.75} aria-hidden="true" />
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

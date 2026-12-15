import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 sm:left-5 sm:translate-x-0 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-3.5 py-2 text-[13px] font-medium tp-shadow-soft tp-animate-fade whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Offline — showing cached data</span>
    </div>
  );
};

import React from 'react';
import { WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { SPRING_GENTLE } from './motionPresets';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={SPRING_GENTLE}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-5 sm:translate-x-0 z-40 inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-line)] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] px-3.5 py-2 text-[13px] font-medium tm-shadow-float whitespace-nowrap"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Offline — showing cached data</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React from 'react';
import { AnimatePresence, motion, type Transition } from 'motion/react';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 36,
  mass: 0.72,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 32,
  mass: 0.9,
};

export const SPRING_DRAWER: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 38,
  mass: 0.85,
};

export const VIEW_TRANSITION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.2, ease: EASE_OUT },
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16,
} as const;

export const TAP_SCALE = { scale: 0.97 };
export const TAP_SOFT = { scale: 0.985 };

interface SmoothCollapseProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export const SmoothCollapse: React.FC<SmoothCollapseProps> = ({ open, children, className }) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{
          height: { duration: 0.24, ease: EASE_OUT },
          opacity: { duration: 0.18, ease: EASE_OUT },
        }}
        className={`overflow-hidden ${className ?? ''}`}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

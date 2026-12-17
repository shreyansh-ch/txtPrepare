import React, { useEffect, useState } from 'react';
import { Check, FileText, Plus, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  EASE_OUT,
  SmoothCollapse,
  SPRING_GENTLE,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
} from '../components/motionPresets';
import { ContactModal } from '../components/ContactModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TxtMathsMark, TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface LandingPageProps {
  onGetStarted: (mode: 'signup' | 'signin') => void;
}

type PreviewTab = 'dashboard' | 'marking' | 'syllabus';
type LegalModal = 'privacy' | 'terms' | null;

const PREVIEW_TABS: ReadonlyArray<{ id: PreviewTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'marking', label: 'Marking' },
  { id: 'syllabus', label: 'Syllabus' },
];

const SLIPS_ITEMS = [
  {
    badge: '-1 mark',
    tone: 'red' as const,
    title: 'Answer not given to 3 significant figures',
    detail: 'x = 2.1 should be x = 2.08.',
  },
  {
    badge: '-1 mark',
    tone: 'red' as const,
    title: 'Missing + c after integrating',
    detail: 'Indefinite integrals always need the constant.',
  },
  {
    badge: 'Method lost',
    tone: 'coral' as const,
    title: 'Working on both sides of a "show that"',
    detail: 'Start from one side and reach the other.',
  },
  {
    badge: 'Method lost',
    tone: 'coral' as const,
    title: 'Nature of a stationary point not shown',
    detail: 'Use the second derivative or a sign test.',
  },
  {
    badge: 'Presentation',
    tone: 'taupe' as const,
    title: 'Angle given without the degree sign',
    detail: 'Bearings and angles need units.',
  },
  {
    badge: 'Presentation',
    tone: 'taupe' as const,
    title: 'Rounding too early',
    detail: 'Keep 4 or more figures until the last line.',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Can it read my handwriting?',
    a: 'Yes. Scans of handwritten scripts and iPad exports both work. Write the way you would in the exam.',
  },
  {
    q: 'Which papers can I upload?',
    a: 'Any Secondary 3 or Secondary 4 E Maths (K310) or A Maths (K341) worksheet, WA, topical practice, prelim, or specimen paper — as PDFs or photos of each page.',
  },
  {
    q: 'How is readiness worked out?',
    a: 'Your full marked papers combine into a readiness percentage and a ranked list of weak chapters based on where you lost the most marks.',
  },
  {
    q: 'Is txtMaths part of SEAB?',
    a: 'No. txtMaths is built independently in Singapore for Sec 4 students preparing for the 2027 SEC, and is not affiliated with or endorsed by SEAB.',
  },
] as const;

function useAnimatedReadiness(active: boolean, target = 84.1): string {
  const prefersReducedMotion = useReducedMotion();
  const [value, setValue] = useState<number>(prefersReducedMotion ? target : 0);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const durationMs = 700;
    const startDelayMs = 120;
    let startTime: number | null = null;
    setValue(0);

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      if (elapsed < startDelayMs) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min((elapsed - startDelayMs) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, prefersReducedMotion, target]);

  return value.toFixed(1);
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('dashboard');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<LegalModal>(null);
  const [contactOpen, setContactOpen] = useState(false);

  const readinessDisplay = useAnimatedReadiness(previewTab === 'dashboard', 84.1);

  return (
      <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 w-full bg-[var(--color-bg)]/95 backdrop-blur-md border-b border-[var(--color-line)]/50 pt-[env(safe-area-inset-top)]">
          <div className="max-w-[1040px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
            <a
              href="#top"
              aria-label="txtMaths Home"
              className="rounded-[8px] transition-opacity duration-150 hover:opacity-85 whitespace-nowrap shrink-0"
            >
              <TxtPrepareLogo size="sm" />
            </a>

            <div className="flex items-center gap-4 sm:gap-5 shrink-0">
              <a
                href="#questions"
                className="hidden sm:inline-flex items-center text-[14px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] transition-colors whitespace-nowrap"
              >
                Questions
              </a>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center text-[14px] font-medium text-[var(--color-muted)] hover:text-[var(--color-fg)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Contact
              </button>
              <PWAInstallButton variant="header" />
              <button
                type="button"
                onClick={() => onGetStarted('signin')}
                className="inline-flex items-center justify-center h-[44px] sm:h-9 px-3 rounded-[8px] text-[14px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>
        </header>

        <main id="top" className="flex-1">
          {/* 1. Hero Section */}
          <section className="max-w-[1040px] mx-auto px-5 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-6 space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: EASE_OUT }}
                  className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--color-muted)]"
                >
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-fg)] text-[12px] font-medium">
                    K310
                  </span>
                  <span>E Maths</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-fg)] text-[12px] font-medium">
                    K341
                  </span>
                  <span>A Maths</span>
                  <span aria-hidden="true">·</span>
                  <span>2027 SEC</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: 0.05, ease: EASE_OUT }}
                  className="text-[38px] sm:text-[52px] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-fg)]"
                  style={{ textWrap: 'balance' }}
                >
                  Stop marking your own worksheets.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT }}
                  className="text-[15px] sm:text-[16px] leading-[1.65] text-[var(--color-muted)] max-w-[490px]"
                >
                  Checking every line against the answer key can take as long as doing the paper.
                  Then you still have to guess what to revise. txtMaths marks it for you and tells
                  you what to study next.
                </motion.p>

                <motion.ul
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.15, ease: EASE_OUT }}
                  className="space-y-3 text-[14px] leading-[1.55] text-[var(--color-muted)] max-w-[480px]"
                >
                  <li className="flex items-start gap-2.5">
                    <X
                      className="w-4 h-4 text-[var(--color-red)] shrink-0 mt-1"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold text-[var(--color-fg)]">
                        No more marking by hand.
                      </strong>{' '}
                      Upload a scan and every line is marked to the SEC standard, with a reason for
                      each lost mark.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check
                      className="w-4 h-4 text-[var(--color-well-ink)] shrink-0 mt-1"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-semibold text-[var(--color-fg)]">
                        No more guessing what&apos;s next.
                      </strong>{' '}
                      Your papers add up to a short list of the chapters to practise first.
                    </span>
                  </li>
                </motion.ul>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.2, ease: EASE_OUT }}
                  className="space-y-3 pt-1"
                >
                  <div className="flex flex-wrap items-center gap-5">
                    <button
                      type="button"
                      onClick={() => onGetStarted('signup')}
                      className="tm-press inline-flex items-center justify-center h-[46px] px-5 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      Create free account
                    </button>
                    <button
                      type="button"
                      onClick={() => onGetStarted('signin')}
                      className="tm-press inline-flex items-center h-[44px] text-[14px] font-medium text-[var(--color-fg)] underline underline-offset-[4px] decoration-[var(--color-line)] hover:decoration-[var(--color-fg)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      I already have one
                    </button>
                  </div>

                  <p className="text-[12.5px] text-[var(--color-muted)]">
                    Handwritten scans and iPad exports both work.
                  </p>
                </motion.div>
              </div>

              {/* Right Overlapping Marked Paper Cards */}
              <div
                className="lg:col-span-6 relative pt-2 pb-4 sm:px-4"
                aria-hidden="true"
              >
                {/* Upper Back Card */}
                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.48, delay: 0.12, ease: EASE_OUT }}
                  className="ml-auto w-full max-w-[390px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 pb-6 tm-shadow-float sm:rotate-[1.5deg] space-y-3 will-change-transform"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[12px] text-[var(--color-muted)]">
                      ACS(I) Prelim 2025 · A Maths Paper 2
                    </span>
                    <span className="text-[14px] font-semibold text-[var(--color-red-ink)] tabular-nums shrink-0">
                      0/4
                    </span>
                  </div>
                  <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                    Q4(b) Show that (sin x + cos x)² = 1 + sin 2x.
                  </p>
                  <div className="pl-3 border-l border-[var(--color-line)] space-y-1 text-[12.5px] text-[var(--color-muted)] tabular-nums">
                    <p>(sin x + cos x)² = 1 + sin 2x</p>
                    <p>sin²x + 2 sin x cos x + cos²x = 1 + 2 sin x cos x</p>
                    <p>1 + 2 sin x cos x = 1 + 2 sin x cos x</p>
                  </div>
                  <div className="rounded-[8px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] px-3 py-2 text-[12px] flex items-start gap-2 leading-snug">
                    <X className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2.2} />
                    <span>
                      You worked on both sides at once. Start from the left side and end at the
                      right.
                    </span>
                  </div>
                </motion.div>

                {/* Lower Front Card */}
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.5, delay: 0.24, ease: EASE_OUT }}
                  className="relative z-10 -mt-2 sm:-mt-3 mr-auto w-full max-w-[360px] rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 tm-shadow-float sm:-rotate-[1.5deg] space-y-3.5 will-change-transform"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[var(--color-fg)]">
                        WA3 Revision, A Maths
                      </p>
                      <p className="text-[12px] text-[var(--color-muted)] mt-0.5">
                        Marked 16 Dec, 16 questions
                      </p>
                    </div>
                    <span className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums shrink-0 leading-none">
                      37 / 42
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[11.5px] font-medium">
                      Logarithms strong
                    </span>
                    <span className="px-2.5 py-1 rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] text-[11.5px] font-medium">
                      Binomial: 2 slips
                    </span>
                    <span className="px-2.5 py-1 rounded-[8px] bg-[var(--color-taupe-soft)] text-[var(--color-taupe-ink)] text-[11.5px] font-medium">
                      Worksheet
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--color-line)] text-[12px] text-[var(--color-muted)]">
                    Weak chapter:{' '}
                    <span className="font-semibold text-[var(--color-fg)]">
                      Binomial expansions
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* 2. Two Problems Section */}
          <section className="max-w-[1040px] mx-auto px-5 sm:px-6 pb-20 sm:pb-24">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.38, ease: EASE_OUT }}
              className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)] max-w-[540px]"
              style={{ textWrap: 'balance' }}
            >
              Two things that make revision harder than it needs to be
            </motion.h2>

            <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[var(--color-muted)]">
                    Problem 1
                  </span>
                  <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                    Marking takes as long as the paper
                  </h3>
                  <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
                    Flipping between your script and the answer key, question by question, eats your
                    evening. And it&apos;s easy to be generous with your own method marks.
                  </p>
                </div>
                <div className="rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] px-3.5 py-2.5 text-[13px] font-medium flex items-start gap-2">
                  <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.2} aria-hidden="true" />
                  <span>txtMaths marks every line the SEC way, so you don&apos;t have to.</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: 0.08, ease: EASE_OUT }}
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[var(--color-muted)]">
                    Problem 2
                  </span>
                  <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                    A score doesn&apos;t tell you what to study
                  </h3>
                  <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
                    66 out of 90 says how you did, not where the marks went. So you end up redoing
                    chapters you already know.
                  </p>
                </div>
                <div className="rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] px-3.5 py-2.5 text-[13px] font-medium flex items-start gap-2">
                  <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.2} aria-hidden="true" />
                  <span>
                    txtMaths adds up every paper and tells you which chapters to practise first.
                  </span>
                </div>
              </motion.div>
            </div>
          </section>

          {/* 3. Interactive Product Preview Section */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="max-w-[1040px] mx-auto px-5 sm:px-6 pb-20 sm:pb-24"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div className="space-y-1.5">
                <h2 className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
                  What you get after each paper
                </h2>
                <p className="text-[15px] text-[var(--color-muted)] max-w-[480px]">
                  Every line marked, one readiness score across all your papers, and a short list of
                  what to practise next.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Preview views"
                className="inline-flex self-start p-1 rounded-[10px] bg-[var(--color-sunk)] shrink-0"
              >
                {PREVIEW_TABS.map((tab) => {
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewTab(tab.id)}
                      className={`relative h-9 px-3.5 rounded-[8px] text-[13px] font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-[var(--color-fg)]'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-preview-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-[8px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="tabpanel"
              className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7"
            >
              <AnimatePresence mode="wait">
                {previewTab === 'dashboard' && (
                  <motion.div
                    key="dashboard"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                  >
                    <div className="md:col-span-6 space-y-3">
                      <span className="text-[13px] text-[var(--color-muted)]">
                        Readiness, 5 papers
                      </span>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[40px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[var(--color-fg)] tabular-nums">
                          {readinessDisplay}%
                        </span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[12px] font-medium">
                          A1 Distinction track
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--color-sunk)] overflow-hidden">
                        <motion.span
                          className="block h-full rounded-full bg-[var(--color-primary)] origin-left"
                          style={{ width: '84.1%' }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.7, ease: EASE_OUT }}
                        />
                      </div>
                      <p className="text-[13px] text-[var(--color-muted)] tabular-nums pt-0.5">
                        Average 79.8% · 5 papers logged
                      </p>
                    </div>

                    <div className="md:col-span-6 rounded-[10px] bg-[var(--color-sunk)] p-5 space-y-3">
                      <span className="text-[12.5px] font-medium text-[var(--color-muted)]">
                        Weak chapters
                      </span>
                      <ul className="space-y-2.5 text-[14px]">
                        {[
                          { name: 'Differentiation and integration', lost: '-8' },
                          { name: 'Trigonometric identities', lost: '-7' },
                          { name: 'Vectors in two dimensions', lost: '-4' },
                        ].map((row) => (
                          <li
                            key={row.name}
                            className="flex items-center justify-between gap-3"
                          >
                            <span className="font-medium text-[var(--color-fg)]">{row.name}</span>
                            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] text-[12px] font-semibold tabular-nums">
                              {row.lost}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}

                {previewTab === 'marking' && (
                  <motion.div
                    key="marking"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[var(--color-line)]">
                      <div>
                        <span className="text-[12px] text-[var(--color-muted)]">
                          K341 · Paper 2
                        </span>
                        <p className="text-[16px] font-semibold text-[var(--color-fg)]">
                          ACS(I) Prelim 2025, A Maths Paper 2
                        </p>
                      </div>
                      <span className="text-[26px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] tabular-nums">
                        58 / 74{' '}
                        <span className="text-[15px] font-normal text-[var(--color-muted)]">
                          78.4%
                        </span>
                      </span>
                    </div>

                    <ul className="divide-y divide-[var(--color-line)]">
                      {[
                        {
                          q: 'Q1 · Quadratic functions',
                          note: 'Discriminant condition set up and solved correctly.',
                          score: '6 / 6',
                          cls: 'bg-[var(--color-well-soft)] text-[var(--color-well-ink)]',
                        },
                        {
                          q: 'Q3 · Partial fractions',
                          note: 'Sign slip when solving for A. First mistake on line 4.',
                          score: '5 / 8',
                          cls: 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]',
                        },
                        {
                          q: 'Q4 · Trigonometric identities',
                          note: 'Worked on both sides at once. Start from one side and reach the other.',
                          score: '4 / 8',
                          cls: 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]',
                        },
                      ].map((row) => (
                        <li
                          key={row.q}
                          className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-[var(--color-fg)]">{row.q}</p>
                            <p className="text-[13px] text-[var(--color-muted)]">{row.note}</p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-[8px] text-[12px] font-semibold tabular-nums shrink-0 ${row.cls}`}
                          >
                            {row.score}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}

                {previewTab === 'syllabus' && (
                  <motion.div
                    key="syllabus"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="divide-y divide-[var(--color-line)]"
                  >
                    {[
                      { code: 'K341', name: 'Quadratic functions', status: 'Strong' as const },
                      {
                        code: 'K341',
                        name: 'Polynomials and partial fractions',
                        status: 'Needs focus' as const,
                      },
                      {
                        code: 'K341',
                        name: 'Trigonometric functions, identities and equations',
                        status: 'Needs focus' as const,
                      },
                      {
                        code: 'K310',
                        name: 'Vectors in two dimensions',
                        status: 'Needs focus' as const,
                      },
                      { code: 'K310', name: 'Statistics', status: 'Strong' as const },
                    ].map((ch) => (
                      <div
                        key={ch.name}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] text-[11px] font-medium text-[var(--color-muted)] shrink-0">
                            {ch.code}
                          </span>
                          <span className="text-[14px] font-medium text-[var(--color-fg)] truncate">
                            {ch.name}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-[8px] text-[12px] font-medium shrink-0 ${
                            ch.status === 'Strong'
                              ? 'bg-[var(--color-well-soft)] text-[var(--color-well-ink)]'
                              : 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]'
                          }`}
                        >
                          {ch.status}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.section>

          {/* 4. How it works (Surface band) */}
          <section className="bg-[var(--color-surface)] border-y border-[var(--color-line)]/70 py-20 sm:py-24">
            <div className="max-w-[1040px] mx-auto px-5 sm:px-6 space-y-10">
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.36, ease: EASE_OUT }}
                className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]"
              >
                How it works
              </motion.h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* 01 */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.38, delay: 0, ease: EASE_OUT }}
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <span className="text-[12px] font-medium text-[var(--color-muted)] tabular-nums">
                      01
                    </span>
                    <h3 className="text-[17px] font-semibold text-[var(--color-fg)]">
                      Upload a paper you&apos;ve done
                    </h3>
                    <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
                      Scan your script or export it from your iPad. Add separate working or an
                      answer key if you have them.
                    </p>
                  </div>
                  <div className="rounded-[8px] bg-[var(--color-sunk)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="inline-flex items-center gap-2 text-[var(--color-fg)] font-medium truncate">
                      <FileText className="w-3.5 h-3.5 text-[var(--color-muted)] shrink-0" aria-hidden="true" />
                      <span className="truncate">ACSI_Prelim_AMath_P2.pdf</span>
                    </span>
                    <span className="text-[var(--color-muted)] shrink-0 tabular-nums">
                      14 pages
                    </span>
                  </div>
                </motion.div>

                {/* 02 */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.38, delay: 0.07, ease: EASE_OUT }}
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <span className="text-[12px] font-medium text-[var(--color-muted)] tabular-nums">
                      02
                    </span>
                    <h3 className="text-[17px] font-semibold text-[var(--color-fg)]">
                      Get it marked, line by line
                    </h3>
                    <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
                      Method and accuracy marks the SEAB way, with a reason next to every mark you
                      lost.
                    </p>
                  </div>
                  <div className="rounded-[8px] bg-[var(--color-sunk)] px-3.5 py-2.5 space-y-1.5 text-[12.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--color-fg)]">
                        <Check className="w-3.5 h-3.5 text-[var(--color-well-ink)]" strokeWidth={2.2} aria-hidden="true" />
                        Q2 Surds
                      </span>
                      <span className="text-[var(--color-muted)] tabular-nums">4 / 4</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--color-fg)]">
                        <X className="w-3.5 h-3.5 text-[var(--color-red)]" strokeWidth={2.2} aria-hidden="true" />
                        Q4(b) Trig identities
                      </span>
                      <span className="text-[var(--color-muted)] tabular-nums">0 / 4</span>
                    </div>
                  </div>
                </motion.div>

                {/* 03 */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.38, delay: 0.14, ease: EASE_OUT }}
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <span className="text-[12px] font-medium text-[var(--color-muted)] tabular-nums">
                      03
                    </span>
                    <h3 className="text-[17px] font-semibold text-[var(--color-fg)]">
                      Fix the chapters that cost you
                    </h3>
                    <p className="text-[14px] text-[var(--color-muted)] leading-[1.6]">
                      Your papers add up to one readiness score and a short list of what to practise
                      next.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="px-2.5 py-1 rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] text-[12px] font-medium">
                      Trig identities
                    </span>
                    <span className="px-2.5 py-1 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[12px] font-medium">
                      Logarithms strong
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* 5. The slips it catches */}
          <section className="max-w-[1040px] mx-auto px-5 sm:px-6 py-20 sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.36, ease: EASE_OUT }}
              className="space-y-1.5 mb-7"
            >
              <h2 className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
                The slips it catches
              </h2>
              <p className="text-[15px] text-[var(--color-muted)]">
                Small things that quietly cost marks. These are the ones we see most.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SLIPS_ITEMS.map((item, idx) => {
                const badgeCls =
                  item.tone === 'red'
                    ? 'bg-[var(--color-red-soft)] text-[var(--color-red-ink)]'
                    : item.tone === 'coral'
                      ? 'bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)]'
                      : 'bg-[var(--color-taupe-soft)] text-[var(--color-taupe-ink)]';

                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -2 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      opacity: { duration: 0.34, delay: idx * 0.045, ease: EASE_OUT },
                      y: { duration: 0.34, delay: idx * 0.045, ease: EASE_OUT },
                    }}
                    className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 space-y-2.5 transition-colors hover:border-[var(--color-muted)]/40"
                  >
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium ${badgeCls}`}
                    >
                      {item.badge}
                    </span>
                    <h3 className="text-[15px] font-semibold text-[var(--color-fg)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-[var(--color-muted)] leading-relaxed">
                      {item.detail}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* 6. Two subjects, nothing else */}
          <section className="max-w-[1040px] mx-auto px-5 sm:px-6 pb-20 sm:pb-24">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.36, ease: EASE_OUT }}
              className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)] mb-7"
            >
              Two subjects, nothing else
            </motion.h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.38, ease: EASE_OUT }}
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 space-y-4 transition-colors hover:border-[var(--color-muted)]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[19px] font-semibold text-[var(--color-fg)]">E Maths</h3>
                    <p className="text-[13.5px] text-[var(--color-muted)] mt-0.5">
                      Mathematics (G3) for the 2027 SEC.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] text-[12px] font-medium text-[var(--color-muted)]">
                    K310
                  </span>
                </div>
                <ul className="space-y-2 text-[14px] text-[var(--color-fg)]">
                  {[
                    { name: 'Number and algebra', color: 'bg-[#2B4570] dark:bg-[#A8D0DB]' },
                    { name: 'Geometry and measurement', color: 'bg-[#E49273]' },
                    { name: 'Statistics and probability', color: 'bg-[#A8D0DB] dark:bg-[#56648C]' },
                  ].map((strand) => (
                    <li key={strand.name} className="flex items-center gap-2.5">
                      <span
                        className={`w-2 h-2 rounded-[2px] shrink-0 ${strand.color}`}
                        aria-hidden="true"
                      />
                      <span>{strand.name}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.38, delay: 0.08, ease: EASE_OUT }}
                className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-6 space-y-4 transition-colors hover:border-[var(--color-muted)]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[19px] font-semibold text-[var(--color-fg)]">A Maths</h3>
                    <p className="text-[13.5px] text-[var(--color-muted)] mt-0.5">
                      Additional Mathematics (G3) for the 2027 SEC.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] text-[12px] font-medium text-[var(--color-muted)]">
                    K341
                  </span>
                </div>
                <ul className="space-y-2 text-[14px] text-[var(--color-fg)]">
                  {[
                    { name: 'Algebra', color: 'bg-[#2B4570] dark:bg-[#A8D0DB]' },
                    { name: 'Geometry and trigonometry', color: 'bg-[#E49273]' },
                    { name: 'Calculus', color: 'bg-[#A8D0DB] dark:bg-[#56648C]' },
                  ].map((strand) => (
                    <li key={strand.name} className="flex items-center gap-2.5">
                      <span
                        className={`w-2 h-2 rounded-[2px] shrink-0 ${strand.color}`}
                        aria-hidden="true"
                      />
                      <span>{strand.name}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </section>

          {/* 7. FAQ Section */}
          <motion.section
            id="questions"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.38, ease: EASE_OUT }}
            className="max-w-[1040px] mx-auto px-5 sm:px-6 pb-20 sm:pb-24 scroll-mt-20"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
              <div className="lg:col-span-4">
                <h2 className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
                  Questions people ask
                </h2>
              </div>

              <div className="lg:col-span-8 divide-y divide-[var(--color-line)] border-t border-b border-[var(--color-line)]">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="text-[15px] font-medium text-[var(--color-fg)] group-hover:opacity-80 transition-opacity">
                          {item.q}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={SPRING_SNAPPY}
                          className="inline-flex items-center justify-center shrink-0"
                          aria-hidden="true"
                        >
                          <Plus
                            className="w-4 h-4 text-[var(--color-muted)]"
                            strokeWidth={1.8}
                          />
                        </motion.span>
                      </button>
                      <SmoothCollapse open={isOpen}>
                        <p className="pb-4 text-[14px] text-[var(--color-muted)] leading-[1.65] max-w-[580px]">
                          {item.a}
                        </p>
                      </SmoothCollapse>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>

          {/* 8. Bottom CTA Card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="max-w-[1040px] mx-auto px-5 sm:px-6 pb-20"
          >
            <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
              <div className="space-y-4 max-w-[460px]">
                <h2 className="text-[26px] sm:text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-fg)]">
                  Leave the marking to us.
                </h2>
                <p className="text-[15px] text-[var(--color-muted)] leading-[1.6]">
                  Create a free account, upload the worksheet sitting on your desk, and spend the
                  time you save on the chapters that need it.
                </p>
                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <button
                    type="button"
                    onClick={() => onGetStarted('signup')}
                    className="tm-press inline-flex items-center justify-center h-[44px] px-5 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    Create free account
                  </button>
                  <button
                    type="button"
                    onClick={() => onGetStarted('signin')}
                    className="tm-press inline-flex items-center h-[44px] text-[14px] font-medium text-[var(--color-fg)] underline underline-offset-[4px] decoration-[var(--color-line)] hover:decoration-[var(--color-fg)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    I already have one
                  </button>
                </div>
              </div>

              <motion.div
                whileHover={{ rotate: 10, scale: 1.04 }}
                transition={SPRING_GENTLE}
                className="hidden sm:flex items-center justify-center pr-2"
                aria-hidden="true"
              >
                <TxtMathsMark className="w-[108px] h-[108px] rotate-[5deg]" />
              </motion.div>
            </div>
          </motion.section>
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-[var(--color-line)]/70 py-10">
          <div className="max-w-[1040px] mx-auto px-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <TxtPrepareLogo size="sm" />
              <p className="text-[13px] text-[var(--color-muted)]">
                Made in Singapore for Sec 4 students taking the 2027 SEC.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-[13px] text-[var(--color-muted)]">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-[var(--color-fg)] transition-colors cursor-pointer"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-[var(--color-fg)] transition-colors cursor-pointer"
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="hover:text-[var(--color-fg)] transition-colors cursor-pointer"
              >
                Contact
              </button>
              <span>© 2026 txtMaths</span>
            </div>
          </div>
        </footer>

        {/* Privacy / Terms Dialog */}
        <AnimatePresence>
          {legalModal && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center p-5"
              role="dialog"
              aria-modal="true"
              aria-labelledby="legal-modal-title"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className="fixed inset-0 bg-[var(--color-scrim)]"
                onClick={() => setLegalModal(null)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 6 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="relative z-10 max-w-md w-full rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] tm-shadow-float p-6 sm:p-7 space-y-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 id="legal-modal-title" className="text-[20px] font-semibold tracking-[-0.015em]">
                    {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setLegalModal(null)}
                    aria-label="Close dialog"
                    className="w-9 h-9 rounded-[8px] inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" strokeWidth={1.7} />
                  </button>
                </div>
                <p className="text-[14px] text-[var(--color-muted)] leading-relaxed">
                  {legalModal === 'privacy'
                    ? 'Your uploaded E Maths and A Maths papers are used only to mark your working and calculate your personal readiness score. Only you can access your logged papers, and you can delete any paper at any time.'
                    : 'txtMaths is a study companion for Sec 4 students preparing for the 2027 Singapore–Cambridge SEC K310 and K341 syllabuses. Marking guidance is provided for revision and is not affiliated with or endorsed by SEAB.'}
                </p>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setLegalModal(null)}
                    className="h-9 px-4 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Got it
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      </div>
  );
};

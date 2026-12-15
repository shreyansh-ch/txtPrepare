import React, { useState } from 'react';
import { ArrowRight, Check, Upload, X } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface LandingPageProps {
  onGetStarted: (mode: 'signup' | 'signin') => void;
}

type PreviewTab = 'dashboard' | 'marking' | 'syllabus';
type LegalModal = 'privacy' | 'terms' | null;

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('dashboard');
  const [legalModal, setLegalModal] = useState<LegalModal>(null);

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 w-full bg-[var(--color-bg)]/90 backdrop-blur-md border-b border-[var(--color-line)]/50 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" aria-label="txtPrepare Home" className="rounded-[6px]">
            <TxtPrepareLogo size="sm" />
          </a>

          <div className="flex items-center gap-2">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => onGetStarted('signin')}
              className="inline-flex items-center justify-center h-9 sm:h-9 min-h-[44px] sm:min-h-0 px-3.5 rounded-full text-[13px] font-medium text-[var(--color-fg)] hover:bg-[var(--color-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1120px] mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-14 sm:pb-[72px] flex flex-col items-center text-center gap-6">
          <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] text-[13px] font-medium whitespace-nowrap">
            For the 2027 Singapore–Cambridge SEC
          </span>

          <h1
            className="text-[48px] sm:text-[72px] font-semibold leading-[1.02] tracking-[-0.04em] max-w-[900px] text-[var(--color-fg)]"
            style={{ textWrap: 'balance' }}
          >
            Know where you stand{' '}
            <span className="tp-highlight">before exam day.</span>
          </h1>

          <p className="text-[17px] sm:text-[20px] leading-[1.45] tracking-[-0.01em] text-[var(--color-muted)] max-w-[620px]">
            Upload an E-Math or A-Math paper you&apos;ve finished. We mark it question by question to the SEAB standard, then show you what to practise next.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mt-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onGetStarted('signup')}
              className="inline-flex items-center justify-center h-[44px] px-5 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[15px] font-medium hover:opacity-85 transition-opacity duration-150 whitespace-nowrap cursor-pointer w-full sm:w-auto max-w-[260px]"
            >
              Create free account
            </button>
            <button
              type="button"
              onClick={() => onGetStarted('signin')}
              className="inline-flex items-center justify-center h-[44px] sm:h-auto px-2 text-[15px] font-medium text-[var(--color-accent-ink)] hover:underline underline-offset-[3px] cursor-pointer"
            >
              Sign in
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-1 text-[13px] text-[var(--color-muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px]">
                K310
              </span>
              <span>E-Math</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px]">
                K341
              </span>
              <span>A-Math</span>
            </span>
          </div>
        </section>

        {/* Interactive Product Preview Window */}
        <section
          aria-label="Product preview"
          className="max-w-[1120px] mx-auto px-5 sm:px-8 pb-20 sm:pb-28"
        >
          <div className="rounded-[16px] bg-[var(--color-surface)] tp-shadow-soft overflow-hidden">
            <div className="flex items-center gap-4 px-4 py-3 bg-[var(--color-bg)]">
              <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-danger)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-warning)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-accent)]" />
              </div>

              <div
                role="tablist"
                aria-label="Preview"
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
              >
                {(
                  [
                    { id: 'dashboard', label: 'Dashboard' },
                    { id: 'marking', label: 'Marking breakdown' },
                    { id: 'syllabus', label: 'Syllabus' },
                  ] as const
                ).map((tab) => {
                  const active = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewTab(tab.id)}
                      className={`inline-flex items-center h-[44px] sm:h-9 px-3.5 rounded-full text-[13px] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] font-medium border border-transparent'
                          : 'bg-[var(--color-surface)] text-[var(--color-fg)] border border-[var(--color-line)] hover:bg-[var(--color-hover)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div role="tabpanel" className="p-6 sm:p-8">
              {previewTab === 'dashboard' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10 items-start">
                  <div className="flex flex-col gap-3 pt-1 sm:pt-2">
                    <span className="text-[13px] text-[var(--color-muted)]">Readiness</span>
                    <div className="flex items-center gap-4 flex-wrap">
                      <span className="text-[40px] sm:text-[48px] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums text-[var(--color-fg)]">
                        84.1%
                      </span>
                      <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] text-[13px] font-medium whitespace-nowrap">
                        A1 Distinction track
                      </span>
                    </div>

                    <div className="h-1.5 rounded-full bg-[var(--color-line)] overflow-hidden mt-1">
                      <span
                        className="block h-full rounded-full bg-[var(--color-accent)]"
                        style={{ width: '84.1%' }}
                      />
                    </div>

                    <div className="flex items-center gap-2 flex-wrap mt-2">
                      <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] text-[13px] font-medium tabular-nums">
                        5 papers
                      </span>
                      <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] text-[13px] font-medium tabular-nums">
                        Average 75.8%
                      </span>
                      <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] text-[13px] font-medium tabular-nums">
                        Avg difficulty ×1.14
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-line)] p-5 sm:p-6 flex flex-col gap-4">
                    <span className="text-[13px] text-[var(--color-muted)]">What to do next</span>
                    <p className="text-[17px] font-medium leading-[1.5] text-[var(--color-fg)]">
                      Write out every step in A-Math proofs and calculus before doing more topical worksheets.
                    </p>
                    <ul className="flex flex-col gap-2.5 text-[15px]">
                      <li className="flex items-start sm:items-center gap-2.5">
                        <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px] shrink-0">
                          K341
                        </span>
                        <span>Trigonometric Functions, Identities and Equations</span>
                      </li>
                      <li className="flex items-start sm:items-center gap-2.5">
                        <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px] shrink-0">
                          K341
                        </span>
                        <span>Differentiation and Integration</span>
                      </li>
                      <li className="flex items-start sm:items-center gap-2.5">
                        <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px] shrink-0">
                          K310
                        </span>
                        <span>Vectors in Two Dimensions</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {previewTab === 'marking' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] font-mono text-[13px]">
                        K341 · Paper 2
                      </span>
                      <span className="text-[17px] font-medium text-[var(--color-fg)]">
                        ACS(I) Prelim 2025 A-Math Paper 2
                      </span>
                    </div>
                    <span className="text-[28px] font-semibold tracking-[-0.02em] tabular-nums text-[var(--color-fg)]">
                      66 / 90{' '}
                      <span className="text-[17px] font-normal text-[var(--color-muted)]">
                        73.3%
                      </span>
                    </span>
                  </div>

                  <ul className="divide-y divide-[var(--color-line)]">
                    {[
                      {
                        label: 'Q1 · Quadratic Functions',
                        reason: 'Discriminant condition stated and solved correctly.',
                        score: '5 / 5',
                        tone: 'full' as const,
                      },
                      {
                        label: 'Q4(b) · Trigonometric Identities',
                        reason: 'Worked on both sides at once. A "show that" proof must start from one side.',
                        score: '0 / 4',
                        tone: 'zero' as const,
                      },
                      {
                        label: 'Q7(a) · Differentiation',
                        reason: 'Stationary point found. Its nature was not determined.',
                        score: '2 / 5',
                        tone: 'partial' as const,
                      },
                      {
                        label: 'Q8 · Coordinate Geometry',
                        reason: 'Gradient, midpoint and equation all correct.',
                        score: '6 / 6',
                        tone: 'full' as const,
                      },
                    ].map((row) => (
                      <li
                        key={row.label}
                        className="py-3.5 first:pt-1 last:pb-0 flex items-start justify-between gap-4"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-[15px] font-medium text-[var(--color-fg)]">
                            {row.label}
                          </span>
                          <span className="text-[13px] text-[var(--color-muted)]">
                            {row.reason}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center h-7 px-3 rounded-full text-[13px] font-medium tabular-nums shrink-0 ${
                            row.tone === 'full'
                              ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                              : row.tone === 'partial'
                                ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
                                : 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
                          }`}
                        >
                          {row.score}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {previewTab === 'syllabus' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center h-9 px-3.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[13px] text-[var(--color-fg)]">
                      All
                    </span>
                    <span className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[13px] text-[var(--color-fg)]">
                      <span className="font-mono text-[var(--color-muted)]">K310</span>
                      <span>E-Math</span>
                    </span>
                    <span className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] text-[13px] font-medium">
                      <span className="font-mono opacity-80">K341</span>
                      <span>A-Math</span>
                    </span>
                  </div>

                  <ul className="divide-y divide-[var(--color-line)]">
                    {[
                      { name: 'Quadratic Functions', focus: false },
                      { name: 'Polynomials and Partial Fractions', focus: true },
                      { name: 'Trigonometric Functions, Identities and Equations', focus: true },
                      { name: 'Coordinate Geometry in Two Dimensions', focus: false },
                    ].map((ch) => (
                      <li
                        key={ch.name}
                        className="min-h-[48px] py-2 flex items-center justify-between gap-3"
                      >
                        <span className="text-[15px] text-[var(--color-fg)]">{ch.name}</span>
                        {ch.focus && (
                          <span className="inline-flex items-center h-7 px-3 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] text-[13px] font-medium shrink-0">
                            Needs focus
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* How it works band */}
        <section className="bg-[var(--color-surface)] py-20 sm:py-24">
          <div className="max-w-[1120px] mx-auto px-5 sm:px-8 flex flex-col gap-12">
            <h2 className="text-[28px] font-semibold leading-[1.25] tracking-[-0.02em] text-center">
              How it works
            </h2>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
              <li className="flex flex-col gap-3">
                <span
                  className="w-11 h-11 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)] inline-flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Upload className="w-5 h-5" strokeWidth={1.5} />
                </span>
                <h3 className="text-[17px] font-semibold leading-[1.4]">
                  <span className="text-[var(--color-muted)] font-normal mr-1.5">1.</span>
                  Upload your paper
                </h3>
                <p className="text-[15px] text-[var(--color-muted)] leading-[1.55]">
                  A scan of your handwritten working or an iPad export. One PDF per paper.
                </p>
              </li>

              <li className="flex flex-col gap-3">
                <span
                  className="w-11 h-11 rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] inline-flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Check className="w-5 h-5" strokeWidth={1.5} />
                </span>
                <h3 className="text-[17px] font-semibold leading-[1.4]">
                  <span className="text-[var(--color-muted)] font-normal mr-1.5">2.</span>
                  Get strict marking
                </h3>
                <p className="text-[15px] text-[var(--color-muted)] leading-[1.55]">
                  Method and accuracy marks awarded the SEAB way, with a reason for every mark lost.
                </p>
              </li>

              <li className="flex flex-col gap-3">
                <span
                  className="w-11 h-11 rounded-full bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] inline-flex items-center justify-center"
                  aria-hidden="true"
                >
                  <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
                </span>
                <h3 className="text-[17px] font-semibold leading-[1.4]">
                  <span className="text-[var(--color-muted)] font-normal mr-1.5">3.</span>
                  See what to practise next
                </h3>
                <p className="text-[15px] text-[var(--color-muted)] leading-[1.55]">
                  Your papers combine into one readiness score and a short list of chapters to work on.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* Built for SEC Mathematics */}
        <section className="py-20 sm:py-24">
          <div className="max-w-[1120px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="text-center flex flex-col gap-2">
              <h2 className="text-[28px] font-semibold leading-[1.25] tracking-[-0.02em]">
                Built for SEC Mathematics
              </h2>
              <p className="text-[15px] text-[var(--color-muted)]">
                Two subjects, marked to the 2027 SEC (G3) syllabuses.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-[16px] p-7 bg-[var(--color-sand-soft)] flex flex-col items-start gap-3">
                <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-surface)] text-[var(--color-sand-ink)] font-mono text-[13px]">
                  K310
                </span>
                <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                  E-Math{' '}
                  <span className="font-normal text-[var(--color-muted)]">· Mathematics</span>
                </h3>
                <ul className="flex flex-col gap-2 text-[15px] text-[var(--color-fg)] mt-1">
                  {['Number and algebra', 'Geometry and measurement', 'Statistics and probability'].map(
                    (strand) => (
                      <li key={strand} className="flex items-center gap-2.5">
                        <span
                          className="w-2 h-2 rounded-full bg-[var(--color-sand)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{strand}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="rounded-[16px] p-7 bg-[var(--color-accent-soft)] flex flex-col items-start gap-3">
                <span className="inline-flex items-center h-6 px-2 rounded-[6px] bg-[var(--color-surface)] text-[var(--color-sand-ink)] font-mono text-[13px]">
                  K341
                </span>
                <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                  A-Math{' '}
                  <span className="font-normal text-[var(--color-muted)]">
                    · Additional Mathematics
                  </span>
                </h3>
                <ul className="flex flex-col gap-2 text-[15px] text-[var(--color-fg)] mt-1">
                  {['Algebra', 'Geometry and trigonometry', 'Calculus'].map((strand) => (
                    <li key={strand} className="flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--color-accent)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{strand}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full pt-4 pb-16">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="flex flex-col gap-2.5">
            <TxtPrepareLogo size="sm" />
            <p className="text-[13px] text-[var(--color-muted)]">
              For Sec 4 students taking the 2027 SEC. Not affiliated with SEAB.
            </p>
          </div>

          <div className="flex items-center gap-5 text-[13px] text-[var(--color-muted)]">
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
            <span>© 2026 txtPrepare</span>
          </div>
        </div>
      </footer>

      {/* Privacy / Terms Info Dialog */}
      {legalModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          <div
            className="fixed inset-0 bg-[var(--color-scrim)] tp-animate-fade"
            onClick={() => setLegalModal(null)}
          />
          <div className="relative z-10 max-w-md w-full rounded-[12px] bg-[var(--color-surface)] tp-shadow-soft p-6 sm:p-7 space-y-4 tp-animate-fade">
            <div className="flex items-center justify-between gap-4">
              <h2 id="legal-modal-title" className="text-[20px] font-semibold tracking-[-0.01em]">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close dialog"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--color-muted)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <p className="text-[15px] text-[var(--color-muted)] leading-relaxed">
              {legalModal === 'privacy'
                ? 'Your uploaded E-Math and A-Math papers are used only to mark your working and calculate your personal readiness score. Only you can access your logged papers, and you can delete any paper at any time.'
                : 'txtPrepare is a study companion for Sec 4 students preparing for the 2027 Singapore–Cambridge SEC K310 and K341 syllabuses. Marking guidance is provided for revision and is not affiliated with or endorsed by SEAB.'}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="h-9 px-4 rounded-full bg-[var(--color-fg)] text-[var(--color-on-fg)] text-[13px] font-medium hover:opacity-85 transition-opacity cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

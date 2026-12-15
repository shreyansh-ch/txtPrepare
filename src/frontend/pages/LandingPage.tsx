import React, { useState } from 'react';
import { ArrowRight, FileText, Moon, Sun } from 'lucide-react';
import { TxtPrepareLogo } from '../components/TxtPrepareLogo';

interface LandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGetStarted: (mode: 'signup' | 'signin') => void;
}

type PreviewTab = 'overall' | 'specialized';

const LANDING_VISUAL_SRC = '/src/assets/images/math_study_desk_1797309665070.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  isDark,
  onToggleTheme,
  onGetStarted,
}) => {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('overall');
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex flex-col">
      {/* 3-Zone Landing Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC]/95 dark:bg-[#060D1A]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] rounded-sm"
            aria-label="txtPrepare Home"
          >
            <TxtPrepareLogo size="sm" />
          </a>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#334E73] dark:text-slate-300"
          >
            <a
              href="#preview"
              className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Live Preview
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#subjects"
              className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              E Maths &amp; A Maths
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-8 h-8 inline-flex items-center justify-center border border-[#DCE3EE] dark:border-[#1B2C4A] text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onGetStarted('signin')}
              className="hidden sm:inline-flex items-center px-3 h-8 text-xs font-medium text-[#334E73] dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onGetStarted('signup')}
              className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-semibold bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A] hover:bg-[#132B4D] dark:hover:bg-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Create Free Account</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* HERO SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 lg:pt-2">
              <div className="inline-flex items-center gap-2.5 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#334E73] dark:text-[#FACC15] mb-5">
                <span className="w-5 h-[3px] bg-[#FACC15] shrink-0" aria-hidden="true" />
                <span>Built Exclusively for E Maths &amp; A Maths</span>
              </div>

              <h1
                className="text-4xl sm:text-[44px] font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-[1.1] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Strict AI grading &amp; mistake analytics for your math papers.
              </h1>

              <p className="text-base text-[#3D5575] dark:text-slate-300 leading-relaxed mb-8">
                Upload completed handwritten or iPad-annotated <strong className="font-semibold text-[#0B1F3A] dark:text-white">E Maths</strong> and <strong className="font-semibold text-[#0B1F3A] dark:text-white">A Maths</strong> PDFs. txtPrepare reads every line of working, grades strictly out of full marks, categorizes why each mistake happened, and remembers your recurring weaknesses across papers.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={() => onGetStarted('signup')}
                  className="inline-flex items-center gap-2 px-5 h-11 text-sm font-semibold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] border border-[#EAB308] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onGetStarted('signin')}
                  className="inline-flex items-center px-4 h-11 text-sm font-medium border border-[#CBD5E4] dark:border-[#243B61] text-[#0B1F3A] dark:text-slate-200 hover:border-[#0B1F3A] dark:hover:border-[#FACC15] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
              </div>

              <div className="pt-6 border-t border-[#DCE3EE] dark:border-[#1B2C4A] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#4B6382] dark:text-slate-400">
                <span>E Maths (Elementary Mathematics)</span>
                <span aria-hidden="true">·</span>
                <span>A Maths (Additional Mathematics)</span>
              </div>
            </div>

            {/* Right Column: Live Interactive Product Preview */}
            <div id="preview" className="lg:col-span-7">
              <div className="border border-[#0B1F3A]/15 dark:border-[#243B61] bg-white dark:bg-[#0B1628] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#0B1F3A] text-white flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                    <span className="text-[#FACC15] font-semibold">LIVE PREVIEW</span>
                    <span aria-hidden="true">/</span>
                    <span>txtprepare.app</span>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Live application views"
                    className="flex items-center gap-1"
                  >
                    {(
                      [
                        { id: 'overall', label: 'Overall Performance' },
                        { id: 'specialized', label: 'Paper Breakdown' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={previewTab === item.id}
                        onClick={() => setPreviewTab(item.id)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          previewTab === item.id
                            ? 'bg-[#FACC15] text-[#0B1F3A] font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 sm:p-6 min-h-[390px] flex flex-col justify-between bg-[#F7F9FC] dark:bg-[#081223]">
                  {previewTab === 'overall' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                        <div>
                          <p className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-1">
                            Welcome back, Mei Ling
                          </p>
                          <p className="text-[11px] text-[#5B7290] dark:text-slate-400">
                            Combined E Maths &amp; A Maths Readiness Score
                          </p>
                          <div className="mt-1 flex items-baseline gap-3">
                            <span className="text-5xl font-bold tracking-tight tabular-nums text-[#0B1F3A] dark:text-white">
                              81.4%
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 bg-[#FEF9C3] dark:bg-[#FACC15]/15 text-[#713F12] dark:text-[#FACC15] border border-[#EAB308]/60 dark:border-[#FACC15]/30">
                              A2 Strong Track
                            </span>
                          </div>
                        </div>

                        <div className="text-right font-mono text-[11px] tabular-nums space-y-1 text-[#4B6382] dark:text-slate-400">
                          <div>
                            Papers logged <strong className="text-[#0B1F3A] dark:text-white">4</strong>
                          </div>
                          <div>
                            Mark trend <strong className="text-emerald-700 dark:text-emerald-400">+7.8%</strong>
                          </div>
                          <div>
                            Accuracy <strong className="text-[#0B1F3A] dark:text-white">82.6%</strong>
                          </div>
                        </div>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-4">
                        <div className="text-[11px] font-semibold text-[#334E73] dark:text-[#FACC15] mb-1.5">
                          All-Around Total Feedback
                        </div>
                        <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white leading-snug mb-2">
                          Eliminate recurring Trigonometry domain misses and Differentiation sign slips in A Maths, plus Vectors area-ratio errors in E Maths.
                        </p>
                        <p className="text-xs text-[#4B6382] dark:text-slate-400 leading-relaxed">
                          Longitudinal memory shows E Maths arithmetic slips dropped to zero, while bracketed sign expansion in Differentiation remains the highest-ROI fix.
                        </p>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] text-xs">
                        {[
                          { title: 'ACS(I) Prelim 2025 A Maths Paper 1', subject: 'A Maths', marks: '73 / 90', pct: '81.1%' },
                          { title: 'O-Level E Maths Paper 2 2025', subject: 'E Maths', marks: '79 / 90', pct: '87.8%' },
                          { title: 'RI Prelim 2025 A Maths Paper 2', subject: 'A Maths', marks: '65 / 90', pct: '72.2%' },
                        ].map((row) => (
                          <div key={row.title} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="font-medium text-[#0B1F3A] dark:text-slate-100 truncate">
                              {row.title}
                            </span>
                            <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                              <span className="text-[11px] text-[#334E73] dark:text-[#FACC15]">{row.subject}</span>
                              <span className="text-[#4B6382] dark:text-slate-400 hidden sm:inline">{row.marks}</span>
                              <span className="font-semibold text-[#0B1F3A] dark:text-white">{row.pct}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewTab === 'specialized' && (
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                        <div>
                          <div className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                            ACS(I) Prelim 2025 A Maths Paper 1
                          </div>
                          <div className="text-xs text-[#4B6382] dark:text-slate-400 mt-0.5">
                            Specialized Question-by-Question Mistake Diagnosis &amp; Longitudinal Memory
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 bg-[#0B1F3A] text-[#FACC15]">
                          73 / 90 (81.1%)
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {[
                          {
                            q: 'Q7(b)',
                            chapter: 'Differentiation',
                            type: 'Algebraic Slip',
                            marks: '3 / 7',
                            why: 'Expanded -(2x-1)(2x) as -4x² - 2x instead of -4x² + 2x — same sign-distribution slip seen in your prior RI Prelim script.',
                          },
                          {
                            q: 'Q9(c)',
                            chapter: 'Trigonometry',
                            type: 'Conceptual Error',
                            marks: '2 / 8',
                            why: 'Solved 2x - 33.7° within [0°, 360°] without transforming the domain to [-33.7°, 686.3°], dropping two principal solutions.',
                          },
                          {
                            q: 'Q10(a)',
                            chapter: 'Logarithms & Surds',
                            type: 'Incomplete Working',
                            marks: '4 / 6',
                            why: 'Boxed both x = 8 and x = -2 without rejecting the invalid negative logarithm argument (x > 0 required).',
                          },
                        ].map((item) => (
                          <div
                            key={item.q}
                            className="p-3.5 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white">
                                <span className="font-mono text-[#854D0E] dark:text-[#FACC15] mr-1.5">
                                  {item.q}
                                </span>
                                {item.chapter}
                                <span className="text-[#5B7290] dark:text-slate-400 font-normal">
                                  {' '}· {item.type}
                                </span>
                              </span>
                              <span className="font-mono text-xs font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                                {item.marks}
                              </span>
                            </div>
                            <p className="text-xs text-[#4B6382] dark:text-slate-400 leading-relaxed">
                              {item.why}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 pt-3 border-t border-[#DCE3EE] dark:border-[#1B2C4A] flex items-center justify-between text-xs">
                    <span className="text-[#5B7290] dark:text-slate-400">
                      Interactive sample from a student&apos;s E Maths &amp; A Maths log
                    </span>
                    <button
                      type="button"
                      onClick={() => onGetStarted('signup')}
                      className="font-semibold text-[#0B1F3A] dark:text-[#FACC15] hover:underline cursor-pointer"
                    >
                      Grade your own PDFs →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS & EDITORIAL VISUAL SHOWCASE */}
        <section
          id="how-it-works"
          className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#854D0E] dark:text-[#FACC15] mb-2">
                Handwriting OCR + Longitudinal Mistake Memory
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Every step you write is read, marked, and remembered on your next paper.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full bg-[#0B1F3A] overflow-hidden">
                  {!imgFailed ? (
                    <img
                      src={LANDING_VISUAL_SRC}
                      alt="Handwritten calculus and trigonometry workings on a tablet alongside a navy mathematics notebook"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                      <FileText className="w-8 h-8 text-[#FACC15] mb-3" aria-hidden="true" />
                      <p className="text-sm font-semibold">Handwritten E Maths &amp; A Maths OCR</p>
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                      01. Upload any completed E Maths or A Maths PDF
                    </h3>
                    <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                      Tag your script as E Maths or A Maths and drop the raw scanned PDF or GoodNotes export. Multimodal OCR reads both printed questions and handwritten algebra step by step, awarding exact method and accuracy marks.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="flex-1 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                      02. Categorize why &amp; how every mistake happened
                    </h3>
                    <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed mb-5">
                      Each lost mark is tagged by chapter and exact mistake type—so you immediately distinguish conceptual gaps from algebraic slips, careless calculation errors, or incomplete working.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-4 border-t border-[#DCE3EE] dark:border-[#1B2C4A] font-mono text-xs text-[#334E73] dark:text-slate-300">
                    <span>Conceptual Error</span>
                    <span>Algebraic Slip</span>
                    <span>Careless Calculation</span>
                    <span>Misread Question</span>
                  </div>
                </div>

                <div className="flex-1 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] p-6">
                  <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                    03. Longitudinal memory across every logged paper
                  </h3>
                  <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                    Every graded paper updates your persistent weakness profile. When you upload your next script, the AI checks whether recurring sign errors or topic gaps are improving or still costing marks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TWO DEDICATED SUBJECTS */}
        <section
          id="subjects"
          className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#060D1A]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#0B1F3A] dark:text-white">
                  Built strictly for two mathematics tracks
                </h2>
                <p className="text-sm text-[#4B6382] dark:text-slate-400 mt-1">
                  Zero clutter from other subjects—filter your readiness score and history by E Maths, A Maths, or Combined.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]">
                <div className="font-mono text-xs font-semibold text-[#854D0E] dark:text-[#FACC15] mb-2">
                  ELEMENTARY MATHEMATICS
                </div>
                <div className="text-lg font-bold text-[#0B1F3A] dark:text-white mb-2">
                  E Maths
                </div>
                <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                  Full paper grading covering Algebra, Functions &amp; Graphs, Vectors, Mensuration, Circle Properties, Trigonometry, Matrices, Probability, Statistics, and 3 s.f. / 1 d.p. accuracy rules.
                </p>
              </div>

              <div className="p-6 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]">
                <div className="font-mono text-xs font-semibold text-[#854D0E] dark:text-[#FACC15] mb-2">
                  ADDITIONAL MATHEMATICS
                </div>
                <div className="text-lg font-bold text-[#0B1F3A] dark:text-white mb-2">
                  A Maths
                </div>
                <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed">
                  Strict step-by-step auditing for Quadratics, Surds &amp; Logarithms, Polynomials, Binomial Theorem, Trigonometric Identities &amp; R-Formula, Differentiation, Integration, and Kinematics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CLOSING NAVY & YELLOW CTA BAND */}
        <section className="bg-[#0B1F3A] dark:bg-[#091830] text-white border-t border-[#1B2C4A]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                Turn every completed math paper into a sharper readiness score.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Create your free account in seconds, upload your first E Maths or A Maths PDF, and uncover the exact mistake habits holding back your grade.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onGetStarted('signup')}
                className="inline-flex items-center gap-2 px-6 h-12 text-sm font-bold bg-[#FACC15] text-[#0B1F3A] hover:bg-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onGetStarted('signin')}
                className="inline-flex items-center px-5 h-12 text-sm font-medium border border-white/25 text-white hover:border-[#FACC15] hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#060D1A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5B7290] dark:text-slate-400">
          <TxtPrepareLogo size="sm" />
          <span>E Maths &amp; A Maths AI Exam Grader &amp; Readiness Analytics</span>
        </div>
      </footer>
    </div>
  );
};

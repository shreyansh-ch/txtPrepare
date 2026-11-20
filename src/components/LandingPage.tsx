import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, Moon, Sun } from 'lucide-react';
import { TxtPrepareLogo } from './TxtPrepareLogo';

interface LandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGetStarted: (mode: 'signup' | 'signin') => void;
}

type PreviewTab = 'dashboard' | 'grading' | 'syllabus';

const LANDING_VISUAL_SRC = '/src/assets/images/landing_study_desk_1795180040456.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  isDark,
  onToggleTheme,
  onGetStarted,
}) => {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('dashboard');
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex flex-col">
      {/* Thin 3-zone Landing Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC]/95 dark:bg-[#060D1A]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15] rounded-sm"
            aria-label="txtPrepare Home"
          >
            <TxtPrepareLogo size="sm" />
          </a>

          <nav aria-label="Landing sections" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#334E73] dark:text-slate-300">
            <a href="#preview" className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0">
              Live Preview
            </a>
            <a href="#how-it-works" className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#subjects" className="hover:text-[#0B1F3A] dark:hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0">
              5 STEM Syllabuses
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
                <span>Singapore O-Level &amp; 2027 SEC (G3)</span>
              </div>

              <h1
                className="text-4xl sm:text-[44px] font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-[1.1] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Know your true O-Level &amp; 2027 SEC readiness before exam day.
              </h1>

              <p className="text-base text-[#3D5575] dark:text-slate-300 leading-relaxed mb-8">
                Upload handwritten or iPad-annotated Singapore practice papers. <strong className="font-semibold text-[#0B1F3A] dark:text-white">txtPrepare</strong> grades every script under uncompromising SEAB Chief Examiner standards, weights top-school prelim difficulty accurately, and tells you exactly which chapters to drill next.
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
                <span>E-Math 4052</span>
                <span aria-hidden="true">·</span>
                <span>A-Math 4049</span>
                <span aria-hidden="true">·</span>
                <span>Pure Physics 6091</span>
                <span aria-hidden="true">·</span>
                <span>Pure Chemistry 6092</span>
                <span aria-hidden="true">·</span>
                <span>Pure Biology 6093</span>
              </div>
            </div>

            {/* Right Column: Live Interactive Product Screenshot Showcase */}
            <div id="preview" className="lg:col-span-7">
              <div className="border border-[#0B1F3A]/15 dark:border-[#243B61] bg-white dark:bg-[#0B1628] overflow-hidden">
                {/* Interactive Preview Window Bar */}
                <div className="px-4 py-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#0B1F3A] text-white flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                    <span className="text-[#FACC15] font-semibold">LIVE PREVIEW</span>
                    <span aria-hidden="true">/</span>
                    <span>txtprepare.app</span>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Live application screenshots"
                    className="flex items-center gap-1"
                  >
                    {(
                      [
                        { id: 'dashboard', label: 'Dashboard' },
                        { id: 'grading', label: 'Strict Breakdown' },
                        { id: 'syllabus', label: 'Syllabus Focus' },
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

                {/* Live Interactive Preview Body */}
                <div className="p-5 sm:p-6 min-h-[390px] flex flex-col justify-between bg-[#F7F9FC] dark:bg-[#081223]">
                  {previewTab === 'dashboard' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                        <div>
                          <p className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-1">
                            Welcome back, Mei Ling
                          </p>
                          <p className="text-[11px] text-[#5B7290] dark:text-slate-400">
                            O-Level &amp; 2027 SEC (G3) Exam Readiness
                          </p>
                          <div className="mt-1 flex items-baseline gap-3">
                            <span className="text-5xl font-bold tracking-tight tabular-nums text-[#0B1F3A] dark:text-white">
                              84.1%
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 bg-[#FEF9C3] dark:bg-[#FACC15]/15 text-[#854D0E] dark:text-[#FACC15] border border-[#FDE047] dark:border-[#FACC15]/30">
                              A1 Distinction Track
                            </span>
                          </div>
                        </div>

                        <div className="text-right font-mono text-[11px] tabular-nums space-y-1 text-[#4B6382] dark:text-slate-400">
                          <div>
                            Papers logged <strong className="text-[#0B1F3A] dark:text-white">5</strong>
                          </div>
                          <div>
                            Avg weight <strong className="text-[#0B1F3A] dark:text-white">×1.14</strong>
                          </div>
                          <div>
                            Confidence <strong className="text-[#0B1F3A] dark:text-white">97%</strong>
                          </div>
                        </div>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-4">
                        <div className="text-[11px] font-semibold text-[#334E73] dark:text-[#FACC15] mb-1.5">
                          AI Tactical Prescription
                        </div>
                        <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white leading-snug mb-2">
                          Lock down SEAB keyword precision in Physics &amp; Chemistry Paper 2 before adding more topical worksheets.
                        </p>
                        <p className="text-xs text-[#4B6382] dark:text-slate-400 leading-relaxed">
                          Prioritize 2 full timed Paper 2 top-school prelims this week (6092 &amp; 6091). Calculation accuracy already tracks at A1; your largest score jump is Section B causal phrasing.
                        </p>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] text-xs">
                        {[
                          { title: 'ACS(I) Prelim 2025 Pure Physics Paper 2', weight: '×1.20', marks: '59 / 80', pct: '73.8%' },
                          { title: 'Raffles Institution Prelim 2025 A-Math Paper 1', weight: '×1.20', marks: '68 / 90', pct: '75.6%' },
                          { title: 'O-Level E-Math Paper 2 2024', weight: '×1.10', marks: '78 / 90', pct: '86.7%' },
                        ].map((row) => (
                          <div key={row.title} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="font-medium text-[#0B1F3A] dark:text-slate-100 truncate">
                              {row.title}
                            </span>
                            <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                              <span className="text-[11px] text-[#854D0E] dark:text-[#FACC15]">{row.weight}</span>
                              <span className="text-[#4B6382] dark:text-slate-400 hidden sm:inline">{row.marks}</span>
                              <span className="font-semibold text-[#0B1F3A] dark:text-white">{row.pct}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewTab === 'grading' && (
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                        <div>
                          <div className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                            ACS(I) Prelim 2025 Pure Physics Paper 2
                          </div>
                          <div className="text-xs text-[#4B6382] dark:text-slate-400 mt-0.5">
                            Question-by-Question SEAB Chief Examiner Breakdown
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 bg-[#0B1F3A] text-[#FACC15]">
                          59 / 80 (73.8%)
                        </span>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A]">
                        <div className="p-3.5">
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="font-mono text-xs font-semibold text-[#0B1F3A] dark:text-white">
                              Q3(b) · Thermal Properties of Matter
                            </span>
                            <span className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                              Zero credit · 0 / 3
                            </span>
                          </div>
                          <p className="text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed">
                            Awarded 0/3: Wrote &ldquo;heat is used to melt the ice so temperature stays constant.&rdquo; Missing mandatory SEAB causal chain: thermal energy is absorbed to overcome intermolecular forces of attraction, increasing internal PE while average microscopic KE stays constant.
                          </p>
                        </div>

                        <div className="p-3.5">
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="font-mono text-xs font-semibold text-[#0B1F3A] dark:text-white">
                              Q9(c) · Electromagnetic Induction
                            </span>
                            <span className="font-mono text-xs font-semibold text-amber-700 dark:text-[#FACC15] tabular-nums">
                              Partial deduction · 1 / 5
                            </span>
                          </div>
                          <p className="text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed">
                            Identified Lenz&rsquo;s Law opposing polarity (+1) but omitted &ldquo;rate of change of magnetic flux linkage&rdquo; for Faraday&rsquo;s Law and slip-ring alternating current reversal.
                          </p>
                        </div>

                        <div className="p-3.5">
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="font-mono text-xs font-semibold text-[#0B1F3A] dark:text-white">
                              Q6(a)–(b) · D.C. Circuits
                            </span>
                            <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              Full credit · 8 / 8
                            </span>
                          </div>
                          <p className="text-xs text-[#3D5575] dark:text-slate-300 leading-relaxed">
                            Accurate potential divider calculation rounded cleanly to 3 s.f. with explicit thermistor resistance-temperature link.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === 'syllabus' && (
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
                        <div>
                          <div className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                            Pure Physics · 6091 / K323
                          </div>
                          <div className="text-xs text-[#4B6382] dark:text-slate-400 mt-0.5">
                            Weak chapters from marked papers auto-highlight across your syllabus
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#854D0E] dark:text-[#FACC15]">
                          2 chapters need focus
                        </span>
                      </div>

                      <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] text-xs">
                        <div className="px-3.5 py-2.5 flex items-center justify-between">
                          <span><span className="font-mono text-slate-400 mr-2.5">08</span>Thermal Processes</span>
                          <span className="text-emerald-700 dark:text-emerald-400">On track</span>
                        </div>
                        <div className="px-3.5 py-2.5 flex items-center justify-between bg-[#FEF9C3]/40 dark:bg-[#FACC15]/5">
                          <span className="font-semibold text-[#0B1F3A] dark:text-white">
                            <span className="font-mono text-[#854D0E] dark:text-[#FACC15] mr-2.5">09</span>
                            Thermal Properties of Matter
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#FACC15] text-[#0B1F3A]">
                            Needs Focus
                          </span>
                        </div>
                        <div className="px-3.5 py-2.5 flex items-center justify-between">
                          <span><span className="font-mono text-slate-400 mr-2.5">14</span>Current of Electricity &amp; D.C. Circuits</span>
                          <span className="text-emerald-700 dark:text-emerald-400">On track</span>
                        </div>
                        <div className="px-3.5 py-3 bg-[#FEF9C3]/40 dark:bg-[#FACC15]/5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#0B1F3A] dark:text-white">
                              <span className="font-mono text-[#854D0E] dark:text-[#FACC15] mr-2.5">17</span>
                              Electromagnetic Induction
                            </span>
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#FACC15] text-[#0B1F3A]">
                              Needs Focus
                            </span>
                          </div>
                          <div className="pl-6 font-mono text-[11px] text-[#334E73] dark:text-slate-300">
                            V_s / V_p = N_s / N_p = I_p / I_s (ideal) · P_loss = I²R
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 pt-3 border-t border-[#DCE3EE] dark:border-[#1B2C4A] flex items-center justify-between text-xs text-[#4B6382] dark:text-slate-400">
                    <span>Interactive sample from a Secondary 4 student log</span>
                    <button
                      type="button"
                      onClick={() => onGetStarted('signup')}
                      className="font-semibold text-[#0B1F3A] dark:text-[#FACC15] hover:underline cursor-pointer"
                    >
                      Try with your own PDFs →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS + VISUAL SHOWCASE (Asymmetric Editorial Bento) */}
        <section
          id="how-it-works"
          className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#854D0E] dark:text-[#FACC15] mb-2">
                Built for Singapore O-Level &amp; 2027 SEC (G3)
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white leading-tight">
                Stop guessing if a 72% top-school prelim means an A1 at O-Levels.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Visual Photo Card (7 cols) */}
              <div className="lg:col-span-7 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1F3A]">
                  {!imgFailed ? (
                    <img
                      src={LANDING_VISUAL_SRC}
                      alt="Student iPad with annotated physics workings beside a navy hardcover notebook and yellow bookmark"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                      <BookOpen className="w-8 h-8 text-[#FACC15] mb-3" />
                      <p className="text-sm font-semibold">Handwritten &amp; iPad-Annotated PDFs</p>
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                      01. Drop your raw handwritten or GoodNotes PDF
                    </h3>
                    <p className="text-sm text-[#3D5575] dark:text-slate-300 leading-relaxed">
                      No re-typing answers. Upload full scanned papers or iPad exports, add optional scope notes like &ldquo;Mark Paper 2 only, skipped Q11,&rdquo; and receive a strict SEAB Chief Examiner mark-by-mark audit.
                    </p>
                  </div>
                </div>
              </div>

              {/* Stacked Proof Cards (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="flex-1 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] p-6">
                  <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                    02. Difficulty-weighted readiness math
                  </h3>
                  <p className="text-sm text-[#3D5575] dark:text-slate-300 leading-relaxed mb-4">
                    A 74% on an ACS(I) or Raffles prelim carries more weight than a topical worksheet. Readiness applies difficulty multipliers, recency decay, and volume confidence dampening automatically.
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums pt-3 border-t border-[#DCE3EE] dark:border-[#1B2C4A]">
                    <div className="flex justify-between pr-2">
                      <span className="text-[#4B6382] dark:text-slate-400">Top Prelim</span>
                      <span className="font-semibold text-[#0B1F3A] dark:text-[#FACC15]">×1.20</span>
                    </div>
                    <div className="flex justify-between pl-2">
                      <span className="text-[#4B6382] dark:text-slate-400">O-Level</span>
                      <span className="font-semibold text-[#0B1F3A] dark:text-[#FACC15]">×1.10</span>
                    </div>
                    <div className="flex justify-between pr-2">
                      <span className="text-[#4B6382] dark:text-slate-400">Weighted WA</span>
                      <span className="font-semibold text-[#0B1F3A] dark:text-white">×1.00</span>
                    </div>
                    <div className="flex justify-between pl-2">
                      <span className="text-[#4B6382] dark:text-slate-400">Worksheet</span>
                      <span className="font-semibold text-[#0B1F3A] dark:text-white">×0.85</span>
                    </div>
                  </div>
                </div>

                <div className="flex-1 border border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#081223] p-6">
                  <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mb-2">
                    03. Zero-fluff tactical directives
                  </h3>
                  <p className="text-sm text-[#3D5575] dark:text-slate-300 leading-relaxed">
                    After every script, txtPrepare synthesizes your entire history into one crisp directive: what paper tier to attempt next, which exact STEM chapters are bleeding marks, and which careless habits to cut.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 CORE SYLLABUSES OVERVIEW */}
        <section
          id="subjects"
          className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#060D1A]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0B1F3A] dark:text-white">
                  Full coverage across all 5 core STEM syllabuses
                </h2>
                <p className="mt-1 text-sm text-[#4B6382] dark:text-slate-400">
                  Every chapter mapped with formulas, SEAB marking keywords, and automatic weak-spot flags.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#DCE3EE] dark:border-[#1B2C4A] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE3EE] dark:divide-[#1B2C4A] bg-white dark:bg-[#0B1628]">
              {[
                { name: 'E-Math', codes: '4052 · K310', focus: '3 s.f. accuracy, Circle reasons, PRWC & Vectors' },
                { name: 'A-Math', codes: '4049 · K341', focus: 'Calculus proofs, R-formula domains & Linear Law' },
                { name: 'Pure Physics', codes: '6091 · K323', focus: 'Faraday/Lenz phrasing, Thermal PE/KE & Circuits' },
                { name: 'Pure Chemistry', codes: '6092 · K324', focus: 'Intermolecular vs. covalent, QA & Electrolysis' },
                { name: 'Pure Biology', codes: '6093 · K325', focus: 'Water potential osmosis, Enzymes & Homeostasis' },
              ].map((s) => (
                <div key={s.name} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#854D0E] dark:text-[#FACC15] mb-1">
                      {s.codes}
                    </div>
                    <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-2">
                      {s.name}
                    </h3>
                    <p className="text-xs text-[#4B6382] dark:text-slate-400 leading-relaxed">
                      {s.focus}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0B1F3A] dark:text-slate-300">
                    <Check className="w-3.5 h-3.5 text-[#CA8A04] dark:text-[#FACC15]" aria-hidden="true" />
                    <span>2027 SEC G3 aligned</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* NAVY BLUE & YELLOW CONVERSION BAND */}
        <section className="bg-[#0B1F3A] text-white border-t border-[#1B2C4A]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="mb-5">
                <TxtPrepareLogo size="md" inverted />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight mb-3">
                Ready to see where you truly stand?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Create your free txtPrepare account in seconds, upload your next completed practice paper PDF, and get your first difficulty-weighted readiness score.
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
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#DCE3EE] dark:border-[#1B2C4A] bg-[#F7F9FC] dark:bg-[#060D1A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4B6382] dark:text-slate-400">
          <TxtPrepareLogo size="sm" />
          <span>Singapore O-Level &amp; 2027 SEC (G3) Exam Readiness Platform</span>
        </div>
      </footer>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, SmoothCollapse, SPRING_SNAPPY } from '../components/motionPresets';
import {
  getFocusChapterNames,
  matchCanonicalChapter,
  SEC_SYLLABUS,
  type Paper,
  type SubjectCode,
  type SyllabusChapter,
  type WeakChapterStat,
} from '../../backend';

interface MaterialPageProps {
  papers: Paper[];
  weakChapters?: ReadonlyArray<WeakChapterStat>;
  initialChapterKey?: string | null;
  onConsumedInitialChapter?: () => void;
}

type MaterialFilter = 'all' | SubjectCode;

interface StrandSlice {
  name: string;
  dotClass: string;
  chapters: SyllabusChapter[];
}

function groupChaptersByStrand(code: SubjectCode, chapters: SyllabusChapter[]): StrandSlice[] {
  if (code === 'K310') {
    return [
      {
        name: 'Number and algebra',
        dotClass: 'bg-[#2B4570] dark:bg-[#A8D0DB]',
        chapters: chapters.slice(0, 5),
      },
      {
        name: 'Geometry and measurement',
        dotClass: 'bg-[#E49273]',
        chapters: chapters.slice(5, 11),
      },
      {
        name: 'Statistics and probability',
        dotClass: 'bg-[#A8D0DB] dark:bg-[#56648C]',
        chapters: chapters.slice(11),
      },
    ];
  }
  return [
    {
      name: 'Algebra',
      dotClass: 'bg-[#2B4570] dark:bg-[#A8D0DB]',
      chapters: chapters.slice(0, 6),
    },
    {
      name: 'Geometry and trigonometry',
      dotClass: 'bg-[#E49273]',
      chapters: chapters.slice(6, 9),
    },
    {
      name: 'Calculus',
      dotClass: 'bg-[#A8D0DB] dark:bg-[#56648C]',
      chapters: chapters.slice(9),
    },
  ];
}

export const MaterialPage: React.FC<MaterialPageProps> = ({
  papers,
  weakChapters = [],
  initialChapterKey,
  onConsumedInitialChapter,
}) => {
  const [filter, setFilter] = useState<MaterialFilter>('all');
  const [openChapters, setOpenChapters] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (initialChapterKey) {
      initial.add(initialChapterKey);
    } else {
      initial.add('K341::Trigonometric Functions, Identities and Equations');
    }
    return initial;
  });

  const openAndScrollToChapter = (chapterKey: string) => {
    setFilter('all');
    setOpenChapters((prev) => {
      const next = new Set(prev);
      next.add(chapterKey);
      return next;
    });
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`chapter-${encodeURIComponent(chapterKey)}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  useEffect(() => {
    if (!initialChapterKey) return;
    openAndScrollToChapter(initialChapterKey);
    onConsumedInitialChapter?.();
  }, [initialChapterKey, onConsumedInitialChapter]);

  const focusChapters = useMemo(
    () => getFocusChapterNames(papers, weakChapters),
    [papers, weakChapters]
  );

  // Determine chapters that appeared in marked papers with zero lost marks ("Strong")
  // and track lost marks + sample note per canonical chapter
  const { strongChapters, chapterLossInfo } = useMemo(() => {
    const strong = new Set<string>();
    const attempted = new Set<string>();
    const lossMap = new Map<string, { marksLost: number; sampleNote: string | null }>();

    for (const weak of weakChapters) {
      for (const subj of ['A Maths', 'E Maths'] as const) {
        const matched = matchCanonicalChapter(weak.chapter, subj);
        if (matched) {
          const key = `${matched.code}::${matched.name}`;
          const prev = lossMap.get(key);
          lossMap.set(key, {
            marksLost: Math.max(prev?.marksLost ?? 0, weak.marksLost),
            sampleNote: prev?.sampleNote ?? null,
          });
          break;
        }
      }
    }

    for (const paper of papers) {
      for (const q of paper.questions) {
        if (!q.chapter) continue;
        const matched = matchCanonicalChapter(q.chapter, paper.subject);
        if (!matched) continue;
        const key = `${matched.code}::${matched.name}`;
        attempted.add(key);

        const lost =
          q.marks !== null && q.max !== null && q.max > 0 ? Math.max(0, q.max - q.marks) : 0;
        if (lost > 0) {
          const prev = lossMap.get(key);
          const note =
            prev?.sampleNote ??
            (q.explanation ? `${q.q} in ${paper.title}: ${q.explanation}` : null);
          lossMap.set(key, {
            marksLost: Math.max(prev?.marksLost ?? 0, (prev?.marksLost ?? 0) + (weakChapters.length === 0 ? lost : 0)),
            sampleNote: note,
          });
        }
      }
    }

    for (const key of attempted) {
      if (!focusChapters.has(key)) {
        strong.add(key);
      }
    }

    return { strongChapters: strong, chapterLossInfo: lossMap };
  }, [papers, weakChapters, focusChapters]);

  // Build ranked focus list for the right sidebar
  const focusList = useMemo(() => {
    if (weakChapters.length > 0) {
      return weakChapters.slice(0, 6).map((w) => {
        let key: string | null = null;
        for (const subj of ['A Maths', 'E Maths'] as const) {
          const m = matchCanonicalChapter(w.chapter, subj);
          if (m) {
            key = `${m.code}::${m.name}`;
            break;
          }
        }
        return { name: w.chapter, marksLost: w.marksLost, key };
      });
    }

    const derived = new Map<string, { name: string; marksLost: number; key: string }>();
    for (const paper of papers) {
      for (const q of paper.questions) {
        if (q.marks === null || q.max === null || q.max <= q.marks || !q.chapter) continue;
        const m = matchCanonicalChapter(q.chapter, paper.subject);
        const key = m ? `${m.code}::${m.name}` : q.chapter;
        const name = m ? m.name : q.chapter;
        const prev = derived.get(key) ?? { name, marksLost: 0, key };
        prev.marksLost += q.max - q.marks;
        derived.set(key, prev);
      }
    }
    return Array.from(derived.values())
      .sort((a, b) => b.marksLost - a.marksLost)
      .slice(0, 6);
  }, [papers, weakChapters]);

  const visibleGroups = useMemo(
    () =>
      filter === 'all'
        ? SEC_SYLLABUS
        : SEC_SYLLABUS.filter((group) => group.code === filter),
    [filter]
  );

  const toggleChapter = (key: string) => {
    setOpenChapters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
      {/* Header + Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1 max-w-[520px]">
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[var(--color-fg)] leading-tight">
            Material
          </h1>
          <p className="text-[15px] text-[var(--color-muted)]">
            Every chapter in the 2027 SEC syllabuses. The tags come from your marked papers.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter syllabus subjects"
          className="inline-flex self-start p-1 rounded-[8px] bg-[var(--color-sunk)] shrink-0"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'K310', label: 'E Maths' },
              { id: 'K341', label: 'A Maths' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`relative h-[34px] px-3.5 rounded-[6px] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[var(--color-fg)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-fg)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="material-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-[6px] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(43,69,112,0.08)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Syllabus Strands */}
        <div className="lg:col-span-8 space-y-10">
          <AnimatePresence mode="popLayout" initial={false}>
            {visibleGroups.map((group) => {
              const strands = groupChaptersByStrand(group.code, group.chapters);
              const subjectTitle = group.code === 'K310' ? 'E Maths' : 'A Maths';

              return (
                <motion.section
                  key={group.code}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  aria-label={`${subjectTitle} ${group.code}`}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--color-fg)]">
                      {subjectTitle}
                    </h2>
                    <span className="px-2 py-0.5 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-surface)] text-[11.5px] font-medium text-[var(--color-muted)]">
                      {group.code}
                    </span>
                  </div>

                  <div className="space-y-5">
                    {strands.map((strand) => (
                      <div key={strand.name} className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-[2px] shrink-0 ${strand.dotClass}`}
                            aria-hidden="true"
                          />
                          <h3 className="text-[13px] font-medium text-[var(--color-muted)]">
                            {strand.name}
                          </h3>
                        </div>

                        <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] divide-y divide-[var(--color-line)] overflow-hidden">
                          {strand.chapters.map((chapter) => {
                            const key = `${group.code}::${chapter.name}`;
                            const isOpen = openChapters.has(key);
                            const needsFocus = focusChapters.has(key);
                            const isStrong = strongChapters.has(key);
                            const lossInfo = chapterLossInfo.get(key);

                            return (
                              <div key={key} id={`chapter-${encodeURIComponent(key)}`}>
                                <button
                                  type="button"
                                  onClick={() => toggleChapter(key)}
                                  aria-expanded={isOpen}
                                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--color-hover)]/45 transition-colors cursor-pointer"
                                >
                                  <span className="text-[14.5px] font-medium text-[var(--color-fg)] leading-snug">
                                    {chapter.name}
                                  </span>

                                  <span className="flex items-center gap-2.5 shrink-0">
                                    {needsFocus && (
                                      <span className="px-2.5 py-0.5 rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] text-[12px] font-medium">
                                        Needs focus
                                      </span>
                                    )}
                                    {!needsFocus && isStrong && (
                                      <span className="px-2.5 py-0.5 rounded-[8px] bg-[var(--color-well-soft)] text-[var(--color-well-ink)] text-[12px] font-medium">
                                        Strong
                                      </span>
                                    )}
                                    <motion.span
                                      animate={{ rotate: isOpen ? 180 : 0 }}
                                      transition={SPRING_SNAPPY}
                                      className="inline-flex items-center justify-center shrink-0"
                                      aria-hidden="true"
                                    >
                                      <ChevronDown
                                        className="w-4 h-4 text-[var(--color-muted)]"
                                        strokeWidth={1.7}
                                      />
                                    </motion.span>
                                  </span>
                                </button>

                                <SmoothCollapse open={isOpen}>
                                  <div className="px-5 pb-5 pt-0.5 space-y-4">
                                    <div>
                                      <p className="text-[12px] font-medium text-[var(--color-muted)] mb-2">
                                        Key ideas
                                      </p>
                                      <ul className="space-y-1.5">
                                        {chapter.concepts.map((concept) => (
                                          <li
                                            key={concept}
                                            className="flex items-start gap-2 text-[14px] text-[var(--color-fg)] leading-relaxed"
                                          >
                                            <span
                                              className="text-[var(--color-muted)] shrink-0"
                                              aria-hidden="true"
                                            >
                                              –
                                            </span>
                                            <span>{concept}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>

                                    {chapter.formulas.length > 0 && (
                                      <div>
                                        <p className="text-[12px] font-medium text-[var(--color-muted)] mb-2">
                                          Formulas
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                          {chapter.formulas.map((formula) => (
                                            <span
                                              key={formula}
                                              className="inline-block rounded-[8px] bg-[var(--color-sunk)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-fg)] tabular-nums"
                                            >
                                              {formula}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {needsFocus && lossInfo && lossInfo.marksLost > 0 && (
                                      <div className="rounded-[8px] bg-[var(--color-coral-soft)] text-[var(--color-coral-ink)] px-3.5 py-2.5 text-[13px] flex items-start gap-2 leading-snug">
                                        <AlertCircle
                                          className="w-4 h-4 shrink-0 mt-0.5"
                                          strokeWidth={1.8}
                                          aria-hidden="true"
                                        />
                                        <span>
                                          {lossInfo.marksLost}{' '}
                                          {lossInfo.marksLost === 1 ? 'mark' : 'marks'} lost.
                                          {lossInfo.sampleNote ? ` ${lossInfo.sampleNote}` : ''}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </SmoothCollapse>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.section>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Right: Your focus list */}
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.08, ease: EASE_OUT }}
          className="lg:col-span-4 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-4 lg:sticky lg:top-24"
        >
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[var(--color-fg)]">Your focus list</h2>
            <p className="text-[13px] text-[var(--color-muted)] leading-snug">
              Chapters where you&apos;ve lost the most marks across your papers.
            </p>
          </div>

          {focusList.length > 0 ? (
            <ol className="divide-y divide-[var(--color-line)]">
              {focusList.map((item, idx) => {
                const row = (
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[12.5px] text-[var(--color-muted)] tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-[13.5px] font-medium text-[var(--color-fg)] truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-[6px] bg-[var(--color-red-soft)] text-[var(--color-red-ink)] text-[12px] font-semibold tabular-nums shrink-0">
                      −{item.marksLost}
                    </span>
                  </div>
                );

                return (
                  <li key={`${item.name}-${idx}`}>
                    {item.key ? (
                      <button
                        type="button"
                        onClick={() => openAndScrollToChapter(item.key!)}
                        className="w-full text-left hover:translate-x-0.5 hover:opacity-85 transition-[transform,opacity] duration-150 cursor-pointer"
                      >
                        {row}
                      </button>
                    ) : (
                      row
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-[13px] text-[var(--color-muted)] py-2">
              Upload a paper to build your focus list.
            </p>
          )}

          <p className="text-[12px] text-[var(--color-muted)] pt-1 border-t border-[var(--color-line)]">
            Marks lost, summed across papers.
          </p>
        </motion.aside>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  getFocusChapterNames,
  SEC_SYLLABUS,
  type Paper,
  type SubjectCode,
  type WeakChapterStat,
} from '../../backend';

interface MaterialPageProps {
  papers: Paper[];
  weakChapters?: ReadonlyArray<WeakChapterStat>;
  initialChapterKey?: string | null;
  onConsumedInitialChapter?: () => void;
}

type MaterialFilter = 'all' | SubjectCode;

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

  useEffect(() => {
    if (!initialChapterKey) return;
    const [code] = initialChapterKey.split('::');
    if (code === 'K310' || code === 'K341') {
      setFilter('all');
    }
    setOpenChapters((prev) => {
      const next = new Set(prev);
      next.add(initialChapterKey);
      return next;
    });
    const frame = window.requestAnimationFrame(() => {
      const el = document.getElementById(`chapter-${encodeURIComponent(initialChapterKey)}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    onConsumedInitialChapter?.();
    return () => window.cancelAnimationFrame(frame);
  }, [initialChapterKey, onConsumedInitialChapter]);

  const focusChapters = useMemo(
    () => getFocusChapterNames(papers, weakChapters),
    [papers, weakChapters]
  );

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
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[var(--color-fg)] leading-tight">
          Material
        </h1>
        <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
          E-Math and A-Math chapters for the 2027 SEC. Chapters marked Needs focus come from your marked papers.
        </p>
      </div>

      {/* Filter Chips */}
      <div
        className="mt-5 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter syllabus subjects"
      >
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'K310', label: 'K310 E-Math' },
            { id: 'K341', label: 'K341 A-Math' },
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
              className={`inline-flex items-center rounded-full px-4 min-h-[38px] sm:min-h-[34px] text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-ink)]'
                  : 'bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-muted)] hover:text-[var(--color-fg)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Subject Groups */}
      <div className="mt-7 space-y-9">
        {visibleGroups.map((group) => {
          const focusCount = group.chapters.filter((ch) =>
            focusChapters.has(`${group.code}::${ch.name}`)
          ).length;

          return (
            <section key={group.code} aria-label={`${group.code} ${group.fullName}`}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-[5px] bg-[var(--color-sand-soft)] text-[var(--color-sand-ink)] px-2 py-0.5 text-[11px] font-mono">
                    {group.code}
                  </span>
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
                    {group.fullName}
                  </h2>
                </div>

                {focusCount > 0 && (
                  <span className="text-[12px] text-[var(--color-muted)] tabular-nums">
                    {focusCount} {focusCount === 1 ? 'chapter needs' : 'chapters need'} focus
                  </span>
                )}
              </div>

              <div className="rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface)] divide-y divide-[var(--color-line)] overflow-hidden">
                {group.chapters.map((chapter) => {
                  const key = `${group.code}::${chapter.name}`;
                  const isOpen = openChapters.has(key);
                  const needsFocus = focusChapters.has(key);

                  return (
                    <div key={key} id={`chapter-${encodeURIComponent(key)}`}>
                      <button
                        type="button"
                        onClick={() => toggleChapter(key)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--color-hover)]/40 transition-colors cursor-pointer"
                      >
                        <span className="text-[14px] sm:text-[15px] font-medium text-[var(--color-fg)] leading-snug">
                          {chapter.name}
                        </span>

                        <span className="flex items-center gap-3 shrink-0">
                          {needsFocus && (
                            <span className="inline-flex items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] px-2.5 py-0.5 text-[12px] font-medium">
                              Needs focus
                            </span>
                          )}
                          <ChevronDown
                            className={`w-4 h-4 text-[var(--color-muted)] transition-transform duration-150 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            strokeWidth={1.6}
                          />
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-0.5 space-y-4">
                          <div>
                            <p className="text-[12px] font-medium text-[var(--color-muted)] mb-2">
                              Key concepts
                            </p>
                            <ul className="space-y-1.5">
                              {chapter.concepts.map((concept) => (
                                <li
                                  key={concept}
                                  className="flex items-start gap-2 text-[14px] text-[var(--color-fg)] leading-relaxed"
                                >
                                  <span
                                    className="w-1 h-1 rounded-full bg-[var(--color-muted)] mt-[9px] shrink-0"
                                    aria-hidden="true"
                                  />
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
                                  <code
                                    key={formula}
                                    className="inline-block rounded-[8px] bg-[var(--color-bg)] px-3 py-1.5 text-[12px] sm:text-[13px] font-mono text-[var(--color-fg)]"
                                  >
                                    {formula}
                                  </code>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

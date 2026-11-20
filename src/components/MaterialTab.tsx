import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { SYLLABUS_DATA } from '../data/syllabus';
import type { MarkedPaper, Subject } from '../types/exam';
import { chapterMatchesWeakness } from '../utils/readiness';

interface MaterialTabProps {
  papers: MarkedPaper[];
}

type SubjectFilter = 'ALL' | Subject;

export const MaterialTab: React.FC<MaterialTabProps> = ({ papers }) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const weakChaptersBySubject = useMemo(() => {
    const map = new Map<Subject, string[]>();
    for (const paper of papers) {
      const existing = map.get(paper.subject) ?? [];
      map.set(paper.subject, [...existing, ...(paper.weakChapters || [])]);
    }
    return map;
  }, [papers]);

  const visibleGroups = useMemo(() => {
    if (selectedSubject === 'ALL') return SYLLABUS_DATA;
    return SYLLABUS_DATA.filter((g) => g.subject === selectedSubject);
  }, [selectedSubject]);

  const toggleChapter = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      {/* Header & Interactive Subject Filter Bar */}
      <div className="space-y-6 pb-8 border-b border-[#DCE3EE] dark:border-[#1B2C4A]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1F3A] dark:text-white">
            O-Level &amp; 2027 SEC (G3) Syllabus Material
          </h1>
          <p className="mt-1.5 text-sm text-[#4B6382] dark:text-slate-400 max-w-2xl">
            Every core STEM chapter with essential SEAB marking concepts and formulas. Chapters present in your logged weak spots are highlighted automatically.
          </p>
        </div>

        {/* Interactive Subject Filter Controls */}
        <div
          role="group"
          aria-label="Filter syllabus by subject"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedSubject('ALL')}
            aria-pressed={selectedSubject === 'ALL'}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSubject === 'ALL'
                ? 'bg-[#0B1F3A] text-[#FACC15] border-[#0B1F3A] dark:bg-[#FACC15] dark:text-[#0B1F3A] dark:border-[#FACC15]'
                : 'bg-white dark:bg-[#0B1628] text-[#334E73] dark:text-slate-300 border-[#DCE3EE] dark:border-[#1B2C4A] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]'
            }`}
          >
            All Subjects
          </button>

          {SYLLABUS_DATA.map((group) => {
            const isActive = selectedSubject === group.subject;
            return (
              <button
                key={group.subject}
                type="button"
                onClick={() => setSelectedSubject(group.subject)}
                aria-pressed={isActive}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1F3A] text-[#FACC15] border-[#0B1F3A] dark:bg-[#FACC15] dark:text-[#0B1F3A] dark:border-[#FACC15]'
                    : 'bg-white dark:bg-[#0B1628] text-[#334E73] dark:text-slate-300 border-[#DCE3EE] dark:border-[#1B2C4A] hover:border-[#0B1F3A] dark:hover:border-[#FACC15]'
                }`}
              >
                <span>{group.subject}</span>
                <span className="ml-1.5 font-mono opacity-75">
                  {group.oLevelCode}/{group.secCode}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Syllabus Outline by Subject */}
      <div className="space-y-12">
        {visibleGroups.map((group) => {
          const subjectWeakList = weakChaptersBySubject.get(group.subject) ?? [];
          const focusCount = group.chapters.filter((ch) =>
            chapterMatchesWeakness(ch, subjectWeakList)
          ).length;

          return (
            <section key={group.subject} aria-labelledby={`subject-${group.oLevelCode}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <div className="flex items-baseline gap-3">
                  <h2
                    id={`subject-${group.oLevelCode}`}
                    className="text-base font-bold tracking-tight text-[#0B1F3A] dark:text-white"
                  >
                    {group.fullName}
                  </h2>
                  <span className="font-mono text-xs text-[#4B6382] dark:text-slate-400">
                    {group.oLevelCode} · {group.secCode}
                  </span>
                </div>

                <div className="text-xs text-[#4B6382] dark:text-slate-400 tabular-nums">
                  <span>{group.chapters.length} chapters</span>
                  {focusCount > 0 && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#854D0E] dark:text-[#FACC15] font-semibold">
                        {focusCount} needs focus
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="border border-[#DCE3EE] dark:border-[#1B2C4A] divide-y divide-[#DCE3EE] dark:divide-[#1B2C4A] bg-white dark:bg-[#0B1628]">
                {group.chapters.map((chapter) => {
                  const needsFocus = chapterMatchesWeakness(chapter, subjectWeakList);
                  const isExpanded = Boolean(expandedIds[chapter.id]);

                  return (
                    <div key={chapter.id}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleChapter(chapter.id)}
                        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F9FC] dark:hover:bg-[#11213A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B1F3A] dark:focus-visible:ring-[#FACC15]"
                      >
                        <div className="flex items-baseline gap-3.5 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-[#647B99] dark:text-slate-500 shrink-0">
                            {chapter.number}
                          </span>
                          <span className="text-sm font-medium text-[#0B1F3A] dark:text-slate-100 truncate">
                            {chapter.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {needsFocus && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold border border-[#EAB308] dark:border-[#FACC15]/60 bg-[#FEF9C3] dark:bg-[#FACC15] text-[#0B1F3A] whitespace-nowrap">
                              Needs Focus
                            </span>
                          )}
                          {isExpanded ? (
                            <ChevronDown
                              className="w-4 h-4 text-[#4B6382] dark:text-[#FACC15]"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronRight
                              className="w-4 h-4 text-[#647B99] dark:text-slate-500"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 sm:px-5 pb-5 pt-2.5 bg-[#F7F9FC] dark:bg-[#081223] border-t border-[#E6ECF5] dark:border-[#15243D]">
                          <div className="pl-7 grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-2">
                              <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-2">
                                Core Concepts &amp; SEAB Examiner Focus
                              </h3>
                              <ul className="space-y-1.5 text-sm text-[#1E3352] dark:text-slate-300 leading-relaxed">
                                {chapter.coreConcepts.map((concept, idx) => (
                                  <li key={idx} className="flex gap-2.5">
                                    <span className="text-[#CA8A04] dark:text-[#FACC15] select-none">
                                      –
                                    </span>
                                    <span>{concept}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div>
                              <h3 className="text-xs font-semibold text-[#334E73] dark:text-[#FACC15] mb-2">
                                Key Formulas &amp; Relations
                              </h3>
                              <div className="space-y-1.5">
                                {chapter.keyFormulas.map((formula, idx) => (
                                  <div
                                    key={idx}
                                    className="font-mono text-xs text-[#0B1F3A] dark:text-slate-200 bg-white dark:bg-[#0B1628] border border-[#DCE3EE] dark:border-[#1B2C4A] px-2.5 py-1.5"
                                  >
                                    {formula}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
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

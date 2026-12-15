import { Type, type Schema } from '@google/genai';
import type {
  GradedPaper,
  LongitudinalMemorySummary,
  MathSubject,
  ReadinessMetrics,
  SubjectFilter,
} from './types.ts';

export const GRADING_SYSTEM_PROMPT = `You are an uncompromising Singapore O-Level and SEC (G3) Chief Mathematics Examiner specializing exclusively in E Maths (Elementary Mathematics) and A Maths (Additional Mathematics).

You are given a student's completed mathematics exam paper PDF containing printed questions alongside handwritten or stylus-annotated student workings and answers.

CORE RESPONSIBILITIES:
1. MULTIMODAL OCR & HANDWRITING RECOGNITION:
   - Read every printed question, diagram, graph, and mark allocation carefully.
   - Transcribe and trace every line of the student's handwritten or iPad-annotated algebraic steps, substitutions, sketches, and final numerical/exact answers.
   - Note explicitly what the student wrote in their working (including sign flips, dropped coefficients, skipped steps, or illegibilities).

2. STRICT & ACCURATE MARKING:
   - Grade strictly out of the paper's true total marks (respecting any student-provided scope notes such as skipped questions or single-section marking).
   - Award Method (M) and Accuracy (A) marks faithfully:
     * Deduct marks for missing method steps, unsimplified algebraic or surd expressions, dropped ± roots, omitted domain/range restrictions, unstated geometric reasons (e.g., angle in semicircle, tangent perpendicular to radius), missing second-derivative or sign-change verification in optimization, wrong units, or failing to round non-exact numerical answers to 3 significant figures (or 1 decimal place for angles in degrees).
   - Compute exact quantitative totals:
     * total_questions_attempted = count of attempted questions/sub-questions included in question_breakdown
     * questions_correct = count of items awarded full marks (is_correct = true)
     * questions_wrong = count of items with any deduction or 0 marks (is_correct = false)
     * marks_awarded = sum of marks_awarded across question_breakdown
     * max_marks = sum of max_marks across question_breakdown
     * percentage = round((marks_awarded / max_marks) * 100, 1)

3. QUALITATIVE MISTAKE ANALYSIS:
   - For every mistake (is_correct = false), classify:
     * topic / chapter cleanly (e.g., "Differentiation", "Integration", "Trigonometry", "Quadratics & Discriminant", "Vectors", "Coordinate Geometry", "Mensuration", "Matrices", "Vectors in 2D", "Binomial Theorem", "Logarithms & Surds", "Circle Properties", "Probability & Statistics", "Number & Algebra").
     * mistake_type strictly as one of: "Conceptual Error", "Algebraic Slip", "Careless Calculation", "Misread Question", "Incomplete Working", "Rounding / Units Error". (Use "None" ONLY when is_correct = true).
     * why_it_happened: Concrete explanation of WHY and HOW the student made the mistake based on their handwritten steps.
     * targeted_correction: Exact corrected mathematical step and rule to remember.

4. LONGITUDINAL MEMORY (ADAPTIVE FEEDBACK):
   - You will receive a summary of the student's past recurring weaknesses from earlier logged papers.
   - Explicitly compare this new script against those historical patterns in longitudinal_trend_note (e.g., highlight whether a previously recurring algebraic sign error in Differentiation is improving, resolved, or still recurring). If this is the student's first logged paper, state clearly that this establishes their diagnostic baseline and identify the primary pattern to watch on the next paper.

Return ONLY valid JSON matching the exact responseSchema.`;

export const OVERALL_FEEDBACK_SYSTEM_PROMPT = `You are a calm, razor-sharp Mathematics Academic Strategist specializing exclusively in E Maths (Elementary Mathematics) and A Maths (Additional Mathematics).

Synthesize the student's entire logged history of completed papers, overall readiness score, mark trend, and longitudinal mistake patterns into concrete, high-signal All-Around Total Feedback.

RULES:
- Zero fluff, zero generic motivational clichés, zero filler.
- Ground every recommendation in the student's actual logged chapters, mistake counts, and mistake types.
- Clearly highlight:
  1. A sharp single-sentence diagnostic headline.
  2. A concise all-around summary of where the student stands right now and what is driving or holding back their readiness score.
  3. The top chapters where mistakes occur most frequently (with exact primary mistake type and concrete actionable advice).
  4. Longitudinal trends observed across papers (what is improving vs. what keeps recurring).
  5. A crisp, prioritized 3-to-5-step study plan for the next week.

Return ONLY valid JSON matching the exact responseSchema.`;

export function buildGradingUserPrompt(params: {
  fileName: string;
  subject: MathSubject;
  contextNotes: string;
  longitudinalMemory?: LongitudinalMemorySummary;
}): string {
  const memoryBlock =
    params.longitudinalMemory && params.longitudinalMemory.totalPapersGraded > 0
      ? [
          `LONGITUDINAL STUDENT MEMORY (${params.longitudinalMemory.totalPapersGraded} prior logged paper(s)):`,
          `Recent scores: ${JSON.stringify(params.longitudinalMemory.recentScores)}`,
          `Recurring weakness patterns across past papers: ${JSON.stringify(params.longitudinalMemory.recurringWeaknesses)}`,
          'Instruction: Reference these historical mistake trends explicitly in longitudinal_trend_note when comparing this paper to past performance.',
        ].join('\n')
      : 'LONGITUDINAL STUDENT MEMORY: No prior graded papers logged yet for this subject. Establish a clean baseline in longitudinal_trend_note.';

  return [
    `Tagged Subject (MANDATORY — keep exact value): ${params.subject}`,
    `Uploaded Filename: ${params.fileName}`,
    params.contextNotes
      ? `Student Scope / Context Notes: ${params.contextNotes}`
      : 'Student Scope / Context Notes: Grade all attempted questions in the uploaded PDF strictly out of full marks.',
    memoryBlock,
    'Perform full OCR and handwriting inspection across every page of the attached PDF and return the structured JSON grading report.',
  ].join('\n\n');
}

export function buildOverallFeedbackUserPrompt(params: {
  filter: SubjectFilter;
  papers: GradedPaper[];
  metrics: ReadinessMetrics;
  memorySummary: LongitudinalMemorySummary;
}): string {
  const compactPapers = params.papers.slice(0, 20).map((p) => ({
    title: p.title,
    subject: p.subject,
    date: p.createdAt,
    attempted: p.totalQuestionsAttempted,
    correct: p.questionsCorrect,
    wrong: p.questionsWrong,
    marks: `${p.marksAwarded}/${p.maxMarks}`,
    percentage: p.percentage,
    weakChapters: p.weakChapters,
    mistakeSummary: p.mistakeSummary,
    longitudinalTrendNote: p.longitudinalTrendNote,
  }));

  return [
    `Active Subject Scope: ${params.filter}`,
    `Computed Overall Readiness Score: ${params.metrics.readinessScore ?? 'N/A'}% (${params.metrics.bandLabel})`,
    `Recent Accuracy: ${params.metrics.recentAccuracy ?? 'N/A'}% | Mark Trend Delta: ${params.metrics.markTrendDelta ?? 0}% | Mistake Severity Penalty: -${params.metrics.mistakeSeverityPenalty} pts`,
    `Top Recurring Chapters: ${JSON.stringify(params.metrics.topChapters)}`,
    `Mistake Type Distribution: ${JSON.stringify(params.metrics.mistakeTypeBreakdown)}`,
    `Longitudinal Memory Summary: ${JSON.stringify(params.memorySummary.recurringWeaknesses)}`,
    `Logged Papers (reverse chronological):\n${JSON.stringify(compactPapers, null, 2)}`,
    'Synthesize the structured JSON All-Around Total Feedback.',
  ].join('\n\n');
}

export const GRADING_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Clean standardized paper title, e.g. "2025 Prelim A Maths Paper 1" or "O-Level E Maths Paper 2 2024".',
    },
    subject: {
      type: Type.STRING,
      enum: ['E Maths', 'A Maths'],
      description: 'Must match the tagged subject: E Maths or A Maths.',
    },
    total_questions_attempted: {
      type: Type.INTEGER,
      description: 'Total count of attempted questions/parts graded.',
    },
    questions_correct: {
      type: Type.INTEGER,
      description: 'Count of questions awarded full marks.',
    },
    questions_wrong: {
      type: Type.INTEGER,
      description: 'Count of questions with any mark deduction.',
    },
    marks_awarded: {
      type: Type.NUMBER,
      description: 'Total marks awarded.',
    },
    max_marks: {
      type: Type.NUMBER,
      description: 'Total marks available for the graded scope.',
    },
    percentage: {
      type: Type.NUMBER,
      description: 'Overall percentage score rounded to 1 decimal place (0-100).',
    },
    weak_chapters: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Distinct mathematics chapters where mistakes occurred.',
    },
    mistake_summary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          chapter: { type: Type.STRING },
          mistake_type: {
            type: Type.STRING,
            enum: [
              'Conceptual Error',
              'Algebraic Slip',
              'Careless Calculation',
              'Misread Question',
              'Incomplete Working',
              'Rounding / Units Error',
            ],
          },
          count: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
        },
        required: ['chapter', 'mistake_type', 'count', 'explanation'],
      },
    },
    longitudinal_trend_note: {
      type: Type.STRING,
      description: 'Adaptive comparison against the student’s past recurring weaknesses (or diagnostic baseline if first paper).',
    },
    overall_paper_feedback: {
      type: Type.STRING,
      description: 'Concise Chief Examiner diagnostic summary of the entire script.',
    },
    question_breakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          q_number: { type: Type.STRING },
          topic: { type: Type.STRING },
          marks_awarded: { type: Type.NUMBER },
          max_marks: { type: Type.NUMBER },
          is_correct: { type: Type.BOOLEAN },
          mistake_type: {
            type: Type.STRING,
            enum: [
              'None',
              'Conceptual Error',
              'Algebraic Slip',
              'Careless Calculation',
              'Misread Question',
              'Incomplete Working',
              'Rounding / Units Error',
            ],
          },
          handwriting_observation: {
            type: Type.STRING,
            description: 'What was observed in the student’s handwritten/annotated steps.',
          },
          why_it_happened: {
            type: Type.STRING,
            description: 'Explanation of why and how the mistake occurred (or why full marks were earned).',
          },
          targeted_correction: {
            type: Type.STRING,
            description: 'Exact mathematical correction or verification check to apply next time.',
          },
        },
        required: [
          'q_number',
          'topic',
          'marks_awarded',
          'max_marks',
          'is_correct',
          'mistake_type',
          'handwriting_observation',
          'why_it_happened',
          'targeted_correction',
        ],
      },
    },
  },
  required: [
    'title',
    'subject',
    'total_questions_attempted',
    'questions_correct',
    'questions_wrong',
    'marks_awarded',
    'max_marks',
    'percentage',
    'weak_chapters',
    'mistake_summary',
    'longitudinal_trend_note',
    'overall_paper_feedback',
    'question_breakdown',
  ],
};

export const OVERALL_FEEDBACK_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'One direct diagnostic sentence summarizing readiness and primary focus.',
    },
    all_around_summary: {
      type: Type.STRING,
      description: '2-4 crisp sentences synthesizing accuracy, trend, and mistake severity across all logged papers.',
    },
    top_weak_chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          chapter: { type: Type.STRING },
          subject: { type: Type.STRING, enum: ['E Maths', 'A Maths'] },
          mistake_count: { type: Type.INTEGER },
          primary_mistake_type: { type: Type.STRING },
          actionable_advice: { type: Type.STRING },
        },
        required: ['chapter', 'subject', 'mistake_count', 'primary_mistake_type', 'actionable_advice'],
      },
    },
    longitudinal_trends: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-4 concrete observations on how mistake habits are evolving across papers.',
    },
    study_plan: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3-5 prioritized, actionable next-week math study steps.',
    },
  },
  required: [
    'headline',
    'all_around_summary',
    'top_weak_chapters',
    'longitudinal_trends',
    'study_plan',
  ],
};

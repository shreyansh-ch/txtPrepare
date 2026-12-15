import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildGradingUserPrompt,
  buildOverallFeedbackUserPrompt,
  GRADING_RESPONSE_SCHEMA,
  GRADING_SYSTEM_PROMPT,
  OVERALL_FEEDBACK_RESPONSE_SCHEMA,
  OVERALL_FEEDBACK_SYSTEM_PROMPT,
} from './prompts.ts';
import type {
  GradedPaper,
  LongitudinalMemorySummary,
  MathSubject,
  MistakeType,
  OverallFeedback,
  ReadinessMetrics,
  SubjectFilter,
} from './types.ts';
import { normalizeMathSubject, normalizeMistakeType } from './analytics.ts';

// Active Gemini 4 Flash model configured for multimodal PDF OCR/handwriting grading & synthesis
const GRADING_MODEL = 'gemini-4-hydrogen';
const FEEDBACK_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please attach your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('500') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

export async function gradePdfWithGemini(params: {
  pdfBase64: string;
  fileName: string;
  subject: MathSubject;
  contextNotes: string;
  longitudinalMemory?: LongitudinalMemorySummary;
}): Promise<Omit<GradedPaper, 'id' | 'userId' | 'createdAt'>> {
  const ai = getGeminiClient();
  const safeSubject = normalizeMathSubject(params.subject);

  const userPrompt = buildGradingUserPrompt({
    fileName: params.fileName,
    subject: safeSubject,
    contextNotes: params.contextNotes,
    longitudinalMemory: params.longitudinalMemory,
  });

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: GRADING_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: params.pdfBase64,
            },
          },
          { text: userPrompt },
        ],
      },
      config: {
        systemInstruction: GRADING_SYSTEM_PROMPT,
        maxOutputTokens: 32768,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        responseMimeType: 'application/json',
        responseSchema: GRADING_RESPONSE_SCHEMA,
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('The grading model returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  const rawBreakdown = Array.isArray(parsed.question_breakdown)
    ? (parsed.question_breakdown as Record<string, unknown>[])
    : [];

  const questionBreakdown = rawBreakdown.map((q) => {
    const isCorrect = Boolean(q.is_correct);
    const mistakeType: MistakeType = isCorrect
      ? 'None'
      : normalizeMistakeType(q.mistake_type, false);
    return {
      qNumber: String(q.q_number ?? ''),
      topic: String(q.topic ?? 'General Mathematics'),
      marksAwarded: Number(q.marks_awarded ?? 0),
      maxMarks: Math.max(1, Number(q.max_marks ?? 1)),
      isCorrect,
      mistakeType,
      handwritingObservation: String(q.handwriting_observation ?? ''),
      whyItHappened: String(q.why_it_happened ?? ''),
      targetedCorrection: String(q.targeted_correction ?? ''),
    };
  });

  const rawSummary = Array.isArray(parsed.mistake_summary)
    ? (parsed.mistake_summary as Record<string, unknown>[])
    : [];

  const mistakeSummary = rawSummary.map((m) => ({
    chapter: String(m.chapter ?? 'General Mathematics'),
    mistakeType: normalizeMistakeType(m.mistake_type, false),
    count: Math.max(1, Math.round(Number(m.count ?? 1))),
    explanation: String(m.explanation ?? ''),
  }));

  const marksAwarded = Math.max(0, Number(parsed.marks_awarded ?? 0));
  const maxMarks = Math.max(1, Number(parsed.max_marks ?? 100));
  const computedPct = Math.round((Math.min(marksAwarded, maxMarks) / maxMarks) * 1000) / 10;

  const questionsCorrect = Math.max(
    0,
    Math.round(
      Number(
        parsed.questions_correct ??
          questionBreakdown.filter((item) => item.isCorrect).length
      )
    )
  );
  const questionsWrong = Math.max(
    0,
    Math.round(
      Number(
        parsed.questions_wrong ??
          questionBreakdown.filter((item) => !item.isCorrect).length
      )
    )
  );
  const totalQuestionsAttempted = Math.max(
    questionsCorrect + questionsWrong,
    Math.round(Number(parsed.total_questions_attempted ?? questionBreakdown.length))
  );

  return {
    title: String(parsed.title ?? `${safeSubject} Exam Paper`),
    subject: safeSubject,
    fileName: params.fileName,
    totalQuestionsAttempted,
    questionsCorrect,
    questionsWrong,
    marksAwarded: Math.min(marksAwarded, maxMarks),
    maxMarks,
    percentage: Number.isFinite(Number(parsed.percentage))
      ? Math.min(100, Math.max(0, Math.round(Number(parsed.percentage) * 10) / 10))
      : computedPct,
    weakChapters: Array.isArray(parsed.weak_chapters)
      ? parsed.weak_chapters.map((w) => String(w).trim()).filter(Boolean)
      : [],
    mistakeSummary,
    longitudinalTrendNote: String(parsed.longitudinal_trend_note ?? ''),
    overallPaperFeedback: String(parsed.overall_paper_feedback ?? ''),
    questionBreakdown,
    contextNotes: params.contextNotes,
  };
}

export async function synthesizeOverallFeedbackWithGemini(params: {
  filter: SubjectFilter;
  papers: GradedPaper[];
  metrics: ReadinessMetrics;
  memorySummary: LongitudinalMemorySummary;
}): Promise<Omit<OverallFeedback, 'filter' | 'paperCountSignature' | 'updatedAt'>> {
  const ai = getGeminiClient();
  const userPrompt = buildOverallFeedbackUserPrompt(params);

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: FEEDBACK_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: OVERALL_FEEDBACK_SYSTEM_PROMPT,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: OVERALL_FEEDBACK_RESPONSE_SCHEMA,
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('The feedback synthesis model returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  const rawWeak = Array.isArray(parsed.top_weak_chapters)
    ? (parsed.top_weak_chapters as Record<string, unknown>[])
    : [];

  return {
    headline: String(parsed.headline ?? ''),
    allAroundSummary: String(parsed.all_around_summary ?? ''),
    topWeakChapters: rawWeak.map((item) => ({
      chapter: String(item.chapter ?? ''),
      subject: normalizeMathSubject(item.subject),
      mistakeCount: Math.max(0, Math.round(Number(item.mistake_count ?? 1))),
      primaryMistakeType: String(item.primary_mistake_type ?? 'Conceptual Error'),
      actionableAdvice: String(item.actionable_advice ?? ''),
    })),
    longitudinalTrends: Array.isArray(parsed.longitudinal_trends)
      ? parsed.longitudinal_trends.map((t) => String(t).trim()).filter(Boolean)
      : [],
    studyPlan: Array.isArray(parsed.study_plan)
      ? parsed.study_plan.map((s) => String(s).trim()).filter(Boolean)
      : [],
  };
}

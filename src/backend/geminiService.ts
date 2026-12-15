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

// Primary Gemini 4 Flash model with active Flash Lite fallback during transient upstream 503 spikes
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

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

const DEFAULT_PRIMARY_TIMEOUT_MS = 20_000;
const FALLBACK_TIMEOUT_MS = 25_000;
const PRIMARY_COOLDOWN_MS = 60_000;
const FALLBACK_MAX_ATTEMPTS = 6;

let primaryCooldownUntil = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRetryableModelError(err: unknown): boolean {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  return (
    name === 'TimeoutError' ||
    name === 'AbortError' ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('404') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('high demand') ||
    msg.includes('aborted') ||
    msg.includes('timeout')
  );
}

async function generateWithFallback<T>(
  invoke: (model: string, isFallback: boolean, abortSignal?: AbortSignal) => Promise<T>,
  options?: { primaryTimeoutMs?: number; fallbackMaxAttempts?: number }
): Promise<T> {
  const primaryTimeoutMs = options?.primaryTimeoutMs ?? DEFAULT_PRIMARY_TIMEOUT_MS;
  const fallbackMaxAttempts = options?.fallbackMaxAttempts ?? FALLBACK_MAX_ATTEMPTS;

  // Skip primary briefly when it just returned 503/timeout so requests don't stall on an overloaded model
  if (Date.now() >= primaryCooldownUntil) {
    try {
      return await invoke(PRIMARY_MODEL, false, AbortSignal.timeout(primaryTimeoutMs));
    } catch (err) {
      if (!isRetryableModelError(err)) {
        throw err;
      }
      primaryCooldownUntil = Date.now() + PRIMARY_COOLDOWN_MS;
    }
  }

  // Retry fallback model with short jittered backoff to ride out brief upstream 503 spikes
  let lastErr: unknown;
  for (let attempt = 1; attempt <= fallbackMaxAttempts; attempt++) {
    try {
      return await invoke(FALLBACK_MODEL, true, AbortSignal.timeout(FALLBACK_TIMEOUT_MS));
    } catch (err) {
      lastErr = err;
      if (!isRetryableModelError(err) || attempt === fallbackMaxAttempts) {
        throw err;
      }
      const jitterMs = Math.floor(Math.random() * 250);
      await sleep(350 * attempt + jitterMs);
    }
  }
  throw lastErr;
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

  const response = await generateWithFallback((model, isFallback, abortSignal) =>
    ai.models.generateContent({
      model,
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
        abortSignal,
        systemInstruction: GRADING_SYSTEM_PROMPT,
        ...(isFallback
          ? {}
          : {
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.MEDIUM,
              },
            }),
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

  const response = await generateWithFallback(
    (model, isFallback, abortSignal) =>
      ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          abortSignal,
          systemInstruction: OVERALL_FEEDBACK_SYSTEM_PROMPT,
          thinkingConfig: {
            thinkingLevel: isFallback ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: OVERALL_FEEDBACK_RESPONSE_SCHEMA,
        },
      }),
    { primaryTimeoutMs: 8_000, fallbackMaxAttempts: 3 }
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

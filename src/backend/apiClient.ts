import { auth } from './firebase';
import { normalizeMathSubject } from './analytics';
import { MAX_TITLE_LENGTH } from './uploadHelpers';
import type {
  GradePaperPayload,
  MathSubject,
  Paper,
  PaperQuestion,
  StatsResponse,
  StepCheck,
  SubjectFilter,
  WeakChapterStat,
} from './types';

export const API_BASE_URL = 'https://txtprepare-v2-server.onrender.com';

export class ApiError extends Error {
  status: number;
  isRateLimited: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isRateLimited = status === 429;
  }
}

export function normalizeStepCheck(raw: unknown): StepCheck {
  if (raw === 'ok' || raw === 'wrong' || raw === 'skip') {
    return raw;
  }
  return 'skip';
}

export function normalizeNullableNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function normalizePaperQuestion(raw: unknown, index: number): PaperQuestion {
  const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const steps = Array.isArray(item.steps) ? item.steps.map((s) => String(s ?? '')) : [];
  const rawChecks = Array.isArray(item.stepChecks) ? item.stepChecks : [];
  const stepChecks: StepCheck[] = steps.map((_, idx) => normalizeStepCheck(rawChecks[idx]));

  return {
    q: String(item.q ?? `Q${index + 1}`).trim() || `Q${index + 1}`,
    chapter: String(item.chapter ?? '').trim(),
    marks: normalizeNullableNumber(item.marks),
    max: normalizeNullableNumber(item.max),
    steps,
    stepChecks,
    explanation: String(item.explanation ?? '').trim(),
    review: Boolean(item.review),
  };
}

export function normalizePaper(raw: unknown): Paper {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const questions = Array.isArray(obj.questions)
    ? obj.questions.map((q, idx) => normalizePaperQuestion(q, idx))
    : [];
  const rawUnscored = Number(obj.unscored);
  const unscored =
    Number.isFinite(rawUnscored) && rawUnscored > 0 ? Math.round(rawUnscored) : 0;
  const warnings = Array.isArray(obj.warnings)
    ? obj.warnings.map((w) => String(w ?? '').trim()).filter(Boolean)
    : [];

  return {
    id: String(obj.id ?? ''),
    subject: normalizeMathSubject(obj.subject),
    title: String(obj.title ?? 'Marked Paper').trim() || 'Marked Paper',
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt.trim()
        ? obj.createdAt
        : new Date().toISOString(),
    marks: normalizeNullableNumber(obj.marks),
    max: normalizeNullableNumber(obj.max),
    unscored,
    warnings,
    questions,
  };
}

export function normalizeStatsResponse(raw: unknown): StatsResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const readiness = normalizeNullableNumber(obj.readiness);
  const paperCount = Math.max(0, Math.round(Number(obj.paperCount) || 0));
  const weakChapters: WeakChapterStat[] = Array.isArray(obj.weakChapters)
    ? obj.weakChapters
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry) => ({
          chapter: String(entry.chapter ?? '').trim(),
          marksLost: Math.max(0, Number(entry.marksLost) || 0),
        }))
        .filter((entry) => entry.chapter.length > 0)
    : [];

  return {
    readiness,
    paperCount,
    weakChapters,
  };
}

const TRANSIENT_GATEWAY_STATUSES = new Set([408, 502, 503, 504, 520, 522, 524]);

function delayWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function extractApiErrorMessage(status: number, body: unknown): string {
  if (body && typeof body === 'object' && 'error' in body) {
    const msg = (body as { error?: unknown }).error;
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim();
    }
  }
  if (status === 429) {
    return 'Daily limit reached. Please try again tomorrow.';
  }
  if (status === 401 || status === 403) {
    return 'Your session has expired. Please sign in again.';
  }
  if (TRANSIENT_GATEWAY_STATUSES.has(status)) {
    return 'The marking server is waking up or temporarily unavailable. Please wait a moment and try again.';
  }
  return `Request failed with status ${status}.`;
}

export function buildStatsPath(subject?: MathSubject): string {
  if (!subject) {
    return '/api/stats';
  }
  return `/api/stats?subject=${encodeURIComponent(subject)}`;
}

async function getAuthBearerToken(forceRefresh = false): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new ApiError('Please sign in to continue.', 401);
  }
  return currentUser.getIdToken(forceRefresh);
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: FormData | string;
    contentType?: string;
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
    getToken?: (forceRefresh?: boolean) => Promise<string>;
    retryDelayMs?: number;
  } = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    contentType,
    signal,
    fetchImpl = fetch,
    getToken = getAuthBearerToken,
    retryDelayMs = 1500,
  } = options;

  const maxTransientRetries = method === 'GET' ? 2 : 1;
  let transientAttempt = 0;
  let hasRefreshedToken = false;
  let forceTokenRefresh = false;

  while (true) {
    const token = await getToken(forceTokenRefresh);
    forceTokenRefresh = false;

    const headers = new Headers();
    headers.set('Authorization', `Bearer ${token}`);
    if (contentType) {
      headers.set('Content-Type', contentType);
    }

    let response: Response;
    try {
      response = await fetchImpl(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body,
        signal,
      });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) {
        throw err;
      }
      if (method === 'GET' && transientAttempt < maxTransientRetries) {
        transientAttempt += 1;
        await delayWithSignal(retryDelayMs * transientAttempt, signal);
        continue;
      }
      throw new ApiError(
        'Unable to reach the marking server. It may still be waking up or your connection was interrupted — please try again.',
        0
      );
    }

    // Automatically force-refresh the Firebase ID token once if a resumed session sends a stale token
    if (response.status === 401 && !hasRefreshedToken) {
      hasRefreshedToken = true;
      forceTokenRefresh = true;
      continue;
    }

    // Retry transient Render cold-start gateway responses (502/503/504/etc.)
    if (
      TRANSIENT_GATEWAY_STATUSES.has(response.status) &&
      transientAttempt < maxTransientRetries
    ) {
      transientAttempt += 1;
      await delayWithSignal(retryDelayMs * transientAttempt, signal);
      continue;
    }

    const parsed = await response.json().catch(() => null);

    if (!response.ok) {
      throw new ApiError(extractApiErrorMessage(response.status, parsed), response.status);
    }

    return parsed as T;
  }
}

export async function wakeUpMarkingServer(
  options: {
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
    getToken?: (forceRefresh?: boolean) => Promise<string>;
    retryIntervalMs?: number;
    maxWaitMs?: number;
  } = {}
): Promise<void> {
  const {
    signal,
    fetchImpl = fetch,
    getToken = getAuthBearerToken,
    retryIntervalMs = 5000,
    maxWaitMs = 90000,
  } = options;

  const deadline = Date.now() + maxWaitMs;
  let attempts = 0;

  while (true) {
    if (signal?.aborted) {
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    attempts += 1;
    try {
      const token = await getToken(false);
      const headers = new Headers();
      headers.set('Authorization', `Bearer ${token}`);

      const response = await fetchImpl(`${API_BASE_URL}/api/health`, {
        method: 'GET',
        headers,
        signal,
      });

      if (response.ok) {
        return;
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) {
        throw err;
      }
    }

    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0 || (retryIntervalMs === 0 && attempts >= 18)) {
      throw new ApiError(
        'The marking server took too long to wake up. Please try again in a moment.',
        503
      );
    }

    await delayWithSignal(Math.min(retryIntervalMs, remainingMs), signal);
  }
}

export function buildGradeFormData(params: {
  worksheet: File[];
  working: File[];
  answers: File[];
  subject: MathSubject;
  title?: string;
  pageNotes: string;
}): FormData {
  const formData = new FormData();

  for (const file of params.worksheet) {
    formData.append('worksheet', file);
  }
  for (const file of params.working) {
    formData.append('working', file);
  }
  for (const file of params.answers) {
    formData.append('answers', file);
  }

  formData.append('subject', normalizeMathSubject(params.subject));

  const trimmedTitle = (params.title || '').trim().slice(0, MAX_TITLE_LENGTH);
  if (trimmedTitle) {
    formData.append('title', trimmedTitle);
  }

  const trimmedNotes = (params.pageNotes || '').trim();
  if (trimmedNotes) {
    formData.append('pageNotes', trimmedNotes);
  }

  return formData;
}

export async function fetchPapersApi(signal?: AbortSignal): Promise<Paper[]> {
  const data = await apiRequest<unknown>('/api/papers', { method: 'GET', signal });
  if (!Array.isArray(data)) return [];
  return data.map(normalizePaper);
}

export async function fetchPaperByIdApi(id: string, signal?: AbortSignal): Promise<Paper> {
  const safeId = encodeURIComponent(id);
  const data = await apiRequest<unknown>(`/api/papers/${safeId}`, { method: 'GET', signal });
  return normalizePaper(data);
}

export async function updatePaperTitleApi(
  id: string,
  title: string,
  options: {
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
    getToken?: (forceRefresh?: boolean) => Promise<string>;
    retryDelayMs?: number;
  } = {}
): Promise<Paper> {
  const cleaned = title.trim().slice(0, MAX_TITLE_LENGTH);
  if (!cleaned) {
    throw new ApiError('Paper title cannot be empty.', 400);
  }
  const safeId = encodeURIComponent(id);
  const data = await apiRequest<unknown>(`/api/papers/${safeId}`, {
    method: 'PATCH',
    contentType: 'application/json',
    body: JSON.stringify({ title: cleaned }),
    signal: options.signal,
    fetchImpl: options.fetchImpl,
    getToken: options.getToken,
    retryDelayMs: options.retryDelayMs,
  });
  return normalizePaper(data);
}

export async function deletePaperApi(id: string, signal?: AbortSignal): Promise<{ ok: true }> {
  const safeId = encodeURIComponent(id);
  await apiRequest<unknown>(`/api/papers/${safeId}`, { method: 'DELETE', signal });
  return { ok: true };
}

export async function gradePaperApi(
  params: GradePaperPayload,
  testHooks: {
    fetchImpl?: typeof fetch;
    getToken?: (forceRefresh?: boolean) => Promise<string>;
    healthRetryIntervalMs?: number;
    healthMaxWaitMs?: number;
    networkRetryDelayMs?: number;
  } = {}
): Promise<Paper> {
  const {
    fetchImpl = fetch,
    getToken = getAuthBearerToken,
    healthRetryIntervalMs = 5000,
    healthMaxWaitMs = 90000,
    networkRetryDelayMs = 10000,
  } = testHooks;

  // Step 1: Wake up server via GET /api/health before uploading
  params.onStageChange?.('waking');
  await wakeUpMarkingServer({
    signal: params.signal,
    fetchImpl,
    getToken,
    retryIntervalMs: healthRetryIntervalMs,
    maxWaitMs: healthMaxWaitMs,
  });

  // Step 2: Upload via POST /api/grade (retry once after 10s + /api/health check on network error)
  const sendUpload = async (): Promise<Paper> => {
    let hasRefreshedToken = false;
    let forceRefresh = false;

    while (true) {
      const token = await getToken(forceRefresh);
      forceRefresh = false;

      const headers = new Headers();
      headers.set('Authorization', `Bearer ${token}`);

      const formData = buildGradeFormData({
        worksheet: params.worksheet,
        working: params.working,
        answers: params.answers,
        subject: params.subject,
        title: params.title,
        pageNotes: params.pageNotes,
      });

      const response = await fetchImpl(`${API_BASE_URL}/api/grade`, {
        method: 'POST',
        headers,
        body: formData,
        signal: params.signal,
      });

      if (response.status === 401 && !hasRefreshedToken) {
        hasRefreshedToken = true;
        forceRefresh = true;
        continue;
      }

      const parsed = await response.json().catch(() => null);
      if (!response.ok) {
        throw new ApiError(extractApiErrorMessage(response.status, parsed), response.status);
      }

      return normalizePaper(parsed);
    }
  };

  params.onStageChange?.('marking');

  let hasRetriedNetwork = false;
  while (true) {
    try {
      return await sendUpload();
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError' || params.signal?.aborted) {
        throw err;
      }
      if (err instanceof ApiError) {
        throw err;
      }

      // Network error (no HTTP response): wait 10s, check /api/health again, and retry upload once
      if (!hasRetriedNetwork) {
        hasRetriedNetwork = true;
        params.onStageChange?.('retrying');
        await delayWithSignal(networkRetryDelayMs, params.signal);
        await wakeUpMarkingServer({
          signal: params.signal,
          fetchImpl,
          getToken,
          retryIntervalMs: healthRetryIntervalMs,
          maxWaitMs: healthMaxWaitMs,
        });
        params.onStageChange?.('marking');
        continue;
      }

      throw new ApiError(
        'Unable to reach the marking server after retrying. Please check your connection and try again.',
        0
      );
    }
  }
}

export function mergeSubjectStats(eStats: StatsResponse, aStats: StatsResponse): StatsResponse {
  const paperCount = eStats.paperCount + aStats.paperCount;

  let readiness: number | null = null;
  if (eStats.readiness !== null && aStats.readiness !== null) {
    const totalWeight = Math.max(1, eStats.paperCount + aStats.paperCount);
    const weighted =
      (eStats.readiness * Math.max(1, eStats.paperCount) +
        aStats.readiness * Math.max(1, aStats.paperCount)) /
      totalWeight;
    readiness = Math.round(weighted * 10) / 10;
  } else if (eStats.readiness !== null) {
    readiness = eStats.readiness;
  } else if (aStats.readiness !== null) {
    readiness = aStats.readiness;
  }

  const chapterMap = new Map<string, WeakChapterStat>();
  for (const entry of [...eStats.weakChapters, ...aStats.weakChapters]) {
    const key = entry.chapter.toLowerCase();
    const existing = chapterMap.get(key);
    if (existing) {
      existing.marksLost = Math.round((existing.marksLost + entry.marksLost) * 10) / 10;
    } else {
      chapterMap.set(key, { chapter: entry.chapter, marksLost: entry.marksLost });
    }
  }

  const weakChapters = Array.from(chapterMap.values()).sort(
    (a, b) => b.marksLost - a.marksLost || a.chapter.localeCompare(b.chapter)
  );

  return { readiness, paperCount, weakChapters };
}

export async function fetchStatsApi(
  filter: SubjectFilter,
  signal?: AbortSignal
): Promise<StatsResponse> {
  if (filter === 'E Maths' || filter === 'A Maths') {
    const data = await apiRequest<unknown>(buildStatsPath(filter), { method: 'GET', signal });
    return normalizeStatsResponse(data);
  }

  try {
    const data = await apiRequest<unknown>(buildStatsPath(), { method: 'GET', signal });
    return normalizeStatsResponse(data);
  } catch (err: unknown) {
    if (err instanceof ApiError && (err.status === 400 || err.status === 422)) {
      const [eRaw, aRaw] = await Promise.all([
        apiRequest<unknown>(buildStatsPath('E Maths'), { method: 'GET', signal }),
        apiRequest<unknown>(buildStatsPath('A Maths'), { method: 'GET', signal }),
      ]);
      return mergeSubjectStats(normalizeStatsResponse(eRaw), normalizeStatsResponse(aRaw));
    }
    throw err;
  }
}

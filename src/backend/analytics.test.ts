import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAveragePaperPercentage,
  countQuestionsForReview,
  deriveWeakChaptersFromPaper,
  filterPapersBySubject,
  formatMarksFraction,
  getPaperPercentage,
  getReadinessBandLabel,
  inferPaperMetadata,
  normalizeMathSubject,
  paperNeedsChecking,
  questionNeedsChecking,
} from './analytics';
import {
  API_BASE_URL,
  ApiError,
  apiRequest,
  buildGradeFormData,
  buildStatsPath,
  extractApiErrorMessage,
  gradePaperApi,
  mergeSubjectStats,
  normalizePaper,
  normalizeStatsResponse,
  updatePaperTitleApi,
  wakeUpMarkingServer,
} from './apiClient';
import {
  buildPageNotes,
  classifyUploadFile,
  computeScaledDimensions,
  isAcceptedUploadFile,
  MAX_FILE_BYTES,
  validateUploadLimits,
} from './uploadHelpers';
import { getFocusChapterNames } from './syllabus';
import type { Paper } from './types';

function makeSamplePaper(overrides: Partial<Paper> = {}): Paper {
  return {
    id: 'paper-1',
    subject: 'A Maths',
    title: 'ACS(I) Prelim 2025 A-Math Paper 2',
    createdAt: '2026-10-12T08:30:00.000Z',
    marks: 72,
    max: 90,
    unscored: 0,
    warnings: [],
    questions: [
      {
        q: 'Q1',
        chapter: 'Quadratic Functions',
        marks: 5,
        max: 5,
        steps: ['b^2 - 4ac > 0', 'k^2 - 16 > 0', 'k < -4 or k > 4'],
        stepChecks: ['skip', 'ok', 'ok'],
        explanation: 'Discriminant condition and inequality solved accurately.',
        review: false,
      },
      {
        q: 'Q4(b)',
        chapter: 'Trigonometric Identities',
        marks: 1,
        max: 4,
        steps: ['LHS = sin(2x) / (1 + cos(2x))', '= 2sin(x)cos(x) / 2sin^2(x)', '= cot(x)'],
        stepChecks: ['skip', 'wrong', 'skip'],
        explanation: 'Used 1 + cos(2x) = 2sin^2(x) instead of 2cos^2(x).',
        review: true,
      },
    ],
    ...overrides,
  };
}

test('normalizePaper maps valid, nullable, unscored, and warnings fields cleanly', () => {
  const normalized = normalizePaper({
    id: 'p_99',
    subject: 'A Maths',
    title: 'Specimen Paper 1',
    createdAt: '2026-10-14T10:00:00.000Z',
    marks: null,
    max: 90,
    unscored: 3,
    warnings: ['Skipped notes.docx: not a PDF or image'],
    questions: [
      {
        q: 'Q2',
        chapter: 'Differentiation',
        marks: null,
        max: null,
        steps: ['dy/dx = 2x + 3', 'Set dy/dx = 0'],
        stepChecks: ['skip', 'ok'],
        explanation: 'Could not read final line clearly.',
        review: true,
      },
    ],
  });

  assert.equal(normalized.id, 'p_99');
  assert.equal(normalized.subject, 'A Maths');
  assert.equal(normalized.marks, null);
  assert.equal(normalized.max, 90);
  assert.equal(normalized.unscored, 3);
  assert.deepEqual(normalized.warnings, ['Skipped notes.docx: not a PDF or image']);
  assert.equal(normalized.questions.length, 1);
  assert.equal(normalized.questions[0].marks, null);
  assert.equal(normalized.questions[0].max, null);
  assert.deepEqual(normalized.questions[0].stepChecks, ['skip', 'ok']);
  assert.equal(normalized.questions[0].review, true);
});

test('marks formatting shows ? only when marks is null and paperNeedsChecking checks unscored', () => {
  assert.equal(formatMarksFraction(72, 90), '72 / 90');
  assert.equal(formatMarksFraction(null, 90), '?');
  assert.equal(formatMarksFraction(50, null), '50 / ?');
  assert.equal(formatMarksFraction(null, null), '?');

  const partialNull = makeSamplePaper({ marks: null, max: 90, unscored: 0 });
  assert.equal(paperNeedsChecking(partialNull), true);
  assert.equal(getPaperPercentage(partialNull), null);

  const hasUnscored = makeSamplePaper({ marks: 60, max: 70, unscored: 2 });
  assert.equal(paperNeedsChecking(hasUnscored), true);

  const valid = makeSamplePaper({ marks: 72, max: 90, unscored: 0 });
  assert.equal(paperNeedsChecking(valid), false);
  assert.equal(getPaperPercentage(valid), 80);

  assert.equal(questionNeedsChecking({ marks: null, max: 4 }), true);
  assert.equal(questionNeedsChecking({ marks: 3, max: 4 }), false);
});

test('countQuestionsForReview counts review=true and nullable mark questions', () => {
  const paper = makeSamplePaper({
    questions: [
      {
        q: 'Q1',
        chapter: 'Algebra',
        marks: 4,
        max: 4,
        steps: [],
        stepChecks: [],
        explanation: '',
        review: false,
      },
      {
        q: 'Q2',
        chapter: 'Calculus',
        marks: 2,
        max: 5,
        steps: [],
        stepChecks: [],
        explanation: '',
        review: true,
      },
      {
        q: 'Q3',
        chapter: 'Vectors',
        marks: null,
        max: 6,
        steps: [],
        stepChecks: [],
        explanation: '',
        review: false,
      },
    ],
  });

  assert.equal(countQuestionsForReview([paper]), 2);
});

test('average percentage skips papers with null marks or max', () => {
  const p1 = makeSamplePaper({ id: '1', marks: 80, max: 100 });
  const p2 = makeSamplePaper({ id: '2', marks: null, max: 90 });
  const p3 = makeSamplePaper({ id: '3', marks: 60, max: 100 });

  assert.equal(calculateAveragePaperPercentage([p1, p2, p3]), 70);
  assert.equal(calculateAveragePaperPercentage([p2]), null);
});

test('buildStatsPath encodes subject query parameter accurately', () => {
  assert.equal(buildStatsPath(), '/api/stats');
  assert.equal(buildStatsPath('A Maths'), '/api/stats?subject=A%20Maths');
  assert.equal(buildStatsPath('E Maths'), '/api/stats?subject=E%20Maths');
});

test('normalizeStatsResponse preserves null readiness and weak chapters', () => {
  const emptyStats = normalizeStatsResponse({
    readiness: null,
    paperCount: 1,
    weakChapters: [{ chapter: 'Differentiation and Integration', marksLost: 7 }],
  });

  assert.equal(emptyStats.readiness, null);
  assert.equal(emptyStats.paperCount, 1);
  assert.deepEqual(emptyStats.weakChapters, [
    { chapter: 'Differentiation and Integration', marksLost: 7 },
  ]);
  assert.equal(getReadinessBandLabel(emptyStats.readiness), 'Not yet calculated');
});

test('mergeSubjectStats combines E Maths and A Maths stats safely', () => {
  const merged = mergeSubjectStats(
    {
      readiness: 80,
      paperCount: 2,
      weakChapters: [{ chapter: 'Vectors', marksLost: 4 }],
    },
    {
      readiness: 70,
      paperCount: 2,
      weakChapters: [
        { chapter: 'Calculus', marksLost: 6 },
        { chapter: 'Vectors', marksLost: 2 },
      ],
    }
  );

  assert.equal(merged.paperCount, 4);
  assert.equal(merged.readiness, 75);
  assert.deepEqual(merged.weakChapters, [
    { chapter: 'Calculus', marksLost: 6 },
    { chapter: 'Vectors', marksLost: 6 },
  ]);
});

test('extractApiErrorMessage surfaces JSON error strings and handles 429 daily limit', () => {
  assert.equal(
    extractApiErrorMessage(429, { error: 'Daily limit of 5 papers reached.' }),
    'Daily limit of 5 papers reached.'
  );
  assert.equal(
    extractApiErrorMessage(429, null),
    'Daily limit reached. Please try again tomorrow.'
  );
  assert.equal(
    extractApiErrorMessage(400, { error: 'PDF file is required.' }),
    'PDF file is required.'
  );
});

test('apiRequest attaches Authorization Bearer token and targets external API base URL', async () => {
  let capturedUrl = '';
  let capturedAuth = '';
  let capturedMethod = '';

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedMethod = init?.method || 'GET';
    capturedAuth = new Headers(init?.headers).get('Authorization') || '';
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const res = await apiRequest<{ ok: boolean }>('/api/papers/abc', {
    method: 'DELETE',
    fetchImpl: mockFetch,
    getToken: async () => 'test-firebase-id-token',
  });

  assert.deepEqual(res, { ok: true });
  assert.equal(capturedUrl, `${API_BASE_URL}/api/papers/abc`);
  assert.equal(capturedMethod, 'DELETE');
  assert.equal(capturedAuth, 'Bearer test-firebase-id-token');
});

test('apiRequest throws ApiError with server JSON message on 429', async () => {
  const mockFetch = (async () =>
    new Response(JSON.stringify({ error: 'Daily marking limit reached' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  await assert.rejects(
    () =>
      apiRequest('/api/grade', {
        method: 'POST',
        fetchImpl: mockFetch,
        getToken: async () => 'tok',
        retryDelayMs: 0,
      }),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 429);
      assert.equal(err.isRateLimited, true);
      assert.equal(err.message, 'Daily marking limit reached');
      return true;
    }
  );
});

test('apiRequest force-refreshes Firebase ID token once on 401 and succeeds', async () => {
  const tokenCalls: boolean[] = [];
  let fetchAttempts = 0;

  const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    fetchAttempts += 1;
    const authHeader = new Headers(init?.headers).get('Authorization');
    if (authHeader === 'Bearer stale-token') {
      return new Response(JSON.stringify({ error: 'Not signed in' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ papers: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const result = await apiRequest<{ papers: unknown[] }>('/api/papers', {
    method: 'GET',
    fetchImpl: mockFetch,
    retryDelayMs: 0,
    getToken: async (forceRefresh = false) => {
      tokenCalls.push(forceRefresh);
      return forceRefresh ? 'fresh-token' : 'stale-token';
    },
  });

  assert.deepEqual(result, { papers: [] });
  assert.deepEqual(tokenCalls, [false, true]);
  assert.equal(fetchAttempts, 2);
});

test('apiRequest retries GET on transient Render cold-start 502 and network drop', async () => {
  let attempts = 0;

  const mockFetch = (async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new TypeError('Failed to fetch');
    }
    if (attempts === 2) {
      return new Response('Bad Gateway', { status: 502 });
    }
    return new Response(JSON.stringify([{ id: 'p1' }]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const data = await apiRequest<Array<{ id: string }>>('/api/papers', {
    method: 'GET',
    fetchImpl: mockFetch,
    retryDelayMs: 0,
    getToken: async () => 'valid-token',
  });

  assert.equal(attempts, 3);
  assert.deepEqual(data, [{ id: 'p1' }]);
});

test('apiRequest does not duplicate POST on client network error but surfaces clear gateway message', async () => {
  let attempts = 0;
  const mockFetch = (async () => {
    attempts += 1;
    throw new TypeError('Load failed');
  }) as typeof fetch;

  await assert.rejects(
    () =>
      apiRequest('/api/grade', {
        method: 'POST',
        fetchImpl: mockFetch,
        retryDelayMs: 0,
        getToken: async () => 'valid-token',
      }),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 0);
      return true;
    }
  );
  assert.equal(attempts, 1);

  assert.match(extractApiErrorMessage(502, null), /waking up or temporarily unavailable/i);
});

test('syllabus focus mapping and subject filtering work with new Paper shape', () => {
  const aPaper = makeSamplePaper({ id: 'a1', subject: 'A Maths' });
  const ePaper = makeSamplePaper({
    id: 'e1',
    subject: 'E Maths',
    title: 'Prelim E-Math Paper 1',
    questions: [
      {
        q: 'Q5',
        chapter: 'Vectors in Two Dimensions',
        marks: 2,
        max: 5,
        steps: ['AB = OB - OA'],
        stepChecks: ['ok'],
        explanation: 'Missed ratio step.',
        review: false,
      },
    ],
  });

  assert.equal(normalizeMathSubject('A Maths'), 'A Maths');
  assert.equal(inferPaperMetadata(aPaper).paperType, 'Prelim');
  assert.equal(filterPapersBySubject([aPaper, ePaper], 'E Maths').length, 1);
  assert.deepEqual(deriveWeakChaptersFromPaper(aPaper), ['Trigonometric Identities']);

  const focus = getFocusChapterNames([aPaper, ePaper], [
    { chapter: 'Differentiation and Integration', marksLost: 5 },
  ]);
  assert.equal(focus.has('K341::Trigonometric Functions, Identities and Equations'), true);
  assert.equal(focus.has('K310::Vectors in Two Dimensions'), true);
  assert.equal(focus.has('K341::Differentiation and Integration'), true);
});

test('uploadHelpers classifies PDF, resizable photos, HEIC, and unsupported files cleanly', () => {
  assert.equal(classifyUploadFile({ name: 'paper.pdf', type: 'application/pdf' }), 'pdf');
  assert.equal(classifyUploadFile({ name: 'page1.png', type: 'image/png' }), 'photo');
  assert.equal(classifyUploadFile({ name: 'page2.jpg', type: 'image/jpeg' }), 'photo');
  assert.equal(classifyUploadFile({ name: 'page3.webp', type: 'image/webp' }), 'photo');
  assert.equal(classifyUploadFile({ name: 'IMG_1023.HEIC', type: '' }), 'heic');
  assert.equal(classifyUploadFile({ name: 'notes.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'unsupported');

  assert.equal(isAcceptedUploadFile({ name: 'IMG_1023.HEIC', type: '' }), true);
  assert.equal(isAcceptedUploadFile({ name: 'notes.docx', type: '' }), false);
});

test('computeScaledDimensions caps long side at 2000px while preserving aspect ratio', () => {
  assert.deepEqual(computeScaledDimensions(4000, 3000, 2000), {
    width: 2000,
    height: 1500,
    wasScaled: true,
  });
  assert.deepEqual(computeScaledDimensions(1200, 1600, 2000), {
    width: 1200,
    height: 1600,
    wasScaled: false,
  });
});

test('buildPageNotes builds accurate one-sentence summary across buckets', () => {
  const notes = buildPageNotes({
    worksheet: [{ name: 'wa3.pdf', type: 'application/pdf' }],
    working: [
      { name: 'w1.jpg', type: 'image/jpeg' },
      { name: 'w2.png', type: 'image/png' },
      { name: 'w3.heic', type: 'image/heic' },
    ],
    answers: [{ name: 'ans.pdf', type: 'application/pdf' }],
  });
  assert.equal(notes, 'Worksheet: 1 PDF. Working: 3 photos. Answer key: 1 PDF.');
});

test('validateUploadLimits enforces 30 files, 14 MB per file, and 14 MB combined total', () => {
  const manyFiles = Array.from({ length: 31 }, (_, i) => ({
    name: `p${i}.jpg`,
    type: 'image/jpeg',
    size: 1000,
  }));
  const tooMany = validateUploadLimits(manyFiles);
  assert.equal(tooMany.valid, false);
  assert.match(tooMany.error || '', /30 files/i);

  const singleTooBig = validateUploadLimits([
    { name: 'huge.pdf', type: 'application/pdf', size: MAX_FILE_BYTES + 10 },
  ]);
  assert.equal(singleTooBig.valid, false);
  assert.match(singleTooBig.error || '', /14 MB per-file/i);

  const combinedTooBig = validateUploadLimits([
    { name: 'a.pdf', type: 'application/pdf', size: 8 * 1024 * 1024 },
    { name: 'b.pdf', type: 'application/pdf', size: 7 * 1024 * 1024 },
  ]);
  assert.equal(combinedTooBig.valid, false);
  assert.match(combinedTooBig.error || '', /14 MB combined/i);

  const valid = validateUploadLimits([
    { name: 'a.pdf', type: 'application/pdf', size: 4 * 1024 * 1024 },
  ]);
  assert.equal(valid.valid, true);
});

test('buildGradeFormData sends repeated bucket fields, optional title only when typed, and pageNotes', () => {
  const f1 = new File(['pdf'], 'sheet1.pdf', { type: 'application/pdf' });
  const f2 = new File(['img'], 'work1.jpg', { type: 'image/jpeg' });
  const f3 = new File(['img'], 'work2.jpg', { type: 'image/jpeg' });
  const f4 = new File(['pdf'], 'key.pdf', { type: 'application/pdf' });

  const withTitle = buildGradeFormData({
    worksheet: [f1],
    working: [f2, f3],
    answers: [f4],
    subject: 'A Maths',
    title: '  Evergreen Sec 3 WA3 Revision  ',
    pageNotes: 'Worksheet: 1 PDF. Working: 2 photos. Answer key: 1 PDF.',
  });

  assert.equal(withTitle.getAll('worksheet').length, 1);
  assert.equal(withTitle.getAll('working').length, 2);
  assert.equal(withTitle.getAll('answers').length, 1);
  assert.equal(withTitle.get('subject'), 'A Maths');
  assert.equal(withTitle.get('title'), 'Evergreen Sec 3 WA3 Revision');
  assert.equal(
    withTitle.get('pageNotes'),
    'Worksheet: 1 PDF. Working: 2 photos. Answer key: 1 PDF.'
  );

  const withoutTitle = buildGradeFormData({
    worksheet: [f1],
    working: [],
    answers: [],
    subject: 'E Maths',
    title: '   ',
    pageNotes: 'Worksheet: 1 PDF.',
  });
  assert.equal(withoutTitle.has('title'), false);
});

test('wakeUpMarkingServer retries /api/health with Bearer auth until OK', async () => {
  let healthCalls = 0;
  let lastAuth = '';

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(String(input), `${API_BASE_URL}/api/health`);
    lastAuth = new Headers(init?.headers).get('Authorization') || '';
    healthCalls += 1;
    if (healthCalls < 3) {
      return new Response('booting', { status: 503 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  await wakeUpMarkingServer({
    fetchImpl: mockFetch,
    getToken: async () => 'id-tok',
    retryIntervalMs: 0,
    maxWaitMs: 5000,
  });

  assert.equal(healthCalls, 3);
  assert.equal(lastAuth, 'Bearer id-tok');
});

test('gradePaperApi wakes server, retries once after network drop + health check, and preserves warnings/unscored', async () => {
  const calls: string[] = [];
  const stages: string[] = [];
  let gradeAttempts = 0;

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || 'GET';
    calls.push(`${method} ${url}`);

    if (url.endsWith('/api/health')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (url.endsWith('/api/grade')) {
      gradeAttempts += 1;
      if (gradeAttempts === 1) {
        throw new TypeError('Failed to fetch');
      }
      return new Response(
        JSON.stringify({
          id: 'paper-new',
          subject: 'A Maths',
          title: 'WA3 Revision',
          createdAt: '2026-12-17T12:00:00.000Z',
          marks: 42,
          max: 50,
          unscored: 2,
          warnings: ['Skipped notes.docx: not a PDF or image'],
          questions: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  const result = await gradePaperApi(
    {
      worksheet: [new File(['pdf'], 'wa3.pdf', { type: 'application/pdf' })],
      working: [],
      answers: [],
      subject: 'A Maths',
      pageNotes: 'Worksheet: 1 PDF.',
      onStageChange: (s) => stages.push(s),
    },
    {
      fetchImpl: mockFetch,
      getToken: async () => 'tok-123',
      healthRetryIntervalMs: 0,
      networkRetryDelayMs: 0,
    }
  );

  assert.equal(result.id, 'paper-new');
  assert.equal(result.unscored, 2);
  assert.deepEqual(result.warnings, ['Skipped notes.docx: not a PDF or image']);
  assert.deepEqual(calls, [
    `GET ${API_BASE_URL}/api/health`,
    `POST ${API_BASE_URL}/api/grade`,
    `GET ${API_BASE_URL}/api/health`,
    `POST ${API_BASE_URL}/api/grade`,
  ]);
  assert.deepEqual(stages, ['waking', 'marking', 'retrying', 'marking']);
});

test('updatePaperTitleApi sends PATCH /api/papers/:id with JSON title and Bearer token', async () => {
  let capturedMethod = '';
  let capturedContentType = '';
  let capturedBody = '';
  let capturedAuth = '';

  const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    capturedMethod = init?.method || '';
    const headers = new Headers(init?.headers);
    capturedContentType = headers.get('Content-Type') || '';
    capturedAuth = headers.get('Authorization') || '';
    capturedBody = String(init?.body || '');
    return new Response(
      JSON.stringify({
        id: 'p1',
        subject: 'A Maths',
        title: 'Renamed Paper',
        createdAt: '2026-12-17T12:00:00.000Z',
        marks: 40,
        max: 50,
        unscored: 0,
        warnings: [],
        questions: [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const updated = await updatePaperTitleApi('p1', '  Renamed Paper  ', {
    fetchImpl: mockFetch,
    getToken: async () => 'tok-patch',
    retryDelayMs: 0,
  });

  assert.equal(capturedMethod, 'PATCH');
  assert.equal(capturedContentType, 'application/json');
  assert.equal(capturedAuth, 'Bearer tok-patch');
  assert.deepEqual(JSON.parse(capturedBody), { title: 'Renamed Paper' });
  assert.equal(updated.title, 'Renamed Paper');
});

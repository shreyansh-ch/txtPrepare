import 'dotenv/config';
import express from 'express';
import http from 'http';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  gradePdfWithGemini,
  isRetryableModelError,
  synthesizeOverallFeedbackWithGemini,
} from './src/backend/geminiService.ts';
import {
  buildLocalOverallFeedback,
  isSupportedMathSubject,
  normalizeMathSubject,
} from './src/backend/analytics.ts';
import type {
  GradedPaper,
  LongitudinalMemorySummary,
  ReadinessMetrics,
  SubjectFilter,
} from './src/backend/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max PDF size
  },
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype === 'application/pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are accepted for E Maths and A Maths paper grading.'));
    }
  },
});

function isPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function parseSafeLongitudinalMemory(raw: unknown): LongitudinalMemorySummary | undefined {
  if (!raw) return undefined;
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw.slice(0, 12000)) : raw;
    if (!obj || typeof obj !== 'object') return undefined;
    const rec = obj as Record<string, unknown>;
    return {
      subjectScope:
        rec.subjectScope === 'E Maths' || rec.subjectScope === 'A Maths'
          ? rec.subjectScope
          : 'Combined',
      totalPapersGraded: Math.max(0, Math.min(200, Number(rec.totalPapersGraded) || 0)),
      recurringWeaknesses: Array.isArray(rec.recurringWeaknesses)
        ? (rec.recurringWeaknesses as LongitudinalMemorySummary['recurringWeaknesses']).slice(0, 10)
        : [],
      recentScores: Array.isArray(rec.recentScores)
        ? (rec.recentScores as LongitudinalMemorySummary['recentScores']).slice(0, 8)
        : [],
    };
  } catch {
    return undefined;
  }
}

function formatUpstreamError(
  err: unknown,
  fallbackMessage: string,
  serviceLabel = 'AI service'
): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : fallbackMessage;
  const errName = err instanceof Error ? err.name : '';
  let cleanMessage = rawMessage;

  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string } };
    if (typeof parsed?.error?.message === 'string' && parsed.error.message.trim()) {
      cleanMessage = parsed.error.message.trim();
    }
  } catch {
    // Keep rawMessage when it is already plain text
  }

  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected. Please verify your API key in Settings > Secrets and try again.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Wait a moment or attach a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (
    errName === 'TimeoutError' ||
    errName === 'AbortError' ||
    rawMessage.includes('503') ||
    rawMessage.includes('UNAVAILABLE') ||
    rawMessage.includes('DEADLINE_EXCEEDED')
  ) {
    return {
      status: 503,
      message: `The ${serviceLabel} is temporarily busy due to high demand. Please retry in a few seconds.`,
    };
  }
  return { status: 500, message: cleanMessage || fallbackMessage };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'txtPrepare', subjects: ['E Maths', 'A Maths'] });
  });

  // Multimodal PDF OCR, Handwriting Recognition & Strict Grading API (E Maths / A Maths only)
  app.post('/api/grade', upload.single('paper'), async (req, res) => {
    try {
      const rawSubject = req.body?.subject;
      if (!isSupportedMathSubject(rawSubject)) {
        return res.status(400).json({
          error: 'Invalid subject. Only "E Maths" and "A Maths" are supported.',
        });
      }
      const subject = normalizeMathSubject(rawSubject);

      let pdfBase64 = '';
      let fileName = 'exam-paper.pdf';
      let contextNotes = '';

      if (req.file) {
        if (!isPdfBuffer(req.file.buffer)) {
          return res.status(400).json({
            error: 'The uploaded file does not appear to be a valid PDF document.',
          });
        }
        pdfBase64 = req.file.buffer.toString('base64');
        fileName = (req.file.originalname || 'exam-paper.pdf').slice(0, 180);
        contextNotes =
          typeof req.body?.contextNotes === 'string'
            ? req.body.contextNotes.trim().slice(0, 1000)
            : '';
      } else if (
        req.body &&
        typeof req.body.pdfBase64 === 'string' &&
        req.body.pdfBase64.length > 0
      ) {
        pdfBase64 = req.body.pdfBase64;
        fileName =
          typeof req.body.fileName === 'string'
            ? req.body.fileName.slice(0, 180)
            : 'exam-paper.pdf';
        contextNotes =
          typeof req.body.contextNotes === 'string'
            ? req.body.contextNotes.trim().slice(0, 1000)
            : '';
      } else {
        return res.status(400).json({
          error: 'Please attach a completed PDF exam paper before submitting for grading.',
        });
      }

      const longitudinalMemory = parseSafeLongitudinalMemory(req.body?.longitudinalMemory);

      const graded = await gradePdfWithGemini({
        pdfBase64,
        fileName,
        subject,
        contextNotes,
        longitudinalMemory,
      });

      return res.json(graded);
    } catch (err: unknown) {
      console.error('Error in /api/grade:', err);
      const { status, message } = formatUpstreamError(
        err,
        'Failed to grade exam paper.',
        'grading model'
      );
      return res.status(status).json({ error: message });
    }
  });

  // All-Around Total Feedback Synthesis API (Combined / E Maths / A Maths)
  app.post('/api/overall-feedback', async (req, res) => {
    try {
      const body = req.body || {};
      const filter: SubjectFilter =
        body.filter === 'E Maths' || body.filter === 'A Maths' ? body.filter : 'Combined';
      const papers = Array.isArray(body.papers) ? (body.papers as GradedPaper[]) : [];
      const metrics = body.metrics as ReadinessMetrics | undefined;
      const memorySummary = parseSafeLongitudinalMemory(body.memorySummary) ?? {
        subjectScope: filter,
        totalPapersGraded: papers.length,
        recurringWeaknesses: [],
        recentScores: [],
      };

      if (papers.length === 0 || !metrics) {
        return res.status(400).json({
          error: 'At least one graded paper is required to synthesize overall feedback.',
        });
      }

      try {
        const synthesized = await synthesizeOverallFeedbackWithGemini({
          filter,
          papers,
          metrics,
          memorySummary,
        });
        return res.json({ ...synthesized, synthesizedBy: 'gemini' });
      } catch (geminiErr: unknown) {
        if (isRetryableModelError(geminiErr)) {
          console.warn(
            'Gemini models busy during /api/overall-feedback; serving local analytics synthesis from graded papers.'
          );
          const localSynthesis = buildLocalOverallFeedback({
            filter,
            papers,
            metrics,
            memorySummary,
          });
          return res.json({ ...localSynthesis, synthesizedBy: 'analytics' });
        }
        throw geminiErr;
      }
    } catch (err: unknown) {
      console.error('Error in /api/overall-feedback:', err);
      const { status, message } = formatUpstreamError(
        err,
        'Failed to synthesize overall feedback.',
        'study insights model'
      );
      return res.status(status).json({ error: message });
    }
  });

  // Multer & JSON error handler
  app.use(
    (err: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Invalid request payload.' });
      }
      return next();
    }
  );

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`txtPrepare Maths Grader listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

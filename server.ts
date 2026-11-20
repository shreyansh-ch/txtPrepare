import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Use gemini-4-hydrogen (active free-tier Gemini 4 Flash model, ThinkingLevel.HIGH)
// for strict PDF marking and tactical prescription synthesis.
const GRADING_MODEL = 'gemini-4-hydrogen';
const PRESCRIPTION_MODEL = 'gemini-4-hydrogen';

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

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max PDF size
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are accepted for exam paper marking.'));
    }
  },
});

const CHIEF_EXAMINER_SYSTEM_PROMPT = `You are an uncompromising SEAB Singapore O-Level and 2027 SEC (G3) Chief Examiner.
You are marking a student's uploaded practice or examination PDF (which may contain handwritten workings, iPad Apple Pencil annotations, typed responses, or partially completed exam scripts).

UNCOMPROMISING SEAB MARKING STANDARDS:
1. Pure Sciences (Pure Physics 6091/K323, Pure Chemistry 6092/K324, Pure Biology 6093/K325):
   - Award 0 marks for vague, hand-waving, or incomplete explanations that miss exact SEAB marking keywords and causal links.
   - Example Physics: Must explicitly state "rate of change of magnetic flux linkage", "overcome intermolecular forces of attraction", "zero resultant force -> zero acceleration".
   - Example Chemistry: Penalize to 0 marks if a student claims covalent bonds break when melting simple molecular substances; require "weak intermolecular forces of attraction", exact oxidation-state changes, and selective discharge criteria.
   - Example Biology: Require "net movement of water molecules from a region of higher water potential to lower water potential across a partially permeable membrane", "active site loses its specific 3D conformation", etc.
2. Mathematics (E-Math 4052/K310, A-Math 4049/K341):
   - Deduct method or accuracy marks strictly for missing method steps, omitted geometric reasons (e.g., tangent perpendicular to radius, angles in opposite segments), missing second-derivative tests, wrong units, unsimplified expressions, or failing to round non-exact numerical answers to 3 significant figures (or 1 decimal place for angles in degrees).
3. Metadata Standardization & Difficulty Weighting:
   - Infer and standardize the paper title cleanly (e.g., "ACS(I) Prelim 2025 Pure Physics Paper 2", "O-Level E-Math Paper 1 2024", "Raffles Institution Prelim 2025 A-Math Paper 1").
   - Classify subject strictly as one of: "E-Math", "A-Math", "Pure Physics", "Pure Chemistry", "Pure Biology".
   - Classify paperType cleanly (e.g., "Top-School Prelim", "Standard Prelim", "O-Level Past Paper", "Weighted Assessment", "Topical Worksheet").
   - Assign difficultyWeight strictly between 0.85 and 1.25:
     * Top-school prelims (ACS(I), Raffles, Nanyang, Cedar, Victoria, Hwa Chong, Dunman High, Nan Hua, Methodist Girls', SCGS, St Nicholas, River Valley, Catholic High): 1.20 (up to 1.25 for exceptionally challenging prelims)
     * Standard prelims or National O-Level / SEC past papers: 1.10
     * Weighted Assessments (WA1/WA2/WA3): 1.00
     * Topical worksheets / drills: 0.85
4. Respect any user-supplied context notes (e.g., "Mark Paper 2 only, I skipped Q11") when determining max_marks and graded scope.
5. Return ONLY valid JSON matching the exact responseSchema. Ensure percentage = round((marks_awarded / max_marks) * 100, 1).`;

const PRESCRIPTION_SYSTEM_PROMPT = `You are a calm, direct, high-precision Singapore O-Level and 2027 SEC (G3) STEM Academic Strategist.
Synthesize the student's logged paper history, difficulty-weighted readiness, scores, and recurring weak_chapters into an uncompromising, immediately actionable tactical prescription.
Be concise, editorial, and concrete — zero fluff, zero motivational clichés, zero filler.
Explicitly state:
1. A sharp single-sentence headline directive.
2. What exact type of papers to do next (e.g. timed full Paper 2 prelims vs. targeted topical drills, and which subjects).
3. Which specific STEM chapters to prioritize immediately (3 to 5 concrete entries).
4. Which recurring exam-technique habits are costing marks (3 to 4 concrete entries).`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'txtPrepare' });
  });

  // Server-side Strict Grading API
  app.post('/api/grade', upload.single('paper'), async (req, res) => {
    try {
      let pdfBase64 = '';
      let fileName = 'exam-paper.pdf';
      let contextNotes = '';

      if (req.file) {
        pdfBase64 = req.file.buffer.toString('base64');
        fileName = req.file.originalname || 'exam-paper.pdf';
        contextNotes = typeof req.body?.contextNotes === 'string' ? req.body.contextNotes.trim() : '';
      } else if (req.body && typeof req.body.pdfBase64 === 'string' && req.body.pdfBase64.length > 0) {
        pdfBase64 = req.body.pdfBase64;
        fileName = typeof req.body.fileName === 'string' ? req.body.fileName : 'exam-paper.pdf';
        contextNotes = typeof req.body.contextNotes === 'string' ? req.body.contextNotes.trim() : '';
      } else {
        return res.status(400).json({ error: 'Please attach a PDF exam paper before submitting for marking.' });
      }

      const ai = getGeminiClient();

      const promptParts = [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: pdfBase64,
          },
        },
        {
          text: [
            `Uploaded filename: ${fileName}`,
            contextNotes
              ? `Student context / marking scope instructions: ${contextNotes}`
              : 'Student context: Mark the entire attempted script strictly under SEAB O-Level / 2027 SEC G3 marking standards.',
            'Inspect every page, equation, diagram, and written explanation thoroughly. Produce the structured JSON marking breakdown.',
          ].join('\n\n'),
        },
      ];

      const response = await ai.models.generateContent({
        model: GRADING_MODEL,
        contents: { parts: promptParts },
        config: {
          systemInstruction: CHIEF_EXAMINER_SYSTEM_PROMPT,
          maxOutputTokens: 32768,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Standardized paper title, e.g. ACS(I) Prelim 2025 Pure Physics Paper 2',
              },
              subject: {
                type: Type.STRING,
                enum: ['E-Math', 'A-Math', 'Pure Physics', 'Pure Chemistry', 'Pure Biology'],
              },
              paper_type: {
                type: Type.STRING,
                description: 'Top-School Prelim, Standard Prelim, O-Level Past Paper, Weighted Assessment, or Topical Worksheet',
              },
              difficulty_weight: {
                type: Type.NUMBER,
                description: 'Difficulty multiplier between 0.85 and 1.25',
              },
              questions_correct: {
                type: Type.INTEGER,
              },
              questions_wrong: {
                type: Type.INTEGER,
              },
              marks_awarded: {
                type: Type.NUMBER,
              },
              max_marks: {
                type: Type.NUMBER,
              },
              percentage: {
                type: Type.NUMBER,
              },
              weak_chapters: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              strict_feedback: {
                type: Type.STRING,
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
                    diagnosis: { type: Type.STRING },
                  },
                  required: ['q_number', 'topic', 'marks_awarded', 'max_marks', 'is_correct', 'diagnosis'],
                },
              },
            },
            required: [
              'title',
              'subject',
              'paper_type',
              'difficulty_weight',
              'questions_correct',
              'questions_wrong',
              'marks_awarded',
              'max_marks',
              'percentage',
              'weak_chapters',
              'strict_feedback',
              'question_breakdown',
            ],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'The grading model returned an empty response. Please try again.' });
      }

      const parsed = JSON.parse(rawText);

      // Map snake_case API output cleanly to application schema while also preserving snake_case keys
      const normalized = {
        title: parsed.title,
        subject: parsed.subject,
        paperType: parsed.paper_type,
        difficultyWeight: parsed.difficulty_weight,
        questionsCorrect: parsed.questions_correct,
        questionsWrong: parsed.questions_wrong,
        marksAwarded: parsed.marks_awarded,
        maxMarks: parsed.max_marks,
        percentage: parsed.percentage,
        weakChapters: parsed.weak_chapters || [],
        strictFeedback: parsed.strict_feedback || '',
        questionBreakdown: Array.isArray(parsed.question_breakdown)
          ? parsed.question_breakdown.map((q: Record<string, unknown>) => ({
              qNumber: String(q.q_number ?? ''),
              topic: String(q.topic ?? ''),
              marksAwarded: Number(q.marks_awarded ?? 0),
              maxMarks: Number(q.max_marks ?? 1),
              isCorrect: Boolean(q.is_correct),
              diagnosis: String(q.diagnosis ?? ''),
            }))
          : [],
        contextNotes,
      };

      return res.json(normalized);
    } catch (err: unknown) {
      console.error('Error in /api/grade:', err);
      const message = err instanceof Error ? err.message : 'Failed to grade exam paper.';
      const status = message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
        ? 403
        : message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      return res.status(status).json({ error: message });
    }
  });

  // AI Tactical Prescription Synthesis API (powered by gemini-4-hydrogen)
  app.post('/api/prescription', async (req, res) => {
    try {
      const { papers, readinessPercentage } = req.body || {};
      if (!Array.isArray(papers) || papers.length === 0) {
        return res.status(400).json({ error: 'At least one logged paper is required to synthesize a tactical prescription.' });
      }

      const ai = getGeminiClient();

      const compactHistory = papers.slice(0, 20).map((p: Record<string, unknown>) => ({
        title: p.title,
        subject: p.subject,
        paperType: p.paperType,
        difficultyWeight: p.difficultyWeight,
        marks: `${p.marksAwarded}/${p.maxMarks}`,
        percentage: p.percentage,
        weakChapters: p.weakChapters,
        strictFeedback: String(p.strictFeedback || '').slice(0, 350),
        date: p.createdAt,
      }));

      const response = await ai.models.generateContent({
        model: PRESCRIPTION_MODEL,
        contents: `Current difficulty-weighted readiness: ${readinessPercentage ?? 'N/A'}%\n\nLogged marked papers (reverse chronological):\n${JSON.stringify(compactHistory, null, 2)}`,
        config: {
          systemInstruction: PRESCRIPTION_SYSTEM_PROMPT,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'One direct, actionable tactical directive sentence.',
              },
              nextPaperStrategy: {
                type: Type.STRING,
                description: '2-3 crisp sentences detailing what exact type of papers to attempt next.',
              },
              priorityChapters: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-5 prioritized STEM chapters with specific sub-skill focus.',
              },
              recurringHabits: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3-4 specific exam habits costing marks across logged papers.',
              },
            },
            required: ['headline', 'nextPaperStrategy', 'priorityChapters', 'recurringHabits'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Tactical prescription model returned an empty response.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err: unknown) {
      console.error('Error in /api/prescription:', err);
      const message = err instanceof Error ? err.message : 'Failed to generate tactical prescription.';
      return res.status(500).json({ error: message });
    }
  });

  // Multer & JSON error handler
  app.use((err: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Invalid request payload.' });
    }
    return next();
  });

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
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`txtPrepare server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const MAX_RESUME_CHARS = 60000;
const MAX_JD_CHARS = 30000;
const MAX_ROLE_CHARS = 160;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function getErrorStatusAndCode(error: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const errObj = error as { status?: number; code?: number; message?: string } | undefined;
  const rawMessage = errObj?.message || 'Unable to complete AI analysis.';
  const statusHint = errObj?.status ?? errObj?.code;

  if (statusHint === 429 || /RESOURCE_EXHAUSTED|429|quota|rate limit/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'AI analysis rate limit reached. Please wait a moment and retry, or review the local ATS analysis below.',
    };
  }
  if (
    statusHint === 401 ||
    statusHint === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|403/i.test(rawMessage)
  ) {
    return {
      status: 503,
      code: 'AI_CONFIG_ERROR',
      message: 'AI service configuration could not be verified. Check Settings > Secrets for GEMINI_API_KEY.',
    };
  }
  return {
    status: 502,
    code: 'AI_UPSTREAM_ERROR',
    message: 'The AI analysis service encountered a temporary error. Local ATS scoring is still available.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const parsed = getErrorStatusAndCode(error);
      if (parsed.status === 429 || parsed.status === 503 || attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.INTEGER,
      description: 'Overall ATS and recruiter readiness score from 0 to 100.',
    },
    readinessLabel: {
      type: Type.STRING,
      description:
        'Must be one of: "Strong Match", "Good Foundation", "Needs Optimization", "Significant Gaps".',
    },
    summary: {
      type: Type.STRING,
      description:
        'Concise 2-sentence executive summary explaining key strengths and highest-leverage improvements.',
    },
    subScores: {
      type: Type.OBJECT,
      properties: {
        formatting: { type: Type.INTEGER, description: 'ATS formatting and structure score 0-100.' },
        keywords: { type: Type.INTEGER, description: 'Keyword and skill alignment score 0-100.' },
        impact: { type: Type.INTEGER, description: 'Action verbs and quantified impact score 0-100.' },
        clarity: { type: Type.INTEGER, description: 'Clarity, conciseness, and readability score 0-100.' },
      },
      required: ['formatting', 'keywords', 'impact', 'clarity'],
    },
    matchedKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 18 high-value skills/keywords clearly present in the resume.',
    },
    missingKeywords: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          sectionHint: {
            type: Type.STRING,
            description: 'Short placement recommendation, e.g. "Skills & Experience bullets".',
          },
          reason: {
            type: Type.STRING,
            description: 'One concise sentence on why this keyword matters for the target role.',
          },
        },
        required: ['keyword', 'sectionHint', 'reason'],
      },
      description: 'Up to 12 missing or underrepresented high-impact keywords from the JD or target role.',
    },
    sectionFeedback: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: 'One of: "summary", "experience", "skills", "education".',
          },
          title: {
            type: Type.STRING,
            description: 'One of: "Summary", "Work Experience", "Skills", "Education & Projects".',
          },
          score: { type: Type.INTEGER, description: 'Section score 0-100.' },
          worksWell: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-3 specific strengths observed in this section of the resume.',
          },
          rewrites: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                before: {
                  type: Type.STRING,
                  description: 'Actual line/bullet or missing element from the candidate resume.',
                },
                after: {
                  type: Type.STRING,
                  description: 'High-impact ATS-friendly suggested rewrite with clear action verb and measurable outcome.',
                },
                rationale: {
                  type: Type.STRING,
                  description: 'Short explanation of why the rewrite improves ATS and recruiter impact.',
                },
              },
              required: ['before', 'after', 'rationale'],
            },
            description: '1-3 concrete Before vs. After rewrites for this section.',
          },
        },
        required: ['id', 'title', 'score', 'worksWell', 'rewrites'],
      },
      description: 'Exactly 4 section feedback entries covering summary, experience, skills, and education.',
    },
  },
  required: [
    'overallScore',
    'readinessLabel',
    'summary',
    'subScores',
    'matchedKeywords',
    'missingKeywords',
    'sectionFeedback',
  ],
};

function clampScore(value: unknown, fallback = 70): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(0, Math.min(100, n));
}

function deriveReadinessLabel(
  score: number,
  rawLabel?: string
): 'Strong Match' | 'Good Foundation' | 'Needs Optimization' | 'Significant Gaps' {
  const allowed = new Set([
    'Strong Match',
    'Good Foundation',
    'Needs Optimization',
    'Significant Gaps',
  ]);
  if (rawLabel && allowed.has(rawLabel)) {
    return rawLabel as 'Strong Match' | 'Good Foundation' | 'Needs Optimization' | 'Significant Gaps';
  }
  if (score >= 80) return 'Strong Match';
  if (score >= 65) return 'Good Foundation';
  if (score >= 45) return 'Needs Optimization';
  return 'Significant Gaps';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const body = req.body as {
      resumeText?: unknown;
      jobDescription?: unknown;
      targetRole?: unknown;
    } | null;

    if (!body || typeof body.resumeText !== 'string') {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please provide resume text to analyze.',
      });
      return;
    }

    const resumeText = body.resumeText.trim();
    if (resumeText.length < 40) {
      res.status(400).json({
        code: 'RESUME_TOO_SHORT',
        error: 'Resume content is too short. Please paste at least a few lines or upload a complete file.',
      });
      return;
    }

    if (resumeText.length > MAX_RESUME_CHARS) {
      res.status(400).json({
        code: 'RESUME_TOO_LONG',
        error: `Resume exceeds the ${MAX_RESUME_CHARS.toLocaleString()} character limit.`,
      });
      return;
    }

    const jobDescription =
      typeof body.jobDescription === 'string'
        ? body.jobDescription.trim().slice(0, MAX_JD_CHARS)
        : '';
    const targetRole =
      typeof body.targetRole === 'string'
        ? body.targetRole.trim().slice(0, MAX_ROLE_CHARS)
        : '';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        error:
          'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets to enable AI rewrites.',
      });
      return;
    }

    const roleContext = targetRole || 'General / Closest role inferred from resume';
    const jdContext = jobDescription
      ? jobDescription
      : `No full job description provided. Infer standard industry ATS benchmarks and high-impact keywords for the target role: "${roleContext}".`;

    const prompt = [
      'Analyze the candidate resume against the target role and job description.',
      `Target Role: ${roleContext}`,
      '',
      '--- JOB DESCRIPTION ---',
      jdContext,
      '',
      '--- CANDIDATE RESUME ---',
      resumeText,
      '',
      'Instructions:',
      '1. Score fairly and realistically based on actual evidence in the resume text.',
      '2. Reference real phrases or bullets from the resume in the "before" fields of sectionFeedback.',
      '3. Make every "after" rewrite concrete, ATS-optimized, and quantified where honest (use realistic bracketed placeholders like [X%] only if the resume gives no metric at all).',
      '4. Ensure sectionFeedback contains all 4 sections in order: summary, experience, skills, education.',
      '5. Keep summary strictly to 2 crisp, editorial sentences.',
    ].join('\n');

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert executive recruiter and ATS systems architect. Return strictly valid JSON matching the provided schema. Never invent candidate employers or fake degrees; rewrite existing bullets for clarity, keywords, and measurable impact.',
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          code: 'EMPTY_AI_RESPONSE',
          error: 'The AI service returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        overallScore?: number;
        readinessLabel?: string;
        summary?: string;
        subScores?: Partial<Record<'formatting' | 'keywords' | 'impact' | 'clarity', number>>;
        matchedKeywords?: string[];
        missingKeywords?: Array<{ keyword: string; sectionHint: string; reason: string }>;
        sectionFeedback?: Array<{
          id: string;
          title: string;
          score: number;
          worksWell: string[];
          rewrites: Array<{ before: string; after: string; rationale: string }>;
        }>;
      };

      const subScores = {
        formatting: clampScore(parsed.subScores?.formatting, 75),
        keywords: clampScore(parsed.subScores?.keywords, 70),
        impact: clampScore(parsed.subScores?.impact, 70),
        clarity: clampScore(parsed.subScores?.clarity, 75),
      };

      const overallScore = clampScore(
        parsed.overallScore,
        Math.round(
          subScores.formatting * 0.25 +
            subScores.keywords * 0.35 +
            subScores.impact * 0.25 +
            subScores.clarity * 0.15
        )
      );

      const defaultSections: Array<{ id: 'summary' | 'experience' | 'skills' | 'education'; title: string }> = [
        { id: 'summary', title: 'Summary' },
        { id: 'experience', title: 'Work Experience' },
        { id: 'skills', title: 'Skills' },
        { id: 'education', title: 'Education & Projects' },
      ];

      const incomingSections = Array.isArray(parsed.sectionFeedback) ? parsed.sectionFeedback : [];
      const normalizedSections = defaultSections.map((def) => {
        const match = incomingSections.find(
          (item) => item.id === def.id || item.title.toLowerCase().includes(def.id)
        );
        return {
          id: def.id,
          title: def.title,
          score: clampScore(match?.score, overallScore),
          worksWell: Array.isArray(match?.worksWell) ? match.worksWell.slice(0, 4) : [],
          rewrites: Array.isArray(match?.rewrites) ? match.rewrites.slice(0, 3) : [],
        };
      });

      res.json({
        overallScore,
        readinessLabel: deriveReadinessLabel(overallScore, parsed.readinessLabel),
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : 'Resume evaluated against ATS structure, keyword alignment, and quantified impact benchmarks.',
        subScores,
        matchedKeywords: Array.isArray(parsed.matchedKeywords)
          ? parsed.matchedKeywords.filter((k) => typeof k === 'string' && k.trim()).slice(0, 20)
          : [],
        missingKeywords: Array.isArray(parsed.missingKeywords)
          ? parsed.missingKeywords
              .filter((item) => item && typeof item.keyword === 'string' && item.keyword.trim())
              .slice(0, 14)
          : [],
        sectionFeedback: normalizedSections,
      });
    } catch (error) {
      const mapped = getErrorStatusAndCode(error);
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.message,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

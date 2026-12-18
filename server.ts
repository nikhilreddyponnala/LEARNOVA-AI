import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText } from 'unpdf';
import { GoogleGenAI } from '@google/genai';
import { Server as SocketIOServer } from 'socket.io';
import type {
  ArenaParticipant,
  ArenaRoomState,
  CompetitiveQuestion,
  DifficultyLevel,
  DoubtResponse,
  FlashcardItem,
  InterviewQuestion,
  MindMapData,
  QuizQuestion,
  StructuredNotes,
  StudyPlanTask,
} from './src/types/learnova.ts';

const PORT = 3000;
const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: '*' },
});

app.use(express.json({ limit: '4mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleGeminiError(err: unknown, res: express.Response) {
  console.error('Gemini API error:', err);
  const message = err instanceof Error ? err.message : 'AI service error';
  const statusMatch = message.match(/\b(400|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  res.status(status).json({
    error: message,
    aiConfigured: Boolean(getGeminiClient()),
  });
}

const QUIZ_QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    question: { type: 'string' },
    options: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 4 distinct multiple-choice answer options.',
    },
    correctIndex: {
      type: 'integer',
      description: 'Zero-based index (0, 1, 2, or 3) of the single correct option.',
    },
    conceptTag: { type: 'string' },
    correctExplanation: { type: 'string' },
    underlyingConcept: { type: 'string' },
    optionExplanations: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 4 explanations, one per option index 0-3 explaining why it is right or wrong.',
    },
    example: { type: 'string' },
    relatedConcepts: {
      type: 'array',
      items: { type: 'string' },
    },
    hints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 3 progressive hints: [small clue, conceptual clue, example-based clue].',
    },
    sourceLabel: {
      type: 'string',
      description: 'Exact section/page reference from user content if present, otherwise empty string.',
    },
  },
  required: [
    'question',
    'options',
    'correctIndex',
    'conceptTag',
    'correctExplanation',
    'underlyingConcept',
    'optionExplanations',
    'example',
    'relatedConcepts',
    'hints',
  ],
};

function normalizeQuizQuestions(
  rawList: any[],
  difficulty: DifficultyLevel,
  sourceFileName?: string
): QuizQuestion[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const result: QuizQuestion[] = [];

  for (const item of rawList) {
    if (!item || typeof item.question !== 'string') continue;
    const key = item.question.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const rawOpts = Array.isArray(item.options) ? item.options.map((o: unknown) => String(o).trim()).filter(Boolean) : [];
    if (rawOpts.length < 4) continue;
    const options: [string, string, string, string] = [rawOpts[0], rawOpts[1], rawOpts[2], rawOpts[3]];

    const idxNum = Number(item.correctIndex);
    const correctIndex: 0 | 1 | 2 | 3 =
      idxNum === 0 || idxNum === 1 || idxNum === 2 || idxNum === 3 ? idxNum : 0;

    const rawExps = Array.isArray(item.optionExplanations)
      ? item.optionExplanations.map((e: unknown) => String(e).trim())
      : [];
    const optionExplanations: [string, string, string, string] = [
      rawExps[0] || (correctIndex === 0 ? item.correctExplanation || 'This option is correct.' : 'This option does not accurately reflect the concept.'),
      rawExps[1] || (correctIndex === 1 ? item.correctExplanation || 'This option is correct.' : 'This option does not accurately reflect the concept.'),
      rawExps[2] || (correctIndex === 2 ? item.correctExplanation || 'This option is correct.' : 'This option does not accurately reflect the concept.'),
      rawExps[3] || (correctIndex === 3 ? item.correctExplanation || 'This option is correct.' : 'This option does not accurately reflect the concept.'),
    ];

    const rawHints = Array.isArray(item.hints) ? item.hints.map((h: unknown) => String(h).trim()).filter(Boolean) : [];
    const hints: [string, string, string] = [
      rawHints[0] || `Focus closely on the core idea behind ${item.conceptTag || 'this topic'}.`,
      rawHints[1] || `Recall the underlying mechanism: ${String(item.underlyingConcept || '').slice(0, 120) || 'think about how the pieces interact.'}`,
      rawHints[2] || `Consider a practical case: ${String(item.example || '').slice(0, 120) || 'apply the definition step by step.'}`,
    ];

    const sourceLabel = typeof item.sourceLabel === 'string' ? item.sourceLabel.trim() : '';

    result.push({
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      question: item.question.trim(),
      options,
      correctIndex,
      conceptTag: String(item.conceptTag || 'Core Concept').trim(),
      difficulty,
      correctExplanation: String(item.correctExplanation || optionExplanations[correctIndex]).trim(),
      underlyingConcept: String(item.underlyingConcept || 'Core conceptual principle').trim(),
      optionExplanations,
      example: String(item.example || 'Apply this principle directly to a practical scenario.').trim(),
      relatedConcepts: Array.isArray(item.relatedConcepts)
        ? item.relatedConcepts.map((c: unknown) => String(c).trim()).filter(Boolean).slice(0, 5)
        : [],
      hints,
      sourceRef: sourceLabel
        ? { type: 'source', label: sourceFileName ? `${sourceFileName} · ${sourceLabel}` : sourceLabel }
        : {
            type: 'ai_supplement',
            label: sourceFileName
              ? `Supplemental AI synthesis beyond ${sourceFileName}`
              : 'AI-generated educational synthesis',
          },
    });
  }

  return result;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getGeminiClient()),
    realtimeEnabled: true,
  });
});

// File extraction (PDF, DOCX, TXT)
app.post('/api/extract-file', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.txt' || ext === '.md') {
      const text = file.buffer.toString('utf-8').trim();
      if (!text) {
        return res.status(400).json({ error: 'The uploaded text file is empty.' });
      }
      return res.json({
        fileName: file.originalname,
        sourceType: 'txt',
        text: text.slice(0, 30000),
        pageCount: null,
      });
    }

    if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      const text = result.value.trim();
      if (!text) {
        return res.status(400).json({ error: 'Could not extract readable text from this DOCX file.' });
      }
      return res.json({
        fileName: file.originalname,
        sourceType: 'docx',
        text: text.slice(0, 30000),
        pageCount: null,
      });
    }

    if (ext === '.pdf') {
      const extracted = await extractText(new Uint8Array(file.buffer), { mergePages: false });
      const pages = Array.isArray(extracted.text) ? extracted.text : [String(extracted.text || '')];
      const formatted = pages
        .map((pageText, i) => `[Page ${i + 1}]\n${pageText.trim()}`)
        .filter((p) => p.length > 10)
        .join('\n\n')
        .trim();

      if (!formatted) {
        return res.status(400).json({
          error: 'No selectable text found in this PDF. Try pasting the text or uploading a text-based PDF.',
        });
      }

      return res.json({
        fileName: file.originalname,
        sourceType: 'pdf',
        text: formatted.slice(0, 30000),
        pageCount: extracted.totalPages,
      });
    }

    return res.status(400).json({
      error: 'Unsupported file format. Please upload a PDF, DOCX, or TXT file.',
    });
  } catch (err) {
    console.error('File extraction error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to extract text from uploaded file.',
    });
  }
});

// Unified Study Pack Generation
app.post('/api/study/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      topic = '',
      content = '',
      difficulty = 'Intermediate',
      language = 'English',
      resources = ['notes', 'mindMap', 'quiz', 'flashcards', 'competitive', 'interview'],
      quizCount = 5,
      sourceType = 'concept',
      sourceFileName = '',
    } = req.body as {
      topic?: string;
      content?: string;
      difficulty?: DifficultyLevel;
      language?: string;
      resources?: string[];
      quizCount?: number;
      sourceType?: string;
      sourceFileName?: string;
    };

    const cleanTopic = topic.trim() || 'Study Topic';
    const cleanContent = content.trim().slice(0, 24000);

    if (cleanTopic.length < 2 && cleanContent.length < 10) {
      return res.status(400).json({ error: 'Please provide a topic name or paste educational content.' });
    }

    const safeQuizCount = [5, 10, 15, 20].includes(Number(quizCount)) ? Number(quizCount) : 5;
    const includeNotes = resources.includes('notes');
    const includeMindMap = resources.includes('mindMap');
    const includeQuiz = resources.includes('quiz');
    const includeFlashcards = resources.includes('flashcards');
    const includeCompetitive = resources.includes('competitive');
    const includeInterview = resources.includes('interview');

    const sourceRule = cleanContent
      ? `Source content provided by student (${sourceFileName ? `Document: "${sourceFileName}"` : 'Pasted Notes'}):
"""
${cleanContent}
"""
CRITICAL SOURCE CITATION RULE: Only reference exact [Page N] markers or headings that actually appear in the text above inside sourceLabel. NEVER invent page numbers. If a fact is not in the source text, set sourceLabel to "" (empty string).`
      : 'No external document uploaded; synthesize accurate educational material directly for the topic.';

    const prompt = `Create a comprehensive educational learning package in ${language} for the topic "${cleanTopic}" at ${difficulty} level.
${sourceRule}

Requirements:
${includeNotes ? '- Generate structured notes with introduction, definitions, importantConcepts, subtopics, keyPoints, advantages, disadvantages, realWorldExamples, applications, terminology, importantQuestions, and summary.' : ''}
${includeMindMap ? '- Generate an interactive mindMap with centralTopic and 10-14 hierarchical nodes (1 root node with id "root", 3-4 branch nodes with parentId "root", and subtopic/concept nodes referencing parentId). Every node needs clear description and example.' : ''}
${includeQuiz ? `- Generate exactly ${safeQuizCount} unique multiple-choice quizQuestions. Each question MUST have EXACTLY 4 options, 1 correctIndex (0-3), detailed correctExplanation, underlyingConcept, EXACTLY 4 optionExplanations (one for each option 0-3 explaining why it is right or wrong), example, relatedConcepts, and EXACTLY 3 progressive hints (small clue, conceptual clue, example-based clue).` : ''}
${includeFlashcards ? '- Generate 6-8 high-yield flashcards with front, back, and conceptTag.' : ''}
${includeCompetitive ? '- Generate 3 competitive examination practice MCQs (modeled on GATE/JEE/UPSC conceptual style, clearly AI-generated practice, NOT official past papers) with exactly 4 options and 4 optionExplanations.' : ''}
${includeInterview ? '- Generate 3 technical/conceptual interview questions with idealAnswer, keyTakeaways, and followUpProbe.' : ''}`;

    const schemaProperties: Record<string, unknown> = {};
    const requiredFields: string[] = [];

    if (includeNotes) {
      requiredFields.push('notes');
      schemaProperties.notes = {
        type: 'object',
        properties: {
          introduction: { type: 'string' },
          definitions: {
            type: 'array',
            items: {
              type: 'object',
              properties: { term: { type: 'string' }, definition: { type: 'string' } },
              required: ['term', 'definition'],
            },
          },
          importantConcepts: {
            type: 'array',
            items: {
              type: 'object',
              properties: { title: { type: 'string' }, detail: { type: 'string' } },
              required: ['title', 'detail'],
            },
          },
          subtopics: {
            type: 'array',
            items: {
              type: 'object',
              properties: { title: { type: 'string' }, summary: { type: 'string' } },
              required: ['title', 'summary'],
            },
          },
          keyPoints: { type: 'array', items: { type: 'string' } },
          advantages: { type: 'array', items: { type: 'string' } },
          disadvantages: { type: 'array', items: { type: 'string' } },
          realWorldExamples: {
            type: 'array',
            items: {
              type: 'object',
              properties: { title: { type: 'string' }, scenario: { type: 'string' } },
              required: ['title', 'scenario'],
            },
          },
          applications: { type: 'array', items: { type: 'string' } },
          terminology: {
            type: 'array',
            items: {
              type: 'object',
              properties: { term: { type: 'string' }, meaning: { type: 'string' } },
              required: ['term', 'meaning'],
            },
          },
          importantQuestions: { type: 'array', items: { type: 'string' } },
          summary: { type: 'string' },
        },
        required: [
          'introduction',
          'definitions',
          'importantConcepts',
          'subtopics',
          'keyPoints',
          'advantages',
          'disadvantages',
          'realWorldExamples',
          'applications',
          'terminology',
          'importantQuestions',
          'summary',
        ],
      };
    }

    if (includeMindMap) {
      requiredFields.push('mindMap');
      schemaProperties.mindMap = {
        type: 'object',
        properties: {
          centralTopic: { type: 'string' },
          nodes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                category: { type: 'string', enum: ['root', 'branch', 'subtopic', 'concept'] },
                description: { type: 'string' },
                example: { type: 'string' },
                parentId: { type: 'string' },
              },
              required: ['id', 'label', 'category', 'description'],
            },
          },
        },
        required: ['centralTopic', 'nodes'],
      };
    }

    if (includeQuiz) {
      requiredFields.push('quizQuestions');
      schemaProperties.quizQuestions = {
        type: 'array',
        items: QUIZ_QUESTION_SCHEMA,
      };
    }

    if (includeFlashcards) {
      requiredFields.push('flashcards');
      schemaProperties.flashcards = {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            front: { type: 'string' },
            back: { type: 'string' },
            conceptTag: { type: 'string' },
          },
          required: ['front', 'back', 'conceptTag'],
        },
      };
    }

    if (includeCompetitive) {
      requiredFields.push('competitiveQuestions');
      schemaProperties.competitiveQuestions = {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            ...QUIZ_QUESTION_SCHEMA.properties,
            examOrTrack: { type: 'string' },
            subject: { type: 'string' },
          },
          required: [...QUIZ_QUESTION_SCHEMA.required, 'examOrTrack', 'subject'],
        },
      };
    }

    if (includeInterview) {
      requiredFields.push('interviewQuestions');
      schemaProperties.interviewQuestions = {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            track: { type: 'string' },
            question: { type: 'string' },
            idealAnswer: { type: 'string' },
            keyTakeaways: { type: 'array', items: { type: 'string' } },
            followUpProbe: { type: 'string' },
          },
          required: ['track', 'question', 'idealAnswer', 'keyTakeaways', 'followUpProbe'],
        },
      };
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction:
        'You are Learnova AI, an expert academic educator. Return strictly valid JSON matching the requested schema. Ensure zero duplicate quiz questions, exactly 4 options per MCQ, and accurate explanations.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: schemaProperties,
          required: requiredFields,
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');

    const notes: StructuredNotes | undefined = parsed.notes;
    const mindMap: MindMapData | undefined = parsed.mindMap;
    const quizQuestions = includeQuiz
      ? normalizeQuizQuestions(parsed.quizQuestions, difficulty, sourceFileName)
      : undefined;

    const flashcards: FlashcardItem[] | undefined = includeFlashcards
      ? (parsed.flashcards || []).map((f: any, idx: number) => ({
          id: `fc-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
          front: String(f.front || '').trim(),
          back: String(f.back || '').trim(),
          conceptTag: String(f.conceptTag || cleanTopic).trim(),
          status: 'new',
        }))
      : undefined;

    const competitiveQuestions: CompetitiveQuestion[] | undefined = includeCompetitive
      ? normalizeQuizQuestions(parsed.competitiveQuestions, difficulty, sourceFileName).map((q, idx) => ({
          ...q,
          examOrTrack: String(parsed.competitiveQuestions?.[idx]?.examOrTrack || 'GATE / Concept Exam'),
          subject: String(parsed.competitiveQuestions?.[idx]?.subject || cleanTopic),
          isAiGeneratedPractice: true,
          practiceNotice: 'AI-generated practice question modeled on exam rigor (not an official past paper).',
        }))
      : undefined;

    const interviewQuestions: InterviewQuestion[] | undefined = includeInterview
      ? (parsed.interviewQuestions || []).map((iq: any, idx: number) => ({
          id: `iq-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
          track: String(iq.track || cleanTopic),
          question: String(iq.question || ''),
          difficulty,
          idealAnswer: String(iq.idealAnswer || ''),
          keyTakeaways: Array.isArray(iq.keyTakeaways) ? iq.keyTakeaways.map(String) : [],
          followUpProbe: String(iq.followUpProbe || ''),
        }))
      : undefined;

    return res.json({
      topic: cleanTopic,
      difficulty,
      language,
      sourceType,
      sourceFileName,
      notes,
      mindMap,
      quizQuestions,
      flashcards,
      competitiveQuestions,
      interviewQuestions,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Quiz Generator (supports 5, 10, 15, 20 questions & adaptive weak-concept targeting)
app.post('/api/quiz/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      topic = 'General Science',
      content = '',
      difficulty = 'Intermediate',
      count = 5,
      language = 'English',
      mode = 'standard',
      weakConcepts = [],
      sourceFileName = '',
    } = req.body as {
      topic?: string;
      content?: string;
      difficulty?: DifficultyLevel;
      count?: number;
      language?: string;
      mode?: 'standard' | 'adaptive' | 'revision';
      weakConcepts?: string[];
      sourceFileName?: string;
    };

    const safeCount = [5, 10, 15, 20].includes(Number(count)) ? Number(count) : 5;
    const adaptiveContext =
      mode === 'adaptive' && weakConcepts.length > 0
        ? `This is an ADAPTIVE quiz targeting the learner's weak concepts: ${weakConcepts.join(', ')}. Weight at least 70% of questions toward clarifying these concepts at ${difficulty} difficulty.`
        : '';

    const sourceContext = content.trim()
      ? `Ground questions in this study material (${sourceFileName || 'User Notes'}):\n"""\n${content.trim().slice(0, 18000)}\n"""\nOnly cite exact [Page N] or headings present above in sourceLabel; leave sourceLabel empty if supplemental.`
      : '';

    const prompt = `Generate exactly ${safeCount} unique multiple-choice questions in ${language} on "${topic}" at ${difficulty} difficulty.
${adaptiveContext}
${sourceContext}

Every question MUST contain:
- question
- options: array of EXACTLY 4 distinct choices
- correctIndex: 0, 1, 2, or 3
- conceptTag
- correctExplanation: detailed explanation why the right answer is correct
- underlyingConcept: core principle behind the question
- optionExplanations: array of EXACTLY 4 strings explaining why option 0, 1, 2, and 3 are right or wrong
- example: concrete real-world example
- relatedConcepts: 2-4 related terms
- hints: array of EXACTLY 3 progressive hints (small clue, conceptual clue, example-based clue)`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: 'Return strict JSON matching the schema with no duplicate questions and exactly 4 options per question.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            adaptiveSummary: { type: 'string' },
            questions: {
              type: 'array',
              items: QUIZ_QUESTION_SCHEMA,
            },
          },
          required: ['adaptiveSummary', 'questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    const questions = normalizeQuizQuestions(parsed.questions, difficulty, sourceFileName);
    if (questions.length === 0) {
      return res.status(500).json({ error: 'AI did not return valid 4-option questions. Please try again.' });
    }

    return res.json({
      topic,
      difficulty,
      mode,
      adaptiveSummary: parsed.adaptiveSummary || `Generated ${questions.length} ${difficulty} questions on ${topic}.`,
      questions: questions.slice(0, safeCount),
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// AI Doubt Solver
app.post('/api/doubt/solve', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      doubt = '',
      topic = '',
      questionText = '',
      selectedOption = '',
      correctOption = '',
      contextNotes = '',
      language = 'English',
    } = req.body as {
      doubt?: string;
      topic?: string;
      questionText?: string;
      selectedOption?: string;
      correctOption?: string;
      contextNotes?: string;
      language?: string;
    };

    if (!doubt.trim()) {
      return res.status(400).json({ error: 'Please enter a doubt or question for the AI Doubt Solver.' });
    }

    const prompt = `A student has a doubt in ${language} while studying "${topic || 'a concept'}".
Student's doubt: "${doubt.trim()}"
${questionText ? `Related Quiz Question: "${questionText}"` : ''}
${selectedOption ? `Student selected: "${selectedOption}"` : ''}
${correctOption ? `Correct answer: "${correctOption}"` : ''}
${contextNotes ? `Study Notes Excerpt:\n"""\n${contextNotes.slice(0, 8000)}\n"""` : ''}

Provide:
1. simpleExplanation (clear 2-3 sentence intuitive explanation)
2. detailedExplanation (step-by-step rigorous breakdown addressing any misconception)
3. realWorldExample (concrete everyday analogy or technical example)
4. relatedConcepts (3-4 related concepts)
5. followUpQuestions (2-3 helpful follow-up questions the student could explore next)
6. sourceAttribution (explicitly state whether grounded in the provided study notes/question or supplemental AI explanation — never invent page numbers)`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: 'You are a patient, crystal-clear academic tutor. Return valid JSON matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            simpleExplanation: { type: 'string' },
            detailedExplanation: { type: 'string' },
            realWorldExample: { type: 'string' },
            relatedConcepts: { type: 'array', items: { type: 'string' } },
            followUpQuestions: { type: 'array', items: { type: 'string' } },
            sourceAttribution: { type: 'string' },
          },
          required: [
            'simpleExplanation',
            'detailedExplanation',
            'realWorldExample',
            'relatedConcepts',
            'followUpQuestions',
            'sourceAttribution',
          ],
        },
      },
    });

    const parsed: DoubtResponse = JSON.parse(interaction.output_text || '{}');
    return res.json(parsed);
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Beyond Academics: Competitive Exam, Technical Interview, & Placement Generator
app.post('/api/competitive/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      category = 'competitive',
      examOrTrack = 'GATE',
      subject = 'Computer Science',
      topic = 'Algorithms',
      difficulty = 'Intermediate',
      count = 5,
      language = 'English',
    } = req.body as {
      category?: 'competitive' | 'interview' | 'placement';
      examOrTrack?: string;
      subject?: string;
      topic?: string;
      difficulty?: DifficultyLevel;
      count?: number;
      language?: string;
    };

    const safeCount = Math.min(10, Math.max(3, Number(count) || 5));

    if (category === 'interview') {
      const prompt = `Generate ${safeCount} technical interview preparation questions in ${language} for track "${examOrTrack}" focusing on "${topic}" at ${difficulty} level. Include idealAnswer, keyTakeaways, followUpProbe, and optional exampleCodeOrScenario.`;
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: 'You are a senior technical interviewer. Return valid JSON.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              interviewQuestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    track: { type: 'string' },
                    question: { type: 'string' },
                    idealAnswer: { type: 'string' },
                    keyTakeaways: { type: 'array', items: { type: 'string' } },
                    followUpProbe: { type: 'string' },
                    exampleCodeOrScenario: { type: 'string' },
                  },
                  required: ['track', 'question', 'idealAnswer', 'keyTakeaways', 'followUpProbe'],
                },
              },
            },
            required: ['interviewQuestions'],
          },
        },
      });
      const parsed = JSON.parse(interaction.output_text || '{}');
      const items: InterviewQuestion[] = (parsed.interviewQuestions || []).map((iq: any, i: number) => ({
        id: `int-${i + 1}-${crypto.randomUUID().slice(0, 6)}`,
        track: String(iq.track || examOrTrack),
        question: String(iq.question || ''),
        difficulty,
        idealAnswer: String(iq.idealAnswer || ''),
        keyTakeaways: Array.isArray(iq.keyTakeaways) ? iq.keyTakeaways.map(String) : [],
        followUpProbe: String(iq.followUpProbe || ''),
        exampleCodeOrScenario: iq.exampleCodeOrScenario ? String(iq.exampleCodeOrScenario) : undefined,
      }));
      return res.json({ category, examOrTrack, interviewQuestions: items });
    }

    const prompt = `Generate ${safeCount} AI-generated practice MCQs in ${language} modeled on "${examOrTrack}" (${subject} — ${topic}) at ${difficulty} level.
CRITICAL: These are AI-generated practice questions—never claim they are official previous-year questions.
Each question MUST have EXACTLY 4 options, 1 correctIndex (0-3), detailed correctExplanation, underlyingConcept, 4 optionExplanations, example, relatedConcepts, and 3 progressive hints.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: 'Return valid JSON matching the schema with exactly 4 options per question.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: { type: 'array', items: QUIZ_QUESTION_SCHEMA },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    const questions: CompetitiveQuestion[] = normalizeQuizQuestions(parsed.questions, difficulty).map((q) => ({
      ...q,
      examOrTrack,
      subject,
      isAiGeneratedPractice: true,
      practiceNotice: `AI-generated practice question modeled for ${examOrTrack} (${subject}) — not an official previous-year paper question.`,
    }));

    return res.json({ category, examOrTrack, subject, topic, questions });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Personalized Study Planner Generator
app.post('/api/planner/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      subject = 'Computer Science',
      topics = ['Foundations'],
      examDate = '',
      dailyMinutes = 60,
      difficulty = 'Intermediate',
    } = req.body as {
      subject?: string;
      topics?: string[];
      examDate?: string;
      dailyMinutes?: number;
      difficulty?: DifficultyLevel;
    };

    const prompt = `Create a practical, realistic multi-day study and revision schedule (7 to 14 tasks) for subject "${subject}", covering topics [${topics.join(', ')}], target exam date "${examDate || 'upcoming'}", ${dailyMinutes} minutes per day, at ${difficulty} difficulty. Mix "learn", "quiz", and "revision" task types.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: 'Return valid JSON study tasks with realistic durations matching dailyMinutes.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayNumber: { type: 'integer' },
                  dateLabel: { type: 'string' },
                  title: { type: 'string' },
                  type: { type: 'string', enum: ['learn', 'quiz', 'revision'] },
                  durationMinutes: { type: 'integer' },
                },
                required: ['dayNumber', 'dateLabel', 'title', 'type', 'durationMinutes'],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    const tasks: StudyPlanTask[] = (parsed.tasks || []).map((t: any, idx: number) => ({
      id: `task-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
      dayNumber: Number(t.dayNumber) || idx + 1,
      dateLabel: String(t.dateLabel || `Day ${idx + 1}`),
      title: String(t.title || 'Study Session'),
      type: ['learn', 'quiz', 'revision'].includes(t.type) ? t.type : 'learn',
      durationMinutes: Math.max(10, Math.min(240, Number(t.durationMinutes) || dailyMinutes)),
      completed: false,
    }));

    return res.json({ tasks });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// AI Voice Over (Telugu & English Neural TTS via Gemini)
const ALLOWED_TTS_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const;

app.post('/api/voice/speak', async (req, res) => {
  const ai = getGeminiClient();
  const audioAi = getAudioGeminiClient();
  if (!ai || !audioAi) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      aiConfigured: false,
    });
  }

  try {
    const {
      text = '',
      language = 'Telugu',
      voice = 'Kore',
      translateIfNeeded = true,
    } = req.body as {
      text?: string;
      language?: 'English' | 'Telugu';
      voice?: string;
      translateIfNeeded?: boolean;
    };

    const cleanInput = String(text || '').trim().slice(0, 3500);
    if (!cleanInput) {
      return res.status(400).json({ error: 'Please provide text for voice playback.' });
    }

    const safeVoice = ALLOWED_TTS_VOICES.includes(voice as (typeof ALLOWED_TTS_VOICES)[number])
      ? voice
      : 'Kore';

    let spokenText = cleanInput;
    const hasTeluguScript = /[\u0C00-\u0C7F]/.test(cleanInput);

    if (language === 'Telugu' && translateIfNeeded && !hasTeluguScript) {
      const translation = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Convert and explain the following educational text in clear, natural spoken Telugu (తెలుగు) suitable for a student listening to a voice tutor. Keep technical terms easy to understand and pronounce naturally in Telugu script. Return ONLY the Telugu spoken script without markdown, bullet symbols, or extra commentary:\n\n${cleanInput}`,
        system_instruction:
          'You are a friendly Telugu academic voice tutor. Output only clean spoken Telugu prose ready to be read aloud.',
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      const translated = translation.output_text?.trim();
      if (translated) {
        spokenText = translated.slice(0, 3500);
      }
    }

    const ttsInteraction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: spokenText,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                language === 'Telugu'
                  ? 'Warm, clear, articulate Telugu educational tutor'
                  : 'Warm, clear, articulate English educational tutor',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: language === 'Telugu' ? 'te-IN' : 'en-US',
            voice: safeVoice,
          },
        ],
      },
      store: false,
    });

    const audio = ttsInteraction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({ error: 'Voice generator did not return audio data. Please try again.' });
    }

    return res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      spokenText,
      language,
      voice: safeVoice,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// =========================================================================
// Socket.IO Real-Time Multiplayer Live Quiz Arena (Server-Authoritative)
// =========================================================================
interface InternalArenaRoom {
  code: string;
  hostSocketId: string;
  topic: string;
  status: 'lobby' | 'active' | 'finished';
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  secondsRemaining: number;
  revealCorrectIndex: number | null;
  participants: Map<string, ArenaParticipant>;
  timer?: ReturnType<typeof setInterval>;
}

const arenaRooms = new Map<string, InternalArenaRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return arenaRooms.has(code) ? generateRoomCode() : code;
}

function serializeRoom(room: InternalArenaRoom): ArenaRoomState {
  const q =
    room.status === 'active' && room.questions[room.currentQuestionIndex]
      ? room.questions[room.currentQuestionIndex]
      : null;

  return {
    code: room.code,
    hostSocketId: room.hostSocketId,
    topic: room.topic,
    status: room.status,
    currentQuestionIndex: room.currentQuestionIndex,
    totalQuestions: room.questions.length,
    secondsRemaining: room.secondsRemaining,
    question: q
      ? {
          ...q,
          // Do not expose correct answer in active play until revealed
          correctIndex: room.revealCorrectIndex !== null ? q.correctIndex : (0 as 0),
        }
      : null,
    revealCorrectIndex: room.revealCorrectIndex,
    participants: Array.from(room.participants.values()).sort((a, b) => b.score - a.score),
  };
}

function broadcastRoom(room: InternalArenaRoom) {
  io.to(room.code).emit('arena:state', serializeRoom(room));
}

function startQuestionTimer(room: InternalArenaRoom) {
  if (room.timer) clearInterval(room.timer);
  room.secondsRemaining = 20;
  room.revealCorrectIndex = null;
  for (const p of room.participants.values()) {
    p.answeredCurrent = false;
    p.lastCorrect = null;
  }
  broadcastRoom(room);

  room.timer = setInterval(() => {
    room.secondsRemaining -= 1;
    if (room.secondsRemaining <= 0) {
      if (room.timer) clearInterval(room.timer);
      const currentQ = room.questions[room.currentQuestionIndex];
      room.secondsRemaining = 0;
      room.revealCorrectIndex = currentQ ? currentQ.correctIndex : 0;
      broadcastRoom(room);
    } else {
      io.to(room.code).emit('arena:tick', { secondsRemaining: room.secondsRemaining });
    }
  }, 1000);
}

io.on('connection', (socket) => {
  socket.on(
    'arena:create',
    (
      payload: { playerName: string; topic: string; questions: QuizQuestion[] },
      cb?: (res: { ok: boolean; code?: string; error?: string; state?: ArenaRoomState }) => void
    ) => {
      const name = String(payload?.playerName || 'Host').trim().slice(0, 30) || 'Host';
      const questions = Array.isArray(payload?.questions) ? payload.questions.slice(0, 10) : [];
      if (questions.length === 0) {
        cb?.({ ok: false, error: 'Cannot create a quiz room without questions.' });
        return;
      }
      const code = generateRoomCode();
      const room: InternalArenaRoom = {
        code,
        hostSocketId: socket.id,
        topic: String(payload?.topic || 'General Quiz').slice(0, 120),
        status: 'lobby',
        questions,
        currentQuestionIndex: 0,
        secondsRemaining: 20,
        revealCorrectIndex: null,
        participants: new Map([
          [
            socket.id,
            {
              socketId: socket.id,
              name,
              score: 0,
              answeredCurrent: false,
              lastCorrect: null,
            },
          ],
        ]),
      };
      arenaRooms.set(code, room);
      socket.join(code);
      const state = serializeRoom(room);
      cb?.({ ok: true, code, state });
      broadcastRoom(room);
    }
  );

  socket.on(
    'arena:join',
    (
      payload: { code: string; playerName: string },
      cb?: (res: { ok: boolean; error?: string; state?: ArenaRoomState }) => void
    ) => {
      const code = String(payload?.code || '').trim().toUpperCase();
      const room = arenaRooms.get(code);
      if (!room) {
        cb?.({ ok: false, error: 'Room code not found. Double-check the 6-character code.' });
        return;
      }
      const name = String(payload?.playerName || 'Learner').trim().slice(0, 30) || 'Learner';
      if (!room.participants.has(socket.id)) {
        room.participants.set(socket.id, {
          socketId: socket.id,
          name,
          score: 0,
          answeredCurrent: false,
          lastCorrect: null,
        });
      }
      socket.join(code);
      const state = serializeRoom(room);
      cb?.({ ok: true, state });
      broadcastRoom(room);
    }
  );

  socket.on('arena:start', (payload: { code: string }) => {
    const room = arenaRooms.get(String(payload?.code || '').toUpperCase());
    if (!room || room.hostSocketId !== socket.id) return;
    room.status = 'active';
    room.currentQuestionIndex = 0;
    startQuestionTimer(room);
  });

  socket.on('arena:submitAnswer', (payload: { code: string; selectedIndex: number }) => {
    const room = arenaRooms.get(String(payload?.code || '').toUpperCase());
    if (!room || room.status !== 'active' || room.revealCorrectIndex !== null) return;
    const participant = room.participants.get(socket.id);
    if (!participant || participant.answeredCurrent) return;

    const currentQ = room.questions[room.currentQuestionIndex];
    if (!currentQ) return;

    const isCorrect = Number(payload.selectedIndex) === currentQ.correctIndex;
    participant.answeredCurrent = true;
    participant.lastCorrect = isCorrect;
    if (isCorrect) {
      participant.score += 100 + room.secondsRemaining * 5;
    }

    // If everyone has answered, reveal early
    const allAnswered = Array.from(room.participants.values()).every((p) => p.answeredCurrent);
    if (allAnswered) {
      if (room.timer) clearInterval(room.timer);
      room.revealCorrectIndex = currentQ.correctIndex;
    }
    broadcastRoom(room);
  });

  socket.on('arena:nextQuestion', (payload: { code: string }) => {
    const room = arenaRooms.get(String(payload?.code || '').toUpperCase());
    if (!room || room.hostSocketId !== socket.id) return;
    if (room.timer) clearInterval(room.timer);

    if (room.currentQuestionIndex + 1 >= room.questions.length) {
      room.status = 'finished';
      room.revealCorrectIndex = null;
      broadcastRoom(room);
    } else {
      room.currentQuestionIndex += 1;
      startQuestionTimer(room);
    }
  });

  socket.on('disconnect', () => {
    for (const [code, room] of arenaRooms.entries()) {
      if (room.participants.has(socket.id)) {
        room.participants.delete(socket.id);
        if (room.participants.size === 0) {
          if (room.timer) clearInterval(room.timer);
          arenaRooms.delete(code);
        } else {
          if (room.hostSocketId === socket.id) {
            const nextHost = room.participants.keys().next().value;
            if (nextHost) room.hostSocketId = nextHost;
          }
          broadcastRoom(room);
        }
      }
    }
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Learnova AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

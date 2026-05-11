import { Router } from 'express';
import { streamObject, generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

const googleProvider = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const analysisSchema = z.object({
  tasks: z.array(z.object({
    title: z.string(),
    owner: z.string().nullable(),
    due: z.string().nullable(),
    priority: z.enum(['high', 'medium', 'low']).nullable()
  })),
  decisions: z.array(z.object({
    title: z.string(),
    context: z.string().nullable()
  })),
  openQuestions: z.array(z.object({
    question: z.string(),
    raisedBy: z.string().nullable()
  })),
  summary: z.string()
});

router.post('/stream', async (req, res) => {
  try {
    const { transcript, title, firefliesId, date, duration } = req.body;
    console.log('--- Streaming Analysis Started for:', title, '---');
    
    if (!transcript) return res.status(400).json({ error: 'Transcript required' });

    const truncatedTranscript = transcript.slice(0, 15000);
    console.log('Using truncated transcript:', truncatedTranscript.length);

    const result = streamObject({
      model: googleProvider('gemini-1.5-flash-latest'),
      schema: analysisSchema,
      prompt: `Analyze this meeting transcript (partially truncated):
Meeting: ${title}
Transcript:
${truncatedTranscript}`,
    });

    return result.pipeTextStreamToResponse(res);
  } catch (err) {
    console.error('Analysis Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Fallback for non-streaming
router.post('/analyze', async (req, res) => {
  // Keeping this for backward compatibility if needed, but not used by new UI
  res.status(400).json({ error: 'Use /stream endpoint instead.' });
});

export default router;

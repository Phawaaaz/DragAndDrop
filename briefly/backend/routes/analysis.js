import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { streamObject } from 'ai';
import { anthropic as aiAnthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const router = Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const prisma = new PrismaClient();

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
  const { transcript, title, firefliesId, date, duration } = req.body;
  if (!transcript) return res.status(400).json({ error: 'Transcript required' });

  try {
    const result = streamObject({
      model: aiAnthropic('claude-3-5-sonnet-latest'),
      schema: analysisSchema,
      prompt: `You are a meeting intelligence assistant. Analyze this meeting transcript and extract structured information.
Meeting: ${title}
Transcript:
${transcript}`,
      onFinish: async ({ object }) => {
        if (!object) return;
        
        // Save to DB
        try {
          const meeting = await prisma.meeting.upsert({
            where: { firefliesId: firefliesId || 'unknown' },
            update: { summary: object.summary },
            create: {
              firefliesId: firefliesId || Date.now().toString(),
              title: title || 'Untitled Meeting',
              date: date || Math.floor(Date.now() / 1000),
              duration: duration || 0,
              summary: object.summary,
            }
          });

          if (object.tasks?.length) {
            await prisma.task.createMany({
              data: object.tasks.map(t => ({
                meetingId: meeting.id,
                title: t.title,
                owner: t.owner,
                due: t.due,
                priority: t.priority,
                done: false
              }))
            });
          }

          if (object.decisions?.length) {
            await prisma.decision.createMany({
              data: object.decisions.map(d => ({
                meetingId: meeting.id,
                title: d.title,
                context: d.context
              }))
            });
          }

          if (object.openQuestions?.length) {
            await prisma.openQuestion.createMany({
              data: object.openQuestions.map(q => ({
                meetingId: meeting.id,
                question: q.question,
                raisedBy: q.raisedBy
              }))
            });
          }
        } catch (dbErr) {
          console.error("Failed to save analysis to DB:", dbErr);
        }
      }
    });

    result.pipeTextStreamToResponse(res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback for non-streaming
router.post('/analyze', async (req, res) => {
  // Keeping this for backward compatibility if needed, but not used by new UI
  res.status(400).json({ error: 'Use /stream endpoint instead.' });
});

export default router;

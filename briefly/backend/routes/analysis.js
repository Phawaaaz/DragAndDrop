import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';

const router = Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

router.post('/analyze', async (req, res) => {
  const { transcript, title } = req.body;
  if (!transcript) return res.status(400).json({ error: 'Transcript required' });

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: `You are a meeting intelligence assistant. Analyze this meeting transcript and extract structured information.

Meeting: ${title}

Transcript:
${transcript}

Return a JSON object with exactly this structure:
{
  "tasks": [{ "title": "string", "owner": "string or null", "due": "string or null", "priority": "high|medium|low" }],
  "decisions": [{ "title": "string", "context": "string" }],
  "openQuestions": [{ "question": "string", "raisedBy": "string or null" }],
  "summary": "string (2-3 sentence overview)"
}

Only return the JSON, nothing else.`,
        },
      ],
    });

    const content = message.content[0].text;
    const analysis = JSON.parse(content);
    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

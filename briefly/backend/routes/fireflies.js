import { Router } from 'express';

const router = Router();
const FIREFLIES_API_URL = 'https://api.fireflies.ai/graphql';

async function queryFireflies(query, variables = {}) {
  const res = await fetch(FIREFLIES_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.FIREFLIES_API_KEY}`,
    },
    body: JSON.stringify({ query, variables }),
  });
  const data = await res.json();
  if (data.errors) throw new Error(data.errors[0].message);
  return data.data;
}

router.get('/meetings', async (req, res) => {
  try {
    const data = await queryFireflies(`
      query {
        transcripts {
          id
          title
          date
          duration
          meeting_attendees { displayName email }
          summary { overview action_items }
        }
      }
    `);
    res.json(data.transcripts || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/meetings/:id', async (req, res) => {
  try {
    const data = await queryFireflies(
      `
      query GetTranscript($id: String!) {
        transcript(id: $id) {
          id
          title
          date
          duration
          meeting_attendees { displayName email }
          summary { overview action_items keywords }
          sentences { text speaker_name start_time end_time }
        }
      }
    `,
      { id: req.params.id }
    );
    res.json(data.transcript);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/webhook', async (req, res) => {
  try {
    const { transcriptId } = req.body;
    if (!transcriptId) return res.status(400).json({ error: 'transcriptId required' });
    
    // Acknowledge the webhook quickly
    res.status(202).json({ status: 'Processing' });
    
    // Fetch the transcript
    const data = await queryFireflies(
      `
      query GetTranscript($id: String!) {
        transcript(id: $id) {
          id
          title
          date
          duration
          sentences { text speaker_name }
        }
      }
      `,
      { id: transcriptId }
    );
    
    if (!data?.transcript) return;
    
    const meeting = data.transcript;
    const transcript = meeting.sentences?.map(s => `${s.speaker_name}: ${s.text}`).join('\n');
    
    // Call our own analysis endpoint (or just fetch the Anthropic logic, but since it's streaming, we can just fetch it as an HTTP call locally)
    // Wait, the analysis endpoint is a stream now. We should just call Anthropic here.
    
  } catch (err) {
    console.error('Webhook error:', err);
  }
});

export default router;

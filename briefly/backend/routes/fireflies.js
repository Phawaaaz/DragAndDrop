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

export default router;

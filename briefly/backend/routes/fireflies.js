import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();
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
    // 1. Fetch local uploaded meetings from Prisma (Always show these)
    const localMeetings = await prisma.meeting.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const formattedLocalMeetings = localMeetings.map(m => {
      let attendees = [];
      try {
        if (m.meeting_attendees) attendees = JSON.parse(m.meeting_attendees);
      } catch (e) {}

      return {
        id: m.id,
        title: m.title,
        date: m.date || Math.floor(new Date(m.createdAt).getTime() / 1000),
        duration: m.duration || 0,
        meeting_attendees: attendees,
        summary: m.summary ? { overview: m.summary, action_items: [] } : null,
        source: 'upload'
      };
    });

    // 2. Fetch Fireflies meetings (Wrap in try/catch to handle rate limits)
    let firefliesTranscripts = [];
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
      firefliesTranscripts = data.transcripts || [];
    } catch (firefliesErr) {
      console.warn('Fireflies API Error (likely rate limit):', firefliesErr.message);
      // We don't throw here, just proceed with local meetings
    }

    // 3. Combine them
    const allMeetings = [...formattedLocalMeetings, ...firefliesTranscripts];
    
    res.json(allMeetings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/meetings/:id', async (req, res) => {
  try {
    const meetingId = req.params.id;

    // First check if it's a local meeting in Prisma (UUID usually has length 36 or doesn't throw if not found)
    const localMeeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
      include: { tasks: true, decisions: true, openQuestions: true }
    });

    if (localMeeting) {
      let attendees = [];
      let sentences = [];
      try {
        if (localMeeting.meeting_attendees) attendees = JSON.parse(localMeeting.meeting_attendees);
        if (localMeeting.sentences) sentences = JSON.parse(localMeeting.sentences);
      } catch (e) {}

      return res.json({
        id: localMeeting.id,
        title: localMeeting.title,
        date: localMeeting.date || Math.floor(new Date(localMeeting.createdAt).getTime() / 1000),
        duration: localMeeting.duration || 0,
        meeting_attendees: attendees,
        summary: { 
          overview: localMeeting.summary || '', 
          action_items: localMeeting.tasks.map(t => t.title),
          keywords: [] 
        },
        sentences: sentences,
        source: 'upload'
      });
    }

    // If not local, try fetching from Fireflies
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
      { id: meetingId }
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

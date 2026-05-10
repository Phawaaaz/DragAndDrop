import { Router } from 'express';

const router = Router();

router.post('/send-summary', async (req, res) => {
  const { summary, title, tasks, decisions } = req.body;
  if (!summary) return res.status(400).json({ error: 'Summary required' });

  try {
    const blocks = [
      {
        type: 'header',
        text: { type: 'plain_text', text: `Meeting Summary: ${title || 'Untitled'}` },
      },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: summary },
      },
    ];

    if (tasks?.length) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Action Items (${tasks.length}):*\n${tasks
            .map(t => `• ${t.title}${t.owner ? ` — ${t.owner}` : ''}`)
            .join('\n')}`,
        },
      });
    }

    if (decisions?.length) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Decisions (${decisions.length}):*\n${decisions.map(d => `• ${d.title}`).join('\n')}`,
        },
      });
    }

    const slackRes = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
      },
      body: JSON.stringify({
        channel: process.env.SLACK_CHANNEL_ID,
        blocks,
        text: `Meeting Summary: ${title}`,
      }),
    });

    const slackData = await slackRes.json();
    if (!slackData.ok) throw new Error(slackData.error);

    res.json({ sent: true, ts: slackData.ts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

import { Router } from 'express';
import { Client } from '@notionhq/client';

const router = Router();

router.post('/push-tasks', async (req, res) => {
  const { tasks, meetingTitle } = req.body;
  if (!tasks?.length) return res.status(400).json({ error: 'No tasks provided' });

  try {
    const notion = new Client({ auth: process.env.NOTION_API_KEY });
    const ids = [];

    for (const task of tasks) {
      const page = await notion.pages.create({
        parent: { database_id: process.env.NOTION_DATABASE_ID },
        properties: {
          Name: { title: [{ text: { content: task.title } }] },
          Status: { select: { name: 'Not started' } },
          Priority: { select: { name: task.priority || 'medium' } },
          Source: {
            rich_text: [{ text: { content: meetingTitle || 'Meeting' } }],
          },
          ...(task.owner && {
            Assignee: { rich_text: [{ text: { content: task.owner } }] },
          }),
        },
      });
      ids.push(page.id);
    }

    res.json({ pushed: ids.length, ids });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

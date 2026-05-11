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

router.post('/push-meeting', async (req, res) => {
  const { title, summary, tasks, decisions, questions } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });

  try {
    const notion = new Client({ auth: process.env.NOTION_API_KEY });
    
    const children = [];
    
    if (summary) {
      children.push({
        heading_2: { rich_text: [{ text: { content: 'Summary' } }] }
      });
      children.push({
        paragraph: { rich_text: [{ text: { content: summary } }] }
      });
    }

    if (tasks?.length) {
      children.push({
        heading_2: { rich_text: [{ text: { content: 'Action Items' } }] }
      });
      for (const t of tasks) {
        children.push({
          to_do: {
            rich_text: [{ text: { content: `${t.title} ${t.owner ? `(@${t.owner})` : ''} ${t.due ? `[Due: ${t.due}]` : ''}` } }],
            checked: false
          }
        });
      }
    }

    if (decisions?.length) {
      children.push({
        heading_2: { rich_text: [{ text: { content: 'Decisions' } }] }
      });
      for (const d of decisions) {
        children.push({
          bulleted_list_item: {
            rich_text: [{ text: { content: d.title } }]
          }
        });
      }
    }

    if (questions?.length) {
      children.push({
        heading_2: { rich_text: [{ text: { content: 'Open Questions' } }] }
      });
      for (const q of questions) {
        children.push({
          bulleted_list_item: {
            rich_text: [{ text: { content: q.question } }]
          }
        });
      }
    }

    const page = await notion.pages.create({
      parent: { database_id: process.env.NOTION_DATABASE_ID },
      properties: {
        Name: { title: [{ text: { content: title } }] },
      },
      children
    });

    res.json({ pushed: true, id: page.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

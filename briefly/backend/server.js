import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import firefliesRouter from './routes/fireflies.js';
import analysisRouter from './routes/analysis.js';
import notionRouter from './routes/notion.js';
import slackRouter from './routes/slack.js';
import tasksRouter from './routes/tasks.js';
import uploadRouter from './routes/upload.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/api/fireflies', firefliesRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/notion', notionRouter);
app.use('/api/slack', slackRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/upload', uploadRouter);

app.listen(PORT, () => {
  console.log(`Briefly backend running on port ${PORT}`);
});

import express from 'express';
import multer from 'multer';
import { AssemblyAI } from 'assemblyai';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Set up temporary file storage
const upload = multer({ dest: 'uploads/' });

router.post('/audio', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    if (!process.env.ASSEMBLYAI_API_KEY) {
      return res.status(500).json({ error: 'ASSEMBLYAI_API_KEY is not set in .env' });
    }

    const client = new AssemblyAI({
      apiKey: process.env.ASSEMBLYAI_API_KEY,
    });

    const audioFilePath = path.resolve(req.file.path);

    // AssemblyAI needs the file to be uploaded or passed directly
    const params = {
      audio: audioFilePath,
      speaker_labels: true, // Critical for knowing who said what
      speech_model: "nano", // Use the nano model
    };

    console.log(`Starting transcription for ${req.file.originalname}...`);
    
    // Transcribe
    const transcript = await client.transcripts.transcribe(params);

    if (transcript.status === 'error') {
      throw new Error(`Transcription failed: ${transcript.error}`);
    }

    // Map AssemblyAI utterances to our Fireflies-like sentences array
    const sentences = (transcript.utterances || []).map(u => ({
      speaker_name: `Speaker ${u.speaker}`, // AssemblyAI returns 'A', 'B', etc.
      text: u.text,
      start_time: u.start / 1000,
      end_time: u.end / 1000
    }));

    // Create a new meeting in the database
    const meeting = await prisma.meeting.create({
      data: {
        title: `Uploaded Audio: ${req.file.originalname}`,
        date: Math.floor(Date.now() / 1000),
        duration: Math.floor(transcript.audio_duration || 0),
        sentences: JSON.stringify(sentences),
        meeting_attendees: JSON.stringify(
          // Get unique speakers
          [...new Set((transcript.utterances || []).map(u => `Speaker ${u.speaker}`))]
            .map(name => ({ displayName: name }))
        )
      }
    });

    // Cleanup the temporary uploaded file
    fs.unlinkSync(audioFilePath);

    res.json(meeting);
  } catch (error) {
    console.error('Transcription error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
});

router.post('/text', async (req, res) => {
  try {
    const { title, text } = req.body;
    if (!text) return res.status(400).json({ error: 'Transcript text is required' });

    // Format the text into a basic sentences structure if it's not already
    // We can try to detect speaker patterns like "Speaker 1: ..."
    const lines = text.split('\n').filter(l => l.trim());
    const sentences = lines.map(line => {
      const speakerMatch = line.match(/^([^:]+):/);
      if (speakerMatch) {
        return {
          speaker_name: speakerMatch[1].trim(),
          text: line.substring(speakerMatch[0].length).trim(),
          start_time: 0,
          end_time: 0
        };
      }
      return {
        speaker_name: 'Unknown',
        text: line.trim(),
        start_time: 0,
        end_time: 0
      };
    });

    const meeting = await prisma.meeting.create({
      data: {
        title: title || `Manual Transcript: ${new Date().toLocaleString()}`,
        date: Math.floor(Date.now() / 1000),
        duration: 0,
        sentences: JSON.stringify(sentences),
        meeting_attendees: JSON.stringify(
          [...new Set(sentences.map(s => s.speaker_name))].map(name => ({ displayName: name }))
        )
      }
    });

    res.json(meeting);
  } catch (error) {
    console.error('Manual transcript error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

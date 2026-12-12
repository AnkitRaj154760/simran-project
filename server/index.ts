import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_GEMINI_MODEL, RECOMMENDED_GEMINI_MODELS } from '../shared/geminiPrompt.js';
import type { AdvisorReport, ChatMessage, DatasetProfile } from '../shared/types.js';
import {
  generateAdvisorReport,
  generateDatasetChatReply,
  listAvailableGeminiModels,
} from './geminiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

function getHeaderApiKey(req: express.Request): string | undefined {
  const headerVal = req.header('x-gemini-api-key');
  return typeof headerVal === 'string' && headerVal.trim() ? headerVal.trim() : undefined;
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    serverKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    defaultModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    recommendedModels: [...RECOMMENDED_GEMINI_MODELS],
  });
});

app.get('/api/models', async (req, res) => {
  try {
    const apiKey = getHeaderApiKey(req);
    const models = await listAvailableGeminiModels(apiKey);
    res.json({ models });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to fetch Gemini models.';
    res.status(400).json({ error: message, models: [...RECOMMENDED_GEMINI_MODELS] });
  }
});

app.post('/api/recommend', async (req, res) => {
  try {
    const { profile, businessGoal, model } = req.body as {
      profile?: DatasetProfile;
      businessGoal?: string;
      model?: string;
    };

    if (!profile || !Array.isArray(profile.columns) || profile.columns.length === 0) {
      res.status(400).json({ error: 'Invalid or empty dataset profile payload.' });
      return;
    }

    const apiKey = getHeaderApiKey(req);
    const result = await generateAdvisorReport({
      profile,
      businessGoal,
      model,
      apiKey,
      mode: 'server',
    });

    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate recommendations.';
    const status = message.toLowerCase().includes('api key') ? 401 : 500;
    res.status(status).json({ error: message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { profile, report, messages, question, model } = req.body as {
      profile?: DatasetProfile;
      report?: AdvisorReport;
      messages?: ChatMessage[];
      question?: string;
      model?: string;
    };

    if (!profile || !report || !question?.trim()) {
      res.status(400).json({ error: 'Profile, report, and question are required.' });
      return;
    }

    const apiKey = getHeaderApiKey(req);
    const reply = await generateDatasetChatReply({
      profile,
      report,
      messages: messages ?? [],
      question: question.trim(),
      model,
      apiKey,
    });

    res.json(reply);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Chat generation failed.';
    res.status(500).json({ error: message });
  }
});

// Serve built Vite static files in production
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`AI Data Analytics Advisor server running on http://localhost:${port}`);
});

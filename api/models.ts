import { RECOMMENDED_GEMINI_MODELS } from '../shared/geminiPrompt.js';
import { listAvailableGeminiModels } from '../server/geminiService.js';
import { extractApiKeyHeader, type ServerlessReq, type ServerlessRes } from './_utils.js';

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  try {
    const apiKey = extractApiKeyHeader(req);
    const models = await listAvailableGeminiModels(apiKey);
    res.status(200).json({ models });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to fetch Gemini models.';
    res.status(400).json({ error: message, models: [...RECOMMENDED_GEMINI_MODELS] });
  }
}

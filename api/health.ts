import { DEFAULT_GEMINI_MODEL, RECOMMENDED_GEMINI_MODELS } from '../shared/geminiPrompt.js';
import type { ServerlessReq, ServerlessRes } from './_utils.js';

export default function handler(_req: ServerlessReq, res: ServerlessRes) {
  res.status(200).json({
    status: 'ok',
    serverKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    defaultModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    recommendedModels: [...RECOMMENDED_GEMINI_MODELS],
  });
}

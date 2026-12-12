import {
  generateAdvisorWithKey,
  generateChatWithKey,
  listLiveGeminiModels,
} from '../shared/geminiRunner.js';
import type {
  AdvisorApiResponse,
  AdvisorReport,
  ChatMessage,
  DatasetProfile,
} from '../shared/types.js';

function resolveApiKey(overrideKey?: string): string {
  const key = (overrideKey?.trim() || process.env.GEMINI_API_KEY?.trim() || '').trim();
  if (!key) {
    throw new Error(
      'No Gemini API key configured. Add GEMINI_API_KEY in .env or enter your Google AI Studio API key in API Settings.'
    );
  }
  return key;
}

export async function generateAdvisorReport(params: {
  profile: DatasetProfile;
  businessGoal?: string;
  model?: string;
  apiKey?: string;
  mode?: 'server' | 'client';
}): Promise<AdvisorApiResponse> {
  const apiKey = resolveApiKey(params.apiKey);
  return generateAdvisorWithKey({
    apiKey,
    profile: params.profile,
    businessGoal: params.businessGoal,
    preferredModel: params.model,
    envDefaultModel: process.env.GEMINI_MODEL,
    mode: params.mode ?? 'server',
  });
}

export async function generateDatasetChatReply(params: {
  profile: DatasetProfile;
  report: AdvisorReport;
  messages: ChatMessage[];
  question: string;
  model?: string;
  apiKey?: string;
}): Promise<{ reply: string; modelUsed: string }> {
  const apiKey = resolveApiKey(params.apiKey);
  return generateChatWithKey({
    apiKey,
    profile: params.profile,
    report: params.report,
    messages: params.messages,
    question: params.question,
    preferredModel: params.model,
    envDefaultModel: process.env.GEMINI_MODEL,
  });
}

export async function listAvailableGeminiModels(apiKeyOverride?: string): Promise<string[]> {
  const apiKey = resolveApiKey(apiKeyOverride);
  return listLiveGeminiModels(apiKey);
}

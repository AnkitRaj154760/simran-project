import { GoogleGenAI } from '@google/genai';
import {
  ADVISOR_RESPONSE_JSON_SCHEMA,
  ADVISOR_SYSTEM_INSTRUCTION,
  RECOMMENDED_GEMINI_MODELS,
  buildAdvisorPrompt,
  buildChatSystemPrompt,
  buildModelFallbackOrder,
  extractJsonText,
  isModelNotFoundError,
  validateAdvisorReport,
} from '../shared/geminiPrompt.js';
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
  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildAdvisorPrompt(params.profile, params.businessGoal);
  const candidateModels = buildModelFallbackOrder(params.model, process.env.GEMINI_MODEL);

  const startedAt = Date.now();
  let lastError: unknown;

  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
          temperature: 0.25,
          responseMimeType: 'application/json',
          responseJsonSchema: ADVISOR_RESPONSE_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      });

      const rawText = response.text ?? '';
      const parsed = JSON.parse(extractJsonText(rawText));
      const report = validateAdvisorReport(parsed);
      const latencyMs = Date.now() - startedAt;
      const usage = response.usageMetadata;

      return {
        report,
        meta: {
          modelUsed: modelName,
          latencyMs,
          promptTokens: usage?.promptTokenCount,
          outputTokens: usage?.candidatesTokenCount,
          totalTokens: usage?.totalTokenCount,
          generatedAt: new Date().toISOString(),
          mode: params.mode ?? 'server',
          promptPayloadPreview: prompt,
          rawResponsePreview: rawText,
        },
      };
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) {
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to generate recommendations from any candidate Gemini model.');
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
  const ai = new GoogleGenAI({ apiKey });
  const systemPrompt = buildChatSystemPrompt(params.profile, JSON.stringify(params.report));
  const candidateModels = buildModelFallbackOrder(params.model, process.env.GEMINI_MODEL);

  const historyText = params.messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.content}`)
    .join('\n\n');

  const fullPrompt = historyText
    ? `${historyText}\n\nUser: ${params.question}\n\nProvide a concise, evidence-grounded response referencing the dataset's actual columns and findings.`
    : `User Question: ${params.question}`;

  let lastError: unknown;
  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.3,
        },
      });
      return {
        reply: response.text?.trim() || 'No response generated.',
        modelUsed: modelName,
      };
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) continue;
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Failed to obtain chat response from Gemini.');
}

export async function listAvailableGeminiModels(apiKeyOverride?: string): Promise<string[]> {
  const apiKey = resolveApiKey(apiKeyOverride);
  const ai = new GoogleGenAI({ apiKey });
  const pager = await ai.models.list();
  const names: string[] = [];

  for await (const model of pager) {
    const rawName = model.name?.replace(/^models\//, '') ?? '';
    const actions = (model as { supportedActions?: string[] }).supportedActions;
    const supportsGen = !actions || actions.includes('generateContent');
    if (rawName.startsWith('gemini') && supportsGen && !rawName.includes('embedding')) {
      names.push(rawName);
    }
  }

  return names.length > 0 ? names : [...RECOMMENDED_GEMINI_MODELS];
}

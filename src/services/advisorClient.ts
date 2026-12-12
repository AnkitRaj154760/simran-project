import { GoogleGenAI } from '@google/genai';
import {
  ADVISOR_RESPONSE_JSON_SCHEMA,
  ADVISOR_SYSTEM_INSTRUCTION,
  DEFAULT_GEMINI_MODEL,
  RECOMMENDED_GEMINI_MODELS,
  buildAdvisorPrompt,
  buildChatSystemPrompt,
  buildModelFallbackOrder,
  extractJsonText,
  isModelNotFoundError,
  validateAdvisorReport,
} from '../../shared/geminiPrompt';
import type {
  AdvisorApiResponse,
  AdvisorReport,
  ChatMessage,
  DatasetProfile,
  HealthResponse,
} from '../../shared/types';

export async function fetchBackendHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  }
}

export async function fetchAvailableModels(customApiKey?: string): Promise<string[]> {
  const headers: Record<string, string> = {};
  if (customApiKey?.trim()) {
    headers['x-gemini-api-key'] = customApiKey.trim();
  }

  try {
    const res = await fetch('/api/models', { headers });
    if (res.ok) {
      const data = (await res.json()) as { models?: string[] };
      if (Array.isArray(data.models) && data.models.length > 0) {
        return data.models;
      }
    }
  } catch {
    // Fall back to direct browser SDK call if backend is absent
  }

  if (customApiKey?.trim()) {
    const ai = new GoogleGenAI({ apiKey: customApiKey.trim() });
    const pager = await ai.models.list();
    const names: string[] = [];
    for await (const model of pager) {
      const rawName = model.name?.replace(/^models\//, '') ?? '';
      if (rawName.startsWith('gemini') && !rawName.includes('embedding')) {
        names.push(rawName);
      }
    }
    if (names.length > 0) return names;
  }

  return [...RECOMMENDED_GEMINI_MODELS];
}

async function callClientGeminiRecommend(params: {
  profile: DatasetProfile;
  businessGoal?: string;
  model?: string;
  apiKey: string;
}): Promise<AdvisorApiResponse> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const prompt = buildAdvisorPrompt(params.profile, params.businessGoal);
  const candidateModels = buildModelFallbackOrder(params.model, DEFAULT_GEMINI_MODEL);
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
      const usage = response.usageMetadata;

      return {
        report,
        meta: {
          modelUsed: modelName,
          latencyMs: Date.now() - startedAt,
          promptTokens: usage?.promptTokenCount,
          outputTokens: usage?.candidatesTokenCount,
          totalTokens: usage?.totalTokenCount,
          generatedAt: new Date().toISOString(),
          mode: 'client',
          promptPayloadPreview: prompt,
          rawResponsePreview: rawText,
        },
      };
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) continue;
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to generate recommendations from Gemini.');
}

export async function requestAdvisorRecommendations(params: {
  profile: DatasetProfile;
  businessGoal?: string;
  model?: string;
  customApiKey?: string;
}): Promise<AdvisorApiResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.customApiKey?.trim()) {
    headers['x-gemini-api-key'] = params.customApiKey.trim();
  }

  try {
    const res = await fetch('/api/recommend', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        profile: params.profile,
        businessGoal: params.businessGoal,
        model: params.model,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server responded with status ${res.status}`);
      }
      return data as AdvisorApiResponse;
    }

    // Static hosting fallback (e.g. GitHub Pages / static Vite preview returning HTML 404)
    if (params.customApiKey?.trim()) {
      return await callClientGeminiRecommend({
        profile: params.profile,
        businessGoal: params.businessGoal,
        model: params.model,
        apiKey: params.customApiKey.trim(),
      });
    }

    throw new Error(
      'Backend API route /api/recommend is unavailable. Enter a Gemini API key in API Settings to run directly from your browser.'
    );
  } catch (err) {
    if (
      err instanceof TypeError &&
      params.customApiKey?.trim()
    ) {
      return await callClientGeminiRecommend({
        profile: params.profile,
        businessGoal: params.businessGoal,
        model: params.model,
        apiKey: params.customApiKey.trim(),
      });
    }
    throw err;
  }
}

export async function requestDatasetChat(params: {
  profile: DatasetProfile;
  report: AdvisorReport;
  messages: ChatMessage[];
  question: string;
  model?: string;
  customApiKey?: string;
}): Promise<{ reply: string; modelUsed: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.customApiKey?.trim()) {
    headers['x-gemini-api-key'] = params.customApiKey.trim();
  }

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        profile: params.profile,
        report: params.report,
        messages: params.messages,
        question: params.question,
        model: params.model,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chat request failed');
      }
      return data as { reply: string; modelUsed: string };
    }
  } catch (err) {
    if (!(err instanceof TypeError)) throw err;
  }

  if (!params.customApiKey?.trim()) {
    throw new Error('Unable to reach /api/chat and no client Gemini API key is set.');
  }

  const ai = new GoogleGenAI({ apiKey: params.customApiKey.trim() });
  const systemPrompt = buildChatSystemPrompt(params.profile, JSON.stringify(params.report));
  const historyText = params.messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.content}`)
    .join('\n\n');
  const fullPrompt = historyText
    ? `${historyText}\n\nUser: ${params.question}`
    : params.question;

  const candidateModels = buildModelFallbackOrder(params.model, DEFAULT_GEMINI_MODEL);
  let lastError: unknown;
  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
        config: { systemInstruction: systemPrompt, temperature: 0.3 },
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

  throw lastError instanceof Error ? lastError : new Error('Failed to get Gemini reply.');
}

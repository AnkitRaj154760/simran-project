import { RECOMMENDED_GEMINI_MODELS } from '../../shared/geminiPrompt';
import {
  generateAdvisorWithKey,
  generateChatWithKey,
  listLiveGeminiModels,
} from '../../shared/geminiRunner';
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
    return await listLiveGeminiModels(customApiKey.trim());
  }

  return [...RECOMMENDED_GEMINI_MODELS];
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

    if (params.customApiKey?.trim()) {
      return await generateAdvisorWithKey({
        apiKey: params.customApiKey.trim(),
        profile: params.profile,
        businessGoal: params.businessGoal,
        preferredModel: params.model,
        mode: 'client',
      });
    }

    throw new Error(
      'Backend API route /api/recommend is unavailable. Enter a Gemini API key in API Settings to run directly from your browser.'
    );
  } catch (err) {
    if (err instanceof TypeError && params.customApiKey?.trim()) {
      return await generateAdvisorWithKey({
        apiKey: params.customApiKey.trim(),
        profile: params.profile,
        businessGoal: params.businessGoal,
        preferredModel: params.model,
        mode: 'client',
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

  return await generateChatWithKey({
    apiKey: params.customApiKey.trim(),
    profile: params.profile,
    report: params.report,
    messages: params.messages,
    question: params.question,
    preferredModel: params.model,
  });
}

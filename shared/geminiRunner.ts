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
  formatGeminiError,
  isRetryableModelError,
  validateAdvisorReport,
} from './geminiPrompt.js';
import type {
  AdvisorApiResponse,
  AdvisorReport,
  ChatMessage,
  DatasetProfile,
} from './types.js';

export async function listLiveGeminiModels(apiKey: string): Promise<string[]> {
  const ai = new GoogleGenAI({ apiKey });
  const pager = await ai.models.list();
  const names: string[] = [];

  for await (const model of pager) {
    const rawName = model.name?.replace(/^models\//, '') ?? '';
    const actions = (model as { supportedActions?: string[] }).supportedActions;
    const supportsGen = !actions || actions.includes('generateContent');
    if (
      rawName.startsWith('gemini') &&
      supportsGen &&
      !rawName.includes('embedding') &&
      !rawName.includes('imagen') &&
      !rawName.includes('veo') &&
      !rawName.includes('-tts') &&
      !rawName.includes('-image') &&
      !rawName.includes('robotics') &&
      !rawName.includes('computer-use') &&
      !rawName.includes('native-audio')
    ) {
      names.push(rawName);
    }
  }

  return names.length > 0 ? names : [...RECOMMENDED_GEMINI_MODELS];
}

export async function runWithGeminiFallback<T>(params: {
  apiKey: string;
  preferredModel?: string;
  envDefaultModel?: string;
  execute: (ai: GoogleGenAI, modelName: string) => Promise<T>;
}): Promise<{ result: T; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const candidateModels = buildModelFallbackOrder(
    params.preferredModel,
    params.envDefaultModel || DEFAULT_GEMINI_MODEL
  );

  const attempted: string[] = [];
  let lastError: unknown;

  for (const modelName of candidateModels) {
    attempted.push(modelName);
    try {
      const result = await params.execute(ai, modelName);
      return { result, modelUsed: modelName };
    } catch (err) {
      lastError = err;
      if (isRetryableModelError(err)) {
        continue;
      }
      throw new Error(formatGeminiError(err, attempted));
    }
  }

  // Dynamic model discovery fallback if all static models failed with 404/503/429
  try {
    const liveModels = await listLiveGeminiModels(params.apiKey);
    const extraModels = liveModels
      .filter((m) => !attempted.includes(m))
      .slice(0, 3);

    for (const modelName of extraModels) {
      attempted.push(modelName);
      try {
        const result = await params.execute(ai, modelName);
        return { result, modelUsed: modelName };
      } catch (err) {
        lastError = err;
        if (isRetryableModelError(err)) {
          continue;
        }
        throw new Error(formatGeminiError(err, attempted));
      }
    }
  } catch (discoveryErr) {
    if (!isRetryableModelError(discoveryErr) && discoveryErr instanceof Error) {
      // Keep original model error if discovery only failed due to transient issues
      lastError = lastError ?? discoveryErr;
    }
  }

  throw new Error(formatGeminiError(lastError, attempted));
}

export async function generateAdvisorWithKey(params: {
  apiKey: string;
  profile: DatasetProfile;
  businessGoal?: string;
  preferredModel?: string;
  envDefaultModel?: string;
  mode: 'server' | 'client';
}): Promise<AdvisorApiResponse> {
  const prompt = buildAdvisorPrompt(params.profile, params.businessGoal);
  const startedAt = Date.now();

  const { result: response, modelUsed } = await runWithGeminiFallback({
    apiKey: params.apiKey,
    preferredModel: params.preferredModel,
    envDefaultModel: params.envDefaultModel,
    execute: (ai, modelName) =>
      ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
          temperature: 0.25,
          responseMimeType: 'application/json',
          responseJsonSchema: ADVISOR_RESPONSE_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      }),
  });

  const rawText = response.text ?? '';
  const parsed = JSON.parse(extractJsonText(rawText));
  const report = validateAdvisorReport(parsed);
  const usage = response.usageMetadata;

  return {
    report,
    meta: {
      modelUsed,
      latencyMs: Date.now() - startedAt,
      promptTokens: usage?.promptTokenCount,
      outputTokens: usage?.candidatesTokenCount,
      totalTokens: usage?.totalTokenCount,
      generatedAt: new Date().toISOString(),
      mode: params.mode,
      promptPayloadPreview: prompt,
      rawResponsePreview: rawText,
    },
  };
}

export async function generateChatWithKey(params: {
  apiKey: string;
  profile: DatasetProfile;
  report: AdvisorReport;
  messages: ChatMessage[];
  question: string;
  preferredModel?: string;
  envDefaultModel?: string;
}): Promise<{ reply: string; modelUsed: string }> {
  const systemPrompt = buildChatSystemPrompt(params.profile, JSON.stringify(params.report));
  const historyText = params.messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.content}`)
    .join('\n\n');

  const fullPrompt = historyText
    ? `${historyText}\n\nUser: ${params.question}\n\nProvide a concise, evidence-grounded response referencing the dataset's actual columns and findings.`
    : `User Question: ${params.question}`;

  const { result: response, modelUsed } = await runWithGeminiFallback({
    apiKey: params.apiKey,
    preferredModel: params.preferredModel,
    envDefaultModel: params.envDefaultModel,
    execute: (ai, modelName) =>
      ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.3,
        },
      }),
  });

  return {
    reply: response.text?.trim() || 'No response generated.',
    modelUsed,
  };
}

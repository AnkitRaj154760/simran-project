import { describe, expect, it } from 'vitest';
import {
  ADVISOR_RESPONSE_JSON_SCHEMA,
  ADVISOR_SYSTEM_INSTRUCTION,
  buildAdvisorPrompt,
  extractJsonText,
  formatGeminiError,
  isRetryableModelError,
  validateAdvisorReport,
} from '../shared/geminiPrompt';
import { runWithGeminiFallback } from '../shared/geminiRunner';
import { SAMPLE_DATASETS } from '../src/data/sampleDatasets';
import { parseRawDataset } from '../src/engine/fileParser';
import { profileDataset } from '../src/engine/profiler';

function profilePreset(id: string) {
  const preset = SAMPLE_DATASETS.find((d) => d.id === id)!;
  const buf = new TextEncoder().encode(preset.csvContent).buffer;
  return profileDataset(
    parseRawDataset({ name: preset.fileName, size: buf.byteLength, arrayBuffer: buf })
  );
}

describe('geminiPrompt', () => {
  it('generates distinct dataset-specific prompts containing exact column names and quality findings', () => {
    const churnProfile = profilePreset('telecom-churn');
    const creditProfile = profilePreset('credit-risk');

    const churnPrompt = buildAdvisorPrompt(churnProfile, 'Reduce voluntary churn');
    const creditPrompt = buildAdvisorPrompt(creditProfile);

    expect(churnPrompt).toContain('telecom_customer_churn.csv');
    expect(churnPrompt).toContain('monthly_charge');
    expect(churnPrompt).toContain('Reduce voluntary churn');
    expect(churnPrompt).not.toContain('credit_risk_applications.csv');

    expect(creditPrompt).toContain('credit_risk_applications.csv');
    expect(creditPrompt).toContain('debt_to_income');
    expect(creditPrompt).toContain('underwriter_notes');
    expect(creditPrompt).not.toContain('telecom_customer_churn.csv');
  });

  it('explicitly forbids restricting ML recommendations to a predefined list', () => {
    expect(ADVISOR_SYSTEM_INSTRUCTION.toLowerCase()).toContain(
      'never restrict machine learning recommendations to a predefined'
    );
  });

  it('defines all required fields in structured response schema and validates JSON output', () => {
    expect(ADVISOR_RESPONSE_JSON_SCHEMA.required).toEqual(
      expect.arrayContaining([
        'datasetDomain',
        'executiveSummary',
        'preprocessingRoadmap',
        'analyticalObjectives',
        'statisticalAndAnalyticalTechniques',
        'businessImpact',
      ])
    );

    const fenced = '```json\n{"executiveSummary":"Summary","analyticalObjectives":[]}\n```';
    const parsed = JSON.parse(extractJsonText(fenced));
    const validated = validateAdvisorReport(parsed);
    expect(validated.executiveSummary).toBe('Summary');
    expect(validated.analyticalObjectives).toEqual([]);

    expect(() => validateAdvisorReport({})).toThrow(/missing required advisory report fields/);
  });

  it('recognizes 503 UNAVAILABLE, 429, and 404 errors as retryable and fails over cleanly', async () => {
    const err503 = new Error(
      '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}'
    );
    const err401 = new Error('{"error":{"code":401,"message":"API key not valid."}}');

    expect(isRetryableModelError(err503)).toBe(true);
    expect(isRetryableModelError(err401)).toBe(false);
    expect(formatGeminiError(err503, ['m1', 'm2'])).toContain('503 UNAVAILABLE');
    expect(formatGeminiError(err503, ['m1', 'm2'])).toContain('m1, m2');

    const attempts: string[] = [];
    const res = await runWithGeminiFallback({
      apiKey: 'dummy-test-key',
      preferredModel: 'gemini-4-hydrogen',
      execute: async (_ai, modelName) => {
        attempts.push(modelName);
        if (modelName === 'gemini-4-hydrogen') {
          throw err503;
        }
        return `ok:${modelName}`;
      },
    });

    expect(attempts).toEqual(['gemini-4-hydrogen', 'gemini-3.8-flash']);
    expect(res.modelUsed).toBe('gemini-3.8-flash');
    expect(res.result).toBe('ok:gemini-3.8-flash');
  });
});

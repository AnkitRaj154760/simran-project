import type { AdvisorReport, DatasetProfile } from './types.js';

export const RECOMMENDED_GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-4-neon',
] as const;

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

export function buildModelFallbackOrder(
  preferred?: string,
  envDefault?: string
): string[] {
  const raw = [
    preferred?.trim(),
    envDefault?.trim() || DEFAULT_GEMINI_MODEL,
    ...RECOMMENDED_GEMINI_MODELS,
  ].filter((m): m is string => Boolean(m && m.length > 0));
  return Array.from(new Set(raw));
}

export function isModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('404') ||
    msg.toLowerCase().includes('not found') ||
    msg.toLowerCase().includes('not supported for generatecontent')
  );
}

export function isRetryableModelError(err: unknown): boolean {
  if (isModelNotFoundError(err)) return true;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('"code":500') ||
    msg.includes('status":500')
  );
}

export function formatGeminiError(err: unknown, attemptedModels: string[] = []): string {
  const raw = err instanceof Error ? err.message : String(err);
  let readable = raw;

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        const prefix = parsed.error.code ? `${parsed.error.code} ${parsed.error.status || ''}`.trim() : '';
        readable = prefix ? `${prefix}: ${parsed.error.message}` : parsed.error.message;
      }
    }
  } catch {
    // Keep original message if not JSON
  }

  if (attemptedModels.length > 1 && isRetryableModelError(err)) {
    return `${readable} (Automatically tried fallback models: ${attemptedModels.join(', ')}. Please wait a few seconds and click Retry, or switch models in API Settings.)`;
  }

  return readable;
}

export function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

export function validateAdvisorReport(candidate: unknown): AdvisorReport {
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Gemini returned an empty or non-object JSON payload.');
  }
  const obj = candidate as Partial<AdvisorReport>;
  if (!obj.executiveSummary || !Array.isArray(obj.analyticalObjectives)) {
    throw new Error('Gemini response is missing required advisory report fields.');
  }
  return {
    datasetDomain: obj.datasetDomain || 'General Business Analytics',
    executiveSummary: obj.executiveSummary,
    datasetCharacteristicsSummary: obj.datasetCharacteristicsSummary || '',
    dataQualityAssessment: obj.dataQualityAssessment || '',
    preprocessingRoadmap: Array.isArray(obj.preprocessingRoadmap) ? obj.preprocessingRoadmap : [],
    analyticalObjectives: obj.analyticalObjectives,
    statisticalAndAnalyticalTechniques: Array.isArray(obj.statisticalAndAnalyticalTechniques)
      ? obj.statisticalAndAnalyticalTechniques
      : [],
    businessImpact: obj.businessImpact ?? {
      businessApplications: [],
      expectedOutcomes: [],
      limitationsAndRisks: [],
    },
  };
}

function truncateCell(value: string, maxLen = 90): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3)}...`;
}

/**
 * Serializes a compact, high-signal representation of the DatasetProfile for Gemini
 * so every column, statistic, quality flag, and sample row is represented without exceeding payload limits.
 */
export function buildCompactProfileForGemini(profile: DatasetProfile) {
  return {
    datasetMetadata: {
      fileName: profile.fileName,
      fileFormat: profile.fileFormat,
      sheetName: profile.sheetName ?? null,
      rowCount: profile.rowCount,
      columnCount: profile.columnCount,
      missingCellsTotal: profile.missingCellsTotal,
      missingCellsPct: Number(profile.missingCellsPct.toFixed(2)),
      duplicateRowCount: profile.duplicateRowCount,
      duplicateRowPct: Number(profile.duplicateRowPct.toFixed(2)),
      emptyRowCount: profile.emptyRowCount,
      healthScore: profile.healthScore,
      healthGrade: profile.healthGrade,
      shapeClassification: profile.shapeClassification,
      typeBreakdown: profile.typeBreakdown,
    },
    columns: profile.columns.map((col) => ({
      name: col.name,
      inferredType: col.inferredType,
      rawTypeHint: col.rawTypeHint,
      nonNullCount: col.nonNullCount,
      missingCount: col.missingCount,
      missingPct: Number(col.missingPct.toFixed(2)),
      uniqueCount: col.uniqueCount,
      uniqueRatio: Number(col.uniqueRatio.toFixed(4)),
      qualityFlags: col.qualityFlags,
      qualityNotes: col.qualityNotes,
      sampleValues: col.sampleValues.slice(0, 5).map((v) => truncateCell(v, 60)),
      numericSummary: col.numericStats
        ? {
            min: col.numericStats.min,
            max: col.numericStats.max,
            mean: Number(col.numericStats.mean.toFixed(4)),
            median: Number(col.numericStats.median.toFixed(4)),
            stdDev: Number(col.numericStats.stdDev.toFixed(4)),
            q1: Number(col.numericStats.q1.toFixed(4)),
            q3: Number(col.numericStats.q3.toFixed(4)),
            skewness: Number(col.numericStats.skewness.toFixed(3)),
            zeroCount: col.numericStats.zeroCount,
            negativeCount: col.numericStats.negativeCount,
            outlierCount: col.numericStats.outlierCount,
            outlierPct: Number(col.numericStats.outlierPct.toFixed(2)),
          }
        : undefined,
      categoricalSummary: col.categoricalStats
        ? {
            topValues: col.categoricalStats.topValues.slice(0, 5),
            entropy: Number(col.categoricalStats.entropy.toFixed(3)),
            avgLength: Number(col.categoricalStats.avgLength.toFixed(1)),
            whitespaceCount: col.categoricalStats.whitespaceCount,
            caseCollisionCount: col.categoricalStats.caseCollisionCount,
          }
        : undefined,
      dateSummary: col.dateStats
        ? {
            minDate: col.dateStats.minDate,
            maxDate: col.dateStats.maxDate,
            spanDays: col.dateStats.spanDays,
            inferredGranularity: col.dateStats.inferredGranularity,
            invalidDateCount: col.dateStats.invalidDateCount,
          }
        : undefined,
    })),
    detectedQualityIssues: profile.qualityIssues.map((issue) => ({
      severity: issue.severity,
      category: issue.category,
      title: issue.title,
      affectedColumns: issue.affectedColumns,
      metric: issue.metric,
      description: issue.description,
    })),
    topNumericCorrelations: profile.correlations.slice(0, 15),
    sampleRowsPreview: profile.sampleRows.slice(0, 5).map((row) => {
      const sanitized: Record<string, string> = {};
      for (const col of profile.columns) {
        sanitized[col.name] = truncateCell(row[col.name] ?? '', 70);
      }
      return sanitized;
    }),
  };
}

export const ADVISOR_SYSTEM_INSTRUCTION = `You are an Principal Data Scientist, Machine Learning Architect, and Business Analytics Strategist.
Your role is to examine the exact structural, statistical, and quality profile of an uploaded dataset and deliver rigorous, dataset-grounded recommendations.

CRITICAL RULES:
1. Ground every single claim, target suggestion, feature list, excluded column, algorithm ranking, statistical test, and business limitation in the ACTUAL columns, row count, data types, distributions, missingness, correlations, and quality issues of THIS dataset. Never invent column names or metrics not present in the profile.
2. NEVER restrict machine learning recommendations to a predefined or canned list of algorithms. Dynamically evaluate the entire landscape of machine learning, statistical learning, deep tabular architectures, survival models, time-series models, Bayesian models, clustering, anomaly detection, causal/uplift, or NLP techniques as appropriate for this specific dataset's size (n rows x p columns), feature types, missingness, skewness, class balance, temporal structure, and interpretability needs.
3. For EVERY analytical objective you propose:
   - Identify candidate target variable(s) (or explicitly state ["None (Unsupervised)"] if clustering/anomaly detection/dimensionality reduction).
   - List relevant input variables and explicitly list excluded variables (such as ID columns, constant columns, or data-leakage columns) with exact reasons.
   - Recommend and RANK at least 3 distinct ML algorithms (rank 1 = best suited) with numeric suitabilityScore (0-100) and dataset-specific reasoning.
   - Explicitly justify WHY the #1 Best-Suited Algorithm outperforms the runners-up on this dataset.
4. Recommend concrete statistical & analytical techniques (hypothesis tests, dependency checks, decomposition, dimensionality reduction, diagnostic tests) citing the exact columns they apply to.
5. Clearly explain potential business applications, measurable expected outcomes/KPIs, and dataset-specific limitations/risks (e.g., sample size, missingness bias, causality limits, leakage, fairness/proxy attributes, temporal drift).
6. Output strictly valid JSON matching the requested schema.`;

export function buildAdvisorPrompt(
  profile: DatasetProfile,
  businessGoal?: string
): string {
  const compactProfile = buildCompactProfileForGemini(profile);
  const goalBlock =
    businessGoal && businessGoal.trim().length > 0
      ? `\nUSER-PROVIDED BUSINESS CONTEXT / GOAL:\n"${businessGoal.trim()}"\nPrioritize objectives aligned with this goal while still surfacing other valuable analytical opportunities present in the dataset.\n`
      : '\nUSER-PROVIDED BUSINESS CONTEXT / GOAL:\nNone provided — infer the domain, business context, and highest-value analytical objectives directly from the schema, column names, and sample rows.\n';

  return `Analyze the following profiled dataset and produce a comprehensive, dynamic Machine Learning & Data Analytics Advisory Report.
${goalBlock}
DATASET PROFILE (JSON):
${JSON.stringify(compactProfile, null, 2)}

Ensure:
- At least 2 to 4 diverse Analytical Objectives (e.g., Primary supervised/forecasting objective plus Secondary/Exploratory objectives like segmentation, anomaly detection, driver analysis, etc., whenever supported by the columns).
- Every column referenced in targetVariables, relevantInputVariables, excludedVariables, preprocessingRoadmap, and statisticalAndAnalyticalTechniques MUST match an exact column name from the dataset profile above.
- Explain concrete preprocessing steps tailored to the specific missing values, skewness, outliers, formatting anomalies, duplicates, high-cardinality columns, and leakage risks observed in this dataset.`;
}

export function buildChatSystemPrompt(
  profile: DatasetProfile,
  reportJson: string
): string {
  const compactProfile = buildCompactProfileForGemini(profile);
  return `You are an AI Data Analytics Advisor answering follow-up questions about a specific uploaded dataset.
Stay strictly grounded in the dataset profile and the generated advisory report below. Reference actual column names, counts, distributions, and quality issues. Keep responses clear, structured, actionable, and concise.

DATASET PROFILE:
${JSON.stringify(compactProfile)}

CURRENT ADVISORY REPORT:
${reportJson}`;
}

export const ADVISOR_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    datasetDomain: {
      type: 'string',
      description: 'Inferred industry or business domain (e.g., Telecom Retention, Retail E-Commerce, Credit Underwriting).',
    },
    executiveSummary: {
      type: 'string',
      description: 'Concise 2-4 sentence executive overview of what the dataset represents, its readiness, and highest-value analytical opportunity.',
    },
    datasetCharacteristicsSummary: {
      type: 'string',
      description: 'Detailed interpretation of dataset dimensions, feature mix, distributions, temporal span, and structural traits.',
    },
    dataQualityAssessment: {
      type: 'string',
      description: 'Assessment of missingness patterns, duplicates, outliers, leakage candidates, encoding challenges, and overall modeling readiness.',
    },
    preprocessingRoadmap: {
      type: 'array',
      minItems: 2,
      items: {
        type: 'object',
        properties: {
          stepOrder: { type: 'integer' },
          stage: { type: 'string' },
          targetColumns: { type: 'array', items: { type: 'string' } },
          action: { type: 'string' },
          rationale: { type: 'string' },
        },
        required: ['stepOrder', 'stage', 'targetColumns', 'action', 'rationale'],
        additionalProperties: false,
      },
    },
    analyticalObjectives: {
      type: 'array',
      minItems: 2,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          problemType: { type: 'string' },
          priority: { type: 'string', enum: ['Primary', 'Secondary', 'Exploratory'] },
          targetVariables: { type: 'array', items: { type: 'string' } },
          targetRationale: { type: 'string' },
          relevantInputVariables: { type: 'array', items: { type: 'string' } },
          excludedVariables: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                column: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['column', 'reason'],
              additionalProperties: false,
            },
          },
          evaluationMetrics: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              properties: {
                metric: { type: 'string' },
                whyAppropriate: { type: 'string' },
              },
              required: ['metric', 'whyAppropriate'],
              additionalProperties: false,
            },
          },
          bestSuitedAlgorithm: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              justification: { type: 'string' },
              whyBetterThanAlternatives: { type: 'string' },
            },
            required: ['name', 'justification', 'whyBetterThanAlternatives'],
            additionalProperties: false,
          },
          rankedAlgorithms: {
            type: 'array',
            minItems: 3,
            items: {
              type: 'object',
              properties: {
                rank: { type: 'integer' },
                name: { type: 'string' },
                family: { type: 'string' },
                suitabilityScore: { type: 'number', minimum: 0, maximum: 100 },
                whyItFitsDataset: { type: 'string' },
                preprocessingForAlgorithm: { type: 'array', items: { type: 'string' } },
                keyHyperparametersToTune: { type: 'array', items: { type: 'string' } },
                pros: { type: 'array', items: { type: 'string' } },
                tradeOffs: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'rank',
                'name',
                'family',
                'suitabilityScore',
                'whyItFitsDataset',
                'preprocessingForAlgorithm',
                'keyHyperparametersToTune',
                'pros',
                'tradeOffs',
              ],
              additionalProperties: false,
            },
          },
        },
        required: [
          'id',
          'title',
          'problemType',
          'priority',
          'targetVariables',
          'targetRationale',
          'relevantInputVariables',
          'excludedVariables',
          'evaluationMetrics',
          'bestSuitedAlgorithm',
          'rankedAlgorithms',
        ],
        additionalProperties: false,
      },
    },
    statisticalAndAnalyticalTechniques: {
      type: 'array',
      minItems: 3,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string' },
          targetColumns: { type: 'array', items: { type: 'string' } },
          purpose: { type: 'string' },
          expectedInsight: { type: 'string' },
        },
        required: ['name', 'category', 'targetColumns', 'purpose', 'expectedInsight'],
        additionalProperties: false,
      },
    },
    businessImpact: {
      type: 'object',
      properties: {
        businessApplications: {
          type: 'array',
          minItems: 2,
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              targetAudience: { type: 'string' },
              description: { type: 'string' },
              decisionEnabled: { type: 'string' },
            },
            required: ['title', 'targetAudience', 'description', 'decisionEnabled'],
            additionalProperties: false,
          },
        },
        expectedOutcomes: {
          type: 'array',
          minItems: 2,
          items: {
            type: 'object',
            properties: {
              outcome: { type: 'string' },
              measurableKpi: { type: 'string' },
              timeframe: { type: 'string' },
            },
            required: ['outcome', 'measurableKpi', 'timeframe'],
            additionalProperties: false,
          },
        },
        limitationsAndRisks: {
          type: 'array',
          minItems: 2,
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              title: { type: 'string' },
              explanation: { type: 'string' },
              mitigation: { type: 'string' },
            },
            required: ['category', 'title', 'explanation', 'mitigation'],
            additionalProperties: false,
          },
        },
      },
      required: ['businessApplications', 'expectedOutcomes', 'limitationsAndRisks'],
      additionalProperties: false,
    },
  },
  required: [
    'datasetDomain',
    'executiveSummary',
    'datasetCharacteristicsSummary',
    'dataQualityAssessment',
    'preprocessingRoadmap',
    'analyticalObjectives',
    'statisticalAndAnalyticalTechniques',
    'businessImpact',
  ],
  additionalProperties: false,
} as const;

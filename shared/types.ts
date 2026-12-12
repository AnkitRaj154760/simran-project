export type ColumnSemanticType =
  | 'numeric_continuous'
  | 'numeric_discrete'
  | 'categorical'
  | 'boolean'
  | 'datetime'
  | 'text'
  | 'identifier'
  | 'constant'
  | 'empty';

export type ColumnQualityFlag =
  | 'high_missing'
  | 'moderate_missing'
  | 'constant_value'
  | 'identifier_like'
  | 'high_cardinality'
  | 'skewed_distribution'
  | 'contains_outliers'
  | 'mixed_types'
  | 'formatting_inconsistency'
  | 'whitespace_issues'
  | 'currency_or_percent_string'
  | 'potential_target_candidate'
  | 'class_imbalance';

export interface HistogramBin {
  label: string;
  min: number;
  max: number;
  count: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface NumericColumnStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number;
  zeroCount: number;
  negativeCount: number;
  outlierCount: number;
  outlierPct: number;
  histogram: HistogramBin[];
}

export interface CategoricalColumnStats {
  topValues: CategoryFrequency[];
  entropy: number;
  avgLength: number;
  maxLength: number;
  whitespaceCount: number;
  caseCollisionCount: number;
}

export interface DateColumnStats {
  minDate: string;
  maxDate: string;
  spanDays: number;
  inferredGranularity: string;
  invalidDateCount: number;
}

export interface ColumnProfile {
  index: number;
  name: string;
  inferredType: ColumnSemanticType;
  rawTypeHint: string;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniqueRatio: number;
  sampleValues: string[];
  numericStats?: NumericColumnStats;
  categoricalStats?: CategoricalColumnStats;
  dateStats?: DateColumnStats;
  qualityFlags: ColumnQualityFlag[];
  qualityNotes: string[];
}

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface QualityIssue {
  id: string;
  severity: IssueSeverity;
  category:
    | 'missing_data'
    | 'duplicates'
    | 'leakage_risk'
    | 'distribution'
    | 'formatting'
    | 'cardinality'
    | 'imbalance'
    | 'collinearity'
    | 'schema';
  title: string;
  affectedColumns: string[];
  metric: string;
  description: string;
  recommendedPreprocessing: string;
}

export interface CorrelationPair {
  columnA: string;
  columnB: string;
  pearsonR: number;
  strength: 'very_strong' | 'strong' | 'moderate';
}

export interface ParsedSheetInfo {
  name: string;
  rowCount: number;
  columnCount: number;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: 'csv' | 'tsv' | 'xlsx' | 'xls' | 'xlsm';
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets: ParsedSheetInfo[];
  rowCount: number;
  columnCount: number;
  totalCells: number;
  missingCellsTotal: number;
  missingCellsPct: number;
  duplicateRowCount: number;
  duplicateRowPct: number;
  emptyRowCount: number;
  memoryEstimateKB: number;
  healthScore: number;
  healthGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  shapeClassification: string;
  typeBreakdown: Record<ColumnSemanticType, number>;
  columns: ColumnProfile[];
  qualityIssues: QualityIssue[];
  correlations: CorrelationPair[];
  sampleRows: Record<string, string>[];
}

export interface AlgorithmRecommendation {
  rank: number;
  name: string;
  family: string;
  suitabilityScore: number;
  whyItFitsDataset: string;
  preprocessingForAlgorithm: string[];
  keyHyperparametersToTune: string[];
  pros: string[];
  tradeOffs: string[];
}

export interface ExcludedVariableNote {
  column: string;
  reason: string;
}

export interface EvaluationMetricAdvice {
  metric: string;
  whyAppropriate: string;
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  problemType: string;
  priority: 'Primary' | 'Secondary' | 'Exploratory';
  targetVariables: string[];
  targetRationale: string;
  relevantInputVariables: string[];
  excludedVariables: ExcludedVariableNote[];
  evaluationMetrics: EvaluationMetricAdvice[];
  bestSuitedAlgorithm: {
    name: string;
    justification: string;
    whyBetterThanAlternatives: string;
  };
  rankedAlgorithms: AlgorithmRecommendation[];
}

export interface StatisticalTechnique {
  name: string;
  category: string;
  targetColumns: string[];
  purpose: string;
  expectedInsight: string;
}

export interface PreprocessingStep {
  stepOrder: number;
  stage: string;
  targetColumns: string[];
  action: string;
  rationale: string;
}

export interface BusinessApplication {
  title: string;
  targetAudience: string;
  description: string;
  decisionEnabled: string;
}

export interface ExpectedOutcome {
  outcome: string;
  measurableKpi: string;
  timeframe: string;
}

export interface AnalysisLimitation {
  category: string;
  title: string;
  explanation: string;
  mitigation: string;
}

export interface BusinessImpactSection {
  businessApplications: BusinessApplication[];
  expectedOutcomes: ExpectedOutcome[];
  limitationsAndRisks: AnalysisLimitation[];
}

export interface AdvisorReport {
  datasetDomain: string;
  executiveSummary: string;
  datasetCharacteristicsSummary: string;
  dataQualityAssessment: string;
  preprocessingRoadmap: PreprocessingStep[];
  analyticalObjectives: AnalyticalObjective[];
  statisticalAndAnalyticalTechniques: StatisticalTechnique[];
  businessImpact: BusinessImpactSection;
}

export interface GeminiExecutionMeta {
  modelUsed: string;
  latencyMs: number;
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  generatedAt: string;
  mode: 'server' | 'client';
  promptPayloadPreview: string;
  rawResponsePreview: string;
}

export interface AdvisorApiResponse {
  report: AdvisorReport;
  meta: GeminiExecutionMeta;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelUsed?: string;
}

export interface HealthResponse {
  status: 'ok';
  serverKeyConfigured: boolean;
  defaultModel: string;
  recommendedModels: string[];
}

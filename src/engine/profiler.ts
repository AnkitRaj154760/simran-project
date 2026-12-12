import type {
  CategoricalColumnStats,
  CategoryFrequency,
  ColumnProfile,
  ColumnQualityFlag,
  ColumnSemanticType,
  CorrelationPair,
  DatasetProfile,
  DateColumnStats,
  HistogramBin,
  NumericColumnStats,
  QualityIssue,
} from '../../shared/types';
import type { ParsedDataset } from './fileParser';

const MISSING_SENTINELS = new Set([
  '',
  'na',
  'n/a',
  'n.a.',
  'null',
  'none',
  'nan',
  '#n/a',
  '#na',
  '#value!',
  'nil',
  'missing',
  'undefined',
  '-',
  '--',
  '?',
]);

const BOOLEAN_PAIRS = new Set([
  'true',
  'false',
  'yes',
  'no',
  'y',
  'n',
  't',
  'f',
  '1',
  '0',
]);

const ID_NAME_REGEX =
  /(^id$|_id$|id$|^uuid$|^guid$|_uuid$|_code$|^sku$|^ssn$|account_no|customer_no|order_no|invoice_no|transaction_id|record_id)/i;

const CURRENCY_PERCENT_REGEX = /^([$€£¥₹]|usd|eur|inr|gbp)?\s*[+-]?\d[\d,]*(\.\d+)?\s*%?$/i;

const DATE_SHAPE_REGEX =
  /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}([T\s]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(\s+\d{1,2}:\d{2}(:\d{2})?)?|\d{1,2}[-\s][A-Za-z]{3,9}[-\s]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})$/;

export function isMissingCell(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return true;
  return MISSING_SENTINELS.has(trimmed.toLowerCase());
}

interface ParsedNumericCandidate {
  value: number;
  isCurrencyOrPercent: boolean;
}

function tryParseNumeric(raw: string): ParsedNumericCandidate | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;

  // Reject hex/octal/date-like strings
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed)) return null;

  // Plain number or comma-grouped number
  const plain = trimmed.replace(/,/g, '');
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(plain)) {
    const num = Number(plain);
    if (Number.isFinite(num)) {
      return { value: num, isCurrencyOrPercent: false };
    }
  }

  // Currency or percentage string e.g. "$1,250.50", "42.5%", "₹9,000"
  if (CURRENCY_PERCENT_REGEX.test(trimmed)) {
    const stripped = trimmed
      .replace(/[$€£¥₹%,\s]/g, '')
      .replace(/^(usd|eur|inr|gbp)/i, '');
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(stripped)) {
      const num = Number(stripped);
      if (Number.isFinite(num)) {
        return { value: num, isCurrencyOrPercent: true };
      }
    }
  }

  return null;
}

function tryParseDateTimestamp(raw: string): number | null {
  const trimmed = raw.trim();
  if (!DATE_SHAPE_REGEX.test(trimmed)) return null;
  const ts = Date.parse(trimmed);
  if (Number.isNaN(ts)) return null;
  // Sanity bounds: year 1900 to 2150
  if (ts < -2208988800000 || ts > 5680281600000) return null;
  return ts;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildHistogram(sorted: number[], binsCount = 8): HistogramBin[] {
  if (sorted.length === 0) return [];
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (min === max) {
    return [{ label: `${formatShortNum(min)}`, min, max, count: sorted.length }];
  }
  const width = (max - min) / binsCount;
  const counts = new Array<number>(binsCount).fill(0);
  for (const v of sorted) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binsCount) idx = binsCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  return counts.map((count, idx) => {
    const bMin = min + idx * width;
    const bMax = idx === binsCount - 1 ? max : min + (idx + 1) * width;
    return {
      label: `${formatShortNum(bMin)}–${formatShortNum(bMax)}`,
      min: Number(bMin.toFixed(4)),
      max: Number(bMax.toFixed(4)),
      count,
    };
  });
}

function formatShortNum(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1);
}

function computeNumericStats(values: number[]): NumericColumnStats {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];

  let sum = 0;
  let zeroCount = 0;
  let negativeCount = 0;
  for (const v of sorted) {
    sum += v;
    if (v === 0) zeroCount++;
    if (v < 0) negativeCount++;
  }
  const mean = sum / n;

  let m2 = 0;
  let m3 = 0;
  for (const v of sorted) {
    const diff = v - mean;
    m2 += diff * diff;
    m3 += diff * diff * diff;
  }

  const variance = n > 1 ? m2 / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);
  const popStd = Math.sqrt(m2 / n);
  const skewness = popStd > 1e-12 && n >= 3 ? m3 / n / Math.pow(popStd, 3) : 0;

  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  let outlierCount = 0;
  if (iqr > 0) {
    for (const v of sorted) {
      if (v < lowerFence || v > upperFence) outlierCount++;
    }
  }

  return {
    min,
    max,
    mean,
    median,
    stdDev,
    q1,
    q3,
    iqr,
    skewness,
    zeroCount,
    negativeCount,
    outlierCount,
    outlierPct: n > 0 ? (outlierCount / n) * 100 : 0,
    histogram: buildHistogram(sorted, Math.min(8, Math.max(4, Math.ceil(Math.sqrt(n))))),
  };
}

function computeCategoricalStats(
  nonNullStrings: string[],
  valueCounts: Map<string, number>
): CategoricalColumnStats {
  const n = nonNullStrings.length;
  let totalLen = 0;
  let maxLength = 0;
  let whitespaceCount = 0;
  const lowerCaseVariants = new Map<string, Set<string>>();

  for (const raw of nonNullStrings) {
    totalLen += raw.length;
    if (raw.length > maxLength) maxLength = raw.length;
    if (raw !== raw.trim()) whitespaceCount++;
    const norm = raw.trim().toLowerCase();
    let set = lowerCaseVariants.get(norm);
    if (!set) {
      set = new Set();
      lowerCaseVariants.set(norm, set);
    }
    set.add(raw.trim());
  }

  let caseCollisionCount = 0;
  for (const variants of lowerCaseVariants.values()) {
    if (variants.size > 1) caseCollisionCount++;
  }

  const sortedEntries = [...valueCounts.entries()].sort((a, b) => b[1] - a[1]);
  const topValues: CategoryFrequency[] = sortedEntries.slice(0, 6).map(([value, count]) => ({
    value,
    count,
    percentage: n > 0 ? Number(((count / n) * 100).toFixed(2)) : 0,
  }));

  let entropy = 0;
  if (n > 0) {
    for (const [, count] of sortedEntries) {
      const p = count / n;
      if (p > 0) entropy -= p * Math.log2(p);
    }
  }

  return {
    topValues,
    entropy,
    avgLength: n > 0 ? totalLen / n : 0,
    maxLength,
    whitespaceCount,
    caseCollisionCount,
  };
}

function computeDateStats(timestamps: number[], invalidDateCount: number): DateColumnStats {
  const sorted = [...timestamps].sort((a, b) => a - b);
  const minTs = sorted[0];
  const maxTs = sorted[sorted.length - 1];
  const spanDays = Number(((maxTs - minTs) / 86_400_000).toFixed(1));

  let inferredGranularity = 'Single timestamp';
  if (sorted.length > 1 && spanDays > 0) {
    const gapsHours: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const diffHours = (sorted[i] - sorted[i - 1]) / 3_600_000;
      if (diffHours > 0) gapsHours.push(diffHours);
    }
    if (gapsHours.length > 0) {
      gapsHours.sort((a, b) => a - b);
      const medianGap = quantile(gapsHours, 0.5);
      if (medianGap < 2) inferredGranularity = 'Sub-hourly / Hourly';
      else if (medianGap < 36) inferredGranularity = 'Daily';
      else if (medianGap < 200) inferredGranularity = 'Weekly';
      else if (medianGap < 800) inferredGranularity = 'Monthly';
      else inferredGranularity = 'Quarterly / Yearly';
    }
  }

  return {
    minDate: new Date(minTs).toISOString().slice(0, 10),
    maxDate: new Date(maxTs).toISOString().slice(0, 10),
    spanDays,
    inferredGranularity,
    invalidDateCount,
  };
}

function computePearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 5) return null;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den < 1e-12) return null;
  return num / den;
}

export function profileDataset(parsed: ParsedDataset): DatasetProfile {
  const rowCount = parsed.rows.length;
  const columnCount = parsed.headers.length;
  const totalCells = rowCount * columnCount;

  // Duplicate rows calculation
  const rowHashes = new Set<string>();
  let duplicateRowCount = 0;
  for (let r = 0; r < rowCount; r++) {
    const key = parsed.rows[r].map((c) => c.trim()).join('\u0001');
    if (rowHashes.has(key)) {
      duplicateRowCount++;
    } else {
      rowHashes.add(key);
    }
  }

  let missingCellsTotal = 0;
  const columns: ColumnProfile[] = [];
  const numericColumnVectors = new Map<string, (number | null)[]>();

  for (let colIdx = 0; colIdx < columnCount; colIdx++) {
    const colName = parsed.headers[colIdx];
    const nonNullRaw: string[] = [];
    const valueCounts = new Map<string, number>();
    const numericValues: number[] = [];
    const numericVector: (number | null)[] = new Array(rowCount).fill(null);
    const dateTimestamps: number[] = [];
    const sampleSet = new Set<string>();

    let missingCount = 0;
    let currencyOrPercentHits = 0;
    let sentinelMissingStringsUsed = 0;

    for (let r = 0; r < rowCount; r++) {
      const raw = parsed.rows[r][colIdx] ?? '';
      if (isMissingCell(raw)) {
        missingCount++;
        if (raw.trim().length > 0) sentinelMissingStringsUsed++;
        continue;
      }

      const trimmed = raw.trim();
      nonNullRaw.push(raw);
      valueCounts.set(trimmed, (valueCounts.get(trimmed) ?? 0) + 1);
      if (sampleSet.size < 6) sampleSet.add(trimmed);

      const numCandidate = tryParseNumeric(raw);
      if (numCandidate !== null) {
        numericValues.push(numCandidate.value);
        numericVector[r] = numCandidate.value;
        if (numCandidate.isCurrencyOrPercent) currencyOrPercentHits++;
      } else {
        const dt = tryParseDateTimestamp(raw);
        if (dt !== null) {
          dateTimestamps.push(dt);
        }
      }
    }

    missingCellsTotal += missingCount;
    const nonNullCount = nonNullRaw.length;
    const missingPct = rowCount > 0 ? (missingCount / rowCount) * 100 : 0;
    const uniqueCount = valueCounts.size;
    const uniqueRatio = nonNullCount > 0 ? uniqueCount / nonNullCount : 0;

    const qualityFlags: ColumnQualityFlag[] = [];
    const qualityNotes: string[] = [];

    if (missingPct >= 30) {
      qualityFlags.push('high_missing');
      qualityNotes.push(`${missingPct.toFixed(1)}% missing values — evaluate imputation vs column removal.`);
    } else if (missingPct >= 5) {
      qualityFlags.push('moderate_missing');
      qualityNotes.push(`${missingPct.toFixed(1)}% missing values require imputation.`);
    }

    if (sentinelMissingStringsUsed > 0) {
      qualityNotes.push(
        `Contains ${sentinelMissingStringsUsed} sentinel missing string(s) (e.g., N/A, null, -).`
      );
    }

    const numericRatio = nonNullCount > 0 ? numericValues.length / nonNullCount : 0;
    const dateRatio = nonNullCount > 0 ? dateTimestamps.length / nonNullCount : 0;

    let inferredType: ColumnSemanticType = 'categorical';
    let rawTypeHint = 'string';
    let numericStats: NumericColumnStats | undefined;
    let categoricalStats: CategoricalColumnStats | undefined;
    let dateStats: DateColumnStats | undefined;

    if (nonNullCount === 0) {
      inferredType = 'empty';
      rawTypeHint = 'all_missing';
      qualityFlags.push('high_missing');
      qualityNotes.push('100% missing — candidate for removal.');
    } else if (uniqueCount === 1) {
      inferredType = 'constant';
      rawTypeHint = numericRatio === 1 ? 'constant_number' : 'constant_string';
      qualityFlags.push('constant_value');
      qualityNotes.push('Zero variance (single unique value) — provides no predictive signal.');
    } else if (dateRatio >= 0.85) {
      inferredType = 'datetime';
      rawTypeHint = 'date_or_timestamp';
      dateStats = computeDateStats(dateTimestamps, nonNullCount - dateTimestamps.length);
      if (dateTimestamps.length < nonNullCount) {
        qualityFlags.push('mixed_types');
        qualityNotes.push(
          `${nonNullCount - dateTimestamps.length} unparseable date values detected.`
        );
      }
    } else if (
      uniqueCount === 2 &&
      [...valueCounts.keys()].every((v) => BOOLEAN_PAIRS.has(v.toLowerCase()))
    ) {
      inferredType = 'boolean';
      rawTypeHint = numericRatio === 1 ? 'binary_0_1' : 'boolean_label';
      categoricalStats = computeCategoricalStats(nonNullRaw, valueCounts);
    } else if (numericRatio >= 0.85) {
      const allIntegers = numericValues.every((v) => Number.isInteger(v));
      const looksLikeIdByName = ID_NAME_REGEX.test(colName);
      const isIntegerId =
        allIntegers &&
        nonNullCount >= 8 &&
        uniqueRatio >= 0.96 &&
        (looksLikeIdByName || colName.toLowerCase().includes('code'));

      if (isIntegerId) {
        inferredType = 'identifier';
        rawTypeHint = 'integer_identifier';
        qualityFlags.push('identifier_like');
        qualityNotes.push('Unique integer identifier — exclude from model features to prevent memorization.');
      } else {
        inferredType = allIntegers ? 'numeric_discrete' : 'numeric_continuous';
        if (currencyOrPercentHits > nonNullCount * 0.5) {
          const hasPct = nonNullRaw.some((s) => s.includes('%'));
          rawTypeHint = hasPct ? 'percentage_string' : 'currency_string';
          qualityFlags.push('currency_or_percent_string');
          qualityNotes.push('Stored as formatted currency/percentage strings — strip symbols before modeling.');
        } else {
          rawTypeHint = allIntegers ? 'integer' : 'float';
        }
        numericStats = computeNumericStats(numericValues);
        numericColumnVectors.set(colName, numericVector);

        if (numericValues.length < nonNullCount) {
          qualityFlags.push('mixed_types');
          qualityNotes.push(
            `${nonNullCount - numericValues.length} non-numeric string value(s) mixed into numeric column.`
          );
        }
        if (Math.abs(numericStats.skewness) >= 1.5) {
          qualityFlags.push('skewed_distribution');
          qualityNotes.push(
            `Strong skewness (${numericStats.skewness.toFixed(2)}) — consider log/Yeo-Johnson transform or tree-based models.`
          );
        }
        if (numericStats.outlierPct >= 3) {
          qualityFlags.push('contains_outliers');
          qualityNotes.push(
            `${numericStats.outlierCount} IQR outliers (${numericStats.outlierPct.toFixed(1)}%).`
          );
        }
      }
    } else {
      // String / Categorical / Identifier / Text
      categoricalStats = computeCategoricalStats(nonNullRaw, valueCounts);
      const avgWords =
        nonNullRaw.reduce((acc, v) => acc + v.trim().split(/\s+/).length, 0) / nonNullCount;

      const isIdLike =
        nonNullCount >= 8 &&
        ((ID_NAME_REGEX.test(colName) && uniqueRatio >= 0.75) ||
          (uniqueRatio >= 0.96 && categoricalStats.avgLength <= 42 && avgWords <= 2));

      if (isIdLike) {
        inferredType = 'identifier';
        rawTypeHint = 'string_identifier';
        qualityFlags.push('identifier_like');
        qualityNotes.push('High-uniqueness identifier — exclude from input features.');
      } else if (
        categoricalStats.avgLength > 45 ||
        (uniqueRatio > 0.65 && avgWords >= 3.5)
      ) {
        inferredType = 'text';
        rawTypeHint = 'free_text';
        qualityFlags.push('high_cardinality');
        qualityNotes.push('Free-form text — requires TF-IDF, n-grams, embeddings, or length/sentiment features.');
      } else {
        inferredType = 'categorical';
        rawTypeHint = 'nominal_category';
        if (uniqueCount > 30) {
          qualityFlags.push('high_cardinality');
          qualityNotes.push(
            `High cardinality (${uniqueCount} categories) — prefer target/frequency/CatBoost encoding over naive one-hot.`
          );
        }
      }

      if (categoricalStats.whitespaceCount > 0) {
        qualityFlags.push('whitespace_issues');
        qualityNotes.push(
          `${categoricalStats.whitespaceCount} value(s) have leading/trailing whitespace.`
        );
      }
      if (categoricalStats.caseCollisionCount > 0) {
        qualityFlags.push('formatting_inconsistency');
        qualityNotes.push(
          `${categoricalStats.caseCollisionCount} category group(s) differ only by letter casing.`
        );
      }
    }

    // Class imbalance hint for binary or low-cardinality target-like columns
    if (
      (inferredType === 'boolean' || (inferredType === 'categorical' && uniqueCount >= 2 && uniqueCount <= 6)) &&
      categoricalStats &&
      categoricalStats.topValues.length >= 2
    ) {
      const minorityPct =
        categoricalStats.topValues[categoricalStats.topValues.length - 1].percentage;
      if (minorityPct < 15) {
        qualityFlags.push('class_imbalance');
        qualityNotes.push(
          `Minority class accounts for only ${minorityPct.toFixed(1)}% — use stratified splits and PR-AUC/F1 if used as target.`
        );
      }
    }

    columns.push({
      index: colIdx,
      name: colName,
      inferredType,
      rawTypeHint,
      nonNullCount,
      missingCount,
      missingPct: Number(missingPct.toFixed(2)),
      uniqueCount,
      uniqueRatio: Number(uniqueRatio.toFixed(4)),
      sampleValues: [...sampleSet],
      numericStats,
      categoricalStats,
      dateStats,
      qualityFlags,
      qualityNotes,
    });
  }

  // Pairwise Pearson correlations for top 20 numeric columns
  const correlations: CorrelationPair[] = [];
  const numColNames = [...numericColumnVectors.keys()].slice(0, 20);
  for (let i = 0; i < numColNames.length; i++) {
    for (let j = i + 1; j < numColNames.length; j++) {
      const colA = numColNames[i];
      const colB = numColNames[j];
      const vecA = numericColumnVectors.get(colA)!;
      const vecB = numericColumnVectors.get(colB)!;
      const xs: number[] = [];
      const ys: number[] = [];
      for (let r = 0; r < rowCount; r++) {
        const a = vecA[r];
        const b = vecB[r];
        if (a !== null && b !== null) {
          xs.push(a);
          ys.push(b);
        }
      }
      const rVal = computePearson(xs, ys);
      if (rVal !== null && Math.abs(rVal) >= 0.45) {
        const absR = Math.abs(rVal);
        correlations.push({
          columnA: colA,
          columnB: colB,
          pearsonR: Number(rVal.toFixed(4)),
          strength: absR >= 0.85 ? 'very_strong' : absR >= 0.65 ? 'strong' : 'moderate',
        });
      }
    }
  }
  correlations.sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));

  // Synthesize dataset-level quality issues & health score
  const qualityIssues = buildQualityIssues(
    columns,
    rowCount,
    duplicateRowCount,
    correlations
  );

  const missingCellsPct = totalCells > 0 ? (missingCellsTotal / totalCells) * 100 : 0;
  const duplicateRowPct = rowCount > 0 ? (duplicateRowCount / rowCount) * 100 : 0;

  let healthScore = 100;
  healthScore -= Math.min(30, missingCellsPct * 0.9);
  healthScore -= Math.min(18, duplicateRowPct * 1.1);
  for (const issue of qualityIssues) {
    if (issue.severity === 'critical') healthScore -= 9;
    else if (issue.severity === 'high') healthScore -= 6;
    else if (issue.severity === 'medium') healthScore -= 3;
    else healthScore -= 1;
  }
  healthScore = Math.max(15, Math.min(100, Math.round(healthScore)));

  const healthGrade: DatasetProfile['healthGrade'] =
    healthScore >= 88
      ? 'A'
      : healthScore >= 75
        ? 'B'
        : healthScore >= 60
          ? 'C'
          : healthScore >= 45
            ? 'D'
            : 'F';

  const typeBreakdown: Record<ColumnSemanticType, number> = {
    numeric_continuous: 0,
    numeric_discrete: 0,
    categorical: 0,
    boolean: 0,
    datetime: 0,
    text: 0,
    identifier: 0,
    constant: 0,
    empty: 0,
  };
  for (const c of columns) {
    typeBreakdown[c.inferredType]++;
  }

  const shapeClassification = classifyDatasetShape(rowCount, columnCount, typeBreakdown);

  const sampleRows = parsed.rows.slice(0, 50).map((row) => {
    const record: Record<string, string> = {};
    for (let i = 0; i < columnCount; i++) {
      record[parsed.headers[i]] = row[i] ?? '';
    }
    return record;
  });

  const memoryEstimateKB = Number(
    (
      parsed.rows.reduce(
        (acc, r) => acc + r.reduce((s, cell) => s + cell.length * 2 + 16, 0),
        0
      ) / 1024
    ).toFixed(1)
  );

  return {
    fileName: parsed.fileName,
    fileFormat: parsed.fileFormat,
    fileSizeBytes: parsed.fileSizeBytes,
    sheetName: parsed.sheetName,
    availableSheets: parsed.availableSheets,
    rowCount,
    columnCount,
    totalCells,
    missingCellsTotal,
    missingCellsPct: Number(missingCellsPct.toFixed(2)),
    duplicateRowCount,
    duplicateRowPct: Number(duplicateRowPct.toFixed(2)),
    emptyRowCount: parsed.emptyRowCount,
    memoryEstimateKB,
    healthScore,
    healthGrade,
    shapeClassification,
    typeBreakdown,
    columns,
    qualityIssues,
    correlations: correlations.slice(0, 20),
    sampleRows,
  };
}

function classifyDatasetShape(
  rows: number,
  cols: number,
  types: Record<ColumnSemanticType, number>
): string {
  const parts: string[] = [];
  if (rows < 200) parts.push('Small-Sample');
  else if (rows < 5000) parts.push('Medium-Scale');
  else parts.push('Large-Scale');

  if (cols >= rows * 0.4) parts.push('Wide / High-Dimensional');
  else parts.push('Tabular');

  if (types.datetime > 0) parts.push('Time-Indexed');
  if (types.text > 0) parts.push('Mixed Text + Structured');
  else if (
    types.numeric_continuous + types.numeric_discrete > 0 &&
    types.categorical + types.boolean > 0
  ) {
    parts.push('Heterogeneous Mixed-Type');
  } else if (types.categorical + types.boolean === 0) {
    parts.push('Purely Numeric');
  }

  return parts.join(' • ');
}

function buildQualityIssues(
  columns: ColumnProfile[],
  rowCount: number,
  duplicateRowCount: number,
  correlations: CorrelationPair[]
): QualityIssue[] {
  const issues: QualityIssue[] = [];

  if (duplicateRowCount > 0) {
    const pct = ((duplicateRowCount / Math.max(1, rowCount)) * 100).toFixed(1);
    issues.push({
      id: 'dup-rows',
      severity: duplicateRowCount / Math.max(1, rowCount) > 0.05 ? 'high' : 'medium',
      category: 'duplicates',
      title: 'Exact Duplicate Rows Detected',
      affectedColumns: ['All Columns'],
      metric: `${duplicateRowCount} rows (${pct}%)`,
      description: `Found ${duplicateRowCount} exact duplicate records, which can inflate train/validation overlap and bias frequency estimates.`,
      recommendedPreprocessing: 'Deduplicate exact rows prior to train/test splitting (or verify whether repeated measurements are intentional).',
    });
  }

  const highMissingCols = columns.filter((c) => c.missingPct >= 30);
  if (highMissingCols.length > 0) {
    issues.push({
      id: 'high-missing-cols',
      severity: highMissingCols.some((c) => c.missingPct >= 70) ? 'critical' : 'high',
      category: 'missing_data',
      title: 'Severe Missingness in Columns',
      affectedColumns: highMissingCols.map((c) => c.name),
      metric: `${highMissingCols.length} column(s) ≥30% missing`,
      description: `Columns ${highMissingCols.map((c) => `${c.name} (${c.missingPct}%)`).join(', ')} have substantial missingness.`,
      recommendedPreprocessing:
        'Drop columns >70% missing unless missingness itself is informative; otherwise add binary missingness indicators + Iterative/KNN imputation.',
    });
  }

  const modMissingCols = columns.filter((c) => c.missingPct > 0 && c.missingPct < 30);
  if (modMissingCols.length > 0) {
    issues.push({
      id: 'mod-missing-cols',
      severity: modMissingCols.some((c) => c.missingPct >= 10) ? 'medium' : 'low',
      category: 'missing_data',
      title: 'Missing Values Requiring Imputation',
      affectedColumns: modMissingCols.map((c) => c.name),
      metric: `${modMissingCols.length} column(s) affected`,
      description: `Moderate missingness found in ${modMissingCols.slice(0, 5).map((c) => `${c.name} (${c.missingPct}%)`).join(', ')}${modMissingCols.length > 5 ? '...' : ''}.`,
      recommendedPreprocessing:
        'Impute numeric features using median (if skewed) or iterative/KNN imputer inside CV folds; impute categoricals with mode or an explicit "Missing" token.',
    });
  }

  const constantCols = columns.filter((c) => c.inferredType === 'constant' || c.inferredType === 'empty');
  if (constantCols.length > 0) {
    issues.push({
      id: 'constant-cols',
      severity: 'medium',
      category: 'schema',
      title: 'Constant or Empty Columns (Zero Variance)',
      affectedColumns: constantCols.map((c) => c.name),
      metric: `${constantCols.length} column(s)`,
      description: 'Columns with zero variance or 100% missingness carry zero predictive information.',
      recommendedPreprocessing: 'Drop constant and completely empty columns before modeling.',
    });
  }

  const idCols = columns.filter((c) => c.inferredType === 'identifier');
  if (idCols.length > 0) {
    issues.push({
      id: 'id-leakage',
      severity: 'high',
      category: 'leakage_risk',
      title: 'Identifier Columns (Memorization / Leakage Risk)',
      affectedColumns: idCols.map((c) => c.name),
      metric: `${idCols.length} ID-like column(s)`,
      description: `${idCols.map((c) => c.name).join(', ')} appear to be unique record identifiers. Leaving IDs in features causes overfitting or spurious correlation.`,
      recommendedPreprocessing: 'Exclude identifier columns from model inputs (keep only for row tracking or group-based cross-validation).',
    });
  }

  const mixedTypeCols = columns.filter((c) => c.qualityFlags.includes('mixed_types'));
  if (mixedTypeCols.length > 0) {
    issues.push({
      id: 'mixed-types',
      severity: 'high',
      category: 'formatting',
      title: 'Mixed Data Types Within Columns',
      affectedColumns: mixedTypeCols.map((c) => c.name),
      metric: `${mixedTypeCols.length} column(s)`,
      description: 'Non-conforming strings were detected inside predominantly numeric or date columns.',
      recommendedPreprocessing: 'Coerce invalid tokens to NaN after auditing root cause, and standardize parsing rules.',
    });
  }

  const formattedNumCols = columns.filter((c) =>
    c.qualityFlags.includes('currency_or_percent_string')
  );
  if (formattedNumCols.length > 0) {
    issues.push({
      id: 'currency-percent-strings',
      severity: 'medium',
      category: 'formatting',
      title: 'Currency or Percentage Formatting Strings',
      affectedColumns: formattedNumCols.map((c) => c.name),
      metric: `${formattedNumCols.length} column(s)`,
      description: 'Numeric values are stored with currency symbols, commas, or "%" signs.',
      recommendedPreprocessing: 'Strip currency/percent symbols and thousands separators, then cast to float.',
    });
  }

  const messyTextCols = columns.filter(
    (c) =>
      c.qualityFlags.includes('whitespace_issues') ||
      c.qualityFlags.includes('formatting_inconsistency')
  );
  if (messyTextCols.length > 0) {
    issues.push({
      id: 'category-normalization',
      severity: 'medium',
      category: 'formatting',
      title: 'Inconsistent Whitespace or Casing in Categories',
      affectedColumns: messyTextCols.map((c) => c.name),
      metric: `${messyTextCols.length} column(s)`,
      description: 'Leading/trailing spaces or mixed-case duplicates split identical categories into artificial distinct labels.',
      recommendedPreprocessing: 'Trim whitespace and normalize casing (e.g. lowercase/title-case canonicalization) before encoding.',
    });
  }

  const skewedCols = columns.filter((c) => c.qualityFlags.includes('skewed_distribution'));
  if (skewedCols.length > 0) {
    issues.push({
      id: 'skewness',
      severity: 'medium',
      category: 'distribution',
      title: 'Highly Skewed Numeric Features',
      affectedColumns: skewedCols.map((c) => c.name),
      metric: `${skewedCols.length} column(s) |skew| ≥ 1.5`,
      description: `Strong skewness in ${skewedCols.map((c) => `${c.name} (${c.numericStats?.skewness.toFixed(2)})`).join(', ')} can distort linear/distance-based models.`,
      recommendedPreprocessing: 'Apply log1p / Yeo-Johnson transformations for linear, neural, or clustering models (tree ensembles are invariant).',
    });
  }

  const outlierCols = columns.filter((c) => c.qualityFlags.includes('contains_outliers'));
  if (outlierCols.length > 0) {
    issues.push({
      id: 'outliers',
      severity: 'medium',
      category: 'distribution',
      title: 'Notable IQR Outliers Present',
      affectedColumns: outlierCols.map((c) => c.name),
      metric: `${outlierCols.length} column(s) ≥3% outliers`,
      description: `Significant extreme values detected in ${outlierCols.map((c) => c.name).join(', ')}.`,
      recommendedPreprocessing: 'Inspect whether outliers are data-entry errors or genuine rare events; apply RobustScaler, winsorization, or outlier-resilient algorithms.',
    });
  }

  const highCardCols = columns.filter(
    (c) => c.inferredType === 'categorical' && c.qualityFlags.includes('high_cardinality')
  );
  if (highCardCols.length > 0) {
    issues.push({
      id: 'high-cardinality',
      severity: 'medium',
      category: 'cardinality',
      title: 'High-Cardinality Categorical Columns',
      affectedColumns: highCardCols.map((c) => c.name),
      metric: `${highCardCols.length} column(s) >30 categories`,
      description: 'Naive one-hot encoding will explode dimensionality and create sparse features.',
      recommendedPreprocessing: 'Use out-of-fold Target Encoding, Frequency Encoding, Feature Hashing, or CatBoost native categorical handling.',
    });
  }

  const veryStrongPairs = correlations.filter((p) => p.strength === 'very_strong');
  if (veryStrongPairs.length > 0) {
    const affected = Array.from(
      new Set(veryStrongPairs.flatMap((p) => [p.columnA, p.columnB]))
    );
    issues.push({
      id: 'multicollinearity',
      severity: 'medium',
      category: 'collinearity',
      title: 'High Multicollinearity Between Numeric Columns',
      affectedColumns: affected,
      metric: `${veryStrongPairs.length} pair(s) with |r| ≥ 0.85`,
      description: `Strong linear correlation observed (e.g., ${veryStrongPairs[0].columnA} & ${veryStrongPairs[0].columnB}, r=${veryStrongPairs[0].pearsonR}).`,
      recommendedPreprocessing: 'Check VIF, drop redundant derived columns, or apply Ridge/ElasticNet regularization or PCA.',
    });
  }

  const imbalancedCols = columns.filter((c) => c.qualityFlags.includes('class_imbalance'));
  if (imbalancedCols.length > 0) {
    issues.push({
      id: 'class-imbalance',
      severity: 'low',
      category: 'imbalance',
      title: 'Class Imbalance in Low-Cardinality Columns',
      affectedColumns: imbalancedCols.map((c) => c.name),
      metric: `${imbalancedCols.length} candidate column(s)`,
      description: 'If selected as a classification target, severe class skew makes naive accuracy misleading.',
      recommendedPreprocessing: 'Use Stratified K-Fold CV, class-weighted loss, threshold tuning, and PR-AUC / F1-Macro evaluation.',
    });
  }

  if (rowCount < 100) {
    issues.push({
      id: 'small-sample-size',
      severity: 'high',
      category: 'schema',
      title: 'Small Sample Size Constraint',
      affectedColumns: ['Dataset-wide'],
      metric: `${rowCount} rows`,
      description: 'Fewer than 100 rows increases variance and overfitting risk for complex high-capacity models.',
      recommendedPreprocessing: 'Prefer regularized linear/Bayesian/kernel models, shallow trees, or leave-one-out / repeated K-fold CV.',
    });
  }

  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  return issues;
}

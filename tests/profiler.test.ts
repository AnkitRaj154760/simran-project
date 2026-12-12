import { describe, expect, it } from 'vitest';
import { SAMPLE_DATASETS } from '../src/data/sampleDatasets';
import { parseRawDataset } from '../src/engine/fileParser';
import { profileDataset } from '../src/engine/profiler';

function profileCsv(name: string, csv: string) {
  const buf = new TextEncoder().encode(csv).buffer;
  const parsed = parseRawDataset({ name, size: buf.byteLength, arrayBuffer: buf });
  return profileDataset(parsed);
}

describe('profiler', () => {
  it('profiles Telecom Customer Churn with identifiers, currency strings, sentinels, whitespace, casing, and duplicates', () => {
    const churn = SAMPLE_DATASETS.find((d) => d.id === 'telecom-churn')!;
    const profile = profileCsv(churn.fileName, churn.csvContent);

    expect(profile.rowCount).toBe(40);
    expect(profile.columnCount).toBe(13);
    expect(profile.duplicateRowCount).toBe(1);

    const byName = new Map(profile.columns.map((c) => [c.name, c]));

    expect(byName.get('customer_id')?.inferredType).toBe('identifier');
    expect(byName.get('signup_date')?.inferredType).toBe('datetime');
    expect(byName.get('autopay_enabled')?.inferredType).toBe('boolean');
    expect(byName.get('churned')?.inferredType).toBe('boolean');

    const monthlyCharge = byName.get('monthly_charge')!;
    expect(monthlyCharge.qualityFlags).toContain('currency_or_percent_string');
    expect(monthlyCharge.numericStats?.min).toBe(24);
    expect(monthlyCharge.numericStats?.max).toBe(249);

    const totalSpend = byName.get('total_spend')!;
    expect(totalSpend.missingCount).toBe(2); // "N/A" and "null"

    const region = byName.get('region')!;
    expect(region.qualityFlags).toContain('whitespace_issues');
    expect(region.qualityFlags).toContain('formatting_inconsistency');

    expect(profile.correlations.some((c) => c.columnA === 'tenure_months' || c.columnB === 'tenure_months')).toBe(true);
    expect(profile.qualityIssues.some((q) => q.category === 'duplicates')).toBe(true);
    expect(profile.qualityIssues.some((q) => q.category === 'leakage_risk')).toBe(true);
  });

  it('detects constant columns, extreme skewness, outliers, and free-text columns', () => {
    const csv = [
      'id,site_code,amount,notes,target',
      'ID-1,HQ,10,"Short note here for testing text classification behavior in dataset",0',
      'ID-2,HQ,12,"Another descriptive free form paragraph explaining anomaly event",0',
      'ID-3,HQ,11,"Customer reported intermittent latency on checkout page",0',
      'ID-4,HQ,13,"Follow up required by regional account specialist next week",0',
      'ID-5,HQ,10,"Standard order confirmed via automated billing workflow",0',
      'ID-6,HQ,14,"Shipping carrier delayed dispatch due to severe weather",0',
      'ID-7,HQ,12,"Manual verification approved by senior risk analyst today",0',
      'ID-8,HQ,11,"Normal account behavior observed across trailing thirty days",0',
      'ID-9,HQ,10,"Routine invoice paid electronically without support contact",0',
      'ID-10,HQ,950,"Extreme spike transaction triggered manual fraud review alert",1',
    ].join('\n');

    const profile = profileCsv('outliers_and_text.csv', csv);
    const byName = new Map(profile.columns.map((c) => [c.name, c]));

    expect(byName.get('id')?.inferredType).toBe('identifier');
    expect(byName.get('site_code')?.inferredType).toBe('constant');
    expect(byName.get('notes')?.inferredType).toBe('text');
    expect(byName.get('target')?.inferredType).toBe('boolean');
    expect(byName.get('target')?.qualityFlags).toContain('class_imbalance');

    const amount = byName.get('amount')!;
    expect(amount.qualityFlags).toContain('skewed_distribution');
    expect(amount.qualityFlags).toContain('contains_outliers');
    expect(amount.numericStats?.outlierCount).toBe(1);
  });
});

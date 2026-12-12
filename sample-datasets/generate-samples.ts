import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from '@e965/xlsx';
import { SAMPLE_DATASETS } from '../src/data/sampleDatasets';

const outDir = path.resolve(process.cwd(), 'sample-datasets');
fs.mkdirSync(outDir, { recursive: true });

// 1. Write the 3 CSV sample datasets
for (const preset of SAMPLE_DATASETS) {
  fs.writeFileSync(path.join(outDir, preset.fileName), preset.csvContent, 'utf-8');
}

// 2. Generate a realistic multi-sheet Excel (.xlsx) workbook for Retail & SaaS testing
const ordersSheetData = [
  ['order_id', 'order_date', 'customer_segment', 'region', 'channel', 'discount_pct', 'shipping_cost', 'order_revenue', 'profit_margin', 'returned'],
  ['ORD-2001', new Date('2025-01-05'), 'Enterprise', 'North', 'Direct Sales', 0.1, 45.0, 2450.0, 0.34, 'No'],
  ['ORD-2002', new Date('2025-01-06'), 'SMB', 'South', 'Self-Serve', 0.0, 12.5, 320.0, 0.41, 'No'],
  ['ORD-2003', new Date('2025-01-08'), 'Consumer', 'West', 'Marketplace', 0.2, 8.0, 145.0, 0.18, 'Yes'],
  ['ORD-2004', new Date('2025-01-10'), 'Enterprise', 'East', 'Direct Sales', 0.15, 60.0, 4120.0, 0.29, 'No'],
  ['ORD-2005', new Date('2025-01-11'), 'SMB', 'North', 'Partner', 0.05, 18.0, 780.0, 0.36, 'No'],
  ['ORD-2006', new Date('2025-01-14'), 'Consumer', 'South', 'Marketplace', 0.25, 9.5, 110.0, 0.12, 'Yes'],
  ['ORD-2007', new Date('2025-01-15'), 'Enterprise', 'West', 'Direct Sales', 0.08, 52.0, 3890.0, 0.38, 'No'],
  ['ORD-2008', new Date('2025-01-17'), 'SMB', 'East', 'Self-Serve', 0.0, 14.0, 510.0, 0.43, 'No'],
  ['ORD-2009', new Date('2025-01-19'), 'Consumer', 'North', 'Self-Serve', 0.1, 7.5, 195.0, 0.25, 'No'],
  ['ORD-2010', new Date('2025-01-21'), 'SMB', 'West', 'Partner', 0.3, 22.0, 640.0, 0.14, 'Yes'],
  ['ORD-2011', new Date('2025-01-23'), 'Enterprise', 'South', 'Direct Sales', 0.05, 48.0, 5200.0, 0.40, 'No'],
  ['ORD-2012', new Date('2025-01-25'), 'Consumer', 'East', 'Marketplace', 0.15, 10.0, 165.0, 0.21, 'No'],
];

const monthlyKpiSheetData = [
  ['month', 'marketing_spend_usd', 'organic_visits', 'paid_clicks', 'trial_signups', 'new_paid_customers', 'mrr_usd', 'logo_churn_pct'],
  [new Date('2024-07-01'), 12000, 34200, 8100, 920, 148, 44400, 3.1],
  [new Date('2024-08-01'), 13500, 36800, 9400, 1040, 169, 50200, 2.9],
  [new Date('2024-09-01'), 15000, 39100, 10800, 1180, 194, 57900, 2.7],
  [new Date('2024-10-01'), 16200, 41500, 11500, 1265, 212, 64800, 2.8],
  [new Date('2024-11-01'), 19500, 45900, 14200, 1520, 258, 76400, 2.5],
  [new Date('2024-12-01'), 21000, 48300, 15400, 1610, 274, 83900, 2.4],
  [new Date('2025-01-01'), 17500, 44100, 12100, 1340, 226, 89200, 2.6],
  [new Date('2025-02-01'), 18400, 46700, 13000, 1435, 244, 96500, 2.3],
];

const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ordersSheetData), 'Orders');
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(monthlyKpiSheetData), 'Monthly_SaaS_KPIs');

const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
fs.writeFileSync(path.join(outDir, 'ecommerce_and_saas_workbook.xlsx'), buffer);

console.log('Generated sample CSV and XLSX datasets in', outDir);

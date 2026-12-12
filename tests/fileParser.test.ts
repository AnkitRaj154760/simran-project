import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as XLSX from '@e965/xlsx';
import { parseRawDataset } from '../src/engine/fileParser';
import { profileDataset } from '../src/engine/profiler';

function toArrayBuffer(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer;
}

describe('fileParser', () => {
  it('parses CSV with UTF-8 BOM, duplicate headers, blank headers, and empty trailing lines', () => {
    const csv = '\uFEFFid,Amount,Amount,\n1,100,200,x\n2,150,250,y\n\n';
    const buf = toArrayBuffer(csv);
    const parsed = parseRawDataset({ name: 'sales.csv', size: buf.byteLength, arrayBuffer: buf });

    expect(parsed.fileFormat).toBe('csv');
    expect(parsed.headers).toEqual(['id', 'Amount', 'Amount (2)', 'Column_4']);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.emptyRowCount).toBe(1);
    expect(parsed.rows[0]).toEqual(['1', '100', '200', 'x']);
  });

  it('auto-detects semicolon-delimited CSV and TSV files', () => {
    const tsv = 'col_a\tcol_b\nalpha\t10\nbeta\t20\n';
    const buf = toArrayBuffer(tsv);
    const parsed = parseRawDataset({ name: 'metrics.tsv', size: buf.byteLength, arrayBuffer: buf });

    expect(parsed.fileFormat).toBe('tsv');
    expect(parsed.headers).toEqual(['col_a', 'col_b']);
    expect(parsed.rows).toEqual([
      ['alpha', '10'],
      ['beta', '20'],
    ]);
  });

  it('parses multi-sheet XLSX workbooks and supports switching sheets', () => {
    const wb = XLSX.utils.book_new();
    const sheet1 = XLSX.utils.aoa_to_sheet([
      ['order_id', 'order_date', 'amount'],
      ['O-1', new Date('2025-02-01'), 120.5],
      ['O-2', new Date('2025-02-02'), 240.0],
    ]);
    const sheet2 = XLSX.utils.aoa_to_sheet([
      ['month', 'mrr'],
      ['2025-01', 50000],
      ['2025-02', 56000],
      ['2025-03', 61000],
    ]);
    XLSX.utils.book_append_sheet(wb, sheet1, 'Orders');
    XLSX.utils.book_append_sheet(wb, sheet2, 'KPIs');

    const uint8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const defaultParsed = parseRawDataset({
      name: 'workbook.xlsx',
      size: uint8.byteLength,
      arrayBuffer: uint8,
    });

    expect(defaultParsed.fileFormat).toBe('xlsx');
    expect(defaultParsed.sheetName).toBe('Orders');
    expect(defaultParsed.availableSheets).toHaveLength(2);
    expect(defaultParsed.headers).toEqual(['order_id', 'order_date', 'amount']);
    expect(defaultParsed.rows[0][1]).toBe('2025-02-01');

    const secondParsed = parseRawDataset(
      {
        name: 'workbook.xlsx',
        size: uint8.byteLength,
        arrayBuffer: uint8,
      },
      'KPIs'
    );
    expect(secondParsed.sheetName).toBe('KPIs');
    expect(secondParsed.headers).toEqual(['month', 'mrr']);
    expect(secondParsed.rows).toHaveLength(3);
  });

  it('throws clear errors on unsupported formats or empty datasets', () => {
    const buf = toArrayBuffer('just_header_one,just_header_two\n');
    expect(() =>
      parseRawDataset({ name: 'bad.json', size: buf.byteLength, arrayBuffer: buf })
    ).toThrow(/Unsupported file format/);

    expect(() =>
      parseRawDataset({ name: 'headers_only.csv', size: buf.byteLength, arrayBuffer: buf })
    ).toThrow(/zero data rows/);
  });

  it('parses and profiles the generated multi-sheet sample XLSX file on disk', () => {
    const filePath = path.resolve(process.cwd(), 'sample-datasets/ecommerce_and_saas_workbook.xlsx');
    const fileBytes = fs.readFileSync(filePath);
    const arrayBuffer = fileBytes.buffer.slice(
      fileBytes.byteOffset,
      fileBytes.byteOffset + fileBytes.byteLength
    );

    const ordersParsed = parseRawDataset({
      name: 'ecommerce_and_saas_workbook.xlsx',
      size: fileBytes.byteLength,
      arrayBuffer,
    });
    const ordersProfile = profileDataset(ordersParsed);
    expect(ordersProfile.sheetName).toBe('Orders');
    expect(ordersProfile.availableSheets.map((s) => s.name)).toEqual([
      'Orders',
      'Monthly_SaaS_KPIs',
    ]);
    expect(ordersProfile.rowCount).toBe(12);
    expect(ordersProfile.columnCount).toBe(10);

    const kpiParsed = parseRawDataset(
      {
        name: 'ecommerce_and_saas_workbook.xlsx',
        size: fileBytes.byteLength,
        arrayBuffer,
      },
      'Monthly_SaaS_KPIs'
    );
    const kpiProfile = profileDataset(kpiParsed);
    expect(kpiProfile.sheetName).toBe('Monthly_SaaS_KPIs');
    expect(kpiProfile.rowCount).toBe(8);
    expect(kpiProfile.columns.find((c) => c.name === 'month')?.inferredType).toBe('datetime');
  });
});

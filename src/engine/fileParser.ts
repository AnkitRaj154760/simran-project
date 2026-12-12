import Papa from 'papaparse';
import * as XLSX from '@e965/xlsx';
import type { ParsedSheetInfo } from '../../shared/types';

export type SupportedFormat = 'csv' | 'tsv' | 'xlsx' | 'xls' | 'xlsm';

export interface ParsedDataset {
  fileName: string;
  fileFormat: SupportedFormat;
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets: ParsedSheetInfo[];
  headers: string[];
  rows: string[][];
  emptyRowCount: number;
}

export interface RawDatasetInput {
  name: string;
  size: number;
  arrayBuffer: ArrayBuffer;
}

const EXCEL_EXTENSIONS = new Set(['xlsx', 'xls', 'xlsm']);

export function detectFileFormat(fileName: string): SupportedFormat {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'csv' || ext === 'txt') return 'csv';
  if (ext === 'tsv') return 'tsv';
  if (ext === 'xlsx') return 'xlsx';
  if (ext === 'xls') return 'xls';
  if (ext === 'xlsm') return 'xlsm';
  throw new Error(
    `Unsupported file format ".${ext || 'unknown'}". Please upload a CSV (.csv, .tsv) or Excel (.xlsx, .xls, .xlsm) dataset.`
  );
}

function normalizeHeaders(rawHeaders: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((cell, idx) => {
    const base = String(cell ?? '')
      .replace(/^\uFEFF/, '')
      .replace(/\s+/g, ' ')
      .trim();
    const label = base.length > 0 ? base : `Column_${idx + 1}`;
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : `${label} (${count + 1})`;
  });
}

function formatCellValue(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) {
    if (Number.isNaN(cell.getTime())) return '';
    const iso = cell.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.replace('T', ' ').slice(0, 19);
  }
  if (typeof cell === 'boolean') return cell ? 'true' : 'false';
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? String(cell) : '';
  }
  return String(cell);
}

function extractTableFromGrid(grid: unknown[][]): {
  headers: string[];
  rows: string[][];
  emptyRowCount: number;
} {
  // Find first non-completely-empty row as header
  let headerRowIdx = -1;
  for (let i = 0; i < grid.length; i++) {
    const row = grid[i];
    if (Array.isArray(row) && row.some((c) => String(c ?? '').trim().length > 0)) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error('The uploaded file contains no readable headers or data rows.');
  }

  // Determine widest column span across header & rows
  let maxCols = grid[headerRowIdx].length;
  for (let i = headerRowIdx + 1; i < grid.length; i++) {
    if (Array.isArray(grid[i]) && grid[i].length > maxCols) {
      // Only expand if trailing cells actually have content
      for (let c = grid[i].length - 1; c >= maxCols; c--) {
        if (String(grid[i][c] ?? '').trim().length > 0) {
          maxCols = c + 1;
          break;
        }
      }
    }
  }

  // Trim trailing completely empty header/column slots
  const rawHeaderSlice = Array.from({ length: maxCols }, (_, i) => grid[headerRowIdx][i] ?? '');
  let activeCols = maxCols;
  while (activeCols > 1) {
    const colIdx = activeCols - 1;
    const headerHasValue = String(rawHeaderSlice[colIdx] ?? '').trim().length > 0;
    let anyRowHasValue = false;
    if (!headerHasValue) {
      for (let r = headerRowIdx + 1; r < grid.length; r++) {
        if (String(grid[r]?.[colIdx] ?? '').trim().length > 0) {
          anyRowHasValue = true;
          break;
        }
      }
    }
    if (!headerHasValue && !anyRowHasValue) {
      activeCols--;
    } else {
      break;
    }
  }

  const headers = normalizeHeaders(rawHeaderSlice.slice(0, activeCols));
  const rows: string[][] = [];
  let emptyRowCount = 0;

  for (let i = headerRowIdx + 1; i < grid.length; i++) {
    const rawRow = grid[i] ?? [];
    const normalizedRow = Array.from({ length: activeCols }, (_, colIdx) =>
      formatCellValue(rawRow[colIdx])
    );
    const isEmpty = normalizedRow.every((cell) => cell.trim().length === 0);
    if (isEmpty) {
      emptyRowCount++;
    } else {
      rows.push(normalizedRow);
    }
  }

  if (rows.length === 0) {
    throw new Error('The uploaded dataset has column headers but zero data rows.');
  }

  return { headers, rows, emptyRowCount };
}

function decodeTextBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  // Check UTF-16LE / UTF-16BE BOM if present
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes).replace(/^\uFEFF/, '');
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes).replace(/^\uFEFF/, '');
  }
  return new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
}

export function parseRawDataset(
  input: RawDatasetInput,
  requestedSheetName?: string
): ParsedDataset {
  const format = detectFileFormat(input.name);

  if (EXCEL_EXTENSIONS.has(format)) {
    const workbook = XLSX.read(new Uint8Array(input.arrayBuffer), {
      type: 'array',
      cellDates: true,
    });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The Excel workbook does not contain any worksheets.');
    }

    const availableSheets: ParsedSheetInfo[] = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });
      const rowCount = Math.max(0, grid.length - 1);
      const columnCount = grid[0]?.length ?? 0;
      return { name, rowCount, columnCount };
    });

    const chosenSheetName =
      requestedSheetName && workbook.SheetNames.includes(requestedSheetName)
        ? requestedSheetName
        : availableSheets.find((s) => s.rowCount > 0 && s.columnCount > 0)?.name ??
          workbook.SheetNames[0];

    const worksheet = workbook.Sheets[chosenSheetName];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: true,
      raw: true,
    });

    const { headers, rows, emptyRowCount } = extractTableFromGrid(grid);

    return {
      fileName: input.name,
      fileFormat: format,
      fileSizeBytes: input.size,
      sheetName: chosenSheetName,
      availableSheets,
      headers,
      rows,
      emptyRowCount,
    };
  }

  // CSV / TSV parsing via PapaParse (strip single trailing EOF newline so normal files don't report 1 phantom blank row)
  const text = decodeTextBuffer(input.arrayBuffer).replace(/\r?\n$/, '');
  if (text.trim().length === 0) {
    throw new Error('The uploaded CSV/TSV file is empty.');
  }

  const parsed = Papa.parse<string[]>(text, {
    delimiter: format === 'tsv' ? '\t' : '',
    delimitersToGuess: [',', ';', '\t', '|'],
    skipEmptyLines: false,
    header: false,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`Failed to parse CSV: ${parsed.errors[0].message}`);
  }

  const { headers, rows, emptyRowCount } = extractTableFromGrid(parsed.data);

  return {
    fileName: input.name,
    fileFormat: format,
    fileSizeBytes: input.size,
    availableSheets: [],
    headers,
    rows,
    emptyRowCount,
  };
}

export async function parseBrowserFile(
  file: File,
  requestedSheetName?: string
): Promise<ParsedDataset> {
  const arrayBuffer = await file.arrayBuffer();
  return parseRawDataset(
    {
      name: file.name,
      size: file.size,
      arrayBuffer,
    },
    requestedSheetName
  );
}

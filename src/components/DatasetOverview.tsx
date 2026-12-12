import React from 'react';
import {
  Activity,
  Columns3,
  CopyCheck,
  FileSpreadsheet,
  Layers,
  Rows3,
  ShieldAlert,
} from 'lucide-react';
import type { ColumnSemanticType, DatasetProfile } from '../../shared/types';
import { isMissingCell } from '../engine/profiler';
import { TYPE_BADGE_CLASSES, TYPE_LABELS, formatBytes } from './uiBadges';

interface DatasetOverviewProps {
  profile: DatasetProfile;
  onSheetChange?: (sheetName: string) => void;
}

export const DatasetOverview: React.FC<DatasetOverviewProps> = ({
  profile,
  onSheetChange,
}) => {
  const gradeColor =
    profile.healthGrade === 'A'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : profile.healthGrade === 'B'
        ? 'text-teal-700 bg-teal-50 border-teal-200'
        : profile.healthGrade === 'C'
          ? 'text-amber-700 bg-amber-50 border-amber-200'
          : 'text-rose-700 bg-rose-50 border-rose-200';

  const activeTypes = (Object.entries(profile.typeBreakdown) as [ColumnSemanticType, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      {/* Multi-Sheet Excel Selector */}
      {profile.availableSheets.length > 1 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-amber-900">
            <Layers className="w-4 h-4 text-amber-700" />
            <span className="font-semibold">Multi-Sheet Excel Workbook Detected</span>
            <span className="text-amber-700 text-xs">
              ({profile.availableSheets.length} sheets available)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {profile.availableSheets.map((sheet) => {
              const active = sheet.name === profile.sheetName;
              return (
                <button
                  key={sheet.name}
                  type="button"
                  onClick={() => onSheetChange?.(sheet.name)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-amber-700 text-white border-amber-700'
                      : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  {sheet.name} ({sheet.rowCount}×{sheet.columnCount})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Rows</span>
            <Rows3 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {profile.emptyRowCount > 0
              ? `${profile.emptyRowCount} blank row(s) skipped`
              : 'All populated rows'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Columns</span>
            <Columns3 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {profile.columnCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {profile.totalCells.toLocaleString()} total cells
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Missing Cells</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {profile.missingCellsPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {profile.missingCellsTotal.toLocaleString()} missing values
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Duplicate Rows</span>
            <CopyCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {profile.duplicateRowCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {profile.duplicateRowPct.toFixed(1)}% of rows
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Format &amp; Size</span>
            <FileSpreadsheet className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 uppercase">
            {profile.fileFormat}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {formatBytes(profile.fileSizeBytes)} • ~{profile.memoryEstimateKB} KB RAM
          </div>
        </div>

        <div className={`rounded-xl border p-4 shadow-xs ${gradeColor}`}>
          <div className="flex items-center justify-between text-xs font-medium opacity-85">
            <span>Data Health Score</span>
            <Activity className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold tabular-nums">{profile.healthScore}</span>
            <span className="text-xs font-semibold">/ 100 (Grade {profile.healthGrade})</span>
          </div>
          <div className="text-[11px] opacity-85 mt-1">
            {profile.qualityIssues.length} quality finding(s)
          </div>
        </div>
      </div>

      {/* Structural Shape & Type Distribution */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Dataset Structure &amp; Detected Column Types
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{profile.shapeClassification}</p>
          </div>
          <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            {profile.fileName}
            {profile.sheetName ? ` :: ${profile.sheetName}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {activeTypes.map(([type, count]) => (
            <div
              key={type}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${TYPE_BADGE_CLASSES[type]}`}
            >
              <span>{TYPE_LABELS[type]}</span>
              <span className="px-1.5 py-0.5 rounded bg-white/80 text-slate-900 font-bold tabular-nums">
                {count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Data Preview Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Dataset Preview (First {Math.min(50, profile.rowCount)} of{' '}
              {profile.rowCount.toLocaleString()} rows)
            </h3>
            <p className="text-xs text-slate-500">
              Detected column types shown beneath headers; missing/sentinel cells highlighted in
              rose.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-semibold text-slate-400 border-r border-slate-200 w-10 text-right">
                  #
                </th>
                {profile.columns.map((col) => (
                  <th
                    key={col.name}
                    className="px-3 py-2 font-semibold text-slate-800 border-r border-slate-200 whitespace-nowrap min-w-[140px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate max-w-[180px]" title={col.name}>
                        {col.name}
                      </span>
                    </div>
                    <div className="mt-1">
                      <span
                        className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded border ${TYPE_BADGE_CLASSES[col.inferredType]}`}
                      >
                        {TYPE_LABELS[col.inferredType]}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profile.sampleRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-400 border-r border-slate-100 text-right tabular-nums">
                    {idx + 1}
                  </td>
                  {profile.columns.map((col) => {
                    const val = row[col.name] ?? '';
                    const missing = isMissingCell(val);
                    return (
                      <td
                        key={col.name}
                        className={`px-3 py-2 border-r border-slate-100 max-w-[220px] truncate ${
                          missing
                            ? 'bg-rose-50/70 text-rose-600 italic font-mono text-[11px]'
                            : 'text-slate-700'
                        }`}
                        title={val || 'MISSING'}
                      >
                        {missing ? (val.trim() ? `${val} (null)` : 'MISSING') : val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

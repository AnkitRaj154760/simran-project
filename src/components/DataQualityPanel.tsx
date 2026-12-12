import React from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  GitCompareArrows,
  Wrench,
} from 'lucide-react';
import type { DatasetProfile } from '../../shared/types';
import { SEVERITY_CLASSES, SEVERITY_DOT_CLASSES } from './uiBadges';

interface DataQualityPanelProps {
  profile: DatasetProfile;
}

export const DataQualityPanel: React.FC<DataQualityPanelProps> = ({ profile }) => {
  const columnsWithMissing = profile.columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingPct - a.missingPct);

  return (
    <div className="space-y-6">
      {/* Automated Quality Issues */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-amber-600" />
              Automated Data Quality Audit &amp; Preprocessing Signals
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Deterministic checks executed across {profile.rowCount.toLocaleString()} rows and{' '}
              {profile.columnCount} columns prior to Gemini analysis.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
            {profile.qualityIssues.length} Finding(s)
          </span>
        </div>

        {profile.qualityIssues.length === 0 ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              No major structural quality issues detected (no missing values, duplicates, constant
              columns, or severe skewness).
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {profile.qualityIssues.map((issue) => (
              <div
                key={issue.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${SEVERITY_CLASSES[issue.severity]}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${SEVERITY_DOT_CLASSES[issue.severity]}`}
                      />
                      {issue.severity}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{issue.title}</h4>
                  </div>
                  <span className="text-xs font-mono bg-white border border-slate-200 px-2.5 py-0.5 rounded-md text-slate-700">
                    {issue.metric}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{issue.description}</p>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-medium text-slate-500">Affected:</span>
                  {issue.affectedColumns.map((col) => (
                    <span
                      key={col}
                      className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                    >
                      {col}
                    </span>
                  ))}
                </div>

                <div className="rounded-lg bg-teal-50/70 border border-teal-100 px-3 py-2 text-xs text-teal-900 flex items-start gap-2">
                  <Wrench className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Recommended Action:</strong> {issue.recommendedPreprocessing}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Missingness & Numeric Correlations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Missing Values Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Missing Values by Column</h3>
          <p className="text-xs text-slate-500 mb-4">
            Includes blank cells as well as sentinel null strings (N/A, null, -, ?, nan).
          </p>

          {columnsWithMissing.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              100% completeness — zero missing values across all columns!
            </div>
          ) : (
            <div className="space-y-3">
              {columnsWithMissing.map((col) => (
                <div key={col.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono font-medium text-slate-800">{col.name}</span>
                    <span className="text-rose-700 font-semibold tabular-nums">
                      {col.missingCount.toLocaleString()} missing ({col.missingPct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        col.missingPct >= 30 ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.max(3, col.missingPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Numeric Correlation Pairs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-1">
            <GitCompareArrows className="w-4 h-4 text-indigo-600" />
            Notable Numeric Correlations (|r| ≥ 0.45)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Highlights predictive relationships as well as potential multicollinearity or target
            leakage.
          </p>

          {profile.correlations.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600">
              No strong linear correlations (|r| ≥ 0.45) observed among numeric columns. Non-linear
              or categorical interactions may dominate.
            </div>
          ) : (
            <div className="space-y-2.5">
              {profile.correlations.map((pair, idx) => {
                const positive = pair.pearsonR >= 0;
                const widthPct = Math.round(Math.abs(pair.pearsonR) * 100);
                return (
                  <div
                    key={`${pair.columnA}-${pair.columnB}-${idx}`}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-slate-800 truncate">
                        {pair.columnA} ↔ {pair.columnB}
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums shrink-0 ${
                          positive ? 'text-teal-700' : 'text-rose-700'
                        }`}
                      >
                        r = {pair.pearsonR > 0 ? `+${pair.pearsonR}` : pair.pearsonR}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          positive ? 'bg-teal-600' : 'bg-rose-500'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

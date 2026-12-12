import React, { useMemo, useState } from 'react';
import { Filter, Search, AlertTriangle } from 'lucide-react';
import type { ColumnProfile, ColumnSemanticType, DatasetProfile } from '../../shared/types';
import { TYPE_BADGE_CLASSES, TYPE_LABELS, formatNumber } from './uiBadges';

interface ColumnProfilerProps {
  profile: DatasetProfile;
}

const NumericHistogram: React.FC<{ col: ColumnProfile }> = ({ col }) => {
  const bins = col.numericStats?.histogram ?? [];
  if (bins.length === 0) return null;
  const maxCount = Math.max(...bins.map((b) => b.count), 1);

  return (
    <div className="mt-3">
      <div className="text-[11px] font-medium text-slate-500 mb-1.5">Value Distribution</div>
      <div className="flex items-end gap-1 h-16 bg-slate-50 border border-slate-100 rounded-lg px-2 pt-2 pb-1">
        {bins.map((bin, idx) => {
          const pct = Math.max(6, Math.round((bin.count / maxCount) * 100));
          return (
            <div
              key={idx}
              className="flex-1 h-full flex flex-col justify-end group relative"
              title={`${bin.label}: ${bin.count} rows`}
            >
              <div
                style={{ height: `${pct}%` }}
                className="w-full rounded-t bg-sky-500/80 group-hover:bg-teal-600 transition-colors"
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1 tabular-nums">
        <span>{formatNumber(col.numericStats!.min)}</span>
        <span>med {formatNumber(col.numericStats!.median)}</span>
        <span>{formatNumber(col.numericStats!.max)}</span>
      </div>
    </div>
  );
};

export const ColumnProfiler: React.FC<ColumnProfilerProps> = ({ profile }) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ColumnSemanticType>('all');
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const filteredColumns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profile.columns.filter((col) => {
      if (typeFilter !== 'all' && col.inferredType !== typeFilter) return false;
      if (onlyFlagged && col.qualityFlags.length === 0) return false;
      if (q && !col.name.toLowerCase().includes(q) && !col.rawTypeHint.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [profile.columns, search, typeFilter, onlyFlagged]);

  const presentTypes = useMemo(() => {
    return Array.from(new Set(profile.columns.map((c) => c.inferredType)));
  }, [profile.columns]);

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search across all ${profile.columnCount} columns...`}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ColumnSemanticType)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600"
            >
              <option value="all">All Types ({profile.columnCount})</option>
              {presentTypes.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFlagged((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
              onlyFlagged
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Flagged Issues Only
          </button>
        </div>
      </div>

      {/* Column Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredColumns.map((col) => (
          <div
            key={col.name}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">#{col.index + 1}</span>
                    <h4 className="font-bold text-slate-900 text-sm truncate" title={col.name}>
                      {col.name}
                    </h4>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    hint: {col.rawTypeHint}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${TYPE_BADGE_CLASSES[col.inferredType]}`}
                >
                  {TYPE_LABELS[col.inferredType]}
                </span>
              </div>

              {/* Completeness & Cardinality Strip */}
              <div className="grid grid-cols-3 gap-2 mt-4 bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-center">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Present</div>
                  <div className="text-xs font-bold text-slate-800 tabular-nums mt-0.5">
                    {col.nonNullCount.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Missing</div>
                  <div
                    className={`text-xs font-bold tabular-nums mt-0.5 ${
                      col.missingCount > 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {col.missingCount} ({col.missingPct}%)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Unique</div>
                  <div className="text-xs font-bold text-slate-800 tabular-nums mt-0.5">
                    {col.uniqueCount} ({(col.uniqueRatio * 100).toFixed(0)}%)
                  </div>
                </div>
              </div>

              {/* Numeric Details */}
              {col.numericStats && (
                <div className="mt-3.5">
                  <div className="grid grid-cols-4 gap-1.5 text-[11px] tabular-nums">
                    <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                      <span className="text-slate-400 block text-[10px]">Mean</span>
                      <span className="font-semibold text-slate-800">
                        {formatNumber(col.numericStats.mean)}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                      <span className="text-slate-400 block text-[10px]">Std Dev</span>
                      <span className="font-semibold text-slate-800">
                        {formatNumber(col.numericStats.stdDev)}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                      <span className="text-slate-400 block text-[10px]">Skewness</span>
                      <span
                        className={`font-semibold ${
                          Math.abs(col.numericStats.skewness) >= 1.5
                            ? 'text-amber-700'
                            : 'text-slate-800'
                        }`}
                      >
                        {col.numericStats.skewness.toFixed(2)}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                      <span className="text-slate-400 block text-[10px]">Outliers</span>
                      <span
                        className={`font-semibold ${
                          col.numericStats.outlierCount > 0 ? 'text-orange-700' : 'text-slate-800'
                        }`}
                      >
                        {col.numericStats.outlierCount}
                      </span>
                    </div>
                  </div>
                  <NumericHistogram col={col} />
                </div>
              )}

              {/* Categorical / Boolean / Text Details */}
              {col.categoricalStats && col.categoricalStats.topValues.length > 0 && (
                <div className="mt-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Top Values</span>
                    <span className="font-mono">
                      entropy {col.categoricalStats.entropy.toFixed(2)}b
                    </span>
                  </div>
                  {col.categoricalStats.topValues.slice(0, 4).map((item) => (
                    <div key={item.value} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="truncate max-w-[180px] text-slate-700 font-medium" title={item.value}>
                          {item.value}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {item.count} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet-500/80 rounded-full"
                          style={{ width: `${Math.max(3, item.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* DateTime Details */}
              {col.dateStats && (
                <div className="mt-3.5 bg-amber-50/50 border border-amber-100 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Range</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {col.dateStats.minDate} → {col.dateStats.maxDate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Span / Cadence</span>
                    <span className="font-medium text-amber-800">
                      {col.dateStats.spanDays} days • {col.dateStats.inferredGranularity}
                    </span>
                  </div>
                </div>
              )}

              {/* Sample Values for ID/Constant */}
              {!col.numericStats &&
                !col.categoricalStats &&
                !col.dateStats &&
                col.sampleValues.length > 0 && (
                  <div className="mt-3.5">
                    <span className="text-[11px] text-slate-500 block mb-1">Sample Values</span>
                    <div className="flex flex-wrap gap-1">
                      {col.sampleValues.slice(0, 4).map((v) => (
                        <span
                          key={v}
                          className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded truncate max-w-[160px]"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {/* Quality Notes */}
            {col.qualityNotes.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-1">
                {col.qualityNotes.map((note, idx) => (
                  <p key={idx} className="text-[11px] text-amber-800 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                    <span>{note}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredColumns.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No columns matched your filter criteria.
        </div>
      )}
    </div>
  );
};

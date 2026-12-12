import type { ColumnSemanticType, IssueSeverity } from '../../shared/types';

export const TYPE_LABELS: Record<ColumnSemanticType, string> = {
  numeric_continuous: 'Continuous Numeric',
  numeric_discrete: 'Discrete Numeric',
  categorical: 'Categorical',
  boolean: 'Boolean / Binary',
  datetime: 'Date / Time',
  text: 'Free Text',
  identifier: 'Identifier / ID',
  constant: 'Constant',
  empty: 'Empty',
};

export const TYPE_BADGE_CLASSES: Record<ColumnSemanticType, string> = {
  numeric_continuous: 'bg-sky-50 text-sky-700 border-sky-200',
  numeric_discrete: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  categorical: 'bg-violet-50 text-violet-700 border-violet-200',
  boolean: 'bg-teal-50 text-teal-700 border-teal-200',
  datetime: 'bg-amber-50 text-amber-800 border-amber-200',
  text: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  identifier: 'bg-slate-100 text-slate-700 border-slate-300',
  constant: 'bg-orange-50 text-orange-700 border-orange-200',
  empty: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const SEVERITY_CLASSES: Record<IssueSeverity, string> = {
  critical: 'bg-rose-50 text-rose-800 border-rose-200',
  high: 'bg-orange-50 text-orange-800 border-orange-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  low: 'bg-sky-50 text-sky-800 border-sky-200',
};

export const SEVERITY_DOT_CLASSES: Record<IssueSeverity, string> = {
  critical: 'bg-rose-600',
  high: 'bg-orange-500',
  medium: 'bg-amber-500',
  low: 'bg-sky-500',
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1_000_000) return n.toLocaleString(undefined, { maximumFractionDigits: 1 });
  if (Number.isInteger(n)) return n.toLocaleString();
  return n.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

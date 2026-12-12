import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Sparkles,
  UploadCloud,
  Database,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetPreset } from '../data/sampleDatasets';

interface UploadWorkspaceProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (preset: SampleDatasetPreset) => void;
  businessGoal: string;
  onBusinessGoalChange: (value: string) => void;
  isParsing: boolean;
  parseError: string | null;
  hasDataset: boolean;
}

export const UploadWorkspace: React.FC<UploadWorkspaceProps> = ({
  onFileSelected,
  onSampleSelected,
  businessGoal,
  onBusinessGoalChange,
  isParsing,
  parseError,
  hasDataset,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className={`lg:col-span-7 cursor-pointer rounded-2xl border-2 border-dashed p-7 transition-all flex flex-col items-center justify-center text-center ${
            isDragging
              ? 'border-teal-600 bg-teal-50/70 scale-[1.005]'
              : 'border-slate-300 bg-white hover:border-teal-500 hover:bg-slate-50/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center mb-4">
            <UploadCloud className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {isParsing
              ? 'Parsing & profiling dataset...'
              : hasDataset
                ? 'Upload a New CSV or Excel Dataset'
                : 'Drop your CSV or Excel dataset here'}
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md">
            Supports <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">.csv</code>,{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">.tsv</code>,{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">.xlsx</code>, and{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">.xls</code> (including
            multi-sheet workbooks). Automatic data profiling runs locally in milliseconds.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-sm hover:bg-slate-800 transition-colors">
            <FileSpreadsheet className="w-4 h-4" />
            Choose Dataset File
          </div>
        </div>

        {/* Business Context Input */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              Optional Business Objective / Context
            </div>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Leave blank to let Gemini automatically infer domain context and candidate targets from
              your schema, or specify your business priority to tailor algorithm rankings.
            </p>
            <textarea
              value={businessGoal}
              onChange={(e) => onBusinessGoalChange(e.target.value)}
              rows={4}
              placeholder="e.g., Identify high-risk churn segments before renewal, or forecast weekly SKU demand while prioritizing interpretable drivers..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 resize-none"
            />
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Unconstrained ML recommendations dynamically tailored via Gemini API on every upload.
            </span>
          </div>
        </div>
      </div>

      {parseError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Dataset Parsing Error</p>
            <p className="text-rose-700 mt-0.5">{parseError}</p>
          </div>
        </div>
      )}

      {/* Sample Datasets Row */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Try a Curated Sample Dataset (Or Upload Any Unseen Dataset Above)
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            1-click profiling with realistic missing values, formatting quirks &amp; outliers
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {SAMPLE_DATASETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSampleSelected(preset)}
              className="text-left rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-teal-50/50 hover:border-teal-300 p-4 transition-all group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                  {preset.name}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                  CSV
                </span>
              </div>
              <p className="text-xs text-teal-700 font-medium mt-0.5">{preset.domain}</p>
              <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                {preset.description}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {preset.highlights.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

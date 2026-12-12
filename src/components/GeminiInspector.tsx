import React from 'react';
import { Code2, Cpu, Clock, DatabaseZap } from 'lucide-react';
import type { GeminiExecutionMeta } from '../../shared/types';

interface GeminiInspectorProps {
  meta: GeminiExecutionMeta | null;
}

export const GeminiInspector: React.FC<GeminiInspectorProps> = ({ meta }) => {
  if (!meta) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Generate an AI Advisory Report first to inspect the live Gemini API payload, model telemetry,
        and structured JSON response.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            Model Used
          </div>
          <div className="text-sm font-mono font-bold text-slate-900 mt-1">{meta.modelUsed}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="w-3.5 h-3.5 text-teal-600" />
            API Latency
          </div>
          <div className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {meta.latencyMs.toLocaleString()} ms
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <DatabaseZap className="w-3.5 h-3.5 text-amber-600" />
            Token Usage
          </div>
          <div className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {meta.totalTokens ? meta.totalTokens.toLocaleString() : '—'}
            {meta.promptTokens && meta.outputTokens
              ? ` (${meta.promptTokens} in / ${meta.outputTokens} out)`
              : ''}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Code2 className="w-3.5 h-3.5 text-slate-600" />
            Execution Mode
          </div>
          <div className="text-sm font-mono font-bold text-slate-900 mt-1 uppercase">
            {meta.mode === 'server' ? 'Server Proxy (@google/genai)' : 'Direct Browser SDK'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
            Dynamic Dataset Prompt Sent to Gemini
          </div>
          <pre className="p-4 text-[11px] font-mono text-slate-700 overflow-auto max-h-[420px] whitespace-pre-wrap">
            {meta.promptPayloadPreview}
          </pre>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
            Raw Structured JSON Returned by Gemini
          </div>
          <pre className="p-4 text-[11px] font-mono text-slate-700 overflow-auto max-h-[420px] whitespace-pre-wrap">
            {meta.rawResponsePreview}
          </pre>
        </div>
      </div>
    </div>
  );
};

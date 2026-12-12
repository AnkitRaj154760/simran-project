import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, Loader2, X } from 'lucide-react';
import { fetchAvailableModels } from '../services/advisorClient';

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  serverKeyConfigured: boolean;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
  availableModels: string[];
  onModelsUpdated: (models: string[]) => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  serverKeyConfigured,
  apiKey,
  onApiKeyChange,
  selectedModel,
  onModelChange,
  availableModels,
  onModelsUpdated,
}) => {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!isOpen) return null;

  const handleVerifyKey = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const models = await fetchAvailableModels(apiKey);
      onModelsUpdated(models);
      if (models.length > 0 && !models.includes(selectedModel)) {
        onModelChange(models[0]);
      }
      setTestResult({
        ok: true,
        msg: `Connected! Discovered ${models.length} Gemini generation model(s).`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Connection verification failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Google AI Studio &amp; Gemini API Settings
              </h3>
              <p className="text-xs text-slate-500">
                Configure API key and active Gemini model
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
            serverKeyConfigured
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {serverKeyConfigured
              ? 'Server environment GEMINI_API_KEY is active. Entering a key below is optional.'
              : 'No server GEMINI_API_KEY detected. Paste a Google AI Studio API key below (stored only in memory/session).'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Google AI Studio Gemini API Key
            </label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              Get key in Google AI Studio
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            placeholder="AIza..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 block">
            Gemini Model Selection
          </label>
          <select
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono text-slate-800 focus:outline-none focus:border-teal-600"
          >
            {availableModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500">
            Automatic fallback is enabled if a selected model endpoint is unavailable on your key.
          </p>
        </div>

        {testResult && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              testResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {testResult.msg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={testing}
            onClick={handleVerifyKey}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Test &amp; Refresh Models
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

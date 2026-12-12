import React, { useState } from 'react';
import { Loader2, MessageSquareText, Send, Sparkles } from 'lucide-react';
import type { ChatMessage } from '../../shared/types';

interface DatasetChatProps {
  messages: ChatMessage[];
  isSending: boolean;
  error: string | null;
  onSendMessage: (question: string) => void;
}

const STARTER_QUESTIONS = [
  'Which preprocessing steps have the biggest impact on model accuracy here?',
  'Explain why the #1 recommended algorithm beats Logistic Regression / linear baselines on this dataset.',
  'Are there any potential data leakage or fairness risks in these columns?',
  'Outline a Python scikit-learn / validation pipeline for the primary objective.',
];

export const DatasetChat: React.FC<DatasetChatProps> = ({
  messages,
  isSending,
  error,
  onSendMessage,
}) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[480px]">
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-teal-600" />
            Interactive Dataset Follow-Up Advisor
          </h3>
          <p className="text-xs text-slate-500">
            Ask dataset-specific questions grounded in your uploaded schema, statistics, and
            Gemini advisory report.
          </p>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[460px]">
        {messages.length === 0 ? (
          <div className="space-y-4 py-4">
            <div className="text-center text-xs text-slate-500">
              Try a follow-up question tailored to your uploaded dataset:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-w-3xl mx-auto">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSendMessage(q)}
                  className="text-left text-xs p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50/60 hover:border-teal-300 text-slate-700 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 inline mr-1.5" />
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-800 border border-slate-200'
                }`}
              >
                {msg.content}
                {msg.modelUsed && (
                  <div className="text-[10px] text-slate-400 mt-1.5 font-mono">
                    {msg.modelUsed}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-600 text-xs flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
              Consulting Gemini with dataset profile...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="px-6 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200 bg-slate-50/70 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about feature encoding, model trade-offs, cross-validation, or business KPIs..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Ask
        </button>
      </form>
    </div>
  );
};

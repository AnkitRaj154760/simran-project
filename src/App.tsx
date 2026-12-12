import { useEffect, useState } from 'react';
import {
  BrainCircuit,
  Code2,
  Columns3,
  KeyRound,
  LayoutDashboard,
  Loader2,
  MessageSquareText,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEFAULT_GEMINI_MODEL, RECOMMENDED_GEMINI_MODELS } from '../shared/geminiPrompt';
import type {
  AdvisorReport,
  ChatMessage,
  DatasetProfile,
  GeminiExecutionMeta,
} from '../shared/types';
import { AdvisorReportView } from './components/AdvisorReportView';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { ColumnProfiler } from './components/ColumnProfiler';
import { DataQualityPanel } from './components/DataQualityPanel';
import { DatasetChat } from './components/DatasetChat';
import { DatasetOverview } from './components/DatasetOverview';
import { GeminiInspector } from './components/GeminiInspector';
import { UploadWorkspace } from './components/UploadWorkspace';
import type { SampleDatasetPreset } from './data/sampleDatasets';
import { parseRawDataset, type RawDatasetInput } from './engine/fileParser';
import { profileDataset } from './engine/profiler';
import {
  fetchBackendHealth,
  requestAdvisorRecommendations,
  requestDatasetChat,
} from './services/advisorClient';

type ActiveTab = 'overview' | 'columns' | 'quality' | 'advisor' | 'chat' | 'inspector';

export default function App() {
  const [rawDataset, setRawDataset] = useState<RawDatasetInput | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [businessGoal, setBusinessGoal] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [report, setReport] = useState<AdvisorReport | null>(null);
  const [meta, setMeta] = useState<GeminiExecutionMeta | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatSending, setIsChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [showUploader, setShowUploader] = useState(true);

  const [serverKeyConfigured, setServerKeyConfigured] = useState(false);
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem('gemini_api_key') || '');
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_GEMINI_MODEL);
  const [availableModels, setAvailableModels] = useState<string[]>([...RECOMMENDED_GEMINI_MODELS]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    fetchBackendHealth().then((health) => {
      if (health) {
        setServerKeyConfigured(health.serverKeyConfigured);
        if (health.defaultModel) setSelectedModel(health.defaultModel);
        if (health.recommendedModels?.length) setAvailableModels(health.recommendedModels);
      }
    });
  }, []);

  const handleApiKeyChange = (val: string) => {
    setApiKey(val);
    if (val.trim()) {
      sessionStorage.setItem('gemini_api_key', val.trim());
    } else {
      sessionStorage.removeItem('gemini_api_key');
    }
  };

  const resetAnalysisState = () => {
    setReport(null);
    setMeta(null);
    setAdvisorError(null);
    setChatMessages([]);
    setChatError(null);
  };

  const loadRawDataset = (raw: RawDatasetInput, sheetName?: string, presetGoal?: string) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const parsed = parseRawDataset(raw, sheetName);
      const profiled = profileDataset(parsed);
      setRawDataset(raw);
      setProfile(profiled);
      if (presetGoal !== undefined) {
        setBusinessGoal(presetGoal);
      }
      resetAnalysisState();
      setShowUploader(false);
      setActiveTab('overview');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse dataset.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      loadRawDataset({ name: file.name, size: file.size, arrayBuffer });
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to read selected file.');
      setIsParsing(false);
    }
  };

  const handleSampleSelected = (preset: SampleDatasetPreset) => {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(preset.csvContent);
    loadRawDataset(
      {
        name: preset.fileName,
        size: bytes.byteLength,
        arrayBuffer: bytes.buffer,
      },
      undefined,
      preset.suggestedGoal
    );
  };

  const handleSheetChange = (sheetName: string) => {
    if (!rawDataset) return;
    loadRawDataset(rawDataset, sheetName);
  };

  const handleGenerateRecommendations = async () => {
    if (!profile) return;
    setActiveTab('advisor');
    setIsGenerating(true);
    setAdvisorError(null);
    try {
      const res = await requestAdvisorRecommendations({
        profile,
        businessGoal,
        model: selectedModel,
        customApiKey: apiKey || undefined,
      });
      setReport(res.report);
      setMeta(res.meta);
      setChatMessages([]);
    } catch (err) {
      setAdvisorError(
        err instanceof Error ? err.message : 'Failed to generate recommendations from Gemini.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendChat = async (question: string) => {
    if (!profile || !report) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setIsChatSending(true);
    setChatError(null);

    try {
      const res = await requestDatasetChat({
        profile,
        report,
        messages: nextHistory,
        question,
        model: selectedModel,
        customApiKey: apiKey || undefined,
      });
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          modelUsed: res.modelUsed,
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat response failed.');
    } finally {
      setIsChatSending(false);
    }
  };

  const hasReadyKey = serverKeyConfigured || apiKey.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-indigo-700 text-white flex items-center justify-center shadow-xs">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
                AI-Powered Data Analytics Advisor
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Automated Profiling + Dynamic ML &amp; Statistical Advisory via Google Gemini API
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {profile && (
              <button
                type="button"
                onClick={() => setShowUploader((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {showUploader ? 'Hide Uploader' : 'New Dataset'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                hasReadyKey
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {hasReadyKey ? `Gemini Ready (${selectedModel})` : 'Configure Gemini Key'}
              </span>
              <span className="sm:hidden">{hasReadyKey ? 'API Ready' : 'Set Key'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {(!profile || showUploader) && (
          <UploadWorkspace
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            businessGoal={businessGoal}
            onBusinessGoalChange={setBusinessGoal}
            isParsing={isParsing}
            parseError={parseError}
            hasDataset={Boolean(profile)}
          />
        )}

        {profile && (
          <div className="space-y-5">
            {/* Active Workspace Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
              <nav className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'overview', label: 'Overview & Preview', icon: LayoutDashboard },
                    {
                      id: 'columns',
                      label: `All Columns (${profile.columnCount})`,
                      icon: Columns3,
                    },
                    {
                      id: 'quality',
                      label: `Quality Audit (${profile.qualityIssues.length})`,
                      icon: ShieldAlert,
                    },
                    { id: 'advisor', label: 'AI Advisor Report', icon: Sparkles },
                    ...(report
                      ? [
                          { id: 'chat' as const, label: 'Ask AI Advisor', icon: MessageSquareText },
                          { id: 'inspector' as const, label: 'Gemini Inspector', icon: Code2 },
                        ]
                      : []),
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerateRecommendations}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating AI Advice...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                    {report ? 'Re-Run Gemini Advisor' : 'Analyze with Gemini AI'}
                  </>
                )}
              </button>
            </div>

            {/* Active Tab Panel */}
            {activeTab === 'overview' && (
              <DatasetOverview profile={profile} onSheetChange={handleSheetChange} />
            )}
            {activeTab === 'columns' && <ColumnProfiler profile={profile} />}
            {activeTab === 'quality' && <DataQualityPanel profile={profile} />}
            {activeTab === 'advisor' && (
              <AdvisorReportView
                profile={profile}
                report={report}
                meta={meta}
                isGenerating={isGenerating}
                error={advisorError}
                onGenerate={handleGenerateRecommendations}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}
            {activeTab === 'chat' && report && (
              <DatasetChat
                messages={chatMessages}
                isSending={isChatSending}
                error={chatError}
                onSendMessage={handleSendChat}
              />
            )}
            {activeTab === 'inspector' && <GeminiInspector meta={meta} />}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white/70 py-4 text-center text-xs text-slate-500 no-print">
        Entrepreneurship &amp; Innovation — AI-Powered Data Analytics Advisor • Built with Google
        AI Studio &amp; Gemini API
      </footer>

      <ApiSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        serverKeyConfigured={serverKeyConfigured}
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        availableModels={availableModels}
        onModelsUpdated={setAvailableModels}
      />
    </div>
  );
}

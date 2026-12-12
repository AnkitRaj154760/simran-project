import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Check,
  Compass,
  Download,
  FileCode2,
  FlaskConical,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type {
  AdvisorReport,
  DatasetProfile,
  GeminiExecutionMeta,
} from '../../shared/types';
import { buildMarkdownReport, triggerFileDownload } from '../services/reportExporter';

interface AdvisorReportViewProps {
  profile: DatasetProfile;
  report: AdvisorReport | null;
  meta: GeminiExecutionMeta | null;
  isGenerating: boolean;
  error: string | null;
  onGenerate: () => void;
  onOpenSettings: () => void;
}

export const AdvisorReportView: React.FC<AdvisorReportViewProps> = ({
  profile,
  report,
  meta,
  isGenerating,
  error,
  onGenerate,
  onOpenSettings,
}) => {
  const [selectedObjectiveIdx, setSelectedObjectiveIdx] = useState(0);

  if (!report) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 md:p-10 text-center shadow-xs space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
          <Sparkles className="w-7 h-7" />
        </div>
        <div className="max-w-xl mx-auto space-y-2">
          <h2 className="text-xl font-bold text-slate-900">
            Ready for Dynamic Gemini Analytics Advisory
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your dataset (<strong>{profile.fileName}</strong>,{' '}
            {profile.rowCount.toLocaleString()} rows × {profile.columnCount} columns) has been
            automatically profiled. Click below to send its structural, statistical, and quality
            profile to the <strong>Gemini API</strong> for tailored analytical objectives,
            unconstrained ML algorithm rankings, statistical tests, and business insights.
          </p>
        </div>

        {error && (
          <div className="max-w-xl mx-auto rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs text-rose-800 space-y-2">
            <p className="font-semibold">Unable to Call Gemini API</p>
            <p>{error}</p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 font-semibold text-rose-900 underline"
            >
              Open Google AI Studio API Settings
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Dataset Profile with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-teal-300" />
                Generate Dynamic AI Recommendations
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  const activeObjIdx = Math.min(selectedObjectiveIdx, Math.max(0, report.analyticalObjectives.length - 1));
  const activeObjective = report.analyticalObjectives[activeObjIdx];

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(profile, report, meta);
    const baseName = profile.fileName.replace(/\.[^.]+$/, '');
    triggerFileDownload(`${baseName}_analytics_advisory.md`, md, 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const baseName = profile.fileName.replace(/\.[^.]+$/, '');
    triggerFileDownload(
      `${baseName}_analytics_advisory.json`,
      JSON.stringify({ dataset: profile.fileName, report, meta }, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header + Actions */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 text-white rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{report.datasetDomain}</span>
              {meta && (
                <span className="text-teal-300/80">
                  • {meta.modelUsed} ({meta.latencyMs}ms)
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              AI Analytics &amp; ML Architecture Advisory
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium border border-white/15 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium border border-white/15 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Markdown
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium border border-white/15 transition-colors cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed">{report.executiveSummary}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
          <div>
            <span className="font-semibold text-white block mb-1">
              Dataset Characteristics Synthesis
            </span>
            {report.datasetCharacteristicsSummary}
          </div>
          <div>
            <span className="font-semibold text-white block mb-1">
              Data Quality &amp; Readiness Assessment
            </span>
            {report.dataQualityAssessment}
          </div>
        </div>
      </div>

      {/* Preprocessing Roadmap */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-4 h-4 text-teal-700" />
          <h3 className="text-base font-bold text-slate-900">
            Recommended Data Preprocessing Pipeline
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {report.preprocessingRoadmap.map((step) => (
            <div
              key={`${step.stepOrder}-${step.stage}`}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
                  Step {step.stepOrder}: {step.stage}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-900">{step.action}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{step.rationale}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {step.targetColumns.map((col) => (
                  <span
                    key={col}
                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                  >
                    {col}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytical Objectives & Ranked Algorithms */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" />
              Analytical Objectives &amp; Unconstrained ML Algorithm Rankings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select an analytical objective to inspect candidate targets, input features,
              best-suited model justification, and full algorithm rankings.
            </p>
          </div>
        </div>

        {/* Objective Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {report.analyticalObjectives.map((obj, idx) => {
            const active = idx === activeObjIdx;
            return (
              <button
                key={obj.id || idx}
                type="button"
                onClick={() => setSelectedObjectiveIdx(idx)}
                className={`text-left px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 text-[11px] font-semibold opacity-90">
                  <span>{obj.priority}</span>
                  <span>•</span>
                  <span>{obj.problemType}</span>
                </div>
                <div className="text-sm font-bold mt-0.5">{obj.title}</div>
              </button>
            );
          })}
        </div>

        {activeObjective && (
          <div className="space-y-5 pt-2 border-t border-slate-100">
            {/* Variables & Metrics Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Target Variable(s)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeObjective.targetVariables.map((t) => (
                    <span
                      key={t}
                      className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeObjective.targetRationale}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Relevant Input Variables ({activeObjective.relevantInputVariables.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeObjective.relevantInputVariables.map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
                {activeObjective.excludedVariables.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/70 space-y-1">
                    <span className="text-[11px] font-semibold text-rose-700 block">
                      Excluded / Leakage Columns:
                    </span>
                    {activeObjective.excludedVariables.map((ex) => (
                      <div key={ex.column} className="text-[11px] text-slate-600 flex items-start gap-1">
                        <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span>
                          <code className="font-semibold text-slate-800">{ex.column}</code>:{' '}
                          {ex.reason}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Evaluation Metrics
                </span>
                <div className="space-y-2">
                  {activeObjective.evaluationMetrics.map((m) => (
                    <div key={m.metric} className="text-xs">
                      <span className="font-bold text-slate-900">{m.metric}: </span>
                      <span className="text-slate-600">{m.whyAppropriate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Best-Suited Algorithm Spotlight */}
            <div className="rounded-2xl border-2 border-teal-500/40 bg-gradient-to-r from-teal-50/90 to-emerald-50/50 p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-700" />
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Best-Suited Algorithm Selection
                  </span>
                </div>
                <span className="text-sm font-extrabold text-teal-950 bg-white px-3 py-1 rounded-lg border border-teal-200 shadow-2xs">
                  {activeObjective.bestSuitedAlgorithm.name}
                </span>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">
                {activeObjective.bestSuitedAlgorithm.justification}
              </p>
              <p className="text-xs text-teal-900 bg-white/70 rounded-lg px-3 py-2 border border-teal-100">
                <strong>Why it outperforms alternatives here:</strong>{' '}
                {activeObjective.bestSuitedAlgorithm.whyBetterThanAlternatives}
              </p>
            </div>

            {/* Ranked Algorithms Leaderboard */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-slate-500" />
                Ranked Algorithm Recommendations (Not Restricted to Any Predefined List)
              </h4>

              <div className="space-y-3">
                {activeObjective.rankedAlgorithms
                  .slice()
                  .sort((a, b) => a.rank - b.rank)
                  .map((algo) => (
                    <div
                      key={`${algo.rank}-${algo.name}`}
                      className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition-colors space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-extrabold ${
                              algo.rank === 1
                                ? 'bg-teal-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            #{algo.rank}
                          </span>
                          <div>
                            <h5 className="text-sm font-bold text-slate-900">{algo.name}</h5>
                            <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                              {algo.family}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 min-w-[170px]">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                algo.rank === 1 ? 'bg-teal-600' : 'bg-indigo-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(5, algo.suitabilityScore))}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold tabular-nums text-slate-800">
                            {algo.suitabilityScore}/100
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {algo.whyItFitsDataset}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
                        <div className="bg-slate-50 rounded-lg p-3 space-y-1">
                          <span className="font-semibold text-slate-700 block">
                            Required Preprocessing
                          </span>
                          <ul className="space-y-1 text-slate-600">
                            {algo.preprocessingForAlgorithm.map((p, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-teal-600">•</span>
                                <span>{p}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-emerald-50/50 rounded-lg p-3 space-y-1">
                          <span className="font-semibold text-emerald-800 block">Strengths</span>
                          <ul className="space-y-1 text-slate-700">
                            {algo.pros.map((pro, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{pro}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-amber-50/50 rounded-lg p-3 space-y-1">
                          <span className="font-semibold text-amber-900 block">
                            Trade-offs &amp; Tuning Focus
                          </span>
                          <ul className="space-y-1 text-slate-700">
                            {algo.tradeOffs.map((t, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-amber-600">!</span>
                                <span>{t}</span>
                              </li>
                            ))}
                          </ul>
                          {algo.keyHyperparametersToTune.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {algo.keyHyperparametersToTune.map((hp) => (
                                <span
                                  key={hp}
                                  className="text-[10px] font-mono bg-white border border-amber-200 px-1.5 py-0.5 rounded text-amber-900"
                                >
                                  {hp}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Statistical & Analytical Techniques */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-violet-600" />
            Recommended Statistical &amp; Analytical Techniques
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Hypothesis tests, diagnostic checks, and exploratory methods matched to the exact
            distributions and variable types in this dataset.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {report.statisticalAndAnalyticalTechniques.map((tech, idx) => (
            <div
              key={`${tech.name}-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                  {tech.category}
                </span>
                <h4 className="text-sm font-bold text-slate-900">{tech.name}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{tech.purpose}</p>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-200/70">
                <p className="text-[11px] text-slate-700">
                  <strong className="text-slate-900">Insight:</strong> {tech.expectedInsight}
                </p>
                <div className="flex flex-wrap gap-1">
                  {tech.targetColumns.map((c) => (
                    <span
                      key={c}
                      className="text-[10px] font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-700"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Business Applications, Expected Outcomes & Limitations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Applications */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-teal-600" />
            Business Applications
          </h3>
          <div className="space-y-3">
            {report.businessImpact.businessApplications.map((app, i) => (
              <div key={i} className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900">{app.title}</h4>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 shrink-0">
                    {app.targetAudience}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{app.description}</p>
                <p className="text-[11px] text-teal-800 font-medium pt-0.5">
                  Decision enabled: {app.decisionEnabled}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Outcomes */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            Expected Outcomes &amp; KPIs
          </h3>
          <div className="space-y-3">
            {report.businessImpact.expectedOutcomes.map((out, i) => (
              <div
                key={i}
                className="rounded-xl bg-emerald-50/40 border border-emerald-100 p-3.5 space-y-1.5"
              >
                <h4 className="text-xs font-bold text-slate-900">{out.outcome}</h4>
                <div className="text-[11px] text-emerald-900">
                  <strong>KPI:</strong> {out.measurableKpi}
                </div>
                <div className="text-[10px] font-mono text-emerald-700">
                  Horizon: {out.timeframe}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Limitations & Risks */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            Limitations, Risks &amp; Mitigations
          </h3>
          <div className="space-y-3">
            {report.businessImpact.limitationsAndRisks.map((lim, i) => (
              <div
                key={i}
                className="rounded-xl bg-rose-50/40 border border-rose-100 p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900">{lim.title}</h4>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white border border-rose-200 text-rose-700 shrink-0">
                    {lim.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{lim.explanation}</p>
                <p className="text-[11px] text-slate-800 pt-0.5">
                  <Compass className="w-3 h-3 inline mr-1 text-teal-700" />
                  <strong>Mitigation:</strong> {lim.mitigation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

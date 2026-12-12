import type { AdvisorReport, DatasetProfile, GeminiExecutionMeta } from '../../shared/types';

export function buildMarkdownReport(
  profile: DatasetProfile,
  report: AdvisorReport,
  meta?: GeminiExecutionMeta | null
): string {
  const lines: string[] = [];

  lines.push(`# AI-Powered Data Analytics Advisory Report`);
  lines.push(`**Dataset:** \`${profile.fileName}\`${profile.sheetName ? ` (Sheet: ${profile.sheetName})` : ''}`);
  lines.push(`**Inferred Domain:** ${report.datasetDomain}`);
  lines.push(`**Dimensions:** ${profile.rowCount.toLocaleString()} rows × ${profile.columnCount} columns`);
  lines.push(`**Data Health Score:** ${profile.healthScore}/100 (Grade ${profile.healthGrade})`);
  if (meta) {
    lines.push(`**Generated With:** ${meta.modelUsed} (${meta.latencyMs} ms, ${meta.generatedAt})`);
  }
  lines.push('');

  lines.push('## 1. Executive Summary');
  lines.push(report.executiveSummary);
  lines.push('');

  lines.push('## 2. Dataset Structure & Column Profile');
  lines.push(report.datasetCharacteristicsSummary);
  lines.push('');
  lines.push('| Column | Inferred Type | Missing | Unique | Key Notes |');
  lines.push('|---|---|---|---|---|');
  for (const col of profile.columns) {
    const notes = col.qualityNotes.join(' ') || 'Clean';
    lines.push(
      `| \`${col.name}\` | ${col.inferredType} | ${col.missingCount} (${col.missingPct}%) | ${col.uniqueCount} | ${notes.replace(/\|/g, '/')} |`
    );
  }
  lines.push('');

  lines.push('## 3. Data Quality Audit & Preprocessing Roadmap');
  lines.push(report.dataQualityAssessment);
  lines.push('');
  for (const step of report.preprocessingRoadmap) {
    lines.push(
      `${step.stepOrder}. **${step.stage}** (\`${step.targetColumns.join(', ')}\`): ${step.action} — *${step.rationale}*`
    );
  }
  lines.push('');

  lines.push('## 4. Analytical Objectives & Ranked ML Algorithms');
  for (const obj of report.analyticalObjectives) {
    lines.push(`### ${obj.title} (${obj.problemType} — ${obj.priority})`);
    lines.push(`- **Target Variable(s):** ${obj.targetVariables.join(', ')} — ${obj.targetRationale}`);
    lines.push(`- **Relevant Input Variables:** ${obj.relevantInputVariables.join(', ')}`);
    if (obj.excludedVariables.length > 0) {
      lines.push(
        `- **Excluded Variables:** ${obj.excludedVariables.map((e) => `\`${e.column}\` (${e.reason})`).join('; ')}`
      );
    }
    lines.push(
      `- **Best-Suited Algorithm:** **${obj.bestSuitedAlgorithm.name}** — ${obj.bestSuitedAlgorithm.justification} (${obj.bestSuitedAlgorithm.whyBetterThanAlternatives})`
    );
    lines.push('');
    lines.push('| Rank | Algorithm | Family | Suitability | Rationale |');
    lines.push('|---|---|---|---|---|');
    for (const algo of obj.rankedAlgorithms) {
      lines.push(
        `| #${algo.rank} | ${algo.name} | ${algo.family} | ${algo.suitabilityScore}/100 | ${algo.whyItFitsDataset.replace(/\|/g, '/')} |`
      );
    }
    lines.push('');
  }

  lines.push('## 5. Statistical & Analytical Techniques');
  for (const tech of report.statisticalAndAnalyticalTechniques) {
    lines.push(
      `- **${tech.name}** (${tech.category}) on \`${tech.targetColumns.join(', ')}\`: ${tech.purpose} *Expected insight:* ${tech.expectedInsight}`
    );
  }
  lines.push('');

  lines.push('## 6. Business Applications, Expected Outcomes & Limitations');
  lines.push('### Business Applications');
  for (const app of report.businessImpact.businessApplications) {
    lines.push(`- **${app.title}** (${app.targetAudience}): ${app.description} *Decision enabled:* ${app.decisionEnabled}`);
  }
  lines.push('');
  lines.push('### Expected Outcomes');
  for (const out of report.businessImpact.expectedOutcomes) {
    lines.push(`- **${out.outcome}** — KPI: ${out.measurableKpi} (${out.timeframe})`);
  }
  lines.push('');
  lines.push('### Limitations & Risks');
  for (const lim of report.businessImpact.limitationsAndRisks) {
    lines.push(`- **${lim.title}** (${lim.category}): ${lim.explanation} *Mitigation:* ${lim.mitigation}`);
  }

  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

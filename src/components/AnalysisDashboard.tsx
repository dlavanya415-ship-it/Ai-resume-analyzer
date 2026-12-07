import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  Info,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { ResumeAnalysisResult, SectionId } from '../types/analysis';
import { ScoreGauge } from './ScoreGauge';

interface AnalysisDashboardProps {
  result: ResumeAnalysisResult;
  fallbackNotice: string | null;
  onRetryAi: () => void;
  isRetryingAi: boolean;
  onReset: () => void;
}

const SUBSCORE_META: Array<{
  key: 'formatting' | 'keywords' | 'impact' | 'clarity';
  label: string;
  description: string;
}> = [
  {
    key: 'formatting',
    label: 'ATS Formatting & Structure',
    description: 'Section hierarchy, contact parseability, and bullet organization.',
  },
  {
    key: 'keywords',
    label: 'Keyword & Skill Match',
    description: 'Alignment against target role skills and job description phrasing.',
  },
  {
    key: 'impact',
    label: 'Action Verbs & Quantified Impact',
    description: 'Ownership verbs paired with measurable metrics (%, $, time, scale).',
  },
  {
    key: 'clarity',
    label: 'Clarity & Brevity',
    description: 'Scannable length, concise bullet phrasing, and signal-to-noise ratio.',
  },
];

function getScoreTone(score: number) {
  if (score >= 80) {
    return {
      bar: 'bg-[#10B981]',
      text: 'text-[#047857]',
      bg: 'bg-[#ECFDF5]',
      border: 'border-[#A7F3D0]',
    };
  }
  if (score >= 65) {
    return {
      bar: 'bg-[#4F46E5]',
      text: 'text-[#4338CA]',
      bg: 'bg-[#EEF2FF]',
      border: 'border-[#C7D2FE]',
    };
  }
  if (score >= 45) {
    return {
      bar: 'bg-[#F59E0B]',
      text: 'text-[#B45309]',
      bg: 'bg-[#FFFBEB]',
      border: 'border-[#FDE68A]',
    };
  }
  return {
    bar: 'bg-[#EF4444]',
    text: 'text-[#B91C1C]',
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#FECACA]',
  };
}

export function AnalysisDashboard({
  result,
  fallbackNotice,
  onRetryAi,
  isRetryingAi,
  onReset,
}: AnalysisDashboardProps) {
  const [activeSectionId, setActiveSectionId] = useState<SectionId>(
    result.sectionFeedback[0]?.id ?? 'summary'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openHintKeyword, setOpenHintKeyword] = useState<string | null>(null);
  const [expandedMobileSection, setExpandedMobileSection] = useState<SectionId | null>(
    result.sectionFeedback[0]?.id ?? 'summary'
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => {
        setCopiedKey((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resumelens-ats-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    const lines: string[] = [
      'RESUMELENS AI — ATS & IMPACT ANALYSIS REPORT',
      `Generated: ${new Date(result.analyzedAt).toLocaleString()}`,
      result.targetRoleUsed ? `Target Role: ${result.targetRoleUsed}` : '',
      `Overall ATS Score: ${result.overallScore}/100 (${result.readinessLabel})`,
      '',
      'EXECUTIVE SUMMARY',
      result.summary,
      '',
      'SUB-SCORES',
      `- ATS Formatting & Structure: ${result.subScores.formatting}/100`,
      `- Keyword & Skill Match: ${result.subScores.keywords}/100`,
      `- Action Verbs & Quantified Impact: ${result.subScores.impact}/100`,
      `- Clarity & Brevity: ${result.subScores.clarity}/100`,
      '',
      `MATCHED KEYWORDS (${result.matchedKeywords.length})`,
      result.matchedKeywords.join(', ') || 'None detected',
      '',
      `MISSING HIGH-IMPACT KEYWORDS (${result.missingKeywords.length})`,
      ...result.missingKeywords.map(
        (m) => `- ${m.keyword} [Add to: ${m.sectionHint}] — ${m.reason}`
      ),
      '',
      'SECTION-BY-SECTION FEEDBACK',
      ...result.sectionFeedback.flatMap((sec) => [
        `\n[${sec.title.toUpperCase()} — ${sec.score}/100]`,
        'What Works Well:',
        ...sec.worksWell.map((w) => `  + ${w}`),
        'Suggested Rewrites:',
        ...sec.rewrites.flatMap((r) => [
          `  Before: ${r.before}`,
          `  After:  ${r.after}`,
          `  Why:    ${r.rationale}`,
          '',
        ]),
      ]),
    ].filter((line) => line !== undefined);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resumelens-ats-report.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const overallTone = getScoreTone(result.overallScore);
  const activeSection =
    result.sectionFeedback.find((s) => s.id === activeSectionId) ?? result.sectionFeedback[0];

  return (
    <section id="analysis-dashboard" className="space-y-6">
      {/* Honest fallback banner if AI hit rate limit or key unavailable */}
      {fallbackNotice && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-sm text-[#92400E]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span>{fallbackNotice}</span>
          </div>
          <button
            type="button"
            onClick={onRetryAi}
            disabled={isRetryingAi}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#F59E0B] text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRetryingAi ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRetryingAi ? 'Retrying...' : 'Retry AI Analysis'}</span>
          </button>
        </div>
      )}

      {/* Top Controls & Clean Metadata Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            ATS & Impact Analysis Report
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] mt-1 tabular-nums">
            <span>{result.source === 'ai' ? 'AI + Live Diagnostics' : 'Live ATS Engine'}</span>
            {result.targetRoleUsed && (
              <>
                <span aria-hidden="true">·</span>
                <span>Target: {result.targetRoleUsed}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{result.diagnostics.wordCount} words</span>
            <span aria-hidden="true">·</span>
            <span>{result.diagnostics.quantifiedMetricCount} metrics found</span>
            <span aria-hidden="true">·</span>
            <span>{result.diagnostics.actionVerbCount} action verbs</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Download TXT</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Download JSON</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Analyze Another Resume</span>
          </button>
        </div>
      </div>

      {/* Overall ATS Score Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8">
          <ScoreGauge score={result.overallScore} />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-2.5">
              <h3 className="text-lg font-semibold text-[#0F172A]">Overall ATS Readiness</h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${overallTone.bg} ${overallTone.text} ${overallTone.border}`}
              >
                {result.overallScore >= 65 ? (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{result.readinessLabel}</span>
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-3xl">
              {result.summary}
            </p>

            {/* Clean inline diagnostic strip separated by hairline border (no nested cards) */}
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-[#64748B]">Word Count</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums font-mono">
                  {result.diagnostics.wordCount}
                  <span className="text-xs font-sans font-normal text-[#64748B] ml-1">
                    {result.diagnostics.wordCount >= 300 && result.diagnostics.wordCount <= 850
                      ? '(Ideal)'
                      : result.diagnostics.wordCount < 300
                        ? '(Short)'
                        : '(Dense)'}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Quantified Metrics</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums font-mono">
                  {result.diagnostics.quantifiedMetricCount}
                  <span className="text-xs font-sans font-normal text-[#64748B] ml-1">detected</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Action Verbs</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums font-mono">
                  {result.diagnostics.actionVerbCount}
                  <span className="text-xs font-sans font-normal text-[#64748B] ml-1">strong</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Sections Parsed</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums font-mono">
                  {result.diagnostics.detectedSections.length} / 5
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Sub-Score Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {SUBSCORE_META.map((item) => {
          const score = result.subScores[item.key];
          const tone = getScoreTone(score);
          return (
            <div
              key={item.key}
              className="bg-white border border-[#E2E8F0] rounded-xl shadow-sm p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-semibold text-[#0F172A] leading-snug">
                    {item.label}
                  </h4>
                  <span
                    className={`text-base font-bold tabular-nums font-mono shrink-0 ${tone.text}`}
                  >
                    {score}
                    <span className="text-xs font-normal text-[#64748B]">/100</span>
                  </span>
                </div>
                <p className="text-xs text-[#475569] mt-2 leading-relaxed">{item.description}</p>
              </div>
              <div className="mt-4 h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className={`h-full rounded-full ${tone.bar}`}
                  style={{
                    width: `${score}%`,
                    transition: 'width 500ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Keyword Gap Analysis */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="pb-5 border-b border-[#E2E8F0]">
          <h3 className="text-lg font-semibold text-[#0F172A]">Keyword Gap Analysis</h3>
          <p className="text-sm text-[#475569] mt-0.5">
            Compare extracted resume competencies against target role requirements. Click any
            missing keyword to copy it or view placement guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6">
          {/* Matched Keywords */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-[#0F172A] inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                <span>Matched Keywords</span>
              </span>
              <span className="text-xs font-medium text-[#475569] tabular-nums">
                {result.matchedKeywords.length} matched
              </span>
            </div>

            {result.matchedKeywords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {result.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] whitespace-nowrap"
                  >
                    <Check className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
                    <span>{kw}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#64748B]">
                No direct target keyword matches detected yet. Add a Job Description for precise
                matching.
              </p>
            )}
          </div>

          {/* Missing High-Impact Keywords */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-[#0F172A] inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Missing High-Impact Keywords</span>
              </span>
              <span className="text-xs font-medium text-[#475569] tabular-nums">
                {result.missingKeywords.length} gaps
              </span>
            </div>

            {result.missingKeywords.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {result.missingKeywords.map((item) => {
                    const isCopied = copiedKey === `kw-${item.keyword}`;
                    const isHintOpen = openHintKeyword === item.keyword;
                    return (
                      <div
                        key={item.keyword}
                        className="inline-flex items-center rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-medium overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => handleCopy(`kw-${item.keyword}`, item.keyword)}
                          title={`Copy "${item.keyword}"`}
                          className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 hover:bg-[#FEF3C7] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>{item.keyword}</span>
                          {isCopied ? (
                            <Check className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3 text-[#B45309]" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenHintKeyword(isHintOpen ? null : item.keyword)
                          }
                          aria-expanded={isHintOpen}
                          aria-label={`Where to add ${item.keyword}`}
                          title="Where to add"
                          className={`px-2 py-1.5 border-l border-[#FDE68A] transition-colors cursor-pointer ${
                            isHintOpen ? 'bg-[#FDE68A]/70' : 'hover:bg-[#FEF3C7]'
                          }`}
                        >
                          <Info className="w-3 h-3 text-[#B45309]" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {openHintKeyword && (
                  <div className="p-3.5 rounded-xl bg-[#FFFBEB]/70 border border-[#FDE68A] text-xs text-[#78350F] flex items-start justify-between gap-3">
                    <div>
                      <span className="font-semibold text-[#0F172A]">
                        Where to add &ldquo;{openHintKeyword}&rdquo;:
                      </span>{' '}
                      <span className="font-medium">
                        {
                          result.missingKeywords.find((k) => k.keyword === openHintKeyword)
                            ?.sectionHint
                        }
                      </span>
                      <p className="text-[#92400E] mt-1">
                        {result.missingKeywords.find((k) => k.keyword === openHintKeyword)?.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenHintKeyword(null)}
                      className="text-xs font-semibold text-[#92400E] hover:underline shrink-0 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#047857]">
                Excellent alignment — all major target keywords were found in your resume.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Section-by-Section Feedback (Desktop Tabs + Mobile Accordion) */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="pb-5 border-b border-[#E2E8F0]">
          <h3 className="text-lg font-semibold text-[#0F172A]">
            Section-by-Section Feedback & AI Rewrites
          </h3>
          <p className="text-sm text-[#475569] mt-0.5">
            Review what works well in each section and apply concrete Before-and-After bullet
            rewrites.
          </p>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:block pt-5">
          <div
            role="tablist"
            aria-label="Resume sections"
            className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4"
          >
            {result.sectionFeedback.map((section) => {
              const isSelected = section.id === activeSection?.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveSectionId(section.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <span>{section.title}</span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isSelected ? 'text-[#E0E7FF]' : 'text-[#64748B]'
                    }`}
                  >
                    {section.score}/100
                  </span>
                </button>
              );
            })}
          </div>

          {activeSection && (
            <div className="pt-6 space-y-6">
              {/* What Works Well */}
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A] mb-3">What Works Well</h4>
                <ul className="space-y-2">
                  {activeSection.worksWell.map((point, idx) => (
                    <li
                      key={`${activeSection.id}-good-${idx}`}
                      className="flex items-start gap-2.5 text-sm text-[#334155]"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#10B981] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Actionable Fixes / Before vs After */}
              <div className="pt-5 border-t border-[#E2E8F0]">
                <h4 className="text-sm font-semibold text-[#0F172A] mb-4">
                  Actionable Fixes & Bullet Rewrites
                </h4>
                <div className="space-y-4">
                  {activeSection.rewrites.map((rw, idx) => {
                    const rewriteKey = `rw-${activeSection.id}-${idx}`;
                    const isCopied = copiedKey === rewriteKey;
                    return (
                      <div
                        key={rewriteKey}
                        className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] p-4 sm:p-5 space-y-4"
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
                          <div className="lg:col-span-5">
                            <span className="text-xs font-semibold text-[#B91C1C]">Before</span>
                            <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                              {rw.before}
                            </p>
                          </div>

                          <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-[#94A3B8]">
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </div>

                          <div className="lg:col-span-5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#047857]">
                                Suggested AI Rewrite
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(rewriteKey, rw.after)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                                    <span className="text-[#047857]">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Copy Rewrite</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="mt-1.5 text-sm font-medium text-[#0F172A] leading-relaxed">
                              {rw.after}
                            </p>
                          </div>
                        </div>

                        <p className="pt-3 border-t border-[#E2E8F0] text-xs text-[#475569]">
                          <span className="font-semibold text-[#0F172A]">Impact rationale:</span>{' '}
                          {rw.rationale}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Accordion */}
        <div className="md:hidden pt-4 divide-y divide-[#E2E8F0]">
          {result.sectionFeedback.map((section) => {
            const isOpen = expandedMobileSection === section.id;
            return (
              <div key={section.id} className="py-3">
                <button
                  type="button"
                  onClick={() => setExpandedMobileSection(isOpen ? null : section.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-3 py-1.5 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0F172A]">{section.title}</span>
                  <span className="inline-flex items-center gap-2">
                    <span className="text-xs font-mono tabular-nums text-[#475569]">
                      {section.score}/100
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748B] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="pt-3 pb-2 space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0F172A] mb-2">What Works Well</h4>
                      <ul className="space-y-1.5">
                        {section.worksWell.map((point, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[#334155]">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#10B981] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-[#0F172A]">Actionable Fixes</h4>
                      {section.rewrites.map((rw, idx) => {
                        const rewriteKey = `mob-${section.id}-${idx}`;
                        const isCopied = copiedKey === rewriteKey;
                        return (
                          <div
                            key={rewriteKey}
                            className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E2E8F0] space-y-2.5"
                          >
                            <div>
                              <span className="text-xs font-semibold text-[#B91C1C]">Before</span>
                              <p className="text-xs text-[#475569] mt-1">{rw.before}</p>
                            </div>
                            <div className="pt-2 border-t border-[#E2E8F0]">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-[#047857]">
                                  Suggested AI Rewrite
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(rewriteKey, rw.after)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5]"
                                >
                                  <Copy className="w-3 h-3" aria-hidden="true" />
                                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                              <p className="text-xs font-medium text-[#0F172A] mt-1">{rw.after}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { useRef, useState } from 'react';
import { AnalysisDashboard } from './components/AnalysisDashboard';
import { HowItWorksAndChecklist } from './components/HowItWorksAndChecklist';
import { Navbar } from './components/Navbar';
import { UploadWorkspace } from './components/UploadWorkspace';
import type { UploadedFileMeta } from './components/UploadWorkspace';
import {
  SAMPLE_JOB_DESCRIPTION,
  SAMPLE_RESUME,
  SAMPLE_TARGET_ROLE,
} from './data/sampleData';
import type { ResumeAnalysisResult } from './types/analysis';
import {
  analyzeResumeLocally,
  extractDocumentDiagnostics,
} from './utils/resumeAnalyzer';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [uploadedFile, setUploadedFile] = useState<UploadedFileMeta | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<ResumeAnalysisResult | null>(null);
  const [isRetryingAi, setIsRetryingAi] = useState(false);

  const dashboardRef = useRef<HTMLDivElement | null>(null);

  const runAnalysis = async (
    textToAnalyze: string,
    jdToAnalyze: string,
    roleToAnalyze: string
  ) => {
    const trimmed = textToAnalyze.trim();
    if (trimmed.length < 40) {
      setErrorMessage(
        'Please upload a resume file or paste at least 40 characters of resume content.'
      );
      return;
    }

    setErrorMessage(null);
    setFallbackNotice(null);
    setIsAnalyzing(true);
    setLoadingStepIndex(0);

    // Step 1: Local structural parsing & deterministic diagnostics
    const diagnostics = extractDocumentDiagnostics(trimmed);
    const localBaseline = analyzeResumeLocally(trimmed, jdToAnalyze, roleToAnalyze);
    await sleep(220);

    // Step 2: ATS compatibility & AI API request
    setLoadingStepIndex(1);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: trimmed,
          jobDescription: jdToAnalyze,
          targetRole: roleToAnalyze,
        }),
      });

      setLoadingStepIndex(2);
      await sleep(220);

      if (!response.ok) {
        let serverError = 'AI analysis is temporarily unavailable.';
        try {
          const errBody = (await response.json()) as { error?: string; code?: string };
          if (errBody?.error) serverError = errBody.error;
        } catch {
          // ignore parse error
        }

        // Rate-limit or API configuration fallback -> show real client-side dynamic scoring + honest notice
        setAnalysisResult(localBaseline);
        setFallbackNotice(
          `${serverError} Showing live client-side ATS scoring based on your actual resume text and keywords.`
        );
      } else {
        const aiData = (await response.json()) as Omit<
          ResumeAnalysisResult,
          'diagnostics' | 'source' | 'analyzedAt' | 'targetRoleUsed'
        >;
        setAnalysisResult({
          ...aiData,
          diagnostics,
          source: 'ai',
          targetRoleUsed: roleToAnalyze.trim() || undefined,
          analyzedAt: new Date().toISOString(),
        });
      }

      setTimeout(() => {
        dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch {
      setLoadingStepIndex(2);
      setAnalysisResult(localBaseline);
      setFallbackNotice(
        'Could not reach the AI analysis endpoint. Showing live client-side ATS scoring from your resume text.'
      );
      setTimeout(() => {
        dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = () => {
    setResumeText(SAMPLE_RESUME);
    setTargetRole(SAMPLE_TARGET_ROLE);
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setUploadedFile(null);
    setErrorMessage(null);
  };

  const handleSampleReport = () => {
    setResumeText(SAMPLE_RESUME);
    setTargetRole(SAMPLE_TARGET_ROLE);
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setUploadedFile(null);
    setErrorMessage(null);
    void runAnalysis(SAMPLE_RESUME, SAMPLE_JOB_DESCRIPTION, SAMPLE_TARGET_ROLE);
  };

  const handleNavbarAnalyzeCta = () => {
    if (resumeText.trim().length >= 40 && !isAnalyzing) {
      void runAnalysis(resumeText, jobDescription, targetRole);
    } else {
      const workspaceEl = document.getElementById('workspace');
      workspaceEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRetryAi = async () => {
    if (!resumeText.trim() || isRetryingAi) return;
    setIsRetryingAi(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: resumeText.trim(),
          jobDescription,
          targetRole,
        }),
      });
      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        setFallbackNotice(
          `${errBody.error || 'AI service is still unavailable.'} Showing live client-side ATS analysis.`
        );
        return;
      }
      const aiData = (await response.json()) as Omit<
        ResumeAnalysisResult,
        'diagnostics' | 'source' | 'analyzedAt' | 'targetRoleUsed'
      >;
      setAnalysisResult({
        ...aiData,
        diagnostics: extractDocumentDiagnostics(resumeText.trim()),
        source: 'ai',
        targetRoleUsed: targetRole.trim() || undefined,
        analyzedAt: new Date().toISOString(),
      });
      setFallbackNotice(null);
    } catch {
      setFallbackNotice('Unable to connect to the AI analysis endpoint right now.');
    } finally {
      setIsRetryingAi(false);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setFallbackNotice(null);
    setErrorMessage(null);
    setResumeText('');
    setTargetRole('');
    setJobDescription('');
    setUploadedFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col">
      <Navbar onAnalyzeCta={handleNavbarAnalyzeCta} onSampleReport={handleSampleReport} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* Hero Headline & Subtitle */}
        <div className="max-w-3xl">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-[1.12] text-balance">
            Optimize Your Resume for ATS &amp; Recruiters in Seconds
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
            Instant keyword gap matching, formatting compatibility checks, and quantified impact
            rewrites tailored to your target job description.
          </p>
        </div>

        {/* Upload & Paste Workspace */}
        <UploadWorkspace
          resumeText={resumeText}
          onResumeTextChange={setResumeText}
          targetRole={targetRole}
          onTargetRoleChange={setTargetRole}
          jobDescription={jobDescription}
          onJobDescriptionChange={setJobDescription}
          uploadedFile={uploadedFile}
          onUploadedFileChange={setUploadedFile}
          onLoadSample={handleLoadSample}
          onAnalyze={() => void runAnalysis(resumeText, jobDescription, targetRole)}
          isAnalyzing={isAnalyzing}
          loadingStepIndex={loadingStepIndex}
          errorMessage={errorMessage}
        />

        {/* Interactive Analysis Dashboard */}
        {analysisResult && (
          <div ref={dashboardRef} className="scroll-mt-24 pt-2">
            <AnalysisDashboard
              result={analysisResult}
              fallbackNotice={fallbackNotice}
              onRetryAi={() => void handleRetryAi()}
              isRetryingAi={isRetryingAi}
              onReset={handleReset}
            />
          </div>
        )}

        {/* How It Works & ATS Checklist */}
        <HowItWorksAndChecklist />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>ResumeLens AI · Editorial ATS &amp; Impact Analyzer</span>
          <div className="flex items-center gap-5">
            <a href="#how-it-works" className="hover:text-[#0F172A] transition-colors">
              How It Works
            </a>
            <a href="#ats-guide" className="hover:text-[#0F172A] transition-colors">
              ATS Guide
            </a>
            <a href="#top" className="hover:text-[#0F172A] transition-colors">
              Back to Top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

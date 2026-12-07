import { useRef, useState } from 'react';
import type { DragEvent, ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { formatFileSize, parseResumeFile } from '../utils/fileParser';

export interface UploadedFileMeta {
  name: string;
  size: number;
  pageCount?: number;
}

interface UploadWorkspaceProps {
  resumeText: string;
  onResumeTextChange: (text: string) => void;
  targetRole: string;
  onTargetRoleChange: (role: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (jd: string) => void;
  uploadedFile: UploadedFileMeta | null;
  onUploadedFileChange: (meta: UploadedFileMeta | null) => void;
  onLoadSample: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  loadingStepIndex: number;
  errorMessage: string | null;
}

const LOADING_STEPS = [
  'Parsing document...',
  'Checking ATS compatibility...',
  'Scoring impact & keywords...',
];

export function UploadWorkspace({
  resumeText,
  onResumeTextChange,
  targetRole,
  onTargetRoleChange,
  jobDescription,
  onJobDescriptionChange,
  uploadedFile,
  onUploadedFileChange,
  onLoadSample,
  onAnalyze,
  isAnalyzing,
  loadingStepIndex,
  errorMessage,
}: UploadWorkspaceProps) {
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).filter(Boolean).length : 0;

  const handleFile = async (file: File) => {
    setFileError(null);
    setIsParsingFile(true);
    try {
      const parsed = await parseResumeFile(file);
      onResumeTextChange(parsed.text);
      onUploadedFileChange({
        name: parsed.fileName,
        size: parsed.fileSize,
        pageCount: parsed.pageCount,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not read the selected file. Please try pasting text.';
      setFileError(msg);
      onUploadedFileChange(null);
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleRemoveFile = () => {
    onUploadedFileChange(null);
    onResumeTextChange('');
    setFileError(null);
  };

  const activeError = fileError || errorMessage;

  return (
    <section
      id="workspace"
      className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-5 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Resume & Target Role Workspace</h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Upload a PDF or Word document, or paste your resume directly for instant ATS scoring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFileError(null);
            onLoadSample();
            setInputMode('paste');
          }}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Load Sample Resume & JD</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-6">
        {/* Left Column: Resume Input Panel */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <span className="text-sm font-semibold text-[#0F172A]">1. Your Resume</span>
            <div
              role="tablist"
              aria-label="Resume input method"
              className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'upload'}
                onClick={() => setInputMode('upload')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inputMode === 'upload'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'paste'}
                onClick={() => setInputMode('paste')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inputMode === 'paste'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Paste Resume Text
              </button>
            </div>
          </div>

          {inputMode === 'upload' ? (
            <div className="flex-1 flex flex-col">
              {!uploadedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Upload resume file (.pdf or .docx)"
                  className={`flex-1 min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-8 rounded-xl border border-dashed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                    isDragging
                      ? 'border-[#4F46E5] bg-[#EEF2FF]/60'
                      : 'border-[#CBD5E1] bg-[#FAFAFA] hover:border-[#4F46E5] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  {isParsingFile ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-8 h-8 text-[#4F46E5] animate-spin" aria-hidden="true" />
                      <p className="text-sm font-medium text-[#0F172A]">
                        Extracting text from document...
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-4">
                        <UploadCloud className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        Drag and drop your resume here, or click to browse
                      </p>
                      <p className="text-xs text-[#475569] mt-1.5">
                        Supports .pdf and .docx files up to 10 MB · Parsed locally in your browser
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex-1 min-h-[260px] flex flex-col justify-between p-5 rounded-xl border border-[#E2E8F0] bg-[#FAFAFA]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">
                          {uploadedFile.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] mt-1 tabular-nums">
                          <span>{formatFileSize(uploadedFile.size)}</span>
                          {uploadedFile.pageCount && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {uploadedFile.pageCount}{' '}
                                {uploadedFile.pageCount === 1 ? 'page' : 'pages'}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{wordCount} words extracted</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      aria-label="Remove uploaded file"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-md transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-[#475569]">
                        Extracted Text Preview
                      </span>
                      <button
                        type="button"
                        onClick={() => setInputMode('paste')}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        Edit text directly
                      </button>
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed line-clamp-5 whitespace-pre-line font-mono bg-white p-3 rounded-lg border border-[#E2E8F0]">
                      {resumeText}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <label htmlFor="resume-text-input" className="sr-only">
                Paste resume text
              </label>
              <textarea
                id="resume-text-input"
                value={resumeText}
                onChange={(e) => {
                  onResumeTextChange(e.target.value);
                  if (uploadedFile) onUploadedFileChange(null);
                }}
                placeholder="Paste your full resume content here (Summary, Experience, Skills, Education)..."
                rows={11}
                className="w-full flex-1 min-h-[260px] rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] focus:bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-transparent resize-y"
              />
              <div className="flex items-center justify-between text-xs text-[#475569] mt-2 tabular-nums">
                <span>{wordCount} words</span>
                {resumeText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="text-[#475569] hover:text-[#DC2626] transition-colors cursor-pointer"
                  >
                    Clear text
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Target Role & Job Description */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div>
            <label
              htmlFor="target-role-input"
              className="block text-sm font-semibold text-[#0F172A] mb-2"
            >
              2. Target Job Title <span className="font-normal text-[#64748B]">(Optional)</span>
            </label>
            <input
              id="target-role-input"
              type="text"
              value={targetRole}
              onChange={(e) => onTargetRoleChange(e.target.value)}
              placeholder="e.g., Senior Frontend Developer, Data Analyst"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] focus:bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-transparent"
            />
          </div>

          <div className="flex-1 flex flex-col">
            <label
              htmlFor="job-description-input"
              className="block text-sm font-semibold text-[#0F172A] mb-2"
            >
              3. Paste Job Description{' '}
              <span className="font-normal text-[#64748B]">(Recommended)</span>
            </label>
            <textarea
              id="job-description-input"
              value={jobDescription}
              onChange={(e) => onJobDescriptionChange(e.target.value)}
              placeholder="Paste the job requirements or responsibilities to unlock tailored keyword gap matching..."
              rows={8}
              className="w-full flex-1 min-h-[186px] rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] focus:bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-transparent resize-y"
            />
          </div>
        </div>
      </div>

      {activeError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
          <span>{activeError}</span>
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing || isParsingFile || resumeText.trim().length < 20}
          className="w-full py-3.5 px-6 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{LOADING_STEPS[loadingStepIndex] ?? LOADING_STEPS[0]}</span>
            </>
          ) : (
            <>
              <span>Analyze Resume</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>

        {isAnalyzing && (
          <div className="mt-4 grid grid-cols-3 gap-2" aria-live="polite">
            {LOADING_STEPS.map((step, idx) => {
              const isActive = idx === loadingStepIndex;
              const isDone = idx < loadingStepIndex;
              return (
                <div key={step} className="flex flex-col gap-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      isDone
                        ? 'bg-[#10B981]'
                        : isActive
                          ? 'bg-[#4F46E5]'
                          : 'bg-[#E2E8F0]'
                    }`}
                  />
                  <span
                    className={`text-xs truncate ${
                      isActive
                        ? 'text-[#0F172A] font-medium'
                        : isDone
                          ? 'text-[#059669]'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

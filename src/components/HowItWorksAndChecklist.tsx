import { CheckCircle2, FileUp, Target, Wand2 } from 'lucide-react';

const STEPS = [
  {
    number: '01.',
    title: 'Upload Resume',
    description:
      'Drop a PDF or Word (.docx) file or paste raw text. Document structure, bullet counts, and metrics are extracted immediately.',
    icon: FileUp,
  },
  {
    number: '02.',
    title: 'Add Target JD',
    description:
      'Include your target job title and job description to benchmark skill coverage, missing phrasing, and role seniority signals.',
    icon: Target,
  },
  {
    number: '03.',
    title: 'Apply AI Fixes',
    description:
      'Review section-by-section diagnostics and copy quantified Before-and-After bullet rewrites directly into your resume.',
    icon: Wand2,
  },
];

const ATS_CHECKLIST = [
  {
    title: 'Single-Column Hierarchy',
    detail:
      'Avoid multi-column sidebars, tables, or floating text boxes that cause legacy ATS parsers to scramble reading order.',
  },
  {
    title: 'Standard Section Headers',
    detail:
      'Use recognizable headings like Summary, Work Experience, Skills, and Education so automated classifiers map fields accurately.',
  },
  {
    title: 'Quantified Outcomes in Bullets',
    detail:
      'Anchor accomplishments with percentages, dollar impact, latency reductions, or scale metrics rather than task-only duties.',
  },
  {
    title: 'Exact Role Keyword Alignment',
    detail:
      'Mirror high-signal technical terminology from the job description naturally across both Skills and recent Work Experience bullets.',
  },
  {
    title: 'Clean Typography & Selectable Text',
    detail:
      'Export PDFs with embedded selectable text (never flattened scans) and stick to standard system or sans-serif fonts.',
  },
  {
    title: 'Concise 1–2 Page Length',
    detail:
      'Keep content focused around 350–800 words for mid-level roles so recruiters can scan top impact in under 8 seconds.',
  },
];

export function HowItWorksAndChecklist() {
  return (
    <div className="space-y-16 pt-8">
      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-24">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            How ResumeLens AI Works
          </h2>
          <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
            Built to mirror both automated Applicant Tracking System parsing rules and human
            recruiter screening criteria.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-sm font-mono font-semibold text-[#4F46E5]">
                      {step.number}
                    </span>
                    <span className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] inline-flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0F172A]">{step.title}</h3>
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Point ATS Best-Practices Grid */}
      <section id="ats-guide" className="scroll-mt-24">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            ATS Readiness Checklist
          </h2>
          <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
            Six practical formatting and content standards that consistently improve parser accuracy
            and recruiter response rates.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ATS_CHECKLIST.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start gap-3"
            >
              <CheckCircle2
                className="w-4 h-4 text-[#10B981] mt-1 shrink-0"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

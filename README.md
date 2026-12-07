# AI Resume Analyzer

**AI Resume Analyzer** is a responsive web application that scans resumes against target job descriptions to calculate an ATS (Applicant Tracking System) compatibility score, identify missing keywords, and provide section-by-section feedback with actionable bullet-point improvements.

---

## Key Features

- **Flexible Input Options:** Upload a `.pdf` or `.docx` resume, paste resume text directly, or test immediately with one-click sample resume and job description data.
- **Overall ATS Readiness Score:** Displays an overall score out of 100 along with a readiness status badge and concise summary.
- **4-Pillar Score Breakdown:**
  - **ATS Formatting & Structure**
  - **Keyword & Skill Match**
  - **Action Verbs & Quantified Impact**
  - **Clarity & Brevity**
- **Keyword Gap Analysis:** Separates **Matched Keywords** from **Missing High-Impact Keywords** based on the target job description.
- **Section-by-Section Feedback:** Reviews *Summary*, *Work Experience*, *Skills*, and *Education & Projects* with **Before vs. Suggested Rewrite** examples.
- **Report Export:** Download the analysis summary as a text or JSON file for offline review.

---

## Tech Stack

- **Frontend:** React.js, HTML5, CSS3, Tailwind CSS
- **Icons:** Lucide React
- **Analysis Engine:** Client-side keyword & heuristic scoring (extensible to Gemini / OpenAI API)

---

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/dlavanya415-ship-it/ai-resume-analyzer.git](https://github.com/dlavanya415-ship-it/ai-resume-analyzer.git)
   cd ai-resume-analyzer

import type {
  BulletRewrite,
  DocumentDiagnostics,
  MissingKeyword,
  ResumeAnalysisResult,
  SectionFeedbackItem,
} from '../types/analysis';

const ACTION_VERBS = [
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
  'collaborated', 'consolidated', 'coordinated', 'created', 'decreased', 'delivered',
  'deployed', 'designed', 'developed', 'directed', 'drove', 'eliminated', 'enabled',
  'engineered', 'enhanced', 'established', 'executed', 'expanded', 'expedited',
  'facilitated', 'formulated', 'generated', 'guided', 'implemented', 'improved',
  'increased', 'initiated', 'innovated', 'integrated', 'launched', 'led',
  'maintained', 'managed', 'mentored', 'migrated', 'modernized', 'monitored',
  'negotiated', 'optimized', 'orchestrated', 'overhauled', 'partnered', 'pioneered',
  'planned', 'produced', 'programmed', 'published', 'rebuilt', 'reconciled',
  'redesigned', 'reduced', 'refactored', 'reengineered', 'resolved', 'revamped',
  'scaled', 'shipped', 'simplified', 'spearheaded', 'standardized', 'streamlined',
  'strengthened', 'structured', 'supervised', 'surpassed', 'tested', 'transformed',
  'troubleshot', 'unified', 'upgraded', 'validated',
];

const CURATED_SKILLS: Array<{ label: string; aliases: string[]; sectionHint: string }> = [
  { label: 'React.js', aliases: ['react.js', 'reactjs', 'react'], sectionHint: 'Skills & Work Experience' },
  { label: 'TypeScript', aliases: ['typescript', 'ts'], sectionHint: 'Skills & Work Experience bullets' },
  { label: 'JavaScript', aliases: ['javascript', 'es6+', 'ecmascript'], sectionHint: 'Skills' },
  { label: 'Next.js', aliases: ['next.js', 'nextjs'], sectionHint: 'Skills & Projects' },
  { label: 'Tailwind CSS', aliases: ['tailwind css', 'tailwindcss', 'tailwind'], sectionHint: 'Skills & Experience' },
  { label: 'REST APIs', aliases: ['rest api', 'rest apis', 'restful'], sectionHint: 'Work Experience bullets' },
  { label: 'GraphQL', aliases: ['graphql'], sectionHint: 'Skills & Work Experience' },
  { label: 'Node.js', aliases: ['node.js', 'nodejs'], sectionHint: 'Skills' },
  { label: 'Python', aliases: ['python'], sectionHint: 'Skills & Projects' },
  { label: 'SQL', aliases: ['sql', 'postgresql', 'mysql', 'postgres'], sectionHint: 'Skills & Experience' },
  { label: 'Git', aliases: ['git', 'github', 'gitlab'], sectionHint: 'Skills & Workflows' },
  { label: 'CI/CD', aliases: ['ci/cd', 'github actions', 'jenkins', 'circleci'], sectionHint: 'Work Experience & DevOps' },
  { label: 'Unit Testing', aliases: ['unit testing', 'jest', 'vitest', 'mocha'], sectionHint: 'Work Experience & Skills' },
  { label: 'End-to-End Testing', aliases: ['playwright', 'cypress', 'end-to-end', 'e2e testing'], sectionHint: 'Work Experience & Skills' },
  { label: 'WCAG Accessibility', aliases: ['wcag', 'accessibility', 'a11y', 'aria'], sectionHint: 'Summary & Experience bullets' },
  { label: 'Core Web Vitals', aliases: ['core web vitals', 'lighthouse', 'web performance'], sectionHint: 'Work Experience bullets' },
  { label: 'State Management', aliases: ['state management', 'redux', 'zustand', 'react query', 'tanstack'], sectionHint: 'Skills & Experience' },
  { label: 'Docker', aliases: ['docker', 'containers'], sectionHint: 'Skills' },
  { label: 'Kubernetes', aliases: ['kubernetes', 'k8s'], sectionHint: 'Skills' },
  { label: 'AWS', aliases: ['aws', 'amazon web services', 's3', 'lambda'], sectionHint: 'Skills & Experience' },
  { label: 'Agile', aliases: ['agile', 'scrum', 'kanban'], sectionHint: 'Skills & Summary' },
  { label: 'Design Systems', aliases: ['design system', 'design systems', 'component library', 'storybook'], sectionHint: 'Summary & Experience' },
  { label: 'Data Visualization', aliases: ['data visualization', 'd3', 'recharts', 'charts'], sectionHint: 'Work Experience' },
  { label: 'Tableau', aliases: ['tableau'], sectionHint: 'Skills & Projects' },
  { label: 'Power BI', aliases: ['power bi', 'powerbi'], sectionHint: 'Skills & Projects' },
  { label: 'Excel', aliases: ['excel', 'pivot tables', 'vlookup'], sectionHint: 'Skills' },
  { label: 'Machine Learning', aliases: ['machine learning', 'scikit-learn', 'pytorch', 'tensorflow'], sectionHint: 'Skills & Projects' },
  { label: 'Product Analytics', aliases: ['product analytics', 'a/b testing', 'mixpanel', 'amplitude'], sectionHint: 'Work Experience' },
  { label: 'Figma', aliases: ['figma'], sectionHint: 'Skills & Collaboration' },
  { label: 'HTML5 / CSS3', aliases: ['html5', 'css3', 'css grid', 'flexbox'], sectionHint: 'Skills' },
  { label: 'Microservices', aliases: ['microservices', 'distributed systems'], sectionHint: 'Work Experience' },
  { label: 'Security & Auth', aliases: ['oauth', 'jwt', 'rbac', 'authentication'], sectionHint: 'Work Experience' },
];

const ROLE_DEFAULT_SKILLS: Record<string, string[]> = {
  frontend: ['React.js', 'TypeScript', 'Tailwind CSS', 'REST APIs', 'Git', 'Unit Testing', 'WCAG Accessibility', 'Core Web Vitals', 'CI/CD', 'State Management'],
  backend: ['Node.js', 'Python', 'SQL', 'REST APIs', 'Docker', 'AWS', 'CI/CD', 'Unit Testing', 'Microservices', 'Git'],
  data: ['Python', 'SQL', 'Tableau', 'Power BI', 'Excel', 'Data Visualization', 'Product Analytics', 'Machine Learning', 'Git'],
  product: ['Product Analytics', 'Agile', 'SQL', 'Figma', 'Data Visualization', 'WCAG Accessibility'],
};

const STOPWORDS = new Set([
  'about', 'above', 'across', 'after', 'against', 'all', 'also', 'among', 'and', 'another',
  'any', 'are', 'around', 'based', 'because', 'been', 'before', 'being', 'between', 'both',
  'build', 'building', 'business', 'candidate', 'can', 'collaborate', 'company', 'complete',
  'create', 'cross', 'current', 'data', 'day', 'deliver', 'design', 'develop', 'developer',
  'developing', 'development', 'digital', 'drive', 'each', 'effective', 'engineer',
  'engineering', 'ensure', 'environment', 'every', 'excellent', 'experience', 'experienced',
  'fast', 'features', 'focus', 'for', 'from', 'full', 'functional', 'good', 'great', 'grow',
  'have', 'having', 'help', 'high', 'highly', 'ideal', 'impact', 'implement', 'including',
  'industry', 'internal', 'into', 'join', 'key', 'knowledge', 'large', 'lead', 'leading',
  'learning', 'level', 'like', 'looking', 'maintain', 'make', 'manage', 'management',
  'modern', 'more', 'most', 'must', 'need', 'new', 'next', 'our', 'over', 'own', 'partner',
  'people', 'perform', 'performance', 'platform', 'plus', 'position', 'preferred', 'problem',
  'product', 'production', 'products', 'projects', 'proven', 'qualifications', 'quality',
  'required', 'requirements', 'responsibilities', 'responsible', 'results', 'role', 'scale',
  'seeking', 'senior', 'services', 'should', 'skills', 'software', 'solutions', 'strong',
  'support', 'system', 'systems', 'team', 'teams', 'technical', 'technologies', 'technology',
  'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'time', 'tools', 'understand', 'understanding', 'user', 'users', 'using', 'various', 'very',
  'want', 'web', 'well', 'what', 'when', 'where', 'which', 'while', 'will', 'with', 'within',
  'work', 'working', 'world', 'would', 'year', 'years', 'you', 'your',
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(haystackLower: string, term: string): boolean {
  const lower = term.toLowerCase();
  if (lower.length <= 3 && /^[a-z0-9]+$/.test(lower)) {
    const regex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(lower)}([^a-z0-9]|$)`, 'i');
    return regex.test(haystackLower);
  }
  const regex = new RegExp(`(^|[^a-z0-9+#.])${escapeRegExp(lower)}([^a-z0-9+#.]|$)`, 'i');
  return regex.test(haystackLower);
}

export function extractDocumentDiagnostics(resumeText: string): DocumentDiagnostics {
  const trimmed = resumeText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => /^([-*•▪◦]|\d+\.)\s+/.test(l));

  const lower = trimmed.toLowerCase();
  const detectedActionVerbs = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, 'i').test(lower)
  );

  // Detect genuine quantified impact expressions (%, $, multipliers, time/count units)
  const metricRegex =
    /(\$[\d,.]+[kKmMbB]?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?x\b|\b\d{1,3}(?:,\d{3})+\+?|\b\d+\s*(?:ms|s|sec|seconds|mins|minutes|hrs|hours|days|weeks|users|clients|engineers|teams|stars|lines|projects)\b)/gi;
  const rawMetrics = trimmed.match(metricRegex) ?? [];
  const detectedMetrics = Array.from(new Set(rawMetrics.map((m) => m.trim()))).slice(0, 18);

  const sectionMatchers: Array<{ name: string; pattern: RegExp }> = [
    { name: 'Summary', pattern: /^(summary|profile|objective|about)\b/im },
    { name: 'Experience', pattern: /^(work\s+)?experience|employment|career\s+history\b/im },
    { name: 'Skills', pattern: /^(technical\s+)?skills|core\s+competencies|technologies\b/im },
    { name: 'Education', pattern: /^education|academic\b/im },
    { name: 'Projects', pattern: /^projects|open\s+source\b/im },
  ];
  const detectedSections = sectionMatchers
    .filter((s) => s.pattern.test(trimmed))
    .map((s) => s.name);

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed);
  const hasPhone = /(\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(trimmed);
  const hasLinks = /(linkedin\.com|github\.com|https?:\/\/|portfolio)/i.test(trimmed);

  return {
    wordCount,
    bulletCount: bulletLines.length,
    actionVerbCount: detectedActionVerbs.length,
    detectedActionVerbs: detectedActionVerbs.slice(0, 20),
    quantifiedMetricCount: detectedMetrics.length,
    detectedMetrics,
    detectedSections,
    hasEmail,
    hasPhone,
    hasLinks,
  };
}

function extractCustomJdKeywords(jobDescription: string): string[] {
  const tokens = jobDescription
    .replace(/[(),:;'"[\]{}]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[./-]+|[./-]+$/g, ''))
    .filter(Boolean);

  const counts = new Map<string, { display: string; count: number }>();

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower.length < 3 || STOPWORDS.has(lower) || /^\d+$/.test(lower)) continue;

    const looksTechnical =
      /[A-Z]{2,}/.test(token) ||
      /[.#+/]/.test(token) ||
      /^[A-Z][a-z]+[A-Z]/.test(token);

    if (!looksTechnical) continue;

    const existing = counts.get(lower);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(lower, { display: token, count: 1 });
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .map((item) => item.display)
    .slice(0, 12);
}

function inferBenchmarkSkills(targetRole: string): string[] {
  const lower = targetRole.toLowerCase();
  if (/data|analyst|analytics|ml|scientist|bi\b/.test(lower)) {
    return ROLE_DEFAULT_SKILLS.data;
  }
  if (/backend|platform|infra|cloud|devops|api|node|python|java/.test(lower)) {
    return ROLE_DEFAULT_SKILLS.backend;
  }
  if (/product|pm|manager|designer|ux/.test(lower)) {
    return ROLE_DEFAULT_SKILLS.product;
  }
  return ROLE_DEFAULT_SKILLS.frontend;
}

function getResumeBullets(resumeText: string): string[] {
  return resumeText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^([-*•▪◦]|\d+\.)\s+/.test(line))
    .map((line) => line.replace(/^([-*•▪◦]|\d+\.)\s+/, '').trim())
    .filter((line) => line.length > 15);
}

function findWeakBullet(bullets: string[]): string | null {
  const weak = bullets.find((b) =>
    /^(responsible for|worked on|helped|assisted|participated|tasked with|handled)/i.test(b)
  );
  if (weak) return weak;
  const unquantified = bullets.find((b) => !/(\d+%|\$\d+|\d+x|\d+\+)/i.test(b));
  return unquantified ?? bullets[0] ?? null;
}

function buildLocalSectionFeedback(
  resumeText: string,
  diagnostics: DocumentDiagnostics,
  missingKeywords: MissingKeyword[],
  targetRole: string
): SectionFeedbackItem[] {
  const bullets = getResumeBullets(resumeText);
  const lines = resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
  const weakBullet = findWeakBullet(bullets);
  const secondBullet = bullets.find((b) => b !== weakBullet) ?? null;

  const summaryIndex = lines.findIndex((l) => /^(summary|profile|objective|about)\b/i.test(l));
  const summaryLine =
    summaryIndex >= 0 && lines[summaryIndex + 1]
      ? lines.slice(summaryIndex + 1, summaryIndex + 3).join(' ')
      : '';

  const topMissing = missingKeywords.slice(0, 3).map((m) => m.keyword);
  const roleLabel = targetRole.trim() || 'Target Engineering Role';

  const summaryWorksWell: string[] = [];
  if (summaryIndex >= 0) {
    summaryWorksWell.push('Includes an explicit Summary header that ATS parsers index cleanly.');
  }
  if (diagnostics.hasLinks && diagnostics.hasEmail) {
    summaryWorksWell.push('Contact block includes verifiable email and profile links.');
  }
  if (summaryWorksWell.length === 0) {
    summaryWorksWell.push('Resume opens cleanly with candidate identification at the top.');
  }

  const summaryRewrites: BulletRewrite[] = [
    {
      before:
        summaryLine ||
        'No dedicated professional summary detected at the top of the resume.',
      after: `${roleLabel} with proven experience delivering scalable applications${
        topMissing.length ? ` using ${topMissing.slice(0, 2).join(' and ')}` : ''
      }, driving measurable improvements in product performance, reliability, and user adoption.`,
      rationale:
        'Anchors the top third of the resume around your target title and core stack within the first 6 seconds of recruiter review.',
    },
  ];

  const expWorksWell: string[] = [];
  if (diagnostics.quantifiedMetricCount >= 2) {
    expWorksWell.push(
      `Contains ${diagnostics.quantifiedMetricCount} quantified metrics (${diagnostics.detectedMetrics
        .slice(0, 3)
        .join(', ')}), proving concrete business outcomes.`
    );
  }
  if (diagnostics.actionVerbCount >= 4) {
    expWorksWell.push(
      `Uses strong action verbs (${diagnostics.detectedActionVerbs.slice(0, 4).join(', ')}).`
    );
  }
  if (expWorksWell.length === 0) {
    expWorksWell.push('Lists chronological work history in bulleted format.');
  }

  const expRewrites: BulletRewrite[] = [];
  if (weakBullet) {
    const cleaned = weakBullet.replace(/^(responsible for|worked on|helped with|assisted in)\s+/i, '');
    const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    expRewrites.push({
      before: weakBullet,
      after: `Spearheaded ${capitalized.charAt(0).toLowerCase() + capitalized.slice(1)}${
        topMissing[0] ? ` leveraging ${topMissing[0]}` : ''
      }, reducing turnaround time by [25%] and improving cross-team delivery velocity.`,
      rationale:
        'Replaces passive phrasing with an ownership verb, integrates target tooling, and attaches a measurable outcome.',
    });
  }
  if (secondBullet && !/(\d+%|\$\d+|\d+x)/i.test(secondBullet)) {
    expRewrites.push({
      before: secondBullet,
      after: `${secondBullet.replace(/\.$/, '')}, achieving [99.9%] reliability and serving [10K+] active users.`,
      rationale:
        'Adds scale and reliability benchmarks so recruiters can gauge production scope immediately.',
    });
  }
  if (expRewrites.length === 0) {
    expRewrites.push({
      before: 'Experience bullets lack consistent quantified metrics.',
      after:
        'Architected core workflow improvements across [3] product modules, cutting page latency by [35%] and increasing task completion.',
      rationale:
        'Demonstrates Google XYZ formula: Accomplished [X] as measured by [Y] by doing [Z].',
    });
  }

  const skillsLine =
    lines.find((l) => /languages|frameworks|tools|skills:/i.test(l)) ||
    'Skills section detected in resume text.';
  const skillsWorksWell = [
    diagnostics.detectedSections.includes('Skills')
      ? 'Dedicated Skills section improves automated parser extraction.'
      : 'Technical terms appear across your resume text.',
  ];
  const skillsRewrites: BulletRewrite[] = [
    {
      before: skillsLine,
      after: `${skillsLine}${
        topMissing.length ? ` | Priority additions: ${topMissing.join(', ')}` : ''
      }`,
      rationale:
        'Groups core competencies cleanly and surfaces high-priority job description keywords without keyword stuffing.',
    },
  ];

  const eduWorksWell = [
    diagnostics.detectedSections.includes('Education')
      ? 'Education credentials are clearly identifiable for recruiter screening.'
      : 'Includes background context suitable for role qualification checks.',
  ];
  if (diagnostics.detectedSections.includes('Projects')) {
    eduWorksWell.push('Includes hands-on project proof alongside formal credentials.');
  }

  const eduRewrites: BulletRewrite[] = [
    {
      before:
        lines.find((l) => /b\.s\.|bachelor|master|university|project/i.test(l)) ||
        'Education or project entries lack technical stack and measurable outcome details.',
      after:
        'Built and shipped an end-to-end capstone/open-source project with automated test coverage ([90%+]) and documented architecture.',
      rationale:
        'Connects academic or side-project work directly to production engineering habits.',
    },
  ];

  const formattingScore = Math.min(
    96,
    55 +
      (diagnostics.detectedSections.length >= 3 ? 20 : diagnostics.detectedSections.length * 6) +
      (diagnostics.hasEmail ? 8 : 0) +
      (diagnostics.hasPhone ? 6 : 0) +
      (diagnostics.hasLinks ? 7 : 0)
  );

  const impactScore = Math.min(
    95,
    42 +
      Math.min(30, diagnostics.quantifiedMetricCount * 7) +
      Math.min(23, diagnostics.actionVerbCount * 3)
  );

  const clarityScore =
    diagnostics.wordCount >= 280 && diagnostics.wordCount <= 850
      ? Math.min(92, 74 + Math.min(18, diagnostics.bulletCount * 2))
      : diagnostics.wordCount < 280
        ? Math.max(45, 40 + Math.round(diagnostics.wordCount / 10))
        : 68;

  return [
    {
      id: 'summary',
      title: 'Summary',
      score: summaryIndex >= 0 ? Math.min(90, Math.round((formattingScore + clarityScore) / 2)) : 62,
      worksWell: summaryWorksWell,
      rewrites: summaryRewrites,
    },
    {
      id: 'experience',
      title: 'Work Experience',
      score: impactScore,
      worksWell: expWorksWell,
      rewrites: expRewrites,
    },
    {
      id: 'skills',
      title: 'Skills',
      score: Math.max(55, 92 - missingKeywords.length * 5),
      worksWell: skillsWorksWell,
      rewrites: skillsRewrites,
    },
    {
      id: 'education',
      title: 'Education & Projects',
      score: diagnostics.detectedSections.includes('Education') ? 84 : 68,
      worksWell: eduWorksWell,
      rewrites: eduRewrites,
    },
  ];
}

export function analyzeResumeLocally(
  resumeText: string,
  jobDescription: string,
  targetRole: string
): ResumeAnalysisResult {
  const diagnostics = extractDocumentDiagnostics(resumeText);
  const resumeLower = resumeText.toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  const targetSkills = new Map<string, { label: string; aliases: string[]; sectionHint: string }>();

  if (jdLower.trim().length > 20) {
    for (const skill of CURATED_SKILLS) {
      if (skill.aliases.some((alias) => containsTerm(jdLower, alias))) {
        targetSkills.set(skill.label, skill);
      }
    }
    for (const custom of extractCustomJdKeywords(jobDescription)) {
      const alreadyCovered = Array.from(targetSkills.values()).some((s) =>
        s.aliases.some((a) => a.toLowerCase() === custom.toLowerCase())
      );
      if (!alreadyCovered) {
        targetSkills.set(custom, {
          label: custom,
          aliases: [custom.toLowerCase()],
          sectionHint: 'Skills & Work Experience',
        });
      }
    }
  } else {
    const inferred = inferBenchmarkSkills(targetRole);
    for (const label of inferred) {
      const found = CURATED_SKILLS.find((s) => s.label === label);
      if (found) targetSkills.set(found.label, found);
    }
  }

  // Also credit resume skills from curated dictionary if JD had very few explicit tokens
  if (targetSkills.size < 4) {
    for (const label of inferBenchmarkSkills(targetRole)) {
      const found = CURATED_SKILLS.find((s) => s.label === label);
      if (found && !targetSkills.has(found.label)) {
        targetSkills.set(found.label, found);
      }
    }
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: MissingKeyword[] = [];

  for (const skill of targetSkills.values()) {
    const isMatched = skill.aliases.some((alias) => containsTerm(resumeLower, alias));
    if (isMatched) {
      matchedKeywords.push(skill.label);
    } else {
      missingKeywords.push({
        keyword: skill.label,
        sectionHint: skill.sectionHint,
        reason: `Highlighted in target requirements for ${targetRole.trim() || 'this role'} but not detected in your resume text.`,
      });
    }
  }

  // Add bonus matched curated skills found in resume even if not in minimal JD
  if (jdLower.trim().length <= 20) {
    for (const skill of CURATED_SKILLS) {
      if (
        !matchedKeywords.includes(skill.label) &&
        skill.aliases.some((alias) => containsTerm(resumeLower, alias))
      ) {
        matchedKeywords.push(skill.label);
      }
    }
  }

  const totalTargetCount = matchedKeywords.length + missingKeywords.length;
  const keywordMatchRatio =
    totalTargetCount > 0 ? matchedKeywords.length / totalTargetCount : 0.65;

  const formatting = Math.min(
    96,
    Math.max(
      45,
      48 +
        diagnostics.detectedSections.length * 8 +
        (diagnostics.hasEmail ? 8 : 0) +
        (diagnostics.hasPhone ? 5 : 0) +
        (diagnostics.hasLinks ? 7 : 0) +
        (diagnostics.bulletCount >= 4 ? 8 : diagnostics.bulletCount * 2)
    )
  );

  const keywords = Math.min(96, Math.max(35, Math.round(32 + keywordMatchRatio * 64)));

  const impact = Math.min(
    96,
    Math.max(
      38,
      36 +
        Math.min(34, diagnostics.quantifiedMetricCount * 8) +
        Math.min(26, diagnostics.actionVerbCount * 3)
    )
  );

  let clarity = 78;
  if (diagnostics.wordCount < 180) {
    clarity = 52;
  } else if (diagnostics.wordCount < 300) {
    clarity = 68;
  } else if (diagnostics.wordCount <= 850) {
    clarity = Math.min(94, 76 + Math.min(18, diagnostics.bulletCount * 2));
  } else if (diagnostics.wordCount <= 1150) {
    clarity = 74;
  } else {
    clarity = 60;
  }

  const overallScore = Math.round(
    formatting * 0.25 + keywords * 0.35 + impact * 0.25 + clarity * 0.15
  );

  const readinessLabel: ResumeAnalysisResult['readinessLabel'] =
    overallScore >= 80
      ? 'Strong Match'
      : overallScore >= 65
        ? 'Good Foundation'
        : overallScore >= 45
          ? 'Needs Optimization'
          : 'Significant Gaps';

  const topMissingNames = missingKeywords.slice(0, 3).map((m) => m.keyword);
  const summary =
    `Your resume demonstrates ${
      diagnostics.quantifiedMetricCount >= 2
        ? `${diagnostics.quantifiedMetricCount} quantified impact metrics`
        : 'a structured baseline'
    } and matches ${matchedKeywords.length} key capabilities (${diagnostics.wordCount} words across ${
      diagnostics.detectedSections.length || 1
    } detected sections). ` +
    (topMissingNames.length > 0
      ? `Adding explicit evidence for ${topMissingNames.join(', ')} and tightening passive bullets will materially lift your ATS ranking.`
      : `Expanding measurable outcomes in your recent experience bullets will further strengthen recruiter conversion.`);

  const sectionFeedback = buildLocalSectionFeedback(
    resumeText,
    diagnostics,
    missingKeywords,
    targetRole
  );

  return {
    overallScore,
    readinessLabel,
    summary,
    subScores: {
      formatting,
      keywords,
      impact,
      clarity,
    },
    matchedKeywords: matchedKeywords.slice(0, 18),
    missingKeywords: missingKeywords.slice(0, 12),
    sectionFeedback,
    diagnostics,
    source: 'local',
    targetRoleUsed: targetRole.trim() || undefined,
    analyzedAt: new Date().toISOString(),
  };
}

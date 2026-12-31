import type { JobSource, JobTrack, WorkMode } from '../types';
import { GOOGLE_LOCATIONS } from '../types';

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

const EXCLUDED_TITLE_RE =
  /\b(account executive|sales development|sdr\b|bdr\b|counsel|attorney|paralegal|registered nurse|physician|dentist)\b/i;

const HR_TITLE_RE =
  /\b(hr\b|hris|human resources|people operations|people ops|people partner|people business partner|people services|talent acquisition|recruiter|recruiting|staffing|onboarding|benefits|total rewards|compensation|employee relations|workforce|hr compliance|people compliance|learning & development|learning coordinator)\b/i;

const DESIGN_TITLE_RE =
  /\b(product designer|ux designer|ui\/ux|interaction designer|design systems|visual designer|experience designer|ux researcher|ux design|design lead|staff designer|principal designer)\b/i;

const ENG_TITLE_RE =
  /\b(software engineer|frontend engineer|backend engineer|full[- ]?stack|staff engineer|principal engineer|machine learning engineer|ml engineer|data engineer|devops|site reliability|sre\b|security engineer|ios engineer|android engineer|systems engineer|platform engineer|swe\b|developer)\b/i;

const PM_TITLE_RE =
  /\b(project manager|product manager|program manager|project coordinator|product operations|program operations|operations manager|delivery manager|implementation manager|change management|scrum master)\b/i;

/**
 * Classifies a Google job title into one of the four tracks (`hr`, `pm`, `eng`, `design`),
 * or returns null if outside supported fields.
 */
export function classifyJobTrack(title: string, extraContext = ''): JobTrack | null {
  const t = (title || '').trim();
  if (!t || EXCLUDED_TITLE_RE.test(t)) return null;

  if (HR_TITLE_RE.test(t)) return 'hr';
  if (DESIGN_TITLE_RE.test(t)) return 'design';
  if (ENG_TITLE_RE.test(t)) return 'eng';
  if (PM_TITLE_RE.test(t)) return 'pm';

  if (/\b(coordinator|specialist|compliance|analyst|architect)\b/i.test(t) && extraContext) {
    if (HR_TITLE_RE.test(extraContext)) return 'hr';
    if (DESIGN_TITLE_RE.test(extraContext)) return 'design';
    if (ENG_TITLE_RE.test(extraContext)) return 'eng';
    if (PM_TITLE_RE.test(extraContext)) return 'pm';
  }
  return null;
}

export function detectWorkMode(text: string): WorkMode {
  const lower = (text || '').toLowerCase();
  if (/\bremote\b|\bremote eligible\b|\bwork from home\b|\banywhere\b/.test(lower)) {
    return 'Remote';
  }
  if (/\bhybrid\b|\bin-?office\s+\d+\s*days|\b2-3 days|\b3 days\/week/.test(lower)) {
    return 'Hybrid';
  }
  if (/\bon-?site\b|\bin-?person\b|\bin-?office\b/.test(lower)) {
    return 'On-site';
  }
  return 'Hybrid';
}

export function extractSalaryRange(text: string): string {
  const src = (text || '').replace(/\u00a0/g, ' ');
  const fullMatch = src.match(
    /\$\s*(\d{2,3},\d{3})(?:\.\d{2})?\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3},\d{3})(?:\.\d{2})?/i
  );
  if (fullMatch) {
    return `$${fullMatch[1]}–$${fullMatch[2]}`;
  }

  const kMatch = src.match(/\$\s*(\d{2,3})\s*k\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3})\s*k/i);
  if (kMatch) {
    return `$${kMatch[1]},000–$${kMatch[2]},000`;
  }

  const hrMatch = src.match(
    /\$\s*(\d{2,3}(?:\.\d{2})?)\s*(?:\/hr|\/hour|per hour)?\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3}(?:\.\d{2})?)\s*(?:\/hr|\/hour|per hour)/i
  );
  if (hrMatch) {
    return `$${hrMatch[1]}–$${hrMatch[2]}/hr`;
  }

  return 'See posting';
}

export function extractKeywordsFromJob(title: string, text: string, track: JobTrack): string[] {
  const candidates = [
    'People Operations',
    'HRIS',
    'I-9',
    'E-Verify',
    'onboarding',
    'compliance',
    'benefits',
    'recruiting',
    'staffing',
    'employee experience',
    'project management',
    'program management',
    'product operations',
    'change management',
    'stakeholders',
    'operations',
    'QA',
    'OKRs',
    'analytics',
    'launch readiness',
    'Cross-functional',
    'TypeScript',
    'React',
    'Python',
    'Go',
    'Distributed Systems',
    'API Design',
    'Kubernetes',
    'Figma',
    'Design Systems',
    'Prototyping',
    'Accessibility',
    'WCAG',
    'User Research',
  ];
  const blob = `${title} ${text}`.toLowerCase();
  const found = candidates.filter((kw) => blob.includes(kw.toLowerCase()));
  if (found.length >= 3) return found.slice(0, 5);
  const defaults: Record<JobTrack, string[]> = {
    hr: ['People Operations', 'Compliance', 'Onboarding', 'HRIS'],
    pm: ['Program Management', 'Operations', 'Cross-functional', 'Stakeholders'],
    eng: ['TypeScript', 'Distributed Systems', 'API Design', 'Testing'],
    design: ['Interaction Design', 'Design Systems', 'Figma', 'Accessibility'],
  };
  return Array.from(new Set([...found, ...defaults[track]])).slice(0, 5);
}

export interface ParsedGoogleJob {
  title: string;
  company: string;
  track: JobTrack;
  neighborhood: string;
  workMode: WorkMode;
  source: JobSource;
  salaryRange: string;
  applyUrl: string;
  summary: string;
  description: string[];
  requirements: string[];
}

/**
 * Parses copied Google Careers or LinkedIn job text into structured Google HR/PM listing fields.
 */
export function parseLinkedInJobPaste(rawText: string): ParsedGoogleJob {
  const cleaned = (rawText || '').replace(/\r/g, '').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const urlMatch = cleaned.match(/https?:\/\/[^\s)>"']+/i);
  const applyUrl = urlMatch ? urlMatch[0].replace(/[.,;]+$/, '') : '';
  const source: JobSource = /google\.com\/about\/careers|careers\.google/i.test(applyUrl)
    ? 'Google Careers'
    : /linkedin\.com/i.test(applyUrl)
      ? 'LinkedIn'
      : 'Google Careers';

  const contentLines = lines.filter(
    (l) =>
      !/^https?:\/\//i.test(l) &&
      !/^(save|apply|easy apply|share|show more|about the job|posted|reposted|\d+\s+applicants)/i.test(
        l
      ) &&
      l.length >= 2 &&
      l.length <= 120
  );

  let title = '';
  const firstLine = contentLines[0] || '';
  const atMatch = firstLine.match(/^(.{3,90}?)\s+(?:at|@)\s+(.{2,60})$/i);
  if (atMatch) {
    title = atMatch[1].trim();
  } else {
    title = firstLine;
  }

  const workMode = detectWorkMode(cleaned);
  const lower = cleaned.toLowerCase();
  let neighborhood =
    workMode === 'Remote'
      ? 'Remote (US / Anywhere)'
      : 'Google NYC · Chelsea (111 8th Ave)';

  if (workMode !== 'Remote') {
    const matchedLoc = GOOGLE_LOCATIONS.find(
      (loc) =>
        (loc.name.toLowerCase().includes('pier 57') && lower.includes('pier 57')) ||
        (loc.name.toLowerCase().includes('st. john') && lower.includes("st. john")) ||
        (loc.name.toLowerCase().includes('85 10th') && lower.includes('85 10th'))
    );
    if (matchedLoc) neighborhood = matchedLoc.name;
  }

  const salaryRange = extractSalaryRange(cleaned);
  const detectedTrack = classifyJobTrack(title, cleaned) || 'pm';

  const bulletLines = lines
    .filter((l) => /^[•\-*·▪]\s+/.test(l))
    .map((l) => l.replace(/^[•\-*·▪]\s+/, '').trim())
    .filter((l) => l.length >= 16 && l.length <= 240);

  const proseLines = lines.filter(
    (l) =>
      l !== title &&
      !/^google$/i.test(l) &&
      !/^https?:\/\//i.test(l) &&
      !/^[•\-*·▪]\s+/.test(l) &&
      l.length >= 45
  );

  const summary =
    (proseLines[0] || `${title || 'Google HR / PM role'} at Google (${neighborhood}).`).slice(
      0,
      200
    );

  return {
    title,
    company: 'Google',
    track: detectedTrack,
    neighborhood,
    workMode,
    source,
    salaryRange: salaryRange === 'See posting' ? '' : salaryRange,
    applyUrl,
    summary,
    description: proseLines.slice(0, 3),
    requirements: bulletLines.slice(0, 6),
  };
}

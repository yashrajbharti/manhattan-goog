import type {
  ResumeActivity,
  ResumeData,
  ResumeEducation,
  ResumeExperience,
  ResumeLanguage,
  ResumeLink,
  ResumeSkillGroup,
} from '../types';

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_PDF_PAGES = 80;
const MAX_EXTRACTED_TEXT_LENGTH = 200_000;
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export type ResumeImportErrorCode = 'unsupported' | 'tooLarge' | 'noText';

export class ResumeImportError extends Error {
  constructor(readonly code: ResumeImportErrorCode) {
    super(code);
    this.name = 'ResumeImportError';
  }
}

type SectionName =
  | 'about'
  | 'summary'
  | 'skills'
  | 'experience'
  | 'education'
  | 'languages'
  | 'extracurricular';

const SECTION_ALIASES: Record<SectionName, string[]> = {
  about: ['profile', 'about', 'about me', 'professional profile', 'про себе', 'профіль'],
  summary: [
    'summary',
    'professional summary',
    'career summary',
    'career highlights',
    'objective',
    'професійне резюме',
    'коротко про себе',
  ],
  skills: [
    'skills',
    'key skills',
    'core skills',
    'technical skills',
    'core competencies',
    'skills and competencies',
    'areas of expertise',
    'skills and tools',
    'навички',
    'ключові навички',
    'компетенції',
  ],
  experience: [
    'experience',
    'work experience',
    'professional experience',
    'employment history',
    'work history',
    'professional background',
    'досвід роботи',
    'професійний досвід',
  ],
  education: [
    'education',
    'education and training',
    'academic background',
    'освіта',
  ],
  languages: ['language', 'languages', 'мови', 'володіння мовами'],
  extracurricular: [
    'extracurricular',
    'extracurricular activities',
    'activities',
    'volunteer',
    'volunteer experience',
    'volunteering',
    'leadership',
    'community involvement',
    'community service',
    'volunteer and community involvement',
  ],
};
const IGNORED_SECTION_ALIASES = [
  'projects',
  'selected projects',
  'project experience',
  'extracurricular and recognition',
  'awards',
  'honors',
  'recognition',
  'certifications',
  'certificates',
  'publications',
  'interests',
  'references',
  'professional development',
  'training',
  'licenses',
  'patents',
];

const MONTH =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_TOKEN =
  `(?:(?:${MONTH}\\.?\\s+)?(?:19|20)\\d{2}|(?:0?[1-9]|1[0-2])[/.-](?:19|20)\\d{2}|present|current|now)`;
const DATE_RANGE =
  new RegExp(`\\b${DATE_TOKEN}\\s*(?:[-–—]|to)\\s*${DATE_TOKEN}\\b`, 'i');
const YEAR = /\b(?:19|20)\d{2}\b/;
const DEGREE =
  /\b(?:bachelor(?:'s)?|master(?:'s)?|associate(?:'s)?|doctorate|ph\.?\s*d\.?|mba|b\.?\s*s\.?|b\.?\s*a\.?|m\.?\s*s\.?|m\.?\s*a\.?|bsc|msc|бакалавр|магістр|доктор)\b/i;

function normalizeSectionHeading(line: string): string {
  return line
    .replace(/[:：]\s*$/, '')
    .replace(/[&+]/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
}

function sectionForHeading(line: string): SectionName | undefined {
  const normalized = normalizeSectionHeading(line);
  return (Object.entries(SECTION_ALIASES) as Array<[SectionName, string[]]>).find(
    ([, aliases]) => aliases.includes(normalized)
  )?.[0];
}

function isKnownIgnoredSectionHeading(line: string): boolean {
  return IGNORED_SECTION_ALIASES.includes(normalizeSectionHeading(line));
}

function looksLikeUnmappedSectionHeading(line: string): boolean {
  const letters = line.replace(/[^\p{L}]/gu, '');
  return (
    letters.length >= 3 &&
    letters.length <= 36 &&
    line === line.toLocaleUpperCase() &&
    line.trim().split(/\s+/).length <= 6 &&
    !/[.!?]/.test(line)
  );
}

function cleanLines(text: string): string[] {
  const normalized = text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')
    .replace(/[▪●◦‣]/g, '•');
  return normalized.split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim());
}

function extractSections(text: string): {
  header: string[];
  sections: Partial<Record<SectionName, string[]>>;
} {
  const header: string[] = [];
  const sections: Partial<Record<SectionName, string[]>> = {};
  let current: SectionName | undefined;
  let ignoringSection = false;

  for (const line of cleanLines(text)) {
    const heading = sectionForHeading(line);
    if (heading) {
      current = heading;
      ignoringSection = false;
      sections[current] ??= [];
      continue;
    }
    if (isKnownIgnoredSectionHeading(line) || (current && looksLikeUnmappedSectionHeading(line))) {
      current = undefined;
      ignoringSection = true;
      continue;
    }
    if (ignoringSection) continue;
    if (current) sections[current]!.push(line);
    else header.push(line);
  }

  return { header, sections };
}

function cleanContactLine(line: string): string {
  return line
    .replace(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s|,]+/gi, '')
    .replace(/(?:www\.)?linkedin\.com\/in\/[^\s|,]+/gi, '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/\+?\d[\d().\s-]{7,}\d/g, '')
    .replace(/\s*[|•,]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanLocationLine(line: string): string {
  return line
    .replace(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s|,]+/gi, '')
    .replace(/(?:www\.)?linkedin\.com\/in\/[^\s|,]+/gi, '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/\+?\d[\d().\s-]{7,}\d/g, '')
    .replace(/\s*[|•]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyName(line: string): boolean {
  const candidate = cleanContactLine(line.split(/\s+\|\s+/)[0]).replace(/^[,;:\s]+|[,;:\s]+$/g, '');
  const words = candidate.split(/\s+/);
  if (
    candidate.length < 4 ||
    candidate.length > 70 ||
    words.length < 2 ||
    words.length > 5 ||
    /\d|@|linkedin|resume|curriculum vitae|professional summary/i.test(candidate)
  ) {
    return false;
  }
  return words.every((word) => /^[\p{L}][\p{L}'’.-]*$/u.test(word));
}

function isLikelySocialLinksLine(line: string): boolean {
  const services =
    /\b(?:linkedin|github|gitlab|portfolio|behance|dribbble|website|google scholar|medium|stackoverflow)\b/i;
  if (!services.test(line)) return false;

  const remainder = line
    .replace(/https?:\/\/\S+|www\.\S+/gi, '')
    .replace(/\b(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s|,]*)?/gi, '')
    .replace(
      /\b(?:linkedin|github|gitlab|portfolio|behance|dribbble|website|google scholar|medium|stackoverflow)(?:\.com)?\b/gi,
      ''
    )
    .replace(/\b(?:in|com)\b/gi, '')
    .replace(/[|•,/:()[\]\s-]/g, '');
  return !remainder;
}

function isLikelyLocationLine(line: string): boolean {
  const cleaned = cleanLocationLine(line);
  return (
    cleaned.length <= 70 &&
    cleaned.includes(',') &&
    cleaned.split(',').length <= 3 &&
    !isLikelySocialLinksLine(line) &&
    !/\b(?:manager|engineer|specialist|analyst|director|designer|coordinator|consultant|lead|developer|recruiter|assistant|intern|administrator|officer|mentor|advisor|teacher|architect|researcher|scientist|summary|experience|education|skills)\b/i.test(
      cleaned
    )
  );
}

function parseResumeLinks(text: string): ResumeLink[] {
  const withoutEmails = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '');
  const candidates =
    /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[\w-]+\.)+[a-z]{2,24}(?:\/[^\s<>"']*)?/gi;
  const links: ResumeLink[] = [];
  const seen = new Set<string>();

  for (const match of withoutEmails.matchAll(candidates)) {
    const rawUrl = match[0].replace(/[)\].,;:!?]+$/g, '');
    if (/\.(?:pdf|docx?|txt|png|jpe?g|svg)$/i.test(rawUrl)) continue;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl.replace(/^www\./i, 'www.')}`;

    let url: URL;
    try {
      url = new URL(normalizedUrl);
    } catch {
      continue;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;

    const key = url.href.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const lineStart = withoutEmails.lastIndexOf('\n', match.index) + 1;
    const prefix = withoutEmails.slice(lineStart, match.index);
    const candidateLabel = prefix.split(/[|•,]/).at(-1)?.trim().replace(/:$/, '').trim();
    const host = url.hostname.replace(/^www\./i, '');
    const knownLabel =
      /(^|\.)linkedin\.com$/i.test(host)
        ? 'LinkedIn'
        : /(^|\.)github\.com$/i.test(host)
          ? 'GitHub'
          : /(^|\.)behance\.net$/i.test(host)
            ? 'Behance'
            : /(^|\.)dribbble\.com$/i.test(host)
              ? 'Dribbble'
              : /(^|\.)github\.io$/i.test(host) || /portfolio/i.test(url.pathname)
                ? 'Portfolio'
              : host;

    links.push({
      id: `import-link-${links.length + 1}`,
      label:
        candidateLabel &&
        /^(?:portfolio|personal site|linkedin|github|gitlab|behance|dribbble|google scholar|medium|stackoverflow|website)$/i.test(
          candidateLabel
        )
          ? candidateLabel
          : knownLabel,
      url: url.href,
    });
  }

  return links;
}

function collectItems(lines: string[]): string[] {
  const items: string[] = [];
  let current = '';
  const flush = () => {
    if (current.trim()) items.push(current.trim());
    current = '';
  };

  for (const line of lines) {
    if (!line) {
      flush();
      continue;
    }
    const content = line.replace(/^(?:[•*-]|\d+[.)])\s*/, '').trim();
    const isBullet = content !== line || /^[•*-]\s*/.test(line);
    if (isBullet) {
      flush();
      current = content;
    } else if (current) {
      current += ` ${content}`;
    } else {
      current = content;
    }
  }
  flush();
  return items;
}

function parseSkills(lines: string[]): ResumeSkillGroup[] {
  const groups: ResumeSkillGroup[] = [];
  for (const item of collectItems(lines)) {
    const colon = item.indexOf(':');
    if (colon > 0 && colon < 42) {
      groups.push({
        id: `import-skill-${groups.length + 1}`,
        label: item.slice(0, colon).trim(),
        items: item.slice(colon + 1).trim(),
      });
    } else {
      const tokens = item
        .split(/[,;|•·]/)
        .map((token) => token.trim())
        .filter(Boolean);
      if (tokens.length) {
        groups.push({
          id: `import-skill-${groups.length + 1}`,
          label: 'Core Skills',
          items: tokens.join(', '),
        });
      }
    }
  }
  return groups;
}

function looksLikeRoleHeader(line: string): boolean {
  return (
    /\s(?:\||@| at |—|–)\s/i.test(line) ||
    /\b(?:inc\.?|llc|ltd\.?|corp\.?|company|university|hospital|agency|group|technologies|solutions)\b/i.test(
      line
    ) ||
    /\b(?:manager|engineer|specialist|analyst|director|designer|coordinator|consultant|lead|developer|recruiter|assistant|intern|administrator|officer|mentor|advisor|teacher|architect|researcher|scientist)\b/i.test(
      line
    )
  );
}

function looksLikeOrganizationHeader(line: string): boolean {
  const words = line.trim().split(/\s+/);
  return (
    line.length <= 60 &&
    words.length > 0 &&
    words.length <= 6 &&
    !/[.!?;]/.test(line) &&
    words.every((word) => /^[\p{Lu}\d]/u.test(word) || /^(?:of|and|the|for)$/i.test(word))
  );
}

function looksLikeExperienceNarrative(line: string): boolean {
  return line.length > 85 || (line.length > 55 && /[.!?]\s*$/.test(line));
}

function splitRoleAndCompany(header: string[]): { role: string; company: string } {
  const line = header.join(' ').replace(/\s+/g, ' ').trim();
  const rolePattern =
    /\b(?:manager|engineer|specialist|analyst|director|designer|coordinator|consultant|lead|developer|recruiter|assistant|intern|administrator|officer|mentor|advisor|teacher|architect|researcher|scientist)\b/i;
  const atMatch = line.match(/^(.+?)\s+at\s+(.+)$/i);
  if (atMatch) {
    const followingParts = atMatch[2].split(/\s+\|\s+|\s+[—–]\s+/).map((part) => part.trim());
    const finalPart = followingParts.at(-1) ?? '';
    if (followingParts.length > 1 && rolePattern.test(finalPart)) {
      return { role: finalPart, company: followingParts.slice(0, -1).join(' | ') };
    }
    return { role: atMatch[1].trim(), company: atMatch[2].trim() };
  }

  const pipeParts = line.split(/\s+\|\s+/).map((part) => part.trim()).filter(Boolean);
  if (pipeParts.length > 1) {
    const firstLooksLikeRole = rolePattern.test(pipeParts[0]);
    const lastLooksLikeRole = rolePattern.test(pipeParts.at(-1) ?? '');
    if (lastLooksLikeRole && !firstLooksLikeRole) {
      return { role: pipeParts.at(-1) ?? '', company: pipeParts.slice(0, -1).join(' | ') };
    }
  }

  const parts = line.split(/\s+(?:\||@|—|–)\s+/i).map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    const firstLooksLikeCompany =
      /\b(?:inc\.?|llc|ltd\.?|corp\.?|company|group|technologies|solutions)\b/i.test(parts[0]) ||
      (rolePattern.test(parts[1]) && !rolePattern.test(parts[0]));
    return firstLooksLikeCompany
      ? { role: parts.slice(1).join(' | '), company: parts[0] }
      : { role: parts[0], company: parts.slice(1).join(' | ') };
  }

  const nonEmpty = header.map((item) => item.trim()).filter(Boolean);
  if (nonEmpty.length > 1) {
    const firstLooksLikeRole = rolePattern.test(nonEmpty[0]);
    const lastLooksLikeRole = rolePattern.test(nonEmpty.at(-1) ?? '');
    if (lastLooksLikeRole && !firstLooksLikeRole) {
      return { role: nonEmpty.at(-1) ?? '', company: nonEmpty.slice(0, -1).join(' ') };
    }
    if (firstLooksLikeRole && !lastLooksLikeRole) {
      return { role: nonEmpty[0], company: nonEmpty.slice(1).join(' ') };
    }
    const firstLooksLikeCompany = /\b(?:inc\.?|llc|ltd\.?|corp\.?|company|group)\b/i.test(nonEmpty[0]);
    return firstLooksLikeCompany
      ? { role: nonEmpty.slice(1).join(' '), company: nonEmpty[0] }
      : { role: nonEmpty[0], company: nonEmpty.slice(1).join(' ') };
  }
  return { role: nonEmpty[0] ?? '', company: '' };
}

function parseExperience(lines: string[]): ResumeExperience[] {
  const entries: ResumeExperience[] = [];
  let pendingHeader: string[] = [];
  let pendingTrailingHeader: string[] = [];
  let current:
    | { header: string[]; dates: string; bullets: string[] }
    | undefined;

  const flush = () => {
    if (!current) return;
    const { role, company } = splitRoleAndCompany(current.header);
    if (role || company || current.bullets.length) {
      entries.push({
        id: `import-experience-${entries.length + 1}`,
        role,
        focus: '',
        company,
        dates: current.dates,
        bullets: current.bullets,
      });
    }
    current = undefined;
  };

  for (const line of lines) {
    if (!line) continue;
    const dateMatch = line.match(DATE_RANGE);
    if (dateMatch) {
      flush();
      pendingHeader.push(...pendingTrailingHeader);
      pendingTrailingHeader = [];
      const beforeDate = line.slice(0, dateMatch.index).trim().replace(/[|,–—-]\s*$/, '');
      const afterDate = line.slice((dateMatch.index ?? 0) + dateMatch[0].length).trim();
      current = {
        header: [...pendingHeader, beforeDate, afterDate].filter(Boolean),
        dates: dateMatch[0].trim(),
        bullets: [],
      };
      pendingHeader = [];
      continue;
    }

    const isBullet = /^(?:[•*-]|\d+[.)])\s*/.test(line);
    const content = line.replace(/^(?:[•*-]|\d+[.)])\s*/, '').trim();
    if (isBullet) {
      if (current) current.bullets.push(content);
      else pendingHeader.push(content);
    } else if (current && current.bullets.length === 0 && looksLikeExperienceNarrative(line)) {
      current.bullets.push(line);
    } else if (!current) {
      pendingHeader.push(line);
    } else if (current.bullets.length === 0) {
      current.header.push(line);
    } else if (line.length < 100 && looksLikeRoleHeader(line)) {
      const nextHeader = [...pendingTrailingHeader, line];
      flush();
      pendingHeader.push(...nextHeader);
      pendingTrailingHeader = [];
    } else if (looksLikeOrganizationHeader(line)) {
      if (pendingTrailingHeader.length) {
        const lastBullet = current.bullets.length - 1;
        current.bullets[lastBullet] = `${current.bullets[lastBullet]} ${pendingTrailingHeader.join(' ')}`.trim();
      }
      pendingTrailingHeader = [line];
    } else {
      const lastBullet = current.bullets.length - 1;
      current.bullets[lastBullet] =
        `${current.bullets[lastBullet]} ${[...pendingTrailingHeader, line].join(' ')}`.trim();
      pendingTrailingHeader = [];
    }
  }
  if (current && pendingTrailingHeader.length) {
    const lastBullet = current.bullets.length - 1;
    current.bullets[lastBullet] =
      `${current.bullets[lastBullet]} ${pendingTrailingHeader.join(' ')}`.trim();
    pendingTrailingHeader = [];
  }
  flush();

  if (entries.length === 0) {
    const blocks = collectItems(lines);
    for (const block of blocks) {
      const [firstLine, ...rest] = block.split(/(?<=\.)\s+/);
      entries.push({
        id: `import-experience-${entries.length + 1}`,
        role: firstLine.trim(),
        focus: '',
        company: '',
        dates: '',
        bullets: rest.map((item) => item.trim()).filter(Boolean),
      });
    }
  }

  return entries;
}

function parseEducation(lines: string[]): ResumeEducation[] {
  const entries: ResumeEducation[] = [];
  let pending: string[] = [];
  let current: string[] = [];

  const flush = () => {
    const entryLines = [...pending, ...current].filter(Boolean);
    pending = [];
    current = [];
    if (!entryLines.length) return;

    const text = entryLines.join(' ').trim();
    const yearMatch = text.match(YEAR);
    const degreeLine = entryLines.find((line) => DEGREE.test(line));
    if (!degreeLine) return;

    const parts = degreeLine
      .split(/\s+[|–—]\s+|[,;]\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    const degreePartIndex = parts.findIndex((part) => DEGREE.test(part));
    const degreePart = parts[degreePartIndex] ?? degreeLine;
    const degreeStart = degreePart.search(DEGREE);
    let degree = degreePart.slice(degreeStart);
    const institutionParts = entryLines.filter(
      (line) =>
        line !== degreeLine &&
        !DEGREE.test(line) &&
        !YEAR.test(line) &&
        !/^\s*(?:gpa|cgpa|grade|class of|expected|graduated|honors?|relevant coursework)\b/i.test(
          line
        )
    );

    const degreeInstitution = degree.match(/\s+(?:at|from)\s+(.+)$/i);
    if (degreeInstitution) {
      institutionParts.push(degreeInstitution[1]);
      degree = degree.slice(0, degreeInstitution.index).trim();
    }

    const prefix = degreePart.slice(0, degreeStart).trim();
    if (/\b(?:university|college|institute|school)\b/i.test(prefix)) {
      institutionParts.push(prefix);
    }
    institutionParts.push(
      ...parts.filter((_, index) => index !== degreePartIndex && !YEAR.test(parts[index]))
    );

    entries.push({
      id: `import-education-${entries.length + 1}`,
      degree: degree.replace(YEAR, '').replace(/[,|()]/g, ' ').trim() || text,
      institution: [...new Set(institutionParts.map((part) => part.replace(YEAR, '').trim()))]
        .filter(Boolean)
        .join(', '),
      year: yearMatch?.[0] ?? '',
    });
  };

  for (const line of lines) {
    if (!line) {
      if (current.length) flush();
      continue;
    }
    if (DEGREE.test(line)) {
      if (current.length) flush();
      else if (pending.length && entries.length > 0) flush();
      current.push(line);
    } else if (current.length) {
      current.push(line);
    } else {
      pending.push(line);
    }
  }
  flush();

  if (entries.length === 0) {
    for (const item of collectItems(lines)) {
      const year = item.match(YEAR)?.[0] ?? '';
      const parts = item.split(/\s+[|—–]\s+|,\s+(?=[A-Z])/);
      entries.push({
        id: `import-education-${entries.length + 1}`,
        degree: parts[0]?.replace(YEAR, '').trim() ?? item,
        institution: parts.slice(1).join(', ').replace(YEAR, '').trim(),
        year,
      });
    }
  }
  return entries;
}

function parseLanguages(lines: string[]): ResumeLanguage[] {
  const languageItems = lines
    .filter(Boolean)
    .flatMap((line) =>
      line.split(/[,;]|\s+(?=[\p{Lu}][\p{L}'’]*(?:\s*[-–—:]|\s*\())/u)
    )
    .map((item) => item.trim())
    .filter(Boolean);
  return languageItems.map((part, index) => {
    const match = part.match(/^(.+?)\s*(?:[-–—:]|\(([^)]+)\))\s*(.*)$/);
    return {
      id: `import-language-${index + 1}`,
      language: (match?.[1] ?? part).trim(),
      level: `${match?.[2] ?? ''} ${match?.[3] ?? ''}`.trim(),
    };
  });
}

export function parseResumeText(text: string): Partial<ResumeData> {
  const { header, sections } = extractSections(text);
  const allText = cleanLines(text).join('\n');
  const nonEmptyHeader = header.filter(Boolean);
  const topHeader =
    Object.keys(sections).length > 0 ? nonEmptyHeader : nonEmptyHeader.slice(0, 12);
  const result: Partial<ResumeData> = {};

  const nameLine = nonEmptyHeader.find(isLikelyName);
  if (nameLine) {
    result.fullName = cleanContactLine(nameLine.split(/\s+\|\s+/)[0]);
  }

  const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  if (email) result.email = email;

  const phone = allText.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/)?.[0];
  if (phone) result.phone = phone.trim();

  const headerText = topHeader.join('\n');
  const linkedin = headerText.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Z0-9_%.-]+\/?/i
  )?.[0];
  if (linkedin) {
    result.linkedinUrl = /^https?:\/\//i.test(linkedin) ? linkedin : `https://${linkedin}`;
  }

  const parsedLinks = parseResumeLinks(headerText);
  if (!result.linkedinUrl) {
    const linkedinLink = parsedLinks.find((link) =>
      /^https?:\/\/(?:www\.)?linkedin\.com\/in\//i.test(link.url)
    );
    if (linkedinLink) result.linkedinUrl = linkedinLink.url;
  }
  result.links = parsedLinks.filter((link) => link.url !== result.linkedinUrl);

  const locationLine = nonEmptyHeader.find((line) =>
    /\b(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b(?:\s+\d{5}(?:-\d{4})?)?\b/i.test(
      line
    ) ||
    /\b(?:united states|usa|canada|united kingdom|ukraine|australia|germany|france|india|poland|netherlands|ireland|spain|italy|singapore|japan|sweden|switzerland|new zealand)\b/i.test(
      line
    ) ||
    /^\s*(?:location|address|локація)\s*:/i.test(line)
  ) ?? nonEmptyHeader.find(isLikelyLocationLine);
  if (locationLine) {
    result.location = cleanLocationLine(
      locationLine.replace(/^\s*(?:location|address|локація)\s*:\s*/i, '')
    );
  }

  const workAuthLine = cleanLines(text).find((line) =>
    /\b(?:work authorization|authorized to work|eligible to work|visa sponsorship|work permit)\b/i.test(
      line
    )
  );
  if (workAuthLine) result.workAuth = workAuthLine.replace(/^[•*-]\s*/, '').trim();

  const nameLineIndex = nonEmptyHeader.findIndex(isLikelyName);
  const headline =
    nameLineIndex < 0
      ? undefined
      : nonEmptyHeader.find((line, index) => {
          const cleaned = cleanContactLine(line);
          return (
            cleaned &&
            index > nameLineIndex &&
            line !== locationLine &&
            !isLikelySocialLinksLine(line)
          );
        });
  if (headline) result.headline = cleanContactLine(headline);

  if (sections.about) {
    const about = collectItems(sections.about).join('\n\n');
    if (about) result.about = about;
  }

  if (sections.summary) {
    const summary = collectItems(sections.summary);
    if (summary.length) result.summary = summary;
  }
  if (sections.skills) {
    const skills = parseSkills(sections.skills);
    if (skills.length) result.skills = skills;
  }
  if (sections.experience) {
    const experience = parseExperience(sections.experience);
    if (experience.length) result.experience = experience;
  }
  if (sections.education) {
    const education = parseEducation(sections.education);
    if (education.length) result.education = education;
  }
  if (sections.languages) {
    const languages = parseLanguages(sections.languages);
    if (languages.length) result.languages = languages;
  }
  if (sections.extracurricular) {
    const activities = parseExperience(sections.extracurricular);
    if (activities.length) {
      result.extracurricular = activities.map((activity, index): ResumeActivity => ({
        id: `import-extracurricular-${index + 1}`,
        role: activity.role,
        organization: activity.company,
        dates: activity.dates,
        bullets: activity.bullets,
      }));
    }
  }

  return result;
}

type PdfTextItem =
  | { str: string; transform: Array<unknown> }
  | { type: string; id: string };

function pdfItemsToRows(
  items: PdfTextItem[]
): Array<{ y: number; text: string }> {
  const rows = new Map<number, Array<{ x: number; text: string }>>();
  for (const item of items) {
    if (!('str' in item) || !item.str.trim()) continue;
    const x = Number(item.transform?.[4] ?? 0);
    const y = Math.round(Number(item.transform?.[5] ?? 0) / 2) * 2;
    const row = rows.get(y) ?? [];
    row.push({ x, text: item.str.trim() });
    rows.set(y, row);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => b - a)
    .map(([y, row]) => ({
      y,
      text: row.sort((a, b) => a.x - b.x).map((item) => item.text).join(' '),
    }));
}

function pdfItemsToText(items: PdfTextItem[]): string {
  return pdfItemsToRows(items)
    .map((row) => row.text)
    .join('\n');
}

function appendDocxHeaderLinks(
  text: string,
  links: Array<{ label: string; url: string }>
): string {
  const lines = cleanLines(text);
  const firstSectionIndex = lines.findIndex(
    (line) => sectionForHeading(line) || isKnownIgnoredSectionHeading(line)
  );
  const headerLines = lines.slice(0, firstSectionIndex < 0 ? 12 : firstSectionIndex);
  const headerText = headerLines.join('\n').toLowerCase();
  const headerLinks = links.filter(
    (link) => link.label && headerText.includes(link.label.toLowerCase())
  );
  return headerLinks.length
    ? [...headerLinks.map(({ label, url }) => `${label}: ${url}`), text].join('\n\n')
    : text;
}

function isTopSectionAnnotation(
  annotation: { rect?: number[] },
  firstSectionY: number
): boolean {
  const rect = annotation.rect;
  if (!rect || rect.length !== 4) return false;
  const centerY = (rect[1] + rect[3]) / 2;
  return Number.isFinite(centerY) && centerY > firstSectionY;
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_FILE_SIZE) throw new ResumeImportError('tooLarge');
  const extension = file.name.split('.').pop()?.toLowerCase();

  let text: string;
  if (extension === 'pdf' || file.type === 'application/pdf') {
    const [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const pdf = await loadingTask.promise;
    try {
      if (pdf.numPages > MAX_PDF_PAGES) throw new ResumeImportError('tooLarge');
      const pages: string[] = [];
      const headerLinks: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const rows = pdfItemsToRows(content.items);
        pages.push(rows.map((row) => row.text).join('\n'));
        if (pageNumber === 1) {
          const firstSectionY =
            rows.find(
              (row) => sectionForHeading(row.text) || isKnownIgnoredSectionHeading(row.text)
            )?.y ??
            page.view[1] + (page.view[3] - page.view[1]) * 0.72;
          const annotations = await page.getAnnotations();
          for (const annotation of annotations) {
            if (annotation.url && isTopSectionAnnotation(annotation, firstSectionY)) {
              const url = String(annotation.url);
              if (/^https?:\/\//i.test(url)) headerLinks.push(url);
            }
          }
        }
      }
      text = [...headerLinks, pages.join('\n\n')].join('\n\n');
    } finally {
      await loadingTask.destroy();
    }
  } else if (extension === 'docx' || file.type === DOCX_MIME) {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const [result, html] = await Promise.all([
      mammoth.default.extractRawText({ arrayBuffer }),
      mammoth.default.convertToHtml({ arrayBuffer }),
    ]);
    const links = [...html.value.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi)]
      .map(([, href, label]) => {
        const textLabel = (label ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').trim();
        const url = (href ?? '').replace(/&amp;/g, '&').trim();
        return textLabel && url ? { label: textLabel, url } : undefined;
      })
      .filter((link): link is { label: string; url: string } => Boolean(link));
    text = appendDocxHeaderLinks(result.value, links);
  } else if (extension === 'txt' || file.type === 'text/plain') {
    text = await file.text();
  } else {
    throw new ResumeImportError('unsupported');
  }

  if (text.length > MAX_EXTRACTED_TEXT_LENGTH) throw new ResumeImportError('tooLarge');
  if (!text.trim()) throw new ResumeImportError('noText');
  return text;
}

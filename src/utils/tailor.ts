import type {
  AskQuestionItem,
  CoverLetterTemplate,
  CoverLetterTone,
  JobListing,
  LinkedInContact,
  QAItem,
  ResumeData,
  ResumeTailorStyle,
} from '../types';

const PLACEHOLDER_REGEX = /\[[^\]]+\]/g;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have',
  'across', 'into', 'our', 'are', 'you', 'all', 'plus', 'strong', 'work',
  'role', 'team', 'years', 'year', 'new', 'york', 'nyc', 'preferred',
  'experience', 'skills', 'ability', 'support', 'using', 'based', 'high', 'other',
]);

export function findPlaceholders(resume: ResumeData): string[] {
  const found = new Set<string>();
  const scan = (text: string) => {
    const matches = text.match(PLACEHOLDER_REGEX);
    if (!matches) return;
    for (const m of matches) {
      found.add(m.trim());
    }
  };

  scan(resume.headline);
  scan(resume.about);
  resume.summary.forEach(scan);
  resume.skills.forEach((s) => {
    scan(s.label);
    scan(s.items);
  });
  resume.experience.forEach((e) => {
    scan(e.role);
    scan(e.focus);
    scan(e.company);
    scan(e.dates);
    e.bullets.forEach(scan);
  });
  resume.education.forEach((ed) => {
    scan(ed.degree);
    scan(ed.institution);
    scan(ed.year);
  });
  resume.languages.forEach((l) => {
    scan(l.language);
    scan(l.level);
  });
  (resume.extracurricular ?? []).forEach((activity) => {
    scan(activity.role);
    scan(activity.organization);
    scan(activity.dates);
    activity.bullets.forEach(scan);
  });
  (resume.links ?? []).forEach((link) => {
    scan(link.label);
    scan(link.url);
  });

  return Array.from(found);
}

export function extractJobKeywords(job: JobListing): string[] {
  const set = new Set<string>();
  for (const kw of job.keywords) {
    const cleaned = kw.trim().toLowerCase();
    if (cleaned.length >= 2) set.add(cleaned);
  }
  const blob = [job.title, job.summary, ...job.requirements].join(' ').toLowerCase();
  const tokens = blob.match(/[a-z0-9][a-z0-9-]{2,}/g) ?? [];
  for (const tok of tokens) {
    if (!STOP_WORDS.has(tok) && !/^\d+$/.test(tok)) {
      set.add(tok);
    }
  }
  return Array.from(set);
}

export function scoreTextRelevance(text: string, keywords: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (!kw) continue;
    if (kw.includes(' ')) {
      if (lower.includes(kw)) score += 3;
    } else if (lower.includes(kw)) {
      score += 1;
    }
  }
  return score;
}

function scoreMetricImpact(text: string): number {
  let bonus = 0;
  if (/\d+\s*%/.test(text)) bonus += 4;
  if (/\d+\+/.test(text)) bonus += 3;
  if (/\bzero\b|\b100%\b|\b99%\b|\baudit|\breduced|\bcut|\bdelivered|\bsaved/i.test(text)) {
    bonus += 3;
  }
  if (/\b\d[\d,]*\b/.test(text)) bonus += 2;
  return bonus;
}

function stableSortByStyle(
  items: string[],
  keywords: string[],
  style: ResumeTailorStyle,
  exactJobKeywords: string[] = []
): string[] {
  return items
    .map((text, index) => {
      const rel = scoreTextRelevance(text, keywords);
      const exactBonus =
        style === 'keywords' ? scoreTextRelevance(text, exactJobKeywords) * 2 : 0;
      const impactBonus = style === 'impact' ? scoreMetricImpact(text) : 0;
      const conciseBonus = style === 'concise' && text.length <= 145 ? 1 : 0;
      return { text, index, score: rel + exactBonus + impactBonus + conciseBonus };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index))
    .map((item) => item.text);
}

export function cloneResume(resume: ResumeData): ResumeData {
  return {
    ...resume,
    summary: [...resume.summary],
    skills: resume.skills.map((s) => ({ ...s })),
    experience: resume.experience.map((e) => ({ ...e, bullets: [...e.bullets] })),
    education: resume.education.map((ed) => ({ ...ed })),
    languages: resume.languages.map((l) => ({ ...l })),
    extracurricular: (resume.extracurricular ?? []).map((activity) => ({
      ...activity,
      bullets: [...activity.bullets],
    })),
    links: (resume.links ?? []).map((link) => ({ ...link })),
  };
}

export function applyResumeStyleToBase(
  base: ResumeData,
  style: ResumeTailorStyle
): ResumeData {
  const next = cloneResume(base);
  const skillTokens = next.skills
    .flatMap((s) => s.items.split(/[,/]/))
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 3);

  next.summary = stableSortByStyle(next.summary, skillTokens, style, skillTokens);
  next.experience = next.experience.map((exp) => {
    const sorted = stableSortByStyle(exp.bullets, skillTokens, style, skillTokens);
    return {
      ...exp,
      bullets: style === 'concise' ? sorted.slice(0, 3) : sorted,
    };
  });
  if (style === 'concise' && next.summary.length > 3) {
    next.summary = next.summary.slice(0, 3);
  }
  return next;
}

export function tailorResumeForJob(
  base: ResumeData,
  job: JobListing,
  style: ResumeTailorStyle = 'balanced'
): ResumeData {
  const tailored = cloneResume(base);
  const keywords = extractJobKeywords(job);
  const exactKeywords = job.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean);

  const roleShort = job.title.split(',')[0].trim();
  const trackSuffixMap: Record<JobListing['track'], string> = {
    hr: 'People Operations, Onboarding & Compliance',
    pm: 'Cross-Functional Delivery, Operations & Compliance',
    eng: 'Full-Stack Web, Distributed Systems & Platform Reliability',
    design: 'Interaction Design, Design Systems & Accessible Workflows',
  };
  const trackSuffix = trackSuffixMap[job.track];

  const roleLower = roleShort.toLowerCase();
  const distinctKeywords = job.keywords
    .filter((k) => !roleLower.includes(k.trim().toLowerCase()))
    .slice(0, 2)
    .map((k) =>
      k
        .trim()
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length <= 5 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ')
    );
  const topExact = distinctKeywords.join(' · ');
  tailored.headline =
    style === 'keywords' && topExact
      ? `${roleShort} | ${topExact}`
      : `${roleShort} | ${trackSuffix}`;

  const sortedSummary = stableSortByStyle(tailored.summary, keywords, style, exactKeywords);
  tailored.summary = style === 'concise' ? sortedSummary.slice(0, 3) : sortedSummary;

  tailored.experience = tailored.experience.map((exp) => {
    const sorted = stableSortByStyle(exp.bullets, keywords, style, exactKeywords);
    return {
      ...exp,
      bullets: style === 'concise' ? sorted.slice(0, 3) : sorted,
    };
  });

  const matchedHighlights = job.keywords
    .filter((kw) => {
      const fullBase = [
        base.about,
        ...base.summary,
        ...base.skills.map((s) => s.items),
        ...base.experience.flatMap((e) => e.bullets),
      ]
        .join(' ')
        .toLowerCase();
      return fullBase.includes(kw.toLowerCase());
    })
    .slice(0, 3);

  const trimmedAbout = base.about.trim().replace(/\.$/, '');
  if (matchedHighlights.length >= 2) {
    tailored.about = `${trimmedAbout}. Focused on bringing hands-on strengths in ${matchedHighlights.join(', ')} to ${job.company}.`;
  } else {
    tailored.about = `${trimmedAbout}.`;
  }

  return tailored;
}

export function generateCoverLetter(
  base: ResumeData,
  job: JobListing,
  template: CoverLetterTemplate,
  options: { tone: CoverLetterTone; hiringManager?: string }
): string {
  const manager = options.hiringManager?.trim() || template.greetingDefault || 'Google Hiring Team';
  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const openingBase = (
    template.openingStyle ||
    'I am writing to express my interest in the {{role}} opportunity at {{company}}.'
  )
    .replace(/\{\{role\}\}/g, job.title)
    .replace(/\{\{company\}\}/g, job.company);

  const isAnastasiia = base.fullName.trim().toLowerCase() === 'anastasiia khalkovska';
  const latestExp = base.experience[0];
  const earlierExp = base.experience[base.experience.length - 1];
  const city = base.location?.trim() || 'New York, NY';

  let opening = openingBase;
  if (options.tone === 'warm') {
    opening = `I was excited to see the ${job.title} track at ${job.company} (${job.neighborhood}). ${openingBase}`;
  } else if (options.tone === 'executive') {
    opening = isAnastasiia
      ? `${openingBase} Combining U.S. HR compliance operations across 140+ staff with cross-functional project delivery for global enterprise clients, I am ready to contribute structured, people-first execution to ${job.company}.`
      : `${openingBase} Combining U.S. HR compliance operations with cross-functional project delivery, I am ready to contribute structured, people-first execution to ${job.company}.`;
  }

  const bodyByTrack: Record<JobListing['track'], string[]> = isAnastasiia
    ? {
        hr: [
          `At Astra True Care and Nurturing Angels, I owned day-to-day HR operations and compliance for 140+ employees—including HRIS records, I-9, W-4, E-Verify, background checks, benefits support, and certification tracking—with zero audit lapses and 99% on-time renewals. I also trained and onboarded 65+ new hires, cutting onboarding turnaround time by 28% while serving as a calm first point of contact for 45+ weekly inquiries.`,
          `Earlier, as a Project Manager at Morion, I coordinated 18 stakeholders to deliver 12 digital and publication projects on time. That mix of operational rigor, structured communication, and genuine care for people aligns directly with ${job.company}'s People Operations standards.`,
        ],
        pm: [
          `As a Project Manager at Morion, I delivered a medication-dosage calculator app end to end for Abbott, Servier, and Sandoz with a 6-person team—reaching 14,500+ professionals—and coordinated 18 stakeholders across 12 on-time projects. Those launches built strong habits in scoping, QA coordination, stakeholder alignment, and risk tracking.`,
          `In New York, I applied that same structured execution to high-compliance U.S. workforce operations at Astra True Care and Nurturing Angels, keeping 140+ staff 99% compliant with zero audit lapses and cutting onboarding turnaround time by 28%. I would love to bring that calm, cross-functional delivery discipline to ${job.company}.`,
        ],
        eng: [
          latestExp
            ? `Most recently as ${latestExp.role} at ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I built scalable, well-tested software systems and responsive web platforms.'}`
            : `Across my software engineering work, I designed reliable TypeScript, Python, and Go systems focused on low latency, automated testing, and clean architecture.`,
          `I thrive where technical rigor meets clear product impact—writing concise design docs, partnering closely across engineering and design, and raising reliability through observability and thoughtful code reviews at ${job.company}.`,
        ],
        design: [
          latestExp
            ? `Most recently as ${latestExp.role} at ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I led end-to-end UX and accessible design systems for complex workflows.'}`
            : `Across my product design work, I turned ambiguous multi-step workflows into calm, accessible web and mobile experiences grounded in user research and design systems.`,
          `I love collaborating closely with UX researchers, engineers, and product managers to ship clear, inclusive interfaces that scale smoothly across ${job.company}'s platforms.`,
        ],
      }
    : {
        hr: [
          latestExp
            ? `Most recently as ${latestExp.role} at ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I owned day-to-day HR operations, onboarding, and compliance workflows.'} ${base.summary[1] || ''}`.trim()
            : `In my recent HR operations work, I managed HRIS records, compliance audits, benefits support, and structured onboarding programs with high accuracy and responsive employee support.`,
          earlierExp && earlierExp !== latestExp
            ? `Earlier as ${earlierExp.role} at ${earlierExp.company}, I partnered across cross-functional teams to deliver structured initiatives on schedule. That mix of operational rigor, clear communication, and genuine care for people aligns directly with ${job.company}'s People Operations standards.`
            : `That mix of operational rigor, structured communication, and genuine care for people aligns directly with ${job.company}'s People Operations standards.`,
        ],
        pm: [
          earlierExp
            ? `As ${earlierExp.role} at ${earlierExp.company}, ${earlierExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I led cross-functional projects from scoping through launch and stakeholder alignment.'} Those launches built strong habits in scoping, QA coordination, stakeholder alignment, and risk tracking.`
            : `Across my project management work, I led cross-functional digital and operational launches from scoping and QA coordination through stakeholder alignment and risk tracking.`,
          latestExp && latestExp !== earlierExp
            ? `Most recently at ${latestExp.company}, I applied that same structured execution to high-compliance workforce operations, keeping processes reliable while streamlining turnaround time. I would love to bring that calm, cross-functional delivery discipline to ${job.company}.`
            : `I would love to bring that calm, structured cross-functional delivery discipline to ${job.company}.`,
        ],
        eng: [
          latestExp
            ? `Most recently as ${latestExp.role} at ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I architected scalable web interfaces and resilient backend APIs.'} ${base.summary[1] || ''}`.trim()
            : `In my software engineering work, I designed reliable TypeScript, Python, and Go systems focused on performance, testing, and observability.`,
          `I bring strong fundamentals in system design, readable code reviews, and pragmatic engineering trade-offs, and would love to help build resilient, user-centric systems at ${job.company}.`,
        ],
        design: [
          latestExp
            ? `Most recently as ${latestExp.role} at ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I designed accessible end-to-end product workflows and scalable design systems.'} ${base.summary[1] || ''}`.trim()
            : `In my product design work, I turned ambiguous user problems into calm, accessible web and mobile workflows backed by usability research and design systems.`,
          `I love partnering tightly with engineers, researchers, and PMs from early problem framing through design QA, and would love to bring that user-first craft to ${job.company}.`,
        ],
      };

  const [para1, para2] = bodyByTrack[job.track];
  const closing =
    template.closingLine ||
    `I am based in ${city} with an easy commute to Google NYC offices—and equally effective in remote or hybrid collaboration—authorized to work in the U.S. without sponsorship, and would love to discuss how my background can support your team.`;
  const extra = template.customNote?.trim() ? `\n\n${template.customNote.trim()}` : '';

  const signOff =
    options.tone === 'warm'
      ? 'Warm regards,'
      : options.tone === 'executive'
        ? 'Best regards,'
        : template.signOff || 'Sincerely,';

  return [
    today,
    `${job.company} — ${job.neighborhood}`,
    '',
    `Dear ${manager},`,
    '',
    opening,
    '',
    para1,
    '',
    para2,
    '',
    `${closing}${extra}`,
    '',
    signOff,
    base.fullName,
    `${base.phone} | ${base.email}`,
  ].join('\n');
}

export function generateCommonQA(base: ResumeData, job: JobListing): QAItem[] {
  const langs = base.languages.map((l) => `${l.language} (${l.level})`).join(', ');
  const primarySkill = base.skills[0]?.items ?? '';
  const tools = base.skills[1]?.items ?? '';
  const isAnastasiia = base.fullName.trim().toLowerCase() === 'anastasiia khalkovska';
  const latestExp = base.experience[0];
  const earlierExp = base.experience[base.experience.length - 1];

  const whyRoleByTrack: Record<JobListing['track'], string> = isAnastasiia
    ? {
        hr: `I have 2+ years of hands-on U.S. HR operations and compliance experience in New York (HRIS, I-9, W-4, E-Verify, background checks, benefits, and onboarding for 140+ staff with zero audit lapses), plus earlier Project Management experience coordinating 18 stakeholders. Google's data-informed, human-centered People Operations approach aligns directly with how I work.`,
        pm: `I love turning ambiguous, compliance-heavy initiatives into calm, predictable launches. At Morion I delivered 12 cross-functional projects—including a clinician dosage-calculator app for Abbott, Servier, and Sandoz reaching 14,500+ users—and in NYC I streamlined workforce operations to cut onboarding turnaround by 28%. I want to bring that structured execution to ${job.company}'s ${job.title} team.`,
        eng: `I enjoy solving high-scale technical challenges with clean architecture, strong automated testing, and measurable performance wins. ${base.summary[0] || base.about} I want to bring that engineering rigor to ${job.company}'s ${job.title} team.`,
        design: `I love simplifying complex workflows into calm, accessible interfaces grounded in user research and cohesive design systems. ${base.summary[0] || base.about} I want to bring that user-first craft to ${job.company}'s ${job.title} team.`,
      }
    : {
        hr: `I bring hands-on U.S. HR operations and compliance experience (${primarySkill.slice(0, 120)}), paired with cross-functional project coordination. ${job.company}'s data-informed, human-centered People Operations approach aligns directly with how I work.`,
        pm: `I enjoy turning ambiguous, cross-functional initiatives into predictable, high-quality launches. ${base.summary[0] || base.about} I want to bring that structured execution to ${job.company}'s ${job.title} team.`,
        eng: `I enjoy building reliable, low-latency software systems and clean developer workflows (${primarySkill.slice(0, 120)}). ${base.summary[0] || base.about} I want to bring that engineering craft to ${job.company}'s ${job.title} team.`,
        design: `I love turning complex user journeys into calm, accessible products backed by research and scalable design systems (${primarySkill.slice(0, 120)}). ${base.summary[0] || base.about} I want to bring that craft to ${job.company}'s ${job.title} team.`,
      };

  const challengeByTrack: Record<JobListing['track'], string> = isAnastasiia
    ? {
        hr: `At Astra True Care, I guided 65+ employees through the CDPAP-to-PCA transition while maintaining 99% on-time compliance across 140+ records. By building a structured orientation guide and serving as a calm first point of contact for 45+ weekly requests, we cut onboarding turnaround time by 28% with zero audit lapses.`,
        pm: `At Morion, I coordinated 18 stakeholders across medical, engineering, and marketing teams to deliver a medication-dosage calculator app for Abbott, Servier, and Sandoz from scoping and QA testing through ongoing maintenance, hitting every release milestone cleanly.`,
        eng: latestExp
          ? `At ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I diagnosed a high-traffic latency bottleneck and re-architected the pipeline cleanly.'}`
          : `I diagnosed a production latency bottleneck through tracing and query optimization, cutting p95 latency substantially while adding automated regression guards.`,
        design: latestExp
          ? `At ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I redesigned an overwhelming workflow into an accessible, high-completion experience.'}`
          : `I partnered with UXR and Engineering to simplify a high-friction onboarding flow through rapid prototyping and usability testing, lifting completion significantly.`,
      }
    : {
        hr: latestExp
          ? `At ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I led structured onboarding and compliance improvements across the workforce.'} ${latestExp.bullets[1] || ''}`.trim()
          : `I redesigned onboarding and compliance tracking workflows to reduce turnaround time while keeping audit readiness high and supporting employees calmly.`,
        pm: earlierExp
          ? `At ${earlierExp.company}, ${earlierExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I aligned cross-functional stakeholders to ship complex milestones on schedule.'} ${earlierExp.bullets[1] || ''}`.trim()
          : `I aligned cross-functional partners around clear milestones, RACI ownership, and launch-readiness checklists to deliver on time and within scope.`,
        eng: latestExp
          ? `At ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I architected a high-throughput service and cut p95 latency.'} ${latestExp.bullets[1] || ''}`.trim()
          : `I diagnosed and eliminated a production bottleneck with profiling, caching, and automated tests while maintaining 99.95% service availability.`,
        design: latestExp
          ? `At ${latestExp.company}, ${latestExp.bullets[0]?.replace(/^[A-Z]/, (c) => c.toLowerCase()) || 'I led an end-to-end UX redesign backed by usability testing and accessible tokens.'} ${latestExp.bullets[1] || ''}`.trim()
          : `I combined moderated usability research with an accessible Figma token system to lift task completion and cut design-to-engineering handoff rework.`,
      };

  const locationAnswer =
    job.workMode === 'Remote'
      ? `Yes. I am based in ${base.location} (ET) with strong async documentation and remote collaboration habits, and I am fully equipped for a remote US schedule.`
      : `Yes. I live in ${base.location} with a quick commute to ${job.neighborhood} (${job.address}) for a ${job.workMode.toLowerCase()} schedule.`;

  return [
    {
      id: `${job.id}-qa-1`,
      question: 'Are you legally authorized to work in the U.S., and will you need sponsorship?',
      answer: `${base.workAuth} I do not require visa sponsorship now or in the future.`,
    },
    {
      id: `${job.id}-qa-2`,
      question: `Why are you interested in the ${job.title} role at ${job.company}?`,
      answer: whyRoleByTrack[job.track],
    },
    {
      id: `${job.id}-qa-3`,
      question: 'Tell us about a relevant operational, HR, or project challenge you led.',
      answer: challengeByTrack[job.track],
    },
    {
      id: `${job.id}-qa-4`,
      question: 'What relevant tools, systems, and skills do you bring?',
      answer: `Core focus: ${primarySkill}. Systems & tools: ${tools}.`,
    },
    {
      id: `${job.id}-qa-5`,
      question:
        job.workMode === 'Remote'
          ? 'Are you comfortable working in a fully remote U.S. setup?'
          : 'Are you able to commute to Google NYC for a hybrid schedule?',
      answer: locationAnswer,
    },
    {
      id: `${job.id}-qa-6`,
      question: 'What are your compensation expectations?',
      answer: `I am targeting a base salary within the posted range of ${job.salaryRange}, depending on total compensation, level, and scope of the role.`,
    },
    {
      id: `${job.id}-qa-7`,
      question: 'What languages do you speak?',
      answer: langs,
    },
  ];
}

export function generateQuestionsToAsk(job: JobListing): AskQuestionItem[] {
  const isRemote = job.workMode === 'Remote';

  const partnerQ: Record<JobListing['track'], string> = {
    hr: 'Which cross-functional partners—like Legal, Recruiting, or People Partners—will this role collaborate with most closely?',
    pm: 'How does this team balance competing priorities across engineering, product, and operations stakeholders?',
    eng: 'How do engineering, product, and design collaborate during RFCs, scoping, and launch readiness on this team?',
    design: 'How closely do product designers pair with UX researchers and frontend engineers from discovery through design QA?',
  };

  const craftQ: Record<JobListing['track'], { tag: string; question: string }> = {
    hr: {
      tag: 'People Ops',
      question:
        'How does the team balance high-touch employee support with scaling HR systems and compliance processes?',
    },
    pm: {
      tag: 'Delivery',
      question:
        'What does a typical planning and launch cycle look like for the programs this role owns?',
    },
    eng: {
      tag: 'Engineering',
      question:
        'What does the team’s balance between shipping new features and investing in reliability, testing, and tech debt look like?',
    },
    design: {
      tag: 'Design Craft',
      question:
        'How does the team run design critiques and evolve shared Material / design system patterns alongside product launches?',
    },
  };

  return [
    {
      id: `${job.id}-ask-1`,
      tag: '90 days',
      question: 'What is the most important thing to achieve in the first 90 days?',
    },
    {
      id: `${job.id}-ask-2`,
      tag: 'Metrics',
      question: 'What metrics is my performance going to be measured against?',
    },
    {
      id: `${job.id}-ask-3`,
      tag: 'Challenges',
      question: 'What are the main challenges your team is currently facing?',
    },
    {
      id: `${job.id}-ask-4`,
      tag: '6 months',
      question:
        'In 6 months from today, what would I have needed to accomplish in order to exceed your expectations?',
    },
    {
      id: `${job.id}-ask-5`,
      tag: 'Excellence',
      question:
        'What separates someone who is good in this role from someone who is truly great on your team?',
    },
    {
      id: `${job.id}-ask-6`,
      tag: 'Partners',
      question: partnerQ[job.track],
    },
    {
      id: `${job.id}-ask-7`,
      tag: craftQ[job.track].tag,
      question: craftQ[job.track].question,
    },
    {
      id: `${job.id}-ask-8`,
      tag: 'Culture',
      question: isRemote
        ? 'How does your team stay connected, aligned, and visible across distributed and hybrid locations?'
        : 'What do you enjoy most about working with this team in the Google NYC office?',
    },
    {
      id: `${job.id}-ask-9`,
      tag: 'Next steps',
      question:
        'Is there anything in my background you would like me to clarify, and what are the next steps in the interview process?',
    },
  ];
}

function getTrackRolePitch(track: JobListing['track']): string {
  switch (track) {
    case 'hr':
      return 'an HR & People Operations specialist with U.S. compliance experience';
    case 'pm':
      return 'a Project & Operations Manager with cross-functional delivery experience';
    case 'eng':
      return 'a Software Engineer focused on full-stack web & scalable systems';
    case 'design':
      return 'a Product Designer focused on accessible workflows & design systems';
  }
}

export function generateQuickOutreachMessage(
  job: JobListing,
  candidateName: string,
  recipientFirstName?: string
): string {
  const senderFirst = (candidateName || 'John').trim().split(/\s+/)[0] || 'John';
  const greeting = recipientFirstName ? `Hi ${recipientFirstName},` : 'Hi!';
  const pitch = getTrackRolePitch(job.track);
  const trackTag: Record<JobListing['track'], string> = {
    hr: 'HR/People Ops',
    pm: 'PM',
    eng: 'Software Engineering',
    design: 'Product Design/UX',
  };
  const full = `${greeting} I'm ${senderFirst}, ${pitch}. I'm preparing for ${job.company} ${trackTag[job.track]} roles (NYC or Remote) and would love to connect and hear about your experience at ${job.company}!`;
  if (full.length <= 300) return full;
  const compact = `${greeting} I'm ${senderFirst}, ${pitch}. Preparing for ${job.company} roles (NYC/Remote) — would love to connect and learn about your path there!`;
  return compact.length <= 300 ? compact : `${compact.slice(0, 297)}...`;
}

export function generateOutreachNote(
  person: LinkedInContact,
  job: JobListing,
  candidateName: string
): string {
  const firstName = person.name.replace(/^Dr\.\s+/i, '').split(' ')[0];
  return generateQuickOutreachMessage(job, candidateName, firstName);
}

export function resumeToPlainText(resume: ResumeData): string {
  const lines: string[] = [
    resume.fullName,
    resume.headline,
    `${resume.location} | ${resume.phone} | ${resume.email} | ${resume.linkedinUrl}`,
    resume.workAuth,
    '',
    'ABOUT',
    resume.about,
    '',
    'SUMMARY',
    ...resume.summary.map((b) => `• ${b}`),
    '',
    'SKILLS',
    ...resume.skills.map((s) => `${s.label}: ${s.items}`),
    '',
    'EXPERIENCE',
    ...resume.experience.flatMap((e) => [
      `${e.role} | ${e.focus}, ${e.company} (${e.dates})`,
      ...e.bullets.map((b) => `• ${b}`),
      '',
    ]),
    'EXTRACURRICULAR',
    ...(resume.extracurricular ?? []).flatMap((activity) => [
      `${activity.role} | ${activity.organization} (${activity.dates})`,
      ...activity.bullets.map((bullet) => `• ${bullet}`),
      '',
    ]),
    'EDUCATION',
    ...resume.education.map((ed) =>
      `${ed.degree}, ${ed.institution}${ed.year ? ` (${ed.year})` : ''}`
    ),
    '',
    'LANGUAGES',
    resume.languages.map((l) => `${l.language} (${l.level})`).join('   '),
    '',
    'LINKS',
    ...(resume.links ?? []).map((link) => `${link.label}: ${link.url}`),
  ];
  return lines.join('\n').trim();
}

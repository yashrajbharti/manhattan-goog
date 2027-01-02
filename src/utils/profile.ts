import type {
  ActiveTracksPair,
  CoverLetterTemplate,
  FormFillField,
  GoogleNetworkContact,
  JobListing,
  JobTrack,
  ResumeData,
} from '../types';
import { DEFAULT_ACTIVE_TRACKS } from '../types';
import {
  DEFAULT_COVER_LETTER_TEMPLATE as ANASTASIIA_COVER_TEMPLATE,
  DEFAULT_RESUMES as ANASTASIIA_RESUMES,
} from '../data/defaultResumes';
import {
  FEATURED_GOOGLE_CONTACTS as ANASTASIIA_FEATURED_CONTACTS,
  LINKEDIN_DISCOVERY_PRESETS as ANASTASIIA_DISCOVERY_PRESETS,
  type LinkedInDiscoveryPreset,
} from '../data/googleNetwork';
import { INITIAL_JOBS } from '../data/initialJobs';
import { DEFAULT_FORM_FILL_FIELDS as ANASTASIIA_FORM_FILL_FIELDS } from './formFill';
import { cloneResume } from './tailor';

export const USER_PROFILE_STORAGE_KEY = 'gdesk_user_profile_v1';
export const DEFAULT_GENERAL_NAME = 'John Doe';
export const ANASTASIIA_CANONICAL_NAME = 'Anastasiia Khalkovska';

export type UserProfileMode = 'general' | 'anastasiia';

export interface UserProfile {
  fullName: string;
  mode: UserProfileMode;
}

const ANASTASIIA_FRIEND_CONTACT_IDS = new Set([
  'li-lukasz',
  'li-patricia',
  'li-kass',
  'li-gabor',
  'li-dirk',
]);

const GENERAL_JOB_DESCRIPTION_OVERRIDES: Record<string, string[]> = {
  'google-hr-nyc-3': [
    'Strong fit for compliance-focused HR specialists with a clean audit track record across I-9, E-Verify, background checks, and regulatory renewals.',
    'Partners with Legal, People Ops, and site leads to spot audit gaps early, remediate records accurately, and automate recurring compliance reminders.',
  ],
  'google-hr-remote-2': [
    'Great match for HR and People Ops specialists experienced in onboarding new hires and leading structured orientation and transition training.',
    'Owns cohort communications, completion dashboards, and continuous improvement of onboarding guides using participant feedback.',
  ],
  'google-pm-nyc-1': [
    'Flagship bridge role combining cross-functional project delivery with U.S. HR and compliance program execution.',
    'Owns project charters, RACI alignment, RAID logs, executive status updates, and launch readiness across NYC and global People Ops partners.',
  ],
  'google-pm-nyc-2': [
    'Standout domain fit for project managers experienced in healthcare, regulated operations, and cross-functional digital product delivery.',
    'Manages milestones, quality assurance sign-offs, regulatory reviews, and launch communications across cross-functional partners.',
  ],
  'google-pm-remote-2': [
    'Ideal for program managers experienced in leading workforce transitions, training cohorts, and driving adoption of standardized workflows.',
    'Partners with product, operations, and HR teams to ensure every rollout has clear comms, office hours, and adoption metrics.',
  ],
  'google-pm-nyc-4': [
    'Product Operations Managers act as the operational backbone of product launches, ensuring policies, support playbooks, and QA workflows are ready before day one.',
    'Combines software QA and launch coordination discipline with structured compliance and operational execution.',
  ],
};

export function normalizeFullName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

export function isAnastasiiaProfileName(fullName: string): boolean {
  return normalizeFullName(fullName).toLowerCase() === ANASTASIIA_CANONICAL_NAME.toLowerCase();
}

export function resolveUserProfile(inputName: string): UserProfile {
  const cleaned = normalizeFullName(inputName);
  if (!cleaned) {
    return { fullName: DEFAULT_GENERAL_NAME, mode: 'general' };
  }
  if (isAnastasiiaProfileName(cleaned)) {
    return { fullName: ANASTASIIA_CANONICAL_NAME, mode: 'anastasiia' };
  }
  return { fullName: cleaned, mode: 'general' };
}

export function getFirstName(fullName: string): string {
  const cleaned = normalizeFullName(fullName);
  return cleaned.split(' ')[0] || 'John';
}

export function formatProfileFileSlug(fullName: string): string {
  const cleaned = normalizeFullName(fullName) || DEFAULT_GENERAL_NAME;
  return cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'john_doe';
}

export function buildProfileEmail(fullName: string): string {
  const slug = formatProfileFileSlug(fullName).replace(/_/g, '.');
  return `${slug || 'john.doe'}@example.com`;
}

export function profileStorageKey(baseKey: string, mode: UserProfileMode): string {
  // Keep Anastasiia's original storage keys intact so her saved data is 100% preserved
  return mode === 'anastasiia' ? baseKey : `general_${baseKey}`;
}

export function loadStoredUserProfile(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('welcome')) {
      window.localStorage.removeItem(USER_PROFILE_STORAGE_KEY);
      params.delete('welcome');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
      return null;
    }
    const raw = window.localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (typeof parsed?.fullName === 'string' && parsed.fullName.trim()) {
      return resolveUserProfile(parsed.fullName);
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredUserProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function buildDefaultResumesForProfile(
  profile: UserProfile
): Record<JobTrack, ResumeData> {
  if (profile.mode === 'anastasiia') {
    return {
      hr: cloneResume(ANASTASIIA_RESUMES.hr),
      pm: cloneResume(ANASTASIIA_RESUMES.pm),
      eng: cloneResume(ANASTASIIA_RESUMES.eng),
      design: cloneResume(ANASTASIIA_RESUMES.design),
    };
  }

  const name = profile.fullName || DEFAULT_GENERAL_NAME;
  const email = buildProfileEmail(name);

  return {
    hr: {
      id: 'hr',
      label: 'HR & People Ops',
      shortLabel: 'HR',
      originalPdfPath: '',
      originalPdfName: '',
      fullName: name,
      headline:
        'Human Resources & People Operations Specialist | Compliance, Onboarding & Training',
      location: 'New York, NY',
      phone: '(555) 014-2890',
      email,
      linkedinUrl: '',
      workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
      about:
        'People-focused HR specialist with 3+ years in high-compliance U.S. workforce operations—spanning HRIS data hygiene, background checks, I-9, W-4, E-Verify, benefits support, and structured onboarding—paired with cross-functional project delivery experience.',
      summary: [
        'Managed HRIS records, background checks, I-9, W-4, and E-Verify for 150+ employees, maintaining 99% on-time renewals and zero audit lapses.',
        'Designed and delivered structured orientation and transition training for 70+ new hires, cutting onboarding turnaround time by 28%.',
        'Served as dependable first point of contact resolving 45+ employee inquiries per week with clear documentation and confidentiality.',
      ],
      skills: [
        {
          id: 'hr-s1',
          label: 'HR & People Ops',
          items:
            'HRIS administration, onboarding & orientation, I-9 / W-4, E-Verify, background checks, benefits support, compliance audits, employee inquiries, training coordination',
        },
        {
          id: 'hr-s2',
          label: 'Tools & Analytics',
          items:
            'Google Workspace (Docs, Sheets, Slides), MS Office, Power BI, Workday / HRIS, compliance trackers, process documentation',
        },
        {
          id: 'hr-s3',
          label: 'AI & Workflow Fluency',
          items:
            'Modern AI tools for drafting training playbooks, summarizing policy updates, and streamlining spreadsheet reporting',
        },
      ],
      experience: [
        {
          id: 'hr-e1',
          role: 'Human Resources Specialist',
          focus: 'People Operations & Compliance',
          company: 'Northstar Health Operations',
          dates: '05/2024 – Present',
          bullets: [
            'Kept a workforce of 150+ staff compliant by managing HRIS records, background checks, employment verification, and E-Verify with zero audit lapses and 99% on-time renewals.',
            'Supported benefits administration, certification tracking, and onboarding operations across HR workflows, cutting cycle time by 28%.',
            'Designed and led structured orientation and workflow-transition training for 70+ new hires.',
            'Resolved 45+ weekly employee and manager requests while maintaining strict confidentiality and clear SLA documentation.',
          ],
        },
        {
          id: 'hr-e2',
          role: 'HR Operations Coordinator',
          focus: 'HR Operations & Compliance',
          company: 'Meridian Workforce Group',
          dates: '10/2022 – 05/2024',
          bullets: [
            'Maintained federal and state employment compliance (I-9, W-4, onboarding records) across 90+ employees with 100% audit readiness.',
            'Partnered with recruiting and hiring managers to coordinate Day-1 onboarding readiness and benefits enrollment.',
            'Built standardized spreadsheet trackers to reduce missing documentation follow-ups by 35%.',
          ],
        },
        {
          id: 'hr-e3',
          role: 'Project Coordinator',
          focus: 'Cross-Functional Operations',
          company: 'Apex Digital Solutions',
          dates: '01/2021 – 09/2022',
          bullets: [
            'Coordinated 12 cross-functional digital and operational projects across 18 stakeholders, delivering milestones on schedule and within scope.',
          ],
        },
      ],
      education: [
        {
          id: 'hr-ed1',
          degree: 'Bachelor of Science in Business Administration & Organizational Management',
          institution: 'State University of New York',
          year: '2020',
        },
      ],
      languages: [{ id: 'hr-l1', language: 'English', level: 'native / fluent' }],
      extracurricular: [],
      links: [],
    },

    pm: {
      id: 'pm',
      label: 'Project Manager',
      shortLabel: 'PM',
      originalPdfPath: '',
      originalPdfName: '',
      fullName: name,
      headline: 'Project & Program Manager | Cross-Functional Delivery, Operations & Compliance',
      location: 'New York, NY',
      phone: '(555) 014-2890',
      email,
      linkedinUrl: '',
      workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
      about:
        'Project and operations manager who delivered cross-functional software initiatives and ran compliance-critical U.S. workforce operations. Combines structured scoping, stakeholder alignment, and audit-grade execution.',
      summary: [
        'Delivered a client-facing workflow web application end to end with a 6-person cross-functional team, reaching 14,000+ active users.',
        'Coordinated 18 cross-functional stakeholders to deliver 12 digital, product, and operational initiatives on schedule and within scope.',
        'Owned compliance-critical workforce operations (150+ staff) in New York, cutting onboarding cycle time by 28% with zero audit lapses.',
      ],
      skills: [
        {
          id: 'pm-s1',
          label: 'Project & Program Mgmt',
          items:
            'Scoping, milestone planning, stakeholder alignment, cross-functional coordination, QA & launch readiness, risk & compliance management, process design',
        },
        {
          id: 'pm-s2',
          label: 'Tools & Reporting',
          items:
            'Google Workspace (Docs, Sheets, Slides), Power BI, Jira, Asana, RAID/RACI trackers, operational dashboards',
        },
        {
          id: 'pm-s3',
          label: 'AI & Analytics Fluency',
          items:
            'Modern AI tools for drafting project briefs, structuring executive updates, summarizing policy changes, and speeding up reporting',
        },
      ],
      experience: [
        {
          id: 'pm-e1',
          role: 'Operations & HR Program Specialist',
          focus: 'Workforce Operations & Process Improvement',
          company: 'Northstar Health Operations',
          dates: '05/2024 – Present',
          bullets: [
            'Owned compliance-critical operations across 150+ staff (HRIS, background checks, audit filings, E-Verify) with zero audit lapses and 99% on-time renewals.',
            'Streamlined onboarding, certification tracking, and cross-team training workflows, cutting turnaround time by 28%.',
            'Led operational change-management training for 70+ staff while resolving 45+ weekly escalations.',
          ],
        },
        {
          id: 'pm-e2',
          role: 'Compliance & Operations Coordinator',
          focus: 'Program Coordination',
          company: 'Meridian Workforce Group',
          dates: '10/2022 – 05/2024',
          bullets: [
            'Coordinated federal and state compliance workflows across 90+ personnel with strict audit readiness and transparent status dashboards.',
            'Partnered with operations leads to resolve documentation bottlenecks and standardize weekly reporting.',
          ],
        },
        {
          id: 'pm-e3',
          role: 'Project Manager',
          focus: 'Software Delivery & Cross-Functional Portfolio',
          company: 'Apex Digital Solutions',
          dates: '01/2021 – 09/2022',
          bullets: [
            'Led a portfolio of digital initiatives spanning internal tooling, web applications, and client launches, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
            'Delivered a client workflow application from scoping and QA testing through launch and maintenance with a 6-person team, supporting 14,000+ users.',
            'Built repeatable RACI and launch-readiness checklists that reduced post-release defects by 32%.',
          ],
        },
      ],
      education: [
        {
          id: 'pm-ed1',
          degree: 'Bachelor of Science in Business Administration & Organizational Management',
          institution: 'State University of New York',
          year: '2020',
        },
      ],
      languages: [{ id: 'pm-l1', language: 'English', level: 'native / fluent' }],
      extracurricular: [],
      links: [],
    },

    eng: {
      ...cloneResume(ANASTASIIA_RESUMES.eng),
      fullName: name,
      location: 'New York, NY',
      phone: '(555) 014-2890',
      email,
    },

    design: {
      ...cloneResume(ANASTASIIA_RESUMES.design),
      fullName: name,
      location: 'New York, NY',
      phone: '(555) 014-2890',
      email,
    },
  };
}

export function buildDefaultCoverTemplateForProfile(
  profile: UserProfile
): CoverLetterTemplate {
  if (profile.mode === 'anastasiia') {
    return { ...ANASTASIIA_COVER_TEMPLATE };
  }
  return {
    greetingDefault: 'Google Hiring Team',
    openingStyle:
      'I am writing to express my interest in the {{role}} opportunity at {{company}}.',
    closingLine:
      'I am based in New York, NY with an easy commute to Google NYC offices—and equally effective in remote or hybrid collaboration—authorized to work in the U.S. without sponsorship, and would love to discuss how my structured, people-first background can support your team.',
    signOff: 'Sincerely,',
    customNote: '',
  };
}

export function buildDefaultFormFillFieldsForProfile(
  profile: UserProfile
): FormFillField[] {
  if (profile.mode === 'anastasiia') {
    return ANASTASIIA_FORM_FILL_FIELDS.map((f) => ({ ...f }));
  }

  const name = profile.fullName || DEFAULT_GENERAL_NAME;
  const email = buildProfileEmail(name);

  return ANASTASIIA_FORM_FILL_FIELDS.map((field) => {
    switch (field.id) {
      case 'ff-full-name':
        return { ...field, value: name };
      case 'ff-email':
        return { ...field, value: email };
      case 'ff-phone':
        return { ...field, value: '(555) 014-2890', placeholder: '(555) 000-0000' };
      case 'ff-city-state':
        return { ...field, value: 'New York, NY', placeholder: 'New York, NY' };
      case 'ff-zip':
        return { ...field, value: '', placeholder: 'Add ZIP code (e.g. 10011)' };
      case 'ff-education':
        return {
          ...field,
          value: 'B.S. in Business Administration — State University of New York',
        };
      case 'ff-recent-employer':
        return {
          ...field,
          value: 'Northstar Health Operations — Human Resources Specialist (05/2024 – Present)',
        };
      case 'ff-languages':
        return { ...field, value: 'English (Fluent)' };
      default:
        return { ...field };
    }
  });
}

export function buildFeaturedContactsForProfile(
  profile: UserProfile,
  activeTracks: ActiveTracksPair = DEFAULT_ACTIVE_TRACKS
): GoogleNetworkContact[] {
  if (profile.mode === 'anastasiia') {
    return ANASTASIIA_FEATURED_CONTACTS;
  }

  const first = getFirstName(profile.fullName);
  const trackStarterMap: Record<JobTrack, GoogleNetworkContact> = {
    hr: {
      id: 'g-starter-po',
      name: 'Google People Ops Peer',
      roleHint: 'People Operations · NYC / Remote',
      teamFocus: 'hr',
      locationHint: 'Google Network',
      linkedinSearchUrl:
        'https://www.linkedin.com/search/results/people/?keywords=Google%20People%20Operations%20New%20York',
      defaultMessage: `Hi there! I'm ${first}, an HR & People Operations specialist preparing for Google NYC and Remote roles. Would love to connect on LinkedIn and hear about your experience on People Ops at Google!`,
      isFeaturedFriend: true,
    },
    pm: {
      id: 'g-starter-pm',
      name: 'Google Program Manager Peer',
      roleHint: 'Program & Project Management · NYC',
      teamFocus: 'pm',
      locationHint: 'Google Network',
      linkedinSearchUrl:
        'https://www.linkedin.com/search/results/people/?keywords=Google%20Program%20Manager%20New%20York',
      defaultMessage: `Hi there! I'm ${first}, a Project & Operations Manager preparing for Google PM roles in NYC and Remote. Would love to connect on LinkedIn and learn about your path at Google!`,
      isFeaturedFriend: true,
    },
    eng: {
      id: 'g-starter-eng',
      name: 'Google Software Engineer Peer',
      roleHint: 'Software Engineering · NYC / Remote',
      teamFocus: 'eng',
      locationHint: 'Google Network',
      linkedinSearchUrl:
        'https://www.linkedin.com/search/results/people/?keywords=Google%20Software%20Engineer%20New%20York',
      defaultMessage: `Hi there! I'm ${first}, a Software Engineer preparing for Google NYC and Remote engineering roles. Would love to connect on LinkedIn and hear about the problems your team is building!`,
      isFeaturedFriend: true,
    },
    design: {
      id: 'g-starter-design',
      name: 'Google Product Designer Peer',
      roleHint: 'UX & Interaction Design · NYC / Remote',
      teamFocus: 'design',
      locationHint: 'Google Network',
      linkedinSearchUrl:
        'https://www.linkedin.com/search/results/people/?keywords=Google%20Product%20Designer%20OR%20UX%20Designer%20New%20York',
      defaultMessage: `Hi there! I'm ${first}, a Product Designer preparing for Google UX & Interaction Design roles in NYC and Remote. Would love to connect on LinkedIn and hear about design craft on your team!`,
      isFeaturedFriend: true,
    },
  };

  const trackLabelMap: Record<JobTrack, string> = {
    hr: 'People Ops',
    pm: 'Program Management',
    eng: 'Software Engineering',
    design: 'Product Design',
  };
  const pairDesc = `${trackLabelMap[activeTracks[0]]} & ${trackLabelMap[activeTracks[1]]}`;

  return [
    trackStarterMap[activeTracks[0]],
    trackStarterMap[activeTracks[1]],
    {
      id: 'g-starter-recruiter',
      name: 'Google Recruiting Partner',
      roleHint: `Talent Acquisition · ${pairDesc}`,
      teamFocus: 'both',
      locationHint: 'Google Network',
      linkedinSearchUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Google Recruiter ${pairDesc} New York`)}`,
      defaultMessage: `Hi there! I'm ${first}, preparing for Google NYC and Remote roles in ${pairDesc}. Would love to connect and stay on your radar for upcoming openings!`,
      isFeaturedFriend: true,
    },
  ];
}

export function buildDiscoveryPresetsForProfile(
  profile: UserProfile,
  activeTracks: ActiveTracksPair = DEFAULT_ACTIVE_TRACKS
): LinkedInDiscoveryPreset[] {
  const activeSet = new Set<JobTrack>(activeTracks);
  const trackFiltered = ANASTASIIA_DISCOVERY_PRESETS.filter(
    (preset) => preset.track === 'both' || activeSet.has(preset.track)
  );
  if (profile.mode === 'anastasiia') {
    return trackFiltered;
  }
  return trackFiltered
    .filter((preset) => preset.id !== 'disc-ukraine')
    .map((preset) =>
      preset.id === 'disc-pm-health'
        ? {
            ...preset,
            subtitle: 'Connect with Google Health & regulated-operations project managers',
          }
        : preset
    );
}

export function buildInitialJobsForProfile(profile: UserProfile): JobListing[] {
  if (profile.mode === 'anastasiia') {
    return INITIAL_JOBS;
  }
  return INITIAL_JOBS.map((job) => ({
    ...job,
    description: GENERAL_JOB_DESCRIPTION_OVERRIDES[job.id] ?? job.description,
    contacts: job.contacts.filter((c) => !ANASTASIIA_FRIEND_CONTACT_IDS.has(c.id)),
  }));
}

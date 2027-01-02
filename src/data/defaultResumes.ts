import type { CoverLetterTemplate, JobTrack, ResumeData } from '../types';

export const DEFAULT_RESUMES: Record<JobTrack, ResumeData> = {
  hr: {
    id: 'hr',
    label: 'HR & People Ops',
    shortLabel: 'HR',
    originalPdfPath: '/assets/aistudio/Khalkovska_Anastasiia_HR_ad09698a.pdf',
    originalPdfName: 'Khalkovska_Anastasiia_HR.pdf',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Human Resources & People Operations Specialist | Compliance, Onboarding & Training',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'People-focused HR specialist with 2+ years in high-compliance U.S. workforce operations—spanning HRIS data hygiene, background checks, I-9, W-4, E-Verify, benefits support, and structured onboarding—paired with cross-functional project delivery experience.',
    summary: [
      'Managed HRIS records, background checks, I-9, W-4, and E-Verify for 140+ staff, maintaining 99% on-time renewals and zero audit lapses.',
      'Designed and delivered orientation and transition training for 65+ new hires, cutting onboarding turnaround time by 28%.',
      'Served as calm, dependable first point of contact resolving 45+ employee inquiries per week while maintaining strict confidentiality.',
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
          'Google Workspace (Docs, Sheets, Slides), MS Office, Power BI, HHAeXchange, compliance trackers, process documentation',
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
        company: 'Astra True Care',
        dates: '05/2024 – 05/2026',
        bullets: [
          'Kept a workforce of 140+ caregivers compliant by managing HRIS records, background checks, registry submissions, and E-Verify with zero audit lapses and 99% on-time renewals.',
          'Supported benefits, compliance, certification tracking, and in-service training across all HR functions, cutting onboarding turnaround time by 28%.',
          'Trained staff moving from CDPAP to PCA and led structured orientation and in-service training for 65+ new hires.',
          'Served as first point of contact for employees and HHAeXchange users, resolving 45+ requests per week with clear documentation.',
        ],
      },
      {
        id: 'hr-e2',
        role: 'Human Resources Specialist',
        focus: 'HR Operations & Compliance',
        company: 'Nurturing Angels',
        dates: '11/2023 – 05/2024',
        bullets: [
          'Protected the organization from compliance risk by maintaining federal and state employment compliance (I-9, W-4) and tracking records for 85 employees.',
          'Supported benefits administration, certification audits, and onboarding training across HR workflows.',
          'Guided employees through medical and compliance questions in HHAeXchange with calm, reassuring phone and written support.',
        ],
      },
      {
        id: 'hr-e3',
        role: 'Pharmacy Assistant / Operations Support',
        focus: 'Regulated Operations',
        company: 'ARGULE Pharmacy',
        dates: '10/2022 – 11/2023',
        bullets: [
          'Managed high-accuracy inventory operations across 1,200+ SKUs, strict regulatory verification, vendor receiving, and expiration audits.',
        ],
      },
      {
        id: 'hr-e4',
        role: 'Project Manager',
        focus: 'Cross-Functional Projects',
        company: 'Morion, Kyiv',
        dates: '01/2021 – 09/2022',
        bullets: [
          'Led a portfolio of digital and content projects spanning medication information systems and app development, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
        ],
      },
    ],
    education: [
      {
        id: 'hr-ed1',
        degree: "Master's Degree in Pharmaceutical Sciences",
        institution: 'National Pirogov Memorial Medical University, Vinnytsia, Ukraine',
        year: '',
      },
      {
        id: 'hr-ed2',
        degree: "Bachelor's Degree in Medical Business Administration",
        institution: 'Vinnytsia Medical College, Vinnytsia, Ukraine',
        year: '',
      },
    ],
    languages: [
      { id: 'hr-l1', language: 'Ukrainian', level: 'fluent' },
      { id: 'hr-l2', language: 'Russian', level: 'fluent' },
      { id: 'hr-l3', language: 'English', level: 'professional working proficiency' },
    ],
    extracurricular: [],
    links: [],
  },

  pm: {
    id: 'pm',
    label: 'Project Manager',
    shortLabel: 'PM',
    originalPdfPath: '/assets/aistudio/Khalkovska_Anastasiia_Project_Manager_7c2e1bc0.pdf',
    originalPdfName: 'Khalkovska_Anastasiia_Project_Manager.pdf',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Project & Program Manager | Cross-Functional Delivery, Operations & Compliance',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Project and operations manager who delivered software products for global enterprise clients (Abbott, Servier, Sandoz) and ran compliance-critical U.S. workforce operations. Combines structured scoping, stakeholder alignment, and audit-grade execution.',
    summary: [
      'Delivered a medication-dosage calculator app end to end for Abbott, Servier, and Sandoz with a 6-person team, reaching 14,500+ professionals.',
      'Coordinated 18 cross-functional stakeholders to deliver 12 digital, product, and publication projects on schedule and within scope.',
      'Owned compliance-critical workforce operations (140+ staff) in New York, cutting onboarding cycle time by 28% with zero audit lapses.',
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
          'Google Workspace (Docs, Sheets, Slides), Power BI, MS Office, HHAeXchange, RAID/RACI trackers, operational dashboards',
      },
      {
        id: 'pm-s3',
        label: 'AI & Analytics Fluency',
        items:
          'Modern AI tools for drafting project briefs, structuring executive updates, summarizing regulatory changes, and speeding up reporting',
      },
    ],
    experience: [
      {
        id: 'pm-e1',
        role: 'Human Resources Specialist',
        focus: 'Workforce Operations & Process Improvement',
        company: 'Astra True Care',
        dates: '05/2024 – 05/2026',
        bullets: [
          'Owned compliance-critical operations across 140+ staff (HRIS, background checks, registry filings, E-Verify) with zero audit lapses and 99% on-time renewals.',
          'Streamlined onboarding, certification tracking, and training workflows across departments, cutting turnaround time by 28%.',
          'Led the operational transition training from CDPAP to PCA for 65+ staff while resolving 45+ weekly escalations.',
        ],
      },
      {
        id: 'pm-e2',
        role: 'Human Resources Specialist',
        focus: 'Compliance Program Coordination',
        company: 'Nurturing Angels',
        dates: '11/2023 – 05/2024',
        bullets: [
          'Coordinated federal and state compliance workflows (I-9, W-4, medical documentation) across 85 personnel with strict audit readiness.',
          'Partnered with operations staff to resolve documentation blockers in HHAeXchange efficiently.',
        ],
      },
      {
        id: 'pm-e3',
        role: 'Pharmacy Assistant / Operations Support',
        focus: 'Inventory & Quality Operations',
        company: 'ARGULE Pharmacy',
        dates: '10/2022 – 11/2023',
        bullets: [
          'Managed inventory tracking across 1,200+ SKUs, vendor orders, receiving verification, and expiration compliance.',
          'Supported high-volume daily workflows (120+ items/day) with 99.6% data-entry accuracy.',
        ],
      },
      {
        id: 'pm-e4',
        role: 'Project Manager',
        focus: 'Software Delivery & Cross-Functional Portfolio',
        company: 'Morion, Kyiv',
        dates: '01/2021 – 09/2022',
        bullets: [
          'Led a portfolio of projects spanning information systems, app development, and digital publications, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
          'Delivered a medication-dosage calculator app for three major clients (Abbott, Servier, Sandoz) from scoping and QA testing through ongoing maintenance with a 6-person team, reaching 14,500+ professionals.',
          'Coordinated publication of 50 product profiles on the Compendium platform reaching 42,000+ monthly readers.',
        ],
      },
    ],
    education: [
      {
        id: 'pm-ed1',
        degree: "Master's Degree in Pharmaceutical Sciences",
        institution: 'National Pirogov Memorial Medical University, Vinnytsia, Ukraine',
        year: '',
      },
      {
        id: 'pm-ed2',
        degree: "Bachelor's Degree in Medical Business Administration",
        institution: 'Vinnytsia Medical College, Vinnytsia, Ukraine',
        year: '',
      },
    ],
    languages: [
      { id: 'pm-l1', language: 'Ukrainian', level: 'fluent' },
      { id: 'pm-l2', language: 'Russian', level: 'fluent' },
      { id: 'pm-l3', language: 'English', level: 'professional working proficiency' },
    ],
    extracurricular: [],
    links: [],
  },

  eng: {
    id: 'eng',
    label: 'Software Engineer',
    shortLabel: 'ENG',
    originalPdfPath: '',
    originalPdfName: '',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Software Engineer | Full-Stack Web, Distributed Systems & Product Infrastructure',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Product-minded software engineer with 4+ years building resilient TypeScript, React, Python, and Go web platforms and APIs—focused on low-latency user experiences, automated testing, observability, and clean system architecture.',
    summary: [
      'Architected and shipped TypeScript/React web workflows serving 120,000+ monthly active users, cutting p95 page latency by 42%.',
      'Designed fault-tolerant REST & gRPC backend services handling 3,500+ requests/sec with 99.95% uptime and automated canary rollouts.',
      'Raised CI test coverage from 54% to 89% and mentored 5 engineers through design docs, RFCs, and structured code reviews.',
    ],
    skills: [
      {
        id: 'eng-s1',
        label: 'Languages & Frameworks',
        items:
          'TypeScript, JavaScript, Python, Go, SQL, React, Node.js, HTML/CSS, GraphQL, REST, gRPC',
      },
      {
        id: 'eng-s2',
        label: 'Systems & Infrastructure',
        items:
          'Distributed systems, PostgreSQL, Redis, Docker, Kubernetes, GCP / Cloud Run, CI/CD, OpenTelemetry, caching, performance profiling',
      },
      {
        id: 'eng-s3',
        label: 'Engineering Practices',
        items:
          'System design, RFCs, unit & integration testing, accessibility (WCAG 2.1), security reviews, on-call incident response',
      },
    ],
    experience: [
      {
        id: 'eng-e1',
        role: 'Software Engineer',
        focus: 'Full-Stack Web & Platform Reliability',
        company: 'Northstar Cloud Systems',
        dates: '04/2024 – Present',
        bullets: [
          'Built and scaled core workflow interfaces in React and TypeScript for 120,000+ monthly users, reducing p95 interaction latency by 42%.',
          'Engineered Go and PostgreSQL APIs with idempotent retries and Redis caching, sustaining 3,500+ RPS at 99.95% availability.',
          'Authored architecture RFCs, led blameless postmortems, and introduced synthetic monitors that cut incident detection time by 60%.',
        ],
      },
      {
        id: 'eng-e2',
        role: 'Software Engineer',
        focus: 'Frontend Architecture & API Integration',
        company: 'Meridian Digital Platform',
        dates: '08/2022 – 04/2024',
        bullets: [
          'Delivered a real-time analytics dashboard and modular component library adopted across 6 engineering squads.',
          'Cut CI build duration by 38% and expanded automated Playwright and unit test coverage from 54% to 89%.',
        ],
      },
      {
        id: 'eng-e3',
        role: 'Associate Software Engineer',
        focus: 'Web Services & Testing',
        company: 'Apex Digital Solutions',
        dates: '06/2020 – 07/2022',
        bullets: [
          'Developed Python and TypeScript microservices for customer onboarding pipelines, reducing manual support tickets by 31%.',
        ],
      },
    ],
    education: [
      {
        id: 'eng-ed1',
        degree: 'Bachelor of Science in Computer Science',
        institution: 'State University of New York',
        year: '2020',
      },
    ],
    languages: [{ id: 'eng-l1', language: 'English', level: 'native / fluent' }],
    extracurricular: [],
    links: [],
  },

  design: {
    id: 'design',
    label: 'Product Designer',
    shortLabel: 'Design',
    originalPdfPath: '',
    originalPdfName: '',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Product & UX Designer | Interaction Design, Design Systems & Accessible Workflows',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Systems-oriented product designer with 4+ years turning complex multi-step workflows into calm, accessible web and mobile experiences—combining qualitative user research, rapid prototyping, and scalable design systems.',
    summary: [
      'Redesigned core onboarding and workspace flows for 150,000+ users, lifting task completion by 34% and reducing support friction by 29%.',
      'Built and governed a multi-platform Figma & code token design system (75+ accessible components) adopted by 14 product designers and 40 engineers.',
      'Led 40+ moderated usability studies and cross-functional design critiques to align Product, Engineering, and Research on user-first trade-offs.',
    ],
    skills: [
      {
        id: 'des-s1',
        label: 'Interaction & Visual Design',
        items:
          'User flows, information architecture, wireframing, high-fidelity prototyping, design systems, visual hierarchy, micro-interactions, responsive web & mobile',
      },
      {
        id: 'des-s2',
        label: 'Research & Accessibility',
        items:
          'Moderated usability testing, synthesis, heuristic evaluation, WCAG 2.1 AA accessibility, inclusive design, experiment metrics',
      },
      {
        id: 'des-s3',
        label: 'Tools & Collaboration',
        items:
          'Figma (Variables, Auto Layout, Prototyping), FigJam, HTML/CSS/Tailwind fluency, design critiques, engineering handoff & QA',
      },
    ],
    experience: [
      {
        id: 'des-e1',
        role: 'Senior Product Designer',
        focus: 'Core Workflows & Design Systems',
        company: 'Northstar Studio',
        dates: '03/2024 – Present',
        bullets: [
          'Owned end-to-end UX for enterprise search, workspace navigation, and AI-assisted drafting flows serving 150,000+ monthly users, increasing task completion by 34%.',
          'Created a unified Figma variable & token design system with 75+ WCAG AA components, cutting design-to-engineering handoff rework by 40%.',
          'Partnered with UXR and Engineering on 20+ usability studies and iterative prototypes to de-risk 0-to-1 launches.',
        ],
      },
      {
        id: 'des-e2',
        role: 'Product Designer',
        focus: 'Web & Mobile Interaction Design',
        company: 'Meridian Collaborative Tools',
        dates: '07/2022 – 03/2024',
        bullets: [
          'Redesigned mobile scheduling and notification workflows, raising weekly retention by 18% while reducing support tickets by 29%.',
          'Facilitated weekly cross-team design critiques and shipped interactive prototypes for executive and customer reviews.',
        ],
      },
      {
        id: 'des-e3',
        role: 'UX Designer',
        focus: 'Research & Prototyping',
        company: 'Apex Digital Solutions',
        dates: '06/2020 – 06/2022',
        bullets: [
          'Conducted 25+ user interviews and delivered responsive wireframes, journey maps, and accessible UI specs across 8 client launches.',
        ],
      },
    ],
    education: [
      {
        id: 'des-ed1',
        degree: 'Bachelor of Fine Arts in Human-Computer Interaction & Communication Design',
        institution: 'State University of New York',
        year: '2020',
      },
    ],
    languages: [{ id: 'des-l1', language: 'English', level: 'native / fluent' }],
    extracurricular: [],
    links: [],
  },
};

export const DEFAULT_COVER_LETTER_TEMPLATE: CoverLetterTemplate = {
  greetingDefault: 'Google Hiring Team',
  openingStyle:
    'I am writing to express my interest in the {{role}} opportunity at {{company}}.',
  closingLine:
    'I am based in Brooklyn, NY with an easy commute to Google NYC offices—and equally effective in remote or hybrid collaboration—authorized to work in the U.S. without sponsorship, and would love to discuss how my structured, people-first background can support your team.',
  signOff: 'Sincerely,',
  customNote: '',
};

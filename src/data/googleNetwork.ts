import type { GoogleNetworkContact, JobTrack } from '../types';

function linkedInPersonSearch(name: string): string {
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${name} Google`)}`;
}

export const FEATURED_GOOGLE_CONTACTS: GoogleNetworkContact[] = [
  {
    id: 'g-friend-lukasz',
    name: 'Lukasz Foretek',
    roleHint: 'Google Connection',
    teamFocus: 'both',
    locationHint: 'Google Network',
    linkedinSearchUrl: linkedInPersonSearch('Lukasz Foretek'),
    defaultMessage:
      "Hi Lukasz! I'm Anastasiia, an HR & Project Management specialist targeting Google HR and PM roles (NYC or Remote). Would love to connect on LinkedIn and learn a bit about your experience at Google!",
    isFeaturedFriend: true,
  },
  {
    id: 'g-friend-patricia',
    name: 'Patricia Bautista Cruz',
    roleHint: 'Google Connection',
    teamFocus: 'both',
    locationHint: 'Google Network',
    linkedinSearchUrl: linkedInPersonSearch('Patricia Bautista Cruz'),
    defaultMessage:
      "Hi Patricia! I'm Anastasiia, an HR & Project Manager preparing for Google roles in NYC and Remote. Would love to connect on LinkedIn and hear about your journey at Google!",
    isFeaturedFriend: true,
  },
  {
    id: 'g-friend-kass',
    name: 'Kass Dhillon',
    roleHint: 'Google Connection',
    teamFocus: 'both',
    locationHint: 'Google Network',
    linkedinSearchUrl: linkedInPersonSearch('Kass Dhillon'),
    defaultMessage:
      "Hi Kass! I'm Anastasiia, an HR & Project Management specialist focused on Google People Ops and PM roles (NYC / Remote). Would love to connect on LinkedIn and learn from your experience at Google!",
    isFeaturedFriend: true,
  },
  {
    id: 'g-friend-gabor',
    name: 'Gabor Mayer',
    roleHint: 'Google Connection',
    teamFocus: 'both',
    locationHint: 'Google Network',
    linkedinSearchUrl: linkedInPersonSearch('Gabor Mayer'),
    defaultMessage:
      "Hi Gabor! I'm Anastasiia, an HR & Project Management specialist preparing for Google NYC and Remote roles. Would love to connect on LinkedIn and hear about your perspective at Google!",
    isFeaturedFriend: true,
  },
  {
    id: 'g-friend-dirk',
    name: 'Dirk Ginader',
    roleHint: 'Google Connection',
    teamFocus: 'both',
    locationHint: 'Google Network',
    linkedinSearchUrl: linkedInPersonSearch('Dirk Ginader'),
    defaultMessage:
      "Hi Dirk! I'm Anastasiia, an HR & Project Manager aiming for Google People Ops and PM roles in NYC or Remote. Would love to connect on LinkedIn and learn from your path at Google!",
    isFeaturedFriend: true,
  },
];

export interface LinkedInDiscoveryPreset {
  id: string;
  label: string;
  subtitle: string;
  track: JobTrack | 'both';
  url: string;
}

export const LINKEDIN_DISCOVERY_PRESETS: LinkedInDiscoveryPreset[] = [
  {
    id: 'disc-hr-nyc',
    label: 'Google People Operations · NYC',
    subtitle: 'Find People Ops specialists, HRBPs, and recruiting ops peers in New York',
    track: 'hr',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20People%20Operations%20New%20York',
  },
  {
    id: 'disc-hr-remote',
    label: 'Google HR & Staffing · Remote US',
    subtitle: 'Connect with remote Google HR, onboarding, and staffing coordinators',
    track: 'hr',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Human%20Resources%20OR%20Recruiting%20Coordinator%20United%20States',
  },
  {
    id: 'disc-pm-nyc',
    label: 'Google Program & Project Managers · NYC',
    subtitle: 'Discover Program Managers & Operations PMs at Google Chelsea / Pier 57',
    track: 'pm',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Program%20Manager%20New%20York',
  },
  {
    id: 'disc-pm-health',
    label: 'Google Health & Operations PMs',
    subtitle: 'Great match for Anastasiia healthcare & pharma project background',
    track: 'pm',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Health%20Program%20Manager%20OR%20Project%20Manager',
  },
  {
    id: 'disc-eng-nyc',
    label: 'Google Software Engineers · NYC',
    subtitle: 'Connect with Google SWEs across Chelsea, Pier 57, and St. John’s Terminal',
    track: 'eng',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Software%20Engineer%20New%20York',
  },
  {
    id: 'disc-eng-ai',
    label: 'Google Cloud & AI Infrastructure Engineers',
    subtitle: 'Discover engineers building distributed systems, Cloud, and AI tooling',
    track: 'eng',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Software%20Engineer%20Cloud%20OR%20AI%20United%20States',
  },
  {
    id: 'disc-design-nyc',
    label: 'Google UX & Product Designers · NYC',
    subtitle: 'Find Interaction Designers, Product Designers, and UX Leads in New York',
    track: 'design',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20UX%20Designer%20OR%20Product%20Designer%20New%20York',
  },
  {
    id: 'disc-design-systems',
    label: 'Google Material Design & UX Systems',
    subtitle: 'Connect with design systems, accessibility, and core product UX peers',
    track: 'design',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Design%20Systems%20OR%20Interaction%20Designer%20United%20States',
  },
  {
    id: 'disc-recruiters',
    label: 'Google Recruiters · NYC & Business Ops',
    subtitle: 'Talent partners hiring across Google NYC & Remote teams',
    track: 'both',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Recruiter%20New%20York',
  },
  {
    id: 'disc-ukraine',
    label: 'Ukrainian Googlers Community',
    subtitle: 'Connect with fellow Ukrainian professionals working at Google',
    track: 'both',
    url: 'https://www.linkedin.com/search/results/people/?keywords=Google%20Ukraine%20OR%20Ukrainian%20New%20York',
  },
];

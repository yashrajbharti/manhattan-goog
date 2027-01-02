export type JobTrack = 'hr' | 'pm' | 'eng' | 'design';

export type ActiveTracksPair = [JobTrack, JobTrack];

export const ALL_JOB_TRACKS: readonly JobTrack[] = ['hr', 'pm', 'eng', 'design'] as const;

export const DEFAULT_ACTIVE_TRACKS: ActiveTracksPair = ['hr', 'pm'];

export type AppTab = 'practice' | 'jobs' | 'resumes' | 'tracker';

export type JobsViewMode = 'list' | 'split' | 'map';

export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export type JobSource = 'Google Careers' | 'LinkedIn' | 'Referral' | 'Direct';

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Screening'
  | 'Interviewing'
  | 'Offered'
  | 'Rejected'
  | 'Withdrawn';

export type CoverLetterTone = 'direct' | 'warm' | 'executive';

export type ResumeTailorStyle = 'balanced' | 'impact' | 'keywords' | 'concise';

export interface LinkedInContact {
  id: string;
  name: string;
  role: string;
  note: string;
  linkedinUrl: string;
}

export type ConnectionStatus = 'not_started' | 'requested' | 'connected' | 'chatted';

export interface GoogleNetworkContact {
  id: string;
  name: string;
  roleHint: string;
  teamFocus: JobTrack | 'both';
  locationHint: string;
  linkedinSearchUrl: string;
  defaultMessage: string;
  isFeaturedFriend?: boolean;
  isCustom?: boolean;
}

export interface ConnectionRecord {
  status: ConnectionStatus;
  customNote?: string;
  updatedAt?: string;
}

export type InterviewCategory =
  | 'background'
  | 'behavioral'
  | 'hr_role'
  | 'pm_role'
  | 'eng_role'
  | 'design_role'
  | 'situational'
  | 'googleyness';

export interface InterviewQuestion {
  id: string;
  track: JobTrack | 'both';
  category: InterviewCategory;
  question: string;
  whyAsked: string;
  keyTerms: string[];
  talkingPoints: string[];
  sampleAnswer: string;
}

export interface InterviewRubricScores {
  clarity: number;
  structure: number;
  roleKnowledge: number;
  googleyness: number;
}

export interface InterviewJudgeFeedback {
  overallScore: number;
  verdict: 'Strong Hire Signal' | 'Hire Signal' | 'Needs Polish' | 'Too Brief' | 'Off-Topic';
  summary: string;
  rubricScores: InterviewRubricScores;
  strengths: string[];
  improvements: string[];
  matchedTerms: string[];
  missingPoints: string[];
  polishedSample: string;
  followUpQuestion: string;
  relevance?: {
    onTopic: boolean;
    score: number;
    method: 'semantic' | 'lexical';
  };
}

export interface InterviewPracticeAttempt {
  questionId: string;
  answer: string;
  feedback?: InterviewJudgeFeedback;
  practicedAt: string;
  dateIso: string;
}

export interface MonthlyQuotaStatus {
  limit: number;
  windowDays: number;
  used: number;
  remaining: number;
  isAtLimit: boolean;
  recentApplications: ApplicationRow[];
  nextSlotUnlockDate: string | null;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  track: JobTrack;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  workMode: WorkMode;
  salaryRange: string;
  employmentType: string;
  source: JobSource;
  postedLabel: string;
  postedDaysAgo: number;
  applyUrl: string;
  summary: string;
  description: string[];
  requirements: string[];
  keywords: string[];
  contacts: LinkedInContact[];
  isCustom?: boolean;
}

export interface ResumeSkillGroup {
  id: string;
  label: string;
  items: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  focus: string;
  company: string;
  dates: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  degree: string;
  institution: string;
  year: string;
}

export interface ResumeLanguage {
  id: string;
  language: string;
  level: string;
}

export interface ResumeActivity {
  id: string;
  role: string;
  organization: string;
  dates: string;
  bullets: string[];
}

export interface ResumeLink {
  id: string;
  label: string;
  url: string;
}

export interface ResumeData {
  id: JobTrack;
  label: string;
  shortLabel: string;
  originalPdfPath: string;
  originalPdfName: string;
  fullName: string;
  headline: string;
  location: string;
  phone: string;
  email: string;
  linkedinUrl: string;
  workAuth: string;
  about: string;
  summary: string[];
  skills: ResumeSkillGroup[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  languages: ResumeLanguage[];
  extracurricular: ResumeActivity[];
  links: ResumeLink[];
  updatedAt?: string;
}

export interface CoverLetterTemplate {
  greetingDefault: string;
  openingStyle: string;
  closingLine: string;
  signOff: string;
  customNote: string;
  updatedAt?: string;
}

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  isCustom?: boolean;
}

export type FormFillCategory =
  | 'personal'
  | 'work_auth'
  | 'experience'
  | 'job_specific'
  | 'custom';

export type FormFillDynamicKey =
  | 'target_role'
  | 'desired_salary'
  | 'referral_source'
  | 'commute_answer'
  | 'track_years';

export interface FormFillField {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  category: FormFillCategory;
  dynamicFallback?: FormFillDynamicKey;
  isCustom?: boolean;
}

export interface AskQuestionItem {
  id: string;
  question: string;
  tag?: string;
  isCustom?: boolean;
}

export interface JobWorkspaceState {
  selectedTrack: JobTrack;
  tailoredResume: ResumeData;
  isTailored: boolean;
  resumeTailorStyle?: ResumeTailorStyle;
  coverLetter: string;
  coverLetterTone: CoverLetterTone;
  hiringManager: string;
  qa: QAItem[];
  questionsToAsk?: AskQuestionItem[];
  formFillOverrides?: Record<string, string>;
  contactedIds: string[];
  customContacts: LinkedInContact[];
  updatedAt: string;
}

export interface ApplicationRow {
  id: string;
  jobId?: string;
  company: string;
  role: string;
  track: JobTrack;
  status: ApplicationStatus;
  dateApplied: string;
  resumeUsed: string;
  source: string;
  salary: string;
  neighborhood: string;
  url: string;
  contact: string;
  notes: string;
}

export const TRACK_LABELS: Record<JobTrack, string> = {
  hr: 'HR & People Ops',
  pm: 'Project Manager',
  eng: 'Software Engineer',
  design: 'Product Designer',
};

export const TRACK_SHORT_LABELS: Record<JobTrack, string> = {
  hr: 'HR',
  pm: 'PM',
  eng: 'ENG',
  design: 'Design',
};

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Screening',
  'Interviewing',
  'Offered',
  'Rejected',
  'Withdrawn',
];

export const JOB_SOURCES: JobSource[] = [
  'Google Careers',
  'LinkedIn',
  'Referral',
  'Direct',
];

export const GOOGLE_LOCATIONS: Array<{ name: string; address: string; lat: number; lng: number }> = [
  { name: 'Google NYC · Chelsea (111 8th Ave)', address: '111 8th Ave, New York, NY 10011', lat: 40.7415, lng: -74.0021 },
  { name: 'Google NYC · Pier 57', address: '25 11th Ave, New York, NY 10011', lat: 40.7429, lng: -74.0096 },
  { name: "Google NYC · St. John's Terminal", address: '550 Washington St, New York, NY 10014', lat: 40.7276, lng: -74.0092 },
  { name: 'Google NYC · 85 10th Ave', address: '85 10th Ave, New York, NY 10011', lat: 40.7432, lng: -74.0067 },
  { name: 'Remote (US / Anywhere)', address: 'Remote · United States / Anywhere', lat: 40.7415, lng: -74.0021 },
];

export const MANHATTAN_NEIGHBORHOODS = GOOGLE_LOCATIONS;

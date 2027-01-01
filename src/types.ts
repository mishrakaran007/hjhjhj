export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'student' | 'admin' | string;
  selectedTrackSlug: string;
  preparationLevel: 'beginner' | 'intermediate' | 'advanced' | string;
  phone: string | null;
  state: string | null;
  city: string | null;
  educationLevel: string | null;
  fitnessGoal: string | null;
  targetExamDate: string | null;
  profileCompletedAt: string | null;
  isFirstTimeOnboardingDone: boolean;
  createdAt: string;
}

export interface OnboardingProgress {
  id: number;
  userId: number;
  currentStep: number;
  completedSteps: number[];
  goalsSummary: string | null;
  completedAt: string | null;
}

export interface WelcomeContent {
  id: number;
  headline: string;
  subheadline: string;
  introMessage: string;
  guidanceNote: string;
  backgroundUrl: string;
}

export interface RecruitmentTrack {
  id: number;
  slug: string;
  title: string;
  shortCode: string;
  tagline: string;
  coverImage: string;
  cardImage: string;
  visualVariant: string;
  backgroundOrigin: string;
  whyRoleExists: string;
  dailyDuties: string[];
  workingEnvironment: string;
  skillsRequired: string[];
  trainingExpectations: string;
  disciplineRequirements: string;
  careerInfo: string;
  eligibility: string;
  educationQualification: string;
  ageRequirements: string;
  selectionProcess: string[];
  writtenExamPattern: string;
  physicalStandards: string;
  medicalRequirements: string;
  syllabusSummary: Array<{ subject: string; topics: string }>;
  historicalNote: string;
  sources: string[];
}

export interface RoadmapPhase {
  id: number;
  trackSlug: string;
  phaseNumber: number;
  title: string;
  durationLabel: string;
  focusAreas: string[];
  milestones: string[];
}

export interface HistoryCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface HistoryArticle {
  id: number;
  categoryId: number | null;
  slug: string;
  title: string;
  eraLabel: string;
  introduction: string;
  body: string;
  verifiedDates: string;
  historicalBackground: string;
  significance: string;
  keyFacts: string[];
  factVsInterpretation: string;
  imageUrl: string;
  imageCaption: string;
  sources: string[];
  readMinutes: number;
  lastUpdated: string;
}

export interface TimelineEntry {
  id: number;
  yearLabel: string;
  sortYear: number;
  title: string;
  summary: string;
  articleSlug: string | null;
  category: string;
}

export interface MediaItem {
  id: number;
  category: string;
  title: string;
  altText: string;
  imageUrl: string;
  aspectRatio: string;
  creditLicense: string;
  trackSlug: string | null;
}

export interface SubjectItem {
  id: number;
  slug: string;
  name: string;
  description: string;
}

export interface StudyMaterial {
  id: number;
  title: string;
  description: string;
  category: string;
  trackSlug: string;
  subjectSlug: string;
  fileName: string;
  fileSizeBytes: number;
  language: string;
  authorSource: string;
  version: string;
  downloadCount: number;
  uploadDate: string;
  lastUpdated: string;
}

export interface YouTubeVideo {
  id: number;
  title: string;
  youtubeUrl: string;
  embedId: string;
  thumbnailUrl: string | null;
  channelName: string;
  description: string;
  category: string;
  subjectSlug: string;
  trackSlug: string;
  language: string;
  difficultyLevel: string;
  durationLabel: string;
  lastVerifiedAt: string;
  isVerified: boolean;
}

export interface Bookmark {
  id: number;
  itemType: 'pdf' | 'video' | 'article' | 'lesson' | 'question' | string;
  itemId: number;
}

export interface WatchHistoryItem {
  id: number;
  videoId: number;
  watchStatus: 'opened' | 'completed' | string;
  lastOpenedAt: string;
  completedAt: string | null;
}

export interface PdfLogItem {
  id: number;
  materialId: number;
  action: string;
  createdAt: string;
  title: string;
}

export interface ActivityHistoryItem {
  id: number;
  eventType: string;
  title: string;
  detail: string | null;
  createdAt: string;
}

export interface DailyTargets {
  plannedStudyMinutes: number;
  targetRunKm: number;
  targetPushups: number;
  weeklyRevisionMinutes: number;
}

export interface ProgressReport {
  date: string;
  tomorrowDate: string;
  student: {
    fullName: string;
    email: string;
    selectedTrackSlug: string;
    preparationLevel: string;
    targetExamDate: string | null;
  };
  targets: DailyTargets;
  dailySummary: {
    plannedMinutes: number;
    actualMinutes: number;
    remainingMinutes: number;
    lessonsCompletedCount: number;
    pdfsExploredCount: number;
    videosWatchedCount: number;
    tasksCompletedCount: number;
    tasksPendingCount: number;
    runKmToday: number;
    pushupsToday: number;
    bestRunTimeToday: number | null;
    mockTestsRecent: Array<{
      id: number;
      logDate: string;
      subjectSlug: string;
      chapterTitle: string | null;
      mockScorePercent: number | null;
    }>;
  };
  subjectBreakdown: Array<{
    subjectSlug: string;
    subjectName: string;
    plannedMinutes: number;
    actualMinutesToday: number;
    actualMinutesMonth: number;
    totalChapters: number;
    completedChapters: number;
    remainingChapters: number;
    remainingChapterTitles: string[];
    completionPercent: number;
    avgScorePercent: number | null;
    isWeak: boolean;
  }>;
  completedTodayTimeline: Array<{ kind: string; title: string; detail: string; timeLabel: string }>;
  pendingToday: {
    tasks: Array<{ id: number; title: string; subjectSlug: string; plannedMinutes: number; status: string; priority: string }>;
    weakSubjects: Array<{ subjectName: string; subjectSlug: string; completionPercent: number; avgScorePercent: number | null }>;
    nextChapters: Array<{ id: number; title: string; subjectSlug: string; estimatedHours: number }>;
    fitnessPending: { runKmRemaining: number; pushupsRemaining: number };
  };
  workload: {
    totalChapters: number;
    completedChapters: number;
    remainingChapters: number;
    syllabusCompletionPercent: number;
    remainingHours: number;
    daysUntilExam: number | null;
    recommendedDailyHours: number;
    weeklyRevisionRemainingMinutes: number;
  };
  tomorrowPlan: Array<{ subjectSlug: string; title: string; plannedMinutes: number; reason: string }>;
  weekly: {
    series: Array<{ date: string; label: string; actualMinutes: number; plannedMinutes: number; runKm: number }>;
    totalMinutes: number;
    avgDailyMinutes: number;
    bestDay: { date: string; label: string; actualMinutes: number } | undefined;
    weakestDay: { date: string; label: string; actualMinutes: number } | undefined;
    revisionMinutesLogged: number;
  };
  monthly: {
    series: Array<{ date: string; label: string; actualMinutes: number; runKm: number }>;
    totalMinutes: number;
    prevMonthMinutes: number;
    deltaMinutes: number;
    activeStudyDays: number;
    totalRunKm: number;
  };
  recentTasks: Array<{ id: number; taskDate: string; title: string; subjectSlug: string; plannedMinutes: number; status: string; priority: string; isSuggested: boolean }>;
  chaptersWithProgress: Array<{
    id: number;
    subjectSlug: string;
    chapterNumber: number;
    title: string;
    estimatedHours: number;
    difficulty: string;
    status: string;
    scorePercent: number | null;
    notes: string;
  }>;
}

export interface ExamDateItem {
  id: number;
  trackSlug: string;
  title: string;
  cycleLabel: string;
  examDate: string;
  registrationWindow: string;
  sourceLabel: string;
  officialUrl: string;
  isVerified: boolean;
}

export interface ExecutiveItem {
  id: number;
  name: string;
  designation: string;
  specialization: string;
  phone: string;
  whatsapp: string;
  email: string;
  availabilityHours: string;
  isActive: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  body: string;
  category: string;
  trackSlug: string;
  priority: string;
  isRead?: boolean;
  createdAt: string;
}

export interface MembershipRecord {
  id: number;
  userId: number;
  status: 'in_progress' | 'active_member' | string;
  progressPercent: number;
  stageBreakdown: Array<{ key: string; label: string; weight: number; completed: boolean; detail: string }>;
  adminOverride: boolean;
  overrideReason: string | null;
  unlockedAt: string | null;
}

export interface DocumentChecklistItem {
  id: number;
  category: string;
  title: string;
  description: string;
  isMandatory: boolean;
  sortOrder: number;
}

export interface UserDocumentStatus {
  id: number;
  documentId: number;
  isReady: boolean;
}

export interface FaqItem {
  id: number;
  category: string;
  question: string;
  answer: string;
}

export interface SupportTicketItem {
  id: number;
  userId: number;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
  replies?: Array<{ id: number; authorRole: string; message: string; createdAt: string }>;
}

export interface EligibilityResultItem {
  slug: string;
  title: string;
  status: 'eligible' | 'conditional' | 'not_eligible' | string;
  reasons: string[];
  nextAction: string;
}

export interface EligibilityCheckRecord {
  id: number;
  ageYears: number;
  educationLevel: string;
  bmi: number;
  eligibleCount: number;
  resultsJson: EligibilityResultItem[];
  createdAt: string;
}

export interface RecruitmentCategoryItem {
  id: number;
  slug: string;
  name: string;
  shortLabel: string;
  officialNotificationTitle: string;
  eligibilityCriteria: string;
  applicableDatesLabel: string;
  applicationOpenDate: string | null;
  applicationCloseDate: string | null;
  requiredDocuments: Array<{ key: string; title: string; formatGuidance: string; sizeGuidance: string; isMandatory: boolean }>;
  officialPortalUrl: string;
  applicationFeeInfo: string;
  examInfo: string;
  admitCardInfo: string;
  stageInfo: string;
  lastVerifiedDate: string;
  isVerified: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface SubscriptionPlanItem {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  priceInr: number;
  validityDays: number;
  applicationLimit: number;
  supportLimitLabel: string;
  benefits: string[];
  includesAssistance: boolean;
  isPrioritySupport: boolean;
  renewalPolicy: string;
  cancellationPolicy: string;
  refundPolicy: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface SubscriptionItem {
  id: number;
  userId: number;
  planId: number;
  planName?: string;
  planSlug?: string;
  applicationLimit?: number;
  includesAssistance?: boolean;
  isPrioritySupport?: boolean;
  status: string;
  paymentProvider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  amountInr: number;
  invoiceNumber: string;
  startsAt: string | null;
  expiresAt: string | null;
  isComplimentary: boolean;
  grantReason: string | null;
  cancelReason: string | null;
  refundStatus: string;
  refundReason: string | null;
  createdAt: string;
}

export interface ApplicationDocumentItem {
  id: number;
  applicationId: number;
  docKey: string;
  docTitle: string;
  formatGuidance: string;
  sizeGuidance: string;
  isMandatory: boolean;
  status: string;
  studentNote: string | null;
  reviewerNote: string | null;
  privateFileName: string | null;
  hasFile?: boolean;
  verifiedAt: string | null;
  updatedAt: string;
}

export interface ApplicationEventItem {
  id: number;
  applicationId: number;
  actorRole: string;
  actorName: string;
  title: string;
  detail: string | null;
  createdAt: string;
}

export interface RecruitmentApplicationItem {
  id: number;
  userId: number;
  categoryId: number;
  categoryName?: string;
  categorySlug?: string;
  officialPortalUrl?: string;
  executiveId: number | null;
  executiveName?: string | null;
  executivePhone?: string | null;
  executiveWhatsapp?: string | null;
  studentName?: string;
  studentEmail?: string;
  cycleLabel: string;
  applicationRefNumber: string | null;
  assistanceStatus: string;
  officialPortalStatus: string;
  submissionConfirmed: boolean;
  studentConsentGiven: boolean;
  studentConsentAt: string | null;
  studentApprovalAt: string | null;
  applicantSummary: {
    fullName?: string;
    dob?: string;
    state?: string;
    district?: string;
    educationSummary?: string;
    tradePreference?: string;
    contactEmail?: string;
    contactPhone?: string;
  };
  nextAction: string;
  importantDatesLabel: string | null;
  correctionNote: string | null;
  studentNotes: string | null;
  executiveNotes: string | null;
  admitCardStatus: string;
  callLetterStatus: string;
  callLetterFileName?: string | null;
  hasCallLetterFile?: boolean;
  callLetterUploadedAt?: string | null;
  callLetterNote?: string | null;
  createdAt: string;
  updatedAt: string;
  documents?: ApplicationDocumentItem[];
  events?: ApplicationEventItem[];
}

export interface RecruitmentUpdateItem {
  id: number;
  categoryId: number | null;
  categoryName?: string | null;
  title: string;
  updateType: string;
  cycleLabel: string;
  summary: string;
  sourceName: string;
  officialUrl: string;
  publishedDate: string;
  applicableDates: string | null;
  lastVerifiedDate: string;
  isVerified: boolean;
  isArchived: boolean;
}

export interface AdmitCardAlertItem {
  id: number;
  categoryId: number | null;
  categoryName?: string | null;
  title: string;
  alertKind: string;
  cycleLabel: string;
  officialDownloadUrl: string;
  instructions: string;
  requiredDocs: string[];
  examReportingInfo: string | null;
  lastVerifiedDate: string;
  isVerified: boolean;
  isAcknowledged?: boolean;
}

export interface BootstrapData {
  welcomeContent: WelcomeContent | null;
  tracks: RecruitmentTrack[];
  historyCategories: HistoryCategory[];
  historyArticles: HistoryArticle[];
  historyTimeline: TimelineEntry[];
  mediaLibrary: MediaItem[];
  subjects: SubjectItem[];
  studyMaterials: StudyMaterial[];
  youtubeVideos: YouTubeVideo[];
  roadmaps: RoadmapPhase[];
  examDates: ExamDateItem[];
  faqs: FaqItem[];
  documentChecklistItems: DocumentChecklistItem[];
  recruitmentCategories: RecruitmentCategoryItem[];
  subscriptionPlans: SubscriptionPlanItem[];
  recruitmentUpdates: RecruitmentUpdateItem[];
  admitCardAlerts: AdmitCardAlertItem[];
  paymentsConfigured: boolean;
}

export interface FounderAchievementStage {
  label: string;
  outcome: string;
  completed: boolean;
}

export interface FounderAchievementCard {
  code: string;
  title: string;
  stages: FounderAchievementStage[];
}

export interface FounderProfileData {
  id: number;
  fullName: string;
  designation: string;
  email: string;
  mobile: string;
  countryCode: string;
  photoUrl: string;
  storyText: string;
  achievements: FounderAchievementCard[];
  updatedAt?: string;
}

export interface FounderQuestionHistoryEntry {
  actor: string;
  action: string;
  status: string;
  note: string;
  at: string;
}

export interface FounderQuestionItem {
  id: number;
  referenceNumber: string;
  studentName: string;
  email: string;
  mobile: string | null;
  category: string;
  question: string;
  response: string | null;
  internalNote: string | null;
  status: 'pending' | 'in_progress' | 'answered' | 'closed' | string;
  isArchived: boolean;
  respondedBy: string | null;
  history: FounderQuestionHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type AppRoute =
  | 'home'
  | 'welcome'
  | 'history'
  | 'tracks'
  | 'assistance'
  | 'eligibility'
  | 'guides'
  | 'library'
  | 'videos'
  | 'progress'
  | 'dashboard'
  | 'executive'
  | 'admin'
  | 'icons'
  | 'learning'
  | 'exams'
  | 'founder';

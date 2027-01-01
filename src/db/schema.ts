import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default('Cadet'),
  role: text('role').notNull().default('student'), // 'student' | 'admin'
  selectedTrackSlug: text('selected_track_slug').notNull().default('agniveer-gd'),
  preparationLevel: text('preparation_level').notNull().default('beginner'), // 'beginner' | 'intermediate' | 'advanced'
  phone: text('phone').default(''),
  state: text('state').default(''),
  city: text('city').default(''),
  educationLevel: text('education_level').default('10th / 12th Pass'),
  fitnessGoal: text('fitness_goal').default('1.6 km in under 5:45 min'),
  targetExamDate: text('target_exam_date').default(''),
  profileCompletedAt: timestamp('profile_completed_at'),
  isFirstTimeOnboardingDone: boolean('is_first_time_onboarding_done').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const welcomeContent = pgTable('welcome_content', {
  id: serial('id').primaryKey(),
  headline: text('headline').notNull(),
  subheadline: text('subheadline').notNull(),
  introMessage: text('intro_message').notNull(),
  guidanceNote: text('guidance_note').notNull(),
  backgroundUrl: text('background_url').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const onboardingProgress = pgTable('onboarding_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  currentStep: integer('current_step').notNull().default(1),
  completedSteps: jsonb('completed_steps').$type<number[]>().notNull().default([]),
  goalsSummary: text('goals_summary').default(''),
  completedAt: timestamp('completed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const recruitmentTracks = pgTable('recruitment_tracks', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  shortCode: text('short_code').notNull(),
  tagline: text('tagline').notNull(),
  coverImage: text('cover_image').notNull(),
  cardImage: text('card_image').notNull(),
  visualVariant: text('visual_variant').notNull().default('photo'), // 'photo' | 'plate-soldier' | 'plate-tech-entry' | 'plate-territorial'
  backgroundOrigin: text('background_origin').notNull(),
  whyRoleExists: text('why_role_exists').notNull(),
  dailyDuties: jsonb('daily_duties').$type<string[]>().notNull().default([]),
  workingEnvironment: text('working_environment').notNull(),
  skillsRequired: jsonb('skills_required').$type<string[]>().notNull().default([]),
  trainingExpectations: text('training_expectations').notNull(),
  disciplineRequirements: text('discipline_requirements').notNull(),
  careerInfo: text('career_info').notNull(),
  eligibility: text('eligibility').notNull(),
  educationQualification: text('education_qualification').notNull(),
  ageRequirements: text('age_requirements').notNull(),
  selectionProcess: jsonb('selection_process').$type<string[]>().notNull().default([]),
  writtenExamPattern: text('written_exam_pattern').notNull(),
  physicalStandards: text('physical_standards').notNull(),
  medicalRequirements: text('medical_requirements').notNull(),
  syllabusSummary: jsonb('syllabus_summary').$type<Array<{ subject: string; topics: string }>>().notNull().default([]),
  historicalNote: text('historical_note').notNull(),
  sources: jsonb('sources').$type<string[]>().notNull().default([]),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const preparationRoadmaps = pgTable('preparation_roadmaps', {
  id: serial('id').primaryKey(),
  trackSlug: text('track_slug').notNull(),
  phaseNumber: integer('phase_number').notNull(),
  title: text('title').notNull(),
  durationLabel: text('duration_label').notNull(),
  focusAreas: jsonb('focus_areas').$type<string[]>().notNull().default([]),
  milestones: jsonb('milestones').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_roadmaps_track').on(t.trackSlug),
]);

export const historyCategories = pgTable('history_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const historyArticles = pgTable('history_articles', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id').references(() => historyCategories.id, { onDelete: 'set null' }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  eraLabel: text('era_label').notNull(),
  introduction: text('introduction').notNull(),
  body: text('body').notNull(),
  verifiedDates: text('verified_dates').notNull(),
  historicalBackground: text('historical_background').notNull(),
  significance: text('significance').notNull(),
  keyFacts: jsonb('key_facts').$type<string[]>().notNull().default([]),
  factVsInterpretation: text('fact_vs_interpretation').notNull(),
  imageUrl: text('image_url').notNull(),
  imageCaption: text('image_caption').notNull(),
  sources: jsonb('sources').$type<string[]>().notNull().default([]),
  readMinutes: integer('read_minutes').notNull().default(5),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  lastUpdated: timestamp('last_updated').defaultNow().notNull(),
});

export const historyTimeline = pgTable('history_timeline', {
  id: serial('id').primaryKey(),
  yearLabel: text('year_label').notNull(),
  sortYear: integer('sort_year').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  articleSlug: text('article_slug').default(''),
  category: text('category').notNull().default('Milestone'),
  isVerified: boolean('is_verified').notNull().default(true),
});

export const mediaLibrary = pgTable('media_library', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(), // 'homepage' | 'tracks' | 'history' | 'physical_training' | 'learning'
  title: text('title').notNull(),
  altText: text('alt_text').notNull(),
  imageUrl: text('image_url').notNull(),
  aspectRatio: text('aspect_ratio').notNull().default('4:3'),
  creditLicense: text('credit_license').notNull().default('Sangharsh Battalion Original Visual'),
  trackSlug: text('track_slug').default(''),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const syllabusChapters = pgTable('syllabus_chapters', {
  id: serial('id').primaryKey(),
  trackSlug: text('track_slug').notNull(),
  subjectSlug: text('subject_slug').notNull(),
  chapterNumber: integer('chapter_number').notNull(),
  title: text('title').notNull(),
  estimatedHours: real('estimated_hours').notNull().default(2.5),
  difficulty: text('difficulty').notNull().default('Medium'),
}, (t) => [
  index('idx_chapters_track_subject').on(t.trackSlug, t.subjectSlug),
]);

export const chapterProgress = pgTable('chapter_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  chapterId: integer('chapter_id').references(() => syllabusChapters.id, { onDelete: 'cascade' }).notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'in_progress' | 'completed'
  scorePercent: integer('score_percent'),
  notes: text('notes').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_chapter_progress_user_chapter').on(t.userId, t.chapterId),
]);

export const studyMaterials = pgTable('study_materials', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  trackSlug: text('track_slug').notNull().default('all'),
  subjectSlug: text('subject_slug').notNull().default('general'),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull().default('application/pdf'),
  fileSizeBytes: integer('file_size_bytes').notNull().default(0),
  language: text('language').notNull().default('English & Hindi'),
  authorSource: text('author_source').notNull().default('Sangharsh Battalion Academic Team'),
  version: text('version').notNull().default('1.0'),
  storedFilePath: text('stored_file_path').default(''),
  pdfSections: jsonb('pdf_sections').$type<Array<{ heading: string; points: string[] }>>().notNull().default([]),
  downloadCount: integer('download_count').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  uploadDate: timestamp('upload_date').defaultNow().notNull(),
  lastUpdated: timestamp('last_updated').defaultNow().notNull(),
});

export const pdfDownloadLogs = pgTable('pdf_download_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  materialId: integer('material_id').references(() => studyMaterials.id, { onDelete: 'cascade' }).notNull(),
  action: text('action').notNull().default('download'), // 'preview' | 'download'
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_pdf_logs_user').on(t.userId),
]);

export const youtubeVideos = pgTable('youtube_videos', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  youtubeUrl: text('youtube_url').notNull(),
  embedId: text('embed_id').notNull(),
  thumbnailUrl: text('thumbnail_url').default(''),
  channelName: text('channel_name').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  subjectSlug: text('subject_slug').notNull().default('general'),
  trackSlug: text('track_slug').notNull().default('all'),
  language: text('language').notNull().default('Hindi'),
  difficultyLevel: text('difficulty_level').notNull().default('Beginner'),
  durationLabel: text('duration_label').notNull().default('25 min'),
  publishedLabel: text('published_label').default(''),
  lastVerifiedAt: text('last_verified_at').notNull(),
  isVerified: boolean('is_verified').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const videoWatchHistory = pgTable('video_watch_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  videoId: integer('video_id').references(() => youtubeVideos.id, { onDelete: 'cascade' }).notNull(),
  watchStatus: text('watch_status').notNull().default('opened'), // 'opened' | 'completed'
  lastOpenedAt: timestamp('last_opened_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (t) => [
  uniqueIndex('uq_video_watch_user_video').on(t.userId, t.videoId),
]);

export const bookmarks = pgTable('bookmarks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  itemType: text('item_type').notNull(), // 'pdf' | 'video' | 'article'
  itemId: integer('item_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_bookmark_user_item').on(t.userId, t.itemType, t.itemId),
]);

export const dailyTargets = pgTable('daily_targets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  plannedStudyMinutes: integer('planned_study_minutes').notNull().default(300),
  targetRunKm: real('target_run_km').notNull().default(5.0),
  targetPushups: integer('target_pushups').notNull().default(50),
  weeklyRevisionMinutes: integer('weekly_revision_minutes').notNull().default(240),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studyLogs = pgTable('study_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  logDate: text('log_date').notNull(), // YYYY-MM-DD
  subjectSlug: text('subject_slug').notNull(),
  chapterTitle: text('chapter_title').default(''),
  minutesStudied: integer('minutes_studied').notNull(),
  activityType: text('activity_type').notNull().default('study'), // 'study' | 'revision' | 'mock_test'
  mockScorePercent: integer('mock_score_percent'),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_study_logs_user_date').on(t.userId, t.logDate),
]);

export const fitnessLogs = pgTable('fitness_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  logDate: text('log_date').notNull(), // YYYY-MM-DD
  runDistanceKm: real('run_distance_km').notNull().default(0),
  runTimeMinutes: real('run_time_minutes').notNull().default(0),
  pushups: integer('pushups').notNull().default(0),
  pullups: integer('pullups').notNull().default(0),
  longJumpFeet: real('long_jump_feet').notNull().default(0),
  obstacleDone: boolean('obstacle_done').notNull().default(false),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_fitness_logs_user_date').on(t.userId, t.logDate),
]);

export const dailyTasks = pgTable('daily_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  taskDate: text('task_date').notNull(), // YYYY-MM-DD
  subjectSlug: text('subject_slug').notNull().default('general'),
  title: text('title').notNull(),
  plannedMinutes: integer('planned_minutes').notNull().default(60),
  status: text('status').notNull().default('pending'), // 'pending' | 'completed'
  priority: text('priority').notNull().default('normal'), // 'high' | 'normal'
  isSuggested: boolean('is_suggested').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (t) => [
  index('idx_daily_tasks_user_date').on(t.userId, t.taskDate),
]);

export const studentActivityHistory = pgTable('student_activity_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  eventType: text('event_type').notNull(),
  title: text('title').notNull(),
  detail: text('detail').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_activity_user').on(t.userId),
]);

export const supportRequests = pgTable('support_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportReplies = pgTable('support_replies', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id').references(() => supportRequests.id, { onDelete: 'cascade' }).notNull(),
  authorId: integer('author_id').references(() => users.id, { onDelete: 'set null' }),
  authorRole: text('author_role').notNull().default('admin'), // 'student' | 'admin'
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_support_replies_ticket').on(t.ticketId),
]);

export const eligibilityChecks = pgTable('eligibility_checks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  dob: text('dob').default(''),
  ageYears: real('age_years').notNull(),
  educationLevel: text('education_level').notNull(),
  aggregatePercent: real('aggregate_percent').notNull(),
  englishPercent: real('english_percent').notNull().default(0),
  mathsPercent: real('maths_percent').notNull().default(0),
  pcmAggregatePercent: real('pcm_aggregate_percent').notNull().default(0),
  heightCm: real('height_cm').notNull().default(170),
  weightKg: real('weight_kg').notNull().default(60),
  chestCm: real('chest_cm').notNull().default(77),
  bmi: real('bmi').notNull().default(20.8),
  isEmployed: boolean('is_employed').notNull().default(false),
  isUnmarried: boolean('is_unmarried').notNull().default(true),
  hasJeeMain: boolean('has_jee_main').notNull().default(false),
  eligibleCount: integer('eligible_count').notNull().default(0),
  resultsJson: jsonb('results_json').$type<Array<{ slug: string; title: string; status: string; reasons: string[]; nextAction: string }>>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_eligibility_user').on(t.userId),
]);

export const examDates = pgTable('exam_dates', {
  id: serial('id').primaryKey(),
  trackSlug: text('track_slug').notNull().default('all'),
  title: text('title').notNull(),
  cycleLabel: text('cycle_label').notNull(),
  examDate: text('exam_date').notNull(), // YYYY-MM-DD
  registrationWindow: text('registration_window').notNull(),
  sourceLabel: text('source_label').notNull().default('Join Indian Army Portal'),
  officialUrl: text('official_url').notNull().default('https://joinindianarmy.nic.in'),
  isVerified: boolean('is_verified').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const executives = pgTable('executives', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  designation: text('designation').notNull(),
  specialization: text('specialization').notNull(),
  phone: text('phone').notNull(),
  whatsapp: text('whatsapp').notNull(),
  email: text('email').notNull(),
  availabilityHours: text('availability_hours').notNull().default('Mon–Sat · 9:00 AM – 6:00 PM IST'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const executiveAssignments = pgTable('executive_assignments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  executiveId: integer('executive_id').references(() => executives.id, { onDelete: 'cascade' }).notNull(),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  category: text('category').notNull().default('Administrative notices'),
  trackSlug: text('track_slug').notNull().default('all'), // 'all' or specific track
  priority: text('priority').notNull().default('normal'), // 'important' | 'normal'
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notificationReads = pgTable('notification_reads', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  notificationId: integer('notification_id').references(() => notifications.id, { onDelete: 'cascade' }).notNull(),
  readAt: timestamp('read_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_notif_read_user').on(t.userId, t.notificationId),
]);

export const membershipRecords = pgTable('membership_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  status: text('status').notNull().default('in_progress'), // 'in_progress' | 'active_member'
  progressPercent: integer('progress_percent').notNull().default(0),
  stageBreakdown: jsonb('stage_breakdown').$type<Array<{ key: string; label: string; weight: number; completed: boolean; detail: string }>>().notNull().default([]),
  adminOverride: boolean('admin_override').notNull().default(false),
  overrideReason: text('override_reason').default(''),
  unlockedAt: timestamp('unlocked_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const documentChecklistItems = pgTable('document_checklist_items', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(), // 'Academic' | 'Identity' | 'Certificates' | 'Rally Day'
  title: text('title').notNull(),
  description: text('description').notNull(),
  isMandatory: boolean('is_mandatory').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const userDocumentStatus = pgTable('user_document_status', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  documentId: integer('document_id').references(() => documentChecklistItems.id, { onDelete: 'cascade' }).notNull(),
  isReady: boolean('is_ready').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_user_doc_status').on(t.userId, t.documentId),
]);

export const faqs = pgTable('faqs', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(), // 'Recruitment' | 'Eligibility' | 'Preparation' | 'Physical' | 'Platform'
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
  actorEmail: text('actor_email').default(''),
  action: text('action').notNull(),
  target: text('target').notNull(),
  detail: text('detail').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_audit_logs_created').on(t.createdAt),
]);

// ==================== PARTS 33–43: RECRUITMENT ASSISTANCE & SUBSCRIPTIONS ====================

export const recruitmentCategories = pgTable('recruitment_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortLabel: text('short_label').notNull().default(''),
  officialNotificationTitle: text('official_notification_title').notNull().default('Verify current cycle on joinindianarmy.nic.in'),
  eligibilityCriteria: text('eligibility_criteria').notNull().default(''),
  applicableDatesLabel: text('applicable_dates_label').notNull().default('To be announced officially'),
  applicationOpenDate: text('application_open_date').default(''),
  applicationCloseDate: text('application_close_date').default(''),
  requiredDocuments: jsonb('required_documents').$type<Array<{ key: string; title: string; formatGuidance: string; sizeGuidance: string; isMandatory: boolean }>>().notNull().default([]),
  officialPortalUrl: text('official_portal_url').notNull().default('https://joinindianarmy.nic.in'),
  applicationFeeInfo: text('application_fee_info').notNull().default('Confirm applicable fee in the official notification.'),
  examInfo: text('exam_info').notNull().default(''),
  admitCardInfo: text('admit_card_info').notNull().default(''),
  stageInfo: text('stage_info').notNull().default(''),
  lastVerifiedDate: text('last_verified_date').notNull().default(''),
  isVerified: boolean('is_verified').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptionPlans = pgTable('subscription_plans', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull().default(''),
  priceInr: integer('price_inr').notNull().default(0),
  validityDays: integer('validity_days').notNull().default(180),
  applicationLimit: integer('application_limit').notNull().default(0), // 0 = public/guides only
  supportLimitLabel: text('support_limit_label').notNull().default('Self-service guides'),
  benefits: jsonb('benefits').$type<string[]>().notNull().default([]),
  includesAssistance: boolean('includes_assistance').notNull().default(false),
  isPrioritySupport: boolean('is_priority_support').notNull().default(false),
  renewalPolicy: text('renewal_policy').notNull().default('Manual renewal prior to expiry; no automatic debit without explicit consent.'),
  cancellationPolicy: text('cancellation_policy').notNull().default('Cancel anytime from your dashboard; active access continues until period end.'),
  refundPolicy: text('refund_policy').notNull().default('Eligible refund requests reviewed within 7 business days if no executive filing work has commenced.'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  planId: integer('plan_id').references(() => subscriptionPlans.id, { onDelete: 'restrict' }).notNull(),
  status: text('status').notNull().default('pending_payment'), // 'pending_payment' | 'active' | 'expired' | 'cancelled' | 'refund_requested' | 'refunded'
  paymentProvider: text('payment_provider').notNull().default('razorpay'), // 'razorpay' | 'complimentary'
  providerOrderId: text('provider_order_id').default(''),
  providerPaymentId: text('provider_payment_id').default(''),
  amountInr: integer('amount_inr').notNull().default(0),
  invoiceNumber: text('invoice_number').notNull().default(''),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  isComplimentary: boolean('is_complimentary').notNull().default(false),
  grantedByAdminId: integer('granted_by_admin_id').references(() => users.id, { onDelete: 'set null' }),
  grantReason: text('grant_reason').default(''),
  cancelReason: text('cancel_reason').default(''),
  refundStatus: text('refund_status').notNull().default('none'), // 'none' | 'requested' | 'approved' | 'rejected' | 'processed'
  refundReason: text('refund_reason').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_subscriptions_user').on(t.userId),
]);

export const paymentTransactions = pgTable('payment_transactions', {
  id: serial('id').primaryKey(),
  subscriptionId: integer('subscription_id').references(() => subscriptions.id, { onDelete: 'set null' }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  planId: integer('plan_id').references(() => subscriptionPlans.id, { onDelete: 'restrict' }).notNull(),
  provider: text('provider').notNull().default('razorpay'),
  orderId: text('order_id').notNull().default(''),
  paymentId: text('payment_id').default(''),
  signatureVerified: boolean('signature_verified').notNull().default(false),
  amountInr: integer('amount_inr').notNull().default(0),
  currency: text('currency').notNull().default('INR'),
  status: text('status').notNull().default('created'), // 'created' | 'verified' | 'failed' | 'refunded'
  eventType: text('event_type').default('order.created'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_payment_tx_order').on(t.orderId),
  index('idx_payment_tx_user').on(t.userId),
]);

export const recruitmentApplications = pgTable('recruitment_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  categoryId: integer('category_id').references(() => recruitmentCategories.id, { onDelete: 'restrict' }).notNull(),
  executiveId: integer('executive_id').references(() => executives.id, { onDelete: 'set null' }),
  cycleLabel: text('cycle_label').notNull().default('2026–2027 Cycle'),
  applicationRefNumber: text('application_ref_number').default(''),
  assistanceStatus: text('assistance_status').notNull().default('assistance_requested'),
  officialPortalStatus: text('official_portal_status').notNull().default('not_submitted'),
  submissionConfirmed: boolean('submission_confirmed').notNull().default(false),
  studentConsentGiven: boolean('student_consent_given').notNull().default(false),
  studentConsentAt: timestamp('student_consent_at'),
  studentApprovalAt: timestamp('student_approval_at'),
  // Strictly non-credential applicant summary (no passwords, OTPs, or banking data)
  applicantSummary: jsonb('applicant_summary').$type<{
    fullName?: string;
    dob?: string;
    state?: string;
    district?: string;
    educationSummary?: string;
    contactEmail?: string;
    contactPhone?: string;
  }>().notNull().default({}),
  nextAction: text('next_action').notNull().default('Complete document readiness review with your assigned executive.'),
  importantDatesLabel: text('important_dates_label').default(''),
  correctionNote: text('correction_note').default(''),
  studentNotes: text('student_notes').default(''),
  executiveNotes: text('executive_notes').default(''),
  admitCardStatus: text('admit_card_status').notNull().default('pending_announcement'),
  callLetterStatus: text('call_letter_status').notNull().default('pending_announcement'),
  callLetterFileName: text('call_letter_file_name'),
  callLetterStoredPath: text('call_letter_stored_path'),
  callLetterUploadedAt: timestamp('call_letter_uploaded_at'),
  callLetterNote: text('call_letter_note').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_rec_apps_user').on(t.userId),
  index('idx_rec_apps_exec').on(t.executiveId),
]);

export const applicationDocuments = pgTable('application_documents', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id').references(() => recruitmentApplications.id, { onDelete: 'cascade' }).notNull(),
  docKey: text('doc_key').notNull(),
  docTitle: text('doc_title').notNull(),
  formatGuidance: text('format_guidance').notNull().default('PDF / JPG clear scan'),
  sizeGuidance: text('size_guidance').notNull().default('Typically 100 KB – 2 MB (verify notification)'),
  isMandatory: boolean('is_mandatory').notNull().default(true),
  status: text('status').notNull().default('not_submitted'), // 'not_submitted' | 'submitted_for_review' | 'under_verification' | 'correction_required' | 'verified' | 'not_applicable'
  studentNote: text('student_note').default(''),
  reviewerNote: text('reviewer_note').default(''),
  privateFileName: text('private_file_name').default(''),
  storedFilePath: text('stored_file_path').default(''),
  verifiedByUserId: integer('verified_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  verifiedAt: timestamp('verified_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_app_doc_key').on(t.applicationId, t.docKey),
]);

export const applicationEvents = pgTable('application_events', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id').references(() => recruitmentApplications.id, { onDelete: 'cascade' }).notNull(),
  actorRole: text('actor_role').notNull().default('system'), // 'student' | 'executive' | 'admin' | 'system'
  actorName: text('actor_name').notNull().default('System'),
  title: text('title').notNull(),
  detail: text('detail').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_app_events_app').on(t.applicationId),
]);

export const recruitmentUpdates = pgTable('recruitment_updates', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id').references(() => recruitmentCategories.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  updateType: text('update_type').notNull().default('notification'), // 'notification' | 'form_open' | 'form_close' | 'correction' | 'admit_card' | 'exam' | 'physical_test' | 'rally' | 'call_letter' | 'result' | 'merit_list'
  cycleLabel: text('cycle_label').notNull().default('2026–2027 Cycle'),
  summary: text('summary').notNull(),
  sourceName: text('source_name').notNull().default('Join Indian Army Official Portal'),
  officialUrl: text('official_url').notNull().default('https://joinindianarmy.nic.in'),
  publishedDate: text('published_date').notNull(),
  applicableDates: text('applicable_dates').default(''),
  lastVerifiedDate: text('last_verified_date').notNull(),
  isVerified: boolean('is_verified').notNull().default(false),
  isArchived: boolean('is_archived').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const admitCardAlerts = pgTable('admit_card_alerts', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id').references(() => recruitmentCategories.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  alertKind: text('alert_kind').notNull().default('admit_card'), // 'admit_card' | 'call_letter'
  cycleLabel: text('cycle_label').notNull().default('2026–2027 Cycle'),
  officialDownloadUrl: text('official_download_url').notNull().default('https://joinindianarmy.nic.in'),
  instructions: text('instructions').notNull(),
  requiredDocs: jsonb('required_docs').$type<string[]>().notNull().default([]),
  examReportingInfo: text('exam_reporting_info').default(''),
  lastVerifiedDate: text('last_verified_date').notNull(),
  isVerified: boolean('is_verified').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const admitCardAcknowledgements = pgTable('admit_card_acknowledgements', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  alertId: integer('alert_id').references(() => admitCardAlerts.id, { onDelete: 'cascade' }).notNull(),
  acknowledgedAt: timestamp('acknowledged_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_admit_ack_user_alert').on(t.userId, t.alertId),
]);

// ==================== COMPLETE LEARNING & EXAMINATION SYSTEM ====================

export const trackSubjects = pgTable('track_subjects', {
  id: serial('id').primaryKey(),
  trackSlug: text('track_slug').notNull(),
  subjectSlug: text('subject_slug').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
}, (t) => [
  uniqueIndex('uq_track_subject').on(t.trackSlug, t.subjectSlug),
]);

export const lmsLessons = pgTable('lms_lessons', {
  id: serial('id').primaryKey(),
  trackSlug: text('track_slug').notNull(),
  subjectSlug: text('subject_slug').notNull(),
  chapterId: integer('chapter_id').references(() => syllabusChapters.id, { onDelete: 'set null' }),
  lessonNumber: integer('lesson_number').notNull().default(1),
  title: text('title').notNull(),
  description: text('description').notNull(),
  objectives: jsonb('objectives').$type<string[]>().notNull().default([]),
  contentBody: text('content_body').notNull(),
  notesText: text('notes_text').default(''),
  difficulty: text('difficulty').notNull().default('Beginner'), // 'Beginner' | 'Intermediate' | 'Advanced'
  estimatedMinutes: integer('estimated_minutes').notNull().default(25),
  pdfMaterialId: integer('pdf_material_id').references(() => studyMaterials.id, { onDelete: 'set null' }),
  videoId: integer('video_id').references(() => youtubeVideos.id, { onDelete: 'set null' }),
  videoUrl: text('video_url').default(''),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_lms_lessons_track_subject').on(t.trackSlug, t.subjectSlug),
  index('idx_lms_lessons_chapter').on(t.chapterId),
]);

export const lessonProgress = pgTable('lesson_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  lessonId: integer('lesson_id').references(() => lmsLessons.id, { onDelete: 'cascade' }).notNull(),
  status: text('status').notNull().default('visited'), // 'visited' | 'completed' (never auto-completed on open)
  timeSpentMinutes: integer('time_spent_minutes').notNull().default(0),
  lastVisitedAt: timestamp('last_visited_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (t) => [
  uniqueIndex('uq_lesson_progress_user_lesson').on(t.userId, t.lessonId),
]);

export const questionBank = pgTable('question_bank', {
  id: serial('id').primaryKey(),
  questionType: text('question_type').notNull().default('single_mcq'), // 'single_mcq' | 'multiple_correct' | 'true_false' | 'fill_blank' | 'passage'
  questionText: text('question_text').notNull(),
  passageText: text('passage_text').default(''),
  optionsJson: jsonb('options_json').$type<Array<{ id: string; text: string }>>().notNull().default([]),
  correctAnswerJson: jsonb('correct_answer_json').$type<string[]>().notNull().default([]),
  explanation: text('explanation').notNull().default(''),
  trackSlug: text('track_slug').notNull().default('all'),
  subjectSlug: text('subject_slug').notNull(),
  chapterId: integer('chapter_id').references(() => syllabusChapters.id, { onDelete: 'set null' }),
  topic: text('topic').notNull().default('General'),
  difficulty: text('difficulty').notNull().default('Medium'), // 'Easy' | 'Medium' | 'Hard'
  language: text('language').notNull().default('English'),
  marks: real('marks').notNull().default(2),
  negativeMarks: real('negative_marks').notNull().default(0.5),
  sourceReference: text('source_reference').default('Sangharsh Battalion Verified Bank'),
  fingerprint: text('fingerprint').notNull().default(''),
  isVerified: boolean('is_verified').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_qb_track_subject').on(t.trackSlug, t.subjectSlug),
  index('idx_qb_fingerprint').on(t.fingerprint),
]);

export const questionAttempts = pgTable('question_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  questionId: integer('question_id').references(() => questionBank.id, { onDelete: 'cascade' }).notNull(),
  selectedAnswerJson: jsonb('selected_answer_json').$type<string[]>().notNull().default([]),
  isCorrect: boolean('is_correct').notNull().default(false),
  marksAwarded: real('marks_awarded').notNull().default(0),
  timeTakenSeconds: integer('time_taken_seconds').notNull().default(0),
  mode: text('mode').notNull().default('practice'), // 'practice' | 'random' | 'weak_topic' | 'review'
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_q_attempts_user_date').on(t.userId, t.createdAt),
  index('idx_q_attempts_question').on(t.questionId),
]);

export const mockTests = pgTable('mock_tests', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  testType: text('test_type').notNull().default('practice'), // 'full_length' | 'subject_wise' | 'chapter_wise' | 'topic_wise' | 'practice' | 'simulation'
  trackSlug: text('track_slug').notNull().default('all'),
  subjectSlug: text('subject_slug').default(''),
  chapterId: integer('chapter_id').references(() => syllabusChapters.id, { onDelete: 'set null' }),
  topic: text('topic').default(''),
  instructions: text('instructions').notNull().default('Read every question carefully before answering. Timer is enforced by the server.'),
  totalQuestions: integer('total_questions').notNull().default(10),
  durationMinutes: integer('duration_minutes').notNull().default(15),
  marksPerQuestion: real('marks_per_question').notNull().default(2),
  negativeMarks: real('negative_marks').notNull().default(0.5),
  passingMarks: real('passing_marks').notNull().default(8),
  totalMarks: real('total_marks').notNull().default(20),
  attemptLimit: integer('attempt_limit').notNull().default(0), // 0 = unlimited
  availableFrom: timestamp('available_from'),
  availableUntil: timestamp('available_until'),
  randomizeQuestions: boolean('randomize_questions').notNull().default(true),
  randomizeOptions: boolean('randomize_options').notNull().default(false),
  revealAnswersMode: text('reveal_answers_mode').notNull().default('after_submit'), // 'after_submit' | 'after_window' | 'never'
  multiSelectScoring: text('multi_select_scoring').notNull().default('exact'), // 'exact' | 'partial'
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_mock_tests_track').on(t.trackSlug),
]);

export const mockTestQuestions = pgTable('mock_test_questions', {
  id: serial('id').primaryKey(),
  testId: integer('test_id').references(() => mockTests.id, { onDelete: 'cascade' }).notNull(),
  questionId: integer('question_id').references(() => questionBank.id, { onDelete: 'cascade' }).notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  marksOverride: real('marks_override'),
  negativeMarksOverride: real('negative_marks_override'),
}, (t) => [
  uniqueIndex('uq_mock_test_question').on(t.testId, t.questionId),
]);

export const mockTestAttempts = pgTable('mock_test_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  testId: integer('test_id').references(() => mockTests.id, { onDelete: 'cascade' }).notNull(),
  status: text('status').notNull().default('in_progress'), // 'in_progress' | 'submitted' | 'auto_submitted'
  startedAt: timestamp('started_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  submittedAt: timestamp('submitted_at'),
  questionOrderJson: jsonb('question_order_json').$type<number[]>().notNull().default([]),
  optionOrderMapJson: jsonb('option_order_map_json').$type<Record<string, string[]>>().notNull().default({}),
  totalQuestions: integer('total_questions').notNull().default(0),
  correctCount: integer('correct_count').notNull().default(0),
  incorrectCount: integer('incorrect_count').notNull().default(0),
  unansweredCount: integer('unanswered_count').notNull().default(0),
  totalMarks: real('total_marks').notNull().default(0),
  obtainedMarks: real('obtained_marks').notNull().default(0),
  accuracyPercent: real('accuracy_percent').notNull().default(0),
  timeTakenSeconds: integer('time_taken_seconds').notNull().default(0),
  isPassed: boolean('is_passed').notNull().default(false),
  subjectBreakdownJson: jsonb('subject_breakdown_json').$type<Array<{
    subjectSlug: string;
    total: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    marksObtained: number;
    totalMarks: number;
    accuracyPercent: number;
  }>>().notNull().default([]),
  topicBreakdownJson: jsonb('topic_breakdown_json').$type<Array<{
    topic: string;
    subjectSlug: string;
    total: number;
    correct: number;
    incorrect: number;
    accuracyPercent: number;
  }>>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('idx_mt_attempts_user_test').on(t.userId, t.testId),
  index('idx_mt_attempts_user_status').on(t.userId, t.status),
]);

export const mockTestAnswers = pgTable('mock_test_answers', {
  id: serial('id').primaryKey(),
  attemptId: integer('attempt_id').references(() => mockTestAttempts.id, { onDelete: 'cascade' }).notNull(),
  questionId: integer('question_id').references(() => questionBank.id, { onDelete: 'cascade' }).notNull(),
  selectedAnswerJson: jsonb('selected_answer_json').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('not_visited'), // 'not_visited' | 'not_answered' | 'answered' | 'marked_for_review' | 'answered_marked_for_review'
  timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
  isCorrect: boolean('is_correct'),
  marksAwarded: real('marks_awarded'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('uq_mt_answer_attempt_question').on(t.attemptId, t.questionId),
]);

// ==================== FOUNDER PROFILE & DIRECT CONTACT ====================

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

export interface FounderQuestionHistoryEntry {
  actor: string;
  action: string;
  status: string;
  note: string;
  at: string;
}

export const founderProfile = pgTable('founder_profile', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  designation: text('designation').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile').notNull(),
  countryCode: text('country_code').notNull().default('+91'),
  photoUrl: text('photo_url').notNull().default(''),
  photoData: text('photo_data'),
  photoMime: text('photo_mime'),
  storyText: text('story_text').notNull(),
  achievementsJson: jsonb('achievements_json').$type<FounderAchievementCard[]>().notNull().default([]),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const founderQuestions = pgTable('founder_questions', {
  id: serial('id').primaryKey(),
  referenceNumber: text('reference_number').notNull().unique(),
  studentName: text('student_name').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile'),
  category: text('category').notNull(),
  question: text('question').notNull(),
  response: text('response'),
  internalNote: text('internal_note'),
  status: text('status').notNull().default('pending'), // 'pending' | 'in_progress' | 'answered' | 'closed'
  isArchived: boolean('is_archived').notNull().default(false),
  respondedBy: text('responded_by'),
  historyJson: jsonb('history_json').$type<FounderQuestionHistoryEntry[]>().notNull().default([]),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('idx_founder_questions_status').on(t.status),
  index('idx_founder_questions_category').on(t.category),
  index('idx_founder_questions_archived').on(t.isArchived),
  index('idx_founder_questions_created').on(t.createdAt),
]);

import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  admitCardAlerts,
  documentChecklistItems,
  examDates,
  executives,
  faqs,
  historyArticles,
  historyCategories,
  historyTimeline,
  mediaLibrary,
  notifications,
  preparationRoadmaps,
  recruitmentCategories,
  recruitmentTracks,
  recruitmentUpdates,
  studyMaterials,
  subjects,
  subscriptionPlans,
  syllabusChapters,
  welcomeContent,
  youtubeVideos,
} from './schema.ts';

const HERO_IMG = '/src/assets/images/hero_welcome_battalion_1798021165584.jpg';
const ARCHIVE_IMG = '/src/assets/images/history_legacy_archive_1798021164632.jpg';
const GD_IMG = '/src/assets/images/track_gd_training_1798021178727.jpg';
const TECH_IMG = '/src/assets/images/track_technical_lab_1798021165803.jpg';
const CLERK_IMG = '/src/assets/images/track_clerk_study_1798021164025.jpg';
const TRADES_IMG = '/src/assets/images/track_tradesman_workshop_1798021166116.jpg';

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed check error:', err);
    });
  }
  return seedPromise;
}

async function runSeed() {
  // 1. Welcome Content
  const existingWelcome = await db.select({ id: welcomeContent.id }).from(welcomeContent).limit(1);
  if (existingWelcome.length === 0) {
    await db.insert(welcomeContent).values({
      headline: 'WELCOME TO SANGHARSH BATTALION',
      subheadline: 'Your journey towards the Indian Army begins today.',
      introMessage:
        'Your dream deserves discipline. Your preparation starts here. Sangharsh Battalion brings together verified heritage archives, track-wise preparation roadmaps, structured study PDFs, curated video lessons, physical conditioning logs, and daily progress analytics in one focused workspace.',
      guidanceNote:
        'Complete the six-step induction below to personalize your study target, syllabus chapters, and daily preparation plan. You can revisit this welcome briefing at any time from your dashboard.',
      backgroundUrl: HERO_IMG,
    });
  }

  // 2. Subjects
  const subjectRows = [
    { slug: 'mathematics', name: 'Mathematics', description: 'Arithmetic, algebra, mensuration, geometry, and trigonometry fundamentals.', sortOrder: 1 },
    { slug: 'general-knowledge', name: 'General Knowledge', description: 'Indian history, geography, polity, defence awareness, and current affairs.', sortOrder: 2 },
    { slug: 'general-science', name: 'General Science', description: 'Physics, chemistry, and biology essentials aligned to entry exam syllabi.', sortOrder: 3 },
    { slug: 'reasoning', name: 'Logical Reasoning', description: 'Number series, coding-decoding, analogy, spatial and analytical reasoning.', sortOrder: 4 },
    { slug: 'english', name: 'English', description: 'Grammar, comprehension, vocabulary, sentence structure, and formal writing.', sortOrder: 5 },
    { slug: 'computer-science', name: 'Computer Science', description: 'Operating systems, spreadsheets, hardware fundamentals, and office automation.', sortOrder: 6 },
  ];
  for (const s of subjectRows) {
    await db.insert(subjects).values(s).onConflictDoNothing({ target: subjects.slug });
  }

  // 3. Recruitment Tracks (7 distinct tracks with verified role explanations)
  const trackRows = [
    {
      slug: 'agniveer-gd',
      title: 'Agniveer General Duty',
      shortCode: 'AG-GD',
      tagline: 'Frontline infantry, armour, artillery, and tactical field readiness.',
      coverImage: HERO_IMG,
      cardImage: GD_IMG,
      visualVariant: 'photo',
      backgroundOrigin:
        'The Agnipath entry pathway was introduced by the Government of India in June 2022 as a modern four-year engagement model. However, the General Duty soldier function itself descends directly from India’s earliest organized infantry and fighting arms developed over more than two centuries.',
      whyRoleExists:
        'General Duty soldiers form the operational core of the Indian Army across high-altitude borders, desert sectors, plains, and disaster-relief operations. Trained personnel ensure cohesive unit execution under demanding conditions.',
      dailyDuties: [
        'Physical conditioning, tactical drills, and weapons-handling proficiency.',
        'Field patrols, perimeter security, and mounted or dismounted movement.',
        'Operating infantry support equipment and radio communication basics.',
        'Participating in collective exercises and humanitarian assistance missions.',
      ],
      workingEnvironment:
        'Dynamic outdoor and garrison environments spanning Himalayan passes, western deserts, northeastern terrain, and peace stations across India.',
      skillsRequired: ['High aerobic endurance', 'Situational awareness', 'Team coordination', 'Mental resilience', 'Basic literacy & numeracy'],
      trainingExpectations:
        'Structured basic military training covering drill, physical fitness, fieldcraft, marksmanship, map reading, and regimental heritage before unit posting.',
      disciplineRequirements:
        'Strict adherence to daily routine, uniform standards, chain of command, safety protocols, and mutual respect across diverse regional backgrounds.',
      careerInfo:
        'Four-year engagement under the Agnipath scheme with structured skill certification and Seva Nidhi package. Up to 25% of each batch may be enrolled into regular cadre based on organizational requirements and performance, as notified officially.',
      eligibility: 'Indian citizens (or eligible Gorkha candidates from Nepal) meeting official domicile, medical, and character verification criteria issued in the current Join Indian Army notification.',
      educationQualification: 'Class 10th / Matric pass with minimum 45% marks in aggregate and 33% in each subject (for graded boards, minimum D grade in individual subjects and overall aggregate equivalent to C2/45%).',
      ageRequirements: '17½ to 21 years as specified in the active Recruitment Rally / CEE notification (always confirm exact cut-off dates on joinindianarmy.nic.in).',
      selectionProcess: ['Online Common Entrance Examination (CEE)', 'Physical Fitness Test (1.6 km run, beam pull-ups, zig-zag balance, 9 ft ditch)', 'Physical Measurement Test', 'Medical Examination', 'Final Merit List & Enrolment'],
      writtenExamPattern: 'Computer-based objective exam covering General Knowledge (15 Q), General Science (15 Q), Mathematics (15 Q), and Logical Reasoning (5 Q). Total: 50 questions, 100 marks, 60 minutes. Negative marking applies per notification.',
      physicalStandards: '1.6 km run (Group I under 5 min 30 sec / Group II 5 min 31–45 sec), 10 pull-ups for maximum marks, 9 feet ditch jump, and zig-zag balance.',
      medicalRequirements: 'Full medical assessment including visual acuity, dental points, hearing, cardiovascular health, flat-foot screening, and color vision standards.',
      syllabusSummary: [
        { subject: 'General Knowledge', topics: 'Indian history, geography, national awards, sports, Indian Armed Forces basics, abbreviations.' },
        { subject: 'General Science', topics: 'Physics laws, human body, nutrients, common diseases, basic chemistry concepts.' },
        { subject: 'Mathematics', topics: 'Number system, LCM/HCF, ratio, percentage, profit-loss, SI/CI, average, basic mensuration.' },
        { subject: 'Logical Reasoning', topics: 'Series, analogy, coding-decoding, direction sense, odd one out.' },
      ],
      historicalNote: 'While Agniveer is a post-2022 enrolment framework, its duties carry forward the infantry soldier heritage honored since the earliest regimental formations and post-1949 Indian Army traditions.',
      sources: ['Join Indian Army Official Portal (joinindianarmy.nic.in)', 'Ministry of Defence Press Information Bureau — Agnipath Scheme Notification (June 2022)'],
      sortOrder: 1,
    },
    {
      slug: 'agniveer-technical',
      title: 'Agniveer Technical',
      shortCode: 'AG-TECH',
      tagline: 'Radar, artillery systems, vehicles, electronics, and precision readiness.',
      coverImage: HERO_IMG,
      cardImage: TECH_IMG,
      visualVariant: 'photo',
      backgroundOrigin:
        'As modern armies transitioned from horse-drawn guns to mechanized vehicles, radios, radar, and missile systems in the 20th century, specialized technical arms (Artillery, Signals, EME, Engineers, Army Air Defence) grew indispensable. Agniveer Technical recruits into that technical tradition under the 2022 Agnipath framework.',
      whyRoleExists:
        'Modern military readiness depends on reliable machinery, communications, optics, and weapon platforms. Technical personnel maintain operational uptime in harsh climates where civilian workshops are unavailable.',
      dailyDuties: [
        'Preventive inspection and fault diagnosis of mechanical, electrical, and electronic equipment.',
        'Supporting field repair teams for vehicles, generators, radios, and optical instruments.',
        'Maintaining technical maintenance logs, spare-parts inventories, and calibration schedules.',
        'Applying electrical safety, diagnostic instrumentation, and schematic-reading protocols.',
      ],
      workingEnvironment:
        'Combination of garrison workshops, mobile field repair bays, signal centers, technical classrooms, and outdoor deployment sites.',
      skillsRequired: ['Physics & mathematics aptitude', 'Circuit and schematic reading', 'Systematic troubleshooting', 'Safety discipline', 'Documentation accuracy'],
      trainingExpectations:
        'Foundational military training followed by trade-specific technical instruction aligned to the assigned corps or arm.',
      disciplineRequirements:
        'High precision mindset: overlooking a single torque value, insulation check, or calibration record can affect team safety and mission readiness.',
      careerInfo:
        'Four-year engagement with recognized technical experience and Seva Nidhi package. Up to 25% eligible for consideration into regular cadre subject to official merit and policy.',
      eligibility: 'Candidates meeting Science-stream education standards, official age window, physical standards, and medical fitness requirements.',
      educationQualification: '10+2 / Intermediate in Science with Physics, Chemistry, Maths & English (min 50% aggregate, 40% in each subject) OR equivalent ITI / Diploma routes per active official notification.',
      ageRequirements: '17½ to 21 years as per current official rally notification cut-off dates.',
      selectionProcess: ['Online CEE (Technical)', 'Physical Fitness Test & Measurement', 'Medical Examination', 'Merit List & Technical Trade Allocation'],
      writtenExamPattern: '50 objective questions, 200 marks, 60 minutes: General Knowledge (10 Q), Mathematics (15 Q), Physics (15 Q), Chemistry (10 Q).',
      physicalStandards: '1.6 km run, pull-ups, 9 ft ditch, zig-zag balance per official height/chest/weight region chart.',
      medicalRequirements: 'Strict screening of color perception, eyesight, hearing acuity, limb mobility, and respiratory fitness for technical duties.',
      syllabusSummary: [
        { subject: 'Physics', topics: 'Laws of motion, work-energy, optics, electricity, magnetism, thermodynamics, semiconductors.' },
        { subject: 'Mathematics', topics: 'Algebra, matrices, trigonometry, coordinate geometry, calculus basics, probability.' },
        { subject: 'Chemistry', topics: 'Atomic structure, bonding, acids/bases, metals, electrochemistry, hydrocarbons.' },
        { subject: 'General Knowledge', topics: 'National defence institutions, current affairs, history, geography.' },
      ],
      historicalNote: 'Technical corps such as the Corps of Signals (1911) and Corps of Electronics and Mechanical Engineers (1943) laid the institutional backbone that today’s technical entrants serve.',
      sources: ['Join Indian Army Official Portal', 'Indian Army Corps of EME & Signals Historical Overviews'],
      sortOrder: 2,
    },
    {
      slug: 'agniveer-clerk',
      title: 'Agniveer Clerk / SKT',
      shortCode: 'AG-CLK',
      tagline: 'Records, logistics accounting, supply chains, and command administration.',
      coverImage: HERO_IMG,
      cardImage: CLERK_IMG,
      visualVariant: 'photo',
      backgroundOrigin:
        'Every organized military force depends on accurate ledgers, personnel records, pay accounts, ration accounting, and supply tracking. Clerk and Store Keeper Technical (SKT) roles evolved from early regimental writers and quartermaster offices into today’s computerized ERP and logistics administration teams.',
      whyRoleExists:
        'Without precise administration and store management, troops cannot receive timely rations, ammunition, equipment, leave records, or medical documentation. Clerks and SKTs keep the organizational backbone accountable.',
      dailyDuties: [
        'Drafting official correspondence, service records, and administrative reports.',
        'Managing computerized spreadsheets, databases, and inventory control ledgers.',
        'Tracking receipt, storage, preservation, and issue of unit stores and spares.',
        'Supporting auditing, documentation compliance, and quartermaster coordination.',
      ],
      workingEnvironment:
        'Structured battalion offices, headquarters cells, depot stores, and logistics hubs—often working alongside command staff with occasional field HQ deployments.',
      skillsRequired: ['English comprehension & drafting', 'Computer literacy & typing accuracy', 'Numerical precision', 'Confidentiality & ethics', 'Record organization'],
      trainingExpectations:
        'Basic military training followed by specialized clerical, accounting, computer office automation, and store-keeping procedures.',
      disciplineRequirements:
        'Upholding information security, zero tolerance for record tampering, punctuality with returns and audits, and calm multitasking under deadlines.',
      careerInfo:
        'Four-year engagement under Agnipath with transferable administration, IT, and supply-chain skills, plus eligibility for regular cadre retention per official policy.',
      eligibility: 'Candidates fulfilling official education, minimum English/Maths marks, typing test (where applicable), and medical standards.',
      educationQualification: '10+2 / Intermediate pass in any stream (Arts, Commerce, Science) with minimum 60% aggregate and 50% in each subject; 50% in English and Maths/Accounts/Book Keeping in Class 12th.',
      ageRequirements: '17½ to 21 years per active official recruitment notification.',
      selectionProcess: ['Online CEE (Clerk / SKT)', 'Typing Test (where notified)', 'Physical Fitness & Measurement Test', 'Medical Examination', 'Final Merit List'],
      writtenExamPattern: 'Part I: GK (5 Q), General Science (5 Q), Maths (10 Q), Computer Science (5 Q). Part II: General English (25 Q). Total: 50 questions, 200 marks.',
      physicalStandards: 'Standard qualifying 1.6 km run, pull-ups, 9 ft ditch, zig-zag balance with regional height standards (slightly lower minimum height than GD in most regions).',
      medicalRequirements: 'Full medical exam with attention to vision suitable for computer and documentation work alongside field readiness.',
      syllabusSummary: [
        { subject: 'English', topics: 'Comprehension passages, tenses, prepositions, active/passive voice, direct/indirect speech, synonyms/antonyms.' },
        { subject: 'Computer Science', topics: 'MS Office equivalents, hardware/software, memory units, networking basics, operating systems.' },
        { subject: 'Mathematics', topics: 'Commercial arithmetic, ratio, percentages, profit-loss, algebra, statistics.' },
        { subject: 'GK & Science', topics: 'Current affairs, Indian polity, physics/biology essentials.' },
      ],
      historicalNote: 'Organized supply and clerical functions trace back to the Quartermaster General and Army Service Corps heritage, adapting continuously from paper ledgers to digital logistics systems.',
      sources: ['Join Indian Army — Clerk / SKT Eligibility & CEE Pattern', 'Indian Army Service Corps Heritage Documentation'],
      sortOrder: 3,
    },
    {
      slug: 'agniveer-tradesman',
      title: 'Agniveer Tradesman',
      shortCode: 'AG-TRD',
      tagline: 'Essential unit sustenance, culinary care, sanitation, craft, and upkeep.',
      coverImage: HERO_IMG,
      cardImage: TRADES_IMG,
      visualVariant: 'photo',
      backgroundOrigin:
        'Historically, regiments always relied on skilled non-combat and support trades—cooks, tailors, equipment repairers, musicians, stewards, and hygiene staff—to maintain morale, health, and self-sufficiency in remote camps and long deployments.',
      whyRoleExists:
        'Soldiers operating at high altitudes or on continuous duty depend on hygienic meals, repaired gear, clean living quarters, and well-maintained unit facilities. Tradesmen directly sustain combat effectiveness.',
      dailyDuties: [
        'Performing specialized trade duties (chef, steward, dresser, tailor, washer, equipment repairer, housekeeper, musician, etc.).',
        'Maintaining hygiene, food-safety, and tool-care standards in both garrison and field kitchens.',
        'Supporting camp setup, logistics preparation, and ceremonial unit activities.',
        'Completing routine guard duties and physical readiness sessions alongside trade shifts.',
      ],
      workingEnvironment:
        'Unit cookhouses, officer/JCO messes, workshops, field camps, and ceremonial parade grounds depending on allotted trade.',
      skillsRequired: ['Hands-on practical skill', 'Hygiene & safety discipline', 'Physical stamina', 'Reliability under shift schedules', 'Team spirit'],
      trainingExpectations:
        'Basic military training combined with trade proficiency evaluation and practical hygiene/equipment instruction.',
      disciplineRequirements:
        'Consistency in daily routine, cleanliness standards, respect for shared unit spaces, and readiness to adapt to field conditions.',
      careerInfo:
        'Four-year engagement providing practical vocational certification, discipline, and Seva Nidhi benefits, with regular cadre consideration as per official policy.',
      eligibility: 'Class 8th or Class 10th pass candidates depending on the specific trade category listed in the active rally notification.',
      educationQualification: 'Class 10th simple pass (or Class 8th pass for House Keeper & Mess Keeper trades) with minimum 33% in each subject.',
      ageRequirements: '17½ to 21 years as specified in the active notification.',
      selectionProcess: ['Online CEE (Tradesman)', 'Physical Fitness Test & Measurement', 'Medical Examination', 'Merit List & Trade Allocation'],
      writtenExamPattern: '50 objective questions, 100 marks, 60 minutes: General Knowledge (15 Q), Logical Reasoning (5 Q), General Science (15 Q), Mathematics (15 Q).',
      physicalStandards: '1.6 km run, pull-ups, 9 ft ditch, and zig-zag balance per official rally standards.',
      medicalRequirements: 'Full medical exam ensuring physical endurance and freedom from communicable diseases.',
      syllabusSummary: [
        { subject: 'General Knowledge', topics: 'Static GK, Indian geography, history, national symbols, defence basics.' },
        { subject: 'General Science', topics: 'Hygiene, nutrition, everyday physics, basic chemistry, biology.' },
        { subject: 'Mathematics', topics: 'Basic arithmetic, fractions, decimals, percentage, averages, unitary method.' },
        { subject: 'Logical Reasoning', topics: 'Number series, pattern recognition, analogy.' },
      ],
      historicalNote: 'Support trades evolved organically within every regiment since the 18th century to sustain self-contained army battalions on campaign and in peace stations.',
      sources: ['Join Indian Army Official Recruitment Notifications (Tradesman 8th & 10th)'],
      sortOrder: 4,
    },
    {
      slug: 'soldier-gd',
      title: 'Soldier General Duty',
      shortCode: 'SOL-GD',
      tagline: 'Foundational legacy infantry standard and regular-cadre physical benchmarks.',
      coverImage: HERO_IMG,
      cardImage: '',
      visualVariant: 'plate-soldier',
      backgroundOrigin:
        'Soldier General Duty represents the longstanding regular-enrolment benchmark used for decades across India’s infantry, artillery, and armoured regiments before the introduction of the Agnipath entry pathway in 2022, and remains widely referenced for understanding syllabus heritage and physical preparation.',
      whyRoleExists:
        'It defines the classic all-round soldier archetype: combining physical endurance, field discipline, tactical execution, and unit cohesion across every operational command.',
      dailyDuties: [
        'Tactical infantry drills, weapon cleaning, and live-fire training cycles.',
        'Long-range patrolling, navigation, and terrain acclimatization.',
        'Guard duties, physical endurance routines, and field fortification tasks.',
        'Civil-military humanitarian support during floods, earthquakes, and rescue operations.',
      ],
      workingEnvironment:
        'Peace garrisons, forward field areas, high-altitude sectors, and joint training ranges.',
      skillsRequired: ['Endurance running', 'Map reading & navigation', 'Weapon safety discipline', 'Stress tolerance', 'Camaraderie'],
      trainingExpectations:
        'Intensive regimental centre training building physical stamina, military ethics, battlecraft, and unit traditions over multiple months.',
      disciplineRequirements:
        'Zero-compromise integrity, chain-of-command obedience, uniform pride, and steadfast teamwork.',
      careerInfo:
        'Historical regular-cadre model with progressive promotions from Sepoy through Naik, Havildar, Naib Subedar, Subedar, and Subedar Major. Always verify active recruitment pathways on joinindianarmy.nic.in (most fresh Soldier GD vacancies now run via Agniveer GD).',
      eligibility: 'Educational and physical criteria mirror foundational Matric GD norms; refer strictly to current official notifications for active intake rules.',
      educationQualification: 'Class 10th / Matric with 45% aggregate and 33% per subject (subject to board/region relaxation rules in official notifications).',
      ageRequirements: 'Historically 17½ to 21 years for Soldier GD; consult active notifications for any special category or territorial variations.',
      selectionProcess: ['Verify active notification pathway (e.g., Agniveer GD / Women Military Police / Territorial Army)', 'Written Examination (CEE)', 'Physical Fitness & Measurement', 'Medical Review'],
      writtenExamPattern: 'Reference GD blueprint: 50 MCQs spanning GK, General Science, Mathematics, and Reasoning.',
      physicalStandards: '1.6 km run benchmark under 5:30 (Group I), 10 pull-ups, 9 ft ditch, zig-zag balance.',
      medicalRequirements: 'Comprehensive Class-I medical fitness standards applicable to combat arms.',
      syllabusSummary: [
        { subject: 'General Knowledge', topics: 'Indian heritage, geography, military history, civics, current events.' },
        { subject: 'General Science', topics: 'Core Class 8–10 physics, chemistry, and human biology.' },
        { subject: 'Mathematics', topics: 'Arithmetic, percentages, mensuration, algebra basics.' },
        { subject: 'Logical Reasoning', topics: 'Verbal and non-verbal reasoning basics.' },
      ],
      historicalNote: 'Preserved in Sangharsh Battalion as a curriculum reference alongside Agniveer GD so students understand both the historical regular-cadre standard and current entry notifications.',
      sources: ['Indian Army Official Heritage Archives', 'Join Indian Army Portal'],
      sortOrder: 5,
    },
    {
      slug: 'technical-entry',
      title: 'Technical Entry (TES / TGC)',
      shortCode: 'TECH-ENT',
      tagline: 'Commissioned engineering officer pathways in combat engineering and systems.',
      coverImage: HERO_IMG,
      cardImage: '',
      visualVariant: 'plate-tech-entry',
      backgroundOrigin:
        'As defence forces adopted complex bridges, power grids, armored vehicles, telecommunications, and cyber infrastructure, the Indian Army formalized direct technical officer entries such as the Technical Entry Scheme (TES after 10+2) and Technical Graduate Course (TGC after B.E./B.Tech).',
      whyRoleExists:
        'Technical officers combine engineering judgment with leadership—planning military infrastructure, designing communications networks, maintaining complex fleets, and commanding technical teams under operational stress.',
      dailyDuties: [
        'Leading platoons, workshops, engineering construction units, or signal detachments.',
        'Translating operational needs into engineering designs, maintenance plans, and resource budgets.',
        'Supervising technical safety, quality assurance, and equipment lifecycle management.',
        'Mentoring soldiers and making accountable command decisions.',
      ],
      workingEnvironment:
        'Engineering regiments, border road/bridge construction zones, signal hubs, R&D interfaces, and training academies (IMA Dehradun / CME Pune / MCTE Mhow / MCEME Secunderabad).',
      skillsRequired: ['Engineering fundamentals', 'Officer-like leadership qualities', 'Analytical communication', 'Decision-making under pressure', 'Physical fitness'],
      trainingExpectations:
        'Four-year engineering and military curriculum under TES (via OTA Gaya / Cadet Training Wings) or one-year pre-commission training at IMA Dehradun for graduate entries, subject to current official notification.',
      disciplineRequirements:
        'Command accountability, ethical resource stewardship, intellectual rigor, and leading from the front.',
      careerInfo:
        'Permanent Commission officer pathway (subject to official scheme terms) progressing from Lieutenant upward, with opportunities for postgraduate technical specialization.',
      eligibility: 'Unmarried Indian citizens meeting PCM/JEE Main (for TES) or B.E./B.Tech degree (for TGC) criteria specified in the current official notification.',
      educationQualification: 'TES: 10+2 with PCM (typically min 60%) + valid JEE Main appearance as notified. TGC: Engineering degree in notified discipline.',
      ageRequirements: 'TES: 16½ to 19½ years. TGC: 20 to 27 years (always verify exact DOB window in official notification).',
      selectionProcess: ['Online Application & Cut-off Shortlisting', 'SSB Interview (5-day assessment: Screening, Psychology, GTO, Personal Interview, Conference)', 'Medical Examination', 'All-India Merit List'],
      writtenExamPattern: 'No separate Army written test for TES/TGC (shortlisting via JEE Main / engineering marks), followed by rigorous 5-day Services Selection Board (SSB) evaluation.',
      physicalStandards: 'Officer-level height, weight, stamina, and obstacle proficiency assessed during SSB and academy training.',
      medicalRequirements: 'Special Medical Board standards for commissioned officers including vision, hearing, and systemic health.',
      syllabusSummary: [
        { subject: 'SSB Preparation', topics: 'OIR reasoning, PPDT narration, thematic psychology readiness, GTO group tasks, personal interview clarity.' },
        { subject: 'Technical Core', topics: 'Engineering fundamentals aligned to Civil, Mechanical, Electrical, ECE, or Computer Science.' },
        { subject: 'Current Affairs', topics: 'Geopolitics, Indian defence modernization, national economy, science & technology.' },
        { subject: 'English', topics: 'Clear spoken and written expression, group discussion poise, lecturette structure.' },
      ],
      historicalNote: 'Technical officer training institutions such as the College of Military Engineering (CME Pune) and Military College of Telecommunication Engineering (MCTE Mhow) anchor decades of Indian military engineering excellence.',
      sources: ['Join Indian Army — TES & TGC Official Notifications', 'Directorate General of Recruiting Guidelines'],
      sortOrder: 6,
    },
    {
      slug: 'territorial-army',
      title: 'Territorial Army',
      shortCode: 'TA-RES',
      tagline: 'Citizen-soldier reserve force serving nation alongside civilian careers.',
      coverImage: HERO_IMG,
      cardImage: '',
      visualVariant: 'plate-territorial',
      backgroundOrigin:
        'The Indian Territorial Army (TA) was raised in its modern form following the Territorial Army Act of 1948 and formally inaugurated on 9 October 1949 by India’s first Governor-General, C. Rajagopalachari. It continues a tradition of volunteer citizen-soldiers supporting the regular Army when needed.',
      whyRoleExists:
        'The Territorial Army relieves the regular Army of static duties, assists civil administration during natural calamities and emergencies, and provides essential specialized units (Railways, Ecological Battalions, Oil Sector, Cyber, and Infantry).',
      dailyDuties: [
        'Completing mandatory annual training camps (typically two months of embodied training each year for non-departmental units).',
        'Serving in emergency mobilization, disaster relief, ecological restoration, or static security duties when embodied.',
        'Balancing primary civilian profession with military readiness and physical fitness.',
      ],
      workingEnvironment:
        'Dual-life structure: civilian workplace for most of the year, transitioning to military unit camps, ecological planting zones, or national service locations during embodiment.',
      skillsRequired: ['Gainful civilian employment stability', 'Leadership & adaptability', 'Time management', 'Physical endurance', 'Civic commitment'],
      trainingExpectations:
        'Recruit/basic military training upon commissioning or enrolment, followed by annual training camps and refresher drills.',
      disciplineRequirements:
        'Maintaining officer/soldier conduct in both civilian life and active military embodiment.',
      careerInfo:
        'Part-time service model for gainfully employed citizens (both officer and other-rank entries where notified). Embodied service earns pay and allowances equivalent to regular Army ranks.',
      eligibility: 'Indian citizens (men and women per current officer notification) who are gainfully employed or self-employed and meet medical/physical standards.',
      educationQualification: 'TA Officer: Graduate in any discipline from a recognized university. Other Ranks: per respective TA zonal recruitment rally notification.',
      ageRequirements: 'TA Officer: 18 to 42 years on date of application (always verify active official advertisement).',
      selectionProcess: ['Written Examination (Reasoning, Elementary Maths, GK, English for Officers)', 'Preliminary Interview Board (PIB)', 'SSB Interview', 'Medical Board & Merit List'],
      writtenExamPattern: 'Officer Exam: Paper 1 (Reasoning & Elementary Maths) and Paper 2 (General Knowledge & English), objective format.',
      physicalStandards: 'Physical fitness assessed during recruitment rally (for OR) and academy/training standards (for Officers).',
      medicalRequirements: 'Medical fitness equivalent to SHAPE-1 category standards without disqualifying chronic conditions.',
      syllabusSummary: [
        { subject: 'Logical Reasoning', topics: 'Series, syllogisms, data interpretation, coding, blood relations, spatial puzzles.' },
        { subject: 'Mathematics', topics: 'Arithmetic, algebra, trigonometry, geometry, mensuration, statistics.' },
        { subject: 'General Knowledge', topics: 'Indian polity, history, geography, economy, ecology, current events.' },
        { subject: 'English', topics: 'Reading comprehension, grammar, vocabulary, error spotting, para-jumbles.' },
      ],
      historicalNote: 'Territorial Army Ecological Task Forces have planted tens of millions of trees across degraded hills and deserts, and TA units have served with distinction during 1962, 1965, 1971, and major national relief missions.',
      sources: ['Territorial Army Act, 1948', 'Official Territorial Army Portal (jointerritorialarmy.gov.in)'],
      sortOrder: 7,
    },
  ];

  for (const t of trackRows) {
    await db.insert(recruitmentTracks).values(t).onConflictDoNothing({ target: recruitmentTracks.slug });
  }

  // 4. Preparation Roadmaps
  const existingRoadmaps = await db.select({ id: preparationRoadmaps.id }).from(preparationRoadmaps).limit(1);
  if (existingRoadmaps.length === 0) {
    const roadmapTemplates = [
      { phaseNumber: 1, title: 'Foundation & Habit Building', durationLabel: 'Weeks 1–4', focusAreas: ['Daily 1.6 km aerobic base', 'NCERT basics in Maths & Science', 'Track syllabus audit'], milestones: ['Consistent morning routine', 'Baseline timed run logged', 'Core concepts PDF read'] },
      { phaseNumber: 2, title: 'Concept Mastery & Speed', durationLabel: 'Weeks 5–8', focusAreas: ['Chapter-wise MCQ drills', 'Interval running & pull-up progression', 'Weekly GK revision notes'], milestones: ['65% syllabus chapters complete', 'Sub-6:00 min 1.6 km trial', 'First full mock test completed'] },
      { phaseNumber: 3, title: 'Test Simulation & Peak Fitness', durationLabel: 'Weeks 9–12', focusAreas: ['Timed full-length CEE mock tests', 'Error-log revision of weak topics', 'Medical & document checklist verification'], milestones: ['100% syllabus coverage', 'Target run time consistently met', 'All original documents verified'] },
    ];
    for (const track of trackRows) {
      for (const r of roadmapTemplates) {
        await db.insert(preparationRoadmaps).values({
          trackSlug: track.slug,
          phaseNumber: r.phaseNumber,
          title: r.title,
          durationLabel: r.durationLabel,
          focusAreas: r.focusAreas,
          milestones: r.milestones,
        });
      }
    }
  }

  // 5. History Categories
  const categoryRows = [
    { slug: 'origins-heritage', name: 'Origins & Pre-Independence', description: 'Institutional formation before 1947 and early military modernization.', sortOrder: 1 },
    { slug: 'independence-modern', name: 'Independence & Modern Era', description: 'The 1947 transition, Army Day 1949, major operations, and modern doctrine.', sortOrder: 2 },
    { slug: 'training-technology', name: 'Training & Technology', description: 'Academies, instructional heritage, and modernization of equipment.', sortOrder: 3 },
    { slug: 'traditions-values', name: 'Traditions, Leaders & Honours', description: 'Regimental heritage, verified gallantry awards, leaders, and values.', sortOrder: 4 },
  ];
  for (const c of categoryRows) {
    await db.insert(historyCategories).values(c).onConflictDoNothing({ target: historyCategories.slug });
  }
  const catRecords = await db.select().from(historyCategories);
  const catId = (slug: string) => catRecords.find((c) => c.slug === slug)?.id ?? null;

  // 6. All 14 History Articles requested in Part 23 (historically accurate, verified facts vs interpretation)
  const articles = [
    {
      categoryId: catId('origins-heritage'),
      slug: 'origins-of-the-indian-army',
      title: 'Origins of the Indian Army',
      eraLabel: '1776 – 1895',
      introduction: 'The institutional roots of the modern Indian Army lie in the Military Department established in Kolkata in 1776 and the three Presidency Armies of Bengal, Madras, and Bombay.',
      body: 'In 1776, a Military Department was created within the administration of the East India Company in Calcutta (now Kolkata) to record and coordinate orders issued by various military formations. Over the next century, the separate Bengal, Madras, and Bombay Presidency Armies evolved their own recruitment structures, training traditions, and regimental identities.\n\nFollowing the reorganization of the 1860s and decades of debate over unified command, the three Presidency Armies were formally amalgamated in April 1895 into a single British Indian Army organized into four regional commands: Punjab, Bengal, Madras, and Bombay.',
      verifiedDates: '1776: Military Department created in Kolkata · April 1895: Unification of Presidency Armies',
      historicalBackground: 'Prior to 1895, South Asian regions fielded separate armies under distinct presidencies with differing logistics, staff procedures, and command chains.',
      significance: 'The 1895 unification established the unified command model, regimental numbering concepts, and centralized staff traditions inherited in 1947.',
      keyFacts: ['The Military Department began functioning in Kolkata in 1776.', 'Three Presidency Armies operated separately until 1895.', 'Several current infantry regiments trace lineage to 18th- and 19th-century units.'],
      factVsInterpretation: 'Historical Fact: Unification occurred in 1895. Interpretation: Historians view unification as both an administrative efficiency measure and a strategic consolidation for imperial frontier defence.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 1 — Illustrative archival composition reflecting early monumental stone parade grounds and marching formations.',
      sources: ['Imperial Gazetteer of India (Military Administration)', 'Indian Army Official History Overview (indianarmy.nic.in)'],
      readMinutes: 6,
      sortOrder: 1,
    },
    {
      categoryId: catId('origins-heritage'),
      slug: 'development-before-independence',
      title: 'Historical Development Before Independence',
      eraLabel: '1902 – 1945',
      introduction: 'Between the Kitchener Reforms and the end of World War II, the army transformed into one of the largest volunteer forces in recorded history.',
      body: 'In 1902–1903, Lord Kitchener reorganized the army into a unified field-force structure, emphasizing standardized divisional training and centralized supply.\n\nDuring World War I (1914–1918), over 1.3 million Indian soldiers served across Europe, East Africa, Mesopotamia, and Gallipoli. In World War II (1939–1945), more than 2.5 million Indian volunteers formed the largest all-volunteer army in history, fighting in North Africa, Italy, Burma, and Southeast Asia. Equally pivotal, the Indian Military Academy (IMA) opened at Dehradun in 1932 to train Indian Commissioned Officers.',
      verifiedDates: '1902: Kitchener Reforms · 1914–1918: World War I · 1932: IMA Dehradun founded · 1939–1945: World War II',
      historicalBackground: 'Global conflicts accelerated demand for mechanized warfare, modern artillery, signals, and Indian officer leadership.',
      significance: 'Operational experience in two World Wars and officer commissioning at IMA Dehradun gave independent India a battle-tested, professionally structured military core.',
      keyFacts: ['Over 1.3 million Indian personnel served in World War I.', 'Over 2.5 million volunteers served in World War II.', 'IMA Dehradun inaugurated in December 1932.'],
      factVsInterpretation: 'Historical Fact: Volunteer totals and IMA founding date are documented in war records. Interpretation: Scholars examine both professional pride and the complex political context of serving under colonial rule.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 2 — Heritage study evoking early 20th-century garrison drill and training discipline.',
      sources: ['Commonwealth War Graves Commission Records', 'Indian Military Academy Dehradun Archival Summary'],
      readMinutes: 7,
      sortOrder: 2,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'indian-army-during-independence',
      title: 'Indian Army During the Independence Period',
      eraLabel: '1947 – 1948',
      introduction: 'Independence in August 1947 brought the immense administrative task of dividing regiments, stores, and personnel while simultaneously responding to the Jammu & Kashmir crisis.',
      body: 'Following the Indian Independence Act of 1947, the Armed Forces Reconstitution Committee oversaw the division of personnel, regimental centres, equipment, and depots between India and Pakistan—roughly on a two-to-one ratio for major assets. Amid the upheaval of Partition, military units carried out wide-scale humanitarian escort and relief duties.\n\nIn October 1947, armed raiders entered Jammu and Kashmir. Following the Instrument of Accession signed by Maharaja Hari Singh on 26 October 1947, Indian Army troops were airlifted to Srinagar on 27 October 1947 to defend the valley.',
      verifiedDates: '15 August 1947: Independence · 26 October 1947: Instrument of Accession · 27 October 1947: Airlift to Srinagar',
      historicalBackground: 'Transitioning a unified subcontinental force into two national armies occurred within a compressed timeline of weeks.',
      significance: 'The swift reorganization and airlift demonstrated remarkable institutional steadiness under unprecedented political and humanitarian pressure.',
      keyFacts: ['1st Battalion, Sikh Regiment was among the first units airlifted to Srinagar on 27 October 1947.', 'A ceasefire took effect on 1 January 1949 under UN mediation.'],
      factVsInterpretation: 'Historical Fact: Airlift and ceasefire dates are officially recorded. Interpretation: Military historians highlight rapid logistical improvisation as a defining early test for independent India.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 3 — Archival-style composition marking the 1947–48 transition period.',
      sources: ['Official History of Operations in Jammu & Kashmir 1947–48 (MoD History Division)'],
      readMinutes: 6,
      sortOrder: 3,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'formation-after-independence',
      title: 'Formation and Development After Independence',
      eraLabel: '1949 – 1960',
      introduction: 'On 15 January 1949, Lieutenant General K.M. Cariappa became the first Indian Commander-in-Chief of the Indian Army—a date celebrated every year as Army Day.',
      body: 'Transferring top operational command from General Sir Roy Bucher to Lt. Gen. K.M. Cariappa on 15 January 1949 completed the Indianization of the Army’s supreme leadership. When India became a Republic on 26 January 1950, the prefix “Royal” was dropped from regimental titles, the Constitution placed the Armed Forces under democratic civilian authority with the President as Supreme Commander, and new Indian gallantry medals were instituted.',
      verifiedDates: '15 January 1949: First Indian C-in-C (Army Day) · 26 January 1950: Republic Day & new gallantry honours',
      historicalBackground: 'Post-1949 reforms centered on building self-reliant officer academies, doctrine, and civilian-military constitutional norms.',
      significance: 'Anchored the Indian Army firmly within India’s democratic constitutional framework.',
      keyFacts: ['15 January is celebrated annually as Indian Army Day.', 'The President of India serves as Supreme Commander of the Armed Forces.'],
      factVsInterpretation: 'Historical Fact: Dates of command transfer and Republic transition are constitutional record. Interpretation: Historians note how apolitical professionalism became one of the institution’s strongest pillars.',
      imageUrl: HERO_IMG,
      imageCaption: 'Fig. 4 — Dawn training discipline carrying forward the post-1949 institutional ethos.',
      sources: ['Gazette of India (26 January 1950)', 'Indian Army Official Portal'],
      readMinutes: 5,
      sortOrder: 4,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'major-milestones',
      title: 'Major Milestones in Indian Army History',
      eraLabel: '1949 – 2022',
      introduction: 'A concise chronological view of doctrinal, institutional, and operational landmarks shaping the modern force.',
      body: 'Key milestones include the inauguration of Army Day (1949), establishment of the National Defence Academy at Khadakwasla (formal inauguration December 1954 / courses 1955), creation of the Officers Training Academy in Chennai (1963), the creation of the post of Chief of Defence Staff (first appointed 1 January 2020), and the introduction of the Agnipath enrolment scheme (June 2022).',
      verifiedDates: '1949 · 1954/55 · 1963 · 1971 · 1984 · 1999 · 2020 · 2022',
      historicalBackground: 'Each decade responded to changing terrain challenges, joint-services needs, and technological shifts.',
      significance: 'Shows steady institutional adaptation from post-colonial reorganization to joint-service modernization.',
      keyFacts: ['NDA Khadakwasla trains cadets of all three services together.', 'General Bipin Rawat became India’s first Chief of Defence Staff on 1 January 2020.'],
      factVsInterpretation: 'Historical Fact: Institutional establishment dates are recorded in government notifications. Interpretation: Defence analysts track these milestones as steps toward tri-service integration.',
      imageUrl: HERO_IMG,
      imageCaption: 'Fig. 5 — Continuous mountain readiness across generations of soldiers.',
      sources: ['Ministry of Defence Annual Reports', 'National Defence Academy Official Archive'],
      readMinutes: 5,
      sortOrder: 5,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'important-operations',
      title: 'Important Military Operations and Historical Events',
      eraLabel: '1947 – 1999',
      introduction: 'Verified historical overview of major operations that shaped India’s security doctrine and terrain readiness.',
      body: 'Major documented operations include:\n• 1947–48 Jammu & Kashmir Operations: Rapid airlift and high-altitude defence.\n• 1962 Sino-Indian War: Prompted major modernization of mountain warfare divisions and training.\n• 1965 Indo-Pak War: Large-scale armoured and infantry engagements across the western front.\n• 1971 Liberation War: Coordinated tri-service campaign culminating in the Instrument of Surrender at Dhaka on 16 December 1971 (Vijay Diwas) and the birth of Bangladesh.\n• 1984 Operation Meghdoot: Deployment on the Siachen Glacier, widely recognized as the world’s highest battlefield.\n• 1999 Operation Vijay (Kargil): High-altitude mountain recovery completed on 26 July 1999 (Kargil Vijay Diwas).',
      verifiedDates: '16 Dec 1971: Vijay Diwas · 13 Apr 1984: Operation Meghdoot · 26 Jul 1999: Kargil Vijay Diwas',
      historicalBackground: 'India’s geography spans coastal plains, arid deserts, dense riverine deltas, and peaks exceeding 5,000 metres.',
      significance: 'Directly drove development of specialized mountain corps, winter clothing logistics, and joint Army–Air Force–Navy planning.',
      keyFacts: ['Over 93,000 personnel surrendered in East Pakistan on 16 December 1971.', 'Kargil Vijay Diwas is commemorated annually on 26 July.'],
      factVsInterpretation: 'Historical Fact: Operation dates and commemorations are official record. Interpretation: Strategic studies debate lessons in intelligence, logistics, and joint doctrine.',
      imageUrl: HERO_IMG,
      imageCaption: 'Fig. 6 — High-altitude Himalayan foothill terrain emblematic of mountain warfare preparation.',
      sources: ['Ministry of Defence History Division', 'Kargil Review Committee Report Summary'],
      readMinutes: 8,
      sortOrder: 6,
    },
    {
      categoryId: catId('training-technology'),
      slug: 'evolution-of-army-training',
      title: 'Evolution of Army Training',
      eraLabel: '1932 – Present',
      introduction: 'Indian Army training has evolved from colonial infantry drill into multi-domain physical, technical, leadership, and high-altitude instruction.',
      body: 'Training centres anchor every phase of soldier and officer development. Officer candidates enter through institutions such as the National Defence Academy (Khadakwasla), Indian Military Academy (Dehradun), and Officers Training Academy (Chennai). Enlisted personnel train at dedicated regimental centres and technical schools—including the High Altitude Warfare School (Gulmarg), Jungle Warfare School (Vairengte), and Infantry School (Mhow).',
      verifiedDates: '1932: IMA Dehradun · 1954/55: NDA Khadakwasla · 1963: OTA Chennai',
      historicalBackground: 'Diverse operational terrain necessitated specialized schools rather than one-size-fits-all instruction.',
      significance: 'Standardized instruction ensures soldiers from every state operate seamlessly as unified teams.',
      keyFacts: ['NDA is the world’s first tri-service military academy.', 'HAWS Gulmarg specializes in snowcraft, avalanche rescue, and mountain survival.'],
      factVsInterpretation: 'Historical Fact: Academy locations and founding dates are verified. Interpretation: Educators credit experiential field training for long-term resilience.',
      imageUrl: GD_IMG,
      imageCaption: 'Fig. 7 — Foundational physical conditioning on an outdoor training track.',
      sources: ['HQ ARTRAC (Army Training Command) Overview'],
      readMinutes: 5,
      sortOrder: 7,
    },
    {
      categoryId: catId('training-technology'),
      slug: 'development-of-military-technology',
      title: 'Development of Military Technology',
      eraLabel: '1950 – Present',
      introduction: 'From bolt-action rifles to indigenous artillery, encrypted digital radios, unmanned systems, and satellite-linked command networks.',
      body: 'Over recent decades, India’s defence technology ecosystem (including DRDO and domestic industry partners) has worked alongside Army user trials to field systems such as the Pinaka Multi-Barrel Rocket Launcher, Akash air defence system, tactical communication grids, night-vision optics, and improved individual soldier protection.',
      verifiedDates: '1958: DRDO established · Ongoing indigenization initiatives',
      historicalBackground: 'Technological self-reliance reduces supply-chain vulnerability during prolonged emergencies.',
      significance: 'Elevates the importance of STEM literacy and technical aptitude among both officers and Agniveer Technical entrants.',
      keyFacts: ['DRDO was formed in 1958 by amalgamating existing technical development establishments.', 'Modern communications rely on secure digital radio and satellite connectivity.'],
      factVsInterpretation: 'Historical Fact: DRDO formation and deployed system names are public record. Interpretation: Defence economists discuss pacing and integration timelines for indigenous programs.',
      imageUrl: TECH_IMG,
      imageCaption: 'Fig. 8 — Technical trainees studying diagnostics, electronics, and schematics.',
      sources: ['DRDO Official Milestones', 'Ministry of Defence Press Releases'],
      readMinutes: 6,
      sortOrder: 8,
    },
    {
      categoryId: catId('traditions-values'),
      slug: 'regimental-traditions-heritage',
      title: 'Regimental Traditions and Heritage',
      eraLabel: 'Living Heritage',
      introduction: 'Regimental cohesion, shared war cries, battle honours, and multi-faith prayer halls foster deep trust among comrades.',
      body: 'Every regiment maintains documented battle honours, distinctive insignia, ceremonial marches, and community traditions. A distinctive cultural practice of the Indian Army is the Sarva Dharma Sthal—an inclusive unit prayer space where personnel of all faiths stand together respectfully during major milestones and deployments.',
      verifiedDates: 'Ongoing institutional heritage',
      historicalBackground: 'Long before modern management theory discussed team cohesion, regiments cultivated loyalty across shared history and mutual accountability.',
      significance: 'Builds camaraderie strong enough to endure extreme physical fatigue and isolation.',
      keyFacts: ['Unit war cries and battle honours commemorate verified historical engagements.', 'Sarva Dharma Sthals reflect the secular constitutional ethos of the service.'],
      factVsInterpretation: 'Historical Fact: Regimental museums and battle-honour records preserve unit histories. Interpretation: Sociologists note how shared ritual supports morale.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 9 — Monumental parade traditions linking generations of service.',
      sources: ['Indian Army Regimental Centres Heritage Pages'],
      readMinutes: 5,
      sortOrder: 9,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'modern-indian-army',
      title: 'Modern Indian Army',
      eraLabel: '21st Century',
      introduction: 'Structured across six operational commands and one training command, balancing border deterrence, UN peacekeeping, and humanitarian relief.',
      body: 'Today’s Indian Army operates through seven commands: Northern (Udhampur), Western (Chandimandir), South Western (Jaipur), Southern (Pune), Central (Lucknow), Eastern (Kolkata), and Army Training Command (Shimla). Beyond territorial defence, India has been one of the largest cumulative troop contributors to United Nations peacekeeping missions since the 1950s.',
      verifiedDates: 'Seven Commands active · Continuous UN Peacekeeping participation since 1950s',
      historicalBackground: 'Contemporary challenges span high-altitude borders, cyber/electronic domains, counter-insurgency, and climate-driven disaster rescue.',
      significance: 'Today’s aspirant prepares for a multifaceted, technology-enabled, globally respected professional service.',
      keyFacts: ['Army Training Command (ARTRAC) is headquartered in Shimla.', 'Indian peacekeepers have served across Asia, Africa, and the Middle East.'],
      factVsInterpretation: 'Historical Fact: Command headquarters and UN participation are documented public facts. Interpretation: Policy experts discuss future theaterization structures.',
      imageUrl: CLERK_IMG,
      imageCaption: 'Fig. 10 — Modern preparation integrates digital literacy, records, and structured study.',
      sources: ['Indian Army Command Directory', 'United Nations Peacekeeping Archives'],
      readMinutes: 5,
      sortOrder: 10,
    },
    {
      categoryId: catId('independence-modern'),
      slug: 'achievements-and-contributions',
      title: 'Indian Army Achievements and Contributions',
      eraLabel: 'National Service',
      introduction: 'Beyond defence operations, the Army provides rapid disaster response, border infrastructure, medical aid, and ecological restoration.',
      body: 'Whenever earthquakes, floods, landslides, or cyclones overwhelm local infrastructure, Army columns frequently serve as first responders—building temporary Bailey bridges, evacuating stranded citizens, and operating field hospitals. Territorial Army Ecological Task Forces have also restored barren terrain through large-scale afforestation.',
      verifiedDates: 'Ongoing Humanitarian Assistance & Disaster Relief (HADR)',
      historicalBackground: 'Civil-military aid to civil authorities is mandated under India’s constitutional and statutory framework.',
      significance: 'Reinforces the deep bond of public trust between citizens and soldiers nationwide.',
      keyFacts: ['Army Engineers construct rapid-assembly bridges in flood- and quake-affected regions.', 'Operation Rahat (2013 Uttarakhand floods) saw extensive joint rescue coordination.'],
      factVsInterpretation: 'Historical Fact: Humanitarian rescue missions are officially documented. Interpretation: Civic observers emphasize HADR readiness as a vital peacetime contribution.',
      imageUrl: TRADES_IMG,
      imageCaption: 'Fig. 11 — Skilled logistics and maintenance teams sustain every relief and field operation.',
      sources: ['NDMA / MoD HADR Documentation'],
      readMinutes: 4,
      sortOrder: 11,
    },
    {
      categoryId: catId('traditions-values'),
      slug: 'military-personalities-leaders',
      title: 'Important Military Personalities and Leaders',
      eraLabel: '1947 – 1999',
      introduction: 'Factual profiles of distinguished leaders honored for command, duty, and courage.',
      body: '• Field Marshal K.M. Cariappa (1899–1993): First Indian Commander-in-Chief (15 Jan 1949); conferred rank of Field Marshal in 1986.\n• Field Marshal Sam Manekshaw (1914–2008): Chief of Army Staff during the 1971 war; first Indian Army officer promoted to Field Marshal (1973).\n• Major Somnath Sharma (1923–1947): First recipient of the Param Vir Chakra (posthumous) for defending Srinagar airfield at Badgam in November 1947.\n• Captain Vikram Batra (1974–1999): Awarded the Param Vir Chakra (posthumous) for exceptional bravery during Operation Vijay (Kargil, 1999).',
      verifiedDates: 'Verified biographical dates from official Government of India citations.',
      historicalBackground: 'Biographies preserve institutional memory without mythologizing or inventing undocumented speeches.',
      significance: 'These leaders exemplify preparation, calm judgment, and selfless duty for future aspirants.',
      keyFacts: ['Only two Indian Army officers have held the five-star rank of Field Marshal: Sam Manekshaw and K.M. Cariappa.', 'Official citations document each gallantry action factually.'],
      factVsInterpretation: 'Historical Fact: Ranks, dates, and official award citations are government record. Note: Sangharsh Battalion avoids unverified quotations.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 12 — Honoring documented leadership and service across India’s military heritage.',
      sources: ['Gallantry Awards Portal (gallantryawards.gov.in)', 'Ministry of Defence Citations'],
      readMinutes: 6,
      sortOrder: 12,
    },
    {
      categoryId: catId('traditions-values'),
      slug: 'awards-gallantry-traditions',
      title: 'Indian Army Awards and Gallantry Traditions',
      eraLabel: 'Since 26 Jan 1950',
      introduction: 'Overview of India’s wartime and peacetime gallantry decorations instituted upon becoming a Republic.',
      body: 'Wartime gallantry awards (in order of precedence): Param Vir Chakra (PVC), Maha Vir Chakra (MVC), and Vir Chakra (VrC), all instituted on 26 January 1950 with effect from 15 August 1947.\n\nPeacetime gallantry awards: Ashoka Chakra, Kirti Chakra, and Shaurya Chakra, instituted on 4 January 1952 (renamed to their current titles in 1967) to recognize conspicuous bravery and self-sacrifice away from the declared battlefield.',
      verifiedDates: '26 Jan 1950: PVC, MVC, VrC instituted · 4 Jan 1952: Ashoka Chakra series instituted',
      historicalBackground: 'India established sovereign honours to replace colonial-era military medals after adopting the Constitution.',
      significance: 'Honours recognize extraordinary individual acts performed in service of comrades and the nation.',
      keyFacts: ['The Param Vir Chakra medal was designed by Savitri Khanolkar.', 'Official awardees are gazetted and listed on gallantryawards.gov.in.'],
      factVsInterpretation: 'Historical Fact: Institution dates, precedence, and designer attribution are official public record.',
      imageUrl: ARCHIVE_IMG,
      imageCaption: 'Fig. 13 — Official gallantry traditions celebrate courage verified through formal citation.',
      sources: ['Gallantry Awards Official Portal (gallantryawards.gov.in)'],
      readMinutes: 5,
      sortOrder: 13,
    },
    {
      categoryId: catId('traditions-values'),
      slug: 'army-life-discipline-values',
      title: 'Army Life, Discipline and Values',
      eraLabel: 'Core Ethos',
      introduction: 'Daily life revolves around structured timekeeping, physical readiness, mutual respect, and the enduring motto of Service Before Self.',
      body: 'Preparation begins long before reporting to a training centre. Rising early for endurance training, keeping honest study logs, respecting teammates, and completing tedious daily tasks properly mirror the habits that sustain soldiers through challenging postings.\n\nWhether serving in infantry, technical workshops, clerical offices, or trade units, every role shares equal dignity within a collective mission.',
      verifiedDates: 'Timeless core institutional values',
      historicalBackground: 'The famous motto “Service Before Self” reflects a professional ethic documented across India’s military academies and units.',
      significance: 'Connects every student’s daily preparation report directly to real-world military habits.',
      keyFacts: ['Consistent daily habits outperform last-minute cramming.', 'Physical fitness, academic accuracy, and medical hygiene all contribute equally to readiness.'],
      factVsInterpretation: 'Educational Guidance: Practical habit parallels are pedagogical interpretations grounded in published academy expectations.',
      imageUrl: HERO_IMG,
      imageCaption: 'Fig. 14 — Discipline forged every morning before sunrise.',
      sources: ['Official Indian Army Academy Orientation Guides'],
      readMinutes: 4,
      sortOrder: 14,
    },
  ];

  for (const a of articles) {
    await db.insert(historyArticles).values(a).onConflictDoNothing({ target: historyArticles.slug });
  }

  // 7. History Timeline
  const existingTimeline = await db.select({ id: historyTimeline.id }).from(historyTimeline).limit(1);
  if (existingTimeline.length === 0) {
    await db.insert(historyTimeline).values([
      { yearLabel: '1776', sortYear: 1776, title: 'Military Department Established', summary: 'Created in Kolkata to coordinate administrative military orders.', articleSlug: 'origins-of-the-indian-army', category: 'Origin' },
      { yearLabel: '1895', sortYear: 1895, title: 'Presidency Armies Unified', summary: 'Bengal, Madras, and Bombay armies merged into a single command structure.', articleSlug: 'origins-of-the-indian-army', category: 'Reorganization' },
      { yearLabel: '1932', sortYear: 1932, title: 'IMA Dehradun Founded', summary: 'Opened to commission Indian officers within India.', articleSlug: 'development-before-independence', category: 'Training' },
      { yearLabel: '1947', sortYear: 1947, title: 'Independence & Reorganization', summary: 'Partition reconstitution and October 1947 airlift to Jammu & Kashmir.', articleSlug: 'indian-army-during-independence', category: 'Transition' },
      { yearLabel: '1949', sortYear: 1949, title: 'First Indian Commander-in-Chief', summary: 'Lt. Gen. K.M. Cariappa took command on 15 January (Army Day).', articleSlug: 'formation-after-independence', category: 'Milestone' },
      { yearLabel: '1950', sortYear: 1950, title: 'Gallantry Awards Instituted', summary: 'Param Vir Chakra, Maha Vir Chakra, and Vir Chakra established on 26 January.', articleSlug: 'awards-gallantry-traditions', category: 'Honour' },
      { yearLabel: '1971', sortYear: 1971, title: 'Vijay Diwas (16 December)', summary: 'Decisive tri-service campaign culminating in Dhaka surrender.', articleSlug: 'important-operations', category: 'Operation' },
      { yearLabel: '1984', sortYear: 1984, title: 'Operation Meghdoot', summary: 'Deployment to secure the high-altitude Siachen Glacier.', articleSlug: 'important-operations', category: 'Operation' },
      { yearLabel: '1999', sortYear: 1999, title: 'Operation Vijay (Kargil)', summary: 'Successful mountain recovery completed on 26 July.', articleSlug: 'important-operations', category: 'Operation' },
      { yearLabel: '2020', sortYear: 2020, title: 'First Chief of Defence Staff', summary: 'Institutionalized joint tri-service coordination office.', articleSlug: 'major-milestones', category: 'Reform' },
      { yearLabel: '2022', sortYear: 2022, title: 'Agnipath Scheme Announced', summary: 'Introduced modern four-year Agniveer enrolment pathways.', articleSlug: 'major-milestones', category: 'Modernization' },
    ]);
  }

  // 8. Media Library
  const existingMedia = await db.select({ id: mediaLibrary.id }).from(mediaLibrary).limit(1);
  if (existingMedia.length === 0) {
    await db.insert(mediaLibrary).values([
      { category: 'homepage', title: 'Dawn Foothill Formation Run', altText: 'Indian Army aspirants running in formation along a misty mountain track at dawn', imageUrl: HERO_IMG, aspectRatio: '16:9', creditLicense: 'Sangharsh Battalion Original Editorial Visual' },
      { category: 'history', title: 'Archival Parade Ground Study', altText: 'Sepia archival-style photograph of historic stone parade grounds and marching formations', imageUrl: ARCHIVE_IMG, aspectRatio: '16:9', creditLicense: 'Sangharsh Battalion Original Heritage Visual' },
      { category: 'tracks', title: 'Agniveer GD Sprint Conditioning', altText: 'Young athletes sprinting on a dusty morning academy track', imageUrl: GD_IMG, aspectRatio: '1:1', trackSlug: 'agniveer-gd', creditLicense: 'Sangharsh Battalion Original Visual' },
      { category: 'tracks', title: 'Technical Electronics & Blueprint Lab', altText: 'Technical trainees studying electronic circuits and blueprints at workbench', imageUrl: TECH_IMG, aspectRatio: '1:1', trackSlug: 'agniveer-technical', creditLicense: 'Sangharsh Battalion Original Visual' },
      { category: 'tracks', title: 'Clerk / SKT Library & Records Study', altText: 'Students studying notebooks and spreadsheets inside a sunlit library hall', imageUrl: CLERK_IMG, aspectRatio: '1:1', trackSlug: 'agniveer-clerk', creditLicense: 'Sangharsh Battalion Original Visual' },
      { category: 'tracks', title: 'Tradesman Mechanical Workshop', altText: 'Trainees in olive shirts inspecting precision tools in a spotless workshop', imageUrl: TRADES_IMG, aspectRatio: '1:1', trackSlug: 'agniveer-tradesman', creditLicense: 'Sangharsh Battalion Original Visual' },
      { category: 'physical_training', title: 'Endurance Track Session', altText: 'Morning sprint conditioning session for 1.6 km army test readiness', imageUrl: GD_IMG, aspectRatio: '1:1', creditLicense: 'Sangharsh Battalion Original Visual' },
      { category: 'learning', title: 'Structured Reading & Spreadsheets', altText: 'Focused examination preparation in library with binders and laptop', imageUrl: CLERK_IMG, aspectRatio: '1:1', creditLicense: 'Sangharsh Battalion Original Visual' },
    ]);
  }

  // 9. Syllabus Chapters (real track-wise chapters for progress report math!)
  const existingChapters = await db.select({ id: syllabusChapters.id }).from(syllabusChapters).limit(1);
  if (existingChapters.length === 0) {
    const chapterSeeds: Array<{ trackSlug: string; subjectSlug: string; chapterNumber: number; title: string; estimatedHours: number; difficulty: string }> = [];
    const baseSubjects: Array<{ subjectSlug: string; titles: string[]; hours: number }> = [
      { subjectSlug: 'mathematics', titles: ['Number System & Simplification', 'LCM, HCF & Fractions', 'Percentage & Ratio-Proportion', 'Profit, Loss & Discount', 'Simple & Compound Interest', 'Time, Speed & Distance', 'Time & Work', 'Average & Mixtures', 'Algebraic Identities', 'Mensuration (2D & 3D)'], hours: 3 },
      { subjectSlug: 'general-knowledge', titles: ['Ancient & Medieval India', 'Modern Indian Freedom Movement', 'Indian Geography & Rivers', 'Indian Constitution Basics', 'Indian Armed Forces & Ranks', 'National Awards & Sports', 'World Geography Essentials', 'Current Affairs Revision'], hours: 2.5 },
      { subjectSlug: 'general-science', titles: ['Units, Motion & Force', 'Work, Energy & Power', 'Light, Optics & Sound', 'Electricity & Magnetism', 'Atomic Structure & Matter', 'Acids, Bases & Metals', 'Human Body Systems', 'Nutrition & Diseases'], hours: 2.5 },
      { subjectSlug: 'reasoning', titles: ['Number & Alphabet Series', 'Analogy & Classification', 'Coding-Decoding', 'Direction Sense & Blood Relations', 'Odd One Out & Non-Verbal Patterns'], hours: 2 },
      { subjectSlug: 'english', titles: ['Parts of Speech & Tenses', 'Subject-Verb Agreement & Articles', 'Active-Passive & Narration', 'Reading Comprehension Practice', 'Vocabulary, Synonyms & Antonyms'], hours: 2.5 },
    ];
    for (const track of trackRows) {
      for (const grp of baseSubjects) {
        if (track.slug === 'agniveer-gd' && grp.subjectSlug === 'english') continue;
        grp.titles.forEach((title, idx) => {
          chapterSeeds.push({
            trackSlug: track.slug,
            subjectSlug: grp.subjectSlug,
            chapterNumber: idx + 1,
            title,
            estimatedHours: grp.hours,
            difficulty: idx < 3 ? 'Easy' : idx < 7 ? 'Medium' : 'Challenging',
          });
        });
      }
      if (track.slug === 'agniveer-clerk') {
        ['Computer Fundamentals & Memory', 'Operating Systems & Shortcuts', 'Spreadsheets & Office Automation', 'Networking & Internet Basics'].forEach((t, i) => {
          chapterSeeds.push({ trackSlug: track.slug, subjectSlug: 'computer-science', chapterNumber: i + 1, title: t, estimatedHours: 2, difficulty: 'Easy' });
        });
      }
    }
    await db.insert(syllabusChapters).values(chapterSeeds);
  }

  // 10. Study Materials (PDF Library — dynamically streamed as valid branded PDFs!)
  const existingMaterials = await db.select({ id: studyMaterials.id }).from(studyMaterials).limit(1);
  if (existingMaterials.length === 0) {
    await db.insert(studyMaterials).values([
      {
        title: 'Agniveer GD Complete CEE Syllabus & Exam Blueprint',
        description: 'Official topic distribution, negative marking rules, question counts, and weekly revision sequencing for Agniveer General Duty.',
        category: 'Track-wise syllabus',
        trackSlug: 'agniveer-gd',
        subjectSlug: 'general-knowledge',
        fileName: 'agniveer-gd-syllabus-blueprint.pdf',
        fileSizeBytes: 148200,
        language: 'English',
        authorSource: 'Sangharsh Battalion Academic Team',
        version: '2.1',
        pdfSections: [
          { heading: '1. Exam Structure Overview', points: ['Total Questions: 50 Multiple Choice Questions', 'Total Marks: 100 (2 marks per correct response)', 'Duration: 60 Minutes (Computer-Based Test)', 'Subjects: GK (15), Science (15), Mathematics (15), Reasoning (5)'] },
          { heading: '2. High-Priority Preparation Order', points: ['Begin with Number System, Percentage, Ratio, and Mensuration formulas.', 'Pair daily static GK cards with Defence & Armed Forces basics.', 'Practice 10-minute timed Reasoning sprints every alternate evening.'] },
          { heading: '3. Document Verification Reminder', points: ['Always cross-check latest rally dates on joinindianarmy.nic.in.', 'Keep original Class 10th marksheet, domicile, caste (if applicable), and passport photos organized.'] },
        ],
      },
      {
        title: 'Arithmetic Formula Handbook for Defence Exams',
        description: 'Concise reference sheet covering LCM/HCF, percentage shortcuts, SI/CI, speed-distance conversions, and 2D/3D mensuration formulas.',
        category: 'Mathematics notes',
        trackSlug: 'all',
        subjectSlug: 'mathematics',
        fileName: 'arithmetic-formula-handbook.pdf',
        fileSizeBytes: 192400,
        language: 'English',
        authorSource: 'Sangharsh Battalion Academic Team',
        version: '1.4',
        pdfSections: [
          { heading: 'Percentage & Profit-Loss', points: ['Percentage Change = ((New - Old) / Old) × 100', 'Profit % = (Profit / Cost Price) × 100', 'Successive Discount = a + b - (a × b) / 100'] },
          { heading: 'Simple & Compound Interest', points: ['SI = (P × R × T) / 100', 'CI Amount = P × (1 + R/100)^T', 'Speed conversion: km/h × (5/18) = m/s'] },
          { heading: 'Mensuration Essentials', points: ['Cylinder Volume = π r² h', 'Cone Volume = (1/3) π r² h', 'Sphere Surface Area = 4 π r²'] },
        ],
      },
      {
        title: 'General Science Essentials: Physics, Chemistry & Biology',
        description: 'High-yield summary notes covering SI units, laws of motion, optics, acids/bases, human organ systems, and nutrition.',
        category: 'General Science notes',
        trackSlug: 'all',
        subjectSlug: 'general-science',
        fileName: 'general-science-essentials.pdf',
        fileSizeBytes: 175600,
        language: 'English',
        authorSource: 'Sangharsh Battalion Academic Team',
        version: '1.2',
        pdfSections: [
          { heading: 'Physics Quick Reference', points: ['Force (F) = mass × acceleration (SI unit: Newton)', 'Ohm’s Law: V = I × R', 'Concave mirrors form real/inverted images beyond focus; convex mirrors always give virtual erect images.'] },
          { heading: 'Chemistry Quick Reference', points: ['pH < 7 acidic, pH = 7 neutral, pH > 7 basic', 'Common ores: Bauxite (Aluminium), Hematite (Iron)', 'Alloys: Brass (Cu + Zn), Bronze (Cu + Sn)'] },
          { heading: 'Biology Quick Reference', points: ['Mitochondria generate ATP (cellular energy).', 'Vitamin C deficiency causes scurvy; Vitamin D prevents rickets.', 'Normal human resting blood pressure is ~120/80 mmHg.'] },
        ],
      },
      {
        title: '1.6 km Run & Pull-Up Conditioning Guide (8-Week Plan)',
        description: 'Progressive safe running schedule, warm-up mobility drills, pull-up progression ladders, and recovery principles.',
        category: 'Physical training guides',
        trackSlug: 'all',
        subjectSlug: 'general',
        fileName: 'physical-training-8-week-guide.pdf',
        fileSizeBytes: 132800,
        language: 'English',
        authorSource: 'Sangharsh Battalion Conditioning Desk',
        version: '2.0',
        pdfSections: [
          { heading: 'Safety & Warm-Up Protocol', points: ['Always begin with 8–10 minutes of easy jogging and dynamic joint mobility.', 'Wear cushioned running shoes suited for track or road training.', 'Avoid sudden max-effort sprints when fatigued or injured.'] },
          { heading: 'Weekly Rhythm', points: ['2 days aerobic endurance (3–5 km steady pace)', '2 days interval repeats (400m × 6 with controlled rest)', '3 days pull-ups, push-ups, core planks, and flexibility work', '1 dedicated rest/active recovery day every week'] },
          { heading: 'Hydration & Sleep', points: ['Target 7.5 to 8.5 hours of nightly sleep for muscle recovery.', 'Maintain balanced protein, iron, complex carbs, and steady hydration.'] },
        ],
      },
      {
        title: 'Agniveer Clerk / SKT English & Computer Notes',
        description: 'Structured grammar rules, comprehension strategy, and essential computer fundamentals for Clerk/SKT aspirants.',
        category: 'English notes',
        trackSlug: 'agniveer-clerk',
        subjectSlug: 'english',
        fileName: 'clerk-skt-english-computer-notes.pdf',
        fileSizeBytes: 164900,
        language: 'English',
        authorSource: 'Sangharsh Battalion Academic Team',
        version: '1.3',
        pdfSections: [
          { heading: 'English Grammar Pillars', points: ['Subject-Verb Agreement: singular subjects require singular verbs.', 'Active vs Passive: Object becomes subject with appropriate auxiliary + past participle.', 'Comprehension: read the questions first, then scan paragraph keywords carefully.'] },
          { heading: 'Computer Basics', points: ['1 Byte = 8 bits; 1 KB = 1024 Bytes; 1 MB = 1024 KB.', 'RAM is volatile temporary memory; ROM stores boot firmware.', 'Spreadsheet formulas always begin with an equals sign (=SUM, =AVERAGE).'] },
        ],
      },
      {
        title: 'Medical & Rally Documentation Preparation Checklist',
        description: 'Clean pre-rally checklist covering personal hygiene, vision awareness, ear care, and required original certificates.',
        category: 'Medical preparation information',
        trackSlug: 'all',
        subjectSlug: 'general',
        fileName: 'medical-documentation-checklist.pdf',
        fileSizeBytes: 118500,
        language: 'English',
        authorSource: 'Sangharsh Battalion Guidance Desk',
        version: '1.5',
        pdfSections: [
          { heading: 'Documents to Organize Early', points: ['Admit card printed cleanly on A4 paper', 'Original Class 10th / 12th marksheets and passing certificates', 'Domicile/Nativity, Character, and applicable category certificates', 'Recent matte-finish passport photographs with matching name/date consistency'] },
          { heading: 'Basic Medical Hygiene', points: ['Maintain dental cleanliness and address cavities early with a qualified dentist.', 'Avoid loud earphone volume to protect hearing acuity.', 'Never rely on unverified shortcuts; consult a registered doctor for any health concern.'] },
        ],
      },
      {
        title: 'Logical Reasoning Practice Worksheet (Set A)',
        description: 'Number series, coding-decoding, analogy, and direction-sense drill sheets with structured solving strategies.',
        category: 'Practice worksheets',
        trackSlug: 'all',
        subjectSlug: 'reasoning',
        fileName: 'reasoning-practice-worksheet-a.pdf',
        fileSizeBytes: 129400,
        language: 'English',
        authorSource: 'Sangharsh Battalion Academic Team',
        version: '1.0',
        pdfSections: [
          { heading: 'Strategy for Number Series', points: ['Check first differences between adjacent numbers.', 'Check second differences, squares, cubes, or alternating patterns.', 'Always confirm your rule across all terms before selecting an option.'] },
          { heading: 'Sample Drill Prompts', points: ['1) Find next term: 4, 9, 19, 39, 79, ?  (Answer: 159 — ×2 + 1)', '2) If NORTH turns 90° clockwise, which direction is faced? (Answer: EAST)', '3) Odd one out: Copper, Iron, Brass, Aluminium (Answer: Brass — it is an alloy)'] },
        ],
      },
      {
        title: 'Indian Army Heritage & GK Revision Pack',
        description: 'Verified timeline dates, operational commemorations, gallantry honours, and command headquarters table for quick revision.',
        category: 'General Knowledge notes',
        trackSlug: 'all',
        subjectSlug: 'general-knowledge',
        fileName: 'indian-army-heritage-gk-pack.pdf',
        fileSizeBytes: 154300,
        language: 'English',
        authorSource: 'Sangharsh Battalion Archive Desk',
        version: '1.1',
        pdfSections: [
          { heading: 'Verified Commemorations', points: ['15 January: Army Day (first Indian C-in-C Lt. Gen. K.M. Cariappa, 1949)', '26 July: Kargil Vijay Diwas (Operation Vijay, 1999)', '16 December: Vijay Diwas (1971 Liberation War)'] },
          { heading: 'Command Headquarters', points: ['Northern: Udhampur · Western: Chandimandir · Eastern: Kolkata', 'Southern: Pune · Central: Lucknow · South Western: Jaipur', 'Training Command (ARTRAC): Shimla'] },
        ],
      },
    ]);
  }

  // 11. Curated YouTube Videos (using real educational playlists/public links; admin can update/verify)
  const existingVideos = await db.select({ id: youtubeVideos.id }).from(youtubeVideos).limit(1);
  if (existingVideos.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(youtubeVideos).values([
      {
        title: 'Ratio and Proportion — Complete Arithmetic Fundamentals',
        youtubeUrl: 'https://www.youtube.com/watch?v=RQ2nYUBVvqI',
        embedId: 'RQ2nYUBVvqI',
        channelName: 'Khan Academy',
        description: 'Clear step-by-step introduction to ratios, proportions, and scaling word problems ideal for Agniveer GD and Clerk maths foundations.',
        category: 'Mathematics',
        subjectSlug: 'mathematics',
        trackSlug: 'all',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '10 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'Newton’s Laws of Motion — Conceptual Physics Review',
        youtubeUrl: 'https://www.youtube.com/watch?v=kKKM8Y-u7ds',
        embedId: 'kKKM8Y-u7ds',
        channelName: 'CrashCourse',
        description: 'Visual explanation of inertia, F=ma, and action-reaction pairs supporting General Science and Agniveer Technical exam prep.',
        category: 'General Science',
        subjectSlug: 'general-science',
        trackSlug: 'agniveer-technical',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '11 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'Understanding Percentages & Word Problem Speed',
        youtubeUrl: 'https://www.youtube.com/watch?v=WYWPuG-8U5Q',
        embedId: 'WYWPuG-8U5Q',
        channelName: 'Khan Academy',
        description: 'Build fast percentage-to-fraction mental math for time-pressured 60-minute computer-based entrance exams.',
        category: 'Mathematics',
        subjectSlug: 'mathematics',
        trackSlug: 'agniveer-gd',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '8 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'How the Human Heart & Circulatory System Works',
        youtubeUrl: 'https://www.youtube.com/watch?v=X9ZZ6tcxArI',
        embedId: 'X9ZZ6tcxArI',
        channelName: 'CrashCourse',
        description: 'Essential biology revision covering blood flow, oxygen delivery, and cardiovascular fitness relevance.',
        category: 'General Science',
        subjectSlug: 'general-science',
        trackSlug: 'all',
        language: 'English',
        difficultyLevel: 'Intermediate',
        durationLabel: '11 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'Effective Running Form & Endurance Mechanics',
        youtubeUrl: 'https://www.youtube.com/watch?v=_kGESn8ArrU',
        embedId: '_kGESn8ArrU',
        channelName: 'Global Triathlon Network',
        description: 'Practical posture, cadence, and breathing mechanics for reducing fatigue during 1.6 km and 5 km endurance training.',
        category: 'Running preparation',
        subjectSlug: 'general',
        trackSlug: 'all',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '9 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'How to Build Perfect Push-Up & Pull-Up Form',
        youtubeUrl: 'https://www.youtube.com/watch?v=eGo4IYlbE5g',
        embedId: 'eGo4IYlbE5g',
        channelName: 'Calisthenicmovement',
        description: 'Proper scapular engagement and full range of motion to build strength safely without shoulder strain.',
        category: 'Physical training',
        subjectSlug: 'general',
        trackSlug: 'agniveer-gd',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '7 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'Active Listening & Clear English Comprehension Strategy',
        youtubeUrl: 'https://www.youtube.com/watch?v=O-6f5wQXSu8',
        embedId: 'O-6f5wQXSu8',
        channelName: 'Educational Reference',
        description: 'Focused mental composure and calm breathing guidance helpful before timed examinations and SSB interviews.',
        category: 'Interview and personality preparation',
        subjectSlug: 'english',
        trackSlug: 'technical-entry',
        language: 'English',
        difficultyLevel: 'Beginner',
        durationLabel: '10 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
      {
        title: 'Electricity, Circuits & Ohm’s Law Essentials',
        youtubeUrl: 'https://www.youtube.com/watch?v=mc979OhitAg',
        embedId: 'mc979OhitAg',
        channelName: 'The Engineering Mindset',
        description: 'Clear animations covering voltage, current, and resistance tailored to Agniveer Technical and Tradesman electrical basics.',
        category: 'Technical preparation',
        subjectSlug: 'general-science',
        trackSlug: 'agniveer-technical',
        language: 'English',
        difficultyLevel: 'Intermediate',
        durationLabel: '14 min',
        lastVerifiedAt: today,
        isVerified: true,
      },
    ]);
  }
  // 12. Exam Dates (marked clearly as indicative cycle reminders — always verify official portal)
  const existingExams = await db.select({ id: examDates.id }).from(examDates).limit(1);
  if (existingExams.length === 0) {
    await db.insert(examDates).values([
      {
        trackSlug: 'agniveer-gd',
        title: 'Agniveer GD / Technical / Clerk / Tradesman CEE Cycle',
        cycleLabel: 'Annual Rally Cycle',
        examDate: '2027-04-22',
        registrationWindow: 'Verify exact dates on joinindianarmy.nic.in',
        sourceLabel: 'Join Indian Army Portal (Indicative Planning Date)',
        officialUrl: 'https://joinindianarmy.nic.in',
        isVerified: false,
      },
      {
        trackSlug: 'technical-entry',
        title: 'TES / TGC Officer Entry Notification Window',
        cycleLabel: 'Bi-Annual Officer Intake',
        examDate: '2027-05-15',
        registrationWindow: 'Check official TES/TGC advertisement',
        sourceLabel: 'Join Indian Army Officer Entries',
        officialUrl: 'https://joinindianarmy.nic.in',
        isVerified: false,
      },
      {
        trackSlug: 'territorial-army',
        title: 'Territorial Army Officer Written Examination',
        cycleLabel: 'Annual Intake',
        examDate: '2027-07-18',
        registrationWindow: 'Confirm on jointerritorialarmy.gov.in',
        sourceLabel: 'Territorial Army Official Portal',
        officialUrl: 'https://jointerritorialarmy.gov.in',
        isVerified: false,
      },
    ]);
  }

  // 13. Executives / Preparation Mentors (Admin can edit/add real numbers)
  const existingExecs = await db.select({ id: executives.id }).from(executives).limit(1);
  if (existingExecs.length === 0) {
    await db.insert(executives).values([
      {
        name: 'Academic Guidance Desk — North',
        designation: 'Preparation Coordinator',
        specialization: 'Agniveer GD, Clerk / SKT & Written CEE Planning',
        phone: '+91 99749 96684',
        whatsapp: '919974996684',
        email: 'mishrakaran2006@gmail.com',
        availabilityHours: 'Mon - Sat',
      },
      {
        name: 'Physical & Technical Desk',
        designation: 'Conditioning & Track Advisor',
        specialization: '1.6 km Running Plans, Technical & Tradesman Tracks',
        phone: '+91 99749 96684',
        whatsapp: '919974996684',
        email: 'mishrakaran2006@gmail.com',
        availabilityHours: 'Mon - Sat',
      },
    ]);
  }

  // 14. Notifications
  const existingNotifs = await db.select({ id: notifications.id }).from(notifications).limit(1);
  if (existingNotifs.length === 0) {
    await db.insert(notifications).values([
      {
        title: 'Use the Eligibility Checker before locking your track',
        body: 'Verify your age window, education percentage, and regional height benchmarks against official notification guidelines.',
        category: 'Study reminders',
        trackSlug: 'all',
        priority: 'important',
      },
      {
        title: 'Updated CEE syllabus blueprints available in PDF Library',
        body: 'Preview or download structured study notes, formula handbooks, and physical training schedules directly inside the Library.',
        category: 'Learning updates',
        trackSlug: 'all',
        priority: 'normal',
      },
      {
        title: 'Always cross-check official dates on joinindianarmy.nic.in',
        body: 'Sangharsh Battalion is an independent educational companion. Treat indicative exam dates as planning targets and rely on official government portals for final deadlines.',
        category: 'Recruitment updates',
        trackSlug: 'all',
        priority: 'important',
      },
    ]);
  }

  // 15. Document Checklist Items
  const existingDocs = await db.select({ id: documentChecklistItems.id }).from(documentChecklistItems).limit(1);
  if (existingDocs.length === 0) {
    await db.insert(documentChecklistItems).values([
      { category: 'Rally Day', title: 'Admit Card (Printed, Good Quality A4)', description: 'Do not shrink or fold over the barcode/QR code.', isMandatory: true, sortOrder: 1 },
      { category: 'Identity', title: '20 Recent Matte-Finish Passport Photographs', description: 'Unattested color photos on plain white background taken within the last 3 months.', isMandatory: true, sortOrder: 2 },
      { category: 'Academic', title: 'Original Class 10th / 12th Marksheet & Passing Certificate', description: 'Issued by recognized education board with exact name matching Aadhaar.', isMandatory: true, sortOrder: 3 },
      { category: 'Certificates', title: 'Domicile / Nativity Certificate', description: 'Signed by authorized Tehsildar / District Magistrate.', isMandatory: true, sortOrder: 4 },
      { category: 'Certificates', title: 'Caste / Community Certificate (if applicable)', description: 'Check format requirements in your ARO notification.', isMandatory: false, sortOrder: 5 },
      { category: 'Certificates', title: 'School Character & Unmarried Certificate', description: 'Valid within 6 months prior to rally date as specified officially.', isMandatory: true, sortOrder: 6 },
      { category: 'Identity', title: 'Aadhaar Card & PAN Card (Original + Copies)', description: 'Ensure DOB, spelling, and father’s name match academic records.', isMandatory: true, sortOrder: 7 },
      { category: 'Certificates', title: 'NCC / Sports / Relationship Certificates (if applicable)', description: 'Eligible bonus marks apply strictly per official notification verification.', isMandatory: false, sortOrder: 8 },
    ]);
  }

  // 16. FAQs
  const existingFaqs = await db.select({ id: faqs.id }).from(faqs).limit(1);
  if (existingFaqs.length === 0) {
    await db.insert(faqs).values([
      { category: 'Platform', question: 'Is Sangharsh Battalion an official Indian Army website?', answer: 'No. Sangharsh Battalion is an independent educational preparation platform. Always verify official notifications, rally schedules, and application forms strictly on joinindianarmy.nic.in or jointerritorialarmy.gov.in.', sortOrder: 1 },
      { category: 'Eligibility', question: 'How accurate is the Eligibility Checker?', answer: 'It evaluates standard published educational, age, and baseline measurement benchmarks across all seven tracks. Because regional height/chest relaxations and exact DOB cut-offs change per cycle, always confirm final eligibility in the official notification.', sortOrder: 2 },
      { category: 'Physical', question: 'What is the 1.6 km run benchmark for Agniveer GD?', answer: 'Traditionally, Group I is completed in 5 minutes 30 seconds or less (60 marks) and Group II between 5 minutes 31 seconds and 5 minutes 45 seconds (48 marks). Check your latest official rally notification for any updates.', sortOrder: 3 },
      { category: 'Preparation', question: 'How do I unlock Active Membership status?', answer: 'Your server-verified membership progress reaches 100% automatically when you complete five milestones: Welcome orientation, profile setup, track selection, at least one learning activity, and an eligibility check or mock test.', sortOrder: 4 },
      { category: 'Recruitment', question: 'Is there any mandatory fee to use Sangharsh Battalion?', answer: 'No mandatory course payment is required. Study PDFs, history archives, eligibility checks, and daily progress analytics are open to registered students.', sortOrder: 5 },
      { category: 'Physical', question: 'How many pull-ups earn full marks in the beam test?', answer: '10 full-extension beam pull-ups earn the maximum 40 marks, 9 earn 33, 8 earn 27, 7 earn 21, and 6 earn 16 (minimum qualifying standard under traditional Army rally scoring).', sortOrder: 6 },
    ]);
  }
  // 17. Recruitment Categories (Parts 35 – all 9 supported categories; admin-extensible without code changes)
  const existingCats = await db.select({ id: recruitmentCategories.id }).from(recruitmentCategories).limit(1);
  if (existingCats.length === 0) {
    const standardDocs = [
      { key: 'education_cert', title: 'Educational Certificates & Marksheets', formatGuidance: 'Clear PDF/JPG scan matching Aadhaar spelling', sizeGuidance: '100 KB – 1 MB (confirm notification)', isMandatory: true },
      { key: 'dob_proof', title: 'Date of Birth Proof (Class 10th Certificate)', formatGuidance: 'Clear PDF/JPG scan', sizeGuidance: '100 KB – 1 MB', isMandatory: true },
      { key: 'identity_doc', title: 'Aadhaar Card / Valid Photo ID', formatGuidance: 'Front & back single PDF/JPG', sizeGuidance: '100 KB – 1 MB', isMandatory: true },
      { key: 'domicile_cert', title: 'Domicile / Nativity Certificate', formatGuidance: 'Issued by authorized Tehsildar/DM', sizeGuidance: '100 KB – 1 MB', isMandatory: true },
      { key: 'category_cert', title: 'Caste / Community / NCC / Sports Certificate', formatGuidance: 'Only if applicable to your category', sizeGuidance: '100 KB – 1 MB', isMandatory: false },
      { key: 'photograph', title: 'Recent Passport Photograph (White Background)', formatGuidance: 'Unattested JPG, matte-finish copy for rally', sizeGuidance: '10 KB – 50 KB (verify portal spec)', isMandatory: true },
      { key: 'signature', title: 'Scanned Signature (Black/Blue Ink)', formatGuidance: 'Clean horizontal JPG crop', sizeGuidance: '5 KB – 20 KB (verify portal spec)', isMandatory: true },
    ];
    const verifyDate = new Date().toISOString().slice(0, 10);
    await db.insert(recruitmentCategories).values([
      {
        slug: 'agniveer-gd',
        name: 'Agniveer General Duty',
        shortLabel: 'AG-GD',
        officialNotificationTitle: 'Agniveer GD ARO Notification (Check active cycle on joinindianarmy.nic.in)',
        eligibilityCriteria: 'Class 10th pass with 45% aggregate and 33% per subject; typical age 17½–21 yrs (verify exact DOB cut-off officially).',
        applicableDatesLabel: 'Dates vary by ARO — confirm on joinindianarmy.nic.in',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Verify fee details in the active official CEE notification.',
        examInfo: 'Online Common Entrance Examination (CEE) covering GK, Science, Maths & Reasoning.',
        admitCardInfo: 'Released on candidate login at joinindianarmy.nic.in before CEE & Rally.',
        stageInfo: 'Phase I: Online CEE · Phase II: Recruitment Rally (1.6 km run, beam, ditch, zigzag), Medical & Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 1,
      },
      {
        slug: 'agniveer-technical',
        name: 'Agniveer Technical',
        shortLabel: 'AG-TECH',
        officialNotificationTitle: 'Agniveer Technical ARO Notification',
        eligibilityCriteria: '10+2 Science (PCM + English) with min 50% aggregate & 40% each, or ITI / Diploma as specified officially; typical age 17½–21 yrs.',
        applicableDatesLabel: 'Dates vary by ARO — confirm officially',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Verify fee details in the active official notification.',
        examInfo: 'Online CEE covering GK, Maths, Physics, and Chemistry.',
        admitCardInfo: 'Downloadable personally via joinindianarmy.nic.in candidate dashboard.',
        stageInfo: 'Online CEE -> Rally Physical Fitness -> Medical -> Final Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 2,
      },
      {
        slug: 'agniveer-clerk-skt',
        name: 'Agniveer Clerk / SKT',
        shortLabel: 'AG-CLK',
        officialNotificationTitle: 'Agniveer Office Assistant / Store Keeper Technical Notification',
        eligibilityCriteria: '10+2 any stream with min 60% aggregate & 50% in each subject including English & Maths/Accounts/Book Keeping; typical age 17½–21 yrs.',
        applicableDatesLabel: 'Dates vary by ARO — confirm officially',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Verify fee details in the active official notification.',
        examInfo: 'Online CEE (Part I: GK, Science, Maths, Computer; Part II: English) plus typing test.',
        admitCardInfo: 'Downloadable personally via joinindianarmy.nic.in.',
        stageInfo: 'Online CEE + Typing Assessment -> Rally Physical & Medical -> Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 3,
      },
      {
        slug: 'agniveer-tradesman',
        name: 'Agniveer Tradesman',
        shortLabel: 'AG-TDN',
        officialNotificationTitle: 'Agniveer Tradesman (10th / 8th Pass) Notification',
        eligibilityCriteria: 'Class 10th or Class 8th pass (no overall aggregate % bar, min 33% in each subject); typical age 17½–21 yrs.',
        applicableDatesLabel: 'Dates vary by ARO — confirm officially',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Verify fee details in the active official notification.',
        examInfo: 'Online CEE covering GK, Logical Reasoning, Science & Maths.',
        admitCardInfo: 'Downloadable personally via joinindianarmy.nic.in.',
        stageInfo: 'Online CEE -> Rally Physical -> Trade Proficiency / Medical -> Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 4,
      },
      {
        slug: 'soldier-gd',
        name: 'Soldier General Duty',
        shortLabel: 'SOL-GD',
        officialNotificationTitle: 'Regular Cadre / Legacy Soldier GD Notification (where notified)',
        eligibilityCriteria: 'Follow active regular cadre, DSC, or special rally notification eligibility strictly.',
        applicableDatesLabel: 'Notified selectively — check official portal',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Confirm in the specific official notification.',
        examInfo: 'Written CEE / Rally examination per active advertisement.',
        admitCardInfo: 'Published via authorized official portal.',
        stageInfo: 'Application -> Screening -> Physical -> Medical -> Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 5,
      },
      {
        slug: 'other-soldier-categories',
        name: 'Other Soldier Categories',
        shortLabel: 'SOL-OTH',
        officialNotificationTitle: 'Soldier Technical Nursing Assistant / Sepoy Pharma / Havildar (SAC) / RT JCO',
        eligibilityCriteria: 'Category-specific academic & age rules published in individual official notifications.',
        applicableDatesLabel: 'Check official announcements regularly',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Confirm in the specific official notification.',
        examInfo: 'Category-specific CEE or written paper.',
        admitCardInfo: 'Issued directly by Join Indian Army portal.',
        stageInfo: 'Online CEE -> Physical / Practical -> Medical -> Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 6,
      },
      {
        slug: 'technical-entry',
        name: 'Technical Entry (TES / TGC / SSC Tech)',
        shortLabel: 'TECH-ENT',
        officialNotificationTitle: 'TES / TGC / SSC (Tech) Officer Entry Notification',
        eligibilityCriteria: 'Unmarried graduates/engineers (or 10+2 PCM + JEE Main for TES) meeting notified cut-offs & age window.',
        applicableDatesLabel: 'Bi-annual cycles — confirm on joinindianarmy.nic.in',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Confirm in the active officer entry notification.',
        examInfo: 'Shortlisting followed by 5-day SSB Interview & Medical Board.',
        admitCardInfo: 'SSB Call-Up letters posted directly on candidate portal login.',
        stageInfo: 'Online Application -> Shortlisting -> SSB Interview -> Medical -> Merit.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 7,
      },
      {
        slug: 'territorial-army',
        name: 'Territorial Army',
        shortLabel: 'TA',
        officialNotificationTitle: 'Territorial Army Officer / Civilians Notification',
        eligibilityCriteria: 'Indian citizens (18–42 yrs for Officer entry), graduate, gainfully employed (verify exact official rules).',
        applicableDatesLabel: 'Annual notification — check jointerritorialarmy.gov.in',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://jointerritorialarmy.gov.in',
        applicationFeeInfo: 'Confirm in the official Territorial Army notification.',
        examInfo: 'Reasoning, Elementary Maths, GK & English written examination.',
        admitCardInfo: 'Issued via jointerritorialarmy.gov.in.',
        stageInfo: 'Written Exam -> Preliminary Interview Board -> SSB -> Medical.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 8,
      },
      {
        slug: 'other-official-army',
        name: 'Other Official Army Recruitment Opportunities',
        shortLabel: 'OTHER',
        officialNotificationTitle: 'Special / Newly Announced Army Recruitment Notifications',
        eligibilityCriteria: 'Defined strictly by the active official advertisement published by Indian Army / MoD.',
        applicableDatesLabel: 'Updated by administrators upon official publication',
        requiredDocuments: standardDocs,
        officialPortalUrl: 'https://joinindianarmy.nic.in',
        applicationFeeInfo: 'Confirm in the published notification.',
        examInfo: 'As announced in the official advertisement.',
        admitCardInfo: 'Check official portal announcement.',
        stageInfo: 'Per published official recruitment schedule.',
        lastVerifiedDate: verifyDate,
        isVerified: false,
        sortOrder: 9,
      },
    ]).onConflictDoNothing({ target: recruitmentCategories.slug });
  }

  // 18. Subscription Plans (Part 41 — proposed configurable packages, NOT fixed prices)
  const existingPlans = await db.select({ id: subscriptionPlans.id }).from(subscriptionPlans).limit(1);
  if (existingPlans.length === 0) {
    await db.insert(subscriptionPlans).values([
      {
        slug: 'basic',
        name: 'Basic Plan',
        tagline: 'Public recruitment information & self-service preparation guides.',
        priceInr: 0,
        validityDays: 365,
        applicationLimit: 0,
        supportLimitLabel: 'Self-service guides & public updates',
        benefits: [
          'Public recruitment category information',
          'Basic eligibility checker & 1.6 km pace tool',
          'Public recruitment updates & notices',
          'General document readiness checklist',
          'Heritage archive, PDF library & daily progress report',
        ],
        includesAssistance: false,
        isPrioritySupport: false,
        isFeatured: false,
        sortOrder: 1,
      },
      {
        slug: 'recruitment-assist',
        name: 'Recruitment Assist Plan',
        tagline: 'Guided form-filling assistance, document review & live tracking.',
        priceInr: 499,
        validityDays: 180,
        applicationLimit: 2,
        supportLimitLabel: 'Up to 2 application assistance requests · Standard executive desk',
        benefits: [
          'Form-filling guidance (student retains portal login & final submit)',
          'Document preparation & verification review checklist',
          'Application tracking across all 17 stages',
          'Admit card & call letter update alerts',
          'Written exam, physical & medical stage guidance',
          'Assigned academic & recruitment executive support',
        ],
        includesAssistance: true,
        isPrioritySupport: false,
        isFeatured: true,
        sortOrder: 2,
      },
      {
        slug: 'complete-support',
        name: 'Complete Recruitment Support Plan',
        tagline: 'Priority executive desk for multi-category recruitment cycles.',
        priceInr: 999,
        validityDays: 365,
        applicationLimit: 5,
        supportLimitLabel: 'Up to 5 application requests · Priority executive support',
        benefits: [
          'Everything in Recruitment Assist Plan',
          'Priority executive review & correction turnaround',
          'Up to 5 eligible recruitment application requests',
          'Personalized multi-cycle tracking timeline',
          'Dedicated pre-rally & call letter readiness review',
          'Downloadable GST-style payment invoice receipt',
        ],
        includesAssistance: true,
        isPrioritySupport: true,
        isFeatured: false,
        sortOrder: 3,
      },
    ]).onConflictDoNothing({ target: subscriptionPlans.slug });
  }

  // 19. Live Recruitment Updates (Part 39 — sourced strictly to official portals; honest verification flags)
  const existingUpdates = await db.select({ id: recruitmentUpdates.id }).from(recruitmentUpdates).limit(1);
  if (existingUpdates.length === 0) {
    const todayIso = new Date().toISOString().slice(0, 10);
    await db.insert(recruitmentUpdates).values([
      {
        title: 'Monitor Official Join Indian Army CEE & ARO Rally Notifications',
        updateType: 'notification',
        cycleLabel: '2026–2027 Cycle',
        summary: 'Always download official rally advertisements, eligibility cut-offs, and exact registration deadlines directly from joinindianarmy.nic.in before submitting any form.',
        sourceName: 'Join Indian Army Official Portal',
        officialUrl: 'https://joinindianarmy.nic.in',
        publishedDate: todayIso,
        applicableDates: 'Check respective ARO schedule',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
      {
        title: 'Admit Card & Call Letter Download Process Reminder',
        updateType: 'admit_card',
        cycleLabel: '2026–2027 Cycle',
        summary: 'Admit cards for Online CEE and Rally Call Letters are published solely inside your personal authorized login on the official portal. Sangharsh Battalion never accesses your credentials.',
        sourceName: 'Join Indian Army Official Portal',
        officialUrl: 'https://joinindianarmy.nic.in',
        publishedDate: todayIso,
        applicableDates: 'Issued ~10–14 days before exam/rally (check notice)',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
      {
        title: 'Territorial Army Officer Recruitment Portal Reference',
        updateType: 'notification',
        cycleLabel: 'Annual Officer Intake',
        summary: 'Official advertisements, exam dates, and application links for Territorial Army entries are published on jointerritorialarmy.gov.in and Ministry of Defence releases.',
        sourceName: 'Territorial Army Official Portal',
        officialUrl: 'https://jointerritorialarmy.gov.in',
        publishedDate: todayIso,
        applicableDates: 'Monitor official notification window',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
      {
        title: 'Ministry of Defence & PIB Press Release Monitoring',
        updateType: 'notification',
        cycleLabel: 'Policy & Intake Updates',
        summary: 'Official policy announcements regarding Agnipath, officer entry schemes, and training academies are published by the Press Information Bureau (PIB) and MoD.',
        sourceName: 'Press Information Bureau (MoD)',
        officialUrl: 'https://pib.gov.in',
        publishedDate: todayIso,
        applicableDates: 'Ongoing',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
    ]);
  }

  // 20. Admit Card & Call Letter Guidance Entries (Part 40)
  const existingAlerts = await db.select({ id: admitCardAlerts.id }).from(admitCardAlerts).limit(1);
  if (existingAlerts.length === 0) {
    const todayIso = new Date().toISOString().slice(0, 10);
    await db.insert(admitCardAlerts).values([
      {
        title: 'Agniveer Online CEE Admit Card — Official Download Guide',
        alertKind: 'admit_card',
        cycleLabel: '2026–2027 Cycle',
        officialDownloadUrl: 'https://joinindianarmy.nic.in',
        instructions: 'Visit joinindianarmy.nic.in personally, open Candidate Login (Agniveer), enter your own credentials and captcha, then open Online CEE Admit Card to print on clean A4 paper without folding the barcode/QR.',
        requiredDocs: ['Printed CEE Admit Card (A4)', 'Original Aadhaar Card / Photo ID', '2 Recent Passport Photographs', 'Black/Blue Ballpoint Pen (verify exam sheet instructions)'],
        examReportingInfo: 'Arrive strictly before gate closing time stated on your personal admit card. Verify exam centre city and shift carefully.',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
      {
        title: 'Rally & SSB Call Letter — Reporting Guidance',
        alertKind: 'call_letter',
        cycleLabel: '2026–2027 Cycle',
        officialDownloadUrl: 'https://joinindianarmy.nic.in',
        instructions: 'Log in directly to your authorized Join Indian Army account (or Territorial Army portal for TA entries) to check Call Letter availability. Never share your portal password or OTP with anyone.',
        requiredDocs: ['Printed Call Letter', 'Original 10th/12th Marksheets', 'Domicile & Caste/Category Certificates', 'Unmarried & School Character Certificates', '20 Matte-Finish White-Background Photos'],
        examReportingInfo: 'Check exact reporting venue, date, and medical/physical kit instructions printed on your official call letter.',
        lastVerifiedDate: todayIso,
        isVerified: true,
      },
    ]);
  }
}

export async function getAdminStats() {
  const counts = await db.execute(sql`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM membership_records WHERE status = 'active_member') AS active_members,
      (SELECT COUNT(*)::int FROM users WHERE profile_completed_at IS NULL) AS incomplete_profiles,
      (SELECT COUNT(*)::int FROM history_articles) AS total_articles,
      (SELECT COUNT(*)::int FROM recruitment_tracks) AS total_tracks,
      (SELECT COUNT(*)::int FROM study_materials) AS total_pdfs,
      (SELECT COALESCE(SUM(download_count), 0)::int FROM study_materials) AS total_downloads,
      (SELECT COUNT(*)::int FROM youtube_videos) AS total_videos,
      (SELECT COUNT(*)::int FROM media_library) AS total_media,
      (SELECT COUNT(*)::int FROM support_requests WHERE status = 'open') AS pending_tickets,
      (SELECT COUNT(*)::int FROM executives WHERE is_active = true) AS active_executives,
      (SELECT COUNT(*)::int FROM subscriptions WHERE status = 'active') AS active_subscriptions,
      (SELECT COUNT(*)::int FROM recruitment_applications WHERE assistance_status NOT IN ('completed', 'closed_withdrawn')) AS open_applications,
      (SELECT COUNT(*)::int FROM application_documents WHERE status IN ('submitted_for_review', 'under_verification')) AS pending_doc_reviews,
      (SELECT COUNT(*)::int FROM recruitment_updates WHERE is_archived = false) AS recruitment_updates_count
  `);
  return counts.rows[0] ?? {};
}

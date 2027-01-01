import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  lmsLessons,
  mockTestQuestions,
  mockTests,
  questionBank,
  recruitmentTracks,
  subjects,
  syllabusChapters,
  trackSubjects,
} from './schema.ts';

export function normalizeQuestionFingerprint(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 180);
}

let lmsSeedPromise: Promise<void> | null = null;

export function ensureLmsSeeded(): Promise<void> {
  if (!lmsSeedPromise) {
    lmsSeedPromise = runLmsSeed().catch((err) => {
      lmsSeedPromise = null;
      console.error('LMS seed error:', err);
    });
  }
  return lmsSeedPromise;
}

async function ensureExtraSubjects() {
  const extraSubjects = [
    {
      slug: 'reasoning',
      name: 'Logical Reasoning',
      description: 'Number series, coding-decoding, blood relations, direction sense, and non-verbal reasoning.',
      sortOrder: 5,
    },
    {
      slug: 'english',
      name: 'General English',
      description: 'Comprehension passages, grammar usage, vocabulary, synonyms, antonyms, and sentence correction.',
      sortOrder: 6,
    },
    {
      slug: 'computer-knowledge',
      name: 'Computer Knowledge',
      description: 'Hardware fundamentals, operating systems, MS Office, networking basics, and cyber hygiene.',
      sortOrder: 7,
    },
    {
      slug: 'military-awareness',
      name: 'Military & Defence Awareness',
      description: 'Indian Army rank structure, commands, gallantry awards, regimental heritage, and defence geography.',
      sortOrder: 8,
    },
  ];

  for (const s of extraSubjects) {
    await db
      .insert(subjects)
      .values(s)
      .onConflictDoNothing({ target: subjects.slug });
  }
}

async function ensureTrackSubjectMappings() {
  const existing = await db.select({ id: trackSubjects.id }).from(trackSubjects).limit(1);
  if (existing.length > 0) return;

  const allTracks = await db.select().from(recruitmentTracks);
  const allSubjects = await db.select().from(subjects);
  const validSlugs = new Set(allSubjects.map((s) => s.slug));

  const mapByTrack: Record<string, string[]> = {
    'agniveer-gd': ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'military-awareness'],
    'agniveer-technical': ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'computer-knowledge', 'military-awareness'],
    'agniveer-clerk': ['general-knowledge', 'general-science', 'mathematics', 'english', 'computer-knowledge', 'military-awareness'],
    'agniveer-tradesman': ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'military-awareness'],
    'soldier-gd': ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'military-awareness'],
    'technical-entry': ['mathematics', 'general-science', 'english', 'reasoning', 'computer-knowledge', 'military-awareness'],
    'territorial-army': ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'english', 'military-awareness'],
  };

  const rows: Array<{ trackSlug: string; subjectSlug: string; sortOrder: number; isActive: boolean }> = [];
  for (const t of allTracks) {
    const list = mapByTrack[t.slug] ?? ['general-knowledge', 'general-science', 'mathematics', 'reasoning', 'military-awareness'];
    list.forEach((subj, idx) => {
      if (validSlugs.has(subj)) {
        rows.push({ trackSlug: t.slug, subjectSlug: subj, sortOrder: idx + 1, isActive: true });
      }
    });
  }

  if (rows.length > 0) {
    await db.insert(trackSubjects).values(rows).onConflictDoNothing();
  }
}

async function ensureLessonsSeeded() {
  const existing = await db.select({ id: lmsLessons.id }).from(lmsLessons).limit(1);
  if (existing.length > 0) return;

  const chapters = await db.select().from(syllabusChapters);
  const findChapter = (trackSlug: string, subjectSlug: string) =>
    chapters.find((c) => c.trackSlug === trackSlug && c.subjectSlug === subjectSlug)?.id ?? null;

  const lessonSeeds = [
    {
      trackSlug: 'agniveer-gd',
      subjectSlug: 'general-knowledge',
      chapterId: findChapter('agniveer-gd', 'general-knowledge'),
      lessonNumber: 1,
      title: 'Indian Geography: Mountain Passes, Rivers & Strategic Borders',
      description: 'Core geographical facts frequently tested in Agniveer GD and Soldier GD examinations.',
      objectives: [
        'Identify major Himalayan passes connecting border states and valleys.',
        'Distinguish Himalayan perennial rivers from peninsular seasonal rivers.',
        'Recall key international land borders of India with length order.',
      ],
      contentBody:
        'India shares land borders with seven countries: Bangladesh (longest), China, Pakistan, Nepal, Myanmar, Bhutan, and Afghanistan (shortest). Understanding terrain geography is foundational for both written examinations and defence awareness.\n\nMajor Himalayan Passes:\n- Zoji La (Jammu & Kashmir / Ladakh): connects Srinagar valley to Kargil and Leh.\n- Rohtang Pass (Himachal Pradesh): connects Kullu valley to Lahaul-Spiti.\n- Nathu La (Sikkim): historic high-altitude trade pass on the Indo-China border.\n- Shipki La (Himachal Pradesh): entry point of the Sutlej river into India.\n\nRiver Systems:\nThe Indus, Ganga, and Brahmaputra form the Himalayan perennial systems fed by glaciers and monsoon rainfall. Peninsular rivers such as Godavari (Dakshin Ganga), Krishna, Kaveri, and Mahanadi flow east into the Bay of Bengal, whereas Narmada and Tapi flow west into the Arabian Sea.',
      notesText: 'Mnemonic for border length descending: B-C-P-N-M-B-A (Bangladesh, China, Pakistan, Nepal, Myanmar, Bhutan, Afghanistan).',
      difficulty: 'Beginner',
      estimatedMinutes: 25,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-gd',
      subjectSlug: 'general-knowledge',
      chapterId: findChapter('agniveer-gd', 'general-knowledge'),
      lessonNumber: 2,
      title: 'Indian Constitution: Fundamental Rights & Defence Structure',
      description: 'Articles 12–35, Supreme Commander provisions, and key constitutional bodies.',
      objectives: [
        'Recall the six Fundamental Rights and their article ranges.',
        'Understand the constitutional role of the President as Supreme Commander.',
        'Differentiate between Directive Principles and Fundamental Duties.',
      ],
      contentBody:
        'The Constitution of India came into effect on 26 January 1950. Under Article 53(2), the President of India is the Supreme Commander of the Defence Forces of the Union, acting on the advice of the Council of Ministers headed by the Prime Minister.\n\nSix Fundamental Rights (Part III, Articles 12–35):\n1. Right to Equality (Articles 14–18)\n2. Right to Freedom (Articles 19–22)\n3. Right against Exploitation (Articles 23–24)\n4. Right to Freedom of Religion (Articles 25–28)\n5. Cultural and Educational Rights (Articles 29–30)\n6. Right to Constitutional Remedies (Article 32 — called the heart and soul of the Constitution by Dr. B. R. Ambedkar).\n\nFundamental Duties were added to Part IV-A (Article 51A) by the 42nd Constitutional Amendment Act, 1976.',
      notesText: 'Remember Article 32 (Supreme Court writs) vs Article 226 (High Court writs).',
      difficulty: 'Intermediate',
      estimatedMinutes: 30,
      videoUrl: '',
      isPublished: true,
      sortOrder: 2,
    },
    {
      trackSlug: 'agniveer-gd',
      subjectSlug: 'mathematics',
      chapterId: findChapter('agniveer-gd', 'mathematics'),
      lessonNumber: 1,
      title: 'Percentages, Profit & Loss — Speed Calculation Drills',
      description: 'Fraction-to-percentage conversions and rapid cost/selling price problem solving.',
      objectives: [
        'Memorize fraction equivalents from 1/2 to 1/12.',
        'Apply successive percentage change formula accurately.',
        'Solve marked price, discount, and net profit problems under 45 seconds.',
      ],
      contentBody:
        'High-scoring Agniveer candidates convert percentages to simple fractions immediately:\n- 12.5% = 1/8, 16.67% = 1/6, 20% = 1/5, 25% = 1/4, 33.33% = 1/3, 37.5% = 3/8.\n\nCore Formulas:\n- Profit % = ((SP - CP) / CP) × 100\n- Loss % = ((CP - SP) / CP) × 100\n- Successive change of a% and b%: a + b + (ab / 100)\n- Discount is always calculated on Marked Price (MP), never on Cost Price (CP).\n\nWorked Example:\nIf an article is bought for ₹400 and sold at a 15% profit, SP = 400 × 1.15 = ₹460. Always verify whether the question asks for profit amount or selling price.',
      notesText: 'Practice 20 mental conversions daily before attempting mock tests.',
      difficulty: 'Beginner',
      estimatedMinutes: 30,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-gd',
      subjectSlug: 'general-science',
      chapterId: findChapter('agniveer-gd', 'general-science'),
      lessonNumber: 1,
      title: 'Force, Motion & SI Units — Core Physics Foundations',
      description: 'Newton’s three laws of motion, standard SI units, and practical military examples.',
      objectives: [
        'List SI units of force, work, power, pressure, and resistance.',
        'State Newton’s three laws with everyday and recoil examples.',
        'Calculate speed, velocity, and uniform acceleration.',
      ],
      contentBody:
        'Measurement accuracy is essential in General Science across GD, Technical, and Tradesman papers.\n\nEssential SI Units:\n- Force: Newton (N)\n- Work & Energy: Joule (J)\n- Power: Watt (W)\n- Pressure: Pascal (Pa = N/m²)\n- Electric Current: Ampere (A)\n- Electrical Resistance: Ohm (Ω)\n- Frequency: Hertz (Hz)\n\nNewton’s Laws:\n1. First Law (Inertia): A body remains at rest or uniform motion unless acted upon by an external force.\n2. Second Law: F = m × a (rate of change of momentum is proportional to applied force).\n3. Third Law: Every action has an equal and opposite reaction — exemplified by rifle recoil and rocket propulsion.',
      notesText: 'Never confuse Weight (Newton, vector) with Mass (kilogram, scalar).',
      difficulty: 'Beginner',
      estimatedMinutes: 25,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-gd',
      subjectSlug: 'military-awareness',
      chapterId: null,
      lessonNumber: 1,
      title: 'Indian Army Commands, Ranks & Gallantry Awards',
      description: 'Complete structural orientation to the seven Army Commands, commissioned ranks, and wartime/peacetime honours.',
      objectives: [
        'Name all seven commands of the Indian Army and their headquarters.',
        'Arrange commissioned and junior commissioned officer ranks correctly.',
        'Differentiate wartime and peacetime gallantry awards.',
      ],
      contentBody:
        'The Indian Army is organized into six operational commands and one training command:\n- Northern Command: Udhampur\n- Western Command: Chandimandir\n- Eastern Command: Kolkata\n- Southern Command: Pune\n- Central Command: Lucknow\n- South Western Command: Jaipur\n- Army Training Command (ARTRAC): Shimla\n\nWartime Gallantry Awards (in order of precedence): Param Vir Chakra (PVC), Maha Vir Chakra (MVC), Vir Chakra (VrC).\nPeacetime Gallantry Awards: Ashoka Chakra, Kirti Chakra, Shaurya Chakra.',
      notesText: 'Major Somnath Sharma was the first recipient of the Param Vir Chakra (1947).',
      difficulty: 'Beginner',
      estimatedMinutes: 20,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-technical',
      subjectSlug: 'general-science',
      chapterId: findChapter('agniveer-technical', 'general-science'),
      lessonNumber: 1,
      title: 'Electricity, Ohm’s Law & Circuit Analysis',
      description: 'Series and parallel resistor networks, electrical power formulas, and household circuit safety.',
      objectives: [
        'Apply V = IR accurately across mixed circuits.',
        'Compute equivalent resistance in series and parallel combinations.',
        'Solve kilowatt-hour (unit) energy consumption calculations.',
      ],
      contentBody:
        'Ohm’s Law states that at constant temperature, the current through a conductor is directly proportional to the potential difference across its ends: V = I × R.\n\nSeries Combination: R_eq = R1 + R2 + R3 (same current flows through every resistor).\nParallel Combination: 1/R_eq = 1/R1 + 1/R2 + 1/R3 (same voltage across every branch).\n\nPower Equations:\nP = V × I = I² × R = V² / R.\n1 commercial unit of electrical energy = 1 kWh = 3.6 × 10⁶ Joules.',
      notesText: 'In parallel circuits, equivalent resistance is always smaller than the smallest branch resistor.',
      difficulty: 'Intermediate',
      estimatedMinutes: 35,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-clerk',
      subjectSlug: 'english',
      chapterId: null,
      lessonNumber: 1,
      title: 'Reading Comprehension & Active-Passive Voice Mastery',
      description: 'High-weightage grammar accuracy rules and structured passage-skimming strategies for Clerk/SKT.',
      objectives: [
        'Convert tenses accurately between active and passive voice.',
        'Apply subject-verb agreement rules on tricky collective nouns.',
        'Extract central ideas and inference answers from short passages.',
      ],
      contentBody:
        'In Agniveer Clerk/SKT examinations, English carries major scoring weight. Focus first on structural accuracy before speed.\n\nKey Subject-Verb Agreement Rules:\n- Subjects joined by "either...or" / "neither...nor" take a verb agreeing with the nearest subject.\n- Phrases like "along with", "as well as", and "together with" do NOT make a singular subject plural.\n- Uncountable nouns (furniture, information, luggage, advice) always take singular verbs.\n\nActive-Passive Quick Rule:\nThe object of the active sentence becomes the subject of the passive sentence, always using a form of "be" + past participle (V3). Continuous tenses require "being"; perfect tenses require "been".',
      notesText: 'Read the comprehension questions BEFORE scanning the passage.',
      difficulty: 'Intermediate',
      estimatedMinutes: 30,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-clerk',
      subjectSlug: 'computer-knowledge',
      chapterId: null,
      lessonNumber: 1,
      title: 'Computer Architecture, Memory Hierarchy & MS Office Shortcuts',
      description: 'CPU components, volatile vs non-volatile memory, and essential spreadsheet shortcuts.',
      objectives: [
        'Compare RAM, ROM, Cache, and secondary storage characteristics.',
        'Identify CPU subsystems (ALU, CU, Registers).',
        'Recall fundamental Excel and Word operational shortcuts.',
      ],
      contentBody:
        'A digital computer operates on the Input → Process → Output → Storage cycle.\n\nMemory Hierarchy (fastest to slowest):\nRegisters → L1/L2 Cache → RAM (volatile primary memory) → SSD / HDD (non-volatile secondary storage).\n\nEssential Office Concepts:\n- MS Word: Ctrl+B (Bold), Ctrl+H (Find & Replace), F7 (Spell Check).\n- MS Excel: Every formula starts with "="; SUM(), AVERAGE(), COUNT(), MAX().\n- Networking: LAN covers local buildings, WAN spans cities/countries; IPv4 uses 32-bit addresses.',
      notesText: '1 Byte = 8 Bits; 1 KB = 1024 Bytes (binary convention).',
      difficulty: 'Beginner',
      estimatedMinutes: 25,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'agniveer-tradesman',
      subjectSlug: 'reasoning',
      chapterId: null,
      lessonNumber: 1,
      title: 'Number Series, Coding-Decoding & Direction Sense',
      description: 'Pattern-recognition frameworks to solve reasoning questions swiftly without guesswork.',
      objectives: [
        'Spot arithmetic, geometric, square, and alternating series patterns.',
        'Apply A=1..Z=26 positional values for letter coding.',
        'Compute final displacement using Pythagoras theorem in direction problems.',
      ],
      contentBody:
        'Step 1 in Number Series: Always compute first differences between consecutive terms. If irregular, check second differences, squares (n², n²±1), cubes (n³), or alternating odd/even subsequences.\n\nDirection Sense:\nDraw a compass cross immediately (N up, S down, E right, W left). Use the Pythagorean theorem √(a² + b²) to determine shortest straight-line distance from the starting point.',
      notesText: 'Remember EJOTY = 5, 10, 15, 20, 25 for fast alphabet position lookups.',
      difficulty: 'Beginner',
      estimatedMinutes: 25,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
    {
      trackSlug: 'territorial-army',
      subjectSlug: 'military-awareness',
      chapterId: null,
      lessonNumber: 1,
      title: 'Territorial Army Role, Officer Duties & National Security Overview',
      description: 'Understanding TA as the Citizens’ Army, operational support roles, and PIB preparation themes.',
      objectives: [
        'Summarize the statutory role of the Territorial Army.',
        'Distinguish part-time TA officer service from regular Army commission.',
        'Prepare concise current-affairs notes for written and interview rounds.',
      ],
      contentBody:
        'The Territorial Army (TA), inaugurated on 9 October 1949, is known as the Citizens’ Army. It relieves the regular Army from static duties, assists civil administration during natural calamities, and provides units for the regular Army as and when required.\n\nPreparation priorities include Reasoning, Elementary Mathematics, General Knowledge (with strong emphasis on Indian polity, economy, and defence affairs), and English comprehension.',
      notesText: 'Keep a daily 15-minute current-affairs notebook covering national security and sports.',
      difficulty: 'Intermediate',
      estimatedMinutes: 25,
      videoUrl: '',
      isPublished: true,
      sortOrder: 1,
    },
  ];

  await db.insert(lmsLessons).values(lessonSeeds);
}

async function ensureQuestionsSeeded() {
  const existing = await db.select({ id: questionBank.id }).from(questionBank).limit(1);
  if (existing.length > 0) return;

  const rawQuestions = [
    // General Knowledge
    {
      questionType: 'single_mcq',
      questionText: 'Who is the constitutional Supreme Commander of the Indian Armed Forces?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Prime Minister of India' },
        { id: 'B', text: 'President of India' },
        { id: 'C', text: 'Chief of Defence Staff' },
        { id: 'D', text: 'Defence Minister of India' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'Under Article 53(2) of the Constitution of India, the supreme command of the Defence Forces is vested in the President of India.',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      topic: 'Indian Constitution',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Constitution of India, Article 53(2)',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Which country shares the longest land border with India?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'China' },
        { id: 'B', text: 'Pakistan' },
        { id: 'C', text: 'Bangladesh' },
        { id: 'D', text: 'Nepal' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Bangladesh shares the longest land border with India at approximately 4,096 km.',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      topic: 'Indian Geography',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Geography / MHA Border Data',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Zoji La mountain pass connects which pair of locations?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Shimla and Tibet' },
        { id: 'B', text: 'Srinagar valley and Kargil/Leh' },
        { id: 'C', text: 'Gangtok and Chumbi Valley' },
        { id: 'D', text: 'Manali and Keylong' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'Zoji La is a high mountain pass in the Himalayas connecting the Kashmir Valley (Srinagar) with Kargil and Leh.',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      topic: 'Mountain Passes',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class XI Geography',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Which Fundamental Right was described as the "heart and soul" of the Constitution by Dr. B. R. Ambedkar?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Right to Equality (Article 14)' },
        { id: 'B', text: 'Right to Freedom (Article 19)' },
        { id: 'C', text: 'Right to Constitutional Remedies (Article 32)' },
        { id: 'D', text: 'Right to Education (Article 21A)' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Article 32 empowers citizens to move the Supreme Court directly for enforcement of Fundamental Rights.',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      topic: 'Indian Constitution',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Constitution of India, Article 32',
    },
    {
      questionType: 'multiple_correct',
      questionText: 'Select ALL rivers that flow westward into the Arabian Sea:',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Narmada' },
        { id: 'B', text: 'Godavari' },
        { id: 'C', text: 'Tapi' },
        { id: 'D', text: 'Mahanadi' },
      ],
      correctAnswerJson: ['A', 'C'],
      explanation: 'Narmada and Tapi are major peninsular west-flowing rivers draining into the Arabian Sea, while Godavari and Mahanadi flow east into the Bay of Bengal.',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      topic: 'River Systems',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class IX Drainage',
    },
    {
      questionType: 'true_false',
      questionText: 'The Army Training Command (ARTRAC) of the Indian Army is headquartered in Shimla.',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'True' },
        { id: 'B', text: 'False' },
      ],
      correctAnswerJson: ['A'],
      explanation: 'Yes, the Army Training Command (ARTRAC) is located in Shimla, Himachal Pradesh.',
      trackSlug: 'all',
      subjectSlug: 'military-awareness',
      topic: 'Army Commands',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Indian Army Official Structure',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Where is the headquarters of the Northern Command of the Indian Army located?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Chandimandir' },
        { id: 'B', text: 'Udhampur' },
        { id: 'C', text: 'Pune' },
        { id: 'D', text: 'Kolkata' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'Northern Command is headquartered at Udhampur (Jammu & Kashmir).',
      trackSlug: 'all',
      subjectSlug: 'military-awareness',
      topic: 'Army Commands',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Indian Army Official Structure',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Who was the first recipient of the Param Vir Chakra?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Major Somnath Sharma' },
        { id: 'B', text: 'Capt. Vikram Batra' },
        { id: 'C', text: 'Havildar Abdul Hamid' },
        { id: 'D', text: 'Major Shaitan Singh' },
      ],
      correctAnswerJson: ['A'],
      explanation: 'Major Somnath Sharma (4th Battalion, Kumaon Regiment) was posthumously awarded India’s first Param Vir Chakra for the Battle of Badgam in 1947.',
      trackSlug: 'all',
      subjectSlug: 'military-awareness',
      topic: 'Gallantry Awards',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Ministry of Defence Honours Archive',
    },
    {
      questionType: 'fill_blank',
      questionText: 'The Territorial Army Day is observed in India every year on 9 _________.',
      passageText: '',
      optionsJson: [],
      correctAnswerJson: ['october'],
      explanation: 'The Territorial Army was inaugurated by the first Indian Governor-General, C. Rajagopalachari, on 9 October 1949.',
      trackSlug: 'all',
      subjectSlug: 'military-awareness',
      topic: 'Territorial Army',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0,
      sourceReference: 'Territorial Army Historical Record',
    },

    // General Science
    {
      questionType: 'single_mcq',
      questionText: 'What is the SI unit of electrical resistance?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Ampere' },
        { id: 'B', text: 'Volt' },
        { id: 'C', text: 'Ohm' },
        { id: 'D', text: 'Watt' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Electrical resistance is measured in Ohms (Ω), defined as volts per ampere.',
      trackSlug: 'all',
      subjectSlug: 'general-science',
      topic: 'SI Units',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class X Physics',
    },
    {
      questionType: 'single_mcq',
      questionText: 'The recoil of a rifle when a bullet is fired demonstrates which law of motion?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Newton’s First Law' },
        { id: 'B', text: 'Newton’s Second Law' },
        { id: 'C', text: 'Newton’s Third Law' },
        { id: 'D', text: 'Law of Gravitation' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'According to Newton’s Third Law, the forward force on the bullet creates an equal and opposite backward reaction force on the rifle.',
      trackSlug: 'all',
      subjectSlug: 'general-science',
      topic: 'Force & Motion',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class IX Motion & Force',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Two resistors of 6 Ω and 3 Ω are connected in parallel. What is their equivalent resistance?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '9 Ω' },
        { id: 'B', text: '4.5 Ω' },
        { id: 'C', text: '2 Ω' },
        { id: 'D', text: '1.5 Ω' },
      ],
      correctAnswerJson: ['C'],
      explanation: '1/R = 1/6 + 1/3 = 3/6 = 1/2, so R = 2 Ω.',
      trackSlug: 'agniveer-technical',
      subjectSlug: 'general-science',
      topic: 'Electricity & Circuits',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class X Electricity',
    },
    {
      questionType: 'true_false',
      questionText: 'One commercial unit (1 kWh) of electrical energy equals 3.6 × 10⁶ Joules.',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'True' },
        { id: 'B', text: 'False' },
      ],
      correctAnswerJson: ['A'],
      explanation: '1 kWh = 1000 W × 3600 s = 3,600,000 J = 3.6 × 10⁶ J.',
      trackSlug: 'all',
      subjectSlug: 'general-science',
      topic: 'Electricity & Circuits',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Class X Physics',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Which vitamin is primarily synthesized in human skin upon exposure to sunlight?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Vitamin A' },
        { id: 'B', text: 'Vitamin C' },
        { id: 'C', text: 'Vitamin D' },
        { id: 'D', text: 'Vitamin K' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Sunlight triggers Vitamin D synthesis in the skin, essential for calcium absorption and bone strength.',
      trackSlug: 'all',
      subjectSlug: 'general-science',
      topic: 'Human Biology',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'NCERT Science',
    },

    // Mathematics
    {
      questionType: 'single_mcq',
      questionText: 'An article bought for ₹400 is sold at a 15% profit. What is the selling price?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '₹440' },
        { id: 'B', text: '₹450' },
        { id: 'C', text: '₹460' },
        { id: 'D', text: '₹475' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'SP = 400 + (15/100 × 400) = 400 + 60 = ₹460.',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      topic: 'Profit & Loss',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard Arithmetic Practice',
    },
    {
      questionType: 'single_mcq',
      questionText: 'A runner completes 1.6 km in 5 minutes 20 seconds. What is the average speed in m/s?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '4 m/s' },
        { id: 'B', text: '5 m/s' },
        { id: 'C', text: '6 m/s' },
        { id: 'D', text: '8 m/s' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'Distance = 1600 m; Time = 320 s. Speed = 1600 / 320 = 5 m/s.',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      topic: 'Speed & Distance',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard Arithmetic Practice',
    },
    {
      questionType: 'single_mcq',
      questionText: 'If the ratio of two numbers is 3:5 and their sum is 96, what is the larger number?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '36' },
        { id: 'B', text: '48' },
        { id: 'C', text: '60' },
        { id: 'D', text: '72' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Total parts = 3 + 5 = 8. Each part = 96 / 8 = 12. Larger number = 5 × 12 = 60.',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      topic: 'Ratio & Proportion',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard Arithmetic Practice',
    },
    {
      questionType: 'fill_blank',
      questionText: 'Simple interest on ₹2,000 at 5% per annum for 3 years is ₹_______.',
      passageText: '',
      optionsJson: [],
      correctAnswerJson: ['300'],
      explanation: 'SI = (P × R × T) / 100 = (2000 × 5 × 3) / 100 = ₹300.',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      topic: 'Simple Interest',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0,
      sourceReference: 'Standard Arithmetic Practice',
    },
    {
      questionType: 'single_mcq',
      questionText: 'What is the value of 37.5% expressed as a simplified fraction?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '3/4' },
        { id: 'B', text: '3/8' },
        { id: 'C', text: '5/8' },
        { id: 'D', text: '2/5' },
      ],
      correctAnswerJson: ['B'],
      explanation: '37.5 / 100 = 375 / 1000 = 3/8.',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      topic: 'Percentages',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard Arithmetic Practice',
    },

    // Reasoning
    {
      questionType: 'single_mcq',
      questionText: 'Find the missing number in the series: 2, 6, 12, 20, 30, ?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '38' },
        { id: 'B', text: '40' },
        { id: 'C', text: '42' },
        { id: 'D', text: '44' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'Differences increase by 2 each step: +4, +6, +8, +10, +12. So 30 + 12 = 42.',
      trackSlug: 'all',
      subjectSlug: 'reasoning',
      topic: 'Number Series',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Logical Reasoning Drills',
    },
    {
      questionType: 'single_mcq',
      questionText: 'A soldier walks 3 km North, then turns East and walks 4 km. How far is he from the starting point?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '5 km' },
        { id: 'B', text: '6 km' },
        { id: 'C', text: '7 km' },
        { id: 'D', text: '4.5 km' },
      ],
      correctAnswerJson: ['A'],
      explanation: 'By Pythagoras theorem: √(3² + 4²) = √25 = 5 km.',
      trackSlug: 'all',
      subjectSlug: 'reasoning',
      topic: 'Direction Sense',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Logical Reasoning Drills',
    },
    {
      questionType: 'single_mcq',
      questionText: 'If ARMY is coded as BSNZ, how is DUTY coded using the same rule?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'EVUZ' },
        { id: 'B', text: 'EUVZ' },
        { id: 'C', text: 'CTSX' },
        { id: 'D', text: 'EVTA' },
      ],
      correctAnswerJson: ['A'],
      explanation: 'Each letter shifts forward by +1 in the alphabet: D→E, U→V, T→U, Y→Z.',
      trackSlug: 'all',
      subjectSlug: 'reasoning',
      topic: 'Coding-Decoding',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Logical Reasoning Drills',
    },

    // English & Passage
    {
      questionType: 'passage',
      passageText:
        'Consistent daily preparation outlasts sudden bursts of effort. Candidates who split their morning between endurance running and focused syllabus revision build both physical stamina and examination composure over several months.',
      questionText: 'According to the passage, what produces lasting physical stamina and examination composure?',
      optionsJson: [
        { id: 'A', text: 'Studying only during the final week' },
        { id: 'B', text: 'Consistent daily balance of physical training and syllabus revision' },
        { id: 'C', text: 'Replacing revision with full-length tests only' },
        { id: 'D', text: 'Randomly changing preparation tracks every month' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'The passage explicitly states that splitting the morning between endurance running and focused revision builds stamina and composure.',
      trackSlug: 'agniveer-clerk',
      subjectSlug: 'english',
      topic: 'Reading Comprehension',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Sangharsh Battalion Verbal Practice',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Choose the correct verb form: "Neither the captain nor the soldiers _____ absent today."',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'is' },
        { id: 'B', text: 'was' },
        { id: 'C', text: 'are' },
        { id: 'D', text: 'has been' },
      ],
      correctAnswerJson: ['C'],
      explanation: 'With "neither...nor", the verb agrees with the nearer subject ("soldiers", plural), so "are" is correct.',
      trackSlug: 'all',
      subjectSlug: 'english',
      topic: 'Subject-Verb Agreement',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard English Grammar',
    },
    {
      questionType: 'single_mcq',
      questionText: 'Select the passive voice form of: "The instructor explained the map."',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'The map is explained by the instructor.' },
        { id: 'B', text: 'The map was explained by the instructor.' },
        { id: 'C', text: 'The map had explained by the instructor.' },
        { id: 'D', text: 'The instructor was explaining the map.' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'Simple past active ("explained") transforms to "was/were + V3" ("was explained").',
      trackSlug: 'all',
      subjectSlug: 'english',
      topic: 'Active-Passive Voice',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Standard English Grammar',
    },

    // Computer Knowledge
    {
      questionType: 'single_mcq',
      questionText: 'Which of the following is volatile primary memory?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'ROM' },
        { id: 'B', text: 'RAM' },
        { id: 'C', text: 'Hard Disk Drive' },
        { id: 'D', text: 'Optical DVD' },
      ],
      correctAnswerJson: ['B'],
      explanation: 'RAM (Random Access Memory) loses its stored contents when power is switched off, making it volatile.',
      trackSlug: 'all',
      subjectSlug: 'computer-knowledge',
      topic: 'Memory Hierarchy',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Fundamentals of Computing',
    },
    {
      questionType: 'multiple_correct',
      questionText: 'Select ALL valid keyboard shortcuts in MS Word / Office:',
      passageText: '',
      optionsJson: [
        { id: 'A', text: 'Ctrl + C — Copy' },
        { id: 'B', text: 'Ctrl + V — Paste' },
        { id: 'C', text: 'Ctrl + Z — Redo last undone action' },
        { id: 'D', text: 'Ctrl + S — Save document' },
      ],
      correctAnswerJson: ['A', 'B', 'D'],
      explanation: 'Ctrl+Z is Undo (not Redo, which is Ctrl+Y). Ctrl+C, Ctrl+V, and Ctrl+S are Copy, Paste, and Save respectively.',
      trackSlug: 'all',
      subjectSlug: 'computer-knowledge',
      topic: 'MS Office Basics',
      difficulty: 'Medium',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'MS Office Documentation',
    },
    {
      questionType: 'single_mcq',
      questionText: 'How many bits constitute 1 Byte?',
      passageText: '',
      optionsJson: [
        { id: 'A', text: '4 bits' },
        { id: 'B', text: '8 bits' },
        { id: 'C', text: '16 bits' },
        { id: 'D', text: '32 bits' },
      ],
      correctAnswerJson: ['B'],
      explanation: '1 standard byte consists of 8 binary bits.',
      trackSlug: 'all',
      subjectSlug: 'computer-knowledge',
      topic: 'Data Representation',
      difficulty: 'Easy',
      marks: 2,
      negativeMarks: 0.5,
      sourceReference: 'Fundamentals of Computing',
    },
  ];

  await db.insert(questionBank).values(
    rawQuestions.map((q) => ({
      ...q,
      fingerprint: normalizeQuestionFingerprint(q.questionText),
      isVerified: true,
      isPublished: true,
      language: 'English',
    })),
  );
}

async function ensureMockTestsSeeded() {
  const existing = await db.select({ id: mockTests.id }).from(mockTests).limit(1);
  if (existing.length > 0) return;

  const allQuestions = await db.select().from(questionBank).where(eq(questionBank.isPublished, true));

  const testsToCreate = [
    {
      slug: 'agniveer-gd-starter-mock-1',
      title: 'Agniveer GD — Full Foundation Mock Test',
      testType: 'simulation',
      trackSlug: 'agniveer-gd',
      subjectSlug: '',
      instructions:
        'Balanced mixed-section mock covering General Knowledge, Science, Mathematics, Reasoning, and Military Awareness. Timer is enforced by the server. +2 for correct, -0.5 for incorrect.',
      totalQuestions: Math.min(15, allQuestions.length),
      durationMinutes: 20,
      marksPerQuestion: 2,
      negativeMarks: 0.5,
      passingMarks: 12,
      totalMarks: Math.min(15, allQuestions.length) * 2,
      attemptLimit: 0,
      randomizeQuestions: true,
      randomizeOptions: true,
      revealAnswersMode: 'after_submit',
      multiSelectScoring: 'exact',
      isPublished: true,
    },
    {
      slug: 'subject-gk-defence-drill',
      title: 'General Knowledge & Defence Awareness Test',
      testType: 'subject_wise',
      trackSlug: 'all',
      subjectSlug: 'general-knowledge',
      instructions:
        'Subject-focused assessment covering Indian Constitution, borders, mountain passes, and river systems.',
      totalQuestions: 5,
      durationMinutes: 8,
      marksPerQuestion: 2,
      negativeMarks: 0.5,
      passingMarks: 4,
      totalMarks: 10,
      attemptLimit: 0,
      randomizeQuestions: true,
      randomizeOptions: false,
      revealAnswersMode: 'after_submit',
      multiSelectScoring: 'partial',
      isPublished: true,
    },
    {
      slug: 'subject-mathematics-speed-test',
      title: 'Mathematics Speed & Accuracy Drill',
      testType: 'subject_wise',
      trackSlug: 'all',
      subjectSlug: 'mathematics',
      instructions:
        'Timed arithmetic drill testing percentages, profit & loss, ratio, speed, and simple interest.',
      totalQuestions: 5,
      durationMinutes: 10,
      marksPerQuestion: 2,
      negativeMarks: 0.5,
      passingMarks: 4,
      totalMarks: 10,
      attemptLimit: 0,
      randomizeQuestions: true,
      randomizeOptions: false,
      revealAnswersMode: 'after_submit',
      multiSelectScoring: 'exact',
      isPublished: true,
    },
    {
      slug: 'subject-science-technical-drill',
      title: 'General Science & Circuit Fundamentals',
      testType: 'subject_wise',
      trackSlug: 'agniveer-technical',
      subjectSlug: 'general-science',
      instructions:
        'Covers SI units, Newton’s laws, Ohm’s law, parallel resistance, and core human biology.',
      totalQuestions: 5,
      durationMinutes: 10,
      marksPerQuestion: 2,
      negativeMarks: 0.5,
      passingMarks: 4,
      totalMarks: 10,
      attemptLimit: 0,
      randomizeQuestions: false,
      randomizeOptions: false,
      revealAnswersMode: 'after_submit',
      multiSelectScoring: 'exact',
      isPublished: true,
    },
    {
      slug: 'clerk-english-computer-mock',
      title: 'Agniveer Clerk / SKT — English & Computer Practice',
      testType: 'practice',
      trackSlug: 'agniveer-clerk',
      subjectSlug: '',
      instructions:
        'Includes reading comprehension passage, active-passive voice, subject-verb agreement, memory hierarchy, and MS Office shortcuts.',
      totalQuestions: 6,
      durationMinutes: 12,
      marksPerQuestion: 4,
      negativeMarks: 1,
      passingMarks: 12,
      totalMarks: 24,
      attemptLimit: 0,
      randomizeQuestions: false,
      randomizeOptions: false,
      revealAnswersMode: 'after_submit',
      multiSelectScoring: 'partial',
      isPublished: true,
    },
  ];

  const insertedTests = await db.insert(mockTests).values(testsToCreate).returning();

  // Map deterministic question pools for specific tests so they always have rich mixed items
  const clerkTest = insertedTests.find((t) => t.slug === 'clerk-english-computer-mock');
  if (clerkTest) {
    const clerkQs = allQuestions.filter((q) =>
      q.subjectSlug === 'english' || q.subjectSlug === 'computer-knowledge'
    );
    if (clerkQs.length > 0) {
      await db.insert(mockTestQuestions).values(
        clerkQs.slice(0, 6).map((q, idx) => ({
          testId: clerkTest.id,
          questionId: q.id,
          sortOrder: idx + 1,
        })),
      );
    }
  }
}

async function runLmsSeed() {
  await ensureExtraSubjects();
  await ensureTrackSubjectMappings();
  await ensureLessonsSeeded();
  await ensureQuestionsSeeded();
  await ensureMockTestsSeeded();
}

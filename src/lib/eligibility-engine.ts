export interface EligibilityInput {
  dob?: string;
  ageYears: number;
  educationLevel: '8th' | '10th' | '12th-arts' | '12th-pcm' | 'iti-diploma' | 'graduate' | 'engineering';
  aggregatePercent: number;
  englishPercent: number;
  mathsPercent: number;
  pcmAggregatePercent: number;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  isEmployed: boolean;
  isUnmarried: boolean;
  hasJeeMain: boolean;
}

export interface TrackEligibilityResult {
  slug: string;
  title: string;
  status: 'eligible' | 'conditional' | 'not_eligible';
  reasons: string[];
  nextAction: string;
}

export function evaluateEligibility(input: EligibilityInput): { bmi: number; results: TrackEligibilityResult[]; eligibleCount: number } {
  const heightM = Math.max(1.2, input.heightCm / 100);
  const bmi = Number((input.weightKg / (heightM * heightM)).toFixed(1));
  const eduRank = {
    '8th': 1,
    '10th': 2,
    '12th-arts': 3,
    '12th-pcm': 4,
    'iti-diploma': 4,
    'graduate': 5,
    'engineering': 6,
  }[input.educationLevel];

  const results: TrackEligibilityResult[] = [];

  const bmiNote =
    bmi < 18.5
      ? `BMI ${bmi} is below typical healthy band (consult rally chart & nutrition guidance).`
      : bmi > 25
      ? `BMI ${bmi} is above typical healthy band (focus on steady aerobic conditioning).`
      : `BMI ${bmi} falls within a healthy general range.`;

  // 1. Agniveer General Duty
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    if (input.ageYears < 17.5 || input.ageYears > 21) {
      ok = false;
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs falls outside the standard 17.5–21 year Agniveer window.`);
    } else {
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs matches the standard 17.5–21 year band.`);
    }
    if (eduRank < 2) {
      ok = false;
      reasons.push('Minimum Class 10th / Matriculation required.');
    } else if (input.aggregatePercent < 45 && input.educationLevel === '10th') {
      ok = false;
      reasons.push(`Aggregate ${input.aggregatePercent}% is below the standard 45% requirement for Class 10th.`);
    } else {
      reasons.push('Educational qualification satisfies Class 10th threshold (minimum 33% per subject required).');
    }
    if (input.heightCm < 162) {
      conditional = true;
      reasons.push(`Height ${input.heightCm} cm may qualify only under specific regional relaxation norms (check your ARO notification).`);
    } else if (input.heightCm < 169) {
      conditional = true;
      reasons.push(`Height ${input.heightCm} cm depends on your state/region table on joinindianarmy.nic.in (standard plains ~169–170 cm).`);
    }
    if (input.chestCm < 77) {
      conditional = true;
      reasons.push(`Chest ${input.chestCm} cm is below the common 77 cm unexpanded benchmark (+5 cm expansion needed).`);
    }
    reasons.push(bmiNote);
    results.push({
      slug: 'agniveer-gd',
      title: 'Agniveer General Duty',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Start Agniveer GD CEE blueprint & 1.6 km conditioning.' : 'Review Agniveer Tradesman or Territorial Army alternatives.',
    });
  }

  // 2. Agniveer Technical
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    if (input.ageYears < 17.5 || input.ageYears > 21) {
      ok = false;
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs is outside 17.5–21 years.`);
    }
    if (input.educationLevel === '12th-pcm' || input.educationLevel === 'engineering') {
      if (input.pcmAggregatePercent < 50 && input.educationLevel === '12th-pcm') {
        ok = false;
        reasons.push(`10+2 aggregate ${input.pcmAggregatePercent}% is below the standard 50% Science threshold.`);
      } else {
        reasons.push('Science (Physics, Chemistry, Maths) & English educational path matches Technical criteria.');
      }
    } else if (input.educationLevel === 'iti-diploma') {
      conditional = true;
      reasons.push('ITI / Diploma holders qualify under specific approved trade lists — verify official notification.');
    } else {
      ok = false;
      reasons.push('Requires 10+2 Science (PCM + English) or notified ITI / Diploma qualification.');
    }
    if (input.heightCm < 166) {
      conditional = true;
      reasons.push(`Verify regional height relaxation for ${input.heightCm} cm.`);
    }
    results.push({
      slug: 'agniveer-technical',
      title: 'Agniveer Technical',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Focus on Physics, Chemistry, and Technical Maths chapters.' : 'Check GD, Clerk/SKT, or Tradesman based on stream.',
    });
  }

  // 3. Agniveer Clerk / SKT
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    if (input.ageYears < 17.5 || input.ageYears > 21) {
      ok = false;
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs is outside 17.5–21 years.`);
    }
    if (eduRank < 3) {
      ok = false;
      reasons.push('Requires 10+2 / Intermediate in any stream (Arts, Commerce, or Science).');
    } else {
      if (input.aggregatePercent < 60 && eduRank < 5) {
        ok = false;
        reasons.push(`Aggregate ${input.aggregatePercent}% is below the standard 60% requirement.`);
      }
      if (input.englishPercent < 50 || input.mathsPercent < 50) {
        ok = false;
        reasons.push('Requires minimum 50% each in English and Maths / Accounts / Book Keeping in Class 12th.');
      } else {
        reasons.push('Meets aggregate, English (≥50%), and Maths/Accounts (≥50%) requirements.');
      }
    }
    if (input.heightCm < 162) {
      conditional = true;
      reasons.push(`Height ${input.heightCm} cm is near the typical 162 cm Clerk/SKT benchmark — verify your region chart.`);
    }
    results.push({
      slug: 'agniveer-clerk',
      title: 'Agniveer Clerk / SKT',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Download Clerk/SKT English & Computer Notes and practice typing.' : 'Focus on tracks aligned to your subject marks.',
    });
  }

  // 4. Agniveer Tradesman
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    if (input.ageYears < 17.5 || input.ageYears > 21) {
      ok = false;
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs is outside 17.5–21 years.`);
    }
    if (input.educationLevel === '8th') {
      conditional = true;
      reasons.push('Class 8th pass qualifies specifically for House Keeper & Mess Keeper trades (min 33% per subject).');
    } else {
      reasons.push('Class 10th simple pass (min 33% per subject) meets all Tradesman educational categories.');
    }
    if (input.heightCm < 162) {
      conditional = true;
      reasons.push(`Height ${input.heightCm} cm depends on regional rally table.`);
    }
    results.push({
      slug: 'agniveer-tradesman',
      title: 'Agniveer Tradesman',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Prepare core arithmetic, GK, reasoning, and practical stamina.' : 'Explore Territorial Army if above 21 years.',
    });
  }

  // 5. Soldier General Duty (Legacy Benchmark Reference)
  {
    results.push({
      slug: 'soldier-gd',
      title: 'Soldier General Duty (Reference)',
      status: input.ageYears >= 17.5 && input.ageYears <= 21 && eduRank >= 2 && input.aggregatePercent >= 45 ? 'conditional' : 'not_eligible',
      reasons: [
        'Fresh general-duty enrolment currently operates primarily through the Agniveer GD notification.',
        'Use Soldier GD as your foundational physical and syllabus preparation benchmark.',
      ],
      nextAction: 'Verify current regular-cadre special entries on joinindianarmy.nic.in.',
    });
  }

  // 6. Technical Entry (TES / TGC)
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    const isTesAge = input.ageYears >= 16.5 && input.ageYears <= 19.5;
    const isTgcAge = input.ageYears >= 20 && input.ageYears <= 27;

    if (!input.isUnmarried) {
      ok = false;
      reasons.push('TES / TGC commissioned entries require unmarried status as notified.');
    }
    if (input.educationLevel === 'engineering' && isTgcAge) {
      reasons.push('Engineering degree + age 20–27 matches TGC officer entry criteria.');
    } else if (input.educationLevel === '12th-pcm' && isTesAge) {
      if (input.pcmAggregatePercent >= 60 && input.hasJeeMain) {
        reasons.push('10+2 PCM ≥60% with JEE Main matches TES officer entry criteria.');
      } else {
        conditional = true;
        reasons.push('TES requires minimum 60% PCM and valid JEE Main appearance for shortlisting.');
      }
    } else {
      ok = false;
      reasons.push('TES requires 10+2 PCM (16.5–19.5 yrs); TGC requires B.E./B.Tech (20–27 yrs).');
    }
    results.push({
      slug: 'technical-entry',
      title: 'Technical Entry (TES / TGC)',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Begin SSB interview, OIR, and current affairs preparation.' : 'Consider Agniveer Technical or complete engineering degree for TGC.',
    });
  }

  // 7. Territorial Army (Officer Reference)
  {
    const reasons: string[] = [];
    let ok = true;
    let conditional = false;
    if (input.ageYears < 18 || input.ageYears > 42) {
      ok = false;
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs falls outside the 18–42 year TA Officer window.`);
    } else {
      reasons.push(`Age ${input.ageYears.toFixed(1)} yrs matches the 18–42 year TA Officer window.`);
    }
    if (eduRank < 5) {
      ok = false;
      reasons.push('TA Officer entry requires graduation from a recognized university.');
    } else {
      reasons.push('Graduate qualification meets TA Officer academic requirement.');
    }
    if (!input.isEmployed) {
      conditional = true;
      reasons.push('TA Officer candidates must be gainfully employed or self-employed at application time.');
    } else {
      reasons.push('Gainful employment requirement satisfied.');
    }
    results.push({
      slug: 'territorial-army',
      title: 'Territorial Army',
      status: !ok ? 'not_eligible' : conditional ? 'conditional' : 'eligible',
      reasons,
      nextAction: ok ? 'Prepare Reasoning, Elementary Maths, GK, and English papers.' : 'Check Other-Ranks zonal TA rallies or Agniveer pathways.',
    });
  }

  const eligibleCount = results.filter((r) => r.status === 'eligible').length;
  return { bmi, results, eligibleCount };
}

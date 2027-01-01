import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Dumbbell, Info, Scale, XCircle } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { AppRoute, EligibilityCheckRecord, EligibilityResultItem } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface EligibilityViewProps {
  isSignedIn: boolean;
  history: EligibilityCheckRecord[];
  onNavigate: (route: AppRoute, options?: { trackSlug?: string }) => void;
  onSaved: () => void;
}

function ageFromDob(dobStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(`${dobStr}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  const diff = Date.now() - dob.getTime();
  return Number((diff / (365.25 * 86400000)).toFixed(1));
}

export function EligibilityView({ isSignedIn, history, onNavigate, onSaved }: EligibilityViewProps) {
  const [dob, setDob] = useState('2006-06-15');
  const [ageOverride, setAgeOverride] = useState(19.5);
  const [educationLevel, setEducationLevel] = useState<'8th' | '10th' | '12th-arts' | '12th-pcm' | 'iti-diploma' | 'graduate' | 'engineering'>('12th-pcm');
  const [aggregatePercent, setAggregatePercent] = useState(65);
  const [englishPercent, setEnglishPercent] = useState(60);
  const [mathsPercent, setMathsPercent] = useState(62);
  const [pcmPercent, setPcmPercent] = useState(64);
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(62);
  const [chestCm, setChestCm] = useState(79);
  const [isUnmarried, setIsUnmarried] = useState(true);
  const [isEmployed, setIsEmployed] = useState(false);
  const [hasJeeMain, setHasJeeMain] = useState(false);

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<EligibilityResultItem[] | null>(null);
  const [bmiResult, setBmiResult] = useState<number | null>(null);
  const [eligibleCount, setEligibleCount] = useState<number | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  // Physical Test 1.6 km & Beam Pull-Up Marks Calculator
  const [runMinutes, setRunMinutes] = useState(5);
  const [runSeconds, setRunSeconds] = useState(25);
  const [pullUps, setPullUps] = useState(9);

  const physicalScore = useMemo(() => {
    const totalSec = runMinutes * 60 + runSeconds;
    let runMarks = 0;
    let runGroup = 'Below qualifying (target ≤ 5:45)';
    if (totalSec <= 330) {
      runMarks = 60;
      runGroup = 'Group I (≤ 5:30)';
    } else if (totalSec <= 345) {
      runMarks = 48;
      runGroup = 'Group II (5:31 – 5:45)';
    }
    const pullMap: Record<number, number> = { 10: 40, 9: 33, 8: 27, 7: 21, 6: 16 };
    const pullMarks = pullUps >= 10 ? 40 : pullMap[pullUps] ?? 0;
    const pacePerKmSec = totalSec / 1.6;
    const paceMin = Math.floor(pacePerKmSec / 60);
    const paceSec = Math.round(pacePerKmSec % 60);
    return {
      runMarks,
      runGroup,
      pullMarks,
      totalMarks: runMarks + pullMarks,
      paceLabel: `${paceMin}:${String(paceSec).padStart(2, '0')} min/km`,
    };
  }, [runMinutes, runSeconds, pullUps]);

  const computedAge = useMemo(() => ageFromDob(dob) ?? ageOverride, [dob, ageOverride]);

  async function handleEvaluate(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError(null);
    setSavedFlag(false);
    try {
      const res = await authFetch('/api/eligibility/check', {
        method: 'POST',
        body: JSON.stringify({
          dob,
          ageYears: computedAge,
          educationLevel,
          aggregatePercent: Number(aggregatePercent),
          englishPercent: Number(englishPercent),
          mathsPercent: Number(mathsPercent),
          pcmAggregatePercent: Number(pcmPercent),
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          chestCm: Number(chestCm),
          isEmployed,
          isUnmarried,
          hasJeeMain,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to check eligibility.');
      setResults(data.results);
      setBmiResult(data.bmi);
      setEligibleCount(data.eligibleCount);
      setSavedFlag(Boolean(data.savedId));
      if (data.savedId) onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check failed.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-10 border-b border-[#D6C7A5]/60 pb-6">
        <p className="text-xs font-mono tracking-wider text-[#5C5E53]">Interactive Recruitment Screening Tool</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#171C19] md:text-4xl">
          Eligibility Checker &amp; Physical Score Simulator
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4E5147]">
          Compare your age, qualifications, and baseline measurements against all seven Indian Army pathways in one place. Always verify final cut-off dates and regional relaxations on joinindianarmy.nic.in.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleEvaluate} className="space-y-5 border border-[#D3CDBD] bg-[#FFFFFF] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#ECE8DE] pb-3">
            <Scale className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#171C19]">Enter Your Details</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Date of Birth</span>
              <input
                type="date"
                value={dob}
                onChange={(e) => {
                  setDob(e.target.value);
                  const calculated = ageFromDob(e.target.value);
                  if (calculated !== null) setAgeOverride(calculated);
                }}
                className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="flex flex-col justify-end text-xs">
              <span className="text-[#5C5E53]">Calculated Age</span>
              <p className="mt-1 border border-[#ECE8DE] bg-[#F3F0E8] px-3 py-2 font-mono text-sm font-medium tabular-nums text-[#171C19]">
                {computedAge.toFixed(1)} years
              </p>
            </div>
          </div>

          <label className="block text-xs">
            <span className="text-[#5C5E53]">Highest Educational Qualification</span>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value as typeof educationLevel)}
              className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm"
            >
              <option value="8th">Class 8th Pass</option>
              <option value="10th">Class 10th / Matric Pass</option>
              <option value="12th-arts">10+2 Arts / Commerce</option>
              <option value="12th-pcm">10+2 Science (Physics, Chemistry, Maths)</option>
              <option value="iti-diploma">ITI / Polytechnic Diploma</option>
              <option value="graduate">University Graduate (Any Stream)</option>
              <option value="engineering">B.E. / B.Tech Engineering Degree</option>
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Overall Aggregate (%)</span>
              <input type="number" min={0} max={100} value={aggregatePercent} onChange={(e) => setAggregatePercent(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">English Marks (%)</span>
              <input type="number" min={0} max={100} value={englishPercent} onChange={(e) => setEnglishPercent(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Maths / Accounts (%)</span>
              <input type="number" min={0} max={100} value={mathsPercent} onChange={(e) => setMathsPercent(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">PCM Aggregate (%)</span>
              <input type="number" min={0} max={100} value={pcmPercent} onChange={(e) => setPcmPercent(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Height (cm)</span>
              <input type="number" min={130} max={220} value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Weight (kg)</span>
              <input type="number" min={30} max={160} value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Chest (cm)</span>
              <input type="number" min={60} max={130} value={chestCm} onChange={(e) => setChestCm(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#ECE8DE] pt-3 text-xs text-[#2D3127]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isUnmarried} onChange={(e) => setIsUnmarried(e.target.checked)} />
              <span>Unmarried (required for TES/TGC officer pathways)</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isEmployed} onChange={(e) => setIsEmployed(e.target.checked)} />
              <span>Gainfully employed / self-employed (for Territorial Army)</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={hasJeeMain} onChange={(e) => setHasJeeMain(e.target.checked)} />
              <span>Appeared in JEE Main (for TES entry)</span>
            </label>
          </div>

          {error && <p className="text-xs text-[#B94B45]">{error}</p>}

          <button
            type="submit"
            disabled={checking}
            className="w-full bg-[#34452F] px-5 py-3 text-sm font-medium text-[#F3F0E8] transition-colors hover:bg-[#1F3327] disabled:opacity-60"
          >
            {checking ? 'Evaluating Tracks...' : 'Check Eligibility Across All 7 Tracks'}
          </button>
          {!isSignedIn && (
            <p className="text-center text-[11px] text-[#6B6D61]">
              Sign in to save checks to your account and advance your membership assessment milestone.
            </p>
          )}
        </form>

        {/* Evaluation Results */}
        <div className="space-y-4 lg:col-span-7">
          {!results ? (
            <div className="border border-[#D3CDBD] bg-[#FFFFFF] p-8 text-center">
              <Scale className="mx-auto h-9 w-9 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              <p className="mt-3 font-display text-xl text-[#171C19]">Ready to Evaluate</p>
              <p className="mt-1 text-sm text-[#5C5E53]">
                Submit your age, marks, and physical measurements to see a track-by-track eligibility breakdown with actionable guidance.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[#34452F] bg-[#1F3327] px-5 py-4 text-[#F3F0E8]">
                <div>
                  <p className="text-xs font-mono text-[#D6C7A5]">Screening Complete</p>
                  <p className="mt-0.5 font-display text-xl">
                    {eligibleCount} tracks match directly · BMI <span className="font-mono tabular-nums">{bmiResult}</span>
                  </p>
                </div>
                {savedFlag && <span className="text-xs font-mono text-[#D6C7A5]">Saved to your profile history</span>}
              </div>

              <div className="divide-y divide-[#DDD8CB] border border-[#D3CDBD] bg-[#FFFFFF]">
                {results.map((r) => (
                  <div key={r.slug} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-medium text-[#171C19]">{r.title}</h3>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium">
                          {r.status === 'eligible' && (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-[#4E8B61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              <span className="text-[#4E8B61]">Matches Standard Criteria</span>
                            </>
                          )}
                          {r.status === 'conditional' && (
                            <>
                              <Info className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              <span className="text-[#9E752A]">Conditional — Verify Official Notification</span>
                            </>
                          )}
                          {r.status === 'not_eligible' && (
                            <>
                              <XCircle className="h-4 w-4 text-[#B94B45]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              <span className="text-[#B94B45]">Does Not Meet Baseline Threshold</span>
                            </>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('tracks', { trackSlug: r.slug })}
                        className="group inline-flex items-center gap-1 text-xs font-medium text-[#34452F] hover:underline whitespace-nowrap shrink-0"
                      >
                        View Track
                        <ArrowRight className="sb-icon-nudge h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      </button>
                    </div>
                    <ul className="mt-3 space-y-1 text-xs leading-relaxed text-[#4E5147]">
                      {r.reasons.map((reason, i) => <li key={i}>· {reason}</li>)}
                    </ul>
                    <p className="mt-2.5 text-xs font-medium text-[#34452F]">Next step: {r.nextAction}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Recent Saved History */}
          {isSignedIn && history.length > 0 && (
            <div className="border border-[#D3CDBD] bg-[#FFFFFF] p-5">
              <p className="text-xs font-mono text-[#5C5E53]">Saved Eligibility Checks</p>
              <div className="mt-2 divide-y divide-[#ECE8DE]">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="text-[#171C19]">
                      Age {h.ageYears.toFixed(1)} yrs · {h.educationLevel} · BMI {h.bmi}
                    </span>
                    <span className="font-mono text-[#5C5E53]">
                      {h.eligibleCount} eligible · {new Date(h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Physical Rally Score & 1.6 km Pace Simulator */}
      <section className="mt-14 border border-[#D3CDBD] bg-[#18251E] p-6 text-[#F3F0E8] md:p-8">
        <div className="flex items-center gap-2.5 text-[#B69A61]">
          <Dumbbell className="h-6 w-6" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="text-xs font-mono tracking-wider text-[#D6C7A5]">Physical Rally Marks Simulator</p>
        </div>
        <h2 className="mt-2 font-display text-2xl font-medium">1.6 km Run Pace &amp; Beam Pull-Up Calculator</h2>
        <p className="mt-1 max-w-2xl text-sm text-[#C7CCB8]">
          Model traditional rally physical fitness scoring (100 marks total: 60 marks run + 40 marks beam pull-ups, alongside qualifying 9 ft ditch and zig-zag balance).
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-3 md:col-span-7">
            <label className="block text-xs">
              <span className="text-[#D6C7A5]">1.6 km Run (Minutes)</span>
              <input type="number" min={4} max={10} value={runMinutes} onChange={(e) => setRunMinutes(Number(e.target.value))} className="mt-1.5 w-full border border-[#435344] bg-[#171C19] px-3 py-2.5 font-mono text-base tabular-nums text-[#F3F0E8]" />
            </label>
            <label className="block text-xs">
              <span className="text-[#D6C7A5]">Seconds</span>
              <input type="number" min={0} max={59} value={runSeconds} onChange={(e) => setRunSeconds(Number(e.target.value))} className="mt-1.5 w-full border border-[#435344] bg-[#171C19] px-3 py-2.5 font-mono text-base tabular-nums text-[#F3F0E8]" />
            </label>
            <label className="block text-xs">
              <span className="text-[#D6C7A5]">Beam Pull-Ups</span>
              <input type="number" min={0} max={15} value={pullUps} onChange={(e) => setPullUps(Number(e.target.value))} className="mt-1.5 w-full border border-[#435344] bg-[#171C19] px-3 py-2.5 font-mono text-base tabular-nums text-[#F3F0E8]" />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-[#435344] pt-4 md:col-span-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div>
              <p className="text-xs text-[#9CA59A]">Pace / km</p>
              <p className="mt-1 font-mono text-lg tabular-nums text-[#F3F0E8]">{physicalScore.paceLabel}</p>
            </div>
            <div>
              <p className="text-xs text-[#9CA59A]">Run + Pull</p>
              <p className="mt-1 font-mono text-lg tabular-nums text-[#D6C7A5]">
                {physicalScore.runMarks} + {physicalScore.pullMarks}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#9CA59A]">Est. Score</p>
              <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#F3F0E8]">
                {physicalScore.totalMarks}<span className="text-xs text-[#9CA59A]">/100</span>
              </p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs font-mono text-[#D6C7A5]">{physicalScore.runGroup}</p>
      </section>
    </div>
  );
}

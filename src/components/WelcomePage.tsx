import { useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, Check, Compass, LayoutDashboard, Map, Shield, UserCheck } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { AppRoute, OnboardingProgress, RecruitmentTrack, UserProfile, WelcomeContent } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface WelcomePageProps {
  user: UserProfile;
  onboarding: OnboardingProgress | null;
  welcome: WelcomeContent | null;
  tracks: RecruitmentTrack[];
  onNavigate: (route: AppRoute, options?: { trackSlug?: string; section?: string }) => void;
  onUserUpdated: (user: UserProfile, onboarding: OnboardingProgress) => void;
}

const STEPS = [
  { id: 1, title: 'Welcome', summary: 'Orientation briefing and mission standards.' },
  { id: 2, title: 'Complete Profile', summary: 'Confirm your name, state, education, and target exam date.' },
  { id: 3, title: 'Select Track', summary: 'Choose your primary Indian Army recruitment pathway.' },
  { id: 4, title: 'Set Goals', summary: 'Define daily study hours and running targets.' },
  { id: 5, title: 'Learning System', summary: 'Understand History, PDF Library, Videos, and Daily Reports.' },
  { id: 6, title: 'Start Preparation', summary: 'Confirm onboarding and enter your live dashboard.' },
];

export function WelcomePage({
  user,
  onboarding,
  welcome,
  tracks,
  onNavigate,
  onUserUpdated,
}: WelcomePageProps) {
  const [step, setStep] = useState<number>(onboarding?.currentStep ?? 1);
  const [completed, setCompleted] = useState<number[]>(onboarding?.completedSteps ?? [1]);
  const [fullName, setFullName] = useState(user.fullName || '');
  const [stateName, setStateName] = useState(user.state || '');
  const [city, setCity] = useState(user.city || '');
  const [education, setEducation] = useState(user.educationLevel || '10th / 12th Pass');
  const [trackSlug, setTrackSlug] = useState(user.selectedTrackSlug || 'agniveer-gd');
  const [prepLevel, setPrepLevel] = useState(user.preparationLevel || 'beginner');
  const [targetDate, setTargetDate] = useState(user.targetExamDate || '');
  const [goalsSummary, setGoalsSummary] = useState(onboarding?.goalsSummary || 'Build consistent morning run stamina and finish core syllabus.');
  const [dailyHours, setDailyHours] = useState(4);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedTrack = tracks.find((t) => t.slug === trackSlug) ?? tracks[0];
  const profilePercent = Math.round(
    ([fullName, stateName, education, trackSlug, user.fitnessGoal].filter(Boolean).length / 5) * 100
  );
  const bgUrl = welcome?.backgroundUrl || '/src/assets/images/hero_welcome_battalion_1798021165584.jpg';

  async function saveProgress(nextStep: number, markComplete = false) {
    setSaving(true);
    setNotice(null);
    try {
      // Save profile updates when moving through steps 2–4 or finishing
      const profRes = await authFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim() || user.fullName,
          state: stateName.trim(),
          city: city.trim(),
          educationLevel: education.trim(),
          selectedTrackSlug: trackSlug,
          preparationLevel: prepLevel,
          targetExamDate: targetDate,
          plannedStudyMinutes: Math.max(60, Math.min(480, Math.round(dailyHours * 60))),
        }),
      });
      const profData = await profRes.json();
      if (!profRes.ok) throw new Error(profData.error || 'Could not update profile.');

      const nextCompleted = Array.from(new Set([...completed, step, ...(markComplete ? [1, 2, 3, 4, 5, 6] : [])])).sort(
        (a, b) => a - b
      );
      const obRes = await authFetch('/api/onboarding', {
        method: 'PUT',
        body: JSON.stringify({
          currentStep: nextStep,
          completedSteps: nextCompleted,
          goalsSummary,
          markComplete,
        }),
      });
      const obData = await obRes.json();
      if (!obRes.ok) throw new Error(obData.error || 'Could not save onboarding.');

      setCompleted(nextCompleted);
      setStep(nextStep);
      onUserUpdated(
        { ...profData.user, isFirstTimeOnboardingDone: markComplete ? true : profData.user.isFirstTimeOnboardingDone },
        obData.onboarding
      );
      if (markComplete) {
        onNavigate('dashboard');
      } else {
        setNotice(`Step ${step} saved.`);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save progress.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#141B11] text-[#F6F4EE]">
      {/* Full-bleed cinematic military training hero */}
      <section className="relative overflow-hidden border-b border-[#F6F4EE]/15">
        <img
          src={bgUrl}
          alt="Early dawn mountain endurance training formation"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141B11]/85 via-[#1C2617]/80 to-[#141B11]" />

        <div className="relative mx-auto max-w-6xl px-6 py-14 lg:py-20">
          <div className="animate-fade-rise max-w-3xl">
            <p className="text-xs font-mono tracking-widest text-[#DEC075]">
              {welcome?.headline || 'WELCOME TO SANGHARSH BATTALION'}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-[#FAF8F2] md:text-5xl lg:text-6xl">
              Welcome, {fullName.trim() || user.fullName || 'Cadet'}.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-[#E3E0D4] md:text-xl">
              {welcome?.subheadline || 'Your journey towards the Indian Army begins today.'}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C6C9B9] md:text-base">
              {welcome?.introMessage ||
                'Your dream deserves discipline. Your preparation starts here. Follow the guided briefing below to configure your track, goals, and personal progress analytics.'}
            </p>
          </div>

          {/* Personalized summary strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#F6F4EE]/15 pt-6 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <p className="text-xs text-[#B9BFA9]">Registered Cadet</p>
              <p className="mt-1 truncate text-sm font-medium text-[#FAF8F2]">{fullName || user.fullName}</p>
            </div>
            <div>
              <p className="text-xs text-[#B9BFA9]">Selected Track</p>
              <p className="mt-1 truncate text-sm font-medium text-[#DEC075]">{selectedTrack?.title || trackSlug}</p>
            </div>
            <div>
              <p className="text-xs text-[#B9BFA9]">Registration Date</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-[#FAF8F2]">
                {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#B9BFA9]">Preparation Level</p>
              <p className="mt-1 text-sm font-medium capitalize text-[#FAF8F2]">{prepLevel}</p>
            </div>
            <div>
              <p className="text-xs text-[#B9BFA9]">Profile Completion</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-[#FAF8F2]">{profilePercent}%</p>
            </div>
          </div>

          {/* Requested 5 Welcome Action Buttons */}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="sb-btn inline-flex items-center gap-2 bg-[#B69A61] px-5 py-2.5 text-sm font-semibold text-[#171C19] hover:bg-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Complete My Profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracks', { trackSlug })}
              className="sb-btn group inline-flex items-center gap-2 border border-[#F3F0E8]/30 px-4 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <Compass className="sb-icon h-5 w-5 text-[#F3F0E8] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Explore My Recruitment Track
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="sb-btn group inline-flex items-center gap-2 border border-[#F3F0E8]/30 px-4 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <BookOpen className="sb-icon h-5 w-5 text-[#F3F0E8] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Start Learning
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracks', { trackSlug, section: 'roadmap' })}
              className="sb-btn group inline-flex items-center gap-2 border border-[#F3F0E8]/30 px-4 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <Map className="sb-icon h-5 w-5 text-[#F3F0E8] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              View Preparation Roadmap
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="sb-btn group inline-flex items-center gap-2 border border-[#F3F0E8]/30 px-4 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <LayoutDashboard className="sb-icon h-5 w-5 text-[#F3F0E8] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Go To My Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* 6-Step Guided Onboarding */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#F6F4EE]/15 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#DEC075]">First-Time Onboarding</p>
            <h2 className="mt-1 font-display text-2xl font-medium text-[#FAF8F2] md:text-3xl">
              Six-Step Induction Briefing
            </h2>
          </div>
          <p className="text-sm text-[#B9BFA9]">
            {completed.length} of 6 steps saved · returning logins go straight to your dashboard
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Step Rail */}
          <ol className="space-y-2 lg:col-span-4">
            {STEPS.map((s) => {
              const isActive = step === s.id;
              const isDone = completed.includes(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className={`flex w-full items-start gap-4 border px-4 py-3.5 text-left transition-colors ${
                      isActive
                        ? 'border-[#C49B43] bg-[#212D1B] text-[#FAF8F2]'
                        : 'border-[#F6F4EE]/12 bg-transparent text-[#C6C9B9] hover:border-[#F6F4EE]/30'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center font-mono text-xs tabular-nums ${
                        isDone ? 'bg-[#C49B43] text-[#141B11] font-semibold' : 'border border-[#F6F4EE]/30 text-[#C6C9B9]'
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" /> : s.id}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{s.title}</p>
                      <p className="mt-0.5 text-xs text-[#A5AB96]">{s.summary}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Active Step Canvas */}
          <div className="border border-[#F6F4EE]/15 bg-[#1B2417] p-6 md:p-8 lg:col-span-8">
            {notice && (
              <div className="mb-6 border border-[#C49B43]/50 bg-[#27331E] px-4 py-2.5 text-sm text-[#F2E2B6]">
                {notice}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">01. Your Preparation Starts Here</h3>
                <p className="text-sm leading-relaxed text-[#D0D3C5]">
                  {welcome?.guidanceNote ||
                    'Sangharsh Battalion is built to give you honest clarity on ten essential questions: where to start, which track fits you, why each role exists, its history, what to study, which resources to use, how much you have finished, what remains, how much effort is needed, and what to do tomorrow.'}
                </p>
                <div className="grid gap-4 border-t border-[#F6F4EE]/12 pt-5 sm:grid-cols-2">
                  <div>
                    <Shield className="mb-2 h-7 w-7 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#D6C7A5]">Verified Heritage &amp; Roles</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#BFC4B1]">
                      Read 14 historically accurate chapters and dedicated origins for all seven recruitment tracks.
                    </p>
                  </div>
                  <div>
                    <BarChart3 className="mb-2 h-7 w-7 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#D6C7A5]">Honest Daily Analytics</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#BFC4B1]">
                      Every chart, workload calculation, and PDF progress report comes strictly from your actual records.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">02. Complete Personal Profile</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">Full Name</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">Education Level</span>
                    <input
                      type="text"
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      placeholder="10th Pass / 12th PCM / Graduate"
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">State</span>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="e.g. Rajasthan, Gujarat, Uttarakhand"
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">District / City</span>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Your city or town"
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">03. Select Your Recruitment Track</h3>
                <p className="text-sm text-[#BFC4B1]">
                  Your syllabus chapters, study roadmap, and progress analytics automatically align to the track you choose.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {tracks.map((t) => (
                    <button
                      key={t.slug}
                      type="button"
                      onClick={() => setTrackSlug(t.slug)}
                      className={`border px-4 py-3 text-left transition-colors ${
                        trackSlug === t.slug
                          ? 'border-[#C49B43] bg-[#26331F] text-[#FAF8F2]'
                          : 'border-[#F6F4EE]/15 text-[#C6C9B9] hover:border-[#F6F4EE]/35'
                      }`}
                    >
                      <p className="text-sm font-semibold">{t.title}</p>
                      <p className="mt-0.5 text-xs text-[#A5AB96]">{t.tagline}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">04. Set Preparation Goals</h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">Current Level</span>
                    <select
                      value={prepLevel}
                      onChange={(e) => setPrepLevel(e.target.value)}
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">Daily Study Target (Hours)</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      step={0.5}
                      value={dailyHours}
                      onChange={(e) => setDailyHours(Number(e.target.value))}
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 font-mono text-sm tabular-nums text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-xs text-[#C6C9B9]">Target Exam Date (Optional)</span>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 font-mono text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block text-sm">
                  <span className="text-xs text-[#C6C9B9]">Personal Preparation Commitment</span>
                  <textarea
                    rows={3}
                    value={goalsSummary}
                    onChange={(e) => setGoalsSummary(e.target.value)}
                    className="mt-1.5 w-full border border-[#F6F4EE]/20 bg-[#141B11] px-3 py-2.5 text-sm text-[#FAF8F2] focus:border-[#C49B43] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">05. Understand the Learning System</h3>
                <div className="divide-y divide-[#F6F4EE]/12 border-t border-[#F6F4EE]/12 text-sm">
                  <div className="py-3.5">
                    <p className="font-semibold text-[#DEC075]">The Legacy of Courage (History)</p>
                    <p className="mt-1 text-xs text-[#C6C9B9]">Verified chronological timeline and 14 educational essays distinguishing facts from interpretation.</p>
                  </div>
                  <div className="py-3.5">
                    <p className="font-semibold text-[#DEC075]">Study Materials &amp; PDF Library</p>
                    <p className="mt-1 text-xs text-[#C6C9B9]">Preview and download structured revision handbooks, checklists, and syllabus blueprints.</p>
                  </div>
                  <div className="py-3.5">
                    <p className="font-semibold text-[#DEC075]">Video Learning &amp; Training</p>
                    <p className="mt-1 text-xs text-[#C6C9B9]">Curated lessons where watch completion is recorded honestly only when you mark it complete.</p>
                  </div>
                  <div className="py-3.5">
                    <p className="font-semibold text-[#DEC075]">My Daily Progress Report</p>
                    <p className="mt-1 text-xs text-[#C6C9B9]">Log actual study hours and running sessions to unlock Chart.js analytics, remaining workload math, and downloadable PDF reports.</p>
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[#FAF8F2]">06. Ready to Begin Preparation</h3>
                <p className="text-sm leading-relaxed text-[#D0D3C5]">
                  Your induction summary is set for <strong className="text-[#DEC075]">{selectedTrack?.title}</strong> with a realistic daily target of{' '}
                  <strong className="font-mono tabular-nums text-[#FAF8F2]">{dailyHours} hours</strong>. Completing this step marks your first-time onboarding finished in your account record and takes you directly to your Student Dashboard.
                </p>
                <div className="border border-[#F6F4EE]/15 bg-[#141B11] p-4 text-xs leading-relaxed text-[#BFC4B1]">
                  First recommended actions today: open your track’s Phase 1 roadmap, download the syllabus blueprint PDF, and log your first study or running session inside My Daily Progress Report.
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#F6F4EE]/15 pt-6">
              <button
                type="button"
                disabled={step === 1 || saving}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="border border-[#F6F4EE]/25 px-4 py-2 text-sm text-[#E3E0D4] transition-colors hover:border-[#F6F4EE]/50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Previous Step
              </button>

              {step < 6 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProgress(step + 1, false)}
                  className="inline-flex items-center gap-2 bg-[#C49B43] px-5 py-2.5 text-sm font-semibold text-[#141B11] transition-colors hover:bg-[#D4AE57] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {saving ? 'Saving...' : 'Save & Continue'}
                  <ArrowRight className="h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProgress(6, true)}
                  className="inline-flex items-center gap-2 bg-[#B69A61] px-6 py-2.5 text-sm font-semibold text-[#171C19] transition-colors hover:bg-[#D6C7A5] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {saving ? 'Finalizing...' : 'Complete Onboarding & Open Dashboard'}
                  <ArrowRight className="h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

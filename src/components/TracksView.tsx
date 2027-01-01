import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, FileText, PlayCircle } from 'lucide-react';
import type { AppRoute, RecruitmentTrack, RoadmapPhase } from '../types.ts';
import { SB_ICON_STROKE, getTrackIcon } from './Icon.tsx';
import { TrackVisual } from './TrackVisual.tsx';

interface TracksViewProps {
  tracks: RecruitmentTrack[];
  roadmaps: RoadmapPhase[];
  initialTrackSlug?: string;
  initialSection?: string;
  onNavigate: (route: AppRoute, options?: { trackSlug?: string }) => void;
  onSelectUserTrack?: (trackSlug: string) => void;
  userTrackSlug?: string;
}

export function TracksView({
  tracks,
  roadmaps,
  initialTrackSlug,
  initialSection,
  onNavigate,
  onSelectUserTrack,
  userTrackSlug,
}: TracksViewProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(initialTrackSlug ?? null);
  const [activeTab, setActiveTab] = useState<'overview' | 'duties' | 'eligibility' | 'roadmap'>(
    initialSection === 'roadmap' ? 'roadmap' : 'overview'
  );

  const activeTrack = useMemo(
    () => (activeSlug ? tracks.find((t) => t.slug === activeSlug) ?? null : null),
    [tracks, activeSlug]
  );

  const trackRoadmaps = useMemo(
    () => (activeTrack ? roadmaps.filter((r) => r.trackSlug === activeTrack.slug).sort((a, b) => a.phaseNumber - b.phaseNumber) : []),
    [roadmaps, activeTrack]
  );

  if (activeTrack) {
    const isMyTrack = userTrackSlug === activeTrack.slug;
    return (
      <div className="bg-[#F6F4EE]">
        {/* Track Header */}
        <section className="border-b border-[#DDD8CB] bg-[#1A2316] text-[#FAF8F2]">
          <div className="mx-auto max-w-6xl px-6 py-12">
            <button
              type="button"
              onClick={() => setActiveSlug(null)}
              className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#DEC075] hover:underline whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              All Seven Recruitment Tracks
            </button>

            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className="text-xs font-mono tracking-wider text-[#DEC075]">
                  {activeTrack.shortCode} <span aria-hidden="true">·</span> Role History &amp; Recruitment Guide
                </p>
                <h1 className="mt-2 font-display text-3xl font-semibold leading-tight md:text-5xl">
                  {activeTrack.title}
                </h1>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#D8DACB]">
                  {activeTrack.tagline}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {onSelectUserTrack && (
                    <button
                      type="button"
                      onClick={() => onSelectUserTrack(activeTrack.slug)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isMyTrack
                          ? 'border border-[#C49B43] bg-[#283620] text-[#DEC075]'
                          : 'bg-[#C49B43] text-[#141B11] hover:bg-[#D5B05A]'
                      }`}
                    >
                      <CheckCircle2 className="h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      {isMyTrack ? 'Active Track' : 'Set As My Track'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('library', { trackSlug: activeTrack.slug })}
                    className="inline-flex items-center gap-2 border border-[#F6F4EE]/30 px-4 py-2.5 text-sm font-medium text-[#FAF8F2] hover:border-[#B69A61] whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-5 w-5 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    Track PDFs
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('videos', { trackSlug: activeTrack.slug })}
                    className="inline-flex items-center gap-2 border border-[#F6F4EE]/30 px-4 py-2.5 text-sm font-medium text-[#FAF8F2] hover:border-[#B69A61] whitespace-nowrap shrink-0"
                  >
                    <PlayCircle className="h-5 w-5 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    Track Videos
                  </button>
                </div>
              </div>
              <div className="mx-auto w-full max-w-[280px] lg:col-span-4 lg:ml-auto">
                <TrackVisual track={activeTrack} className="aspect-square w-full border border-[#F6F4EE]/15" />
              </div>
            </div>
          </div>
        </section>

        {/* Sub-navigation tabs */}
        <div className="border-b border-[#DDD8CB] bg-[#FFFFFF]">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-6 py-2">
            {[
              { id: 'overview', label: 'A & B · Background & Purpose' },
              { id: 'duties', label: 'C · Daily Duties & Life' },
              { id: 'eligibility', label: 'D · Eligibility & Syllabus' },
              { id: 'roadmap', label: 'Preparation Roadmap' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-b-2 border-[#2A3B24] text-[#1A1C16]'
                    : 'text-[#5C5E53] hover:text-[#1A1C16]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="mx-auto max-w-6xl px-6 py-12">
          {activeTab === 'overview' && (
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="space-y-8 lg:col-span-8">
                <section>
                  <h2 className="font-display text-2xl font-medium text-[#1A1C16]">A. Background and Origin</h2>
                  <p className="mt-3 text-base leading-relaxed text-[#383B32]">{activeTrack.backgroundOrigin}</p>
                </section>
                <section className="border-t border-[#DDD8CB] pt-8">
                  <h2 className="font-display text-2xl font-medium text-[#1A1C16]">B. Why This Role Exists</h2>
                  <p className="mt-3 text-base leading-relaxed text-[#383B32]">{activeTrack.whyRoleExists}</p>
                </section>
                <section className="border border-[#D3CDBD] bg-[#FFFFFF] p-6">
                  <h3 className="font-display text-lg font-medium text-[#1A1C16]">Historical Perspective</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{activeTrack.historicalNote}</p>
                </section>
              </div>
              <aside className="space-y-6 lg:col-span-4">
                <div className="border-t border-[#1A1C16] pt-4">
                  <h3 className="text-xs font-mono tracking-wider text-[#5C5E53]">Key Skills</h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#2D3127]">
                    {activeTrack.skillsRequired.map((s) => (
                      <li key={s} className="border-b border-[#E7E3D8] pb-2 last:border-b-0">{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-[#DDD8CB] pt-4">
                  <h3 className="text-xs font-mono tracking-wider text-[#5C5E53]">Official References</h3>
                  <ul className="mt-3 space-y-2 text-xs text-[#54574D]">
                    {activeTrack.sources.map((src) => (
                      <li key={src} className="flex items-start gap-1.5">
                        <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        <span>{src}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          )}

          {activeTab === 'duties' && (
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="space-y-8 lg:col-span-7">
                <section>
                  <h2 className="font-display text-2xl font-medium text-[#1A1C16]">C. What Does a Person Do in This Role?</h2>
                  <ul className="mt-4 divide-y divide-[#DDD8CB] border-y border-[#DDD8CB]">
                    {activeTrack.dailyDuties.map((duty, i) => (
                      <li key={i} className="flex gap-4 py-4 text-sm leading-relaxed text-[#2D3127]">
                        <span className="font-mono text-xs tabular-nums text-[#7C6A34]">{String(i + 1).padStart(2, '0')}</span>
                        <span>{duty}</span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3 className="font-display text-xl font-medium text-[#1A1C16]">Working Environment</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#45483F]">{activeTrack.workingEnvironment}</p>
                </section>
              </div>
              <div className="space-y-6 lg:col-span-5">
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <h3 className="font-display text-lg font-medium text-[#1A1C16]">Training Expectations</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{activeTrack.trainingExpectations}</p>
                </div>
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <h3 className="font-display text-lg font-medium text-[#1A1C16]">Discipline Requirements</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{activeTrack.disciplineRequirements}</p>
                </div>
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <h3 className="font-display text-lg font-medium text-[#1A1C16]">Career &amp; Service Terms</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{activeTrack.careerInfo}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'eligibility' && (
            <div className="space-y-10">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Educational Qualification</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#1A1C16]">{activeTrack.educationQualification}</p>
                </div>
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Applicable Age Requirements</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#1A1C16]">{activeTrack.ageRequirements}</p>
                </div>
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Physical Standards</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#1A1C16]">{activeTrack.physicalStandards}</p>
                </div>
                <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Medical Requirements</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#1A1C16]">{activeTrack.medicalRequirements}</p>
                </div>
              </div>

              <section className="border-t border-[#DDD8CB] pt-8">
                <h2 className="font-display text-2xl font-medium text-[#1A1C16]">Selection Process</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {activeTrack.selectionProcess.map((stage, i) => (
                    <div key={i} className="border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                      <p className="font-mono text-xs tabular-nums text-[#7C6A34]">Stage {i + 1}</p>
                      <p className="mt-1.5 text-sm font-medium text-[#1A1C16]">{stage}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="border-t border-[#DDD8CB] pt-8">
                <h2 className="font-display text-2xl font-medium text-[#1A1C16]">Written Examination Pattern</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#383B32]">{activeTrack.writtenExamPattern}</p>

                <div className="mt-6 overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#DDD8CB] bg-[#F2EFE7] text-xs font-mono text-[#5C5E53]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Subject</th>
                        <th className="px-4 py-3 font-medium">Core Syllabus Topics</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DE]">
                      {activeTrack.syllabusSummary.map((row) => (
                        <tr key={row.subject}>
                          <td className="px-4 py-3.5 font-medium text-[#1A1C16] whitespace-nowrap">{row.subject}</td>
                          <td className="px-4 py-3.5 text-[#45483F]">{row.topics}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'roadmap' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#1A1C16]">12-Week Preparation Roadmap</h2>
                <p className="mt-1 text-sm text-[#54574D]">
                  Structured phased sequence balancing written exam mastery, physical progression, and document readiness.
                </p>
              </div>
              <div className="grid gap-6 md:grid-cols-3">
                {trackRoadmaps.map((phase) => (
                  <div key={phase.id} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <p className="font-mono text-xs tabular-nums text-[#7C6A34]">
                      Phase {phase.phaseNumber} <span aria-hidden="true">·</span> {phase.durationLabel}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-medium text-[#1A1C16]">{phase.title}</h3>
                    <div className="mt-4 border-t border-[#ECE8DE] pt-4">
                      <p className="text-xs font-mono text-[#5C5E53]">Focus Areas</p>
                      <ul className="mt-2 space-y-1.5 text-sm text-[#2D3127]">
                        {phase.focusAreas.map((f) => <li key={f}>· {f}</li>)}
                      </ul>
                    </div>
                    <div className="mt-4 border-t border-[#ECE8DE] pt-4">
                      <p className="text-xs font-mono text-[#5C5E53]">Milestones</p>
                      <ul className="mt-2 space-y-2 text-sm text-[#2A3B24]">
                        {phase.milestones.map((m) => (
                          <li key={m} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-10 border-b border-[#DDD8CB] pb-6">
        <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Individual Track Guides</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#1A1C16] md:text-4xl">
          Recruitment Tracks &amp; Role Histories
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#54574D]">
          Each pathway features its own dedicated visual identity, historical background, daily duties, official eligibility rules, and phased preparation roadmap.
        </p>
      </header>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {tracks.map((track) => {
          const TrackIcon = getTrackIcon(track.slug);
          const isActive = userTrackSlug === track.slug;
          return (
            <button
              key={track.slug}
              type="button"
              onClick={() => {
                setActiveSlug(track.slug);
                setActiveTab('overview');
              }}
              className="sb-card group flex flex-col border border-[#DDD8CB] bg-[#FFFFFF] text-left hover:border-[#B69A61]"
            >
              <TrackVisual track={track} className="aspect-[4/3] w-full" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-mono text-[#6B6D61]">
                    {track.shortCode} {isActive ? '· Your Active Track' : ''}
                  </p>
                  <TrackIcon
                    className={`sb-icon h-5 w-5 ${isActive ? 'text-[#B69A61]' : 'text-[#74836A] group-hover:text-[#B69A61]'}`}
                    strokeWidth={SB_ICON_STROKE}
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-1.5 font-display text-xl font-medium text-[#1A1C16] group-hover:text-[#2A3B24]">
                  {track.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#54574D]">{track.tagline}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#ECE8DE] pt-3 text-xs">
                  <span className="text-[#6B6D61]">{track.selectionProcess.length} stages</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#2A3B24]">
                    Explore History &amp; Syllabus
                    <ArrowRight className="sb-icon-nudge h-4 w-4 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

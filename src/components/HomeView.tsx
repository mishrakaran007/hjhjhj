import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckSquare, ChevronDown, Compass, LineChart, PlayCircle, Scale, Shield } from 'lucide-react';
import type { AppRoute, HistoryArticle, MediaItem, RecruitmentTrack, UserProfile } from '../types.ts';
import { SB_ICON_STROKE } from './Icon.tsx';
import { TrackVisual } from './TrackVisual.tsx';
import { FounderPortrait } from './FounderView.tsx';
import type { FounderProfileData } from '../types.ts';

interface HomeViewProps {
  tracks: RecruitmentTrack[];
  articles: HistoryArticle[];
  mediaLibrary: MediaItem[];
  user: UserProfile | null;
  onNavigate: (route: AppRoute, options?: { trackSlug?: string; articleSlug?: string; section?: string }) => void;
  onSignIn: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_call_of_duty_1798294974485.jpg';

const RECRUITMENT_PREVIEW = [
  {
    slug: 'agniveer-gd',
    name: 'Agniveer GD',
    meta: 'General Duty · Enlisted',
    image: '/src/assets/images/track_gd_training_1798021178727.jpg',
    alt: 'Agniveer General Duty physical endurance training at dawn',
  },
  {
    slug: 'agniveer-technical',
    name: 'Agniveer Technical',
    meta: 'Science Stream · Technical',
    image: '/src/assets/images/track_technical_lab_1798021165803.jpg',
    alt: 'Agniveer Technical systems and electronics laboratory preparation',
  },
  {
    slug: 'agniveer-clerk',
    name: 'Agniveer Clerk/SKT',
    meta: 'Store Keeper · Administrative',
    image: '/src/assets/images/track_clerk_study_1798021164025.jpg',
    alt: 'Agniveer Clerk and Store Keeper academic study desk preparation',
  },
  {
    slug: 'agniveer-tradesman',
    name: 'Agniveer Tradesman',
    meta: 'Trade Skills · Operational',
    image: '/src/assets/images/track_tradesman_workshop_1798021166116.jpg',
    alt: 'Agniveer Tradesman practical field workshop preparation',
  },
  {
    slug: 'technical-entry',
    name: 'Technical Entry',
    meta: 'Engineering · Officer Cadre',
    image: '/src/assets/images/track_technical_entry_1798294977046.jpg',
    alt: 'Indian engineering officer candidates examining blueprints overlooking misty hills',
  },
  {
    slug: 'territorial-army',
    name: 'Territorial Army',
    meta: 'Reserve Force · Dual Career',
    image: '/src/assets/images/track_territorial_army_1798294973643.jpg',
    alt: 'Territorial Army reserve column marching along a misty Himalayan cedar road',
  },
];

const TEN_QUESTIONS = [
  'Where should I start?',
  'Which recruitment track should I choose?',
  'Why does this role exist?',
  'What is its history?',
  'What should I study?',
  'Which videos and PDFs should I use?',
  'How much have I completed?',
  'What remains?',
  'How much more should I study?',
  'What should I do tomorrow?',
];

export function HomeView({ tracks, articles, user, onNavigate, onSignIn }: HomeViewProps) {
  const featuredArticles = articles.slice(0, 3);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);
  const [failedCards, setFailedCards] = useState<Record<string, boolean>>({});
  const [founder, setFounder] = useState<Pick<FounderProfileData, 'fullName' | 'designation' | 'photoUrl'>>({
    fullName: 'MISHRA KARAN VICKYBHAI',
    designation: 'Founder — SANGHARSH BATTALION',
    photoUrl: '',
  });

  useEffect(() => {
    let active = true;
    fetch('/api/founder/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.profile) {
          setFounder({
            fullName: d.profile.fullName,
            designation: d.profile.designation,
            photoUrl: d.profile.photoUrl || '',
          });
        }
      })
      .catch(() => {
        // Keep exact default founder identity silently
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let rafId = 0;
    const updateParallax = () => {
      if (parallaxRef.current) {
        const y = Math.min(window.scrollY * 0.14, 64);
        parallaxRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
      rafId = 0;
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  function scrollToCategories() {
    const el = document.getElementById('recruitment-categories');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div className="bg-[#F3F0E8]">
      {/* Cinematic Hero — "The Call of Duty" */}
      <section
        aria-label="Sangharsh Battalion hero"
        className="relative flex min-h-[100svh] max-h-[960px] flex-col justify-between overflow-hidden bg-[#171C19] text-[#F3F0E8]"
      >
        {/* Background photography with slow reveal + subtle compositor parallax */}
        <div
          ref={parallaxRef}
          className="pointer-events-none absolute -top-4 inset-x-0 -bottom-16 will-change-transform"
        >
          {!heroFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Determined Indian soldier standing in profile on a Himalayan mountain ridge at sunrise while a column marches below and an Indian tricolour flies in the distance"
              referrerPolicy="no-referrer"
              loading="eager"
              fetchPriority="high"
              width={1600}
              height={900}
              onError={() => setHeroFailed(true)}
              className="animate-hero-image h-full w-full object-cover object-[82%_28%] sm:object-[76%_28%] lg:object-[center_26%]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#171C19] via-[#1F3327] to-[#34452F]" />
          )}
        </div>

        {/* Measured dark-olive gradient scrims for crisp WCAG contrast & editorial depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#171C19]/92 via-[#18251E]/72 to-[#18251E]/18 sm:via-[#18251E]/62 lg:from-[#171C19]/88 lg:via-[#18251E]/52 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#171C19]/65 via-transparent to-[#171C19]/95"
        />

        {/* Top safe spacer beneath fixed transparent nav */}
        <div className="h-20 shrink-0" aria-hidden="true" />

        {/* Main Hero Editorial Composition */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:py-16">
          <div className="relative max-w-2xl border-l-2 border-[#B69A61]/70 pl-6 sm:pl-8">
            {/* Tactical top & bottom corner ticks on the left guide rail */}
            <span aria-hidden="true" className="absolute -left-px top-0 h-px w-4 bg-[#B69A61]" />
            <span aria-hidden="true" className="absolute -left-px bottom-0 h-px w-4 bg-[#B69A61]" />

            {/* Minimal platform label with tricolour micro-bar */}
            <div className="animate-hero-text flex flex-wrap items-center gap-3">
              <span aria-hidden="true" className="inline-flex h-[3px] w-7 overflow-hidden">
                <span className="h-full w-1/3 bg-[#D48342]" />
                <span className="h-full w-1/3 bg-[#F3F0E8]" />
                <span className="h-full w-1/3 bg-[#4E8B61]" />
              </span>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#D6C7A5]">
                Sangharsh Battalion · Indian Army Preparation
              </p>
            </div>

            {/* Secondary emotional lead */}
            <p className="animate-hero-text animate-hero-delay-1 mt-5 font-display text-base font-medium uppercase tracking-[0.16em] text-[#D6C7A5]/90 sm:text-lg">
              Not every dream is easy — earn it daily.
            </p>

            {/* Primary Monumental Display Headline */}
            <h1 className="animate-hero-text animate-hero-delay-2 mt-2 font-display uppercase font-bold tracking-[0.02em] leading-[0.95] text-[#F3F0E8] text-[clamp(2.55rem,5.9vw,5.15rem)] drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]">
              <span className="block">Every Great Journey</span>
              <span className="block text-[#E5DFD0]/92">Starts With</span>
              <span className="relative mt-1 inline-block bg-gradient-to-r from-[#EFE3C2] via-[#C8AD6E] to-[#E5D4A5] bg-clip-text text-transparent">
                Discipline.
                <span
                  aria-hidden="true"
                  className="animate-gold-rule absolute -bottom-1.5 left-0 h-[3px] w-full bg-gradient-to-r from-[#B69A61] via-[#D6C7A5] to-transparent"
                />
              </span>
            </h1>

            {/* Supporting editorial copy */}
            <p className="animate-hero-text animate-hero-delay-3 mt-7 max-w-xl border-t border-[#D6C7A5]/20 pt-5 text-base leading-relaxed text-[#E7E3D7] sm:text-[17px]">
              Your preparation deserves more than guesswork. Structured learning, physical conditioning, mock examinations, and dedicated recruitment guidance — built for serious aspirants.
            </p>

            {/* CTA Cluster */}
            <div className="animate-hero-text animate-hero-delay-4 mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => (user ? onNavigate('dashboard') : onSignIn())}
                className="sb-btn group relative inline-flex min-h-[50px] items-center justify-center gap-3 overflow-hidden bg-[#B69A61] px-8 py-3 text-sm font-semibold uppercase tracking-[0.08em] text-[#171C19] shadow-[0_12px_30px_-10px_rgba(182,154,97,0.55)] hover:bg-[#D6C7A5] whitespace-nowrap shrink-0"
              >
                <span aria-hidden="true" className="absolute left-0 top-0 h-full w-1 bg-[#171C19]/30 transition-transform duration-300 group-hover:scale-y-0" />
                {user ? 'Open My Dashboard' : 'Start Your Journey'}
                <ArrowRight className="sb-icon-nudge h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('tracks')}
                className="sb-btn inline-flex min-h-[50px] items-center justify-center gap-2 border border-[#D6C7A5]/50 bg-[#18251E]/55 px-7 py-3 text-sm font-medium uppercase tracking-[0.08em] text-[#F3F0E8] backdrop-blur-xs hover:border-[#B69A61] hover:bg-[#1F3327]/80 hover:text-[#D6C7A5] whitespace-nowrap shrink-0"
              >
                Explore Recruitment
              </button>
            </div>

            {/* Quiet Real Quick-Jump Strip */}
            <div className="animate-hero-text animate-hero-delay-4 mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#C9C6B8]">
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="group inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] transition-colors hover:text-[#F3F0E8]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#B69A61] transition-transform group-hover:scale-125" />
                Learning Centre
              </button>
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="group inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] transition-colors hover:text-[#F3F0E8]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#74836A] transition-transform group-hover:scale-125 group-hover:bg-[#B69A61]" />
                Mock Exams
              </button>
              <button
                type="button"
                onClick={() => onNavigate('founder')}
                className="group inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] transition-colors hover:text-[#F3F0E8]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#74836A] transition-transform group-hover:scale-125 group-hover:bg-[#B69A61]" />
                Founder&apos;s Story
              </button>
            </div>
          </div>

          {/* Minimal Desktop Vertical Ethos Column */}
          <aside
            aria-label="Preparation ethos"
            className="animate-hero-text animate-hero-delay-3 hidden shrink-0 flex-col gap-6 border-r border-[#B69A61]/40 pr-5 text-right lg:flex"
          >
            <div className="flex items-center justify-end gap-2.5 text-[#B69A61]">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em]">The Call of Duty</span>
              <Shield className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            </div>
            <div className="space-y-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#B69A61]">01</p>
                <p className="font-display text-sm uppercase tracking-[0.14em] text-[#F3F0E8]">Discipline</p>
              </div>
              <div className="ml-auto h-px w-8 bg-[#435344]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#B69A61]">02</p>
                <p className="font-display text-sm uppercase tracking-[0.14em] text-[#F3F0E8]">Endurance</p>
              </div>
              <div className="ml-auto h-px w-8 bg-[#435344]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[10px] tracking-[0.18em] text-[#B69A61]">03</p>
                <p className="font-display text-sm uppercase tracking-[0.14em] text-[#F3F0E8]">Service</p>
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom quiet bar: Brand tagline + Journey indicator + Scroll cue */}
        <div className="relative z-10 border-t border-[#435344]/45 bg-[#171C19]/40 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
            <p className="font-mono text-[11px] tracking-[0.14em] text-[#D6C7A5]">
              Discipline builds the journey.
            </p>

            <div className="hidden items-center gap-3 font-mono text-[11px] tabular-nums text-[#C9C6B8] sm:flex">
              <span>01 Prepare</span>
              <span className="text-[#B69A61]" aria-hidden="true">·</span>
              <span>02 Train</span>
              <span className="text-[#B69A61]" aria-hidden="true">·</span>
              <span>03 Serve</span>
            </div>

            <button
              type="button"
              onClick={scrollToCategories}
              className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#F3F0E8] transition-colors hover:text-[#B69A61] focus-visible:outline-2 focus-visible:outline-[#B69A61] whitespace-nowrap shrink-0"
            >
              <span>Scroll to explore</span>
              <ChevronDown className="animate-scroll-cue h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Recruitment Category Preview Strip (6 distinct high-res photographs) */}
      <section
        id="recruitment-categories"
        aria-labelledby="categories-heading"
        className="border-b border-[#435344]/60 bg-[#171C19] text-[#F3F0E8]"
      >
        <div className="mx-auto max-w-6xl px-6 py-14 lg:py-16">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#435344]/70 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] text-[#B69A61]">
                Recruitment Pathways
              </p>
              <h2
                id="categories-heading"
                className="mt-1.5 font-display text-2xl font-medium text-[#F3F0E8] sm:text-3xl"
              >
                Choose your entry track
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assistance')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D6C7A5] underline-offset-4 transition-colors hover:text-[#F3F0E8] hover:underline whitespace-nowrap shrink-0"
            >
              Recruitment assistance
              <ArrowRight className="sb-icon-nudge h-5 w-5 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {RECRUITMENT_PREVIEW.map((cat, idx) => (
              <button
                key={cat.slug}
                type="button"
                data-reveal="fade-up"
                data-stagger={idx}
                onClick={() => onNavigate('tracks', { trackSlug: cat.slug })}
                className="sb-card-dark group relative flex flex-col overflow-hidden border border-[#435344]/75 bg-[#18251E] text-left hover:border-[#B69A61] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B69A61]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1F3327]">
                  {!failedCards[cat.slug] ? (
                    <img
                      src={cat.image}
                      alt={cat.alt}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      width={640}
                      height={480}
                      onError={() =>
                        setFailedCards((prev) => ({ ...prev, [cat.slug]: true }))
                      }
                      className="sb-img-zoom h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1F3327] to-[#34452F] p-6">
                      <span className="font-display text-xl text-[#D6C7A5]">{cat.name}</span>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171C19]/85 via-[#171C19]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <p className="font-mono text-[11px] text-[#D6C7A5]">{cat.meta}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-medium text-[#F3F0E8]">
                        {cat.name}
                      </h3>
                      <ArrowRight className="sb-icon sb-icon-nudge h-5 w-5 shrink-0 text-[#F3F0E8] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    </div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="h-0.5 w-full origin-left scale-x-0 bg-[#B69A61] transition-transform duration-300 ease-out group-hover:scale-x-100"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Ten-Question Clarity Strip (About Platform anchor) */}
      <section id="about-platform" className="border-b border-[#DDD8CB] bg-[#EFECE3]">
        <div data-reveal="fade-up" className="mx-auto max-w-6xl px-6 py-12">
          <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-mono tracking-wider text-[#5C5E53]">Built Around Clarity</p>
              <h2 className="mt-1 font-display text-2xl font-medium text-[#1A1C16] md:text-3xl">
                Ten questions every aspirant can answer here
              </h2>
            </div>
            <p className="text-sm text-[#5C5E53]">No guesswork. Every figure links directly to verified guides and your own logs.</p>
          </div>
          <div className="grid gap-x-8 gap-y-3 border-t border-[#D3CDBD] pt-6 sm:grid-cols-2 lg:grid-cols-5">
            {TEN_QUESTIONS.map((q, idx) => (
              <div key={q} className="flex items-start gap-2.5 text-sm text-[#2D3127]">
                <span className="font-mono text-xs tabular-nums text-[#7C6A34]">{String(idx + 1).padStart(2, '0')}</span>
                <span>{q}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Founder Introduction Section */}
      <section className="border-b border-[#435344]/60 bg-[#18251E] text-[#F3F0E8]">
        <div
          data-reveal="fade-up"
          className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 lg:grid-cols-12"
        >
          <div className="flex justify-center lg:col-span-3 lg:justify-start">
            <FounderPortrait photoUrl={founder.photoUrl} fullName={founder.fullName} size="sm" />
          </div>
          <div className="lg:col-span-9">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#B69A61]">
              {founder.designation}
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F3F0E8]">
              {founder.fullName}
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#E3DFD3]">
              I appeared in the Indian Army recruitment process under Agniveer GD and Agniveer Tradesman, passing the written exams and completing the physical and medical stages in both categories. My name was not included in the final merit list. That firsthand experience inspired Sangharsh Battalion — built to give fellow aspirants clear guidance and honest preparation support.
            </p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('founder')}
                className="sb-btn inline-flex min-h-[44px] items-center gap-2 bg-[#B69A61] px-6 py-2.5 text-sm font-semibold text-[#171C19] hover:bg-[#D6C7A5]"
              >
                View My Journey
                <ArrowRight className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('founder', { section: 'contact' })}
                className="sb-btn inline-flex min-h-[44px] items-center gap-2 border border-[#D6C7A5]/55 px-6 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5]"
              >
                Contact Founder
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Recruitment Tracks Showcase */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#DDD8CB] pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#5C5E53]">Individual Role Histories &amp; Preparation</p>
            <h2 className="mt-1 font-display text-3xl font-medium text-[#1A1C16] md:text-4xl">
              Seven Recruitment Tracks
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracks')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2A3B24] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Compare all tracks
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {tracks.map((track, idx) => (
            <button
              key={track.slug}
              type="button"
              data-reveal="fade-up"
              data-stagger={idx}
              onClick={() => onNavigate('tracks', { trackSlug: track.slug })}
              className="sb-card group flex flex-col text-left focus-visible:outline-2 focus-visible:outline-[#2A3B24]"
            >
              <TrackVisual track={track} className="aspect-square w-full" />
              <div className="pt-4">
                <p className="text-xs font-mono text-[#6B6D61]">
                  {track.shortCode} <span aria-hidden="true">·</span> {track.ageRequirements.split(' ')[0]} {track.ageRequirements.split(' ')[1] || ''}
                </p>
                <h3 className="mt-1 font-display text-lg font-medium text-[#1A1C16] group-hover:text-[#2A3B24]">
                  {track.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#54574D]">
                  {track.tagline}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* The Legacy of Courage Preview */}
      <section className="border-y border-[#DDD8CB] bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div data-reveal="slide-left" className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="text-xs font-mono tracking-wider text-[#7C6A34]">Archival Heritage Section</p>
                <h2 className="mt-2 font-display text-3xl font-medium text-[#1A1C16] md:text-4xl">
                  The Legacy of Courage
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#4E5147]">
                  Explore fourteen carefully researched chapters tracing the Indian Army from the Military Department of 1776 and the 1895 unification through Army Day 1949, major operations, academies, and modern peacekeeping.
                </p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="sb-btn group inline-flex items-center gap-2 bg-[#2A3B24] px-5 py-2.5 text-sm font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0"
                >
                  Open History Archive
                  <ArrowRight className="sb-icon-nudge h-4 w-4" />
                </button>
              </div>
            </div>

            <div data-reveal="slide-right" className="divide-y divide-[#E4E0D5] border-t border-[#E4E0D5] lg:col-span-7 lg:border-t-0">
              {featuredArticles.map((article, idx) => (
                <button
                  key={article.slug}
                  type="button"
                  onClick={() => onNavigate('history', { articleSlug: article.slug })}
                  className="group flex w-full items-start justify-between gap-6 py-5 text-left transition-colors hover:bg-[#F8F6F0] lg:px-4"
                >
                  <div>
                    <p className="text-xs font-mono text-[#6B6D61]">
                      {String(idx + 1).padStart(2, '0')} <span aria-hidden="true">·</span> {article.eraLabel} <span aria-hidden="true">·</span> {article.readMinutes} min read
                    </p>
                    <h3 className="mt-1 font-display text-xl font-medium text-[#1A1C16]">{article.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#54574D]">{article.introduction}</p>
                  </div>
                  <ArrowRight className="sb-icon-nudge mt-2 h-4 w-4 shrink-0 text-[#6B6D61]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Core Learning Pillars */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="0"
            onClick={() => onNavigate('eligibility')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <Scale className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">Eligibility &amp; Pace Tool</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Check matching recruitment tracks by age, education, and BMI, plus simulate 1.6 km run marks.
            </p>
          </button>

          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="1"
            onClick={() => onNavigate('guides')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <CheckSquare className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">Guides &amp; Checklist</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Selection stages, medical standards, saveable document checklist, exam dates, and FAQs.
            </p>
          </button>

          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="2"
            onClick={() => onNavigate('library')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <BookOpen className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">PDF Study Library</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Preview and download organized syllabus blueprints, formula handbooks, and checklists.
            </p>
          </button>

          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="3"
            onClick={() => onNavigate('videos')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <PlayCircle className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">Video Learning</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Watch curated lessons with honest watch-status tracking and direct YouTube links.
            </p>
          </button>

          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="4"
            onClick={() => onNavigate('progress')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <LineChart className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">Daily Progress Report</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Track actual study hours, runs, remaining syllabus chapters, and tomorrow’s plan.
            </p>
          </button>

          <button
            type="button"
            data-reveal="fade-up"
            data-stagger="5"
            onClick={() => onNavigate('tracks')}
            className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-left hover:border-[#B69A61]"
          >
            <Compass className="sb-icon sb-icon-pop h-8 w-8 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-medium text-[#1A1C16]">Preparation Roadmaps</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#54574D]">
              Phase-by-phase physical and academic milestones tailored to your selected track.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
}

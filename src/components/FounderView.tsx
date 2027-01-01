import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Mail,
  MessageCircle,
  MinusCircle,
  Phone,
  Send,
  Shield,
  UserRound,
} from 'lucide-react';
import type { AppRoute, FounderAchievementCard, FounderProfileData } from '../types.ts';
import { SB_ICON_STROKE } from './Icon.tsx';

interface FounderViewProps {
  initialSection?: string;
  onNavigate?: (route: AppRoute, options?: { trackSlug?: string; section?: string }) => void;
}

const DEFAULT_CATEGORIES = [
  'Army GD Recruitment',
  'Agniveer Tradesman',
  'Written Examination',
  'Physical / Ground Test',
  'Medical Examination',
  'Documents and Form Filling',
  'Recruitment Notifications',
  'Study Preparation',
  'SANGHARSH BATTALION Website',
  'Other Questions',
];

const FALLBACK_PROFILE: FounderProfileData = {
  id: 1,
  fullName: 'MISHRA KARAN VICKYBHAI',
  designation: 'Founder — SANGHARSH BATTALION',
  email: 'mishrakaran2006@gmail.com',
  mobile: '9974996684',
  countryCode: '+91',
  photoUrl: '',
  storyText: `My name is Mishra Karan Vickybhai, and I am the founder of SANGHARSH BATTALION.

I have personally experienced the Indian Army recruitment process through Agniveer GD and Tradesman.

I successfully passed the written examinations and completed the physical and medical stages in both recruitment categories. However, my name was not included in the final merit list.

This journey gave me practical exposure to the recruitment process and helped me understand the importance of discipline, preparation, physical fitness, correct information, and proper guidance.

I started SANGHARSH BATTALION with the aim of helping other aspiring candidates prepare with better direction, structured learning resources, and recruitment guidance.

I want students to have access to useful information and support throughout their preparation journey.`,
  achievements: [
    {
      code: 'ACHIEVEMENT 01',
      title: 'AGNIVEER GD',
      stages: [
        { label: 'Written Examination', outcome: 'PASSED', completed: true },
        { label: 'Physical / Ground Test', outcome: 'COMPLETED', completed: true },
        { label: 'Medical Examination', outcome: 'COMPLETED', completed: true },
        { label: 'Final Merit List', outcome: 'Name Not Included', completed: false },
      ],
    },
    {
      code: 'ACHIEVEMENT 02',
      title: 'AGNIVEER TRADESMAN',
      stages: [
        { label: 'Written Examination', outcome: 'PASSED', completed: true },
        { label: 'Physical / Ground Test', outcome: 'COMPLETED', completed: true },
        { label: 'Medical Examination', outcome: 'COMPLETED', completed: true },
        { label: 'Final Merit List', outcome: 'Name Not Included', completed: false },
      ],
    },
  ],
};

function formatDisplayPhone(countryCode: string, mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${countryCode} ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return `${countryCode} ${mobile}`;
}

function buildWhatsAppUrl(countryCode: string, mobile: string): string {
  const cc = countryCode.replace(/\D/g, '') || '91';
  const num = mobile.replace(/\D/g, '');
  const full = num.startsWith(cc) ? num : `${cc}${num}`;
  const message =
    'Hello Karan Sir, I visited SANGHARSH BATTALION and wanted to ask you a question regarding Army preparation/recruitment.';
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

function buildMailtoUrl(email: string): string {
  const subject = 'Question Regarding SANGHARSH BATTALION';
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

function buildTelUrl(countryCode: string, mobile: string): string {
  const cc = countryCode.replace(/[^\d+]/g, '') || '+91';
  const num = mobile.replace(/\D/g, '');
  return `tel:${cc}${num}`;
}

export function FounderPortrait({
  photoUrl,
  fullName,
  size = 'lg',
}: {
  photoUrl: string;
  fullName: string;
  size?: 'sm' | 'lg';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const showImage = Boolean(photoUrl && !failed);
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`relative overflow-hidden border border-[#B69A61]/55 bg-[#18251E] ${
        size === 'lg' ? 'aspect-[4/5] w-full max-w-sm' : 'aspect-[4/5] w-full max-w-[260px]'
      }`}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={fullName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#171C19] via-[#1F3327] to-[#2A3B24] p-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center border border-[#B69A61]/65 bg-[#171C19]/50">
            <UserRound
              className="h-10 w-10 text-[#B69A61]"
              strokeWidth={SB_ICON_STROKE}
              aria-hidden="true"
            />
          </div>
          <p className="mt-5 font-display text-3xl font-semibold tracking-wider text-[#F3F0E8]">
            {initials || 'MK'}
          </p>
          <span className="mt-3 h-px w-12 bg-[#B69A61]/70" aria-hidden="true" />
          <p className="mt-3 font-mono text-[10px] tracking-[0.16em] text-[#D6C7A5]">
            FOUNDER PHOTO PLACEHOLDER
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#A8B0A4]">
            Official photograph can be uploaded from the Admin Panel.
          </p>
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-[#B69A61]/80"
      />
    </div>
  );
}

function AchievementCard({ card }: { card: FounderAchievementCard }) {
  return (
    <article className="sb-card-dark group border border-[#435344] bg-[#18251E] p-7 text-[#F3F0E8] hover:border-[#B69A61]">
      <div className="flex items-start justify-between gap-4 border-b border-[#435344]/80 pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#B69A61]">
            {card.code}
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-wide text-[#F3F0E8]">
            {card.title}
          </h3>
        </div>
        <Award
          className="h-7 w-7 shrink-0 text-[#B69A61]"
          strokeWidth={SB_ICON_STROKE}
          aria-hidden="true"
        />
      </div>

      <ol className="mt-6 space-y-5">
        {card.stages.map((stage, idx) => (
          <li key={`${card.code}-${stage.label}`} className="relative flex items-start gap-4">
            {idx < card.stages.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-8 h-7 w-px ${
                  stage.completed ? 'bg-[#74836A]' : 'bg-[#435344]'
                }`}
              />
            )}
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border ${
                stage.completed
                  ? 'border-[#B69A61]/80 bg-[#2A3B24] text-[#B69A61]'
                  : 'border-[#5A6659] bg-[#171C19] text-[#9CA59A]'
              }`}
            >
              {stage.completed ? (
                <CheckCircle2 className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              ) : (
                <MinusCircle className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-1 flex-wrap items-baseline justify-between gap-2 pb-1">
              <p className="text-sm font-medium text-[#F3F0E8]">{stage.label}</p>
              <span
                className={`font-mono text-[11px] tracking-[0.08em] ${
                  stage.completed ? 'text-[#D6C7A5]' : 'text-[#A8B0A4]'
                }`}
              >
                {stage.outcome}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function FounderView({ initialSection, onNavigate }: FounderViewProps) {
  const [profile, setProfile] = useState<FounderProfileData>(FALLBACK_PROFILE);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [question, setQuestion] = useState('');
  const [website, setWebsite] = useState(''); // anti-spam honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    referenceNumber: string;
    message: string;
    emailConfigured?: boolean;
  } | null>(null);

  const contactRef = useRef<HTMLElement | null>(null);
  const askRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/founder/profile');
        if (res.ok) {
          const data = await res.json();
          if (active && data.profile) {
            setProfile(data.profile);
          }
          if (active && Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
            setCategory((prev) => (data.categories.includes(prev) ? prev : data.categories[0]));
          }
        }
      } catch {
        // Keep exact verified fallback profile details
      } finally {
        if (active) setLoadingProfile(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialSection === 'contact') {
      window.setTimeout(() => contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } else if (initialSection === 'ask') {
      window.setTimeout(() => askRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    }
  }, [initialSection]);

  async function handleSubmitQuestion(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedRef(null);

    if (studentName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (question.trim().length < 10) {
      setErrorMsg('Please write your question in at least 10 characters so it can be understood clearly.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/founder/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: studentName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          category,
          question: question.trim(),
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to submit your question right now.');
        return;
      }
      setSubmittedRef({
        referenceNumber: data.referenceNumber,
        message:
          data.message ||
          'Your question has been submitted successfully. Thank you for contacting SANGHARSH BATTALION. You can also contact the founder directly through WhatsApp or email.',
        emailConfigured: data.emailConfigured,
      });
      setStudentName('');
      setEmail('');
      setMobile('');
      setQuestion('');
    } catch {
      setErrorMsg('Network error while submitting your question. You can also contact the founder via WhatsApp or email.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayPhone = formatDisplayPhone(profile.countryCode, profile.mobile);
  const whatsappUrl = buildWhatsAppUrl(profile.countryCode, profile.mobile);
  const mailtoUrl = buildMailtoUrl(profile.email);
  const telUrl = buildTelUrl(profile.countryCode, profile.mobile);
  const storyParagraphs = profile.storyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-[#F3F0E8] text-[#171C19]">
      {/* Hero / Founder Profile Header */}
      <section className="border-b border-[#435344] bg-[#18251E] text-[#F3F0E8]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-4 flex justify-center lg:justify-start">
            <FounderPortrait photoUrl={profile.photoUrl} fullName={profile.fullName} size="lg" />
          </div>

          <div className="lg:col-span-8">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#B69A61]" aria-hidden="true" />
              <p className="font-mono text-[11px] tracking-[0.18em] text-[#D6C7A5]">
                {profile.designation}
              </p>
            </div>

            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#F3F0E8] sm:text-5xl">
              {profile.fullName}
            </h1>

            <div className="mt-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px w-12 bg-[#B69A61]/70" />
              <Shield className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} />
              <span className="h-px w-20 bg-[#435344]" />
            </div>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E3DFD3]">
              Built from firsthand exposure to Indian Army Agniveer recruitment stages — created to give fellow aspirants structured learning, physical discipline, accurate guidance, and a direct line to ask real questions.
            </p>

            {/* Verified Public Contact Details */}
            <dl className="mt-7 grid max-w-xl gap-4 border-y border-[#435344]/80 py-5 sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[10px] tracking-[0.14em] text-[#B69A61]">EMAIL ADDRESS</dt>
                <dd className="mt-1 text-sm text-[#F3F0E8]">
                  <a href={mailtoUrl} className="hover:text-[#D6C7A5] underline-offset-4 hover:underline break-all">
                    {profile.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] tracking-[0.14em] text-[#B69A61]">MOBILE / WHATSAPP</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-[#F3F0E8]">
                  <a href={telUrl} className="hover:text-[#D6C7A5] underline-offset-4 hover:underline">
                    {displayPhone}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sb-btn inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#B69A61] px-6 py-2.5 text-sm font-semibold tracking-[0.03em] text-[#171C19] hover:bg-[#D6C7A5]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                WhatsApp Me
              </a>
              <a
                href={mailtoUrl}
                className="sb-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#D6C7A5]/55 bg-[#171C19]/40 px-5 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5]"
              >
                <Mail className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Email Me
              </a>
              <a
                href={telUrl}
                className="sb-btn inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#435344] bg-[#1F3327]/50 px-5 py-2.5 text-sm font-medium text-[#F3F0E8] hover:border-[#B69A61] hover:text-[#D6C7A5]"
              >
                <Phone className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                Call Me
              </a>
            </div>
            {loadingProfile && (
              <p className="mt-3 font-mono text-[10px] tracking-wider text-[#A8B0A4]">
                Syncing latest founder details...
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Personal Story */}
      <section className="border-b border-[#DDD8CB] bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#7C6A34]">
              Founder Note
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-[#171C19]">
              THE EXPERIENCE BEHIND SANGHARSH BATTALION
            </h2>
            <div className="mt-5 h-px w-16 bg-[#B69A61]" aria-hidden="true" />
            <p className="mt-5 text-sm leading-relaxed text-[#54574D]">
              Practical perspective shaped by discipline, preparation, and appearing through written, physical, and medical recruitment stages.
            </p>
          </div>

          <div className="space-y-5 border-l-0 border-[#B69A61]/50 lg:col-span-8 lg:border-l lg:pl-10">
            {storyParagraphs.map((para, idx) => (
              <p
                key={idx}
                className={
                  idx === 0
                    ? 'font-display text-xl font-medium leading-snug text-[#171C19]'
                    : 'text-[15px] leading-relaxed text-[#3D423A]'
                }
              >
                {para}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Recruitment Journey & Achievement Timeline */}
      <section id="founder-journey" className="border-b border-[#435344] bg-[#171C19] text-[#F3F0E8]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#435344]/80 pb-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] text-[#B69A61]">
                Recruitment Stages Completed
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#F3F0E8] md:text-4xl">
                MY JOURNEY TOWARDS THE INDIAN ARMY
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#C9C6B8]">
              Completed recruitment stages are clearly distinguished from final merit selection.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {profile.achievements.map((card) => (
              <AchievementCard key={card.code} card={card} />
            ))}
          </div>

          <div className="mt-8 border border-[#435344]/80 bg-[#18251E]/80 px-5 py-4 text-xs leading-relaxed text-[#C9C6B8]">
            <p>
              <strong className="font-semibold text-[#D6C7A5]">Transparency Note:</strong> The founder appeared in the Indian Army recruitment process under Agniveer General Duty (GD) and Agniveer Tradesman, completing the Written, Physical / Ground, and Medical stages in both categories. His name was not included in the final merit list, and he does not claim selection, joining, or an official appointment in the Indian Army.
            </p>
          </div>
        </div>
      </section>

      {/* Direct Contact Section */}
      <section ref={contactRef} id="founder-contact" className="border-b border-[#DDD8CB] bg-[#EFECE3]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#7C6A34]">
              Direct Personal Contact
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#171C19] md:text-4xl">
              HAVE A QUESTION? TALK TO THE FOUNDER DIRECTLY.
            </h2>
            <div className="mt-4 space-y-2 text-[15px] leading-relaxed text-[#4E5147]">
              <p>Didn&apos;t find the answer to your question on SANGHARSH BATTALION?</p>
              <p>
                Have a doubt about Army recruitment, preparation, physical tests, medical stages, documentation, or the website?
              </p>
              <p>
                You can contact me directly. I will do my best to guide you based on my experience and available information.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* WhatsApp */}
            <div className="flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6 transition-colors hover:border-[#B69A61]">
              <div>
                <MessageCircle
                  className="h-8 w-8 text-[#74836A]"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <p className="mt-4 font-mono text-[10px] tracking-[0.16em] text-[#7C6A34]">
                  OPTION 01 — WHATSAPP
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#171C19]">
                  {displayPhone}
                </h3>
                <p className="mt-2 text-sm text-[#54574D]">
                  Opens WhatsApp with a pre-filled greeting message ready to send.
                </p>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sb-btn mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#18251E] px-4 py-2.5 text-xs font-semibold tracking-[0.06em] text-[#F3F0E8] hover:bg-[#2A3B24]"
              >
                CHAT ON WHATSAPP
                <ArrowRight className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </a>
            </div>

            {/* Email */}
            <div className="flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6 transition-colors hover:border-[#B69A61]">
              <div>
                <Mail
                  className="h-8 w-8 text-[#74836A]"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <p className="mt-4 font-mono text-[10px] tracking-[0.16em] text-[#7C6A34]">
                  OPTION 02 — EMAIL
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#171C19] break-all">
                  {profile.email}
                </h3>
                <p className="mt-2 text-sm text-[#54574D]">
                  Opens your default mail app with subject &ldquo;Question Regarding SANGHARSH BATTALION&rdquo;.
                </p>
              </div>
              <a
                href={mailtoUrl}
                className="sb-btn mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#18251E] px-4 py-2.5 text-xs font-semibold tracking-[0.06em] text-[#F3F0E8] hover:bg-[#2A3B24]"
              >
                SEND AN EMAIL
                <ArrowRight className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </a>
            </div>

            {/* Phone */}
            <div className="flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6 transition-colors hover:border-[#B69A61]">
              <div>
                <Phone
                  className="h-8 w-8 text-[#74836A]"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <p className="mt-4 font-mono text-[10px] tracking-[0.16em] text-[#7C6A34]">
                  OPTION 03 — PHONE CALL
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#171C19] tabular-nums">
                  {displayPhone}
                </h3>
                <p className="mt-2 text-sm text-[#54574D]">
                  Opens your phone dialer directly on mobile or supported desktop apps.
                </p>
              </div>
              <a
                href={telUrl}
                className="sb-btn mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#18251E] px-4 py-2.5 text-xs font-semibold tracking-[0.06em] text-[#F3F0E8] hover:bg-[#2A3B24]"
              >
                CALL THE FOUNDER
                <ArrowRight className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Ask Karan Form */}
      <section ref={askRef} id="ask-karan" className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#7C6A34]">
              Direct Founder Guidance
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#171C19]">
              ASK KARAN — DIRECT FOUNDER GUIDANCE
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4E5147]">
              Not every question has an answer on a website. If you have a question that you cannot find on SANGHARSH BATTALION, reach out to me directly.
            </p>

            <div className="mt-8 space-y-4 border-t border-[#DDD8CB] pt-6 text-sm text-[#54574D]">
              <div className="flex items-start gap-3">
                <ClipboardCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#74836A]"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <p>
                  Every submission receives a unique reference number and is stored privately for review by the founder.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Shield
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#74836A]"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <p>
                  Your name, email, mobile number, and question are never published on the website.
                </p>
              </div>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('guides')}
                className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-[#2A3B24] underline-offset-4 hover:underline"
              >
                Browse Guides &amp; FAQs first
                <ArrowRight className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmitQuestion}
              noValidate
              className="space-y-5 border border-[#DDD8CB] bg-[#FFFFFF] p-7 sm:p-8"
            >
              {/* Hidden honeypot field for spam bots */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="founder-q-website">Website</label>
                <input
                  id="founder-q-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {submittedRef && (
                <div
                  role="status"
                  className="border border-[#74836A] bg-[#F2F5F0] p-5 text-sm text-[#1F3327]"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#2A3B24]"
                      strokeWidth={SB_ICON_STROKE}
                      aria-hidden="true"
                    />
                    <div className="space-y-2">
                      <p className="font-medium text-[#171C19]">{submittedRef.message}</p>
                      <p className="font-mono text-xs text-[#2A3B24]">
                        Reference Number: <strong>{submittedRef.referenceNumber}</strong>
                      </p>
                      <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#18251E] underline underline-offset-4 hover:text-[#7C6A34]"
                        >
                          Chat on WhatsApp
                        </a>
                        <a
                          href={mailtoUrl}
                          className="text-[#18251E] underline underline-offset-4 hover:text-[#7C6A34]"
                        >
                          Send an Email
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="border border-[#B94B45]/45 bg-[#FBF2F2] px-4 py-3 text-sm text-[#7A2323]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fq-name" className="mb-1.5 block font-mono text-[11px] tracking-[0.08em] text-[#54574D]">
                    Student Name *
                  </label>
                  <input
                    id="fq-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-[#D3CDBD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#171C19] focus:border-[#B69A61] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="fq-email" className="mb-1.5 block font-mono text-[11px] tracking-[0.08em] text-[#54574D]">
                    Email Address *
                  </label>
                  <input
                    id="fq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-[#D3CDBD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#171C19] focus:border-[#B69A61] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fq-mobile" className="mb-1.5 block font-mono text-[11px] tracking-[0.08em] text-[#54574D]">
                    Mobile Number (Optional)
                  </label>
                  <input
                    id="fq-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full border border-[#D3CDBD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#171C19] focus:border-[#B69A61] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="fq-category" className="mb-1.5 block font-mono text-[11px] tracking-[0.08em] text-[#54574D]">
                    Question Category *
                  </label>
                  <select
                    id="fq-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-[#D3CDBD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#171C19] focus:border-[#B69A61] focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="fq-question" className="mb-1.5 block font-mono text-[11px] tracking-[0.08em] text-[#54574D]">
                  Your Question *
                </label>
                <textarea
                  id="fq-question"
                  rows={5}
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Write your question clearly so the founder can understand and guide you..."
                  className="w-full border border-[#D3CDBD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#171C19] focus:border-[#B69A61] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <p className="text-xs text-[#6B6D61]">
                  Submitted privately to SANGHARSH BATTALION.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="sb-btn inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#B69A61] px-6 py-2.5 text-sm font-semibold tracking-[0.03em] text-[#171C19] hover:bg-[#D6C7A5] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  {submitting ? 'Submitting...' : 'Submit Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

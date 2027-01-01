import { useMemo, useState } from 'react';
import { Calendar, Check, Compass, ExternalLink, FileCheck2, HelpCircle, Search, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { DocumentChecklistItem, ExamDateItem, FaqItem, UserDocumentStatus } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface GuidesViewProps {
  examDates: ExamDateItem[];
  faqs: FaqItem[];
  documents: DocumentChecklistItem[];
  documentStatuses: UserDocumentStatus[];
  isSignedIn: boolean;
  onDocUpdated: () => void;
}

export function GuidesView({
  examDates,
  faqs,
  documents,
  documentStatuses,
  isSignedIn,
  onDocUpdated,
}: GuidesViewProps) {
  const [tab, setTab] = useState<'selection' | 'documents' | 'exams' | 'faqs' | 'mission'>('selection');
  const [faqQuery, setFaqQuery] = useState('');
  const [faqCat, setFaqCat] = useState('all');

  const readySet = useMemo(
    () => new Set(documentStatuses.filter((d) => d.isReady).map((d) => d.documentId)),
    [documentStatuses]
  );

  const faqCategories = useMemo(() => Array.from(new Set(faqs.map((f) => f.category))), [faqs]);
  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return faqs.filter((f) => {
      if (faqCat !== 'all' && f.category !== faqCat) return false;
      if (q && !`${f.question} ${f.answer}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [faqs, faqQuery, faqCat]);

  async function toggleDoc(docId: number, current: boolean) {
    if (!isSignedIn) return;
    const res = await authFetch(`/api/documents/${docId}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ isReady: !current }),
    });
    if (res.ok) onDocUpdated();
  }

  const readyCount = documents.filter((d) => readySet.has(d.id)).length;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-8 border-b border-[#D6C7A5]/60 pb-6">
        <p className="text-xs font-mono tracking-wider text-[#5C5E53]">Train Smart. Stay Disciplined. Serve The Nation.</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#171C19] md:text-4xl">
          Preparation Guides, Standards &amp; FAQs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4E5147]">
          Reference stages for selection, physical and medical awareness, checkable rally documentation, indicative exam cycles, and answers to common aspirant questions.
        </p>
      </header>

      <div className="mb-8 flex flex-wrap gap-1.5 border-b border-[#DDD8CB] pb-3">
        {(
          [
            { id: 'selection', label: 'Selection & Medical', icon: ShieldCheck },
            { id: 'documents', label: `Document Checklist (${readyCount}/${documents.length})`, icon: FileCheck2 },
            { id: 'exams', label: 'Exam Dates & Cycles', icon: Calendar },
            { id: 'faqs', label: 'FAQs', icon: HelpCircle },
            { id: 'mission', label: 'Mission & Policies', icon: Compass },
          ] as Array<{ id: typeof tab; label: string; icon: LucideIcon }>
        ).map((t) => {
          const TabIcon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`sb-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                active ? 'bg-[#18251E] text-[#F3F0E8]' : 'bg-[#EAE6DC] text-[#3F4239] hover:bg-[#DDD8CB]'
              }`}
            >
              <TabIcon
                className={`h-4 w-4 ${active ? 'text-[#B69A61]' : 'text-[#74836A]'}`}
                strokeWidth={SB_ICON_STROKE}
                aria-hidden="true"
              />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'selection' && (
        <div className="space-y-10">
          <div className="grid gap-5 md:grid-cols-4">
            {[
              ['01', 'Online Application & CEE', 'Submit verified personal details on joinindianarmy.nic.in and complete the computer-based objective exam.'],
              ['02', 'Physical Fitness Test', '1.6 km run, beam pull-ups (6–10 reps), 9 feet ditch jump, and zig-zag balance per official rally chart.'],
              ['03', 'Physical Measurement', 'Height, chest expansion (+5 cm standard), and proportionate weight checked per regional ARO standards.'],
              ['04', 'Medical & Merit List', 'Full visual, hearing, dental, and systemic medical assessment followed by final merit ranking.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="border border-[#D3CDBD] bg-[#FFFFFF] p-5">
                <p className="font-mono text-xs text-[#B69A61]">{num}</p>
                <h2 className="mt-2 font-display text-lg font-medium text-[#171C19]">{title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#4E5147]">{desc}</p>
              </div>
            ))}
          </div>

          <section className="border border-[#D3CDBD] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-2xl font-medium text-[#171C19]">Medical Readiness Awareness</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">
              Official medical examinations are conducted strictly by authorized military medical officers. Treat the points below as healthy preparation hygiene only:
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {[
                ['Vision & Color Perception', 'Protect eye health during screen study and take regular breaks. Verify category-specific visual acuity norms in official notifications.'],
                ['Dental Health', 'Maintain clean brushing habits and address cavities well ahead of rally dates with a registered dentist.'],
                ['Hearing & Ear Care', 'Avoid high-volume earphones; consult a qualified doctor safely before any earwax cleaning.'],
                ['Posture & Mobility', 'Include daily hamstring, ankle, and hip mobility routines to reduce shin splints and running injuries.'],
                ['Cardiovascular Health', 'Avoid unverified supplements or crash dieting; rely on balanced nutrition and 7.5–8.5 hours of sleep.'],
                ['Documentation Accuracy', 'Ensure zero spelling mismatches between your Aadhaar, Class 10th marksheet, and domicile certificates.'],
              ].map(([title, copy]) => (
                <div key={title} className="border border-[#ECE8DE] bg-[#FBF9F5] p-4">
                  <p className="font-medium text-[#171C19]">{title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#54574D]">{copy}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'documents' && (
        <div className="space-y-4">
          {!isSignedIn && (
            <div className="border border-[#C69A45]/50 bg-[#FDF8EE] px-4 py-3 text-xs text-[#6B511B]">
              Sign in to save your personal document verification checkmarks permanently in your account.
            </div>
          )}
          <div className="divide-y divide-[#ECE8DE] border border-[#D3CDBD] bg-[#FFFFFF]">
            {documents.map((doc) => {
              const checked = readySet.has(doc.id);
              return (
                <div key={doc.id} className="flex items-start justify-between gap-4 p-4">
                  <button
                    type="button"
                    disabled={!isSignedIn}
                    onClick={() => void toggleDoc(doc.id, checked)}
                    className="flex flex-1 items-start gap-3 text-left disabled:cursor-default"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
                        checked ? 'border-[#34452F] bg-[#34452F] text-[#F3F0E8]' : 'border-[#9CA59A]'
                      }`}
                    >
                      {checked && <Check className="h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />}
                    </span>
                    <div>
                      <p className={`text-sm font-medium ${checked ? 'text-[#4E8B61]' : 'text-[#171C19]'}`}>
                        {doc.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#54574D]">{doc.description}</p>
                      <p className="mt-1 text-[11px] font-mono text-[#74836A]">
                        {doc.category} · {doc.isMandatory ? 'Mandatory' : 'Conditional / Bonus'}
                      </p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="grid gap-5 md:grid-cols-3">
          {examDates.map((ex) => {
            const daysLeft = Math.max(
              0,
              Math.ceil((new Date(`${ex.examDate}T00:00:00Z`).getTime() - Date.now()) / 86400000)
            );
            return (
              <div key={ex.id} className="flex flex-col justify-between border border-[#D3CDBD] bg-[#FFFFFF] p-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#74836A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      {ex.cycleLabel}
                    </span>
                    <span>{ex.isVerified ? 'Verified' : 'Indicative'}</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-medium text-[#171C19]">{ex.title}</h3>
                  <p className="mt-3 font-mono text-2xl font-medium tabular-nums text-[#34452F]">
                    {daysLeft} days
                  </p>
                  <p className="text-xs text-[#5C5E53]">Planning target: {ex.examDate}</p>
                  <p className="mt-2 text-xs text-[#4E5147]">{ex.registrationWindow}</p>
                </div>
                <div className="mt-4 border-t border-[#ECE8DE] pt-3">
                  <a
                    href={ex.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34452F] hover:underline"
                  >
                    {ex.sourceLabel}
                    <ExternalLink className="h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'faqs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search frequently asked questions..."
                className="w-full border border-[#D3CDBD] bg-[#FFFFFF] py-2.5 pl-10 pr-3 text-sm"
              />
            </div>
            <select value={faqCat} onChange={(e) => setFaqCat(e.target.value)} className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm">
              <option value="all">All Categories</option>
              {faqCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="divide-y divide-[#DDD8CB] border border-[#D3CDBD] bg-[#FFFFFF]">
            {filteredFaqs.map((f) => (
              <div key={f.id} className="p-5">
                <p className="text-[11px] font-mono text-[#74836A]">{f.category}</p>
                <h3 className="mt-1 font-display text-lg font-medium text-[#171C19]">{f.question}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'mission' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="border border-[#D3CDBD] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-2xl font-medium text-[#171C19]">Our Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4E5147]">
              Sangharsh Battalion exists to give every Indian Army aspirant disciplined structure, verified historical context, honest daily analytics, and open access to organized study materials—without false promises, selection-probability guesses, or mandatory fees.
            </p>
            <p className="mt-3 font-mono text-xs text-[#34452F]">Train Smart. Stay Disciplined. Serve The Nation.</p>
          </section>
          <section className="border border-[#D3CDBD] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-2xl font-medium text-[#171C19]">Privacy, Terms &amp; Disclaimer</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#4E5147]">
              <li>· Sangharsh Battalion is an independent educational companion and is not affiliated with the Government of India, Ministry of Defence, or Indian Army.</li>
              <li>· Every student’s progress reports, logs, document checkmarks, and eligibility checks are stored privately under their authenticated account.</li>
              <li>· Always verify official notifications, rally schedules, and fee rules solely on joinindianarmy.nic.in and jointerritorialarmy.gov.in.</li>
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

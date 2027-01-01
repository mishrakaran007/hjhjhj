import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Lock,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type {
  AdmitCardAlertItem,
  AppRoute,
  RecruitmentApplicationItem,
  RecruitmentCategoryItem,
  RecruitmentUpdateItem,
  SubscriptionItem,
  SubscriptionPlanItem,
  UserProfile,
} from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface RecruitmentAssistanceViewProps {
  user: UserProfile | null;
  categories: RecruitmentCategoryItem[];
  plans: SubscriptionPlanItem[];
  updates: RecruitmentUpdateItem[];
  admitAlerts: AdmitCardAlertItem[];
  paymentsConfigured: boolean;
  initialTab?: string;
  onSignIn: () => void;
  onNavigate: (route: AppRoute) => void;
}

type AssistTab = 'overview' | 'categories' | 'centre' | 'updates' | 'admit' | 'plans';

const THIRTEEN_SERVICES = [
  'Recruitment form filling assistance',
  'Eligibility checking',
  'Document preparation',
  'Application guidance',
  'Application status tracking',
  'Recruitment notification updates',
  'Admit card updates',
  'Call letter guidance',
  'Examination guidance',
  'Physical test guidance',
  'Medical examination guidance',
  'Recruitment-stage assistance',
  'Personal executive support',
];

const TWELVE_STEPS = [
  'Select recruitment category',
  'View applicable notification',
  'Complete eligibility pre-check',
  'Review document checklist',
  'Request form filling assistance',
  'Assign an executive',
  'Provide safe applicant info',
  'Executive prepares & reviews',
  'Student reviews every detail',
  'Student submits on official portal',
  'Save application reference & status',
  'Continue tracking updates',
];

function formatStatus(val: string): string {
  return val.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RecruitmentAssistanceView({
  user,
  categories,
  plans,
  updates,
  admitAlerts: _publicAdmitAlerts,
  paymentsConfigured,
  initialTab,
  onSignIn,
  onNavigate,
}: RecruitmentAssistanceViewProps) {
  const validTabs: AssistTab[] = ['overview', 'categories', 'centre', 'updates', 'admit', 'plans'];
  const startTab: AssistTab = initialTab && validTabs.includes(initialTab as AssistTab)
    ? (initialTab as AssistTab)
    : 'overview';
  const [tab, setTab] = useState<AssistTab>(startTab);

  useEffect(() => {
    const next: AssistTab = initialTab && validTabs.includes(initialTab as AssistTab)
      ? (initialTab as AssistTab)
      : 'overview';
    setTab(next);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const [activeSub, setActiveSub] = useState<SubscriptionItem | null>(null);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [applications, setApplications] = useState<RecruitmentApplicationItem[]>([]);
  const [premiumAdmitAlerts, setPremiumAdmitAlerts] = useState<AdmitCardAlertItem[]>([]);
  const [ackIds, setAckIds] = useState<number[]>([]);
  const [serverPaymentsConfigured, setServerPaymentsConfigured] = useState(paymentsConfigured);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Category filter for updates
  const [updateFilter, setUpdateFilter] = useState('all');

  // Plan purchase state
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busyPlanId, setBusyPlanId] = useState<number | null>(null);
  const [refundDrafts, setRefundDrafts] = useState<Record<number, string>>({});

  // New application form state
  const [selCatId, setSelCatId] = useState<number>(categories[0]?.id ?? 0);
  const [cycleLabel, setCycleLabel] = useState('2026–2027 Cycle');
  const [appName, setAppName] = useState(user?.fullName ?? '');
  const [appDob, setAppDob] = useState('');
  const [appState, setAppState] = useState(user?.state ?? '');
  const [appDistrict, setAppDistrict] = useState(user?.city ?? '');
  const [appEdu, setAppEdu] = useState(user?.educationLevel ?? '');
  const [appTradePref, setAppTradePref] = useState('');
  const [appEmail, setAppEmail] = useState(user?.email ?? '');
  const [appPhone, setAppPhone] = useState(user?.phone ?? '');
  const [appNotes, setAppNotes] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  // Application confirmation refs
  const [refDrafts, setRefDrafts] = useState<Record<number, string>>({});
  const [docNotes, setDocNotes] = useState<Record<number, string>>({});
  const [docFiles, setDocFiles] = useState<Record<number, File | null>>({});

  useEffect(() => {
    if (categories.length > 0 && selCatId === 0) setSelCatId(categories[0].id);
  }, [categories, selCatId]);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    const res = await authFetch('/api/assistance/me');
    if (res.ok) {
      const data = await res.json();
      setActiveSub(data.activeSubscription ?? null);
      setSubscriptions(data.subscriptions ?? []);
      setApplications(data.applications ?? []);
      setPremiumAdmitAlerts(data.admitCardAlerts ?? []);
      setAckIds(data.acknowledgedAlertIds ?? []);
      setServerPaymentsConfigured(Boolean(data.paymentsConfigured));
    }
  }, [user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const filteredUpdates = useMemo(() => {
    if (updateFilter === 'all') return updates;
    return updates.filter((u) => u.updateType === updateFilter);
  }, [updates, updateFilter]);

  const hasPremiumAccess = Boolean(user?.role === 'admin' || (activeSub && activeSub.includesAssistance));

  async function handleSubscribe(plan: SubscriptionPlanItem) {
    setErrorMsg(null);
    setNotice(null);
    if (!user) {
      onSignIn();
      return;
    }
    if (plan.priceInr <= 0) {
      setNotice('The Basic Plan is already active for your account at no cost.');
      return;
    }
    if (!termsAccepted) {
      setErrorMsg('Please review and accept the terms, renewal, cancellation, and refund policies first.');
      return;
    }

    setBusyPlanId(plan.id);
    try {
      const orderRes = await authFetch('/api/subscriptions/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id, termsAccepted: true }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setErrorMsg(orderData.error || 'Unable to start subscription checkout.');
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setErrorMsg('Payment checkout script could not be loaded. Please check your connection and try again.');
        return;
      }

      const Rzp = (window as unknown as {
        Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
      }).Razorpay;

      const rzp = new Rzp({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: 'Sangharsh Battalion',
        description: orderData.planName,
        order_id: orderData.orderId,
        prefill: { name: user.fullName, email: user.email },
        theme: { color: '#2A3B24' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verifyRes = await authFetch('/api/subscriptions/verify', {
            method: 'POST',
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.verified) {
            setNotice('Payment verified securely on the server. Your subscription is now active!');
            await loadAccountData();
          } else {
            setErrorMsg(verifyData.error || 'Server payment verification failed.');
          }
        },
      });
      rzp.open();
    } catch {
      setErrorMsg('Unexpected checkout error. Please try again.');
    } finally {
      setBusyPlanId(null);
    }
  }

  async function downloadInvoice(sub: SubscriptionItem) {
    const res = await authFetch(`/api/subscriptions/${sub.id}/invoice.pdf`);
    if (!res.ok) {
      setErrorMsg('Could not download invoice.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sub.invoiceNumber || `SB-${sub.id}`}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function cancelSubscription(subId: number) {
    const res = await authFetch(`/api/subscriptions/${subId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Cancelled via student dashboard' }),
    });
    if (res.ok) {
      setNotice('Subscription cancelled. Past invoices remain downloadable.');
      await loadAccountData();
    }
  }

  async function requestRefund(subId: number) {
    const reason = (refundDrafts[subId] || '').trim();
    if (reason.length < 5) {
      setErrorMsg('Please enter a short reason for your refund request.');
      return;
    }
    const res = await authFetch(`/api/subscriptions/${subId}/refund-request`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice('Refund request submitted for admin review.');
      setRefundDrafts((p) => ({ ...p, [subId]: '' }));
      await loadAccountData();
    } else {
      setErrorMsg(data.error || 'Could not submit refund request.');
    }
  }

  async function createApplication(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    const res = await authFetch('/api/assistance/applications', {
      method: 'POST',
      body: JSON.stringify({
        categoryId: selCatId,
        cycleLabel,
        studentConsentGiven: consentChecked,
        applicantSummary: {
          fullName: appName,
          dob: appDob,
          state: appState,
          district: appDistrict,
          educationSummary: appEdu,
          tradePreference: appTradePref.trim(),
          contactEmail: appEmail,
          contactPhone: appPhone,
        },
        studentNotes: appNotes,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice('Form filling request submitted! Please upload your required documents below.');
      setAppTradePref('');
      setAppNotes('');
      setConsentChecked(false);
      await loadAccountData();
    } else {
      setErrorMsg(data.error || 'Could not create assistance request.');
    }
  }

  async function studentAction(appId: number, payload: Record<string, unknown>, okMsg: string) {
    setErrorMsg(null);
    setNotice(null);
    const res = await authFetch(`/api/assistance/applications/${appId}/student-action`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice(okMsg);
      await loadAccountData();
    } else {
      setErrorMsg(data.error || 'Could not update application.');
    }
  }

  async function submitDocumentUpdate(appId: number, docId: number) {
    setErrorMsg(null);
    setNotice(null);
    const form = new FormData();
    form.append('status', 'submitted_for_review');
    if (docNotes[docId]) form.append('studentNote', docNotes[docId]);
    if (docFiles[docId]) form.append('file', docFiles[docId]!);

    const res = await authFetch(`/api/assistance/applications/${appId}/documents/${docId}`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (res.ok) {
      setNotice('Document marked submitted for executive review.');
      setDocFiles((p) => ({ ...p, [docId]: null }));
      await loadAccountData();
    } else {
      setErrorMsg(data.error || 'Document update failed.');
    }
  }

  async function downloadPrivateDoc(docId: number, fileName: string) {
    const res = await authFetch(`/api/assistance/documents/${docId}/file`);
    if (!res.ok) {
      setErrorMsg('Private document file could not be downloaded.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadCallLetter(appId: number, fileName?: string | null) {
    setErrorMsg(null);
    const res = await authFetch(`/api/assistance/applications/${appId}/call-letter/file`);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Could not download call letter.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'call-letter.pdf';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function acknowledgeAlert(alertId: number) {
    if (!user) {
      onSignIn();
      return;
    }
    const res = await authFetch(`/api/assistance/admit-alerts/${alertId}/acknowledge`, { method: 'POST' });
    if (res.ok) {
      setAckIds((prev) => Array.from(new Set([...prev, alertId])));
    }
  }

  const tabs: Array<{ id: AssistTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'categories', label: 'All Categories' },
    { id: 'centre', label: 'Application Centre' },
    { id: 'updates', label: 'Live Updates' },
    { id: 'admit', label: 'Admit Card & Call Letter' },
    { id: 'plans', label: 'Subscription Plans' },
  ];

  const selectedCategory = categories.find((c) => c.id === selCatId);

  return (
    <div className="bg-[#F6F4EE]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#18251E] text-[#F3F0E8]">
        <img
          src="/src/assets/images/hero_welcome_battalion_1798021165584.jpg"
          alt="Indian Army aspirants preparing with discipline"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171C19]/95 via-[#1F3327]/85 to-[#18251E]/65" />
        <div className="relative mx-auto max-w-6xl px-6 py-16">
          <p className="text-xs font-mono tracking-widest text-[#D6C7A5]">
            YOU FOCUS ON YOUR PREPARATION. WE HELP YOU MANAGE YOUR RECRUITMENT JOURNEY.
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight text-[#FAF8F2] md:text-5xl">
            Your Army Recruitment Journey, Made Easier.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#DDDAD0] md:text-base">
            From application guidance to call letter updates, Sangharsh Battalion helps you stay informed, organized, and prepared at every stage.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setTab(hasPremiumAccess ? 'centre' : 'plans')}
              className="inline-flex items-center gap-2 bg-[#B69A61] px-5 py-2.5 text-sm font-semibold text-[#171C19] hover:bg-[#C9AD72] whitespace-nowrap shrink-0"
            >
              {hasPremiumAccess ? 'Open Application Centre' : 'View Subscription Plans'}
              <ArrowRight className="sb-icon h-5 w-5 text-[#171C19]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setTab('updates')}
              className="border border-[#F3F0E8]/35 px-4 py-2.5 text-sm font-medium text-[#FAF8F2] hover:border-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              Live Recruitment Updates
            </button>
          </div>
          <p className="mt-5 text-[11px] text-[#B8C0B4]">
            Independent recruitment guidance service — not an official Indian Army, Ministry of Defence, or government recruitment authority.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Sub-navigation tabs */}
        <div className="mb-8 flex flex-wrap gap-1.5 border-b border-[#DDD8CB] pb-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id ? 'bg-[#2A3B24] text-[#F6F4EE]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && <div className="mb-6 border border-[#2A3B24]/30 bg-[#EEF2EA] px-4 py-3 text-sm text-[#2A3B24]">{notice}</div>}
        {errorMsg && <div className="mb-6 border border-[#B94B45]/40 bg-[#FBF2F2] px-4 py-3 text-sm text-[#7A2323]">{errorMsg}</div>}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-10">
            <div>
              <p className="text-xs font-mono tracking-wider text-[#7C6A34]">13 Structured Guidance Services</p>
              <h2 className="mt-1 font-display text-2xl font-medium text-[#1A1C16]">What Recruitment Assistance Covers</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {THIRTEEN_SERVICES.map((svc, idx) => (
                  <div key={svc} className="border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                    <p className="font-mono text-xs tabular-nums text-[#7C6A34]">{String(idx + 1).padStart(2, '0')}</p>
                    <p className="mt-1 text-sm font-medium text-[#1A1C16]">{svc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#DDD8CB] bg-[#EFECE3] p-6">
              <div className="flex items-start gap-3">
                <ShieldAlert className="sb-icon mt-0.5 h-6 w-6 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-medium text-[#1A1C16]">Student Safety &amp; Portal Privacy Charter</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4E5147]">
                    Sangharsh Battalion never requests or stores recruitment portal passwords, OTPs, login credentials, or banking PINs. We never automate restricted government portals or submit applications without your explicit review and personal consent.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === 'categories' && (
          <div className="space-y-5">
            <p className="text-sm text-[#54574D]">
              Showing {categories.length} recruitment categories managed directly from the Admin Console. Always verify final dates and fees on the linked official portal.
            </p>
            <div className="grid gap-5 md:grid-cols-2">
              {categories.map((cat) => (
                <article key={cat.id} className="sb-card flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs text-[#7C6A34]">{cat.shortLabel}</span>
                      <span className="font-mono text-[11px] text-[#6B6D61]">
                        {cat.isVerified ? 'Verified' : 'Verify officially'} · {cat.lastVerifiedDate}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-medium text-[#1A1C16]">{cat.name}</h3>
                    <p className="mt-1 text-xs font-medium text-[#4E5147]">{cat.officialNotificationTitle}</p>
                    <dl className="mt-4 space-y-2 border-t border-[#ECE8DE] pt-3 text-xs leading-relaxed text-[#45483F]">
                      <div><dt className="font-mono text-[#6B6D61]">Eligibility</dt><dd>{cat.eligibilityCriteria}</dd></div>
                      <div><dt className="font-mono text-[#6B6D61]">Dates</dt><dd>{cat.applicableDatesLabel}</dd></div>
                      <div><dt className="font-mono text-[#6B6D61]">Fee Info</dt><dd>{cat.applicationFeeInfo}</dd></div>
                      <div><dt className="font-mono text-[#6B6D61]">Stages</dt><dd>{cat.stageInfo}</dd></div>
                    </dl>
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#ECE8DE] pt-4">
                    <a
                      href={cat.officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2A3B24] underline-offset-4 hover:underline"
                    >
                      Official Portal
                      <ExternalLink className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSelCatId(cat.id);
                        setTab('centre');
                      }}
                      className="ml-auto bg-[#2A3B24] px-3.5 py-1.5 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0"
                    >
                      Request Assistance
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* APPLICATION ASSISTANCE CENTRE TAB */}
        {tab === 'centre' && (
          <div className="space-y-8">
            {/* 12-Step Workflow Strip */}
            <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
              <p className="text-xs font-mono tracking-wider text-[#7C6A34]">12-Step Guided Workflow</p>
              <div className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {TWELVE_STEPS.map((st, idx) => (
                  <div key={st} className="flex items-start gap-2 text-xs text-[#3F4239]">
                    <span className="font-mono tabular-nums text-[#7C6A34]">{String(idx + 1).padStart(2, '0')}</span>
                    <span>{st}</span>
                  </div>
                ))}
              </div>
            </section>

            {!user ? (
              <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-10 text-center">
                <Lock className="sb-icon mx-auto h-8 w-8 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <h2 className="mt-3 font-display text-2xl font-medium">Sign in to open the Application Assistance Centre</h2>
                <p className="mt-2 text-sm text-[#54574D]">Track your applications, document reviews, and assigned executive guidance securely.</p>
                <button type="button" onClick={onSignIn} className="mt-5 bg-[#2A3B24] px-5 py-2.5 text-xs font-medium text-[#F6F4EE]">
                  Sign In with Google
                </button>
              </div>
            ) : !hasPremiumAccess ? (
              <div className="border border-[#B69A61]/50 bg-[#FFFFFF] p-8">
                <h2 className="font-display text-2xl font-medium text-[#1A1C16]">Active Subscription Required for Form-Filling Assistance</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#54574D]">
                  Public recruitment info, eligibility checks, updates, and general document checklists remain free for everyone. Upgrade to the Recruitment Assist or Complete Support plan to submit guided application requests and receive assigned executive verification.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={() => setTab('plans')} className="bg-[#2A3B24] px-5 py-2.5 text-xs font-medium text-[#F6F4EE]">
                    Compare Subscription Plans
                  </button>
                  <button type="button" onClick={() => onNavigate('eligibility')} className="border border-[#2A3B24] px-4 py-2.5 text-xs font-medium text-[#2A3B24]">
                    Run Free Eligibility Pre-Check
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Request Form */}
                <form onSubmit={createApplication} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE8DE] pb-3">
                    <div>
                      <h2 className="font-display text-xl font-medium text-[#1A1C16]">Form Filling Service — Select Trade &amp; Submit Documents</h2>
                      <p className="mt-1 text-xs text-[#54574D]">
                        Tell us which trade you want to apply for and upload your required documents below. Available exclusively for active premium subscribers.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#2A3B24]">
                      {user.role === 'admin'
                        ? 'Admin access'
                        : `${activeSub?.planName} · ${applications.filter((a) => a.assistanceStatus !== 'closed_withdrawn').length} / ${activeSub?.applicationLimit ?? 0} used`}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-[#7A2323]">
                    Security notice: Never enter portal passwords, OTPs, banking details, or login PINs anywhere in this form.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Recruitment Category</span>
                      <select value={selCatId} onChange={(e) => setSelCatId(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm">
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Recruitment Cycle</span>
                      <input required value={cycleLabel} onChange={(e) => setCycleLabel(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Applicant Full Name</span>
                      <input required value={appName} onChange={(e) => setAppName(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Date of Birth</span>
                      <input type="date" value={appDob} onChange={(e) => setAppDob(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">State</span>
                      <input value={appState} onChange={(e) => setAppState(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">District / City</span>
                      <input value={appDistrict} onChange={(e) => setAppDistrict(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Education Summary</span>
                      <input value={appEdu} onChange={(e) => setAppEdu(e.target.value)} placeholder="e.g. 12th PCM — 68%" className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Trade Preference (Exact Trade to Apply)</span>
                      <input value={appTradePref} onChange={(e) => setAppTradePref(e.target.value)} placeholder="e.g. Agniveer GD / Steward / Chef" className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Contact Email</span>
                      <input type="email" value={appEmail} onChange={(e) => setAppEmail(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs">
                      <span className="text-[#5C5E53]">Contact Phone</span>
                      <input value={appPhone} onChange={(e) => setAppPhone(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </label>
                  </div>
                  <label className="mt-3 block text-xs">
                    <span className="text-[#5C5E53]">Additional Questions / Guidance Notes (no passwords or OTPs)</span>
                    <textarea rows={2} value={appNotes} onChange={(e) => setAppNotes(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                  </label>
                  {selectedCategory && (
                    <p className="mt-2 text-xs text-[#6B6D61]">
                      Notification: {selectedCategory.officialNotificationTitle} · Official portal: {selectedCategory.officialPortalUrl}
                    </p>
                  )}
                  <label className="mt-4 flex items-start gap-2.5 text-xs text-[#3F4239]">
                    <input type="checkbox" required checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} className="mt-0.5" />
                    <span>
                      I consent to sharing this non-credential summary for application guidance, understand Sangharsh Battalion is independent, and confirm I will personally review and submit my final application on the official portal.
                    </span>
                  </label>
                  <button type="submit" className="mt-5 bg-[#2A3B24] px-5 py-2.5 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]">
                    Submit Application Assistance Request
                  </button>
                </form>

                {/* Active Applications Tracker */}
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-medium text-[#1A1C16]">My Recruitment Applications ({applications.length})</h2>
                  {applications.length === 0 ? (
                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-sm text-[#6B6D61]">
                      No application requests submitted yet. Use the form above to start your first guided application.
                    </div>
                  ) : (
                    applications.map((app) => (
                      <article key={app.id} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE8DE] pb-4">
                          <div>
                            <p className="font-mono text-xs text-[#7C6A34]">
                              {app.cycleLabel} · Requested {new Date(app.createdAt).toLocaleDateString('en-IN')}
                            </p>
                            <h3 className="mt-1 font-display text-xl font-medium text-[#1A1C16]">{app.categoryName}</h3>
                            <p className="mt-1 text-xs text-[#54574D]">
                              Assigned Executive: {app.executiveName || 'Pending assignment'}
                              {app.applicationRefNumber ? ` · Official Ref: ${app.applicationRefNumber}` : ''}
                            </p>
                          </div>
                          <div className="text-right text-xs">
                            <p className="font-mono text-[#2A3B24]">Assistance: {formatStatus(app.assistanceStatus)}</p>
                            <p className="mt-0.5 font-mono text-[#6B6D61]">
                              Official Portal: {formatStatus(app.officialPortalStatus)}
                              {app.submissionConfirmed ? ' (Confirmed)' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-4 text-xs sm:grid-cols-3">
                          <div><p className="font-mono text-[#6B6D61]">Next Action</p><p className="mt-0.5 text-[#1A1C16]">{app.nextAction}</p></div>
                          <div><p className="font-mono text-[#6B6D61]">Admit Card / Call Letter</p><p className="mt-0.5 text-[#1A1C16]">{formatStatus(app.admitCardStatus)} · {formatStatus(app.callLetterStatus)}</p></div>
                          <div><p className="font-mono text-[#6B6D61]">Last Updated</p><p className="mt-0.5 font-mono tabular-nums text-[#1A1C16]">{new Date(app.updatedAt).toLocaleDateString('en-IN')}</p></div>
                        </div>

                        {app.applicantSummary?.tradePreference && (
                          <div className="border border-[#DDD8CB] bg-[#FAF9F5] px-4 py-2 text-xs text-[#3F4239]">
                            <strong>Selected Trade:</strong> {app.applicantSummary.tradePreference}
                          </div>
                        )}

                        {app.hasCallLetterFile && (
                          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#B69A61] bg-[#FAF6EC] px-4 py-3 text-xs">
                            <div>
                              <p className="font-mono text-[10px] tracking-[0.12em] text-[#7C6A34]">PREMIUM CALL LETTER READY</p>
                              <p className="mt-0.5 font-medium text-[#171C19]">{app.callLetterFileName || 'Call Letter'}</p>
                              {app.callLetterNote && <p className="mt-0.5 text-[#54574D]">{app.callLetterNote}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={() => void downloadCallLetter(app.id, app.callLetterFileName)}
                              className="inline-flex items-center gap-1.5 bg-[#18251E] px-4 py-2 text-xs font-semibold text-[#F3F0E8] hover:bg-[#2A3B24]"
                            >
                              <Download className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              Download Call Letter
                            </button>
                          </div>
                        )}

                        {app.correctionNote && (
                          <div className="border border-[#C69A45]/40 bg-[#FBF6E8] px-4 py-2.5 text-xs text-[#6A4F16]">
                            <strong>Correction requested:</strong> {app.correctionNote}
                          </div>
                        )}

                        {/* Student approval & official submission confirmation actions */}
                        <div className="flex flex-wrap items-center gap-3 border-t border-[#ECE8DE] pt-4">
                          {!app.studentApprovalAt && app.assistanceStatus !== 'closed_withdrawn' && (
                            <button
                              type="button"
                              onClick={() => void studentAction(app.id, { action: 'approve' }, 'Draft approved! Proceed to submit personally on the official portal.')}
                              className="inline-flex items-center gap-1.5 border border-[#2A3B24] px-3.5 py-1.5 text-xs font-medium text-[#2A3B24] hover:bg-[#EEF2EA]"
                            >
                              <Check className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              Approve Details Before Official Submit
                            </button>
                          )}
                          {!app.submissionConfirmed && app.assistanceStatus !== 'closed_withdrawn' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={refDrafts[app.id] || ''}
                                onChange={(e) => setRefDrafts((p) => ({ ...p, [app.id]: e.target.value }))}
                                placeholder="Official Ref / Roll No."
                                className="w-44 border border-[#D3CDBD] px-2.5 py-1.5 text-xs font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => void studentAction(app.id, { action: 'confirm_submission', applicationRefNumber: refDrafts[app.id] }, 'Official submission reference recorded!')}
                                className="bg-[#2A3B24] px-3.5 py-1.5 text-xs font-medium text-[#F6F4EE]"
                              >
                                Confirm Official Submission
                              </button>
                            </div>
                          )}
                          <a
                            href={app.officialPortalUrl || 'https://joinindianarmy.nic.in'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#2A3B24] hover:underline"
                          >
                            Open Official Portal
                            <ExternalLink className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          </a>
                        </div>

                        {/* Document Checklist & Verification */}
                        {app.documents && app.documents.length > 0 && (
                          <div className="border-t border-[#ECE8DE] pt-4">
                            <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#5C5E53]">
                              <ClipboardCheck className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              Document Preparation &amp; Verification
                            </h4>
                            <div className="mt-3 divide-y divide-[#F0ECE2]">
                              {app.documents.map((doc) => (
                                <div key={doc.id} className="flex flex-col justify-between gap-3 py-3 lg:flex-row lg:items-center">
                                  <div>
                                    <p className="text-sm font-medium text-[#1A1C16]">
                                      {doc.docTitle} {doc.isMandatory ? '' : <span className="text-xs font-normal text-[#6B6D61]">(optional)</span>}
                                    </p>
                                    <p className="text-[11px] text-[#6B6D61]">{doc.formatGuidance} · {doc.sizeGuidance}</p>
                                    <p className="mt-0.5 font-mono text-[11px] text-[#7C6A34]">
                                      Status: {formatStatus(doc.status)}
                                      {doc.reviewerNote ? ` · Note: ${doc.reviewerNote}` : ''}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {doc.hasFile && (
                                      <button
                                        type="button"
                                        onClick={() => void downloadPrivateDoc(doc.id, doc.privateFileName || 'doc.pdf')}
                                        className="inline-flex items-center gap-1 border border-[#D3CDBD] px-2.5 py-1 text-[11px] text-[#2A3B24]"
                                      >
                                        <Download className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                                        Private File
                                      </button>
                                    )}
                                    <input
                                      type="text"
                                      placeholder="Checklist note"
                                      value={docNotes[doc.id] || ''}
                                      onChange={(e) => setDocNotes((p) => ({ ...p, [doc.id]: e.target.value }))}
                                      className="w-36 border border-[#D3CDBD] px-2 py-1 text-xs"
                                    />
                                    <label className="inline-flex cursor-pointer items-center gap-1 border border-[#D3CDBD] px-2.5 py-1 text-[11px] text-[#45483F] hover:border-[#2A3B24]">
                                      <Upload className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                                      {docFiles[doc.id]?.name ? 'Selected' : 'Optional File'}
                                      <input
                                        type="file"
                                        accept=".pdf,image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) => setDocFiles((p) => ({ ...p, [doc.id]: e.target.files?.[0] ?? null }))}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => void submitDocumentUpdate(app.id, doc.id)}
                                      className="bg-[#2A3B24] px-3 py-1 text-[11px] font-medium text-[#F6F4EE]"
                                    >
                                      Submit for Review
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Application Event Timeline */}
                        {app.events && app.events.length > 0 && (
                          <div className="border-t border-[#ECE8DE] pt-4">
                            <h4 className="text-xs font-mono uppercase tracking-wider text-[#5C5E53]">Assistance Timeline</h4>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#54574D]">
                              {app.events.slice(0, 6).map((ev) => (
                                <li key={ev.id}>
                                  <span className="font-mono text-[#7C6A34]">{new Date(ev.createdAt).toLocaleDateString('en-IN')}</span>
                                  {' · '}
                                  <span className="font-medium text-[#1A1C16]">{ev.title}</span>
                                  {ev.detail ? ` — ${ev.detail}` : ''}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* LIVE RECRUITMENT UPDATES TAB */}
        {tab === 'updates' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#1A1C16]">Live Recruitment Updates</h2>
                <p className="text-xs text-[#54574D]">Verified announcements sourced from official government portals and published by administrators.</p>
              </div>
              <select value={updateFilter} onChange={(e) => setUpdateFilter(e.target.value)} className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2 text-xs">
                <option value="all">All Update Types</option>
                <option value="notification">Notifications</option>
                <option value="form_open">Form Opening</option>
                <option value="form_close">Form Closing</option>
                <option value="admit_card">Admit Cards</option>
                <option value="exam">Examinations</option>
                <option value="physical_test">Physical Tests</option>
                <option value="call_letter">Call Letters</option>
                <option value="result">Results / Merit Lists</option>
              </select>
            </div>
            <div className="divide-y divide-[#DDD8CB] border border-[#DDD8CB] bg-[#FFFFFF]">
              {filteredUpdates.length === 0 ? (
                <p className="p-6 text-sm text-[#6B6D61]">No announcements match this filter yet.</p>
              ) : (
                filteredUpdates.map((u) => (
                  <article key={u.id} className="p-5">
                    <p className="font-mono text-xs text-[#7C6A34]">
                      {formatStatus(u.updateType)} · {u.cycleLabel} · {u.isVerified ? 'Verified Source' : 'Unverified'} · Published {u.publishedDate}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-medium text-[#1A1C16]">{u.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4E5147]">{u.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C5E53]">
                      <span>Source: {u.sourceName}</span>
                      <span>Last Verified: {u.lastVerifiedDate}</span>
                      {u.applicableDates && <span>Dates: {u.applicableDates}</span>}
                      <a href={u.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[#2A3B24] hover:underline">
                        Open Official Source
                        <ExternalLink className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        )}

        {/* ADMIT CARD & CALL LETTER CENTRE TAB — PREMIUM SUBSCRIBERS ONLY */}
        {tab === 'admit' && (
          <div className="space-y-6">
            {!user ? (
              <div className="border border-[#B69A61]/55 bg-[#FFFFFF] p-10 text-center">
                <Lock className="sb-icon mx-auto h-9 w-9 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <p className="mt-3 font-mono text-[11px] tracking-[0.14em] text-[#7C6A34]">PREMIUM SUBSCRIBERS ONLY</p>
                <h2 className="mt-1 font-display text-2xl font-medium text-[#1A1C16]">
                  Subscription Required for Call Letters &amp; Admit Cards
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#54574D]">
                  Call letters provided by Sangharsh Battalion, admit card guidance, and form-filling assistance are reserved exclusively for active premium subscribers.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={onSignIn} className="bg-[#18251E] px-5 py-2.5 text-xs font-semibold text-[#F3F0E8]">
                    Sign In with Google
                  </button>
                  <button type="button" onClick={() => setTab('plans')} className="border border-[#B69A61] px-5 py-2.5 text-xs font-semibold text-[#171C19] hover:bg-[#FAF6EC]">
                    View Subscription Plans
                  </button>
                </div>
              </div>
            ) : !hasPremiumAccess ? (
              <div className="border border-[#B69A61]/60 bg-[#FFFFFF] p-9">
                <div className="flex items-start gap-4">
                  <Lock className="mt-1 h-8 w-8 shrink-0 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  <div>
                    <p className="font-mono text-[11px] tracking-[0.14em] text-[#7C6A34]">PREMIUM FEATURE LOCKED</p>
                    <h2 className="mt-1 font-display text-2xl font-medium text-[#1A1C16]">
                      Active Subscription Required for Call Letter &amp; Form Filling Service
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#54574D]">
                      Call letters uploaded for you, admit card alerts, trade selection form-filling, and document submission are available exclusively to active premium subscribers. Activate a plan to unlock your Call Letter &amp; Form Filling access.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button type="button" onClick={() => setTab('plans')} className="bg-[#B69A61] px-5 py-2.5 text-xs font-semibold text-[#171C19] hover:bg-[#D6C7A5]">
                        Activate Subscription Plan
                      </button>
                      <button type="button" onClick={() => setTab('centre')} className="border border-[#18251E] px-4 py-2.5 text-xs font-medium text-[#18251E]">
                        See Form Filling Workflow
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Subscriber's personally uploaded Call Letters */}
                {applications.some((a) => a.hasCallLetterFile) && (
                  <div className="space-y-4">
                    <h3 className="font-display text-xl font-medium text-[#171C19]">Your Provided Call Letters</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      {applications
                        .filter((a) => a.hasCallLetterFile)
                        .map((a) => (
                          <article key={a.id} className="sb-card flex flex-col justify-between border border-[#B69A61] bg-[#FAF6EC] p-6">
                            <div>
                              <p className="font-mono text-[10px] tracking-[0.14em] text-[#7C6A34]">
                                {a.categoryName} · {a.cycleLabel}
                              </p>
                              <h4 className="mt-1 font-display text-lg font-medium text-[#171C19]">
                                {a.callLetterFileName || 'Call Letter Document'}
                              </h4>
                              {a.applicantSummary?.tradePreference && (
                                <p className="mt-1 text-xs text-[#3F4239]">Trade: {a.applicantSummary.tradePreference}</p>
                              )}
                              {a.callLetterNote && (
                                <p className="mt-2 text-xs leading-relaxed text-[#4E5147]">{a.callLetterNote}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void downloadCallLetter(a.id, a.callLetterFileName)}
                              className="mt-4 inline-flex w-fit items-center gap-2 bg-[#18251E] px-4 py-2 text-xs font-semibold text-[#F3F0E8] hover:bg-[#2A3B24]"
                            >
                              <Download className="h-4 w-4 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              Download Call Letter
                            </button>
                          </article>
                        ))}
                    </div>
                  </div>
                )}

                <div className="border border-[#DDD8CB] bg-[#EFECE3] p-5 text-xs leading-relaxed text-[#45483F]">
                  Active premium access verified. Below are your subscriber-only Call Letter &amp; Admit Card alerts and guidance.
                </div>

                {premiumAdmitAlerts.length === 0 ? (
                  <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-8 text-center text-sm text-[#6B6D61]">
                    No call letter notices published yet. Whenever a call letter is uploaded for your application, it will appear right here.
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2">
                    {premiumAdmitAlerts.map((alert) => {
                      const isAck = ackIds.includes(alert.id);
                      return (
                        <article key={alert.id} className="sb-card flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                          <div>
                            <p className="font-mono text-xs text-[#7C6A34]">
                              {formatStatus(alert.alertKind)} · {alert.cycleLabel} · Verified {alert.lastVerifiedDate}
                            </p>
                            <h3 className="mt-1 font-display text-xl font-medium text-[#1A1C16]">{alert.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{alert.instructions}</p>
                            {alert.requiredDocs.length > 0 && (
                              <div className="mt-4">
                                <p className="font-mono text-[11px] uppercase text-[#5C5E53]">Carry / Prepare</p>
                                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-[#45483F]">
                                  {alert.requiredDocs.map((d) => <li key={d}>{d}</li>)}
                                </ul>
                              </div>
                            )}
                            {alert.examReportingInfo && (
                              <p className="mt-3 text-xs text-[#54574D]">{alert.examReportingInfo}</p>
                            )}
                          </div>
                          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#ECE8DE] pt-4">
                            <a
                              href={alert.officialDownloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE]"
                            >
                              Official Download Portal
                              <ExternalLink className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() => void acknowledgeAlert(alert.id)}
                              disabled={isAck}
                              className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3.5 py-2 text-xs font-medium text-[#2A3B24] disabled:opacity-60"
                            >
                              <CheckCircle2 className={`sb-icon h-4 w-4 ${isAck ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                              {isAck ? 'Acknowledged' : 'Acknowledge Guidance'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SUBSCRIPTION PLANS & BILLING TAB */}
        {tab === 'plans' && (
          <div className="space-y-10">
            {!serverPaymentsConfigured && (
              <div className="border border-[#C69A45]/40 bg-[#FBF6E8] px-4 py-3 text-xs text-[#6A4F16]">
                Online payment gateway (Razorpay) keys are not yet configured in environment secrets. Admins can configure <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>, and <code>RAZORPAY_WEBHOOK_SECRET</code> for live checkout, or assign authorized complimentary subscriptions with audit logs inside the Admin Console.
              </div>
            )}

            <label className="flex items-start gap-2.5 border border-[#DDD8CB] bg-[#FFFFFF] p-4 text-xs text-[#3F4239]">
              <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5" />
              <span>
                I have read the plan benefits, renewal rules, cancellation policy, and refund terms. I understand Sangharsh Battalion is an independent guidance service and does not charge government portal fees.
              </span>
            </label>

            <div className="grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => {
                const isCurrent = activeSub?.planId === plan.id;
                return (
                  <article
                    key={plan.id}
                    className={`flex flex-col justify-between border bg-[#FFFFFF] p-6 ${
                      plan.isFeatured ? 'border-[#2A3B24]' : 'border-[#DDD8CB]'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-xs text-[#7C6A34]">
                        {plan.isFeatured ? 'Recommended' : 'Configurable Plan'} · {plan.validityDays} Days
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-medium text-[#1A1C16]">{plan.name}</h3>
                      <p className="mt-2 font-mono text-3xl tabular-nums text-[#1A1C16]">
                        {plan.priceInr === 0 ? 'Free' : `₹${plan.priceInr}`}
                      </p>
                      <p className="mt-2 text-xs text-[#54574D]">{plan.tagline}</p>
                      <p className="mt-3 border-t border-[#ECE8DE] pt-3 font-mono text-[11px] text-[#2A3B24]">
                        {plan.supportLimitLabel}
                      </p>
                      <ul className="mt-3 space-y-2 text-xs text-[#3F4239]">
                        {plan.benefits.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <Check className="sb-icon mt-0.5 h-4 w-4 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-4 text-[11px] leading-relaxed text-[#6B6D61]">{plan.refundPolicy}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyPlanId === plan.id || isCurrent}
                      onClick={() => void handleSubscribe(plan)}
                      className={`mt-6 w-full py-2.5 text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[#EEF2EA] text-[#2A3B24]'
                          : plan.priceInr === 0
                            ? 'border border-[#2A3B24] text-[#2A3B24]'
                            : 'bg-[#2A3B24] text-[#F6F4EE] hover:bg-[#1E2B1A]'
                      }`}
                    >
                      {isCurrent
                        ? 'Current Active Plan'
                        : plan.priceInr === 0
                          ? 'Included With Account'
                          : busyPlanId === plan.id
                            ? 'Preparing Checkout...'
                            : `Subscribe — ₹${plan.priceInr}`}
                    </button>
                  </article>
                );
              })}
            </div>

            {user && subscriptions.length > 0 && (
              <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-medium text-[#1A1C16]">
                  <FileText className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  My Subscription &amp; Payment History
                </h3>
                <div className="mt-4 divide-y divide-[#ECE8DE]">
                  {subscriptions.map((sub) => (
                    <div key={sub.id} className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center">
                      <div className="text-xs">
                        <p className="font-medium text-[#1A1C16]">
                          {sub.planName} · {sub.invoiceNumber || `#${sub.id}`}
                        </p>
                        <p className="mt-0.5 font-mono text-[#6B6D61]">
                          Status: {formatStatus(sub.status)} · ₹{sub.amountInr} · Refund: {formatStatus(sub.refundStatus)}
                          {sub.expiresAt ? ` · Expires ${new Date(sub.expiresAt).toLocaleDateString('en-IN')}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void downloadInvoice(sub)}
                          className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-1.5 text-xs text-[#2A3B24]"
                        >
                          <Download className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                          Invoice PDF
                        </button>
                        {sub.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => void cancelSubscription(sub.id)}
                            className="border border-[#D3CDBD] px-3 py-1.5 text-xs text-[#7A2323]"
                          >
                            Cancel
                          </button>
                        )}
                        {sub.amountInr > 0 && sub.refundStatus === 'none' && (
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              placeholder="Refund reason"
                              value={refundDrafts[sub.id] || ''}
                              onChange={(e) => setRefundDrafts((p) => ({ ...p, [sub.id]: e.target.value }))}
                              className="w-32 border border-[#D3CDBD] px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => void requestRefund(sub.id)}
                              className="border border-[#2A3B24] px-2.5 py-1 text-xs text-[#2A3B24]"
                            >
                              Request Refund
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

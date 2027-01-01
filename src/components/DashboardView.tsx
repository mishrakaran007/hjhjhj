import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Bookmark as BookmarkIcon,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  History,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Phone,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type {
  ActivityHistoryItem,
  AppRoute,
  Bookmark,
  DailyTargets,
  ExamDateItem,
  ExecutiveItem,
  MembershipRecord,
  NotificationItem,
  PdfLogItem,
  RecruitmentApplicationItem,
  RecruitmentTrack,
  SubscriptionItem,
  SupportTicketItem,
  UserProfile,
} from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface DashboardViewProps {
  user: UserProfile;
  targets: DailyTargets;
  tracks: RecruitmentTrack[];
  bookmarks: Bookmark[];
  recentPdfLogs: PdfLogItem[];
  activityHistory: ActivityHistoryItem[];
  membership: MembershipRecord | null;
  assignedExecutive: ExecutiveItem | null;
  notifications: NotificationItem[];
  examDates: ExamDateItem[];
  onNavigate: (route: AppRoute, options?: { trackSlug?: string; section?: string }) => void;
  onProfileUpdated: (user: UserProfile) => void;
  onRefreshMe: () => void;
  onSignOut: () => void;
}

function safeWhatsappDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function safeTelHref(raw: string): string {
  return `tel:${raw.replace(/[^+\d]/g, '')}`;
}

function daysFromToday(isoDate: string): number | null {
  const target = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((target.getTime() - todayUtc) / 86400000);
}

export function DashboardView({
  user,
  targets,
  tracks,
  bookmarks,
  recentPdfLogs,
  activityHistory,
  membership,
  assignedExecutive,
  notifications,
  examDates,
  onNavigate,
  onProfileUpdated,
  onRefreshMe,
  onSignOut,
}: DashboardViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [stateName, setStateName] = useState(user.state || '');
  const [city, setCity] = useState(user.city || '');
  const [trackSlug, setTrackSlug] = useState(user.selectedTrackSlug);
  const [dailyMins, setDailyMins] = useState(targets.plannedStudyMinutes);
  const [targetExamDate, setTargetExamDate] = useState(user.targetExamDate || '');
  const [notice, setNotice] = useState<string | null>(null);

  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [supportSubj, setSupportSubj] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [supportNotice, setSupportNotice] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const [activeSub, setActiveSub] = useState<SubscriptionItem | null>(null);
  const [recApps, setRecApps] = useState<RecruitmentApplicationItem[]>([]);
  const [isExecutive, setIsExecutive] = useState(false);

  const activeTrack = tracks.find((t) => t.slug === user.selectedTrackSlug);

  const loadTickets = useCallback(async () => {
    const [tRes, aRes] = await Promise.all([
      authFetch('/api/support/mine'),
      authFetch('/api/assistance/me'),
    ]);
    if (tRes.ok) {
      const data = await tRes.json();
      setTickets(data.requests || []);
    }
    if (aRes.ok) {
      const adata = await aRes.json();
      setActiveSub(adata.activeSubscription ?? null);
      setRecApps(adata.applications ?? []);
      setIsExecutive(Boolean(adata.isExecutive));
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const visibleNotifications = useMemo(
    () => (notifFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications),
    [notifications, notifFilter]
  );

  const nextExam = useMemo(() => {
    const relevant = examDates
      .filter((e) => e.trackSlug === 'all' || e.trackSlug === user.selectedTrackSlug)
      .map((e) => ({ exam: e, days: daysFromToday(e.examDate) }))
      .filter((entry): entry is { exam: ExamDateItem; days: number } => entry.days !== null && entry.days >= 0)
      .sort((a, b) => a.days - b.days);
    return relevant[0] ?? null;
  }, [examDates, user.selectedTrackSlug]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await authFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        fullName,
        state: stateName,
        city,
        selectedTrackSlug: trackSlug,
        targetExamDate,
        plannedStudyMinutes: Number(dailyMins),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onProfileUpdated(data.user);
      onRefreshMe();
      setNotice('Profile and daily targets saved.');
    } else {
      setNotice(data.error || 'Could not save profile.');
    }
  }

  async function markNotificationRead(id: number) {
    const res = await authFetch(`/api/notifications/${id}/read`, { method: 'POST' });
    if (res.ok) onRefreshMe();
  }

  async function submitSupport(e: React.FormEvent) {
    e.preventDefault();
    setSupportNotice(null);
    const res = await authFetch('/api/support', {
      method: 'POST',
      body: JSON.stringify({ subject: supportSubj, message: supportMsg }),
    });
    const data = await res.json();
    if (res.ok) {
      setSupportSubj('');
      setSupportMsg('');
      setSupportNotice('Support request recorded in your account.');
      await loadTickets();
      onRefreshMe();
    } else {
      setSupportNotice(data.error || 'Unable to submit request.');
    }
  }

  async function submitReply(ticketId: number) {
    const message = (replyDrafts[ticketId] || '').trim();
    if (message.length < 2) return;
    const res = await authFetch(`/api/support/${ticketId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      await loadTickets();
    }
  }

  const membershipPct = membership?.progressPercent ?? 0;
  const isActiveMember = membership?.status === 'active_member';

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-[#DDD8CB] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-mono tracking-wider text-[#6B6D61]">
            Student Dashboard <span aria-hidden="true">·</span> Registered{' '}
            {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            {isActiveMember && (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-semibold text-[#2A3B24]">Active Member</span>
              </>
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#1A1C16]">
            {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-[#54574D]">
            {activeTrack?.title || user.selectedTrackSlug} · {user.email} · {user.role === 'admin' ? 'Administrator' : 'Student'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="sb-btn group inline-flex items-center gap-2 border border-[#D3CDBD] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#B69A61] whitespace-nowrap shrink-0"
          >
            <Compass className="sb-icon h-4 w-4 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            Revisit Welcome
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guides')}
            className="sb-btn group inline-flex items-center gap-2 border border-[#D3CDBD] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#B69A61] whitespace-nowrap shrink-0"
          >
            <BookOpen className="sb-icon h-4 w-4 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            Guides &amp; Checklist
          </button>
          {isExecutive && (
            <button
              type="button"
              onClick={() => onNavigate('executive')}
              className="sb-btn inline-flex items-center gap-2 border border-[#34452F] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#18251E] hover:bg-[#EEF2EA] whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Executive Desk
            </button>
          )}
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="sb-btn inline-flex items-center gap-2 bg-[#B69A61] px-3.5 py-2 text-xs font-semibold text-[#171C19] hover:bg-[#D6C7A5] whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-5 w-5 text-[#171C19]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="sb-btn group inline-flex items-center gap-2 border border-[#D3CDBD] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#5C5E53] hover:text-[#1A1C16] whitespace-nowrap shrink-0"
          >
            <LogOut className="sb-icon h-4 w-4 text-[#74836A] group-hover:text-[#171C19]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Quick Actions & Exam Countdown Row */}
      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <button type="button" onClick={() => onNavigate('progress')} className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-5 text-left hover:border-[#B69A61]">
          <TrendingUp className="sb-icon h-5 w-5 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-xs text-[#6B6D61]">My Daily Report</p>
          <p className="mt-1 font-display text-lg font-medium text-[#1A1C16]">Open Analytics</p>
        </button>
        <button type="button" onClick={() => onNavigate('tracks', { trackSlug: user.selectedTrackSlug })} className="sb-card group border border-[#DDD8CB] bg-[#FFFFFF] p-5 text-left hover:border-[#B69A61]">
          <Target className="sb-icon h-5 w-5 text-[#74836A] group-hover:text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-xs text-[#6B6D61]">Active Track</p>
          <p className="mt-1 truncate font-display text-lg font-medium text-[#1A1C16]">{activeTrack?.shortCode || 'Track'}</p>
        </button>
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
          <BookmarkIcon className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-xs text-[#6B6D61]">Saved Bookmarks</p>
          <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">{bookmarks.length}</p>
        </div>
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
          <FileText className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-xs text-[#6B6D61]">PDFs Opened</p>
          <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">{recentPdfLogs.length}</p>
        </div>
        <button type="button" onClick={() => onNavigate('guides')} className="sb-card group border border-[#DDD8CB] bg-[#EFECE3] p-5 text-left hover:border-[#B69A61]">
          <Calendar className="sb-icon h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-xs text-[#5C5E53]">Next Exam Window</p>
          {nextExam ? (
            <>
              <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">{nextExam.days}d</p>
              <p className="mt-0.5 truncate text-[11px] text-[#5C5E53]">
                {nextExam.exam.title} · {nextExam.exam.isVerified ? 'Verified' : 'Indicative'}
              </p>
            </>
          ) : (
            <p className="mt-1 font-display text-base font-medium text-[#1A1C16]">View Schedule</p>
          )}
        </button>
      </div>

      {/* Part 42: MY RECRUITMENT ASSISTANCE */}
      <section className="mb-8 border border-[#2A3B24]/30 bg-[#FFFFFF] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE8DE] pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#7C6A34]">Premium Guidance Desk</p>
            <h2 className="font-display text-xl font-medium text-[#1A1C16]">My Recruitment Assistance</h2>
          </div>
          <p className="font-mono text-xs text-[#2A3B24]">
            {activeSub
              ? `${activeSub.planName} · Valid until ${activeSub.expiresAt ? new Date(activeSub.expiresAt).toLocaleDateString('en-IN') : 'Active'}`
              : 'Basic Plan (Free Guides)'}
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="bg-[#F6F4EE] p-4">
            <p className="text-xs text-[#6B6D61]">Active Applications</p>
            <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">
              {recApps.filter((a) => a.assistanceStatus !== 'closed_withdrawn').length}
            </p>
          </div>
          <div className="bg-[#F6F4EE] p-4">
            <p className="text-xs text-[#6B6D61]">Pending Documents</p>
            <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">
              {recApps.reduce((acc, a) => acc + (a.documents || []).filter((d) => d.status === 'not_submitted' || d.status === 'correction_required').length, 0)}
            </p>
          </div>
          <div className="bg-[#F6F4EE] p-4">
            <p className="text-xs text-[#6B6D61]">Admit Card Alerts</p>
            <p className="mt-1 font-mono text-2xl tabular-nums text-[#1A1C16]">
              {recApps.filter((a) => a.admitCardStatus === 'announced' || a.assistanceStatus === 'admit_card_announced').length}
            </p>
          </div>
          <div className="bg-[#F6F4EE] p-4">
            <p className="text-xs text-[#6B6D61]">Assigned Executive</p>
            <p className="mt-1 truncate text-sm font-medium text-[#1A1C16]">
              {assignedExecutive?.name || 'Guidance Desk'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('assistance', { section: activeSub?.includesAssistance ? 'centre' : 'plans' })} className="bg-[#2A3B24] px-3.5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0">
            {activeSub?.includesAssistance ? 'Apply for Assistance' : 'Upgrade to Recruitment Assist'}
          </button>
          <button type="button" onClick={() => onNavigate('assistance', { section: 'centre' })} className="border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0">
            Request Form Filling
          </button>
          <button type="button" onClick={() => onNavigate('assistance', { section: 'centre' })} className="border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0">
            Upload Document
          </button>
          <button type="button" onClick={() => onNavigate('assistance', { section: 'centre' })} className="border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0">
            Track Application
          </button>
          <button type="button" onClick={() => onNavigate('assistance', { section: 'updates' })} className="border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0">
            Recruitment Updates
          </button>
          <button type="button" onClick={() => onNavigate('assistance', { section: 'admit' })} className="border border-[#D3CDBD] px-3 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0">
            Admit Card &amp; Call Letter
          </button>
        </div>
      </section>

      {/* Membership Progress Engine + Assigned Executive */}
      <div className="mb-8 grid gap-8 lg:grid-cols-12">
        <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE8DE] pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              <h2 className="font-display text-lg font-medium text-[#1A1C16]">Membership Progress</h2>
            </div>
            <p className="font-mono text-xs tabular-nums text-[#2A3B24]">
              {membershipPct}% Complete · {isActiveMember ? 'Active Member' : 'In Progress'}
            </p>
          </div>

          <div className="mt-4 h-2 w-full bg-[#EFECE3]">
            <div
              className="sb-progress-fill h-2 bg-[#34452F]"
              style={{ width: `${Math.min(100, Math.max(0, membershipPct))}%` }}
            />
          </div>

          {membership?.adminOverride && (
            <p className="mt-3 text-xs text-[#7C6A34]">
              Active Member status verified by administrator{membership.overrideReason ? `: ${membership.overrideReason}` : '.'}
            </p>
          )}

          {membership && membership.stageBreakdown.length > 0 ? (
            <ul className="mt-4 divide-y divide-[#ECE8DE]">
              {membership.stageBreakdown.map((stage) => (
                <li key={stage.key} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    {stage.completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4E8B61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    ) : (
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    )}
                    <div>
                      <p className={`font-medium ${stage.completed ? 'text-[#1A1C16]' : 'text-[#54574D]'}`}>
                        {stage.label}
                      </p>
                      <p className="text-xs text-[#6B6D61]">{stage.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#6B6D61] shrink-0">
                    {stage.weight}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#6B6D61]">
              Complete your profile, welcome onboarding, track selection, and initial learning steps to unlock Active Member status.
            </p>
          )}
        </section>

        <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#ECE8DE] pb-3">
            <Phone className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Assigned Guidance Executive</h2>
          </div>

          {assignedExecutive ? (
            <div className="mt-4 space-y-4">
              <div>
                <h3 className="font-display text-xl font-medium text-[#1A1C16]">{assignedExecutive.name}</h3>
                <p className="text-xs font-mono text-[#7C6A34]">{assignedExecutive.designation}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#54574D]">{assignedExecutive.specialization}</p>
              </div>
              <div className="space-y-1 border-t border-[#ECE8DE] pt-3 text-xs text-[#54574D]">
                <p>Hours: {assignedExecutive.availabilityHours}</p>
                <p className="font-mono tabular-nums">Phone: {assignedExecutive.phone}</p>
                <p className="font-mono">Email: {assignedExecutive.email}</p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={safeTelHref(assignedExecutive.phone)}
                  className="sb-btn inline-flex items-center gap-2 bg-[#18251E] px-4 py-2 text-xs font-medium text-[#F3F0E8] hover:bg-[#1F3327] whitespace-nowrap shrink-0"
                >
                  <Phone className="h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  Call Desk
                </a>
                <a
                  href={`https://wa.me/${safeWhatsappDigits(assignedExecutive.whatsapp)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sb-btn inline-flex items-center gap-2 border border-[#34452F] px-4 py-2 text-xs font-medium text-[#18251E] hover:bg-[#EEF2EA] whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
              <p className="text-[11px] leading-relaxed text-[#6B6D61]">
                Sample guidance desk numbers are configurable by the administrator in the Admin Console.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#6B6D61]">
              An academic guidance executive has not been assigned yet. Submit a support request below for direct help.
            </p>
          )}
        </section>
      </div>

      {/* Notification Center */}
      <section className="mb-8 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DE] pb-3">
          <div className="flex items-center gap-2">
            <Bell className={`h-5 w-5 ${unreadCount > 0 ? 'text-[#B69A61]' : 'text-[#74836A]'}`} strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Notifications</h2>
            <span className="font-mono text-xs tabular-nums text-[#7C6A34]">
              {unreadCount} unread
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setNotifFilter('all')}
              className={`px-3 py-1 text-xs font-medium ${notifFilter === 'all' ? 'bg-[#2A3B24] text-[#F6F4EE]' : 'bg-[#EFECE3] text-[#3F4239]'}`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setNotifFilter('unread')}
              className={`px-3 py-1 text-xs font-medium ${notifFilter === 'unread' ? 'bg-[#2A3B24] text-[#F6F4EE]' : 'bg-[#EFECE3] text-[#3F4239]'}`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>

        {visibleNotifications.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B6D61]">
            {notifFilter === 'unread' ? 'All notifications are read.' : 'No announcements published for your track yet.'}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[#ECE8DE]">
            {visibleNotifications.map((n) => (
              <li key={n.id} className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start ${n.isRead ? 'opacity-75' : ''}`}>
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#7C6A34]">
                    {n.category} · {n.priority === 'important' ? 'Important' : 'Update'} · {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                  <p className="text-sm font-medium text-[#1A1C16]">{n.title}</p>
                  <p className="text-xs leading-relaxed text-[#54574D]">{n.body}</p>
                </div>
                {!n.isRead ? (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    className="inline-flex items-center gap-1 border border-[#D3CDBD] px-3 py-1.5 text-xs font-medium text-[#2A3B24] hover:border-[#2A3B24] whitespace-nowrap shrink-0"
                  >
                    <Check className="h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    Mark Read
                  </button>
                ) : (
                  <span className="text-xs font-mono text-[#6B6D61] shrink-0">Read</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile Form */}
        <form onSubmit={saveProfile} className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#ECE8DE] pb-3">
            <User className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Profile &amp; Daily Targets</h2>
          </div>
          {notice && <p className="mt-3 text-xs text-[#2A3B24]">{notice}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Full Name</span>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Recruitment Track</span>
              <select value={trackSlug} onChange={(e) => setTrackSlug(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm">
                {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
              </select>
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">State</span>
              <input value={stateName} onChange={(e) => setStateName(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">City</span>
              <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Daily Study Target (min)</span>
              <input type="number" min={60} max={720} value={dailyMins} onChange={(e) => setDailyMins(Number(e.target.value))} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm tabular-nums" />
            </label>
            <label className="block text-xs">
              <span className="text-[#5C5E53]">Target Exam Date</span>
              <input type="date" value={targetExamDate} onChange={(e) => setTargetExamDate(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-sm" />
            </label>
          </div>
          <button type="submit" className="mt-5 bg-[#2A3B24] px-5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]">
            Save Profile Changes
          </button>
        </form>

        {/* Personal Activity Timeline */}
        <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#ECE8DE] pb-3">
            <History className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Personal Preparation History</h2>
          </div>
          {activityHistory.length === 0 ? (
            <p className="mt-4 text-sm text-[#6B6D61]">Your study sessions, downloads, onboarding steps, and completed lessons will appear here chronologically.</p>
          ) : (
            <ul className="mt-3 max-h-[300px] divide-y divide-[#ECE8DE] overflow-y-auto">
              {activityHistory.map((item) => (
                <li key={item.id} className="py-3">
                  <p className="text-xs font-mono text-[#7C6A34]">
                    {item.eventType.replace(/_/g, ' ')} · {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#1A1C16]">{item.title}</p>
                  {item.detail && <p className="text-xs text-[#5C5E53]">{item.detail}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Support Form & Ticket Thread */}
        <section className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-12">
          <div className="flex items-center gap-2 border-b border-[#ECE8DE] pb-3">
            <LifeBuoy className="h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#1A1C16]">Support &amp; Academic Requests</h2>
          </div>

          <form onSubmit={submitSupport} className="mt-4">
            {supportNotice && <p className="mb-3 text-xs text-[#2A3B24]">{supportNotice}</p>}
            <div className="grid gap-3 md:grid-cols-3">
              <input
                type="text"
                required
                value={supportSubj}
                onChange={(e) => setSupportSubj(e.target.value)}
                placeholder="Subject (e.g. Need Clerk typing guidance)"
                className="border border-[#D3CDBD] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={supportMsg}
                onChange={(e) => setSupportMsg(e.target.value)}
                placeholder="Describe how our team can assist you..."
                className="border border-[#D3CDBD] px-3 py-2 text-sm md:col-span-2"
              />
            </div>
            <button type="submit" className="mt-4 border border-[#2A3B24] px-4 py-2 text-xs font-medium text-[#2A3B24] hover:bg-[#2A3B24] hover:text-[#F6F4EE]">
              Submit Request
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="mt-8 divide-y divide-[#ECE8DE] border-t border-[#ECE8DE]">
              {tickets.map((t) => (
                <div key={t.id} className="py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1A1C16]">{t.subject}</h3>
                    <span className="font-mono text-xs capitalize text-[#7C6A34]">
                      {t.status} · {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#54574D]">{t.message}</p>

                  {t.replies && t.replies.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-[#F0ECE2] pt-3">
                      {t.replies.map((r) => (
                        <div key={r.id} className="bg-[#F6F4EE] px-3 py-2 text-xs">
                          <span className="font-mono font-medium uppercase text-[#2A3B24]">
                            {r.authorRole === 'admin' ? 'Guidance Team' : 'You'}
                          </span>
                          <span className="mx-1.5 text-[#9CA59A]">·</span>
                          <span className="text-[#5C5E53]">
                            {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                          <p className="mt-1 text-[#1A1C16]">{r.message}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {t.status !== 'resolved' && (
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[t.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder="Add a follow-up reply..."
                        className="flex-1 border border-[#D3CDBD] px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void submitReply(t.id)}
                        className="bg-[#2A3B24] px-3 py-1.5 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

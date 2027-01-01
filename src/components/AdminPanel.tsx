import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  FileCheck2,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Target,
  Trash2,
  Upload,
  UserCheck,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type {
  AdmitCardAlertItem,
  DocumentChecklistItem,
  ExamDateItem,
  ExecutiveItem,
  FaqItem,
  HistoryArticle,
  MediaItem,
  MembershipRecord,
  NotificationItem,
  RecruitmentTrack,
  StudyMaterial,
  SupportTicketItem,
  WelcomeContent,
  YouTubeVideo,
} from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { AdminAssistancePanel } from './AdminAssistancePanel.tsx';
import { AdminLmsPanel } from './AdminLmsPanel.tsx';
import { AdminFounderPanel } from './AdminFounderPanel.tsx';
import { AjaxStatusBar, DashboardSkeleton, FormSubmitBar, LoadingButton } from './LoadingSystem.tsx';

interface AdminPanelProps {
  currentUserId: number;
  welcome: WelcomeContent | null;
  tracks: RecruitmentTrack[];
  articles: HistoryArticle[];
  mediaLibrary: MediaItem[];
  materials: StudyMaterial[];
  videos: YouTubeVideo[];
  onRefresh: () => void;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'call_letters'
  | 'executives'
  | 'memberships'
  | 'support'
  | 'videos'
  | 'pdfs'
  | 'history'
  | 'media'
  | 'tracks'
  | 'faqs_checklist'
  | 'welcome'
  | 'lms'
  | 'founder'
  | 'founder_photo'
  | 'assistance'
  | 'notifications'
  | 'exams'
  | 'audit';

interface AdminUserRow {
  id: number;
  fullName: string;
  email: string;
  role: string;
  selectedTrackSlug: string;
  preparationLevel?: string;
  createdAt: string;
}

interface AdminExecutiveRow extends ExecutiveItem {
  userId?: number | null;
}

interface AdminAssignmentRow {
  userId: number;
  executiveId: number;
}

interface AuditLogRow {
  id: number;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export function AdminPanel({
  currentUserId,
  welcome,
  tracks,
  articles,
  mediaLibrary,
  materials,
  videos,
  onRefresh,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const [stats, setStats] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [executives, setExecutives] = useState<AdminExecutiveRow[]>([]);
  const [assignments, setAssignments] = useState<AdminAssignmentRow[]>([]);
  const [examDates, setExamDates] = useState<ExamDateItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [memberships, setMemberships] = useState<MembershipRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [admitAlerts, setAdmitAlerts] = useState<AdmitCardAlertItem[]>([]);
  const [checklistItems, setChecklistItems] = useState<DocumentChecklistItem[]>([]);

  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Search / filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'student' | 'executive' | 'admin'>('all');
  const [videoSearch, setVideoSearch] = useState('');
  const [pdfSearch, setPdfSearch] = useState('');
  const [alertFilter, setAlertFilter] = useState<'all' | 'admit_card' | 'call_letter'>('all');

  // Inline user edit state
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<'student' | 'admin'>('student');
  const [editTrack, setEditTrack] = useState('agniveer-gd');
  const [editPrep, setEditPrep] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');

  // Call letter / Admit card alert form
  const [aTitle, setATitle] = useState('');
  const [aKind, setAKind] = useState<'admit_card' | 'call_letter'>('call_letter');
  const [aCycle, setACycle] = useState('2026–2027 Cycle');
  const [aUrl, setAUrl] = useState('https://joinindianarmy.nic.in');
  const [aInstr, setAInstr] = useState('');
  const [aDocs, setADocs] = useState('Printed Call Letter, Original Photo ID, 2 Passport Photos');
  const [aReporting, setAReporting] = useState('');
  const [aVerified, setAVerified] = useState(true);

  // Welcome editor state
  const [wHeadline, setWHeadline] = useState(welcome?.headline || '');
  const [wSub, setWSub] = useState(welcome?.subheadline || '');
  const [wIntro, setWIntro] = useState(welcome?.introMessage || '');
  const [wGuide, setWGuide] = useState(welcome?.guidanceNote || '');
  const [wBg, setWBg] = useState(welcome?.backgroundUrl || '');

  // History article create state
  const [hTitle, setHTitle] = useState('');
  const [hEra, setHEra] = useState('');
  const [hIntro, setHIntro] = useState('');
  const [hBody, setHBody] = useState('');
  const [hDates, setHDates] = useState('');
  const [hBg, setHBg] = useState('');
  const [hSig, setHSig] = useState('');
  const [hFact, setHFact] = useState('');

  // PDF upload state
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState('Recruitment guides');
  const [pTrack, setPTrack] = useState('all');
  const [pSubject, setPSubject] = useState('general');
  const [pFile, setPFile] = useState<File | null>(null);

  // Video add state
  const [vTitle, setVTitle] = useState('');
  const [vUrl, setVUrl] = useState('');
  const [vChannel, setVChannel] = useState('');
  const [vDesc, setVDesc] = useState('');
  const [vCat, setVCat] = useState('Mathematics');
  const [vTrack, setVTrack] = useState('all');

  // Media upload state
  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState('homepage');
  const [mUrl, setMUrl] = useState('');
  const [mFile, setMFile] = useState<File | null>(null);

  // Executive create state
  const [eName, setEName] = useState('');
  const [eDesig, setEDesig] = useState('Student Guidance Officer');
  const [eSpec, setESpec] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eWa, setEWa] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [eHours, setEHours] = useState('Mon–Sat · 9:00 AM – 6:00 PM IST');

  // FAQ & Document Checklist state
  const [fCat, setFCat] = useState('General');
  const [fQuestion, setFQuestion] = useState('');
  const [fAnswer, setFAnswer] = useState('');
  const [cCat, setCCat] = useState('Identity & Education');
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cMandatory, setCMandatory] = useState(true);

  // Notification broadcast state
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');
  const [nCat, setNCat] = useState('Announcement');
  const [nTrack, setNTrack] = useState('all');
  const [nPriority, setNPriority] = useState<'normal' | 'important'>('normal');

  // Exam date state
  const [exTitle, setExTitle] = useState('');
  const [exCycle, setExCycle] = useState('');
  const [exTrack, setExTrack] = useState('all');
  const [exDate, setExDate] = useState('');
  const [exWindow, setExWindow] = useState('');
  const [exUrl, setExUrl] = useState('https://joinindianarmy.nic.in');
  const [exVerified, setExVerified] = useState(false);

  // Support replies & membership override drafts
  const [ticketReplies, setTicketReplies] = useState<Record<number, string>>({});
  const [overrideReasons, setOverrideReasons] = useState<Record<number, string>>({});

  useEffect(() => {
    if (welcome) {
      setWHeadline(welcome.headline || '');
      setWSub(welcome.subheadline || '');
      setWIntro(welcome.introMessage || '');
      setWGuide(welcome.guidanceNote || '');
      setWBg(welcome.backgroundUrl || '');
    }
  }, [welcome]);

  const showOk = (text: string) => setNotice({ tone: 'ok', text });
  const showErr = (text: string) => setNotice({ tone: 'err', text });

  const loadOverview = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await authFetch('/api/admin/overview');
      if (!res.ok) {
        showErr('Could not load admin overview records.');
        return;
      }
      const data = await res.json();
      setStats(data.stats || {});
      setUsers(data.users || []);
      setTickets(data.supportRequests || []);
      setExecutives(data.executives || []);
      setAssignments(data.assignments || []);
      setExamDates(data.examDates || []);
      setNotifications(data.notifications || []);
      setMemberships(data.memberships || []);
      setAuditLogs(data.auditLogs || []);
      setFaqs(data.faqs || []);
      setAdmitAlerts(data.admitCardAlerts || []);
      setChecklistItems(data.documentChecklistItems || []);
    } catch {
      showErr('Network error while loading admin records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(true);
  }, [loadOverview]);

  async function runDelete(key: string, endpoint: string, label: string, refreshBootstrap = false) {
    if (confirmDeleteKey !== key) {
      setConfirmDeleteKey(key);
      return;
    }
    setBusyKey(key);
    setConfirmDeleteKey(null);
    try {
      const res = await authFetch(endpoint, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showOk(`${label} deleted.`);
        await loadOverview(false);
        if (refreshBootstrap) onRefresh();
      } else {
        showErr(data.error || `Could not delete ${label.toLowerCase()}.`);
      }
    } finally {
      setBusyKey(null);
    }
  }

  function startEditUser(u: AdminUserRow) {
    setEditingUserId(u.id);
    setEditName(u.fullName);
    setEditRole(u.role === 'admin' ? 'admin' : 'student');
    setEditTrack(u.selectedTrackSlug || 'agniveer-gd');
    setEditPrep(
      u.preparationLevel === 'intermediate' || u.preparationLevel === 'advanced'
        ? u.preparationLevel
        : 'beginner',
    );
  }

  async function saveUserEdit(userId: number) {
    setBusyKey(`user-edit-${userId}`);
    try {
      const targetUser = users.find((u) => u.id === userId);
      const payload: Record<string, string> = {
        fullName: editName.trim(),
        selectedTrackSlug: editTrack,
        preparationLevel: editPrep,
      };
      if (targetUser && targetUser.role !== 'executive' && userId !== currentUserId) {
        payload.role = editRole;
      }
      const res = await authFetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditingUserId(null);
        showOk('User record updated.');
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not update user.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function quickToggleRole(u: AdminUserRow) {
    if (u.id === currentUserId || u.role === 'executive') return;
    const nextRole = u.role === 'admin' ? 'student' : 'admin';
    setBusyKey(`role-${u.id}`);
    try {
      const res = await authFetch(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showOk(`${u.fullName} is now ${nextRole}.`);
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not change role.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function createAdmitAlert(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('admit-add');
    try {
      const docsArray = aDocs
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);
      const res = await authFetch('/api/admin/admit-alerts', {
        method: 'POST',
        body: JSON.stringify({
          title: aTitle,
          alertKind: aKind,
          cycleLabel: aCycle,
          officialDownloadUrl: aUrl,
          instructions: aInstr,
          requiredDocs: docsArray,
          examReportingInfo: aReporting.trim() || undefined,
          isVerified: aVerified,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setATitle('');
        setAInstr('');
        setAReporting('');
        showOk(`${aKind === 'call_letter' ? 'Call letter' : 'Admit card'} alert published.`);
        await loadOverview(false);
        onRefresh();
      } else {
        showErr(data.error || 'Could not publish alert.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function saveWelcome(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('welcome-save');
    try {
      const res = await authFetch('/api/admin/welcome', {
        method: 'PUT',
        body: JSON.stringify({
          headline: wHeadline,
          subheadline: wSub,
          introMessage: wIntro,
          guidanceNote: wGuide,
          backgroundUrl: wBg,
        }),
      });
      if (res.ok) {
        showOk('Welcome page content updated.');
        onRefresh();
      } else {
        showErr('Failed to update welcome content.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function saveArticle(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('history-add');
    try {
      const res = await authFetch('/api/admin/history', {
        method: 'POST',
        body: JSON.stringify({
          title: hTitle,
          eraLabel: hEra,
          introduction: hIntro,
          body: hBody,
          verifiedDates: hDates,
          historicalBackground: hBg,
          significance: hSig,
          factVsInterpretation: hFact,
        }),
      });
      if (res.ok) {
        setHTitle(''); setHEra(''); setHIntro(''); setHBody(''); setHDates(''); setHBg(''); setHSig(''); setHFact('');
        showOk('History chapter published.');
        onRefresh();
        await loadOverview(false);
      } else {
        showErr('Could not publish chapter. Check all required fields.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function uploadPdf(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('pdf-add');
    try {
      const form = new FormData();
      form.append('title', pTitle);
      form.append('description', pDesc);
      form.append('category', pCat);
      form.append('trackSlug', pTrack);
      form.append('subjectSlug', pSubject);
      if (pFile) form.append('file', pFile);
      const res = await authFetch('/api/admin/materials', { method: 'POST', body: form });
      if (res.ok) {
        setPTitle(''); setPDesc(''); setPFile(null);
        showOk('PDF resource published to library.');
        onRefresh();
        await loadOverview(false);
      } else {
        showErr('PDF upload failed.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function addVideo(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('video-add');
    try {
      const res = await authFetch('/api/admin/videos', {
        method: 'POST',
        body: JSON.stringify({
          title: vTitle,
          youtubeUrl: vUrl,
          channelName: vChannel,
          description: vDesc,
          category: vCat,
          subjectSlug: 'general',
          trackSlug: vTrack,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setVTitle(''); setVUrl(''); setVChannel(''); setVDesc('');
        showOk('YouTube video verified and published.');
        onRefresh();
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not add video.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function uploadMedia(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('media-add');
    try {
      const form = new FormData();
      form.append('title', mTitle);
      form.append('category', mCat);
      if (mUrl) form.append('imageUrl', mUrl);
      if (mFile) form.append('file', mFile);
      const res = await authFetch('/api/admin/media', { method: 'POST', body: form });
      if (res.ok) {
        setMTitle(''); setMUrl(''); setMFile(null);
        showOk('Media item added to visual library.');
        onRefresh();
      } else {
        showErr('Could not upload media item.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function updateTrackImage(trackId: number, cardImage: string) {
    setBusyKey(`track-${trackId}`);
    try {
      const res = await authFetch(`/api/admin/tracks/${trackId}`, {
        method: 'PUT',
        body: JSON.stringify({ cardImage }),
      });
      if (res.ok) {
        showOk('Track image updated.');
        onRefresh();
      } else {
        showErr('Could not update track image.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function createExecutive(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('exec-add');
    try {
      const res = await authFetch('/api/admin/executives', {
        method: 'POST',
        body: JSON.stringify({
          name: eName,
          designation: eDesig,
          specialization: eSpec,
          phone: ePhone,
          whatsapp: eWa,
          email: eEmail,
          availabilityHours: eHours,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEName(''); setESpec(''); setEPhone(''); setEWa(''); setEEmail('');
        showOk('Guidance executive added.');
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not add executive.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function linkExecutiveUser(execId: number, userId: number) {
    setBusyKey(`exec-link-${execId}`);
    try {
      const res = await authFetch(`/api/admin/executives/${execId}/link-user`, {
        method: 'PUT',
        body: JSON.stringify({ userId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showOk('Executive account linked and desk access enabled.');
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not link account.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function assignStudent(userId: number, executiveId: number) {
    const res = await authFetch('/api/admin/assignments', {
      method: 'POST',
      body: JSON.stringify({ userId, executiveId }),
    });
    if (res.ok) {
      showOk('Executive assignment updated.');
      await loadOverview(false);
    } else {
      showErr('Could not update assignment.');
    }
  }

  async function createFaq(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('faq-add');
    try {
      const res = await authFetch('/api/admin/faqs', {
        method: 'POST',
        body: JSON.stringify({ category: fCat, question: fQuestion, answer: fAnswer }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFQuestion(''); setFAnswer('');
        showOk('FAQ published.');
        await loadOverview(false);
        onRefresh();
      } else {
        showErr(data.error || 'Could not add FAQ.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function createChecklistItem(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('checklist-add');
    try {
      const res = await authFetch('/api/admin/checklist', {
        method: 'POST',
        body: JSON.stringify({
          category: cCat,
          title: cTitle,
          description: cDesc,
          isMandatory: cMandatory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCTitle(''); setCDesc('');
        showOk('Checklist document added.');
        await loadOverview(false);
        onRefresh();
      } else {
        showErr(data.error || 'Could not add checklist item.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function broadcastNotification(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('notif-add');
    try {
      const res = await authFetch('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: nTitle,
          body: nBody,
          category: nCat,
          trackSlug: nTrack,
          priority: nPriority,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNTitle(''); setNBody('');
        showOk('Notification broadcast published.');
        await loadOverview(false);
      } else {
        showErr(data.error || 'Could not publish notification.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function addExamDate(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('exam-add');
    try {
      const res = await authFetch('/api/admin/exam-dates', {
        method: 'POST',
        body: JSON.stringify({
          title: exTitle,
          cycleLabel: exCycle,
          trackSlug: exTrack,
          examDate: exDate,
          registrationWindow: exWindow,
          officialUrl: exUrl,
          isVerified: exVerified,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setExTitle(''); setExCycle(''); setExDate(''); setExWindow(''); setExVerified(false);
        showOk('Exam date published.');
        await loadOverview(false);
        onRefresh();
      } else {
        showErr(data.error || 'Could not add exam date.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function replyTicket(ticketId: number, resolve: boolean) {
    const message = (ticketReplies[ticketId] || '').trim();
    if (message.length < 2) return;
    setBusyKey(`ticket-${ticketId}-${resolve ? 'res' : 'rep'}`);
    try {
      const res = await authFetch(`/api/support/${ticketId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message, resolve }),
      });
      if (res.ok) {
        setTicketReplies((prev) => ({ ...prev, [ticketId]: '' }));
        showOk(resolve ? 'Reply sent and ticket resolved.' : 'Reply sent.');
        await loadOverview(false);
      } else {
        showErr('Could not send reply.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function overrideMembership(userId: number) {
    const reason = (overrideReasons[userId] || 'Admin verified').trim();
    setBusyKey(`mem-${userId}`);
    try {
      const res = await authFetch('/api/admin/membership/override', {
        method: 'POST',
        body: JSON.stringify({ userId, reason }),
      });
      if (res.ok) {
        setOverrideReasons((prev) => ({ ...prev, [userId]: '' }));
        showOk('Active Member status granted.');
        await loadOverview(false);
      } else {
        showErr('Could not update membership.');
      }
    } finally {
      setBusyKey(null);
    }
  }

  // Filtered lists
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.selectedTrackSlug.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredVideos = useMemo(() => {
    const q = videoSearch.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.channelName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.trackSlug.toLowerCase().includes(q),
    );
  }, [videos, videoSearch]);

  const filteredPdfs = useMemo(() => {
    const q = pdfSearch.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.trackSlug.toLowerCase().includes(q),
    );
  }, [materials, pdfSearch]);

  const filteredAlerts = useMemo(() => {
    if (alertFilter === 'all') return admitAlerts;
    return admitAlerts.filter((a) => a.alertKind === alertFilter);
  }, [admitAlerts, alertFilter]);

  const assignmentMap = new Map(assignments.map((a) => [a.userId, a.executiveId]));
  const membershipMap = new Map(memberships.map((m) => [m.userId, m]));
  const studentMap = new Map(users.map((s) => [s.id, s]));

  const pendingTicketsCount = tickets.filter((t) => t.status !== 'resolved').length;

  const navGroups: Array<{
    heading: string;
    items: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }>;
  }> = [
    {
      heading: 'Operations',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'founder', label: 'Founder Contact & Questions', icon: UserRound },
        { id: 'founder_photo', label: 'Founder DP / Photo', icon: ImageIcon },
        { id: 'users', label: 'Users', icon: Users, count: users.length },
        { id: 'call_letters', label: 'Call Letters & Admit Cards', icon: FileCheck2, count: admitAlerts.length },
        { id: 'executives', label: 'Executives', icon: UserCheck, count: executives.length },
        { id: 'memberships', label: 'Memberships', icon: Award, count: memberships.length },
        { id: 'support', label: 'Support Tickets', icon: LifeBuoy, count: pendingTicketsCount },
      ],
    },
    {
      heading: 'Content & Libraries',
      items: [
        { id: 'lms', label: 'Learning & Exams', icon: Target },
        { id: 'videos', label: 'Videos', icon: Video, count: videos.length },
        { id: 'pdfs', label: 'PDF Library', icon: FileText, count: materials.length },
        { id: 'history', label: 'History Archive', icon: BookOpen, count: articles.length },
        { id: 'media', label: 'Media Library', icon: ImageIcon, count: mediaLibrary.length },
        { id: 'tracks', label: 'Track Images', icon: MapPin, count: tracks.length },
        { id: 'faqs_checklist', label: 'FAQs & Checklist', icon: HelpCircle, count: faqs.length + checklistItems.length },
        { id: 'welcome', label: 'Welcome Page', icon: Layers },
      ],
    },
    {
      heading: 'System & Alerts',
      items: [
        { id: 'assistance', label: 'Assistance & Plans', icon: ShieldAlert },
        { id: 'notifications', label: 'Notifications', icon: Bell, count: notifications.length },
        { id: 'exams', label: 'Exam Dates', icon: CalendarDays, count: examDates.length },
        { id: 'audit', label: 'Audit Logs', icon: Activity, count: auditLogs.length },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);

  function renderDeleteControl(key: string, endpoint: string, label: string, refreshBootstrap = false) {
    const isConfirming = confirmDeleteKey === key;
    const isBusy = busyKey === key;
    if (isConfirming) {
      return (
        <div className="inline-flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void runDelete(key, endpoint, label, refreshBootstrap)}
            className="bg-[#7A2323] px-2 py-1 text-[11px] font-medium text-[#FFFFFF] hover:bg-[#5E1A1A] disabled:opacity-60"
          >
            {isBusy ? 'Deleting...' : 'Confirm'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteKey(null)}
            className="border border-[#D3CDBD] px-2 py-1 text-[11px] text-[#54574D] hover:bg-[#EFECE3]"
          >
            Cancel
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteKey(key)}
        aria-label={`Delete ${label}`}
        className="inline-flex items-center gap-1 px-1.5 py-1 text-xs text-[#74836A] transition-colors hover:text-[#7A2323]"
      >
        <Trash2 className="sb-icon h-4 w-4" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F3F0E8]">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Desktop Dark Olive Command Sidebar */}
        <aside
          aria-label="Admin sections"
          className="hidden w-64 shrink-0 border-r border-[#435344]/60 bg-[#18251E] text-[#F3F0E8] lg:block lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto"
        >
          <div className="border-b border-[#435344]/60 px-5 py-5">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#B69A61]">COMMAND CONSOLE</p>
            <h1 className="mt-1 font-display text-xl font-semibold tracking-wide text-[#F3F0E8]">
              Admin Panel
            </h1>
            <p className="mt-1 text-[11px] text-[#9CA59A]">
              Manage users, media, PDFs, call letters &amp; platform operations.
            </p>
          </div>

          <nav className="px-3 py-4 space-y-5">
            {navGroups.map((group) => (
              <div key={group.heading}>
                <p className="mb-1.5 px-2.5 font-mono text-[10px] tracking-[0.16em] text-[#9CA59A] uppercase">
                  {group.heading}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTab(item.id);
                          setConfirmDeleteKey(null);
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs font-medium transition-colors border-l-2 ${
                          active
                            ? 'border-[#B69A61] bg-[#1F3327] text-[#F3F0E8]'
                            : 'border-transparent text-[#D6D3C9] hover:bg-[#1F3327]/60 hover:text-[#F3F0E8]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`sb-icon h-5 w-5 shrink-0 ${active ? 'text-[#B69A61]' : 'text-[#F3F0E8]/75'}`}
                            strokeWidth={SB_ICON_STROKE}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.count !== undefined && (
                          <span className={`font-mono text-[10px] tabular-nums ${active ? 'text-[#D6C7A5]' : 'text-[#7D8C7A]'}`}>
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Mobile / Tablet Compact Horizontal Navigation */}
        <div className="border-b border-[#435344]/60 bg-[#18251E] px-4 py-3 text-[#F3F0E8] lg:hidden">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#B69A61]">COMMAND CONSOLE</p>
              <h1 className="font-display text-lg font-semibold">Admin Panel</h1>
            </div>
            {refreshing && <AjaxStatusBar label="Syncing..." dark />}
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {allNavItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setConfirmDeleteKey(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-[#B69A61] bg-[#1F3327] text-[#F3F0E8]'
                      : 'border-transparent text-[#C7CBC2] hover:text-[#F3F0E8]'
                  }`}
                >
                  {item.label}
                  {item.count !== undefined ? ` (${item.count})` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:py-10">
          <header className="sb-cmd-header group mb-6 flex flex-wrap items-center justify-between gap-4 border border-[#435344]/80 border-b-2 border-b-[#B69A61]/80 px-5 py-5 text-[#F3F0E8] sm:px-6">
            <div className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-[#B69A61]/80 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            <div className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-[#B69A61]/80 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="sb-cmd-emblem flex h-12 w-12 shrink-0 items-center justify-center border border-[#B69A61]/65 bg-[#171C19]/75">
                <Shield
                  className="h-6 w-6 text-[#B69A61] transition-transform duration-300 group-hover:scale-110"
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
              </div>
              <div key={tab} className="sb-cmd-title-slide min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex h-2 w-6 overflow-hidden border border-[#F3F0E8]/25" aria-hidden="true">
                    <span className="h-full w-1/3 bg-[#FF9933]" />
                    <span className="h-full w-1/3 bg-[#F3F0E8]" />
                    <span className="h-full w-1/3 bg-[#138808]" />
                  </span>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#D6C7A5] uppercase sm:text-[11px]">
                    Sangharsh Battalion Command
                  </p>
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-[#F3F0E8] transition-colors duration-300 group-hover:text-[#FFFFFF] sm:text-3xl">
                  {allNavItems.find((i) => i.id === tab)?.label}
                </h2>
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-3">
              {refreshing && <AjaxStatusBar label="Refreshing..." dark />}
              <button
                type="button"
                onClick={() => {
                  void loadOverview(false);
                  onRefresh();
                }}
                className="sb-cmd-btn group/refresh inline-flex items-center gap-2 border border-[#B69A61]/70 bg-[#171C19]/70 px-4 py-2 text-xs font-semibold tracking-[0.06em] text-[#F3F0E8] hover:border-[#D6C7A5] hover:bg-[#B69A61] hover:text-[#171C19]"
              >
                <RefreshCw
                  className={`h-4 w-4 text-[#B69A61] transition-transform duration-500 group-hover/refresh:rotate-180 group-hover/refresh:text-[#171C19] ${
                    refreshing ? 'animate-spin' : ''
                  }`}
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Refresh Data</span>
              </button>
            </div>
            <span className="sb-cmd-sweep-line" aria-hidden="true" />
          </header>

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className={`mb-6 flex items-center justify-between gap-3 border px-4 py-3 text-sm ${
                notice.tone === 'ok'
                  ? 'border-[#34452F]/35 bg-[#EEF2EA] text-[#18251E]'
                  : 'border-[#7A2323]/35 bg-[#FBF2F2] text-[#7A2323]'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="opacity-70 hover:opacity-100"
              >
                <X className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <DashboardSkeleton kpiCount={5} label="Loading admin console data..." />
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      ['Total Users', stats.total_users ?? users.length],
                      ['Active Subscriptions', stats.active_subscriptions ?? 0],
                      ['Open Applications', stats.open_applications ?? 0],
                      ['Pending Doc Reviews', stats.pending_doc_reviews ?? 0],
                      ['Call Letter Alerts', admitAlerts.length],
                      ['Videos Published', videos.length],
                      ['PDF Resources', materials.length],
                      ['PDF Downloads', stats.total_downloads ?? 0],
                      ['Pending Tickets', stats.pending_tickets ?? pendingTicketsCount],
                      ['History Chapters', stats.total_articles ?? articles.length],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                        <p className="text-xs text-[#6B6D61]">{label}</p>
                        <p className="mt-1 font-mono text-2xl tabular-nums text-[#171C19]">{val}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Jump Actions */}
                  <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
                    <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-[#7C6A34] uppercase">
                      Quick Management Shortcuts
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['users', 'Manage Users'],
                          ['videos', 'Add / Manage Videos'],
                          ['pdfs', 'Upload Study PDF'],
                          ['call_letters', 'Publish Call Letter / Admit Card'],
                          ['assistance', 'Review Subscriptions & Apps'],
                          ['support', 'Reply to Support Tickets'],
                          ['faqs_checklist', 'Edit FAQs & Checklist'],
                          ['audit', 'View Audit Logs'],
                        ] as Array<[AdminTab, string]>
                      ).map(([dest, label]) => (
                        <button
                          key={dest}
                          type="button"
                          onClick={() => setTab(dest)}
                          className="sb-btn border border-[#18251E]/25 bg-[#F3F0E8] px-3.5 py-2 text-xs font-medium text-[#18251E] hover:bg-[#18251E] hover:text-[#F3F0E8]"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Recent Users */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-lg font-medium text-[#171C19]">Recent Registrations</h3>
                      <button
                        type="button"
                        onClick={() => setTab('users')}
                        className="text-xs font-medium text-[#34452F] underline-offset-4 hover:underline"
                      >
                        Open full user manager
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] text-xs font-mono text-[#5C5E53]">
                          <tr>
                            <th className="px-4 py-3 font-medium">Name</th>
                            <th className="px-4 py-3 font-medium">Email</th>
                            <th className="px-4 py-3 font-medium">Role</th>
                            <th className="px-4 py-3 font-medium">Track</th>
                            <th className="px-4 py-3 font-medium">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECE8DE]">
                          {users.slice(0, 8).map((st) => (
                            <tr key={st.id}>
                              <td className="px-4 py-3 font-medium text-[#171C19]">{st.fullName}</td>
                              <td className="px-4 py-3 text-[#54574D]">{st.email}</td>
                              <td className="px-4 py-3 font-mono text-xs capitalize text-[#34452F]">{st.role}</td>
                              <td className="px-4 py-3 font-mono text-xs">{st.selectedTrackSlug}</td>
                              <td className="px-4 py-3 font-mono text-xs tabular-nums">
                                {new Date(st.createdAt).toLocaleDateString('en-IN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* USERS */}
              {tab === 'users' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3 border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="sb-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search by name, email, or track..."
                        className="w-full border border-[#D3CDBD] py-2 pl-9 pr-3 text-xs focus:border-[#18251E] focus:outline-none"
                      />
                    </div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value as 'all' | 'student' | 'executive' | 'admin')}
                      className="border border-[#D3CDBD] px-3 py-2 text-xs"
                    >
                      <option value="all">All Roles</option>
                      <option value="student">Students</option>
                      <option value="executive">Executives</option>
                      <option value="admin">Admins</option>
                    </select>
                    <span className="font-mono text-xs text-[#6B6D61] tabular-nums">
                      Showing {filteredUsers.length} of {users.length}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] text-xs font-mono text-[#5C5E53]">
                        <tr>
                          <th className="px-4 py-3 font-medium">User</th>
                          <th className="px-4 py-3 font-medium">Role</th>
                          <th className="px-4 py-3 font-medium">Track &amp; Level</th>
                          <th className="px-4 py-3 font-medium">Joined</th>
                          <th className="px-4 py-3 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE8DE]">
                        {filteredUsers.map((u) => {
                          const isSelf = u.id === currentUserId;
                          const isEditing = editingUserId === u.id;
                          return (
                            <tr key={u.id} className="align-top">
                              <td className="px-4 py-3">
                                {isEditing ? (
                                  <input
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full min-w-[160px] border border-[#18251E] px-2 py-1 text-xs"
                                  />
                                ) : (
                                  <p className="font-medium text-[#171C19]">
                                    {u.fullName} {isSelf && <span className="font-mono text-[10px] text-[#7C6A34]">(You)</span>}
                                  </p>
                                )}
                                <p className="text-xs text-[#6B6D61]">{u.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                {isEditing && !isSelf && u.role !== 'executive' ? (
                                  <select
                                    value={editRole}
                                    onChange={(e) => setEditRole(e.target.value as 'student' | 'admin')}
                                    className="border border-[#18251E] px-2 py-1 text-xs"
                                  >
                                    <option value="student">student</option>
                                    <option value="admin">admin</option>
                                  </select>
                                ) : (
                                  <span className="font-mono text-xs capitalize text-[#34452F]">{u.role}</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {isEditing ? (
                                  <div className="flex flex-col gap-1.5">
                                    <select
                                      value={editTrack}
                                      onChange={(e) => setEditTrack(e.target.value)}
                                      className="border border-[#18251E] px-2 py-1 text-xs"
                                    >
                                      {tracks.map((t) => (
                                        <option key={t.slug} value={t.slug}>{t.title}</option>
                                      ))}
                                    </select>
                                    <select
                                      value={editPrep}
                                      onChange={(e) => setEditPrep(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                                      className="border border-[#18251E] px-2 py-1 text-xs"
                                    >
                                      <option value="beginner">Beginner</option>
                                      <option value="intermediate">Intermediate</option>
                                      <option value="advanced">Advanced</option>
                                    </select>
                                  </div>
                                ) : (
                                  <>
                                    <p className="font-mono text-xs text-[#171C19]">{u.selectedTrackSlug}</p>
                                    <p className="text-[11px] capitalize text-[#6B6D61]">{u.preparationLevel || 'beginner'}</p>
                                  </>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#54574D]">
                                {new Date(u.createdAt).toLocaleDateString('en-IN')}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={busyKey === `user-edit-${u.id}`}
                                      onClick={() => void saveUserEdit(u.id)}
                                      className="inline-flex items-center gap-1 bg-[#18251E] px-2.5 py-1 text-xs text-[#F3F0E8]"
                                    >
                                      <Check className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" /> Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingUserId(null)}
                                      className="border border-[#D3CDBD] px-2 py-1 text-xs text-[#54574D]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => startEditUser(u)}
                                      className="inline-flex items-center gap-1 border border-[#D3CDBD] px-2.5 py-1 text-xs text-[#171C19] hover:border-[#18251E]"
                                    >
                                      <Pencil className="sb-icon h-3.5 w-3.5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                                      Edit
                                    </button>
                                    {!isSelf && u.role !== 'executive' && (
                                      <button
                                        type="button"
                                        disabled={busyKey === `role-${u.id}`}
                                        onClick={() => void quickToggleRole(u)}
                                        className="border border-[#34452F]/40 px-2.5 py-1 text-xs text-[#34452F] hover:bg-[#34452F] hover:text-[#F3F0E8]"
                                      >
                                        {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                                      </button>
                                    )}
                                    {!isSelf && renderDeleteControl(`user-${u.id}`, `/api/admin/users/${u.id}`, u.fullName)}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredUsers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#6B6D61]">
                              No users match your current search or role filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CALL LETTERS & ADMIT CARDS */}
              {tab === 'call_letters' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#B69A61]/45 bg-[#18251E] px-5 py-4 text-[#F3F0E8]">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.16em] text-[#B69A61]">CALL LETTER &amp; ADMIT CARD CENTRE</p>
                      <p className="mt-1 text-xs text-[#D6D3C9]">
                        Publish official call letter notices, rally reporting instructions, and admit card download guides visible to aspirants.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('assistance')}
                      className="sb-btn border border-[#B69A61] px-3.5 py-2 text-xs font-medium text-[#D6C7A5] hover:bg-[#B69A61] hover:text-[#171C19] whitespace-nowrap"
                    >
                      Open Application Assignments
                    </button>
                  </div>

                  <form onSubmit={createAdmitAlert} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'admit-add'} label="Publishing call letter / admit card notice..." />
                    <h3 className="font-display text-xl font-medium text-[#171C19]">Publish Call Letter / Admit Card Notice</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        required
                        placeholder="Alert title (e.g. Agniveer GD Phase II Call Letter)"
                        value={aTitle}
                        onChange={(e) => setATitle(e.target.value)}
                        className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2"
                      />
                      <select
                        value={aKind}
                        onChange={(e) => setAKind(e.target.value as 'admit_card' | 'call_letter')}
                        className="border border-[#D3CDBD] px-3 py-2 text-sm"
                      >
                        <option value="call_letter">Call Letter</option>
                        <option value="admit_card">Admit Card</option>
                      </select>
                      <input
                        required
                        placeholder="Cycle label (e.g. 2026–2027 Cycle)"
                        value={aCycle}
                        onChange={(e) => setACycle(e.target.value)}
                        className="border border-[#D3CDBD] px-3 py-2 text-sm"
                      />
                      <input
                        required
                        type="url"
                        placeholder="Official download URL"
                        value={aUrl}
                        onChange={(e) => setAUrl(e.target.value)}
                        className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2"
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="Step-by-step instructions for downloading, printing, and reporting..."
                      value={aInstr}
                      onChange={(e) => setAInstr(e.target.value)}
                      className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Required documents (comma-separated)"
                      value={aDocs}
                      onChange={(e) => setADocs(e.target.value)}
                      className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Reporting time / centre notes (optional)"
                      value={aReporting}
                      onChange={(e) => setAReporting(e.target.value)}
                      className="w-full border border-[#D3CDBD] px-3 py-2 text-sm"
                    />
                    <label className="flex items-center gap-2 text-xs text-[#3F4239]">
                      <input type="checkbox" checked={aVerified} onChange={(e) => setAVerified(e.target.checked)} />
                      Verified against official Indian Army notice
                    </label>
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'admit-add'}
                      loadingLabel="Publishing..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8] hover:bg-[#1F3327]"
                    >
                      Publish Notice
                    </LoadingButton>
                  </form>

                  <div className="flex items-center gap-2">
                    {(['all', 'call_letter', 'admit_card'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setAlertFilter(f)}
                        className={`px-3 py-1.5 text-xs font-medium border-b-2 ${
                          alertFilter === f
                            ? 'border-[#B69A61] text-[#171C19]'
                            : 'border-transparent text-[#6B6D61] hover:text-[#171C19]'
                        }`}
                      >
                        {f === 'all' ? 'All Notices' : f === 'call_letter' ? 'Call Letters' : 'Admit Cards'}
                      </button>
                    ))}
                  </div>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {filteredAlerts.map((al) => (
                      <div key={al.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-[#7C6A34]">
                            {al.alertKind === 'call_letter' ? 'Call Letter' : 'Admit Card'} · {al.cycleLabel} · Verified {al.lastVerifiedDate}
                          </p>
                          <h4 className="mt-1 font-display text-lg font-medium text-[#171C19]">{al.title}</h4>
                          <p className="mt-1 text-sm text-[#45483F]">{al.instructions}</p>
                          {al.examReportingInfo && (
                            <p className="mt-1.5 text-xs text-[#34452F]">Reporting: {al.examReportingInfo}</p>
                          )}
                          {Array.isArray(al.requiredDocs) && al.requiredDocs.length > 0 && (
                            <p className="mt-1.5 font-mono text-[11px] text-[#6B6D61]">
                              Docs: {al.requiredDocs.join(' · ')}
                            </p>
                          )}
                          <a
                            href={al.officialDownloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs font-medium text-[#34452F] underline underline-offset-2"
                          >
                            {al.officialDownloadUrl}
                          </a>
                        </div>
                        {renderDeleteControl(`alert-${al.id}`, `/api/admin/admit-alerts/${al.id}`, al.title, true)}
                      </div>
                    ))}
                    {filteredAlerts.length === 0 && (
                      <div className="p-6 text-center text-sm text-[#6B6D61]">No call letter or admit card alerts match this filter.</div>
                    )}
                  </div>
                </div>
              )}

              {/* ASSISTANCE & PLANS */}
              {tab === 'assistance' && (
                <AdminAssistancePanel onRefreshBootstrap={onRefresh} />
              )}

              {/* LEARNING & EXAMINATION SYSTEM */}
              {tab === 'lms' && (
                <AdminLmsPanel />
              )}

              {/* FOUNDER CONTACT & QUESTIONS */}
              {tab === 'founder' && (
                <AdminFounderPanel initialSubTab="questions" />
              )}

              {/* FOUNDER DP / PHOTO */}
              {tab === 'founder_photo' && (
                <AdminFounderPanel initialSubTab="profile" />
              )}

              {/* EXECUTIVES */}
              {tab === 'executives' && (
                <div className="space-y-8">
                  <form onSubmit={createExecutive} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'exec-add'} label="Adding guidance executive..." />
                    <h3 className="font-display text-xl font-medium">Add Guidance Executive</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required placeholder="Full name" value={eName} onChange={(e) => setEName(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="Designation" value={eDesig} onChange={(e) => setEDesig(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="Phone (e.g. +91 98000 00000)" value={ePhone} onChange={(e) => setEPhone(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="WhatsApp digits (e.g. 919800000000)" value={eWa} onChange={(e) => setEWa(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required type="email" placeholder="Desk email" value={eEmail} onChange={(e) => setEEmail(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input placeholder="Availability hours" value={eHours} onChange={(e) => setEHours(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </div>
                    <input required placeholder="Specialization (e.g. Agniveer GD, Clerk & Physical Prep)" value={eSpec} onChange={(e) => setESpec(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'exec-add'}
                      loadingLabel="Adding..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      Add Executive
                    </LoadingButton>
                  </form>

                  <div className="grid gap-4 md:grid-cols-2">
                    {executives.map((ex) => (
                      <div key={ex.id} className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-lg font-medium text-[#171C19]">{ex.name}</p>
                            <p className="font-mono text-xs text-[#7C6A34]">{ex.designation}</p>
                          </div>
                          {renderDeleteControl(`exec-${ex.id}`, `/api/admin/executives/${ex.id}`, ex.name)}
                        </div>
                        <p className="mt-1 text-xs text-[#54574D]">{ex.specialization}</p>
                        <p className="mt-2 font-mono text-xs text-[#6B6D61]">{ex.phone} · {ex.email}</p>
                        <div className="mt-3 border-t border-[#ECE8DE] pt-3">
                          <label className="block text-[11px] font-mono text-[#5C5E53]">
                            Link Login Account (grants executive workspace)
                            <select
                              value={ex.userId ?? ''}
                              disabled={busyKey === `exec-link-${ex.id}`}
                              onChange={(e) => {
                                const uid = Number(e.target.value);
                                if (uid > 0) void linkExecutiveUser(ex.id, uid);
                              }}
                              className="mt-1 w-full border border-[#D3CDBD] px-2 py-1.5 font-sans text-xs text-[#171C19]"
                            >
                              <option value="">Not linked to an account</option>
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.fullName} ({u.email})
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] text-xs font-mono text-[#5C5E53]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Student</th>
                          <th className="px-4 py-3 font-medium">Track</th>
                          <th className="px-4 py-3 font-medium">Assigned Executive</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE8DE]">
                        {users.map((st) => (
                          <tr key={st.id}>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#171C19]">{st.fullName}</p>
                              <p className="text-xs text-[#6B6D61]">{st.email}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">{st.selectedTrackSlug}</td>
                            <td className="px-4 py-3">
                              <select
                                value={assignmentMap.get(st.id) ?? ''}
                                onChange={(e) => {
                                  const execId = Number(e.target.value);
                                  if (execId > 0) void assignStudent(st.id, execId);
                                }}
                                className="border border-[#D3CDBD] px-2.5 py-1.5 text-xs"
                              >
                                <option value="">Default Desk</option>
                                {executives.map((ex) => (
                                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MEMBERSHIPS */}
              {tab === 'memberships' && (
                <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] text-xs font-mono text-[#5C5E53]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Student</th>
                        <th className="px-4 py-3 font-medium">Progress</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Admin Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DE]">
                      {users.map((st) => {
                        const mem = membershipMap.get(st.id);
                        return (
                          <tr key={st.id}>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#171C19]">{st.fullName}</p>
                              <p className="text-xs text-[#6B6D61]">{st.email}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums">{mem?.progressPercent ?? 0}%</td>
                            <td className="px-4 py-3 text-xs capitalize text-[#45483F]">
                              {mem?.status === 'active_member' ? 'Active Member' : 'In Progress'}
                              {mem?.adminOverride ? ' (override)' : ''}
                            </td>
                            <td className="px-4 py-3">
                              {mem?.status === 'active_member' ? (
                                <span className="text-xs font-medium text-[#34452F]">Unlocked</span>
                              ) : (
                                <div className="flex flex-wrap gap-2">
                                  <input
                                    type="text"
                                    value={overrideReasons[st.id] || ''}
                                    onChange={(e) => setOverrideReasons((prev) => ({ ...prev, [st.id]: e.target.value }))}
                                    placeholder="Reason"
                                    className="w-36 border border-[#D3CDBD] px-2 py-1 text-xs"
                                  />
                                  <LoadingButton
                                    type="button"
                                    isLoading={busyKey === `mem-${st.id}`}
                                    loadingLabel="Granting..."
                                    spinnerTone="light"
                                    onClick={() => void overrideMembership(st.id)}
                                    className="bg-[#18251E] px-2.5 py-1 text-xs text-[#F3F0E8] whitespace-nowrap shrink-0"
                                  >
                                    Grant Active
                                  </LoadingButton>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* SUPPORT TICKETS */}
              {tab === 'support' && (
                <div className="space-y-4">
                  {tickets.length === 0 ? (
                    <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 text-sm text-[#6B6D61]">
                      No student support requests yet.
                    </div>
                  ) : (
                    tickets.map((t) => {
                      const owner = studentMap.get(t.userId);
                      return (
                        <div key={t.id} className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <h3 className="font-medium text-[#171C19]">{t.subject}</h3>
                              <p className="text-xs text-[#6B6D61]">
                                {owner ? `${owner.fullName} (${owner.email})` : `User #${t.userId}`}
                              </p>
                            </div>
                            <span className="font-mono text-xs capitalize text-[#7C6A34]">
                              {t.status} · {new Date(t.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-[#45483F]">{t.message}</p>

                          {t.replies && t.replies.length > 0 && (
                            <div className="mt-3 space-y-2 border-t border-[#ECE8DE] pt-3">
                              {t.replies.map((r) => (
                                <div key={r.id} className="bg-[#F3F0E8] px-3 py-2 text-xs">
                                  <span className="font-mono font-medium uppercase text-[#18251E]">{r.authorRole}</span>
                                  <span className="mx-1.5 text-[#9CA59A]">·</span>
                                  <span className="text-[#5C5E53]">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                                  <p className="mt-1 text-[#171C19]">{r.message}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={ticketReplies[t.id] || ''}
                              onChange={(e) => setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))}
                              placeholder="Write admin response..."
                              className="min-w-[220px] flex-1 border border-[#D3CDBD] px-3 py-1.5 text-xs"
                            />
                            <LoadingButton
                              type="button"
                              isLoading={busyKey === `ticket-${t.id}-rep`}
                              loadingLabel="Sending..."
                              onClick={() => void replyTicket(t.id, false)}
                              className="border border-[#18251E] px-3 py-1.5 text-xs font-medium text-[#18251E]"
                            >
                              Send Reply
                            </LoadingButton>
                            <LoadingButton
                              type="button"
                              isLoading={busyKey === `ticket-${t.id}-res`}
                              loadingLabel="Resolving..."
                              spinnerTone="light"
                              onClick={() => void replyTicket(t.id, true)}
                              className="bg-[#18251E] px-3 py-1.5 text-xs font-medium text-[#F3F0E8]"
                            >
                              Reply &amp; Resolve
                            </LoadingButton>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* VIDEOS */}
              {tab === 'videos' && (
                <div className="space-y-6">
                  <form onSubmit={addVideo} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'video-add'} label="Verifying and publishing video..." />
                    <h3 className="font-display text-xl font-medium">Curate YouTube Video</h3>
                    <input required placeholder="Video title" value={vTitle} onChange={(e) => setVTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input required type="url" placeholder="https://www.youtube.com/watch?v=..." value={vUrl} onChange={(e) => setVUrl(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input required placeholder="Channel name" value={vChannel} onChange={(e) => setVChannel(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="Category" value={vCat} onChange={(e) => setVCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <select value={vTrack} onChange={(e) => setVTrack(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="all">All Tracks</option>
                        {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                      </select>
                    </div>
                    <textarea required rows={2} placeholder="Why this video helps aspirants" value={vDesc} onChange={(e) => setVDesc(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'video-add'}
                      loadingLabel="Publishing..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      Verify &amp; Publish Video
                    </LoadingButton>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DDD8CB] bg-[#FFFFFF] px-4 py-3">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="sb-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      <input
                        type="search"
                        value={videoSearch}
                        onChange={(e) => setVideoSearch(e.target.value)}
                        placeholder="Filter videos by title, channel, category, or track..."
                        className="w-full border border-[#D3CDBD] py-1.5 pl-9 pr-3 text-xs"
                      />
                    </div>
                    <span className="font-mono text-xs text-[#6B6D61] tabular-nums">
                      {filteredVideos.length} / {videos.length}
                    </span>
                  </div>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {filteredVideos.map((v) => (
                      <div key={v.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#171C19] truncate">{v.title}</p>
                          <p className="font-mono text-xs text-[#6B6D61]">
                            {v.channelName} · {v.category} · {v.trackSlug} · Verified {v.lastVerifiedAt}
                          </p>
                        </div>
                        {renderDeleteControl(`video-${v.id}`, `/api/admin/videos/${v.id}`, v.title, true)}
                      </div>
                    ))}
                    {filteredVideos.length === 0 && (
                      <div className="p-6 text-center text-xs text-[#6B6D61]">No videos match your search.</div>
                    )}
                  </div>
                </div>
              )}

              {/* PDF LIBRARY */}
              {tab === 'pdfs' && (
                <div className="space-y-6">
                  <form onSubmit={uploadPdf} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'pdf-add'} label="Uploading PDF resource to library..." />
                    <h3 className="font-display text-xl font-medium">Upload Study PDF</h3>
                    <input required placeholder="Resource title" value={pTitle} onChange={(e) => setPTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <textarea required rows={2} placeholder="Description" value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input value={pCat} onChange={(e) => setPCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" placeholder="Category" />
                      <select value={pTrack} onChange={(e) => setPTrack(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="all">All Tracks</option>
                        {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                      </select>
                      <input value={pSubject} onChange={(e) => setPSubject(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" placeholder="Subject slug" />
                    </div>
                    <input type="file" accept="application/pdf" onChange={(e) => setPFile(e.target.files?.[0] ?? null)} className="text-xs" />
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'pdf-add'}
                      loadingLabel="Uploading..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      <Upload className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Publish PDF
                    </LoadingButton>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DDD8CB] bg-[#FFFFFF] px-4 py-3">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="sb-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      <input
                        type="search"
                        value={pdfSearch}
                        onChange={(e) => setPdfSearch(e.target.value)}
                        placeholder="Filter PDFs by title, category, or track..."
                        className="w-full border border-[#D3CDBD] py-1.5 pl-9 pr-3 text-xs"
                      />
                    </div>
                    <span className="font-mono text-xs text-[#6B6D61] tabular-nums">
                      {filteredPdfs.length} / {materials.length}
                    </span>
                  </div>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {filteredPdfs.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#171C19] truncate">{m.title}</p>
                          <p className="font-mono text-xs text-[#6B6D61] tabular-nums">
                            {m.category} · {m.trackSlug} · {m.downloadCount} downloads
                          </p>
                        </div>
                        {renderDeleteControl(`pdf-${m.id}`, `/api/admin/materials/${m.id}`, m.title, true)}
                      </div>
                    ))}
                    {filteredPdfs.length === 0 && (
                      <div className="p-6 text-center text-xs text-[#6B6D61]">No PDFs match your search.</div>
                    )}
                  </div>
                </div>
              )}

              {/* HISTORY ARCHIVE */}
              {tab === 'history' && (
                <div className="space-y-6">
                  <form onSubmit={saveArticle} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'history-add'} label="Publishing history chapter..." />
                    <h3 className="font-display text-xl font-medium">Publish Verified History Chapter</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required placeholder="Article title" value={hTitle} onChange={(e) => setHTitle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="Era label (e.g. 1965 – 1971)" value={hEra} onChange={(e) => setHEra(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </div>
                    <input required placeholder="Short introduction" value={hIntro} onChange={(e) => setHIntro(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <textarea required rows={4} placeholder="Full verified historical explanation..." value={hBody} onChange={(e) => setHBody(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input required placeholder="Verified dates" value={hDates} onChange={(e) => setHDates(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input required placeholder="Historical background" value={hBg} onChange={(e) => setHBg(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input required placeholder="Why it was important" value={hSig} onChange={(e) => setHSig(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input required placeholder="Fact vs interpretation distinction" value={hFact} onChange={(e) => setHFact(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'history-add'}
                      loadingLabel="Publishing..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      Publish Chapter
                    </LoadingButton>
                  </form>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {articles.map((art) => (
                      <div key={art.id} className="flex items-start justify-between gap-4 px-4 py-3.5 text-sm">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] text-[#7C6A34]">{art.eraLabel} · {art.readMinutes} min read</p>
                          <p className="font-medium text-[#171C19]">{art.title}</p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[#54574D]">{art.introduction}</p>
                        </div>
                        {renderDeleteControl(`hist-${art.id}`, `/api/admin/history/${art.id}`, art.title, true)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MEDIA LIBRARY */}
              {tab === 'media' && (
                <div className="space-y-6">
                  <form onSubmit={uploadMedia} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'media-add'} label="Uploading media asset..." />
                    <h3 className="font-display text-xl font-medium">Add Photography Asset</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required placeholder="Image title" value={mTitle} onChange={(e) => setMTitle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <select value={mCat} onChange={(e) => setMCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="homepage">Homepage</option>
                        <option value="tracks">Recruitment Tracks</option>
                        <option value="history">Army History</option>
                        <option value="physical_training">Physical Training</option>
                        <option value="learning">Learning</option>
                      </select>
                    </div>
                    <input placeholder="Or paste verified image URL" value={mUrl} onChange={(e) => setMUrl(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <input type="file" accept="image/*" onChange={(e) => setMFile(e.target.files?.[0] ?? null)} className="text-xs" />
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'media-add'}
                      loadingLabel="Uploading..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      <Upload className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Add to Visual Library
                    </LoadingButton>
                  </form>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {mediaLibrary.map((m) => (
                      <div key={m.id} className="sb-card border border-[#DDD8CB] bg-[#FFFFFF] p-3">
                        <div className="overflow-hidden">
                          <img
                            src={m.imageUrl}
                            alt={m.altText}
                            referrerPolicy="no-referrer"
                            className="sb-img-zoom aspect-[4/3] w-full object-cover"
                          />
                        </div>
                        <div className="mt-2 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#171C19]">{m.title}</p>
                            <p className="font-mono text-[11px] text-[#6B6D61]">{m.category}</p>
                          </div>
                          {renderDeleteControl(`media-${m.id}`, `/api/admin/media/${m.id}`, m.title, true)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TRACK IMAGES */}
              {tab === 'tracks' && (
                <div className="space-y-4">
                  {tracks.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#DDD8CB] bg-[#FFFFFF] p-4">
                      <div>
                        <p className="font-medium text-[#171C19]">{t.title}</p>
                        <p className="font-mono text-xs text-[#6B6D61]">{t.cardImage || t.visualVariant}</p>
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = new FormData(e.currentTarget).get('img');
                          if (typeof val === 'string' && val.trim()) void updateTrackImage(t.id, val.trim());
                        }}
                        className="flex flex-wrap gap-2"
                      >
                        <input name="img" placeholder="/uploads/images/... or URL" className="w-64 border border-[#D3CDBD] px-3 py-1.5 text-xs" />
                        <LoadingButton
                          type="submit"
                          isLoading={busyKey === `track-${t.id}`}
                          loadingLabel="Saving..."
                          spinnerTone="light"
                          className="bg-[#18251E] px-3 py-1.5 text-xs text-[#F3F0E8]"
                        >
                          Replace Image
                        </LoadingButton>
                      </form>
                    </div>
                  ))}
                </div>
              )}

              {/* FAQs & DOCUMENT CHECKLIST */}
              {tab === 'faqs_checklist' && (
                <div className="space-y-10">
                  {/* FAQs */}
                  <section className="space-y-4">
                    <form onSubmit={createFaq} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <FormSubmitBar active={busyKey === 'faq-add'} label="Publishing FAQ..." />
                      <h3 className="font-display text-xl font-medium">Add Frequently Asked Question</h3>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input required placeholder="Category" value={fCat} onChange={(e) => setFCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                        <input required placeholder="Question" value={fQuestion} onChange={(e) => setFQuestion(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2" />
                      </div>
                      <textarea required rows={3} placeholder="Verified answer..." value={fAnswer} onChange={(e) => setFAnswer(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <LoadingButton
                        type="submit"
                        isLoading={busyKey === 'faq-add'}
                        loadingLabel="Saving..."
                        spinnerTone="light"
                        className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                      >
                        Add FAQ
                      </LoadingButton>
                    </form>

                    <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                      {faqs.map((f) => (
                        <div key={f.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                          <div>
                            <p className="font-mono text-[11px] text-[#7C6A34]">{f.category}</p>
                            <p className="font-medium text-[#171C19]">{f.question}</p>
                            <p className="mt-0.5 text-xs text-[#54574D]">{f.answer}</p>
                          </div>
                          {renderDeleteControl(`faq-${f.id}`, `/api/admin/faqs/${f.id}`, f.question, true)}
                        </div>
                      ))}
                      {faqs.length === 0 && (
                        <div className="p-6 text-center text-xs text-[#6B6D61]">No FAQs published yet.</div>
                      )}
                    </div>
                  </section>

                  {/* Document Checklist */}
                  <section className="space-y-4 border-t border-[#DDD8CB] pt-8">
                    <form onSubmit={createChecklistItem} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                      <FormSubmitBar active={busyKey === 'checklist-add'} label="Adding document checklist item..." />
                      <h3 className="font-display text-xl font-medium">Add Rally Document Checklist Item</h3>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input required placeholder="Category" value={cCat} onChange={(e) => setCCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                        <input required placeholder="Document title" value={cTitle} onChange={(e) => setCTitle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm sm:col-span-2" />
                      </div>
                      <textarea required rows={2} placeholder="Instructions / format guidance" value={cDesc} onChange={(e) => setCDesc(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <label className="flex items-center gap-2 text-xs text-[#3F4239]">
                        <input type="checkbox" checked={cMandatory} onChange={(e) => setCMandatory(e.target.checked)} />
                        Mandatory document for verification
                      </label>
                      <LoadingButton
                        type="submit"
                        isLoading={busyKey === 'checklist-add'}
                        loadingLabel="Adding..."
                        spinnerTone="light"
                        className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                      >
                        Add Checklist Item
                      </LoadingButton>
                    </form>

                    <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                      {checklistItems.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                          <div>
                            <p className="font-mono text-[11px] text-[#7C6A34]">
                              {item.category} · {item.isMandatory ? 'Mandatory' : 'Optional'}
                            </p>
                            <p className="font-medium text-[#171C19]">{item.title}</p>
                            <p className="mt-0.5 text-xs text-[#54574D]">{item.description}</p>
                          </div>
                          {renderDeleteControl(`chk-${item.id}`, `/api/admin/checklist/${item.id}`, item.title, true)}
                        </div>
                      ))}
                      {checklistItems.length === 0 && (
                        <div className="p-6 text-center text-xs text-[#6B6D61]">No checklist items yet.</div>
                      )}
                    </div>
                  </section>
                </div>
              )}

              {/* WELCOME PAGE */}
              {tab === 'welcome' && (
                <form onSubmit={saveWelcome} className="max-w-3xl space-y-4 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                  <FormSubmitBar active={busyKey === 'welcome-save'} label="Saving welcome page copy..." />
                  <h3 className="font-display text-xl font-medium">Welcome Page Content</h3>
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Headline</span>
                    <input value={wHeadline} onChange={(e) => setWHeadline(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Subheadline</span>
                    <input value={wSub} onChange={(e) => setWSub(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Introduction Message</span>
                    <textarea rows={3} value={wIntro} onChange={(e) => setWIntro(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Guidance Note</span>
                    <textarea rows={2} value={wGuide} onChange={(e) => setWGuide(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs">
                    <span className="text-[#5C5E53]">Background Image Path / URL</span>
                    <input value={wBg} onChange={(e) => setWBg(e.target.value)} className="mt-1 w-full border border-[#D3CDBD] px-3 py-2 font-mono text-xs" />
                  </label>
                  <LoadingButton
                    type="submit"
                    isLoading={busyKey === 'welcome-save'}
                    loadingLabel="Saving..."
                    spinnerTone="light"
                    className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                  >
                    Save Welcome Content
                  </LoadingButton>
                </form>
              )}

              {/* NOTIFICATIONS */}
              {tab === 'notifications' && (
                <div className="space-y-6">
                  <form onSubmit={broadcastNotification} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'notif-add'} label="Publishing student notification..." />
                    <h3 className="font-display text-xl font-medium">Broadcast Student Notification</h3>
                    <input required placeholder="Notification title" value={nTitle} onChange={(e) => setNTitle(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <textarea required rows={3} placeholder="Message details..." value={nBody} onChange={(e) => setNBody(e.target.value)} className="w-full border border-[#D3CDBD] px-3 py-2 text-sm" />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input required placeholder="Category" value={nCat} onChange={(e) => setNCat(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <select value={nTrack} onChange={(e) => setNTrack(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="all">All Tracks</option>
                        {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                      </select>
                      <select value={nPriority} onChange={(e) => setNPriority(e.target.value as 'normal' | 'important')} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="normal">Normal</option>
                        <option value="important">Important</option>
                      </select>
                    </div>
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'notif-add'}
                      loadingLabel="Publishing..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      Publish Notification
                    </LoadingButton>
                  </form>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {notifications.map((n) => (
                      <div key={n.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                        <div>
                          <p className="font-mono text-xs text-[#7C6A34]">{n.category} · {n.trackSlug} · {n.priority}</p>
                          <p className="font-medium text-[#171C19]">{n.title}</p>
                          <p className="text-xs text-[#54574D]">{n.body}</p>
                        </div>
                        {renderDeleteControl(`notif-${n.id}`, `/api/admin/notifications/${n.id}`, n.title)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* EXAM DATES */}
              {tab === 'exams' && (
                <div className="space-y-6">
                  <form onSubmit={addExamDate} className="max-w-3xl space-y-3 border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                    <FormSubmitBar active={busyKey === 'exam-add'} label="Saving exam date..." />
                    <h3 className="font-display text-xl font-medium">Manage Recruitment Exam Dates</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input required placeholder="Exam / Rally title" value={exTitle} onChange={(e) => setExTitle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required placeholder="Cycle label (e.g. 2027 Phase I)" value={exCycle} onChange={(e) => setExCycle(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <select value={exTrack} onChange={(e) => setExTrack(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm">
                        <option value="all">All Tracks</option>
                        {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                      </select>
                      <input required type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 font-mono text-sm" />
                      <input required placeholder="Registration window" value={exWindow} onChange={(e) => setExWindow(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                      <input required type="url" placeholder="Official URL" value={exUrl} onChange={(e) => setExUrl(e.target.value)} className="border border-[#D3CDBD] px-3 py-2 text-sm" />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#3F4239]">
                      <input type="checkbox" checked={exVerified} onChange={(e) => setExVerified(e.target.checked)} />
                      Verified against official notification
                    </label>
                    <LoadingButton
                      type="submit"
                      isLoading={busyKey === 'exam-add'}
                      loadingLabel="Saving..."
                      spinnerTone="light"
                      className="bg-[#18251E] px-5 py-2 text-xs font-medium text-[#F3F0E8]"
                    >
                      Save Exam Date
                    </LoadingButton>
                  </form>

                  <div className="divide-y divide-[#ECE8DE] border border-[#DDD8CB] bg-[#FFFFFF]">
                    {examDates.map((ex) => (
                      <div key={ex.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                        <div>
                          <p className="font-medium text-[#171C19]">{ex.title}</p>
                          <p className="font-mono text-xs text-[#6B6D61]">
                            {ex.examDate} · {ex.trackSlug} · {ex.isVerified ? 'Verified' : 'Indicative'}
                          </p>
                        </div>
                        {renderDeleteControl(`exam-${ex.id}`, `/api/admin/exam-dates/${ex.id}`, ex.title, true)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AUDIT LOGS */}
              {tab === 'audit' && (
                <div className="overflow-x-auto border border-[#DDD8CB] bg-[#FFFFFF]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#DDD8CB] bg-[#EFECE3] text-xs font-mono text-[#5C5E53]">
                      <tr>
                        <th className="px-4 py-3 font-medium">When</th>
                        <th className="px-4 py-3 font-medium">Actor</th>
                        <th className="px-4 py-3 font-medium">Action</th>
                        <th className="px-4 py-3 font-medium">Target</th>
                        <th className="px-4 py-3 font-medium">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DE]">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-sm text-[#6B6D61]">
                            No admin audit entries recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#6B6D61] whitespace-nowrap">
                              {new Date(log.createdAt).toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#171C19]">{log.actorEmail}</td>
                            <td className="px-4 py-3 font-mono text-xs text-[#34452F]">{log.action}</td>
                            <td className="px-4 py-3 font-mono text-xs text-[#54574D]">{log.target}</td>
                            <td className="px-4 py-3 text-xs text-[#54574D]">{log.detail}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileText,
  GraduationCap,
  Landmark,
  Menu,
  MessageCircle,
  Scale,
  ShieldCheck,
  Target,
  TrendingUp,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import { SB_ICON_STROKE } from './components/Icon.tsx';
import type {
  ActivityHistoryItem,
  AppRoute,
  Bookmark,
  BootstrapData,
  DailyTargets,
  EligibilityCheckRecord,
  ExecutiveItem,
  MembershipRecord,
  NotificationItem,
  OnboardingProgress,
  PdfLogItem,
  UserDocumentStatus,
  UserProfile,
  WatchHistoryItem,
} from './types.ts';
import { HomeView } from './components/HomeView.tsx';
import { WelcomePage } from './components/WelcomePage.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { TracksView } from './components/TracksView.tsx';
import { RecruitmentAssistanceView } from './components/RecruitmentAssistanceView.tsx';
import { ExecutiveDashboardView } from './components/ExecutiveDashboardView.tsx';
import { EligibilityView } from './components/EligibilityView.tsx';
import { GuidesView } from './components/GuidesView.tsx';
import { LibraryView } from './components/LibraryView.tsx';
import { VideoLibraryView } from './components/VideoLibraryView.tsx';
import { ProgressReportView } from './components/ProgressReportView.tsx';
import { LearningCentreView } from './components/LearningCentreView.tsx';
import { ExamCentreView } from './components/ExamCentreView.tsx';
import { FounderView } from './components/FounderView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { IconGalleryView } from './components/IconGalleryView.tsx';
import { BattalionPreloader, CardGridSkeleton, PageTransitionBar } from './components/LoadingSystem.tsx';
import { initScrollReveals } from './lib/motion.ts';

const DEFAULT_TARGETS: DailyTargets = {
  plannedStudyMinutes: 300,
  targetRunKm: 5,
  targetPushups: 50,
  weeklyRevisionMinutes: 240,
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    const view = new URLSearchParams(window.location.search).get('view');
    if (view === 'icons') return 'icons';
    if (view === 'admin') return 'admin';
    return 'home';
  });
  const [routeOpts, setRouteOpts] = useState<{ trackSlug?: string; articleSlug?: string; section?: string }>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<'recruitment' | 'learning' | 'about' | null>(null);
  const [pageSwitching, setPageSwitching] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);

  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingProgress | null>(null);
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>([]);
  const [recentPdfLogs, setRecentPdfLogs] = useState<PdfLogItem[]>([]);
  const [activityHistory, setActivityHistory] = useState<ActivityHistoryItem[]>([]);
  const [membership, setMembership] = useState<MembershipRecord | null>(null);
  const [assignedExecutive, setAssignedExecutive] = useState<ExecutiveItem | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [documentStatuses, setDocumentStatuses] = useState<UserDocumentStatus[]>([]);
  const [eligibilityHistory, setEligibilityHistory] = useState<EligibilityCheckRecord[]>([]);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  async function fetchBootstrap() {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load content.');
      setBootstrap(data);
      setBootError(null);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to reach server.');
    }
  }

  async function fetchMe(redirectAfterSignIn = false) {
    try {
      const res = await authFetch('/api/auth/me');
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
      setOnboarding(data.onboarding);
      setTargets(data.targets ?? DEFAULT_TARGETS);
      setBookmarks(data.bookmarks ?? []);
      setWatchHistory(data.watchHistory ?? []);
      setRecentPdfLogs(data.recentPdfLogs ?? []);
      setActivityHistory(data.activityHistory ?? []);
      setMembership(data.membership ?? null);
      setAssignedExecutive(data.assignedExecutive ?? null);
      setNotifications(data.notifications ?? []);
      setDocumentStatuses(data.documentStatuses ?? []);
      setEligibilityHistory(data.eligibilityHistory ?? []);

      if (redirectAfterSignIn) {
        if (!data.user.isFirstTimeOnboardingDone) {
          setRoute('welcome');
        } else {
          setRoute('dashboard');
        }
      }
    } catch {
      // Keep user signed-out state silently on network hiccup
    }
  }

  useEffect(() => {
    void fetchBootstrap();
    let initialAuthHandled = false;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        void fetchMe(initialAuthHandled);
      } else {
        setUser(null);
        setOnboarding(null);
        setBookmarks([]);
        setWatchHistory([]);
        setRecentPdfLogs([]);
        setActivityHistory([]);
        setMembership(null);
        setAssignedExecutive(null);
        setNotifications([]);
        setDocumentStatuses([]);
        setEligibilityHistory([]);
      }
      initialAuthHandled = true;
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  // Re-initialize lightweight IntersectionObserver reveals whenever view or bootstrap updates
  useEffect(() => {
    const cleanup = initScrollReveals();
    return cleanup;
  }, [route, bootstrap]);

  async function handleSignIn() {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
      setAuthNotice(null);
      await fetchMe(true);
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/cancelled-popup-request') {
        // Another popup request superseded or completed; do not show a distracting error banner.
        return;
      }
      if (code === 'auth/popup-closed-by-user') {
        setAuthNotice('Sign-in window was closed before completing.');
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthNotice('Sign-in popup was blocked by your browser. Please allow popups and try again.');
        return;
      }
      setAuthNotice(err instanceof Error ? err.message : 'Sign-in could not be completed. Please try again.');
    }
  }

  async function handleSignOut() {
    await logOut();
    setUser(null);
    setRoute('home');
  }

  function navigate(nextRoute: AppRoute, options: { trackSlug?: string; articleSlug?: string; section?: string } = {}) {
    if (nextRoute !== route) {
      setPageSwitching(true);
      window.setTimeout(() => setPageSwitching(false), 260);
    }
    setRoute(nextRoute);
    setRouteOpts(options);
    setMobileMenuOpen(false);
    setOpenMenu(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateToAnchor(anchorId: string) {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    if (route !== 'home') {
      setRoute('home');
      setRouteOpts({});
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else {
      document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleToggleBookmark(itemType: 'pdf' | 'video' | 'article', itemId: number) {
    if (!user) {
      void handleSignIn();
      return;
    }
    const res = await authFetch('/api/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType, itemId }),
    });
    if (res.ok) {
      await fetchMe(false);
    }
  }

  async function handleSelectUserTrack(trackSlug: string) {
    if (!user) {
      void handleSignIn();
      return;
    }
    const res = await authFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ selectedTrackSlug: trackSlug }),
    });
    if (res.ok) {
      await fetchMe(false);
    }
  }

  const isTransparentHeroHeader = route === 'home' && !scrolled && !mobileMenuOpen;

  const recruitmentItems: Array<{ label: string; desc: string; icon: LucideIcon; action: () => void }> = [
    { label: 'All Recruitment Tracks', desc: '7 Army entry roles & roadmaps', icon: Compass, action: () => navigate('tracks') },
    { label: 'Recruitment Assistance', desc: 'Guided form support & checklist', icon: ShieldCheck, action: () => navigate('assistance') },
    { label: 'Eligibility Checker', desc: 'Age, education & BMI screening', icon: Scale, action: () => navigate('eligibility') },
    { label: 'Admit Card Centre', desc: 'Call letter notices & guidance', icon: FileCheck2, action: () => navigate('assistance', { section: 'admit' }) },
  ];

  const learningItems: Array<{ label: string; desc: string; icon: LucideIcon; action: () => void }> = [
    { label: 'Learning Centre', desc: 'Lessons, question bank & progress', icon: GraduationCap, action: () => navigate('learning') },
    { label: 'Mock Exams & Analytics', desc: 'Timed tests, results & reports', icon: Target, action: () => navigate('exams') },
    { label: 'PDF Study Library', desc: 'Syllabi, handbooks & blueprints', icon: FileText, action: () => navigate('library') },
    { label: 'Video Lessons', desc: 'Curated lectures & watch tracker', icon: Video, action: () => navigate('videos') },
    { label: 'Guides & Checklist', desc: 'Medical norms & document list', icon: ClipboardCheck, action: () => navigate('guides') },
    { label: 'Daily Progress Report', desc: 'Study hours & running analytics', icon: TrendingUp, action: () => navigate('progress') },
  ];

  const aboutItems: Array<{ label: string; desc: string; icon: LucideIcon; action: () => void }> = [
    { label: 'About Platform', desc: 'Purpose, clarity & ten questions', icon: BookOpen, action: () => navigateToAnchor('about-platform') },
    { label: 'Founder — Karan Mishra', desc: 'Journey & Army recruitment stages', icon: UserRound, action: () => navigate('founder') },
    { label: 'Ask the Founder', desc: 'Direct WhatsApp, email & question form', icon: MessageCircle, action: () => navigate('founder', { section: 'contact' }) },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F0E8] text-[#171C19]">
      <BattalionPreloader isDataReady={Boolean(bootstrap)} hasError={Boolean(bootError)} />
      <PageTransitionBar active={pageSwitching} />
      {/* Fixed 3-Zone Transparent-to-Solid Navigation Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
          isTransparentHeroHeader
            ? 'border-transparent bg-gradient-to-b from-[#171C19]/80 to-transparent text-[#F3F0E8]'
            : 'border-[#435344]/65 bg-[#18251E]/95 text-[#F3F0E8] backdrop-blur-md shadow-sm'
        }`}
      >
        <div
          ref={navRef}
          className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6"
        >
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg font-semibold tracking-tight text-[#F3F0E8] transition-colors hover:text-[#D6C7A5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B69A61] whitespace-nowrap shrink-0"
          >
            Sangharsh Battalion
          </button>

          {/* Zone 2: 5 concise single-line nav links with accessible dropdowns */}
          <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
            {/* Recruitment dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'recruitment'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'recruitment' ? null : 'recruitment'))}
                data-active={route === 'tracks' || route === 'assistance' || route === 'eligibility'}
                className={`sb-nav-link inline-flex items-center gap-1 py-1 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61] ${
                  route === 'tracks' || route === 'assistance' || route === 'eligibility'
                    ? 'text-[#D6C7A5]'
                    : 'text-[#E5E1D6] hover:text-[#F3F0E8]'
                }`}
              >
                Recruitment
                <ChevronDown
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                  className={`sb-icon h-4 w-4 ${
                    openMenu === 'recruitment' ? 'rotate-180 text-[#B69A61]' : 'text-[#F3F0E8]'
                  }`}
                />
              </button>

              {openMenu === 'recruitment' && (
                <div
                  role="menu"
                  className="sb-dropdown-enter absolute left-0 top-full mt-3 w-72 border border-[#435344] bg-[#18251E] py-2 shadow-xl"
                >
                  {recruitmentItems.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={item.label}
                        role="menuitem"
                        type="button"
                        onClick={item.action}
                        className="group flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#1F3327] focus-visible:bg-[#1F3327] focus-visible:outline-none"
                      >
                        <ItemIcon
                          strokeWidth={SB_ICON_STROKE}
                          aria-hidden="true"
                          className="sb-icon mt-0.5 h-5 w-5 shrink-0 text-[#74836A] group-hover:text-[#B69A61]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-[#F3F0E8]">{item.label}</span>
                          <span className="mt-0.5 block text-xs text-[#9CA59A]">{item.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Learning dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'learning'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'learning' ? null : 'learning'))}
                data-active={route === 'learning' || route === 'exams' || route === 'library' || route === 'videos' || route === 'guides' || route === 'progress'}
                className={`sb-nav-link inline-flex items-center gap-1 py-1 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61] ${
                  route === 'learning' || route === 'exams' || route === 'library' || route === 'videos' || route === 'guides' || route === 'progress'
                    ? 'text-[#D6C7A5]'
                    : 'text-[#E5E1D6] hover:text-[#F3F0E8]'
                }`}
              >
                Learning
                <ChevronDown
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                  className={`sb-icon h-4 w-4 ${
                    openMenu === 'learning' ? 'rotate-180 text-[#B69A61]' : 'text-[#F3F0E8]'
                  }`}
                />
              </button>

              {openMenu === 'learning' && (
                <div
                  role="menu"
                  className="sb-dropdown-enter absolute left-0 top-full mt-3 w-72 border border-[#435344] bg-[#18251E] py-2 shadow-xl"
                >
                  {learningItems.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={item.label}
                        role="menuitem"
                        type="button"
                        onClick={item.action}
                        className="group flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#1F3327] focus-visible:bg-[#1F3327] focus-visible:outline-none"
                      >
                        <ItemIcon
                          strokeWidth={SB_ICON_STROKE}
                          aria-hidden="true"
                          className="sb-icon mt-0.5 h-5 w-5 shrink-0 text-[#74836A] group-hover:text-[#B69A61]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-[#F3F0E8]">{item.label}</span>
                          <span className="mt-0.5 block text-xs text-[#9CA59A]">{item.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('history')}
              data-active={route === 'history'}
              className={`sb-nav-link py-1 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61] ${
                route === 'history' ? 'text-[#D6C7A5]' : 'text-[#E5E1D6] hover:text-[#F3F0E8]'
              }`}
            >
              History
            </button>

            <button
              type="button"
              onClick={() => navigate('assistance', { section: 'updates' })}
              className="sb-nav-link py-1 text-sm font-medium text-[#E5E1D6] hover:text-[#F3F0E8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61]"
            >
              Updates
            </button>

            {/* About dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'about'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu((m) => (m === 'about' ? null : 'about'))}
                data-active={route === 'founder'}
                className={`sb-nav-link inline-flex items-center gap-1 py-1 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61] ${
                  route === 'founder' ? 'text-[#D6C7A5]' : 'text-[#E5E1D6] hover:text-[#F3F0E8]'
                }`}
              >
                About
                <ChevronDown
                  strokeWidth={SB_ICON_STROKE}
                  aria-hidden="true"
                  className={`sb-icon h-4 w-4 ${
                    openMenu === 'about' ? 'rotate-180 text-[#B69A61]' : 'text-[#F3F0E8]'
                  }`}
                />
              </button>

              {openMenu === 'about' && (
                <div
                  role="menu"
                  className="sb-dropdown-enter absolute right-0 top-full mt-3 w-72 border border-[#435344] bg-[#18251E] py-2 shadow-xl"
                >
                  {aboutItems.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={item.label}
                        role="menuitem"
                        type="button"
                        onClick={item.action}
                        className="group flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#1F3327] focus-visible:bg-[#1F3327] focus-visible:outline-none"
                      >
                        <ItemIcon
                          strokeWidth={SB_ICON_STROKE}
                          aria-hidden="true"
                          className="sb-icon mt-0.5 h-5 w-5 shrink-0 text-[#74836A] group-hover:text-[#B69A61]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-[#F3F0E8]">{item.label}</span>
                          <span className="mt-0.5 block text-xs text-[#9CA59A]">{item.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Single Primary Action (+ subtle Login text link when signed out) */}
          <div className="flex items-center gap-4 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5 shrink-0">
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="sb-btn hidden items-center gap-1.5 border border-[#B69A61]/80 bg-[#1F3327]/75 px-3.5 py-2 text-xs font-semibold tracking-[0.04em] text-[#D6C7A5] hover:bg-[#B69A61] hover:text-[#171C19] sm:inline-flex whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-3.5 w-3.5" />
                    Admin Panel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="sb-btn bg-[#B69A61] px-4 py-2 text-xs font-semibold tracking-[0.04em] text-[#171C19] hover:bg-[#D6C7A5] whitespace-nowrap shrink-0"
                >
                  Dashboard
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="hidden text-xs font-medium text-[#E5E1D6] transition-colors hover:text-[#D6C7A5] sm:inline-block whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69A61]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="sb-btn bg-[#B69A61] px-4 py-2 text-xs font-semibold tracking-[0.04em] text-[#171C19] hover:bg-[#D6C7A5] whitespace-nowrap shrink-0"
                >
                  Join Now
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 text-[#F3F0E8] transition-colors hover:text-[#B69A61] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-6 w-6" />
              ) : (
                <Menu strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="sb-mobile-menu border-t border-[#435344] bg-[#18251E] px-6 py-4 lg:hidden"
          >
            <div className="flex flex-col divide-y divide-[#435344]/50">
              <div className="pb-3">
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-[#B69A61]">
                  Recruitment
                </p>
                {recruitmentItems.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="flex w-full items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                    >
                      <ItemIcon strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="py-3">
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-[#B69A61]">
                  Learning Centre
                </p>
                {learningItems.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="flex w-full items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                    >
                      <ItemIcon strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="pt-3 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => navigate('history')}
                  className="flex items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                >
                  <Landmark strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                  <span>Army History</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('assistance', { section: 'updates' })}
                  className="flex items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                >
                  <BookOpen strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                  <span>Defence News &amp; Updates</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('founder')}
                  className="flex items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                >
                  <UserRound strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                  <span>Founder — Karan Mishra</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('founder', { section: 'contact' })}
                  className="flex items-center gap-3 py-2 text-left text-sm font-medium text-[#F3F0E8] hover:text-[#D6C7A5]"
                >
                  <MessageCircle strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#74836A]" />
                  <span>Ask the Founder</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateToAnchor('about-platform')}
                  className="py-2 text-left text-sm font-medium text-[#D6C7A5] hover:text-[#F3F0E8]"
                >
                  About Platform
                </button>
                <button
                  type="button"
                  onClick={() => navigateToAnchor('contact-footer')}
                  className="py-2 text-left text-sm font-medium text-[#D6C7A5] hover:text-[#F3F0E8]"
                >
                  Contact
                </button>
                {user?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="mt-2 inline-flex items-center gap-2 bg-[#B69A61] px-3 py-2 text-left text-sm font-semibold text-[#171C19] hover:bg-[#D6C7A5]"
                  >
                    <ShieldCheck strokeWidth={SB_ICON_STROKE} aria-hidden="true" className="h-5 w-5 shrink-0 text-[#171C19]" />
                    <span>Admin Panel</span>
                  </button>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {authNotice && (
        <div
          role="alert"
          className={`relative flex items-center justify-center gap-3 border-b border-[#B94B45]/35 bg-[#FBF2F2] px-6 py-2.5 text-center text-xs text-[#7A2323] sb-cmd-banner-enter ${
            route === 'home' ? 'mt-16' : 'pt-20'
          }`}
        >
          <span>{authNotice}</span>
          <button
            type="button"
            onClick={() => setAuthNotice(null)}
            aria-label="Dismiss notice"
            className="inline-flex h-5 w-5 items-center justify-center border border-[#B94B45]/30 text-[#7A2323] transition-transform duration-200 hover:scale-105 hover:bg-[#7A2323] hover:text-[#FBF2F2]"
          >
            <X className="h-3 w-3" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Viewport — seamless bleed under fixed transparent header on home */}
      <main key={route} className={`sb-page-enter flex-1 ${route === 'home' ? '' : 'pt-16'}`}>
        {bootError && (
          <div className="mx-auto max-w-4xl px-6 py-16 text-center">
            <p className="text-sm text-[#7A2323]">{bootError}</p>
            <button
              type="button"
              onClick={() => void fetchBootstrap()}
              className="mt-4 bg-[#2A3B24] px-4 py-2 text-xs text-[#F6F4EE]"
            >
              Retry Loading
            </button>
          </div>
        )}

        {!bootstrap && !bootError && (
          <div className="mx-auto max-w-6xl px-6 py-24">
            <p className="mb-6 font-mono text-xs tracking-wider text-[#5C5E53]">
              Preparing archives and preparation guides...
            </p>
            <CardGridSkeleton count={6} label="Loading Sangharsh Battalion archives and preparation guides" />
          </div>
        )}

        {bootstrap && route === 'home' && (
          <HomeView
            tracks={bootstrap.tracks}
            articles={bootstrap.historyArticles}
            mediaLibrary={bootstrap.mediaLibrary}
            user={user}
            onNavigate={navigate}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {bootstrap && route === 'welcome' && user && (
          <WelcomePage
            user={user}
            onboarding={onboarding}
            welcome={bootstrap.welcomeContent}
            tracks={bootstrap.tracks}
            onNavigate={navigate}
            onUserUpdated={(updatedUser, updatedOnboarding) => {
              setUser(updatedUser);
              setOnboarding(updatedOnboarding);
            }}
          />
        )}

        {bootstrap && route === 'welcome' && !user && (
          <div className="mx-auto max-w-3xl px-6 py-24 text-center">
            <h1 className="font-display text-3xl font-semibold text-[#1A1C16]">Begin Your Personalized Welcome</h1>
            <p className="mt-3 text-sm text-[#54574D]">Sign in to experience the guided six-step induction briefing.</p>
            <button type="button" onClick={() => void handleSignIn()} className="mt-6 bg-[#2A3B24] px-6 py-3 text-sm text-[#F6F4EE]">
              Sign In with Google
            </button>
          </div>
        )}

        {bootstrap && route === 'history' && (
          <HistoryView
            categories={bootstrap.historyCategories}
            articles={bootstrap.historyArticles}
            timeline={bootstrap.historyTimeline}
            bookmarks={bookmarks}
            initialArticleSlug={routeOpts.articleSlug}
            onToggleBookmark={(type, id) => void handleToggleBookmark(type, id)}
          />
        )}

        {bootstrap && route === 'tracks' && (
          <TracksView
            tracks={bootstrap.tracks}
            roadmaps={bootstrap.roadmaps}
            initialTrackSlug={routeOpts.trackSlug}
            initialSection={routeOpts.section}
            onNavigate={navigate}
            onSelectUserTrack={(slug) => void handleSelectUserTrack(slug)}
            userTrackSlug={user?.selectedTrackSlug}
          />
        )}

        {bootstrap && route === 'assistance' && (
          <RecruitmentAssistanceView
            user={user}
            categories={bootstrap.recruitmentCategories}
            plans={bootstrap.subscriptionPlans}
            updates={bootstrap.recruitmentUpdates}
            admitAlerts={bootstrap.admitCardAlerts}
            paymentsConfigured={bootstrap.paymentsConfigured}
            initialTab={routeOpts.section}
            onSignIn={() => void handleSignIn()}
            onNavigate={navigate}
          />
        )}

        {bootstrap && route === 'executive' && user && (
          <ExecutiveDashboardView />
        )}

        {bootstrap && route === 'eligibility' && (
          <EligibilityView
            isSignedIn={Boolean(user)}
            history={eligibilityHistory}
            onNavigate={navigate}
            onSaved={() => void fetchMe(false)}
          />
        )}

        {bootstrap && route === 'guides' && (
          <GuidesView
            examDates={bootstrap.examDates}
            faqs={bootstrap.faqs}
            documents={bootstrap.documentChecklistItems}
            documentStatuses={documentStatuses}
            isSignedIn={Boolean(user)}
            onDocUpdated={() => void fetchMe(false)}
          />
        )}

        {bootstrap && route === 'library' && (
          <LibraryView
            materials={bootstrap.studyMaterials}
            tracks={bootstrap.tracks}
            subjects={bootstrap.subjects}
            bookmarks={bookmarks}
            recentPdfLogs={recentPdfLogs}
            initialTrackSlug={routeOpts.trackSlug}
            isSignedIn={Boolean(user)}
            onToggleBookmark={(type, id) => void handleToggleBookmark(type, id)}
            onActivityLogged={() => {
              void fetchBootstrap();
              void fetchMe(false);
            }}
          />
        )}

        {bootstrap && route === 'videos' && (
          <VideoLibraryView
            videos={bootstrap.youtubeVideos}
            tracks={bootstrap.tracks}
            bookmarks={bookmarks}
            watchHistory={watchHistory}
            initialTrackSlug={routeOpts.trackSlug}
            isSignedIn={Boolean(user)}
            onToggleBookmark={(type, id) => void handleToggleBookmark(type, id)}
            onWatchUpdated={() => void fetchMe(false)}
          />
        )}

        {bootstrap && route === 'progress' && (
          <ProgressReportView
            subjects={bootstrap.subjects}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onDataChanged={() => void fetchMe(false)}
          />
        )}

        {route === 'learning' && (
          <LearningCentreView
            isSignedIn={Boolean(user)}
            initialTrackSlug={routeOpts.trackSlug}
            initialTab={routeOpts.section === 'qbank' ? 'qbank' : 'lessons'}
            onSignIn={() => void handleSignIn()}
            onNavigate={navigate}
          />
        )}

        {route === 'exams' && (
          <ExamCentreView
            isSignedIn={Boolean(user)}
            initialTrackSlug={routeOpts.trackSlug}
            onSignIn={() => void handleSignIn()}
            onNavigate={navigate}
          />
        )}

        {route === 'founder' && (
          <FounderView
            initialSection={routeOpts.section}
            onNavigate={navigate}
          />
        )}

        {bootstrap && route === 'dashboard' && user && (
          <DashboardView
            user={user}
            targets={targets}
            tracks={bootstrap.tracks}
            bookmarks={bookmarks}
            recentPdfLogs={recentPdfLogs}
            activityHistory={activityHistory}
            membership={membership}
            assignedExecutive={assignedExecutive}
            notifications={notifications}
            examDates={bootstrap.examDates}
            onNavigate={navigate}
            onProfileUpdated={(updated) => setUser(updated)}
            onRefreshMe={() => void fetchMe(false)}
            onSignOut={() => void handleSignOut()}
          />
        )}

        {bootstrap && route === 'admin' && user?.role === 'admin' && (
          <AdminPanel
            currentUserId={user.id}
            welcome={bootstrap.welcomeContent}
            tracks={bootstrap.tracks}
            articles={bootstrap.historyArticles}
            mediaLibrary={bootstrap.mediaLibrary}
            materials={bootstrap.studyMaterials}
            videos={bootstrap.youtubeVideos}
            onRefresh={() => void fetchBootstrap()}
          />
        )}

        {route === 'admin' && (!user || user.role !== 'admin') && (
          <div className="mx-auto max-w-2xl px-6 py-24 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            <h1 className="mt-4 font-display text-3xl font-semibold text-[#1A1C16]">Admin Panel Access</h1>
            {!user ? (
              <>
                <p className="mt-3 text-sm text-[#54574D]">
                  Sign in with your administrator Google account to open the Sangharsh Battalion Admin Panel.
                </p>
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="mt-6 bg-[#18251E] px-6 py-3 text-xs font-semibold tracking-[0.04em] text-[#F3F0E8] hover:bg-[#2A3B24]"
                >
                  Sign In with Google
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm text-[#54574D]">
                  You are currently signed in as <strong>{user.email}</strong> (Student). Switch to your administrator Google account to access the Admin Panel.
                </p>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="mt-6 border border-[#18251E] px-6 py-2.5 text-xs font-semibold text-[#18251E] hover:bg-[#EFECE3]"
                >
                  Sign Out &amp; Switch Account
                </button>
              </>
            )}
          </div>
        )}

        {route === 'icons' && <IconGalleryView />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer id="contact-footer" className="border-t border-[#DDD8CB] bg-[#EFECE3] text-xs text-[#54574D]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-6 py-8 md:flex-row md:items-center">
          <div>
            <p className="font-display text-sm font-medium text-[#1A1C16]">Sangharsh Battalion</p>
            <p className="mt-1">Independent educational preparation companion. Not affiliated with or endorsed by the Government of India or Indian Army.</p>
            <p className="mt-1 text-[11px] text-[#6B6D61]">
              Founded by <button type="button" onClick={() => navigate('founder')} className="font-medium text-[#2A3B24] underline-offset-2 hover:underline">Mishra Karan Vickybhai</button> · <a href="mailto:mishrakaran2006@gmail.com?subject=Question%20Regarding%20SANGHARSH%20BATTALION" className="hover:text-[#1A1C16]">mishrakaran2006@gmail.com</a> · <a href="tel:+919974996684" className="font-mono hover:text-[#1A1C16]">+91 99749 96684</a>
            </p>
          </div>
          <div className="flex flex-wrap gap-5 whitespace-nowrap">
            <button type="button" onClick={() => navigate('founder')} className="hover:text-[#1A1C16]">Founder</button>
            <button type="button" onClick={() => navigate('assistance')} className="hover:text-[#1A1C16]">Recruitment Assistance</button>
            <button type="button" onClick={() => navigate('eligibility')} className="hover:text-[#1A1C16]">Eligibility</button>
            <button type="button" onClick={() => navigate('guides')} className="hover:text-[#1A1C16]">Guides &amp; FAQs</button>
            <button type="button" onClick={() => navigate('history')} className="hover:text-[#1A1C16]">History Archive</button>
            <button type="button" onClick={() => navigate('tracks')} className="hover:text-[#1A1C16]">Tracks</button>
            <button type="button" onClick={() => navigate('learning')} className="hover:text-[#1A1C16]">Learning Centre</button>
            <button type="button" onClick={() => navigate('exams')} className="hover:text-[#1A1C16]">Mock Exams</button>
            <button type="button" onClick={() => navigate('library')} className="hover:text-[#1A1C16]">PDF Library</button>
            <button type="button" onClick={() => navigate('videos')} className="hover:text-[#1A1C16]">Videos</button>
            <button type="button" onClick={() => navigate('progress')} className="hover:text-[#1A1C16]">Daily Report</button>
            <button type="button" onClick={() => navigate('icons')} className="hover:text-[#1A1C16]">Icon System</button>
            <button type="button" onClick={() => navigate('admin')} className="hover:text-[#1A1C16]">Admin Login</button>
          </div>
        </div>
      </footer>
    </div>
  );
}

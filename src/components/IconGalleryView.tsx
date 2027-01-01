import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Compass,
  Cpu,
  CreditCard,
  Download,
  Dumbbell,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  HelpCircle,
  History,
  Image as ImageIcon,
  Info,
  Landmark,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  User,
  UserCheck,
  Users,
  Video,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';

interface IconEntry {
  name: string;
  usage: string;
  icon: LucideIcon;
}

interface IconGroup {
  title: string;
  subtitle: string;
  items: IconEntry[];
}

const ICON_GROUPS: IconGroup[] = [
  {
    title: 'Recruitment Categories',
    subtitle: 'Track cards and pathway selectors via getTrackIcon()',
    items: [
      { name: 'Shield', usage: 'Soldier GD', icon: Shield },
      { name: 'ClipboardList', usage: 'Clerk / SKT', icon: ClipboardList },
      { name: 'Cpu', usage: 'Technical Entry', icon: Cpu },
      { name: 'Wrench', usage: 'Tradesman', icon: Wrench },
      { name: 'Award', usage: 'TES / Officer Entry', icon: Award },
      { name: 'Compass', usage: 'Territorial Army', icon: Compass },
      { name: 'Users', usage: 'General / Cadres', icon: Users },
    ],
  },
  {
    title: 'Navigation & Heritage',
    subtitle: 'Primary dropdowns, mobile drawer, and history archive',
    items: [
      { name: 'Menu', usage: 'Mobile Drawer Open', icon: Menu },
      { name: 'X', usage: 'Close Drawer / Modal', icon: X },
      { name: 'ChevronDown', usage: 'Dropdown Toggle', icon: ChevronDown },
      { name: 'Landmark', usage: 'Army History', icon: Landmark },
      { name: 'MapPin', usage: 'Recruitment Tracks', icon: MapPin },
      { name: 'ArrowRight', usage: 'Primary Forward CTA', icon: ArrowRight },
      { name: 'ArrowLeft', usage: 'Return / Back Link', icon: ArrowLeft },
      { name: 'ExternalLink', usage: 'Official Portal Link', icon: ExternalLink },
    ],
  },
  {
    title: 'Study Library & Videos',
    subtitle: 'PDF handouts, curated lectures, and bookmarks',
    items: [
      { name: 'FileText', usage: 'PDF Handouts', icon: FileText },
      { name: 'Video', usage: 'Video Library', icon: Video },
      { name: 'Play', usage: 'Lecture Play Overlay', icon: Play },
      { name: 'BookOpen', usage: 'Chapters & Subjects', icon: BookOpen },
      { name: 'Bookmark', usage: 'Save Resource', icon: Bookmark },
      { name: 'BookmarkCheck', usage: 'Saved Highlight', icon: BookmarkCheck },
      { name: 'Eye', usage: 'Preview PDF', icon: Eye },
      { name: 'Download', usage: 'Download PDF / File', icon: Download },
      { name: 'Upload', usage: 'Upload Asset / Doc', icon: Upload },
      { name: 'Search', usage: 'Library Filter Input', icon: Search },
    ],
  },
  {
    title: 'Progress, Fitness & Eligibility',
    subtitle: 'Daily analytics, physical rally simulator, and exam guides',
    items: [
      { name: 'BarChart3', usage: 'Analytics Overview', icon: BarChart3 },
      { name: 'TrendingUp', usage: 'Study Trends', icon: TrendingUp },
      { name: 'Target', usage: 'Daily Targets', icon: Target },
      { name: 'Dumbbell', usage: 'Physical Fitness', icon: Dumbbell },
      { name: 'Scale', usage: 'Eligibility Checker', icon: Scale },
      { name: 'CheckSquare', usage: 'Completed Today', icon: CheckSquare },
      { name: 'Calendar', usage: 'Exam Dates', icon: Calendar },
      { name: 'CalendarDays', usage: 'Daily Schedule', icon: CalendarDays },
      { name: 'Clock', usage: 'Read Time / Status', icon: Clock },
    ],
  },
  {
    title: 'Student Account & Support',
    subtitle: 'Dashboard profile, notifications, and assistance desk',
    items: [
      { name: 'User', usage: 'Profile & Account', icon: User },
      { name: 'Bell', usage: 'Notifications & Alerts', icon: Bell },
      { name: 'Phone', usage: 'Executive Contact', icon: Phone },
      { name: 'MessageSquare', usage: 'Ticket Replies', icon: MessageSquare },
      { name: 'LifeBuoy', usage: 'Support Tickets', icon: LifeBuoy },
      { name: 'History', usage: 'Activity History', icon: History },
      { name: 'LogOut', usage: 'Sign Out', icon: LogOut },
      { name: 'Lock', usage: 'Protected Section', icon: Lock },
    ],
  },
  {
    title: 'Verification & Interface Actions',
    subtitle: 'Uniform outlined status checks and inline controls',
    items: [
      { name: 'Check', usage: 'Confirm / Done', icon: Check },
      { name: 'CheckCircle2', usage: 'Eligible / Verified', icon: CheckCircle2 },
      { name: 'Info', usage: 'Conditional / Note', icon: Info },
      { name: 'XCircle', usage: 'Not Eligible', icon: XCircle },
      { name: 'ShieldCheck', usage: 'Verified Charter', icon: ShieldCheck },
      { name: 'ShieldAlert', usage: 'Safety Notice', icon: ShieldAlert },
      { name: 'ClipboardCheck', usage: 'Document Review', icon: ClipboardCheck },
      { name: 'Plus', usage: 'Add Task / Item', icon: Plus },
      { name: 'Pencil', usage: 'Edit Record', icon: Pencil },
      { name: 'Trash2', usage: 'Delete Record', icon: Trash2 },
      { name: 'RefreshCw', usage: 'Refresh Data', icon: RefreshCw },
    ],
  },
  {
    title: 'Admin & Executive Console',
    subtitle: 'Command console sidebar (20px) and assistance tabs',
    items: [
      { name: 'LayoutDashboard', usage: 'Admin Overview', icon: LayoutDashboard },
      { name: 'Briefcase', usage: 'Executive Workspace', icon: Briefcase },
      { name: 'UserCheck', usage: 'Assigned Executives', icon: UserCheck },
      { name: 'FileCheck2', usage: 'Call Letters & Admit', icon: FileCheck2 },
      { name: 'CreditCard', usage: 'Subscriptions & Billing', icon: CreditCard },
      { name: 'Layers', usage: 'Categories & Content', icon: Layers },
      { name: 'ImageIcon', usage: 'Media Library', icon: ImageIcon },
      { name: 'HelpCircle', usage: 'FAQs & Guidance', icon: HelpCircle },
      { name: 'Activity', usage: 'Audit Logs', icon: Activity },
    ],
  },
];

const SIZE_OPTIONS = [
  { px: 16, label: '16px · Compact' },
  { px: 20, label: '20px · Nav' },
  { px: 24, label: '24px · UI' },
  { px: 32, label: '32px · Feature' },
  { px: 36, label: '36px · Emblem' },
];

export function IconGalleryView() {
  const [query, setQuery] = useState('');
  const [surface, setSurface] = useState<'light' | 'dark'>('light');
  const [activeTone, setActiveTone] = useState(false);
  const [iconSize, setIconSize] = useState(24);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICON_GROUPS;
    return ICON_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.usage.toLowerCase().includes(q) ||
          group.title.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  const totalCount = useMemo(
    () => ICON_GROUPS.reduce((sum, g) => sum + g.items.length, 0),
    []
  );

  const isDark = surface === 'dark';
  const iconColorClass = activeTone
    ? 'text-[#B69A61]'
    : isDark
      ? 'text-[#F3F0E8]'
      : 'text-[#74836A]';

  return (
    <div className="bg-[#F3F0E8] pb-20">
      <section className="border-b border-[#435344]/60 bg-[#18251E] text-[#F3F0E8]">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="font-mono text-xs tracking-[0.18em] text-[#B69A61] uppercase">
            Design System · Lucide Icons
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-wide md:text-5xl">
            SANGHARSH BATTALION ICON SYSTEM
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#D6D3C9]">
            All {totalCount} outlined Lucide icons used across the public site, student dashboard, executive desk, and admin console — standardized at{' '}
            <span className="font-mono text-[#F3F0E8]">{SB_ICON_STROKE}px</span> stroke width with zero mixed fills or emojis.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3 border-t border-[#435344]/60 pt-6 text-xs">
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 border border-[#435344] bg-[#74836A]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[#F3F0E8]">#74836A</p>
                <p className="text-[#9CA59A]">Muted olive · standard light surface</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 border border-[#435344] bg-[#F3F0E8]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[#F3F0E8]">#F3F0E8</p>
                <p className="text-[#9CA59A]">Off-white · standard dark surface</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 border border-[#435344] bg-[#B69A61]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[#F3F0E8]">#B69A61</p>
                <p className="text-[#9CA59A]">Muted gold · active &amp; selected states</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 pt-8">
        {/* Controls Bar */}
        <div className="mb-10 flex flex-col gap-4 border border-[#DDD8CB] bg-[#FFFFFF] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="sb-icon pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#74836A]"
              strokeWidth={SB_ICON_STROKE}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icon name or usage (e.g. Shield, PDF, Fitness)..."
              className="w-full border border-[#D3CDBD] bg-[#FFFFFF] py-2 pl-10 pr-3 text-sm text-[#171C19] focus:border-[#18251E] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex border border-[#D3CDBD]">
              <button
                type="button"
                onClick={() => setSurface('light')}
                className={`px-3 py-1.5 text-xs font-medium ${
                  surface === 'light' ? 'bg-[#18251E] text-[#F3F0E8]' : 'bg-[#FFFFFF] text-[#3F4239]'
                }`}
              >
                Light Surface
              </button>
              <button
                type="button"
                onClick={() => setSurface('dark')}
                className={`px-3 py-1.5 text-xs font-medium ${
                  surface === 'dark' ? 'bg-[#18251E] text-[#F3F0E8]' : 'bg-[#FFFFFF] text-[#3F4239]'
                }`}
              >
                Dark Surface
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTone((v) => !v)}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTone
                  ? 'border-[#B69A61] bg-[#18251E] text-[#B69A61]'
                  : 'border-[#D3CDBD] bg-[#FFFFFF] text-[#3F4239] hover:border-[#B69A61]'
              }`}
            >
              {activeTone ? 'Active Gold (#B69A61)' : 'Show Active Gold'}
            </button>

            <select
              aria-label="Preview icon size"
              value={iconSize}
              onChange={(e) => setIconSize(Number(e.target.value))}
              className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#171C19]"
            >
              {SIZE_OPTIONS.map((opt) => (
                <option key={opt.px} value={opt.px}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Groups */}
        <div className="space-y-12">
          {filteredGroups.map((group) => (
            <section key={group.title}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DDD8CB] pb-2">
                <h2 className="font-display text-2xl font-medium text-[#171C19]">
                  {group.title}
                </h2>
                <p className="text-xs text-[#54574D]">{group.subtitle}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {group.items.map(({ name, usage, icon: IconComponent }) => (
                  <div
                    key={`${group.title}-${name}`}
                    className={`group flex items-center gap-4 border p-4 transition-colors ${
                      isDark
                        ? 'border-[#435344]/80 bg-[#18251E] text-[#F3F0E8] hover:border-[#B69A61]'
                        : 'border-[#DDD8CB] bg-[#FFFFFF] text-[#171C19] hover:border-[#74836A]'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center border ${
                        isDark
                          ? 'border-[#435344] bg-[#1F3327]'
                          : 'border-[#ECE8DE] bg-[#F3F0E8]'
                      }`}
                    >
                      <IconComponent
                        size={iconSize}
                        strokeWidth={SB_ICON_STROKE}
                        aria-hidden="true"
                        className={`sb-icon sb-icon-pop ${iconColorClass} group-hover:text-[#B69A61]`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium">{name}</p>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          isDark ? 'text-[#9CA59A]' : 'text-[#54574D]'
                        }`}
                      >
                        {usage}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {filteredGroups.length === 0 && (
            <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
              <Search
                className="sb-icon mx-auto h-9 w-9 text-[#74836A]"
                strokeWidth={SB_ICON_STROKE}
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-[#171C19]">
                No icons match &ldquo;{query}&rdquo;.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

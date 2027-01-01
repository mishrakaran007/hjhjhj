import { useEffect, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

const SESSION_KEY = 'sb_intro_seen_v1';

interface BattalionPreloaderProps {
  isDataReady: boolean;
  hasError?: boolean;
}

/**
 * Full-screen cinematic military-editorial preloader.
 * - Shows once per browser session.
 * - Reports truthful initialization milestones (DOM -> Data -> Fonts -> Ready).
 * - Never fabricates download percentages and never traps users on error/slow networks.
 */
export function BattalionPreloader({ isDataReady, hasError = false }: BattalionPreloaderProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // Track real font readiness
  useEffect(() => {
    if (!visible) return;
    let active = true;
    if ('fonts' in document && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      }).catch(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }

    // Hard safety release so no user is ever trapped
    const safetyTimer = window.setTimeout(() => {
      if (active) setTimedOut(true);
    }, 3800);

    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
    };
  }, [visible]);

  // Compute truthful milestone stage (3 milestones: DOM mount, server data, fonts)
  const domDone = true;
  const completedStages = Number(domDone) + Number(isDataReady || hasError || timedOut) + Number(fontsReady || timedOut);
  const milestonePercent = Math.round((completedStages / 3) * 100);
  const stageLabel =
    hasError
      ? 'Preparing fallback view'
      : milestonePercent >= 100
        ? 'Ready'
        : isDataReady
          ? 'Syncing typography'
          : 'Loading archives';

  const shouldDismiss = visible && (hasError || timedOut || (isDataReady && fontsReady));

  useEffect(() => {
    if (!shouldDismiss) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 0 : 180;
    const fadeMs = reduced ? 0 : 420;

    const t1 = window.setTimeout(() => setFading(true), holdMs);
    const t2 = window.setTimeout(() => setVisible(false), holdMs + fadeMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [shouldDismiss]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Sangharsh Battalion initialization"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#171C19] via-[#18251E] to-[#1F3327] px-6 text-[#F3F0E8] transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle architectural hairline frame corners */}
      <div className="pointer-events-none absolute inset-6 border border-[#435344]/35 sm:inset-10" aria-hidden="true">
        <span className="absolute -left-px -top-px h-5 w-5 border-l-2 border-t-2 border-[#B69A61]/80" />
        <span className="absolute -right-px -top-px h-5 w-5 border-r-2 border-t-2 border-[#B69A61]/80" />
        <span className="absolute -bottom-px -left-px h-5 w-5 border-b-2 border-l-2 border-[#B69A61]/80" />
        <span className="absolute -bottom-px -right-px h-5 w-5 border-b-2 border-r-2 border-[#B69A61]/80" />
      </div>

      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <p className="font-mono text-[11px] tracking-[0.22em] text-[#D6C7A5]">
          PREPARING YOUR JOURNEY
        </p>

        {/* Official typographic brand wordmark (no invented emblem/insignia) */}
        <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-semibold tracking-[0.06em] text-[#F3F0E8]">
          SANGHARSH BATTALION
        </h1>

        <p className="mt-2 font-mono text-[11px] tracking-[0.18em] text-[#B69A61]">
          DISCIPLINE BUILDS THE JOURNEY.
        </p>

        {/* Truthful milestone gold progress track */}
        <div className="mt-9 w-full">
          <div className="h-[2px] w-full overflow-hidden bg-[#435344]/60">
            <div
              className="h-full bg-[#B69A61] transition-transform duration-500 ease-out origin-left"
              style={{ transform: `scaleX(${Math.max(0.15, milestonePercent / 100)})` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[#9CA59A]">{stageLabel}</span>
            <span className="text-[#D6C7A5]">{milestonePercent}%</span>
          </div>
          <p className="mt-1.5 text-left font-mono text-[10px] text-[#74836A]">
            Startup stage indicator ({completedStages} of 3 milestones)
          </p>
        </div>

        <span className="sr-only">
          Sangharsh Battalion loading progress: {stageLabel}, {completedStages} of 3 startup milestones completed.
        </span>
      </div>
    </div>
  );
}

/**
 * Non-blocking hairline gold bar displayed at the top edge during brief route switches or background refreshes.
 */
export function PageTransitionBar({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading page view"
      aria-valuetext="Loading"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2px] bg-[#18251E]/60 sb-indeterminate-bar"
    />
  );
}

/**
 * Compact brand-aligned inline spinner for buttons and AJAX actions.
 */
export function InlineSpinner({
  size = 'sm',
  tone = 'gold',
}: {
  size?: 'xs' | 'sm' | 'md';
  tone?: 'gold' | 'dark' | 'light';
}) {
  const sizeClass = size === 'xs' ? 'h-3 w-3 border-[1.5px]' : size === 'md' ? 'h-5 w-5 border-2' : 'h-4 w-4 border-2';
  const colorClass =
    tone === 'dark'
      ? 'border-[#171C19]/25 border-t-[#171C19]'
      : tone === 'light'
        ? 'border-[#F3F0E8]/30 border-t-[#F3F0E8]'
        : 'border-[#B69A61]/30 border-t-[#B69A61]';

  return (
    <span
      aria-hidden="true"
      className={`sb-spinner inline-block rounded-full ${sizeClass} ${colorClass}`}
    />
  );
}

interface LoadingButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingLabel?: string;
  spinnerTone?: 'gold' | 'dark' | 'light';
  children: ReactNode;
}

/**
 * Reusable button that prevents duplicate form submissions and displays truthful processing feedback.
 */
export function LoadingButton({
  isLoading = false,
  loadingLabel = 'Processing...',
  spinnerTone = 'dark',
  disabled,
  children,
  className = '',
  ...rest
}: LoadingButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`inline-flex items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed disabled:opacity-75 ${className}`}
    >
      {isLoading ? (
        <>
          <InlineSpinner size="xs" tone={spinnerTone} />
          <span>{loadingLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

/**
 * Subtle inline status line for background AJAX / Fetch requests.
 */
export function AjaxStatusBar({
  label = 'Syncing data...',
  dark = false,
}: {
  label?: string;
  dark?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 text-xs ${
        dark ? 'text-[#D6C7A5]' : 'text-[#54574D]'
      }`}
    >
      <InlineSpinner size="xs" tone={dark ? 'gold' : 'dark'} />
      <span className="font-mono">{label}</span>
    </div>
  );
}

/**
 * Dashboard skeleton placeholder matching KPI cards + primary workspace rows.
 */
export function DashboardSkeleton({
  kpiCount = 4,
  label = 'Loading dashboard records...',
}: {
  kpiCount?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-6">
      <div className={`grid gap-4 sm:grid-cols-2 ${kpiCount >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {Array.from({ length: kpiCount }).map((_, idx) => (
          <div key={idx} className="border border-[#DDD8CB] bg-[#FFFFFF] p-5">
            <div className="sb-skeleton h-3 w-24" />
            <div className="sb-skeleton mt-3 h-7 w-20" />
            <div className="sb-skeleton mt-2 h-2.5 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6 lg:col-span-2">
          <div className="sb-skeleton h-4 w-44" />
          <div className="sb-skeleton mt-4 h-44 w-full" />
        </div>
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-6">
          <div className="sb-skeleton h-4 w-36" />
          <div className="mt-4 space-y-3">
            <div className="sb-skeleton h-10 w-full" />
            <div className="sb-skeleton h-10 w-full" />
            <div className="sb-skeleton h-10 w-full" />
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/**
 * Reusable table skeleton rows matching admin & executive data views.
 */
export function TableSkeleton({
  rows = 5,
  cols = 4,
  label = 'Loading table data...',
}: {
  rows?: number;
  cols?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="border border-[#DDD8CB] bg-[#FFFFFF]">
      <div className="grid gap-4 border-b border-[#DDD8CB] bg-[#EFECE3] px-4 py-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="sb-skeleton h-3 w-20" />
        ))}
      </div>
      <div className="divide-y divide-[#E4E0D5]">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className={`sb-skeleton h-3.5 ${c === 0 ? 'w-3/4' : 'w-1/2'}`} />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/**
 * Reusable card grid placeholder for tracks, PDFs, videos, and bootstrap loads.
 */
export function CardGridSkeleton({
  count = 6,
  dark = false,
  label = 'Loading items...',
}: {
  count?: number;
  dark?: boolean;
  label?: string;
}) {
  const skelClass = dark ? 'sb-skeleton-dark' : 'sb-skeleton';
  const cardClass = dark
    ? 'border border-[#435344]/60 bg-[#18251E] p-5'
    : 'border border-[#DDD8CB] bg-[#FFFFFF] p-5';

  return (
    <div role="status" aria-live="polite" aria-label={label} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className={cardClass}>
          <div className={`${skelClass} aspect-[4/3] w-full`} />
          <div className={`${skelClass} mt-4 h-3 w-24`} />
          <div className={`${skelClass} mt-2.5 h-5 w-3/4`} />
          <div className={`${skelClass} mt-2 h-3 w-full`} />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/**
 * Centered indeterminate loader for PDF document previews and embedded video players.
 */
export function ResourceLoadingState({
  label = 'Loading resource...',
  sublabel = 'Please wait while the document initializes.',
  dark = false,
}: {
  label?: string;
  sublabel?: string;
  dark?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center p-8 text-center ${
        dark ? 'bg-[#171C19] text-[#F3F0E8]' : 'bg-[#EFECE3] text-[#171C19]'
      }`}
    >
      <InlineSpinner size="md" tone={dark ? 'gold' : 'dark'} />
      <p className="mt-4 font-display text-lg font-medium tracking-wide">{label}</p>
      <p className={`mt-1 text-xs ${dark ? 'text-[#9CA59A]' : 'text-[#5C5E53]'}`}>{sublabel}</p>
      <div className={`mt-4 h-[2px] w-44 sb-indeterminate-bar ${dark ? 'bg-[#435344]/60' : 'bg-[#D3CDBD]'}`} />
    </div>
  );
}

/**
 * Lightweight non-blocking bar for active form submissions.
 */
export function FormSubmitBar({ active, label = 'Saving your submission...' }: { active: boolean; label?: string }) {
  if (!active) return null;
  return (
    <div role="status" aria-live="polite" className="mb-4 border border-[#B69A61]/50 bg-[#18251E] px-4 py-2.5 text-xs text-[#F3F0E8]">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono tracking-wide">{label}</span>
        <InlineSpinner size="xs" tone="gold" />
      </div>
      <div className="mt-2 h-[2px] w-full bg-[#435344]/60 sb-indeterminate-bar" />
    </div>
  );
}

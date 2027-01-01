import type { LucideIcon, LucideProps } from 'lucide-react';
import {
  Award,
  ClipboardList,
  Compass,
  Cpu,
  Shield,
  Users,
  Wrench,
} from 'lucide-react';

/**
 * Shared Lucide icon sizing and tone constants for Sangharsh Battalion.
 * Keeps every outline stroke uniform (1.75px) across public, student, and admin views.
 */
export const SB_ICON_STROKE = 1.75;

export type IconSizeToken = 'xs' | 'sm' | 'md' | 'lg' | 'feature' | 'hero';
export type IconToneToken = 'olive' | 'light' | 'gold' | 'inherit';

const SIZE_MAP: Record<IconSizeToken, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  feature: 32,
  hero: 36,
};

const TONE_CLASS: Record<IconToneToken, string> = {
  olive: 'text-[#74836A]',
  light: 'text-[#F3F0E8]',
  gold: 'text-[#B69A61]',
  inherit: '',
};

export interface AppIconProps extends Omit<LucideProps, 'size'> {
  icon: LucideIcon;
  size?: IconSizeToken | number;
  tone?: IconToneToken;
  label?: string;
}

/**
 * Standardized Lucide icon renderer enforcing consistent stroke width,
 * accessible labeling, palette restraint, and subtle hover transitions.
 */
export function AppIcon({
  icon: IconComponent,
  size = 'md',
  tone = 'olive',
  label,
  className = '',
  strokeWidth = SB_ICON_STROKE,
  ...rest
}: AppIconProps) {
  const px = typeof size === 'number' ? size : SIZE_MAP[size];
  const toneClass = TONE_CLASS[tone];
  const a11yProps = label
    ? { role: 'img' as const, 'aria-label': label }
    : { 'aria-hidden': true };

  return (
    <IconComponent
      size={px}
      strokeWidth={strokeWidth}
      className={`sb-icon shrink-0 ${toneClass} ${className}`.trim()}
      {...a11yProps}
      {...rest}
    />
  );
}

/**
 * Maps each Indian Army recruitment pathway slug to a semantically distinct Lucide icon.
 */
export function getTrackIcon(trackSlug: string): LucideIcon {
  const slug = trackSlug.toLowerCase();
  if (slug.includes('clerk') || slug.includes('skt')) return ClipboardList;
  if (slug.includes('tradesman')) return Wrench;
  if (slug.includes('technical-entry') || slug.includes('tes') || slug.includes('tgc')) return Award;
  if (slug.includes('technical')) return Cpu;
  if (slug.includes('territorial')) return Compass;
  if (slug.includes('soldier') || slug.includes('gd')) return Shield;
  return Users;
}

import { useState } from 'react';
import { Compass, Layers, Shield } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { RecruitmentTrack } from '../types.ts';

interface TrackVisualProps {
  track: RecruitmentTrack;
  className?: string;
}

/**
 * Renders a distinct high-resolution photograph for the primary 4 tracks
 * and bespoke architectural SVG editorial plates for the remaining 3 tracks,
 * guaranteeing zero reused photos and zero broken image frames.
 */
const TRACK_PHOTO_OVERRIDES: Record<string, string> = {
  'agniveer-gd': '/src/assets/images/track_gd_training_1798021178727.jpg',
  'agniveer-technical': '/src/assets/images/track_technical_lab_1798021165803.jpg',
  'agniveer-clerk': '/src/assets/images/track_clerk_study_1798021164025.jpg',
  'agniveer-tradesman': '/src/assets/images/track_tradesman_workshop_1798021166116.jpg',
  'technical-entry': '/src/assets/images/track_technical_entry_1798294977046.jpg',
  'territorial-army': '/src/assets/images/track_territorial_army_1798294973643.jpg',
};

export function TrackVisual({ track, className = 'aspect-square w-full' }: TrackVisualProps) {
  const [failed, setFailed] = useState(false);
  const resolvedPhoto = TRACK_PHOTO_OVERRIDES[track.slug] || (track.visualVariant === 'photo' ? track.cardImage : '');

  if (resolvedPhoto && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#18251E] ${className}`}>
        <img
          src={resolvedPhoto}
          alt={`${track.title} preparation environment`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="sb-img-zoom h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171C19]/60 via-transparent to-transparent" />
      </div>
    );
  }

  // Bespoke distinct SVG/CSS architectural plates per secondary track
  if (track.visualVariant === 'plate-soldier') {
    return (
      <div className={`relative flex flex-col justify-between overflow-hidden bg-[#222D1E] p-6 text-[#F6F4EE] ${className}`}>
        <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
          <defs>
            <pattern id="grid-sol" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#C49B43" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="240" height="240" fill="url(#grid-sol)" />
          <path d="M120 42 L172 68 L172 132 C172 168 120 198 120 198 C120 198 68 168 68 132 L68 68 Z" fill="none" stroke="#C49B43" strokeWidth="1.5" />
          <path d="M96 128 L120 104 L144 128" fill="none" stroke="#F6F4EE" strokeWidth="1.8" />
          <path d="M96 144 L120 120 L144 144" fill="none" stroke="#F6F4EE" strokeWidth="1.8" />
        </svg>
        <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider text-[#D9BE7A]">
          <span>{track.shortCode}</span>
          <span>REGULAR BENCHMARK</span>
        </div>
        <div className="relative z-10">
          <Shield className="mb-3 h-9 w-9 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="font-display text-xl font-medium leading-tight text-[#F6F4EE]">Infantry Foundation</p>
          <p className="mt-1 text-xs text-[#C7CCB8]">Classic syllabus &amp; physical standard</p>
        </div>
      </div>
    );
  }

  if (track.visualVariant === 'plate-tech-entry') {
    return (
      <div className={`relative flex flex-col justify-between overflow-hidden bg-[#1D2528] p-6 text-[#F6F4EE] ${className}`}>
        <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
          <circle cx="120" cy="116" r="76" fill="none" stroke="#9DB4B8" strokeWidth="0.9" strokeDasharray="4 4" />
          <circle cx="120" cy="116" r="52" fill="none" stroke="#C49B43" strokeWidth="1.2" />
          <line x1="120" y1="24" x2="120" y2="208" stroke="#9DB4B8" strokeWidth="0.6" />
          <line x1="28" y1="116" x2="212" y2="116" stroke="#9DB4B8" strokeWidth="0.6" />
          <polygon points="120,66 164,142 76,142" fill="none" stroke="#F6F4EE" strokeWidth="1.3" />
        </svg>
        <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider text-[#C6D5D8]">
          <span>{track.shortCode}</span>
          <span>OFFICER CADRE</span>
        </div>
        <div className="relative z-10">
          <Layers className="mb-3 h-9 w-9 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="font-display text-xl font-medium leading-tight text-[#F6F4EE]">Engineering Command</p>
          <p className="mt-1 text-xs text-[#BCC7C9]">TES (10+2 PCM) &amp; TGC pathways</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col justify-between overflow-hidden bg-[#2C281E] p-6 text-[#F6F4EE] ${className}`}>
      <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
        <path d="M-10 155 Q55 110 118 140 T250 118" fill="none" stroke="#D9BE7A" strokeWidth="1.2" />
        <path d="M-10 175 Q60 130 124 160 T250 138" fill="none" stroke="#D9BE7A" strokeWidth="1" />
        <path d="M-10 195 Q68 150 132 178 T250 158" fill="none" stroke="#D9BE7A" strokeWidth="0.8" />
        <circle cx="176" cy="70" r="24" fill="none" stroke="#F6F4EE" strokeWidth="1" />
        <line x1="176" y1="36" x2="176" y2="104" stroke="#F6F4EE" strokeWidth="0.7" />
        <line x1="142" y1="70" x2="210" y2="70" stroke="#F6F4EE" strokeWidth="0.7" />
      </svg>
      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider text-[#DEC68B]">
        <span>{track.shortCode}</span>
        <span>RESERVE FORCE</span>
      </div>
      <div className="relative z-10">
        <Compass className="mb-3 h-9 w-9 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
        <p className="font-display text-xl font-medium leading-tight text-[#F6F4EE]">Citizen-Soldier Reserve</p>
        <p className="mt-1 text-xs text-[#CFC7B5]">Established 1948 Act · Dual-career service</p>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, CheckCircle2, ExternalLink, Play, Search, X } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { Bookmark as BookmarkType, RecruitmentTrack, WatchHistoryItem, YouTubeVideo } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { ResourceLoadingState } from './LoadingSystem.tsx';

interface VideoLibraryViewProps {
  videos: YouTubeVideo[];
  tracks: RecruitmentTrack[];
  bookmarks: BookmarkType[];
  watchHistory: WatchHistoryItem[];
  initialTrackSlug?: string;
  isSignedIn: boolean;
  onToggleBookmark: (itemType: 'video', itemId: number) => void;
  onWatchUpdated: () => void;
}

export function VideoLibraryView({
  videos,
  tracks,
  bookmarks,
  watchHistory,
  initialTrackSlug,
  isSignedIn,
  onToggleBookmark,
  onWatchUpdated,
}: VideoLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [trackFilter, setTrackFilter] = useState(initialTrackSlug ?? 'all');
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);

  const categories = useMemo(() => Array.from(new Set(videos.map((v) => v.category))).sort(), [videos]);
  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.filter((b) => b.itemType === 'video').map((b) => b.itemId)),
    [bookmarks]
  );
  const watchMap = useMemo(() => new Map(watchHistory.map((w) => [w.videoId, w])), [watchHistory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (trackFilter !== 'all' && v.trackSlug !== 'all' && v.trackSlug !== trackFilter) return false;
      if (q && !`${v.title} ${v.channelName} ${v.description} ${v.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [videos, query, categoryFilter, trackFilter]);

  async function recordWatch(videoId: number, status: 'opened' | 'completed') {
    if (!isSignedIn) return;
    try {
      await authFetch(`/api/videos/${videoId}/watch`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      onWatchUpdated();
    } catch {
      // non-blocking
    }
  }

  function openVideo(video: YouTubeVideo) {
    setVideoLoading(true);
    setActiveVideo(video);
    const existing = watchMap.get(video.id);
    if (!existing || existing.watchStatus !== 'completed') {
      void recordWatch(video.id, 'opened');
    }
  }

  const continueList = useMemo(
    () =>
      watchHistory
        .filter((w) => w.watchStatus === 'opened')
        .map((w) => videos.find((v) => v.id === w.videoId))
        .filter((v): v is YouTubeVideo => Boolean(v)),
    [watchHistory, videos]
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-8 border-b border-[#DDD8CB] pb-6">
        <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Curated Embedded Resources</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#1A1C16] md:text-4xl">
          VIDEO LEARNING &amp; TRAINING
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#54574D]">
          Carefully selected educational lessons covering Mathematics, Science, Running Form, Strength, and Interview Composure. Videos are marked completed only when you explicitly confirm you finished watching them.
        </p>
      </header>

      {/* Continue Watching */}
      {isSignedIn && continueList.length > 0 && (
        <section className="mb-8 border border-[#DDD8CB] bg-[#FFFFFF] p-4">
          <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Continue Watching</p>
          <div className="mt-2 flex gap-4 overflow-x-auto pb-1">
            {continueList.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => openVideo(v)}
                className="flex min-w-[240px] shrink-0 items-center gap-3 border-r border-[#ECE8DE] pr-4 text-left last:border-r-0"
              >
                <Play className="sb-icon h-5 w-5 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#1A1C16]">{v.title}</p>
                  <p className="text-[11px] text-[#6B6D61]">Opened · {v.durationLabel}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="mb-8 grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search className="sb-icon pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search curated lessons by topic or channel..."
            className="w-full border border-[#D3CDBD] bg-[#FFFFFF] py-2.5 pl-10 pr-3 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none md:col-span-3"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value)}
          className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none md:col-span-3"
        >
          <option value="all">All Tracks</option>
          {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
        </select>
      </div>

      {/* Video Cards Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((video) => {
          const watch = watchMap.get(video.id);
          const isSaved = bookmarkedIds.has(video.id);
          const thumb = video.thumbnailUrl || `https://i.ytimg.com/vi/${video.embedId}/hqdefault.jpg`;
          return (
            <div key={video.id} className="sb-card group flex flex-col border border-[#DDD8CB] bg-[#FFFFFF]">
              <button
                type="button"
                onClick={() => openVideo(video)}
                className="group relative aspect-video w-full overflow-hidden bg-[#1D2419]"
              >
                <img
                  src={thumb}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-[#141B11]/35 transition-colors group-hover:bg-[#141B11]/50">
                  <span className="flex h-12 w-12 items-center justify-center bg-[#FAF8F2] text-[#74836A] transition-colors group-hover:text-[#B69A61]">
                    <Play className="sb-icon sb-icon-pop ml-0.5 h-6 w-6" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  </span>
                </div>
                <span className="absolute bottom-2 right-2 bg-[#141B11]/85 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#FAF8F2]">
                  {video.durationLabel}
                </span>
              </button>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-mono text-[#6B6D61]">
                    {video.category} · {video.difficultyLevel}
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark('video', video.id)}
                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark video'}
                    className="text-[#74836A] transition-colors hover:text-[#B69A61]"
                  >
                    {isSaved ? (
                      <BookmarkCheck className="sb-icon h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    ) : (
                      <Bookmark className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    )}
                  </button>
                </div>

                <h2 className="mt-1.5 font-display text-lg font-medium leading-snug text-[#1A1C16]">{video.title}</h2>
                <p className="mt-1 text-xs font-medium text-[#4E5147]">{video.channelName} · {video.language}</p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[#5C5E53]">{video.description}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE8DE] pt-3 text-xs">
                  <span className="font-mono text-[#6B6D61]">
                    {watch?.watchStatus === 'completed'
                      ? 'Watched'
                      : watch?.watchStatus === 'opened'
                      ? 'Opened'
                      : `Verified ${video.lastVerifiedAt}`}
                  </span>
                  <div className="flex items-center gap-3">
                    {isSignedIn && watch?.watchStatus !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => void recordWatch(video.id, 'completed')}
                        className="inline-flex items-center gap-1 font-medium text-[#2A3B24] hover:underline"
                      >
                        <CheckCircle2 className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                        Mark Watched
                      </button>
                    )}
                    <a
                      href={video.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#54574D] hover:text-[#1A1C16]"
                    >
                      YouTube
                      <ExternalLink className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Embedded Video Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141B11]/85 p-4">
          <div className="w-full max-w-4xl bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#DDD8CB] px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-medium text-[#1A1C16]">{activeVideo.title}</p>
                <p className="text-xs text-[#6B6D61]">{activeVideo.channelName} · {activeVideo.durationLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="border border-[#D3CDBD] p-2 text-[#74836A] hover:border-[#1A1C16] hover:text-[#1A1C16]"
                aria-label="Close video player"
              >
                <X className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-video w-full bg-[#171C19]">
              {videoLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#171C19]">
                  <ResourceLoadingState
                    dark
                    label="Preparing Video Lesson"
                    sublabel="Connecting to embedded lecture player."
                  />
                </div>
              )}
              <iframe
                key={activeVideo.id}
                title={activeVideo.title}
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.embedId}?rel=0`}
                onLoad={() => setVideoLoading(false)}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DDD8CB] px-5 py-4 text-sm">
              <p className="max-w-xl text-xs text-[#54574D]">{activeVideo.description}</p>
              <div className="flex items-center gap-3">
                {isSignedIn && (
                  <button
                    type="button"
                    onClick={() => void recordWatch(activeVideo.id, 'completed')}
                    className="inline-flex items-center gap-1.5 bg-[#2A3B24] px-4 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]"
                  >
                    <CheckCircle2 className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    Mark as Watched
                  </button>
                )}
                <a
                  href={activeVideo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3.5 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#1A1C16]"
                >
                  Open Original YouTube
                  <ExternalLink className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

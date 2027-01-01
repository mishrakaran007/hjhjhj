import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Download, Eye, FileText, Search, X } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { Bookmark as BookmarkType, PdfLogItem, RecruitmentTrack, StudyMaterial, SubjectItem } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { ResourceLoadingState } from './LoadingSystem.tsx';

interface LibraryViewProps {
  materials: StudyMaterial[];
  tracks: RecruitmentTrack[];
  subjects: SubjectItem[];
  bookmarks: BookmarkType[];
  recentPdfLogs: PdfLogItem[];
  initialTrackSlug?: string;
  isSignedIn: boolean;
  onToggleBookmark: (itemType: 'pdf', itemId: number) => void;
  onActivityLogged: () => void;
}

export function LibraryView({
  materials,
  tracks,
  subjects,
  bookmarks,
  recentPdfLogs,
  initialTrackSlug,
  isSignedIn,
  onToggleBookmark,
  onActivityLogged,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState(initialTrackSlug ?? 'all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [previewItem, setPreviewItem] = useState<StudyMaterial | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(materials.map((m) => m.category))).sort(),
    [materials]
  );

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.filter((b) => b.itemType === 'pdf').map((b) => b.itemId)),
    [bookmarks]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((m) => {
      if (trackFilter !== 'all' && m.trackSlug !== 'all' && m.trackSlug !== trackFilter) return false;
      if (subjectFilter !== 'all' && m.subjectSlug !== subjectFilter) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      if (q && !`${m.title} ${m.description} ${m.category} ${m.authorSource}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [materials, query, trackFilter, subjectFilter, categoryFilter]);

  async function logAction(materialId: number, action: 'preview' | 'download') {
    if (!isSignedIn) return;
    try {
      await authFetch(`/api/materials/${materialId}/log`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      onActivityLogged();
    } catch {
      // Non-blocking log
    }
  }

  function handlePreview(item: StudyMaterial) {
    setPdfLoading(true);
    setPreviewItem(item);
    void logAction(item.id, 'preview');
  }

  function handleDownload(item: StudyMaterial) {
    void logAction(item.id, 'download');
    const link = document.createElement('a');
    link.href = `/api/materials/${item.id}/pdf?mode=download`;
    link.download = item.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    return `${Math.round(bytes / 1024)} KB`;
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-8 border-b border-[#DDD8CB] pb-6">
        <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Authorized Reference Archive</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#1A1C16] md:text-4xl">
          STUDY MATERIALS &amp; PDF LIBRARY
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#54574D]">
          Browse syllabus blueprints, formula handbooks, physical conditioning guides, and documentation checklists. Every PDF can be previewed inline or downloaded directly.
        </p>
      </header>

      {/* Recently Opened Strip */}
      {isSignedIn && recentPdfLogs.length > 0 && (
        <section className="mb-8 border border-[#DDD8CB] bg-[#FFFFFF] p-4">
          <p className="text-xs font-mono tracking-wider text-[#6B6D61]">Recently Accessed</p>
          <div className="mt-2 flex gap-4 overflow-x-auto pb-1">
            {recentPdfLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="min-w-[200px] shrink-0 border-r border-[#ECE8DE] pr-4 last:border-r-0">
                <p className="truncate text-xs font-medium text-[#1A1C16]">{log.title}</p>
                <p className="mt-0.5 text-[11px] font-mono text-[#6B6D61]">
                  {log.action} · {new Date(log.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="mb-8 grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="sb-icon pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PDFs by title, topic, or author..."
            className="w-full border border-[#D3CDBD] bg-[#FFFFFF] py-2.5 pl-10 pr-3 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none"
          />
        </div>
        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value)}
          className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none md:col-span-2"
        >
          <option value="all">All Tracks</option>
          {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
        </select>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none md:col-span-2"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          <option value="general">Physical / Medical</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-[#D3CDBD] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1A1C16] focus:border-[#2A3B24] focus:outline-none md:col-span-3"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#DDD8CB] bg-[#FFFFFF] p-12 text-center">
          <FileText className="sb-icon mx-auto h-9 w-9 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#1A1C16]">No matching study materials found.</p>
          <p className="mt-1 text-xs text-[#6B6D61]">Try clearing one of the track or subject filters.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((item) => {
            const isSaved = bookmarkedIds.has(item.id);
            return (
              <div key={item.id} className="sb-card group flex flex-col justify-between border border-[#DDD8CB] bg-[#FFFFFF] p-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-xs font-mono text-[#6B6D61]">
                      {item.category} <span aria-hidden="true">·</span> v{item.version} <span aria-hidden="true">·</span> {formatBytes(item.fileSizeBytes)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark('pdf', item.id)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark PDF'}
                      className="text-[#74836A] transition-colors hover:text-[#B69A61]"
                    >
                      {isSaved ? (
                        <BookmarkCheck className="sb-icon h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      ) : (
                        <Bookmark className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-medium leading-snug text-[#1A1C16]">{item.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#54574D]">{item.description}</p>
                  <p className="mt-3 text-xs text-[#6B6D61]">
                    Source: {item.authorSource} · {item.language} · Updated{' '}
                    {new Date(item.lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ECE8DE] pt-4">
                  <span className="font-mono text-xs tabular-nums text-[#6B6D61]">{item.downloadCount} downloads</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreview(item)}
                      className="inline-flex items-center gap-1.5 border border-[#D3CDBD] px-3.5 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0"
                    >
                      <Eye className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="inline-flex items-center gap-1.5 bg-[#2A3B24] px-3.5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A] whitespace-nowrap shrink-0"
                    >
                      <Download className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                      Download PDF
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inline PDF Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141B11]/80 p-4">
          <div className="flex h-[88vh] w-full max-w-4xl flex-col bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#DDD8CB] px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-medium text-[#1A1C16]">{previewItem.title}</p>
                <p className="text-xs font-mono text-[#6B6D61]">{previewItem.fileName} · v{previewItem.version}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(previewItem)}
                  className="inline-flex items-center gap-1.5 bg-[#2A3B24] px-3.5 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#1E2B1A]"
                >
                  <Download className="sb-icon h-4 w-4 text-[#F3F0E8]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="border border-[#D3CDBD] p-2 text-[#74836A] hover:border-[#1A1C16] hover:text-[#1A1C16]"
                  aria-label="Close preview"
                >
                  <X className="sb-icon h-5 w-5" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="relative h-full w-full flex-1 bg-[#EAE7DF]">
              {pdfLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#EFECE3]">
                  <ResourceLoadingState
                    label="Loading PDF Document"
                    sublabel="Rendering preview directly from Sangharsh Battalion library."
                  />
                </div>
              )}
              <iframe
                key={previewItem.id}
                title={`Preview of ${previewItem.title}`}
                src={`/api/materials/${previewItem.id}/pdf?mode=preview`}
                onLoad={() => setPdfLoading(false)}
                className="h-full w-full bg-[#EAE7DF]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

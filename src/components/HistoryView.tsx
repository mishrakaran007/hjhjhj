import { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, BookmarkCheck, Clock, ExternalLink } from 'lucide-react';
import { SB_ICON_STROKE } from './Icon.tsx';
import type { Bookmark as BookmarkType, HistoryArticle, HistoryCategory, TimelineEntry } from '../types.ts';

interface HistoryViewProps {
  categories: HistoryCategory[];
  articles: HistoryArticle[];
  timeline: TimelineEntry[];
  bookmarks: BookmarkType[];
  initialArticleSlug?: string;
  onToggleBookmark: (itemType: 'article', itemId: number) => void;
}

export function HistoryView({
  categories,
  articles,
  timeline,
  bookmarks,
  initialArticleSlug,
  onToggleBookmark,
}: HistoryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeSlug, setActiveSlug] = useState<string | null>(initialArticleSlug ?? null);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'all') return articles;
    const cat = categories.find((c) => c.slug === selectedCategory);
    if (!cat) return articles;
    return articles.filter((a) => a.categoryId === cat.id);
  }, [articles, categories, selectedCategory]);

  const activeArticle = useMemo(
    () => (activeSlug ? articles.find((a) => a.slug === activeSlug) ?? null : null),
    [articles, activeSlug]
  );

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.filter((b) => b.itemType === 'article').map((b) => b.itemId)),
    [bookmarks]
  );

  if (activeArticle) {
    const isBookmarked = bookmarkedIds.has(activeArticle.id);
    const paragraphs = activeArticle.body.split('\n').map((p) => p.trim()).filter(Boolean);
    return (
      <article className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-8 flex items-center justify-between gap-4 border-b border-[#DDD8CB] pb-4">
          <button
            type="button"
            onClick={() => setActiveSlug(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2A3B24] hover:underline whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            Back to History Archive
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark('article', activeArticle.id)}
            className="inline-flex items-center gap-2 border border-[#D3CDBD] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#1A1C16] hover:border-[#2A3B24] whitespace-nowrap shrink-0"
          >
            {isBookmarked ? (
              <BookmarkCheck className="sb-icon h-5 w-5 text-[#B69A61]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            ) : (
              <Bookmark className="sb-icon h-5 w-5 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
            )}
            {isBookmarked ? 'Saved' : 'Save Article'}
          </button>
        </div>

        <header className="max-w-3xl">
          <p className="text-xs font-mono tracking-wider text-[#6B6D61]">
            {activeArticle.eraLabel} <span aria-hidden="true">·</span> {activeArticle.readMinutes} min read <span aria-hidden="true">·</span> Updated{' '}
            {new Date(activeArticle.lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[#1A1C16] md:text-5xl">
            {activeArticle.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[#45483F]">{activeArticle.introduction}</p>
        </header>

        <figure className="my-10 overflow-hidden bg-[#EBE6DA]">
          <img
            src={activeArticle.imageUrl}
            alt={activeArticle.imageCaption}
            referrerPolicy="no-referrer"
            className="max-h-[460px] w-full object-cover"
          />
          <figcaption className="border-t border-[#DDD8CB] bg-[#FBF9F5] px-4 py-2.5 text-xs italic text-[#5C5E53]">
            {activeArticle.imageCaption}
          </figcaption>
        </figure>

        {/* Two-column editorial reading layout */}
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-4 text-[16px] leading-[1.8] text-[#262921]">
              {paragraphs.map((p, i) => (
                <p key={i} className={i === 0 ? 'first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-5xl first-letter:font-semibold first-letter:leading-[0.9] first-letter:text-[#2A3B24]' : ''}>
                  {p}
                </p>
              ))}
            </div>

            <section className="border-t border-[#DDD8CB] pt-6">
              <h2 className="font-display text-xl font-medium text-[#1A1C16]">Historical Background</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3F4239]">{activeArticle.historicalBackground}</p>
            </section>

            <section className="border-t border-[#DDD8CB] pt-6">
              <h2 className="font-display text-xl font-medium text-[#1A1C16]">Why This Period Matters</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3F4239]">{activeArticle.significance}</p>
            </section>

            <section className="border border-[#D3CDBD] bg-[#FFFFFF] p-5">
              <h2 className="font-display text-lg font-medium text-[#1A1C16]">Fact vs Interpretation Note</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5147]">{activeArticle.factVsInterpretation}</p>
            </section>
          </div>

          <aside className="space-y-8 lg:col-span-4">
            <div className="border-t border-[#1A1C16] pt-4">
              <h3 className="text-xs font-mono tracking-wider text-[#5C5E53]">Verified Dates</h3>
              <p className="mt-2 font-mono text-sm leading-relaxed text-[#1A1C16]">{activeArticle.verifiedDates}</p>
            </div>

            <div className="border-t border-[#DDD8CB] pt-4">
              <h3 className="text-xs font-mono tracking-wider text-[#5C5E53]">Key Facts</h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#2D3127]">
                {activeArticle.keyFacts.map((fact, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono text-xs text-[#7C6A34]">{String(idx + 1).padStart(2, '0')}</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#DDD8CB] pt-4">
              <h3 className="text-xs font-mono tracking-wider text-[#5C5E53]">Sources &amp; References</h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#54574D]">
                {activeArticle.sources.map((src, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <ExternalLink className="sb-icon mt-0.5 h-4 w-4 shrink-0 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    <span>{src}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </article>
    );
  }

  return (
    <div className="bg-[#FBF9F5]">
      {/* Archival Masthead */}
      <section className="relative overflow-hidden border-b border-[#DDD8CB] bg-[#1D2218] text-[#FAF8F2]">
        <img
          src="/src/assets/images/history_legacy_archive_1798021164632.jpg"
          alt="Archival heritage study of monumental stone parade colonnades"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161B12] via-[#1B2217]/75 to-[#161B12]/60" />
        <div className="relative mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <p className="text-xs font-mono tracking-widest text-[#DEC075]">Historical Archive</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight md:text-5xl">
            THE LEGACY OF COURAGE
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#DDDAD0] md:text-lg">
            Discover the history, evolution, traditions and journey of the Indian Army—written from verified historical records and clearly separating facts from interpretation.
          </p>
        </div>
      </section>

      {/* Interactive Chronological Timeline Rail */}
      <section className="border-b border-[#DDD8CB] bg-[#F2EFE7]">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-medium text-[#1A1C16]">Chronological Timeline</h2>
            <p className="text-xs font-mono text-[#6B6D61]">Select any year to read the full chapter</p>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-3">
            {timeline.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.articleSlug && setActiveSlug(item.articleSlug)}
                className="sb-card w-60 shrink-0 border border-[#D3CDBD] bg-[#FFFFFF] p-4 text-left hover:border-[#34452F]"
              >
                <p className="font-mono text-lg font-medium tabular-nums text-[#7C6A34]">{item.yearLabel}</p>
                <p className="mt-1 text-sm font-semibold text-[#1A1C16]">{item.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#54574D]">{item.summary}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Category Filter + 14 Chapters Archive */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-[#DDD8CB] pb-5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all' ? 'bg-[#2A3B24] text-[#F6F4EE]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
            }`}
          >
            All Chapters ({articles.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.slug ? 'bg-[#2A3B24] text-[#F6F4EE]' : 'bg-[#EFECE3] text-[#3F4239] hover:bg-[#E4E0D4]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((article, idx) => (
            <button
              key={article.slug}
              type="button"
              data-reveal="fade-up"
              data-stagger={idx % 6}
              onClick={() => setActiveSlug(article.slug)}
              className="sb-card group flex flex-col border border-[#DDD8CB] bg-[#FFFFFF] text-left hover:border-[#34452F]"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#22281D]">
                <img
                  src={article.imageUrl}
                  alt={article.imageCaption}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="sb-img-zoom h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-mono text-[#6B6D61]">
                  {String(idx + 1).padStart(2, '0')} <span aria-hidden="true">·</span> {article.eraLabel}
                </p>
                <h3 className="mt-2 font-display text-xl font-medium leading-snug text-[#1A1C16] group-hover:text-[#2A3B24]">
                  {article.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#54574D]">{article.introduction}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#ECE8DE] pt-3 text-xs text-[#6B6D61]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="sb-icon h-4 w-4 text-[#74836A]" strokeWidth={SB_ICON_STROKE} aria-hidden="true" />
                    {article.readMinutes} min read
                  </span>
                  <span className="font-medium text-[#2A3B24]">Read Chapter</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

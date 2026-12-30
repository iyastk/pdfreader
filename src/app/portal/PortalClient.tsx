'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Globe,
  ListOrdered,
  FileText,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  Bookmark,
  Pin,
} from 'lucide-react';
import { Category, Document, Level, Medium, ResourceType, Stream } from '@/types';
import {
  getLevelMeta,
  getResourceTypeMeta,
  getSubjectEmoji,
  inferDocumentMetadata,
  isValidLevel,
  RESOURCE_TYPES,
  STREAMS,
} from '@/lib/studyMeta';
import { useLevel } from '@/context/LevelContext';
import LevelSwitcher from '@/components/LevelSwitcher';

interface PortalClientProps {
  categories: Array<Category & { documentCount: number }>;
  documents: Document[];
  initialLevel?: Level;
}

function cleanDocumentTitle(title: string, categoryName: string): string {
  let clean = title;
  const catRegex = new RegExp(`(?:sslc|plus one|plus two|\\+1|\\+2)[-\\s]*${categoryName}[-\\s]*`, 'gi');
  clean = clean.replace(catRegex, '');
  clean = clean.replace(/\s*-\s*-\s*/g, ' - ').replace(/\s{2,}/g, ' ').trim();
  if (clean.startsWith('- ')) clean = clean.substring(2);
  return clean || title;
}

export default function PortalClient({ categories, documents, initialLevel }: PortalClientProps) {
  const { level, setLevel } = useLevel();
  const [activeTab, setActiveTab] = useState<'directory' | 'webview'>('directory');
  const [selectedStream, setSelectedStream] = useState<'all' | Stream>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ResourceType>('all');
  const [mediumFilter, setMediumFilter] = useState<'all' | Medium>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [directUrl, setDirectUrl] = useState('');
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    if (initialLevel && isValidLevel(initialLevel) && initialLevel !== level) {
      setLevel(initialLevel, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLevel]);

  // Reset sub-filters when switching class level
  useEffect(() => {
    setSelectedStream('all');
    setSelectedCategory('all');
    setTypeFilter('all');
    setMediumFilter('all');
    setYearFilter('all');
  }, [level]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const levelMeta = getLevelMeta(level);
  const isHigherSecondary = level === 'hs1' || level === 'hs2';

  // Documents belonging to active level (with inferred metadata)
  const levelDocuments = useMemo(() => {
    return documents
      .map((doc) => {
        const cat = categoryMap.get(doc.categoryId);
        const meta = inferDocumentMetadata(doc, cat);
        return { doc, cat, meta };
      })
      .filter((item) => item.meta.level === level);
  }, [documents, categoryMap, level]);

  // Available years in active level
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    levelDocuments.forEach(({ meta }) => {
      if (meta.year) years.add(meta.year);
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [levelDocuments]);

  // Available resource types in active level
  const resourceTypeCounts = useMemo(() => {
    const map = new Map<ResourceType, number>();
    levelDocuments.forEach(({ meta }) => {
      map.set(meta.resourceType, (map.get(meta.resourceType) || 0) + 1);
    });
    return map;
  }, [levelDocuments]);

  // Active categories for current level & stream
  const activeCategories = useMemo(() => {
    return categories.filter((c) => {
      if ((c.level || 'sslc') !== level) return false;
      if (isHigherSecondary && selectedStream !== 'all' && c.stream !== selectedStream) return false;
      return c.documentCount > 0;
    });
  }, [categories, level, isHigherSecondary, selectedStream]);

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    const queryLower = searchQuery.toLowerCase().trim();
    return levelDocuments.filter(({ doc, cat, meta }) => {
      if (isHigherSecondary && selectedStream !== 'all' && meta.stream !== selectedStream) {
        return false;
      }
      if (selectedCategory !== 'all' && doc.categoryId !== selectedCategory) {
        return false;
      }
      if (typeFilter !== 'all' && meta.resourceType !== typeFilter) {
        return false;
      }
      if (mediumFilter !== 'all' && meta.medium !== mediumFilter) {
        return false;
      }
      if (yearFilter !== 'all' && meta.year !== yearFilter) {
        return false;
      }
      if (queryLower) {
        const hay = `${doc.title} ${cat?.name || ''} ${doc.chapter || ''} ${doc.term || ''}`.toLowerCase();
        if (!hay.includes(queryLower)) return false;
      }
      return true;
    });
  }, [
    levelDocuments,
    isHigherSecondary,
    selectedStream,
    selectedCategory,
    typeFilter,
    mediumFilter,
    yearFilter,
    searchQuery,
  ]);

  // Group filtered documents by category
  const documentsByCategory = useMemo(() => {
    const map = new Map<string, { category: Category; items: typeof filteredDocuments }>();
    categories.forEach((cat) => {
      if ((cat.level || 'sslc') === level) {
        map.set(cat.id, { category: cat, items: [] });
      }
    });

    filteredDocuments.forEach((entry) => {
      const group = map.get(entry.doc.categoryId);
      if (group) {
        group.items.push(entry);
      }
    });

    return Array.from(map.values()).filter((item) => item.items.length > 0);
  }, [categories, level, filteredDocuments]);

  const handleDirectUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directUrl.trim()) return;
    const target = `/read?url=${encodeURIComponent(directUrl.trim())}&title=${encodeURIComponent(`${levelMeta.shortLabel} Resource`)}`;
    window.location.href = target;
  };

  return (
    <div
      className="mx-auto max-w-5xl px-6 sm:px-10 py-6 sm:py-8 focus:outline-none pb-32"
      style={{ paddingLeft: '24px', paddingRight: '24px' }}
    >
      {/* ── Header: Class Switcher + Title + Directory/Live Switcher ── */}
      <div className="mb-6 space-y-4">
        <LevelSwitcher value={level} onChange={(next) => setLevel(next)} />

        <div style={{ paddingLeft: '4px' }}>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            {levelMeta.portalTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            {filteredDocuments.length} notes, question papers, answer keys & modules
          </p>
        </div>

        {/* Dedicated Full-Width Segmented Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/70 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            style={{ paddingLeft: '24px', paddingRight: '24px', paddingTop: '12px', paddingBottom: '12px' }}
            className={`flex items-center justify-center gap-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'directory'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ListOrdered className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">Directory ({levelDocuments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('webview')}
            style={{ paddingLeft: '24px', paddingRight: '24px', paddingTop: '12px', paddingBottom: '12px' }}
            className={`flex items-center justify-center gap-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'webview'
                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">Live Page View</span>
          </button>
        </div>
      </div>

      {/* ── TAB 1: CURATED DIRECTORY VIEW ─────────────── */}
      {activeTab === 'directory' && (
        <div className="space-y-0">
          {/* Search Input */}
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, chapter, year, district..."
              className="w-full rounded-2xl border border-slate-200/90 bg-white pl-11 pr-10 py-3 text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 bg-slate-100 rounded-full h-5 w-5 flex items-center justify-center"
              >
                ✕
              </button>
            )}
          </div>

          {/* Stream Filter Tabs (HS1 / HS2 only) */}
          {isHigherSecondary && (
            <div className="mb-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 scrollbar-none -mx-6 px-6 sm:-mx-10 sm:px-10">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStream('all');
                    setSelectedCategory('all');
                  }}
                  className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-all shadow-2xs ${
                    selectedStream === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50'
                  }`}
                >
                  All Streams
                </button>
                {STREAMS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStream(s.id);
                      setSelectedCategory('all');
                    }}
                    className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-all shadow-2xs ${
                      selectedStream === s.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Resource Type Filter Tabs */}
          <div className="mb-3.5">
            <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto pb-2 pt-1 scrollbar-none -mx-6 px-6 sm:-mx-10 sm:px-10">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                style={{ paddingLeft: '20px', paddingRight: '20px' }}
                className={`flex-shrink-0 whitespace-nowrap rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                  typeFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-600/20'
                    : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50'
                }`}
              >
                All ({levelDocuments.length})
              </button>
              {RESOURCE_TYPES.filter((rt) => (resourceTypeCounts.get(rt.id) || 0) > 0).map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => setTypeFilter(rt.id)}
                  style={{ paddingLeft: '20px', paddingRight: '20px' }}
                  className={`flex-shrink-0 whitespace-nowrap rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                    typeFilter === rt.id
                      ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-600/20'
                      : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50'
                  }`}
                >
                  {rt.label} ({resourceTypeCounts.get(rt.id)})
                </button>
              ))}
            </div>
          </div>

          {/* Medium & Year Filter Row */}
          {(levelDocuments.some((d) => d.meta.medium) || availableYears.length > 0) && (
            <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {(['all', 'EM', 'MM'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMediumFilter(m)}
                  className={`flex-shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                    mediumFilter === m
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {m === 'all' ? 'All Mediums' : m === 'EM' ? 'English Medium (EM)' : 'Malayalam Medium (MM)'}
                </button>
              ))}
              {availableYears.length > 0 && (
                <select
                  aria-label="Filter by year"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Subject Filter Tabs */}
          {activeCategories.length > 0 && (
            <div className="mb-7">
              <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto pb-2.5 pt-1 scrollbar-none -mx-6 px-6 sm:-mx-10 sm:px-10">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  style={{ paddingLeft: '20px', paddingRight: '20px' }}
                  className={`flex-shrink-0 whitespace-nowrap rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                    selectedCategory === 'all'
                      ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-500 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  All Subjects
                </button>
                {activeCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{ paddingLeft: '20px', paddingRight: '20px' }}
                    className={`flex-shrink-0 whitespace-nowrap rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                      selectedCategory === cat.id
                        ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-500 shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    {getSubjectEmoji(cat.name, cat.emoji)} {cat.name} ({cat.documentCount})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Document List ─────────────────────────── */}
          {documentsByCategory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center my-6">
              <BookOpen className="mx-auto h-12 w-12 text-slate-300 mb-3" />
              <h3 className="text-sm sm:text-base font-bold text-slate-700">
                {levelDocuments.length === 0
                  ? `${levelMeta.shortLabel} materials coming soon`
                  : 'No materials match your filter'}
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                {levelDocuments.length === 0
                  ? 'You can also paste any Google Drive or PDF link in the Live Page View tab.'
                  : 'Try clearing your search query or resetting filters.'}
              </p>
              {levelDocuments.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('webview')}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
                >
                  Open Link in Live Reader
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStream('all');
                    setSelectedCategory('all');
                    setTypeFilter('all');
                    setMediumFilter('all');
                    setYearFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-100 transition"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {documentsByCategory.map(({ category, items }) => (
                <div key={category.id} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1 pt-3 pb-1 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-base" role="img" aria-hidden="true">
                        {getSubjectEmoji(category.name, category.emoji)}
                      </span>
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        {category.name}
                      </h2>
                      <span className="rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5">
                        {items.length}
                      </span>
                    </div>

                    <Link
                      href={`/category/${category.id}`}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition"
                    >
                      <span>View All</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="space-y-2">
                    {items.map(({ doc, meta }) => {
                      const typeMeta = getResourceTypeMeta(meta.resourceType);
                      const cleanTitle = cleanDocumentTitle(doc.title, category.name);
                      const isKey = meta.resourceType === 'answer-key';
                      const isNotes = meta.resourceType === 'notes' || meta.resourceType === 'model-exam';

                      return (
                        <Link
                          key={doc.id}
                          href={`/read/${doc.id}`}
                          className="group flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-3.5 shadow-2xs hover:border-indigo-300 hover:shadow-xs active:scale-[0.99] transition-all select-none"
                        >
                          <div
                            className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border ${
                              isKey
                                ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                                : isNotes
                                ? 'bg-violet-50 border-violet-100 text-violet-600'
                                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                            }`}
                          >
                            {isKey ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : isNotes ? (
                              <Bookmark className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              {doc.pinned && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-300/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  <Pin className="h-2.5 w-2.5 fill-amber-500 text-amber-600" />
                                  Pinned
                                </span>
                              )}
                              {doc.subfolder && (
                                <span className="rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                  {doc.subfolder}
                                </span>
                              )}
                              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${typeMeta.badgeClass}`}>
                                {typeMeta.shortLabel}
                              </span>
                              {meta.medium && (
                                <span
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                                    meta.medium === 'MM'
                                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                                      : 'bg-slate-100 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {meta.medium}
                                </span>
                              )}
                              {meta.year && (
                                <span className="rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                  {meta.year}
                                </span>
                              )}
                            </div>

                            <p className="line-clamp-2 text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors leading-snug">
                              {cleanTitle}
                            </p>
                          </div>

                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: LIVE WEB VIEW ──────────────────────── */}
      {activeTab === 'webview' && (
        <div className="space-y-4 pt-1">
          <form onSubmit={handleDirectUrlSubmit} className="flex gap-2">
            <input
              type="url"
              value={directUrl}
              onChange={(e) => setDirectUrl(e.target.value)}
              placeholder="Paste any Google Drive or PDF link to open in reader..."
              className="flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 shadow-2xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 active:scale-95 transition shadow-xs"
            >
              Read
            </button>
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-600 hover:bg-slate-50 transition shadow-2xs"
              title="Reload portal"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <iframe
              key={`${level}-${iframeKey}`}
              src={levelMeta.portalExternalUrl}
              title={`${levelMeta.portalTitle} Live View`}
              className="w-full h-[70vh] sm:h-[80vh] border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              loading="lazy"
            />
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, useEffect, useRef, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  ArrowLeft,
  FileText,
  ChevronRight,
  Loader2,
  CheckCircle2,
  Bookmark,
} from 'lucide-react';
import { Category, Document } from '@/types';
import { getCategories, getDocuments } from '@/lib/firestore';
import {
  getLevelMeta,
  getResourceTypeMeta,
  getStreamMeta,
  getSubjectEmoji,
  inferDocumentMetadata,
} from '@/lib/studyMeta';
import { useLevel } from '@/context/LevelContext';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { level: currentLevel } = useLevel();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
      return;
    }

    let active = true;
    setLoading(true);

    Promise.all([getCategories(), getDocuments()])
      .then(([cats, docs]) => {
        if (!active) return;
        setCategories(cats);
        setDocuments(docs);
      })
      .catch((err) => {
        console.error('Failed to load search index:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const cleanQuery = query.trim().toLowerCase();

  const scopedCategories = useMemo(() => {
    if (scope === 'current') {
      return categories.filter((c) => (c.level || 'sslc') === currentLevel);
    }
    return categories;
  }, [categories, scope, currentLevel]);

  const matchingCategories = useMemo(() => {
    if (!cleanQuery) return [];
    return scopedCategories.filter((c) => c.name.toLowerCase().includes(cleanQuery));
  }, [scopedCategories, cleanQuery]);

  const matchingDocuments = useMemo(() => {
    if (!cleanQuery) return [];
    return documents.filter((d) => {
      const cat = categoryMap.get(d.categoryId);
      const meta = inferDocumentMetadata(d, cat);
      if (scope === 'current' && meta.level !== currentLevel) return false;

      const haystack = `${d.title} ${cat?.name || ''} ${d.chapter || ''} ${d.term || ''}`.toLowerCase();
      return haystack.includes(cleanQuery);
    });
  }, [documents, categoryMap, scope, currentLevel, cleanQuery]);

  const results = useMemo(
    () => [
      ...matchingCategories.map((c) => ({ type: 'category' as const, data: c })),
      ...matchingDocuments.map((d) => ({ type: 'document' as const, data: d })),
    ],
    [matchingCategories, matchingDocuments]
  );

  const navigateToResult = (result: (typeof results)[0]) => {
    onClose();
    startTransition(() => {
      if (result.type === 'category') {
        router.push(`/category/${result.data.id}`);
      } else {
        router.push(`/read/${result.data.id}`);
      }
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (results.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = results[selectedIndex];
        if (selected) {
          navigateToResult(selected);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, results, selectedIndex]);

  useEffect(() => {
    if (!listRef.current) return;
    const selectedEl = listRef.current.querySelector('[aria-selected="true"]');
    if (selectedEl) {
      selectedEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [cleanQuery, scope]);

  if (!isOpen) return null;

  const currentLevelMeta = getLevelMeta(currentLevel);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search study materials"
      className="fixed inset-0 z-50 flex items-start justify-center p-0 sm:p-4 sm:pt-16"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-xl bg-white sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden focus-visible:outline-none z-10"
        style={{
          paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)',
          paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 14px)',
        }}
      >
        {/* ── Top Bar: Back Button + Search Input ── */}
        <div className="border-b border-slate-100 px-4 py-3 sm:px-6 space-y-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 active:scale-95 transition flex-shrink-0"
              aria-label="Close search"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="relative flex-1 flex items-center rounded-xl bg-slate-100/90 border border-slate-200/70 px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition">
              <Search className="h-4.5 w-4.5 text-indigo-500 mr-2.5 flex-shrink-0" aria-hidden="true" />
              <input
                id="global-search-input"
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subjects, notes, question papers..."
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none leading-tight"
                autoComplete="off"
                spellCheck="false"
              />

              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400 flex-shrink-0" aria-hidden="true" />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition flex-shrink-0"
                  aria-label="Clear search input"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                  ESC
                </kbd>
              )}
            </div>
          </div>

          {/* Scope Chips: All Classes | Current Class */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                scope === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Classes
            </button>
            <button
              type="button"
              onClick={() => setScope('current')}
              className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                scope === 'current'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Current: {currentLevelMeta.shortLabel}
            </button>
          </div>
        </div>

        {/* ── Scrollable Results / Suggestions ────────── */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6"
          tabIndex={-1}
        >
          {!cleanQuery && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">
                  Subjects ({scope === 'current' ? currentLevelMeta.shortLabel : 'All Classes'})
                </p>
                <div className="flex flex-wrap gap-2">
                  {scopedCategories.slice(0, 18).map((cat) => {
                    const lvl = getLevelMeta(cat.level || 'sslc');
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(`/category/${cat.id}`);
                        }}
                        className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 active:scale-95 transition shadow-2xs whitespace-nowrap"
                      >
                        <span className="text-sm">{getSubjectEmoji(cat.name, cat.emoji)}</span>
                        <span>{cat.name}</span>
                        {scope === 'all' && (
                          <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-bold text-slate-500 border border-slate-200">
                            {lvl.id === 'sslc' ? 'SSLC' : lvl.id === 'hs1' ? '+1' : '+2'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {documents.length > 0 && (
                <div>
                  <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">
                    Recent Study Materials ({documents.length} available)
                  </p>
                  <div className="space-y-2">
                    {documents.slice(0, 5).map((doc) => {
                      const cat = categoryMap.get(doc.categoryId);
                      const meta = inferDocumentMetadata(doc, cat);
                      const lvl = getLevelMeta(meta.level);
                      const typeMeta = getResourceTypeMeta(meta.resourceType);
                      const isKey = meta.resourceType === 'answer-key';
                      const isNotes = meta.resourceType === 'notes' || meta.resourceType === 'model-exam';

                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            router.push(`/read/${doc.id}`);
                          }}
                          className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 text-left shadow-2xs hover:border-indigo-300 active:scale-[0.99] transition group"
                        >
                          <div
                            className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border ${
                              isKey
                                ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                                : isNotes
                                ? 'bg-violet-50 border-violet-100 text-violet-600'
                                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                            }`}
                          >
                            {isKey ? (
                              <CheckCircle2 className="h-4.5 w-4.5" />
                            ) : isNotes ? (
                              <Bookmark className="h-4.5 w-4.5" />
                            ) : (
                              <FileText className="h-4.5 w-4.5" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 mb-0.5 flex-wrap">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                                {lvl.shortLabel}
                              </span>
                              <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${typeMeta.badgeClass}`}>
                                {typeMeta.shortLabel}
                              </span>
                              {meta.medium && (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                  {meta.medium}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                              {doc.title}
                            </p>
                          </div>

                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition flex-shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {cleanQuery && matchingCategories.length > 0 && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                Matching Subjects ({matchingCategories.length})
              </p>
              <div className="space-y-1.5">
                {matchingCategories.map((cat, idx) => {
                  const isSelected = selectedIndex === idx;
                  const lvl = getLevelMeta(cat.level || 'sslc');
                  const streamMeta = getStreamMeta(cat.stream);
                  return (
                    <div
                      key={cat.id}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => navigateToResult({ type: 'category', data: cat })}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl p-3 text-sm transition-all select-none ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold'
                          : 'bg-white border border-slate-200/70 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{getSubjectEmoji(cat.name, cat.emoji)}</span>
                        <div className="min-w-0">
                          <span className="truncate block">{cat.name}</span>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                              {lvl.shortLabel}
                            </span>
                            {streamMeta && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                                {streamMeta.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-indigo-600 flex items-center gap-0.5 font-bold flex-shrink-0">
                        Browse <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {cleanQuery && matchingDocuments.length > 0 && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                Matching Documents ({matchingDocuments.length})
              </p>
              <div className="space-y-2">
                {matchingDocuments.map((doc, idx) => {
                  const itemIndex = matchingCategories.length + idx;
                  const isSelected = selectedIndex === itemIndex;
                  const cat = categoryMap.get(doc.categoryId);
                  const meta = inferDocumentMetadata(doc, cat);
                  const lvl = getLevelMeta(meta.level);
                  const streamMeta = getStreamMeta(meta.stream);
                  const typeMeta = getResourceTypeMeta(meta.resourceType);
                  const isKey = meta.resourceType === 'answer-key';
                  const isNotes = meta.resourceType === 'notes' || meta.resourceType === 'model-exam';

                  return (
                    <div
                      key={doc.id}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => navigateToResult({ type: 'document', data: doc })}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl p-3 text-sm transition-all select-none ${
                        isSelected
                          ? 'bg-indigo-50 border-2 border-indigo-500 shadow-xs'
                          : 'bg-white border border-slate-200/80 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border ${
                          isKey
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                            : isNotes
                            ? 'bg-violet-50 border-violet-100 text-violet-600'
                            : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                        }`}
                      >
                        {isKey ? (
                          <CheckCircle2 className="h-4.5 w-4.5" />
                        ) : (
                          <FileText className="h-4.5 w-4.5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 mb-0.5 flex-wrap">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                            {lvl.shortLabel}
                          </span>
                          {streamMeta && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                              {streamMeta.label}
                            </span>
                          )}
                          <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${typeMeta.badgeClass}`}>
                            {typeMeta.shortLabel}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs font-semibold text-slate-800 leading-snug">
                          {doc.title}
                        </p>
                        {cat && (
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                            {cat.name}
                          </p>
                        )}
                      </div>

                      <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {cleanQuery && results.length === 0 && (
            <div className="p-8 text-center my-4">
              <Search className="mx-auto h-10 w-10 text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-700">No matching study materials found</p>
              <p className="mt-1 text-xs text-slate-400">
                Try searching with another keyword or switching to All Classes.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

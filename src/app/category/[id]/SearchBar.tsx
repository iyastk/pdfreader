'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { Category, Document, Medium, ResourceType } from '@/types';
import DocumentCard from '@/components/DocumentCard';
import EmptyState from '@/components/EmptyState';
import { inferDocumentMetadata, RESOURCE_TYPES } from '@/lib/studyMeta';

interface SearchBarProps {
  documents: Document[];
  category?: Category;
}

type StudyFilter = 'all' | ResourceType | 'em' | 'mm';

export default function SearchBar({ documents, category }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StudyFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        if (query) {
          setQuery('');
        } else {
          inputRef.current?.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query]);

  const enriched = useMemo(() => {
    return documents.map((doc) => ({
      doc,
      meta: inferDocumentMetadata(doc, category),
    }));
  }, [documents, category]);

  // Dynamic counts — only render chips for types/mediums with > 0 documents
  const { typeCounts, emCount, mmCount } = useMemo(() => {
    const map = new Map<ResourceType, number>();
    let em = 0;
    let mm = 0;
    enriched.forEach(({ meta }) => {
      map.set(meta.resourceType, (map.get(meta.resourceType) || 0) + 1);
      if (meta.medium === 'EM') em++;
      if (meta.medium === 'MM') mm++;
    });
    return { typeCounts: map, emCount: em, mmCount: mm };
  }, [enriched]);

  const filtered = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    return enriched
      .filter(({ doc, meta }) => {
        if (filter === 'em' && meta.medium !== ('EM' as Medium)) return false;
        if (filter === 'mm' && meta.medium !== ('MM' as Medium)) return false;
        if (filter !== 'all' && filter !== 'em' && filter !== 'mm' && meta.resourceType !== filter) {
          return false;
        }
        if (cleanQuery && !doc.title.toLowerCase().includes(cleanQuery)) return false;
        return true;
      })
      .map(({ doc }) => doc);
  }, [enriched, query, filter]);

  return (
    <div>
      {/* ── Search Bar Input ───────────────────────── */}
      <div className="relative mb-3">
        <label htmlFor="subject-docs-search" className="sr-only">
          Search documents in this subject
        </label>
        <Search
          className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="subject-docs-search"
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes, question papers, answer keys, chapters…"
          aria-label="Search documents in this subject"
          className="w-full rounded-2xl border border-slate-200/90 bg-white py-3 pl-10 pr-10 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 shadow-sm outline-none transition-all duration-200 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100 hover:border-slate-300"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
            aria-label="Clear search input"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* ── Dynamic Filter Tabs (only non-empty chips) ─────── */}
      <div
        className="mb-4 flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-none"
        role="tablist"
        aria-label="Filter documents"
      >
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 ${
            filter === 'all'
              ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-600/20'
              : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
          }`}
        >
          All ({documents.length})
        </button>

        {RESOURCE_TYPES.filter((rt) => (typeCounts.get(rt.id) || 0) > 0).map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setFilter(rt.id)}
            className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 ${
              filter === rt.id
                ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-600/20'
                : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {rt.label} ({typeCounts.get(rt.id)})
          </button>
        ))}

        {emCount > 0 && (
          <button
            type="button"
            onClick={() => setFilter('em')}
            className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 ${
              filter === 'em'
                ? 'bg-slate-800 text-white shadow-xs ring-2 ring-slate-800/20'
                : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
            }`}
          >
            English Medium ({emCount})
          </button>
        )}

        {mmCount > 0 && (
          <button
            type="button"
            onClick={() => setFilter('mm')}
            className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 ${
              filter === 'mm'
                ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-600/20'
                : 'bg-white border border-amber-200/90 text-amber-800 hover:bg-amber-50'
            }`}
          >
            Malayalam Medium ({mmCount})
          </button>
        )}
      </div>

      {/* ── Document List ──────────────────────────── */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching materials"
          message={
            query
              ? `No documents matched "${query}". Try clearing your search.`
              : 'No documents match the selected filter.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((doc) => (
            <DocumentCard key={doc.id} document={doc} category={category} />
          ))}
        </div>
      )}
    </div>
  );
}

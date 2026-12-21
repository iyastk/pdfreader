'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  GraduationCap,
  ChevronRight,
  Clock,
  Bookmark,
  FileText,
} from 'lucide-react';
import { CategoryWithCount, Level, SavedReadingItem, Stream } from '@/types';
import { getLevelMeta, STREAMS, getSubjectEmoji } from '@/lib/studyMeta';
import { useLevel, isValidLevel } from '@/context/LevelContext';
import LevelSwitcher from './LevelSwitcher';
import HomeSearchBar from './HomeSearchBar';
import CategoryCard from './CategoryCard';
import EmptyState from './EmptyState';
import {
  getBookmarks,
  getRecentReads,
  READING_LIBRARY_EVENT,
} from '@/lib/readingStorage';

interface HomeClientProps {
  categories: CategoryWithCount[];
  initialLevel?: Level;
}

export default function HomeClient({ categories, initialLevel }: HomeClientProps) {
  const { level, setLevel } = useLevel();
  const [selectedStream, setSelectedStream] = useState<'all' | Stream>('all');
  const [recentReads, setRecentReads] = useState<SavedReadingItem[]>([]);
  const [bookmarks, setBookmarks] = useState<SavedReadingItem[]>([]);

  // Apply explicit server route/query level if provided
  useEffect(() => {
    if (initialLevel && isValidLevel(initialLevel) && initialLevel !== level) {
      setLevel(initialLevel, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLevel]);

  // Reset stream filter when switching levels
  useEffect(() => {
    setSelectedStream('all');
  }, [level]);

  // Load Continue Reading & Bookmarks from localStorage
  useEffect(() => {
    const sync = () => {
      setRecentReads(getRecentReads());
      setBookmarks(getBookmarks());
    };
    sync();
    window.addEventListener(READING_LIBRARY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(READING_LIBRARY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const levelMeta = getLevelMeta(level);

  const levelCategories = useMemo(() => {
    return categories.filter((c) => (c.level || 'sslc') === level);
  }, [categories, level]);

  const totalDocsForLevel = useMemo(() => {
    return levelCategories.reduce((sum, c) => sum + c.documentCount, 0);
  }, [levelCategories]);

  const isHigherSecondary = level === 'hs1' || level === 'hs2';

  const filteredCategories = useMemo(() => {
    if (!isHigherSecondary || selectedStream === 'all') {
      return levelCategories;
    }
    return levelCategories.filter((c) => c.stream === selectedStream);
  }, [levelCategories, isHigherSecondary, selectedStream]);

  const groupedByStream = useMemo(() => {
    if (!isHigherSecondary || selectedStream !== 'all') return null;
    return STREAMS.map((stream) => ({
      ...stream,
      items: levelCategories.filter((c) => c.stream === stream.id),
    })).filter((g) => g.items.length > 0);
  }, [isHigherSecondary, selectedStream, levelCategories]);

  const hubHref = level === 'sslc' ? '/portal' : `/portal?level=${level}`;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-6 sm:px-10 py-6 sm:py-8 focus:outline-none pb-28"
      style={{ paddingLeft: '24px', paddingRight: '24px' }}
    >
      {/* ── Hero: Class Switcher + Title + Search ── */}
      <section className="mb-5 space-y-4">
        <LevelSwitcher value={level} onChange={(next) => setLevel(next)} />

        <div className="pl-1" style={{ paddingLeft: '4px' }}>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
              {levelMeta.heroTitle}
            </h1>
            <span className="rounded-lg bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
              {levelMeta.badge}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            {levelCategories.length} subjects • {totalDocsForLevel}{' '}
            {level === 'sslc' ? 'question papers & notes' : 'notes & question papers'}
          </p>
        </div>

        <HomeSearchBar />
      </section>

      {/* ── Dynamic Resource Hub Gateway Banner ── */}
      <Link
        href={hubHref}
        className="mb-6 flex items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-4 sm:p-5 text-white shadow-xs transition-all hover:shadow-md hover:opacity-95 active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm flex-shrink-0">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">
              {levelMeta.portalTitle}
            </p>
            <p className="text-xs text-indigo-100/90 leading-tight truncate mt-1">
              {levelMeta.portalSubtitle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-white/20 px-4 py-2 text-xs font-bold backdrop-blur-sm flex-shrink-0 ml-3">
          <span>Explore</span>
          <ChevronRight className="h-4 w-4" />
        </div>
      </Link>

      {/* ── Compact Continue Reading Strip (only when non-empty) ── */}
      {recentReads.length > 0 && (
        <section className="mb-6" aria-label="Continue Reading">
          <div className="mb-2.5 flex items-center gap-2 pl-1">
            <Clock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">Continue Reading</h2>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 scrollbar-none">
            {recentReads.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href={`/read/${item.id}`}
                className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs hover:border-indigo-300 transition flex-shrink-0 max-w-[240px]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 flex-shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-800">{item.title}</p>
                  <p className="truncate text-[10px] text-slate-400 font-medium">
                    {item.categoryName || getLevelMeta(item.level).shortLabel}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Compact Bookmarks Strip (only when non-empty) ── */}
      {bookmarks.length > 0 && (
        <section className="mb-6" aria-label="Saved Bookmarks">
          <div className="mb-2.5 flex items-center gap-2 pl-1">
            <Bookmark className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">Saved Bookmarks</h2>
            <span className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">
              {bookmarks.length}
            </span>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 scrollbar-none">
            {bookmarks.slice(0, 8).map((item) => (
              <Link
                key={item.id}
                href={`/read/${item.id}`}
                className="flex items-center gap-2.5 rounded-2xl border border-amber-200/70 bg-white px-3.5 py-2.5 shadow-2xs hover:border-amber-300 transition flex-shrink-0 max-w-[240px]"
              >
                <span className="text-base flex-shrink-0">
                  {getSubjectEmoji(item.categoryName || item.title)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-800">{item.title}</p>
                  <p className="truncate text-[10px] text-slate-400 font-medium">
                    {getLevelMeta(item.level).shortLabel}
                    {item.categoryName ? ` • ${item.categoryName}` : ''}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Subjects Section ──────────────────────── */}
      <section id="subjects" aria-labelledby="subjects-heading">
        <div className="mb-3.5 pl-0.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 id="subjects-heading" className="text-base sm:text-lg font-bold text-slate-900">
              Subjects
            </h2>
          </div>
          {filteredCategories.length > 0 && (
            <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
              {filteredCategories.length}
            </span>
          )}
        </div>

        {/* Stream Filter Tabs for HS First (+1) & HS Second (+2) */}
        {isHigherSecondary && (
          <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedStream('all')}
              className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                selectedStream === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
              }`}
            >
              All Streams ({levelCategories.length})
            </button>
            {STREAMS.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => setSelectedStream(stream.id)}
                className={`flex-shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                  selectedStream === stream.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {stream.emoji} {stream.label}
              </button>
            ))}
          </div>
        )}

        {filteredCategories.length === 0 ? (
          <EmptyState
            title="No subjects yet"
            message="The admin hasn't added any study materials yet. Check back soon!"
          />
        ) : groupedByStream ? (
          <div className="space-y-7">
            {groupedByStream.map((group) => (
              <div key={group.id}>
                <div className="mb-3 flex items-center justify-between border-b border-slate-200/70 pb-1.5">
                  <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                    <span>{group.emoji}</span>
                    <span>{group.label}</span>
                  </h3>
                  <span className="text-xs font-bold text-slate-400">{group.items.length}</span>
                </div>
                <div className="grid grid-cols-2 gap-3.5 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {group.items.map((cat, index) => (
                    <CategoryCard
                      key={cat.id}
                      id={cat.id}
                      name={cat.name}
                      emoji={cat.emoji}
                      documentCount={cat.documentCount}
                      index={index}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredCategories.map((cat, index) => (
              <CategoryCard
                key={cat.id}
                id={cat.id}
                name={cat.name}
                emoji={cat.emoji}
                documentCount={cat.documentCount}
                index={index}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}


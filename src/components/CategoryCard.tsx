'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getSubjectEmoji } from '@/lib/studyMeta';

interface CategoryCardProps {
  id: string;
  name: string;
  emoji?: string;
  documentCount: number;
  index: number;
}

export default function CategoryCard({ id, name, emoji: explicitEmoji, documentCount }: CategoryCardProps) {
  const emoji = getSubjectEmoji(name, explicitEmoji);
  const isEmpty = documentCount === 0;

  return (
    <Link
      href={`/category/${id}`}
      className={`group flex items-center gap-3 rounded-2xl border p-3 sm:p-3.5 shadow-xs transition-all hover:shadow-md active:scale-[0.98] select-none ${
        isEmpty
          ? 'border-slate-200/70 bg-white/80 hover:border-indigo-200'
          : 'border-slate-200/90 bg-white hover:border-indigo-300'
      }`}
      aria-label={`${name}, ${isEmpty ? 'Coming soon' : `${documentCount} study materials`}`}
    >
      {/* Icon badge */}
      <div
        className={`flex h-10 w-10 sm:h-11 sm:w-11 flex-shrink-0 items-center justify-center rounded-xl border text-lg sm:text-xl group-hover:scale-105 transition-transform ${
          isEmpty ? 'bg-slate-50/80 border-slate-100 opacity-80' : 'bg-slate-50 border-slate-100'
        }`}
      >
        <span role="img" aria-label={name}>
          {emoji}
        </span>
      </div>

      {/* Subject Name & Count / Coming Soon Badge */}
      <div className="min-w-0 flex-1">
        <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors truncate leading-tight">
          {name}
        </h3>
        {isEmpty ? (
          <span className="mt-1 inline-flex items-center rounded-md bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
            Coming soon
          </span>
        ) : (
          <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
            {documentCount} {documentCount === 1 ? 'paper' : 'papers'}
          </p>
        )}
      </div>

      {/* Subtle chevron */}
      <ChevronRight
        className={`h-4 w-4 transition-all flex-shrink-0 ${
          isEmpty
            ? 'text-slate-200 group-hover:text-indigo-400'
            : 'text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5'
        }`}
      />
    </Link>
  );
}

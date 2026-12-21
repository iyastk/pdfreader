'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Download } from 'lucide-react';
import { Level, ResourceType, Stream } from '@/types';
import { isBookmarked, recordRecentRead, toggleBookmark } from '@/lib/readingStorage';

interface ReadActionsClientProps {
  id: string;
  title: string;
  categoryId: string;
  categoryName?: string;
  level: Level;
  stream?: Stream;
  resourceType?: ResourceType;
  downloadUrl: string | null;
}

export default function ReadActionsClient({
  id,
  title,
  categoryId,
  categoryName,
  level,
  stream,
  resourceType,
  downloadUrl,
}: ReadActionsClientProps) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isBookmarked(id));
    recordRecentRead({
      id,
      title,
      categoryId,
      categoryName,
      level,
      stream,
      resourceType,
    });
  }, [id, title, categoryId, categoryName, level, stream, resourceType]);

  const handleToggleBookmark = () => {
    const next = toggleBookmark({
      id,
      title,
      categoryId,
      categoryName,
      level,
      stream,
      resourceType,
    });
    setSaved(next);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleToggleBookmark}
        className={`flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center sm:gap-1.5 rounded-xl border text-xs font-medium transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          saved
            ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
            : 'border-slate-700/60 bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white'
        }`}
        aria-label={saved ? 'Remove bookmark' : 'Bookmark this PDF'}
        aria-pressed={saved}
      >
        <Bookmark className={`h-4 w-4 ${saved ? 'fill-amber-300' : ''}`} aria-hidden="true" />
        <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
      </button>

      {downloadUrl && (
        <a
          href={downloadUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center sm:gap-1.5 rounded-xl border border-slate-700/60 bg-slate-800/60 text-xs font-medium text-slate-300 transition-all hover:bg-slate-700 hover:text-white active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="Download PDF file"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Download</span>
        </a>
      )}
    </>
  );
}


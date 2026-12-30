'use client';

import Link from 'next/link';
import { FileText, CheckCircle2, ChevronRight, BookOpen, Pin, Folder } from 'lucide-react';
import { Category, Document } from '@/types';
import { getResourceTypeMeta, inferDocumentMetadata } from '@/lib/studyMeta';

interface DocumentCardProps {
  document: Document;
  category?: Category;
}

export default function DocumentCard({ document: doc, category }: DocumentCardProps) {
  const meta = inferDocumentMetadata(doc, category);
  const typeMeta = getResourceTypeMeta(meta.resourceType);
  const isAnswerKey = meta.resourceType === 'answer-key';
  const isNotesOrModel = meta.resourceType === 'notes' || meta.resourceType === 'model-exam';
  const isDIET = meta.resourceType === 'diet-module';

  return (
    <Link
      href={`/read/${doc.id}`}
      aria-label={`Read ${doc.title}`}
      className={`group flex items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 sm:p-4 shadow-sm transition-all duration-200 hover:border-indigo-300 hover:shadow-md hover:shadow-slate-200/60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none select-none ${
        doc.pinned ? 'border-amber-300/90 ring-1 ring-amber-200/60' : 'border-slate-200/80'
      }`}
    >
      {/* Icon */}
      <div
        className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105 ${
          isAnswerKey
            ? 'bg-emerald-50 border-emerald-200/70 text-emerald-600'
            : isNotesOrModel
            ? 'bg-violet-50 border-violet-200/70 text-violet-600'
            : isDIET
            ? 'bg-sky-50 border-sky-200/70 text-sky-600'
            : 'bg-indigo-50 border-indigo-200/70 text-indigo-600'
        }`}
      >
        {isAnswerKey ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        ) : isNotesOrModel ? (
          <BookOpen className="h-5 w-5 text-violet-600" />
        ) : (
          <FileText className="h-5 w-5 text-indigo-600" />
        )}
      </div>

      {/* Info & Badges */}
      <div className="min-w-0 flex-1">
        <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
          {doc.title}
        </h3>

        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
          {doc.pinned && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-300/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
              <Pin className="h-2.5 w-2.5 fill-amber-500 text-amber-600" />
              Pinned
            </span>
          )}

          {doc.subfolder && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
              <Folder className="h-2.5 w-2.5" />
              {doc.subfolder}
            </span>
          )}

          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${typeMeta.badgeClass}`}
          >
            {typeMeta.shortLabel}
          </span>

          {meta.medium === 'EM' && (
            <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
              EM
            </span>
          )}
          {meta.medium === 'MM' && (
            <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
              MM
            </span>
          )}
          {meta.year && (
            <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
              {meta.year}
            </span>
          )}

          <span className="text-[10px] text-slate-400 ml-auto hidden xs:inline">
            In-App PDF
          </span>
        </div>
      </div>

      {/* Read Arrow Button */}
      <div className="flex h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
        <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  );
}

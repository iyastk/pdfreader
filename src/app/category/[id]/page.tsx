import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import SearchBar from './SearchBar';
import { getCategoryById, getDocumentsByCategory } from '@/lib/firestore';
import { getLevelMeta, getStreamMeta, getSubjectEmoji } from '@/lib/studyMeta';
import { ArrowLeft, FileText, Globe, Sparkles } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const category = await getCategoryById(id);
  const levelMeta = getLevelMeta(category?.level || 'sslc');
  return {
    title: category ? `${category.name} (${levelMeta.shortLabel}) — Kerala Study Reader` : 'Subject — Kerala Study Reader',
    description: category ? `Browse all study materials in ${category.name}` : '',
  };
}

export default async function CategoryPage({ params }: Props) {
  const { id } = await params;
  const [category, documents] = await Promise.all([
    getCategoryById(id),
    getDocumentsByCategory(id),
  ]);

  if (!category) notFound();

  const level = category.level || 'sslc';
  const levelMeta = getLevelMeta(level);
  const streamMeta = getStreamMeta(category.stream);
  const levelHomeHref = level === 'sslc' ? '/' : `/?level=${level}`;
  const portalHref = level === 'sslc' ? '/portal' : `/portal?level=${level}`;
  const emoji = getSubjectEmoji(category.name, category.emoji);

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-5 sm:px-8 py-5 sm:py-8 focus:outline-none">
        {/* Breadcrumb: Home / Level / Stream / Subject */}
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs sm:text-sm flex-wrap">
          <Link
            href={levelHomeHref}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all duration-200 -ml-2 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none"
            aria-label="Back to Home"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium">Home</span>
          </Link>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <Link
            href={levelHomeHref}
            className="font-medium text-slate-500 hover:text-indigo-600 transition-colors"
          >
            {levelMeta.shortLabel}
          </Link>
          {streamMeta && (
            <>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-medium text-slate-500">{streamMeta.label}</span>
            </>
          )}
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="font-semibold text-slate-800 truncate max-w-[180px] sm:max-w-xs" aria-current="page">
            {category.name}
          </span>
        </nav>

        {/* Header card */}
        <div className="mb-6 flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex h-12 w-12 sm:h-14 sm:w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-200 text-2xl sm:text-3xl">
            <span role="img" aria-label={category.name}>
              {emoji}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight truncate">
                {category.name}
              </h1>
              <span className="rounded-md bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                {levelMeta.shortLabel}
              </span>
              {streamMeta && (
                <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  {streamMeta.label}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-slate-400">
              <FileText className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium">
                {documents.length === 0
                  ? 'Coming soon — no uploads yet'
                  : `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}
              </span>
            </div>
          </div>
        </div>

        {/* Search + Document list OR Clean Coming Soon State */}
        {documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 sm:p-10 text-center shadow-2xs">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 mb-2">
              Coming Soon
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              {category.name} materials are being curated
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Notes, question papers, and scoring keys for {levelMeta.shortLabel} {category.name} will appear here as soon as they are added. Have a Google Drive PDF link already?
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href={portalHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:shadow-md transition"
              >
                <Globe className="h-3.5 w-3.5" />
                Open link in Live Reader
              </Link>
              <Link
                href={levelHomeHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Browse other subjects
              </Link>
            </div>
          </div>
        ) : (
          <SearchBar documents={documents} category={category} />
        )}
      </main>
    </>
  );
}

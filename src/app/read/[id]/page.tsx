import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getDocumentById, getCategoryById } from '@/lib/firestore';
import { getDirectDownloadUrl, getLevelMeta, inferDocumentMetadata } from '@/lib/studyMeta';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import PDFViewer from './PDFViewer';
import ReadActionsClient from '@/components/ReadActionsClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const doc = await getDocumentById(id);
  return {
    title: doc ? `${doc.title} — Kerala Study Reader` : 'Read — Kerala Study Reader',
    description: doc ? `Reading: ${doc.title}` : 'PDF Reader',
  };
}

export default async function ReadPage({ params }: Props) {
  const { id } = await params;
  const document = await getDocumentById(id);
  if (!document) notFound();

  const category = await getCategoryById(document.categoryId);
  const meta = inferDocumentMetadata(document, category || undefined);
  const levelMeta = getLevelMeta(meta.level);
  const downloadUrl = getDirectDownloadUrl(document);

  return (
    <div
      className="flex h-screen h-[100dvh] flex-col bg-slate-950 overflow-hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {/* ── Top bar ───────────────────────────────── */}
      <header
        className="flex flex-shrink-0 items-center gap-2 border-b border-slate-800/80 bg-slate-900/95 backdrop-blur-md px-3 sm:px-4"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top, 10px))',
          paddingBottom: '10px',
          minHeight: '56px',
        }}
      >
        {/* Back */}
        <Link
          href={`/category/${document.categoryId}`}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-800/60 text-slate-300 transition-all hover:bg-slate-700 hover:text-white hover:border-slate-600 active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
          aria-label="Back to subject documents"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>

        {/* Title */}
        <div className="min-w-0 flex-1 px-1">
          {category && (
            <p className="hidden text-[10px] font-medium text-slate-400 sm:block truncate">
              {levelMeta.shortLabel} • {category.name}
            </p>
          )}
          <h1 className="truncate text-sm font-semibold text-white leading-tight">
            {document.title}
          </h1>
        </div>

        {/* Actions: Bookmark + Download + Open */}
        <div className="flex items-center gap-1.5">
          <ReadActionsClient
            id={document.id}
            title={document.title}
            categoryId={document.categoryId}
            categoryName={category?.name}
            level={meta.level}
            stream={meta.stream}
            resourceType={meta.resourceType}
            downloadUrl={downloadUrl}
          />
          <a
            href={document.driveUrl || document.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center sm:gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white shadow-sm shadow-indigo-900/30 transition-all hover:shadow-md hover:shadow-indigo-700/40 active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label="Open document in external tab"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Open</span>
          </a>
        </div>
      </header>

      {/* ── PDF Viewer ───────────────────────────── */}
      <main id="main-content" tabIndex={-1} className="flex-1 overflow-hidden focus:outline-none">
        <PDFViewer url={document.fileUrl} type={document.type} title={document.title} />
      </main>
    </div>
  );
}

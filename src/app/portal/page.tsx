import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import { getCategoriesWithCounts, getDocuments } from '@/lib/firestore';
import PortalClient from './PortalClient';
import { isValidLevel } from '@/context/LevelContext';
import { Level } from '@/types';

export const metadata: Metadata = {
  title: 'Resource Hub & Portal — Kerala Study Reader',
  description:
    'Complete Kerala SSLC, HS First (+1), and HS Second (+2) subject notes, question papers, answer keys, and modules.',
};

export const dynamic = 'force-dynamic';

interface PortalPageProps {
  searchParams?: Promise<{ level?: string }>;
}

export default async function PortalPage({ searchParams }: PortalPageProps) {
  const params = searchParams ? await searchParams : {};
  const initialLevel: Level | undefined =
    params.level && isValidLevel(params.level) ? params.level : undefined;

  let categories: Awaited<ReturnType<typeof getCategoriesWithCounts>> = [];
  let documents: Awaited<ReturnType<typeof getDocuments>> = [];

  try {
    [categories, documents] = await Promise.all([
      getCategoriesWithCounts(),
      getDocuments(),
    ]);
  } catch (error) {
    console.error('Failed to load portal data:', error);
  }

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="focus:outline-none min-h-[calc(100vh-56px)] pb-20 sm:pb-12">
        <PortalClient categories={categories} documents={documents} initialLevel={initialLevel} />
      </main>
    </>
  );
}

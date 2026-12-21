import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import HomeClient from '@/components/HomeClient';
import { getCategoriesWithCounts } from '@/lib/firestore';
import { isValidLevel } from '@/context/LevelContext';
import { Level } from '@/types';

export const metadata: Metadata = {
  title: 'Kerala Study Reader — SSLC, +1 & +2',
  description: 'Browse Kerala SSLC, HS First (+1), and HS Second (+2) study materials organized by class and subject.',
};

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams?: Promise<{ level?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : {};
  const initialLevel: Level | undefined =
    params.level && isValidLevel(params.level) ? params.level : undefined;

  let categories: Awaited<ReturnType<typeof getCategoriesWithCounts>> = [];

  try {
    categories = await getCategoriesWithCounts();
  } catch (e) {
    console.error('Failed to fetch categories:', e);
  }

  return (
    <>
      <Navbar />
      <HomeClient categories={categories} initialLevel={initialLevel} />
    </>
  );
}

import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import HomeClient from '@/components/HomeClient';
import { getCategoriesWithCounts } from '@/lib/firestore';

export const metadata: Metadata = {
  title: 'HS First (+1) — Kerala Study Reader',
  description: 'Browse Kerala Plus One (HS First) notes, question papers, answer keys, and lab manuals.',
};

export const dynamic = 'force-dynamic';

export default async function HsFirstPage() {
  let categories: Awaited<ReturnType<typeof getCategoriesWithCounts>> = [];
  try {
    categories = await getCategoriesWithCounts();
  } catch (e) {
    console.error('Failed to fetch categories:', e);
  }

  return (
    <>
      <Navbar />
      <HomeClient categories={categories} initialLevel="hs1" />
    </>
  );
}


import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import HomeClient from '@/components/HomeClient';
import { getCategoriesWithCounts } from '@/lib/firestore';

export const metadata: Metadata = {
  title: 'HS Second (+2) — Kerala Study Reader',
  description: 'Browse Kerala Plus Two (HS Second) notes, question papers, scoring keys, and lab manuals.',
};

export const dynamic = 'force-dynamic';

export default async function HsSecondPage() {
  let categories: Awaited<ReturnType<typeof getCategoriesWithCounts>> = [];
  try {
    categories = await getCategoriesWithCounts();
  } catch (e) {
    console.error('Failed to fetch categories:', e);
  }

  return (
    <>
      <Navbar />
      <HomeClient categories={categories} initialLevel="hs2" />
    </>
  );
}


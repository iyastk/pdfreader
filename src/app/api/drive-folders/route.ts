import { NextResponse } from 'next/server';
import { getLiveDriveFolderDocuments } from '@/lib/driveSync';

export const dynamic = 'force-dynamic';

export async function GET() {
  const documents = await getLiveDriveFolderDocuments();
  return NextResponse.json(
    { documents, syncedAt: new Date().toISOString() },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}


import { Document, Level, ResourceType } from '@/types';

export interface WatchedDriveFolder {
  folderId: string;
  label: string;
  categoryId: string;
  level: Level;
  defaultSubfolder: string;
  defaultResourceType: ResourceType;
  pinLatest?: boolean;
}

/**
 * Public Google Drive folders automatically synced into the app.
 * Whenever a new PDF is uploaded to any of these folders in Google Drive,
 * it will automatically appear in the app without redeploying.
 */
export const WATCHED_DRIVE_FOLDERS: WatchedDriveFolder[] = [
  {
    folderId: '1yZsOIv9-G7B51rmMkswC8agTnW97zo7Z',
    label: 'SSLC PREP',
    categoryId: 'sslc-aic-exam-notes',
    level: 'sslc',
    defaultSubfolder: 'Study Material',
    defaultResourceType: 'notes',
    pinLatest: true,
  },
  {
    folderId: '16q-qDKFwKyMN8Ixb_2r8P9pRC7uQoqkX',
    label: 'Common',
    categoryId: 'sslc-aic-exam-notes',
    level: 'sslc',
    defaultSubfolder: 'Study Material',
    defaultResourceType: 'notes',
    pinLatest: true,
  },
];

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifySubfolder(title: string, fallback: string): string {
  const lower = title.toLowerCase();
  if (
    lower.includes('model') ||
    lower.includes('question paper') ||
    lower.includes('sample paper') ||
    lower.includes('qp')
  ) {
    return 'Model Question Papers';
  }
  if (
    lower.includes('maths') ||
    lower.includes('mathematics') ||
    title.includes('ഗണിതം')
  ) {
    return fallback === 'Study Material' ? fallback : 'Maths';
  }
  return fallback;
}

function classifyResourceType(title: string, fallback: ResourceType): ResourceType {
  const lower = title.toLowerCase();
  if (lower.includes('answer') || lower.includes('scoring key') || lower.includes('key')) {
    return 'answer-key';
  }
  if (lower.includes('model')) return 'model-exam';
  if (lower.includes('question paper') || lower.includes('qp')) return 'question-paper';
  return fallback;
}

function parseFolderHtml(html: string, config: WatchedDriveFolder): Document[] {
  const docs: Document[] = [];
  const entryRegex =
    /<div class="flip-entry"[^>]*id="entry-([^"]+)"[\s\S]*?<a[^>]+href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([\s\S]*?)<\/div>/g;

  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = entryRegex.exec(html)) !== null) {
    const entryId = match[1].trim();
    const href = decodeEntities(match[2]);
    const rawTitle = decodeEntities(match[3].replace(/<[^>]*>/g, ''));

    // Skip nested folders for direct PDF list; only include file entries
    if (href.includes('/drive/folders/')) continue;

    const fileIdMatch = href.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const fileId = fileIdMatch ? fileIdMatch[1] : entryId;
    if (!fileId) continue;

    const cleanTitle = rawTitle.replace(/\.pdf$/i, '').trim() || rawTitle;

    docs.push({
      id: `drive-${fileId}`,
      title: cleanTitle,
      categoryId: config.categoryId,
      type: 'drive_link',
      fileUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
      fileId,
      level: config.level,
      resourceType: classifyResourceType(cleanTitle, config.defaultResourceType),
      subfolder: classifySubfolder(cleanTitle, config.defaultSubfolder),
      pinned: Boolean(config.pinLatest && index === 0),
      createdAt: new Date(Date.now() - index * 1000).toISOString(),
    });
    index++;
  }

  return docs;
}

async function fetchSingleFolder(config: WatchedDriveFolder): Promise<Document[]> {
  try {
    const res = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${config.folderId}#list`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; KeralaStudyReader/1.0)',
        },
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    return parseFolderHtml(html, config);
  } catch (err) {
    console.warn(`[driveSync] Failed to fetch folder ${config.folderId}:`, err);
    return [];
  }
}

/**
 * Fetch live documents from all watched Google Drive folders.
 * Runs directly on the server; in the browser, calls `/api/drive-folders` to avoid CORS.
 */
export async function getLiveDriveFolderDocuments(): Promise<Document[]> {
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/drive-folders', { cache: 'no-store' });
      if (!res.ok) return [];
      const data = (await res.json()) as { documents?: Document[] };
      return Array.isArray(data.documents) ? data.documents : [];
    } catch {
      return [];
    }
  }

  const results = await Promise.all(WATCHED_DRIVE_FOLDERS.map(fetchSingleFolder));
  const seen = new Set<string>();
  const combined: Document[] = [];
  for (const list of results) {
    for (const item of list) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }
  }
  return combined;
}


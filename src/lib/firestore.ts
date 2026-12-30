import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { Category, Document, Level, ResourceType, Stream, Medium } from '@/types';
import { DHSE_CATEGORIES, getCuratedDocuments } from '@/data/dhseCatalog';
import { normalizeCategoryName } from '@/lib/studyMeta';
import { getLiveDriveFolderDocuments, WATCHED_DRIVE_FOLDERS } from '@/lib/driveSync';

// ─── Categories ──────────────────────────────────────────────────────────────

function normalizeFirestoreCategory(id: string, raw: Record<string, unknown>): Category {
  return {
    id,
    name: normalizeCategoryName(String(raw.name || '')),
    level: (raw.level as Level) || 'sslc',
    stream: raw.stream as Stream | undefined,
    emoji: raw.emoji as string | undefined,
    createdAt: raw.createdAt as Category['createdAt'],
  };
}

function normalizeFirestoreDocument(id: string, raw: Record<string, unknown>): Document {
  return {
    id,
    title: String(raw.title || ''),
    categoryId: String(raw.categoryId || ''),
    type: (raw.type as Document['type']) || 'drive_link',
    fileUrl: String(raw.fileUrl || ''),
    createdAt: raw.createdAt as Document['createdAt'],
    level: (raw.level as Level) || undefined,
    stream: raw.stream as Stream | undefined,
    resourceType: raw.resourceType as ResourceType | undefined,
    medium: raw.medium as Medium | undefined,
    year: raw.year as number | string | undefined,
    term: raw.term as string | undefined,
    chapter: raw.chapter as string | undefined,
    subfolder: raw.subfolder as string | undefined,
    pinned: Boolean(raw.pinned),
    pinnedAt: raw.pinnedAt as string | number | undefined,
    driveUrl: raw.driveUrl as string | undefined,
    fileId: raw.fileId as string | undefined,
    addedAt: raw.addedAt as string | undefined,
  };
}

function sortDocumentsPinnedFirst(docs: Document[]): Document[] {
  return [...docs].sort((a, b) => {
    const ap = a.pinned ? 1 : 0;
    const bp = b.pinned ? 1 : 0;
    if (ap !== bp) return bp - ap;
    return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
  });
}

function getTimestampMillis(val: Document['createdAt']): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof val === 'object' && 'toMillis' in val && typeof val.toMillis === 'function') {
    return val.toMillis();
  }
  return 0;
}

export async function getCategories(): Promise<Category[]> {
  let firestoreCats: Category[] = [];
  try {
    const q = query(collection(db, 'categories'), orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(q);
    firestoreCats = snapshot.docs.map((d) => normalizeFirestoreCategory(d.id, d.data()));
  } catch (err) {
    console.error('getCategories error (falling back to unordered):', err);
    const snapshot = await getDocs(collection(db, 'categories'));
    firestoreCats = snapshot.docs.map((d) => normalizeFirestoreCategory(d.id, d.data()));
  }

  // Merge Firestore categories with seeded DHSE +1 / +2 subjects (Firestore overrides by id)
  const mergedMap = new Map<string, Category>();
  DHSE_CATEGORIES.forEach((cat) => mergedMap.set(cat.id, cat));
  firestoreCats.forEach((cat) => mergedMap.set(cat.id, cat));

  // Keep Firestore order first (SSLC), then DHSE seeds
  const seen = new Set<string>();
  const ordered: Category[] = [];
  firestoreCats.forEach((c) => {
    seen.add(c.id);
    ordered.push(mergedMap.get(c.id)!);
  });
  DHSE_CATEGORIES.forEach((c) => {
    if (!seen.has(c.id)) {
      ordered.push(c);
    }
  });

  return ordered;
}

export async function getCategoryById(id: string): Promise<Category | null> {
  // Check seeded DHSE categories first to avoid extra read when id is static seed
  const seeded = DHSE_CATEGORIES.find((c) => c.id === id);
  try {
    const docRef = doc(db, 'categories', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return normalizeFirestoreCategory(docSnap.id, docSnap.data());
    }
  } catch (err) {
    if (!seeded) console.error('getCategoryById error:', err);
  }
  return seeded || null;
}

export async function createCategory(
  name: string,
  options?: { level?: Level; stream?: Stream; emoji?: string }
): Promise<string> {
  const payload: Record<string, unknown> = {
    name: normalizeCategoryName(name),
    level: options?.level || 'sslc',
    createdAt: serverTimestamp(),
  };
  if (options?.stream) payload.stream = options.stream;
  if (options?.emoji) payload.emoji = options.emoji;

  const docRef = await addDoc(collection(db, 'categories'), payload);
  return docRef.id;
}

export async function deleteCategory(id: string): Promise<void> {
  // Also delete all documents in this category
  const docs = await getDocumentsByCategory(id);
  await Promise.all(docs.map((d) => deleteDocument(d.id)));
  await deleteDoc(doc(db, 'categories', id));
}

// ─── Documents ───────────────────────────────────────────────────────────────

export async function getDocuments(): Promise<Document[]> {
  let firestoreDocs: Document[] = [];
  try {
    const q = query(collection(db, 'documents'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    firestoreDocs = snapshot.docs.map((d) => normalizeFirestoreDocument(d.id, d.data()));
  } catch (err) {
    // Fallback: fetch without ordering if index is missing
    console.error('getDocuments error (falling back to unordered):', err);
    const snapshot = await getDocs(collection(db, 'documents'));
    firestoreDocs = snapshot.docs.map((d) => normalizeFirestoreDocument(d.id, d.data()));
    firestoreDocs.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  }

  const [curated, liveDriveDocs] = [getCuratedDocuments(), await getLiveDriveFolderDocuments()];
  if (curated.length === 0 && liveDriveDocs.length === 0) {
    return sortDocumentsPinnedFirst(firestoreDocs);
  }

  // Merge Firestore + live Drive folders + curated catalog (Firestore takes precedence if same ID)
  const seen = new Set(firestoreDocs.map((d) => d.id));
  const combined = [...firestoreDocs];
  for (const docItem of [...liveDriveDocs, ...curated]) {
    if (!seen.has(docItem.id)) {
      seen.add(docItem.id);
      combined.push(docItem);
    }
  }
  return sortDocumentsPinnedFirst(combined);
}

export async function getDocumentsByCategory(categoryId: string): Promise<Document[]> {
  let firestoreDocs: Document[] = [];
  try {
    // This query requires a composite index: categoryId ASC + createdAt DESC
    const q = query(
      collection(db, 'documents'),
      where('categoryId', '==', categoryId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    firestoreDocs = snapshot.docs.map((d) => normalizeFirestoreDocument(d.id, d.data()));
  } catch (err) {
    // Fallback: fetch by categoryId only, sort client-side
    console.error('getDocumentsByCategory error (falling back):', err);
    const q = query(
      collection(db, 'documents'),
      where('categoryId', '==', categoryId)
    );
    const snapshot = await getDocs(q);
    firestoreDocs = snapshot.docs.map((d) => normalizeFirestoreDocument(d.id, d.data()));
    firestoreDocs.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  }

  const curatedForCat = getCuratedDocuments().filter((d) => d.categoryId === categoryId);
  const hasWatchedFolder = WATCHED_DRIVE_FOLDERS.some((f) => f.categoryId === categoryId);
  const liveForCat = hasWatchedFolder
    ? (await getLiveDriveFolderDocuments()).filter((d) => d.categoryId === categoryId)
    : [];

  if (curatedForCat.length === 0 && liveForCat.length === 0) {
    return sortDocumentsPinnedFirst(firestoreDocs);
  }

  const seen = new Set(firestoreDocs.map((d) => d.id));
  const combined = [...firestoreDocs];
  for (const d of [...liveForCat, ...curatedForCat]) {
    if (!seen.has(d.id)) {
      seen.add(d.id);
      combined.push(d);
    }
  }
  return sortDocumentsPinnedFirst(combined);
}

export async function getDocumentById(id: string): Promise<Document | null> {
  const curated = getCuratedDocuments().find((d) => d.id === id);
  try {
    const docRef = doc(db, 'documents', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return normalizeFirestoreDocument(docSnap.id, docSnap.data());
    }
  } catch (err) {
    if (!curated && !id.startsWith('drive-')) console.error('getDocumentById error:', err);
  }
  if (curated) return curated;

  if (id.startsWith('drive-')) {
    const liveDocs = await getLiveDriveFolderDocuments();
    const matched = liveDocs.find((d) => d.id === id);
    if (matched) return matched;

    const fileId = id.slice('drive-'.length);
    if (fileId) {
      return {
        id,
        title: 'SSLC Study Material',
        categoryId: 'sslc-aic-exam-notes',
        type: 'drive_link',
        fileUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
        fileId,
        level: 'sslc',
        resourceType: 'notes',
      };
    }
  }

  return null;
}

export async function createDocument(data: {
  title: string;
  categoryId: string;
  type: 'firebase_upload' | 'drive_link';
  fileUrl: string;
  level?: Level;
  stream?: Stream;
  resourceType?: ResourceType;
  medium?: Medium;
  year?: number | string;
  term?: string;
  chapter?: string;
  subfolder?: string;
  pinned?: boolean;
  pinnedAt?: string | number;
}): Promise<string> {
  const docRef = await addDoc(collection(db, 'documents'), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function createDocumentsBatch(
  documents: Array<{
    title: string;
    categoryId: string;
    type: 'firebase_upload' | 'drive_link';
    fileUrl: string;
    level?: Level;
    stream?: Stream;
    resourceType?: ResourceType;
    medium?: Medium;
    year?: number | string;
    term?: string;
    chapter?: string;
  }>
): Promise<number> {
  if (documents.length === 0) return 0;
  // Firestore batch limit is 500 operations
  const CHUNK_SIZE = 450;
  let totalSaved = 0;

  for (let i = 0; i < documents.length; i += CHUNK_SIZE) {
    const chunk = documents.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    const docsCol = collection(db, 'documents');

    for (const item of chunk) {
      const docRef = doc(docsCol);
      batch.set(docRef, {
        ...item,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    totalSaved += chunk.length;
  }

  return totalSaved;
}

export async function updateDocument(
  id: string,
  data: Partial<Pick<Document, 'title' | 'categoryId' | 'fileUrl' | 'level' | 'stream' | 'resourceType' | 'medium' | 'year' | 'term' | 'chapter' | 'subfolder' | 'pinned' | 'pinnedAt'>>
): Promise<void> {
  await updateDoc(doc(db, 'documents', id), data);
}

export async function deleteDocument(id: string): Promise<void> {
  await deleteDoc(doc(db, 'documents', id));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Convert any Google Drive share/view/export URL into a clean embed (preview) URL.
 */
export function convertDriveLink(url: string): string {
  const trimmed = url.trim();

  if (trimmed.includes('/preview')) {
    const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }
    return trimmed;
  }

  const folderMatch = trimmed.match(/\/drive\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) {
    return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`;
  }

  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }

  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) {
    return `https://drive.google.com/file/d/${idParamMatch[1]}/preview`;
  }

  const docsMatch = trimmed.match(/docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch) {
    return `https://docs.google.com/file/d/${docsMatch[1]}/preview`;
  }

  return trimmed;
}

/** Get document count per category (with category level defaults & normalized names) */
export async function getCategoriesWithCounts(): Promise<
  Array<Category & { documentCount: number }>
> {
  const [categories, documents] = await Promise.all([getCategories(), getDocuments()]);

  const countMap: Record<string, number> = {};
  documents.forEach((d) => {
    countMap[d.categoryId] = (countMap[d.categoryId] || 0) + 1;
  });

  return categories.map((c) => ({
    ...c,
    documentCount: countMap[c.id] || 0,
  }));
}

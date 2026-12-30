import { Category, Document, Level, Medium, ResourceType, Stream } from '@/types';
import importedHseResources from './hse-resources.json';

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * DHSE KERALA MULTI-LEVEL SUBJECT & RESOURCE CATALOG
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * HOW TO ADD NEW HS FIRST (+1) OR HS SECOND (+2) GOOGLE DRIVE PDFs:
 * 1. Scroll down to `CURATED_DOCUMENTS`.
 * 2. Copy the sample entry in the comments and paste your Google Drive share link
 *    (`https://drive.google.com/file/d/<FILE_ID>/view`) or just the `fileId`.
 * 3. Use any subject `id` from `DHSE_SUBJECT_SEEDS` below (e.g. `hs1-science-physics`,
 *    `hs2-commerce-accountancy`, `hs1-languages-english`).
 * 4. Every entry automatically appears on Home, Subject pages, `/portal`, Ctrl+K
 *    Global Search, and opens inside `/read/[id]` with Download + Bookmarks!
 *
 * Note: You can also upload or import materials via `/admin` into Firestore;
 * Firestore categories/documents and this catalog merge seamlessly.
 */

interface SubjectSeed {
  id: string;
  name: string;
  level: Level;
  stream: Stream;
  emoji: string;
}

const STREAM_SUBJECTS: Record<Stream, Array<{ slug: string; name: string; emoji: string }>> = {
  languages: [
    { slug: 'english', name: 'English', emoji: '📖' },
    { slug: 'malayalam', name: 'Malayalam', emoji: '🌴' },
    { slug: 'hindi', name: 'Hindi', emoji: '✍️' },
    { slug: 'arabic', name: 'Arabic', emoji: '📜' },
    { slug: 'sanskrit', name: 'Sanskrit', emoji: '🕉️' },
    { slug: 'urdu', name: 'Urdu', emoji: '✒️' },
  ],
  science: [
    { slug: 'physics', name: 'Physics', emoji: '⚡' },
    { slug: 'chemistry', name: 'Chemistry', emoji: '🧪' },
    { slug: 'mathematics', name: 'Mathematics', emoji: '📐' },
    { slug: 'biology', name: 'Biology (Botany & Zoology)', emoji: '🧬' },
    { slug: 'computer-science', name: 'Computer Science', emoji: '💻' },
    { slug: 'statistics', name: 'Statistics', emoji: '📈' },
    { slug: 'electronics', name: 'Electronics', emoji: '🔌' },
    { slug: 'geology', name: 'Geology', emoji: '🪨' },
    { slug: 'psychology', name: 'Psychology', emoji: '🧠' },
    { slug: 'home-science', name: 'Home Science', emoji: '🏡' },
  ],
  commerce: [
    { slug: 'accountancy', name: 'Accountancy', emoji: '🧾' },
    { slug: 'business-studies', name: 'Business Studies', emoji: '💼' },
    { slug: 'economics', name: 'Economics', emoji: '💰' },
    { slug: 'computer-applications', name: 'Computer Applications', emoji: '💻' },
    { slug: 'mathematics', name: 'Mathematics', emoji: '📐' },
    { slug: 'statistics', name: 'Statistics', emoji: '📈' },
  ],
  humanities: [
    { slug: 'history', name: 'History', emoji: '🏛️' },
    { slug: 'political-science', name: 'Political Science', emoji: '⚖️' },
    { slug: 'economics', name: 'Economics', emoji: '💰' },
    { slug: 'geography', name: 'Geography', emoji: '🌍' },
    { slug: 'sociology', name: 'Sociology', emoji: '👥' },
    { slug: 'psychology', name: 'Psychology', emoji: '🧠' },
    { slug: 'journalism', name: 'Journalism', emoji: '📰' },
    { slug: 'social-work', name: 'Social Work', emoji: '🤝' },
    { slug: 'philosophy', name: 'Philosophy', emoji: '🦉' },
    { slug: 'gandhian-studies', name: 'Gandhian Studies', emoji: '🕊️' },
    { slug: 'islamic-history', name: 'Islamic History', emoji: '🕌' },
    { slug: 'communicative-english', name: 'Communicative English', emoji: '🗣️' },
  ],
};

function buildLevelSubjects(level: 'hs1' | 'hs2'): SubjectSeed[] {
  const list: SubjectSeed[] = [];
  (Object.keys(STREAM_SUBJECTS) as Stream[]).forEach((stream) => {
    STREAM_SUBJECTS[stream].forEach((subj) => {
      list.push({
        id: `${level}-${stream}-${subj.slug}`,
        name: subj.name,
        level,
        stream,
        emoji: subj.emoji,
      });
    });
  });
  return list;
}

export const DHSE_SUBJECT_SEEDS: SubjectSeed[] = [
  ...buildLevelSubjects('hs1'),
  ...buildLevelSubjects('hs2'),
];

export const SSLC_SPECIAL_CATEGORIES: Category[] = [
  {
    id: 'sslc-aic-exam-notes',
    name: 'AIC Exam Notes and Question Paper',
    level: 'sslc',
    emoji: '📌',
    createdAt: '2026-12-30T00:00:00.000Z',
  },
];

export const DHSE_CATEGORIES: Category[] = [
  ...SSLC_SPECIAL_CATEGORIES,
  ...DHSE_SUBJECT_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    level: seed.level,
    stream: seed.stream,
    emoji: seed.emoji,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
];

export interface CuratedDocumentInput {
  /** Unique slug ID (never change after publishing so /read/[id] links stay stable) */
  id: string;
  title: string;
  /** Must match a subject id in DHSE_SUBJECT_SEEDS or a Firestore category id */
  categoryId: string;
  level: Level;
  stream?: Stream;
  resourceType: ResourceType;
  medium?: Medium;
  year?: number | string;
  term?: string;
  chapter?: string;
  subfolder?: string;
  pinned?: boolean;
  pinnedAt?: string | number;
  /** Paste either full Google Drive share/preview/folder URL OR just `fileId` below */
  driveUrl?: string;
  fileId?: string;
  addedAt?: string;
}

/**
 * ── BULK-ADD GOOGLE DRIVE PDFs HERE ───────────────────────────────────────────
 * Copy and paste this template to add new HS First (+1) or HS Second (+2) PDFs:
 *
 * {
 *   id: 'hs1-physics-2025-public-qp',
 *   title: 'Plus One Physics Annual Exam Question Paper 2025 [EM]',
 *   categoryId: 'hs1-science-physics',
 *   level: 'hs1',
 *   stream: 'science',
 *   resourceType: 'question-paper', // 'question-paper' | 'answer-key' | 'notes' | 'model-exam' | 'diet-module' | 'syllabus' | 'practical'
 *   medium: 'EM',                     // 'EM' | 'MM' (optional)
 *   year: 2025,                       // optional
 *   term: 'Annual',                   // optional e.g. 'Onam' | 'Christmas' | 'Model' | 'Annual' | 'Say'
 *   chapter: 'Chapter 1: Units',      // optional
 *   driveUrl: 'https://drive.google.com/file/d/YOUR_DRIVE_FILE_ID/view',
 *   addedAt: '2026-12-21',
 * },
 */
export const CURATED_DOCUMENTS: CuratedDocumentInput[] = [
  {
    id: 'sslc-aic-study-material-folder',
    title: 'AIC SSLC Prep — Drive Folder (Auto-Synced)',
    categoryId: 'sslc-aic-exam-notes',
    level: 'sslc',
    resourceType: 'notes',
    subfolder: 'Study Material',
    pinned: false,
    year: '2026-27',
    driveUrl: 'https://drive.google.com/drive/folders/1yZsOIv9-G7B51rmMkswC8agTnW97zo7Z',
    addedAt: '2026-12-30',
  },
  {
    id: 'sslc-aic-common-folder',
    title: 'AIC Common Resources — Drive Folder (Auto-Synced)',
    categoryId: 'sslc-aic-exam-notes',
    level: 'sslc',
    resourceType: 'notes',
    subfolder: 'Study Material',
    pinned: false,
    year: '2026-27',
    driveUrl: 'https://drive.google.com/drive/folders/16q-qDKFwKyMN8Ixb_2r8P9pRC7uQoqkX',
    addedAt: '2026-12-30',
  },
];

export function normalizeCuratedDocument(item: CuratedDocumentInput): Document {
  const folderId = item.driveUrl?.match(/\/drive\/folders\/([a-zA-Z0-9_-]+)/)?.[1];
  const extractedId = folderId
    ? undefined
    : item.fileId ||
      item.driveUrl?.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1] ||
      item.driveUrl?.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1];

  const previewUrl = folderId
    ? `https://drive.google.com/embeddedfolderview?id=${folderId}#list`
    : extractedId
    ? `https://drive.google.com/file/d/${extractedId}/preview`
    : item.driveUrl || '';

  return {
    id: item.id,
    title: item.title,
    categoryId: item.categoryId,
    type: 'drive_link',
    fileUrl: previewUrl,
    driveUrl: item.driveUrl || previewUrl,
    fileId: extractedId,
    level: item.level,
    stream: item.stream,
    resourceType: item.resourceType,
    medium: item.medium,
    year: item.year,
    term: item.term,
    chapter: item.chapter,
    subfolder: item.subfolder,
    pinned: item.pinned,
    pinnedAt: item.pinnedAt,
    addedAt: item.addedAt,
    createdAt: item.addedAt || '2026-01-01T00:00:00.000Z',
  };
}

export function getCuratedDocuments(): Document[] {
  const combined = [
    ...CURATED_DOCUMENTS,
    ...(importedHseResources as CuratedDocumentInput[]),
  ];
  const seen = new Set<string>();
  const result: Document[] = [];
  for (const item of combined) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(normalizeCuratedDocument(item));
  }
  return result;
}


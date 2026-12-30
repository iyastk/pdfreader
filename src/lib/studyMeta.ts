import { Category, Document, Level, Medium, ResourceType, Stream } from '@/types';

export const LEVELS: {
  id: Level;
  label: string;
  shortLabel: string;
  badge: string;
  heroTitle: string;
  portalTitle: string;
  portalSubtitle: string;
  portalExternalUrl: string;
}[] = [
  {
    id: 'sslc',
    label: 'SSLC (Class 10)',
    shortLabel: 'SSLC',
    badge: 'Class 10',
    heroTitle: 'Kerala SSLC Materials',
    portalTitle: 'SSLC Resource Hub',
    portalSubtitle: 'Samagra 3-Set, DIET & District Modules',
    portalExternalUrl: 'https://www.aplusblog.in/p/sslc_15.html',
  },
  {
    id: 'hs1',
    label: 'HS First (+1)',
    shortLabel: 'HS First (+1)',
    badge: 'Plus One',
    heroTitle: 'Kerala Plus One (+1) Materials',
    portalTitle: 'HS First (+1) Resource Hub',
    portalSubtitle: 'DHSE Notes, Question Papers, Focus Area & Manuals',
    portalExternalUrl: 'https://www.aplusblog.in/p/plus-one.html',
  },
  {
    id: 'hs2',
    label: 'HS Second (+2)',
    shortLabel: 'HS Second (+2)',
    badge: 'Plus Two',
    heroTitle: 'Kerala Plus Two (+2) Materials',
    portalTitle: 'HS Second (+2) Resource Hub',
    portalSubtitle: 'DHSE Public Papers, Scoring Keys, Notes & Practicals',
    portalExternalUrl: 'https://www.aplusblog.in/p/plus-two.html',
  },
];

export const STREAMS: { id: Stream; label: string; emoji: string }[] = [
  { id: 'languages', label: 'Languages', emoji: '📖' },
  { id: 'science', label: 'Science', emoji: '🔬' },
  { id: 'commerce', label: 'Commerce', emoji: '📊' },
  { id: 'humanities', label: 'Humanities', emoji: '🏛️' },
];

export const RESOURCE_TYPES: {
  id: ResourceType;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    id: 'question-paper',
    label: 'Question Papers',
    shortLabel: 'Question Paper',
    badgeClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  },
  {
    id: 'answer-key',
    label: 'Answer Keys',
    shortLabel: 'Answer Key',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  },
  {
    id: 'notes',
    label: 'Chapter Notes',
    shortLabel: 'Notes',
    badgeClass: 'bg-violet-50 border-violet-200 text-violet-700',
  },
  {
    id: 'model-exam',
    label: 'Model Exams',
    shortLabel: 'Model Exam',
    badgeClass: 'bg-purple-50 border-purple-200 text-purple-700',
  },
  {
    id: 'diet-module',
    label: 'DIET Modules',
    shortLabel: 'DIET Module',
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  {
    id: 'syllabus',
    label: 'Syllabus & Weightage',
    shortLabel: 'Syllabus',
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    id: 'practical',
    label: 'Lab & Practicals',
    shortLabel: 'Practical',
    badgeClass: 'bg-teal-50 border-teal-200 text-teal-700',
  },
];

export function isValidLevel(value: string | null | undefined): value is Level {
  return value === 'sslc' || value === 'hs1' || value === 'hs2';
}

export function getLevelMeta(level?: Level) {
  return LEVELS.find((l) => l.id === level) || LEVELS[0];
}

export function getStreamMeta(stream?: Stream) {
  return STREAMS.find((s) => s.id === stream);
}

export function getResourceTypeMeta(resourceType?: ResourceType) {
  return RESOURCE_TYPES.find((r) => r.id === resourceType) || RESOURCE_TYPES[0];
}

/** Normalize category display names (e.g., "social science" -> "Social Science") */
export function normalizeCategoryName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.toLowerCase() === 'social science') return 'Social Science';
  return trimmed;
}

/** Consistent emoji lookup covering SSLC and all DHSE +1 / +2 subjects */
export function getSubjectEmoji(name: string, explicitEmoji?: string): string {
  if (explicitEmoji) return explicitEmoji;
  const upper = name.toUpperCase();
  if (upper.includes('MATH')) return '📐';
  if (upper.includes('PHYSIC')) return '⚡';
  if (upper.includes('CHEM')) return '🧪';
  if (upper.includes('BIOLOG') || upper.includes('BOTANY') || upper.includes('ZOOLOGY')) return '🧬';
  if (upper.includes('COMPUTER')) return '💻';
  if (upper.includes('STATISTIC')) return '📈';
  if (upper.includes('ELECTRONIC')) return '🔌';
  if (upper.includes('GEOLOG')) return '🪨';
  if (upper.includes('PSYCHOLOG')) return '🧠';
  if (upper.includes('HOME SCIENCE')) return '🏡';
  if (upper.includes('ACCOUNTAN')) return '🧾';
  if (upper.includes('BUSINESS')) return '💼';
  if (upper.includes('ECONOMIC')) return '💰';
  if (upper.includes('ISLAMIC')) return '🕌';
  if (upper.includes('HISTOR') || upper.includes('SOCIAL SCIENCE')) return '🏛️';
  if (upper.includes('POLITICAL')) return '⚖️';
  if (upper.includes('GEOG')) return '🌍';
  if (upper.includes('SOCIOLOG')) return '👥';
  if (upper.includes('JOURNAL')) return '📰';
  if (upper.includes('SOCIAL WORK')) return '🤝';
  if (upper.includes('PHILOSOPH')) return '🦉';
  if (upper.includes('GANDHIAN')) return '🕊️';
  if (upper.includes('COMMUNICATIVE')) return '🗣️';
  if (upper.includes('ENGL')) return '📖';
  if (upper.includes('HINDI')) return '✍️';
  if (upper.includes('MALAYALAM') || upper.includes('PADAVALI')) return '🌴';
  if (upper.includes('ARABIC')) return '📜';
  if (upper.includes('URDU')) return '✒️';
  if (upper.includes('SANSKRIT')) return '🕉️';
  if (upper.includes('ICT')) return '💻';
  if (upper.includes('AIC')) return '📌';
  return '📚';
}

/** Extract Google Drive folder ID from a Drive folder URL */
export function extractDriveFolderId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const folderMatch = trimmed.match(/\/drive\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) return folderMatch[1];
  const embedMatch = trimmed.match(/embeddedfolderview\?id=([a-zA-Z0-9_-]+)/);
  if (embedMatch) return embedMatch[1];
  return null;
}

/** Extract Google Drive file ID from any Drive URL */
export function extractDriveFileId(url?: string): string | null {
  if (!url) return null;
  if (extractDriveFolderId(url)) return null;
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];
  const docsMatch = trimmed.match(
    /docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
  );
  if (docsMatch) return docsMatch[1];
  return null;
}

/** Build a direct download URL for Drive files, direct PDFs, or Firebase Storage URLs */
export function getDirectDownloadUrl(doc: Pick<Document, 'type' | 'fileUrl' | 'driveUrl' | 'fileId'>): string | null {
  if (doc.type === 'firebase_upload') {
    return doc.fileUrl;
  }
  if (extractDriveFolderId(doc.driveUrl || doc.fileUrl)) {
    return null;
  }
  const fileId = doc.fileId || extractDriveFileId(doc.driveUrl || doc.fileUrl);
  if (fileId) {
    return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }
  if (doc.fileUrl.toLowerCase().endsWith('.pdf')) {
    return doc.fileUrl;
  }
  return null;
}

/** Infer normalized metadata for any document (existing SSLC or curated HS1/HS2) */
export function inferDocumentMetadata(
  doc: Document,
  category?: Category
): {
  level: Level;
  stream?: Stream;
  resourceType: ResourceType;
  medium?: Medium;
  year?: string;
} {
  const level: Level = doc.level || category?.level || 'sslc';
  const stream: Stream | undefined = doc.stream || category?.stream;
  const titleLower = doc.title.toLowerCase();
  const titleUpper = doc.title.toUpperCase();

  let resourceType: ResourceType = doc.resourceType || 'question-paper';
  if (!doc.resourceType) {
    if (titleLower.includes('answer') || titleLower.includes('scoring key') || titleLower.includes('key')) {
      resourceType = 'answer-key';
    } else if (titleLower.includes('practical') || titleLower.includes('lab manual') || titleLower.includes('record')) {
      resourceType = 'practical';
    } else if (titleLower.includes('syllabus') || titleLower.includes('scheme') || titleLower.includes('weightage')) {
      resourceType = 'syllabus';
    } else if (titleLower.includes('diet') || titleLower.includes('equip') || titleLower.includes('module')) {
      resourceType = 'diet-module';
    } else if (titleLower.includes('model') || titleLower.includes('samagra') || titleLower.includes('pre-board') || titleLower.includes('onam') || titleLower.includes('christmas')) {
      resourceType = 'model-exam';
    } else if (titleLower.includes('note') || titleLower.includes('focus area') || titleLower.includes('study material') || titleLower.includes('summary') || titleLower.includes('capsule')) {
      resourceType = 'notes';
    } else {
      resourceType = 'question-paper';
    }
  }

  let medium: Medium | undefined = doc.medium;
  if (!medium) {
    if (
      titleUpper.includes('[EM]') ||
      titleUpper.includes('(EM)') ||
      titleUpper.includes(' EM ') ||
      titleUpper.endsWith(' EM') ||
      titleUpper.includes('ENGLISH MEDIUM')
    ) {
      medium = 'EM';
    } else if (
      titleUpper.includes('[MM]') ||
      titleUpper.includes('(MM)') ||
      titleUpper.includes(' MM ') ||
      titleUpper.endsWith(' MM') ||
      titleUpper.includes('MALAYALAM MEDIUM')
    ) {
      medium = 'MM';
    }
  }

  let year: string | undefined = doc.year ? String(doc.year) : undefined;
  if (!year) {
    const yearMatch = doc.title.match(/\b(202[0-9]|201[5-9])\b/);
    if (yearMatch) year = yearMatch[1];
  }

  return { level, stream, resourceType, medium, year };
}


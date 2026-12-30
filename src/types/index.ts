import { Timestamp } from 'firebase/firestore';

export type Level = 'sslc' | 'hs1' | 'hs2';

export type Stream = 'languages' | 'science' | 'commerce' | 'humanities';

export type ResourceType =
  | 'question-paper'
  | 'answer-key'
  | 'notes'
  | 'model-exam'
  | 'diet-module'
  | 'syllabus'
  | 'practical';

export type Medium = 'EM' | 'MM';

export interface Category {
  id: string;
  name: string;
  level?: Level;
  stream?: Stream;
  emoji?: string;
  createdAt?: Timestamp | string;
}

export interface Document {
  id: string;
  title: string;
  categoryId: string;
  type: 'firebase_upload' | 'drive_link';
  fileUrl: string;
  createdAt?: Timestamp | string;
  // Generalized multi-level & metadata fields (optional for backward compatibility)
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
  driveUrl?: string;
  fileId?: string;
  addedAt?: string;
}

export interface CategoryWithCount extends Category {
  documentCount: number;
}

export interface SavedReadingItem {
  id: string;
  title: string;
  categoryId: string;
  categoryName?: string;
  level: Level;
  stream?: Stream;
  resourceType?: ResourceType;
  savedAt: number;
}

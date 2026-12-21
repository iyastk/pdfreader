import { SavedReadingItem } from '@/types';

const RECENT_KEY = 'ksr-recent-reads-v1';
const BOOKMARKS_KEY = 'ksr-bookmarks-v1';
const MAX_RECENT = 8;
const MAX_BOOKMARKS = 30;
export const READING_LIBRARY_EVENT = 'reading-library-updated';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function notifyLibraryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(READING_LIBRARY_EVENT));
  }
}

export function getRecentReads(): SavedReadingItem[] {
  if (typeof window === 'undefined') return [];
  return safeParse<SavedReadingItem[]>(localStorage.getItem(RECENT_KEY), []);
}

export function recordRecentRead(item: Omit<SavedReadingItem, 'savedAt'>): void {
  if (typeof window === 'undefined') return;
  const current = getRecentReads().filter((x) => x.id !== item.id);
  const updated: SavedReadingItem[] = [{ ...item, savedAt: Date.now() }, ...current].slice(
    0,
    MAX_RECENT
  );
  localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  notifyLibraryUpdated();
}

export function getBookmarks(): SavedReadingItem[] {
  if (typeof window === 'undefined') return [];
  return safeParse<SavedReadingItem[]>(localStorage.getItem(BOOKMARKS_KEY), []);
}

export function isBookmarked(id: string): boolean {
  return getBookmarks().some((b) => b.id === id);
}

export function toggleBookmark(item: Omit<SavedReadingItem, 'savedAt'>): boolean {
  if (typeof window === 'undefined') return false;
  const current = getBookmarks();
  const exists = current.some((b) => b.id === item.id);
  const next = exists
    ? current.filter((b) => b.id !== item.id)
    : [{ ...item, savedAt: Date.now() }, ...current].slice(0, MAX_BOOKMARKS);

  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  notifyLibraryUpdated();
  return !exists;
}


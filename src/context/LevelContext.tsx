'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Level } from '@/types';

const LEVEL_STORAGE_KEY = 'ksr-selected-level';

interface LevelContextValue {
  level: Level;
  setLevel: (next: Level, syncUrl?: boolean) => void;
}

const LevelContext = createContext<LevelContextValue | undefined>(undefined);

export function isValidLevel(value: string | null): value is Level {
  return value === 'sslc' || value === 'hs1' || value === 'hs2';
}

export function LevelProvider({ children }: { children: React.ReactNode }) {
  const [level, setLevelState] = useState<Level>('sslc');
  const pathname = usePathname();
  const router = useRouter();

  // Initialize from URL ?level=... first, else localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlLevel = params.get('level');
    if (isValidLevel(urlLevel)) {
      setLevelState(urlLevel);
      localStorage.setItem(LEVEL_STORAGE_KEY, urlLevel);
      return;
    }

    // Check route aliases (/hs-first, /hs-second)
    if (pathname === '/hs-first') {
      setLevelState('hs1');
      localStorage.setItem(LEVEL_STORAGE_KEY, 'hs1');
      return;
    }
    if (pathname === '/hs-second') {
      setLevelState('hs2');
      localStorage.setItem(LEVEL_STORAGE_KEY, 'hs2');
      return;
    }

    const stored = localStorage.getItem(LEVEL_STORAGE_KEY);
    if (isValidLevel(stored)) {
      setLevelState(stored);
    }
  }, [pathname]);

  const setLevel = useCallback(
    (next: Level, syncUrl = true) => {
      setLevelState(next);
      if (typeof window !== 'undefined') {
        localStorage.setItem(LEVEL_STORAGE_KEY, next);
        if (syncUrl && (pathname === '/' || pathname === '/portal')) {
          const url = new URL(window.location.href);
          if (next === 'sslc') {
            url.searchParams.delete('level');
          } else {
            url.searchParams.set('level', next);
          }
          router.replace(`${url.pathname}${url.search}`, { scroll: false });
        }
      }
    },
    [pathname, router]
  );

  return <LevelContext.Provider value={{ level, setLevel }}>{children}</LevelContext.Provider>;
}

export function useLevel() {
  const ctx = useContext(LevelContext);
  if (!ctx) {
    throw new Error('useLevel must be used within a LevelProvider');
  }
  return ctx;
}


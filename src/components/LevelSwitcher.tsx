'use client';

import { LEVELS } from '@/lib/studyMeta';
import { Level } from '@/types';

interface LevelSwitcherProps {
  value: Level;
  onChange: (level: Level) => void;
  compact?: boolean;
}

export default function LevelSwitcher({ value, onChange, compact = false }: LevelSwitcherProps) {
  if (compact) {
    return (
      <div
        role="tablist"
        aria-label="Select Class / Exam Level"
        className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/70"
      >
        {LEVELS.map((item) => {
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all whitespace-nowrap ${
                active
                  ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.id === 'sslc' ? 'SSLC' : item.id === 'hs1' ? '+1' : '+2'}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label="Select Class / Exam Level"
      className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/70 shadow-2xs"
    >
      {LEVELS.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`flex items-center justify-center rounded-xl py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
              active
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            {item.shortLabel}
          </button>
        );
      })}
    </div>
  );
}


import React from 'react';
import { cn } from '../../../lib/cn';
import { Tone, toneClasses } from './tones';

export interface QuickAction {
  label: string;
  icon: React.ReactNode;
  tone: Tone;
  onClick: () => void;
  /** Solid primary button (e.g. "Add New Content"). */
  primary?: boolean;
}

export const QuickActionList: React.FC<{ actions: QuickAction[]; columns?: 1 | 2 }> = ({
  actions,
  columns = 1,
}) => (
  <ul className={cn('grid gap-2 min-w-0', columns === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
    {actions.map((a) => (
      <li key={a.label} className="min-w-0">
        <button
          type="button"
          onClick={a.onClick}
          className={cn(
            'group w-full min-w-0 flex items-center gap-2 px-2.5 py-2 rounded-xl border text-[11.5px] font-semibold text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
            a.primary
              ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
              : toneClasses[a.tone].action,
          )}
        >
          <span
            className={cn(
              'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 [&>svg]:w-4 [&>svg]:h-4 transition-transform duration-150 group-hover:scale-110',
              a.primary ? 'bg-white/15 text-white' : cn('bg-white/80', toneClasses[a.tone].text),
            )}
            aria-hidden
          >
            {a.icon}
          </span>
          <span className="min-w-0 flex-1 leading-tight break-words">{a.label}</span>
        </button>
      </li>
    ))}
  </ul>
);

import React from 'react';
import { cn } from '../../../lib/cn';
import { Tone, toneClasses } from './tones';

export interface CategoryItem {
  label: string;
  count: number | string;
  tone: Tone;
  /** Optional icon; when omitted a coloured dot is shown. */
  icon?: React.ReactNode;
}

interface CategoryListProps {
  items: CategoryItem[];
  /** Makes rows selectable (e.g. to filter the main table). */
  activeLabel?: string | null;
  onSelect?: (label: string) => void;
}

export const CategoryList: React.FC<CategoryListProps> = ({ items, activeLabel, onSelect }) => (
  <ul className="space-y-0.5">
    {items.map((item) => {
      const content = (
        <>
          {item.icon ? (
            <span className={cn('shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5', toneClasses[item.tone].text)} aria-hidden>
              {item.icon}
            </span>
          ) : (
            <span className={cn('w-2 h-2 rounded-full shrink-0', toneClasses[item.tone].dot)} aria-hidden />
          )}
          <span className="flex-1 min-w-0 truncate text-slate-700">{item.label}</span>
          <span className="font-semibold text-slate-700 tabular-nums">
            {typeof item.count === 'number' ? item.count.toLocaleString('en-US') : item.count}
          </span>
        </>
      );
      const base = 'w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg text-[11.5px]';
      return (
        <li key={item.label}>
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(item.label)}
              aria-pressed={activeLabel === item.label}
              className={cn(
                base,
                'text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500',
                activeLabel === item.label ? 'bg-blue-50' : 'hover:bg-slate-50',
              )}
            >
              {content}
            </button>
          ) : (
            <div className={base}>{content}</div>
          )}
        </li>
      );
    })}
  </ul>
);

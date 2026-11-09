import React, { useRef } from 'react';
import { cn } from '../../../lib/cn';

export interface TabItem<K extends string> {
  key: K;
  label: string;
  icon?: React.ReactNode;
}

interface TabBarProps<K extends string> {
  tabs: TabItem<K>[];
  active: K;
  onChange: (key: K) => void;
  /** Underline accent; the mockup uses green for list filters and blue for settings sections. */
  accent?: 'green' | 'blue';
  /** Content aligned to the right of the tabs (e.g. "+ Add User"). */
  trailing?: React.ReactNode;
  ariaLabel: string;
  className?: string;
}

export function TabBar<K extends string>({
  tabs,
  active,
  onChange,
  accent = 'green',
  trailing,
  ariaLabel,
  className,
}: TabBarProps<K>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    refs.current[next]?.focus();
    onChange(tabs[next]!.key);
  };

  return (
    <div className={cn('flex items-end justify-between gap-3 border-b border-slate-200/80 min-w-0', className)}>
      <div role="tablist" aria-label={ariaLabel} className="flex items-end gap-1 overflow-x-auto min-w-0 flex-1 -mb-px">
        {tabs.map((tab, i) => {
          const isActive = tab.key === active;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2.5 text-[11.5px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer rounded-t-md',
                'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500',
                '[&>svg]:w-3.5 [&>svg]:h-3.5',
                isActive
                  ? accent === 'green'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800',
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>
      {trailing && <div className="shrink-0 pb-1.5">{trailing}</div>}
    </div>
  );
}

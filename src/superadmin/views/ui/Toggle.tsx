import React from 'react';
import { cn } from '../../../lib/cn';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Accessible name, e.g. the feature title. */
  label: string;
  showStateText?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, showStateText = true }) => (
  <div className="flex items-center gap-2">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative w-9 h-5 rounded-full transition-colors cursor-pointer shrink-0',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
        checked ? 'bg-emerald-500' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-4',
        )}
      />
    </button>
    {showStateText && (
      <span className="text-[11px] font-semibold text-slate-600 w-6" aria-hidden>
        {checked ? 'On' : 'Off'}
      </span>
    )}
  </div>
);

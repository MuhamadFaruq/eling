import React, { useId } from 'react';
import { ChevronDown, Funnel, Search, X } from 'lucide-react';
import { cn } from '../../../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
  /** Hides the visible label but keeps it for screen readers. */
  hideLabel?: boolean;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  value,
  options,
  onChange,
  className,
  hideLabel,
}) => {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1 min-w-0', className)}>
      {label && (
        <label htmlFor={id} className={cn('text-[10.5px] font-semibold text-slate-600', hideLabel && 'sr-only')}>
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none bg-white border border-slate-200 rounded-lg pl-2.5 pr-7 py-1.5 text-[11.5px] text-slate-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:border-blue-400"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden
        />
      </div>
    </div>
  );
};

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({ value, onChange, placeholder, className }) => (
  <div className={cn('relative', className)}>
    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-[11.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:border-blue-400"
    />
  </div>
);

export interface FilterDef {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

interface FilterBarProps {
  search: { value: string; onChange: (value: string) => void; placeholder: string };
  filters: FilterDef[];
  /** Number of non-default filters (search excluded); the button turns into "Clear" when > 0. */
  activeFilterCount: number;
  onClear: () => void;
  action?: React.ReactNode;
}

/**
 * Search + dropdown filters above a data table. Filtering is live; the trailing button
 * keeps the mockup's "Filter" affordance and doubles as "Clear" once filters are applied.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  search,
  filters,
  activeFilterCount,
  onClear,
  action,
}) => (
  <div className="flex flex-col lg:flex-row lg:items-end gap-3">
    <SearchInput {...search} className="flex-1 min-w-0" />
    <div className="flex flex-wrap items-end gap-2.5">
      {filters.map((f) => (
        <SelectField
          key={f.id}
          label={f.label}
          value={f.value}
          options={f.options}
          onChange={f.onChange}
          className="w-[132px]"
        />
      ))}
      <button
        type="button"
        onClick={onClear}
        disabled={activeFilterCount === 0}
        title={activeFilterCount ? 'Clear all filters' : 'Choose a filter to narrow the list'}
        className={cn(
          'inline-flex items-center gap-1.5 px-3 py-[7px] rounded-lg border text-[11.5px] font-semibold transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
          activeFilterCount
            ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer'
            : 'border-slate-200 bg-white text-slate-700 cursor-default',
        )}
      >
        {activeFilterCount ? <X className="w-3.5 h-3.5" aria-hidden /> : <Funnel className="w-3.5 h-3.5" aria-hidden />}
        {activeFilterCount ? `Clear (${activeFilterCount})` : 'Filter'}
      </button>
      {action}
    </div>
  </div>
);

import React from 'react';
import { Search } from 'lucide-react';
import { popularHelpQueries } from '../../../models/helpSupportModel';

interface HelpSearchSectionProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
}

export const HelpSearchSection: React.FC<HelpSearchSectionProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}) => {
  return (
    <div className="space-y-2.5">
      {/* Main Search Input + Emerald CTA */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
        className="flex items-center gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search for help articles, guides, or topics..."
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200/80 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors shrink-0"
        >
          Search
        </button>
      </form>

      {/* Popular Searches Pills */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="text-slate-400 font-medium">Popular searches:</span>
        {popularHelpQueries.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSearchChange(q)}
            className="px-2.5 py-0.5 rounded-lg bg-blue-50/70 hover:bg-blue-100/80 text-blue-600 font-semibold transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
};


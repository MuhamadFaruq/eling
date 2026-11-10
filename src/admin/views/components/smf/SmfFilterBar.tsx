import React from 'react';

interface SmfFilterBarProps {
  selectedProgram: string;
  onProgramChange: (val: string) => void;
  selectedClass: string;
  onClassChange: (val: string) => void;
  selectedPeriod: string;
  onPeriodChange: (val: string) => void;
  onApply: () => void;
}

export const SmfFilterBar: React.FC<SmfFilterBarProps> = ({
  selectedProgram,
  onProgramChange,
  selectedClass,
  onClassChange,
  selectedPeriod,
  onPeriodChange,
  onApply,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
      <div>
        <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
          Program
        </label>
        <select
          value={selectedProgram}
          onChange={(e) => onProgramChange(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="General English (USH)">General English (USH)</option>
          <option value="TOEFL ITP Preparation">TOEFL ITP Preparation</option>
          <option value="Academic English">Academic English</option>
          <option value="All Programs">All Programs</option>
        </select>
      </div>

      <div>
        <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
          Class
        </label>
        <select
          value={selectedClass}
          onChange={(e) => onClassChange(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="All Classes">All Classes</option>
          <option value="GE-A1">GE-A1</option>
          <option value="GE-B1">GE-B1</option>
          <option value="TOEFL-B1">TOEFL-B1</option>
          <option value="AE-A2">AE-A2</option>
        </select>
      </div>

      <div>
        <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
          Period
        </label>
        <select
          value={selectedPeriod}
          onChange={(e) => onPeriodChange(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
        >
          <option value="Mar 1, 2025 – Mar 31, 2025">
            Mar 1, 2025 – Mar 31, 2025
          </option>
          <option value="Feb 1, 2025 – Feb 28, 2025">
            Feb 1, 2025 – Feb 28, 2025
          </option>
          <option value="Semester 2 (2024/2025)">
            Semester 2 (2024/2025)
          </option>
        </select>
      </div>

      <div>
        <button
          type="button"
          onClick={onApply}
          className="w-full py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  );
};


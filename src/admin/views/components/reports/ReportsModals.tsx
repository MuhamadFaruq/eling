import React, { useState } from 'react';
import { X, FileText, CalendarClock, LayoutGrid } from 'lucide-react';

export const GenerateReportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (title: string, format: 'PDF' | 'CSV' | 'XLSX') => void;
}> = ({ isOpen, onClose, onGenerate }) => {
  const [title, setTitle] = useState('Monthly Program Performance Summary');
  const [format, setFormat] = useState<'PDF' | 'CSV' | 'XLSX'>('PDF');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(title, format);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Generate New Report
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Report Name
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Export Format
            </label>
            <select
              value={format}
              onChange={(e) =>
                setFormat(e.target.value as 'PDF' | 'CSV' | 'XLSX')
              }
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="PDF">PDF Executive Summary</option>
              <option value="CSV">CSV Raw Dataset</option>
              <option value="XLSX">Excel Workbook (XLSX)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
            >
              Generate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ScheduleReportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (frequency: string) => void;
}> = ({ isOpen, onClose, onSchedule }) => {
  const [frequency, setFrequency] = useState('Every Monday at 08:00 AM');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Schedule Recurring Report
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold"
        >
          <option value="Every Monday at 08:00 AM">
            Every Monday at 08:00 AM
          </option>
          <option value="Monthly on the 1st">Monthly on the 1st</option>
          <option value="End of Every Unit">End of Every Unit</option>
        </select>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSchedule(frequency)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
          >
            Save Schedule
          </button>
        </div>
      </div>
    </div>
  );
};

export const CustomAnalyticsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Custom Analytics Builder
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100">
            <input type="checkbox" defaultChecked className="accent-amber-500" />
            <span className="font-semibold text-slate-700">
              Include Cohort Completion Trends
            </span>
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100">
            <input type="checkbox" defaultChecked className="accent-amber-500" />
            <span className="font-semibold text-slate-700">
              Include SMF Engagement Breakdown
            </span>
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100">
            <input type="checkbox" className="accent-amber-500" />
            <span className="font-semibold text-slate-700">
              Compare Semester-over-Semester
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
          >
            Build View
          </button>
        </div>
      </div>
    </div>
  );
};


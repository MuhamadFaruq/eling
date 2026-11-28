import React from 'react';
import { Target, ArrowRight, ExternalLink } from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';

export const ProgramRightSidebar: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs text-slate-800">My Progress</h3>
          <button
            type="button"
            onClick={() => navigateTo('progress')}
            className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
          >
            <span>View Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Progress numbers for this card are not calculated here. Open My Progress for the stored scores.
        </p>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-bold text-xs text-slate-800">My Goal</h3>
          <button
            type="button"
            onClick={() => navigateTo('progress')}
            className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 cursor-pointer"
          >
            Edit Goal
          </button>
        </div>
        <div className="flex items-center gap-3 p-2 rounded-xl bg-purple-50/50 border border-purple-100/60">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">Goals are managed in My Progress</h4>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">No goal is shown on this card.</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs text-slate-800">Upcoming Activities</h3>
          <button
            type="button"
            onClick={() => navigateTo('calendar')}
            className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-3">Open Calendar or Assessment for the stored schedule and tasks.</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => navigateTo('calendar')}
            className="px-3 py-2 rounded-xl text-[10.5px] font-bold bg-white text-blue-600 border border-blue-200 cursor-pointer"
          >
            Open Calendar
          </button>
          <button
            type="button"
            onClick={() => navigateTo('assessment')}
            className="px-3 py-2 rounded-xl text-[10.5px] font-bold bg-white text-emerald-700 border border-emerald-200 cursor-pointer"
          >
            Open Assessment
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs flex flex-col items-start gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-extrabold text-sm shrink-0">
            ?
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">Need Help?</h4>
            <p className="text-[10px] text-slate-400 leading-tight">
              Open Help &amp; Support for tickets and guides.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigateTo('help')}
          className="w-full py-1.5 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
        >
          <span>Go to Help & Support</span>
          <ExternalLink className="w-3 h-3 text-slate-400" />
        </button>
      </div>
    </div>
  );
};

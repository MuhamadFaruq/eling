import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { UpcomingMilestoneItem } from '../../models/adminModel';

interface UpcomingMilestonesListProps {
  milestones: UpcomingMilestoneItem[];
  isLoading?: boolean;
  onViewAll?: () => void;
  onSelectMilestone?: (milestone: UpcomingMilestoneItem) => void;
}

export const UpcomingMilestonesList: React.FC<UpcomingMilestonesListProps> = ({
  milestones,
  isLoading = false,
  onViewAll,
  onSelectMilestone,
}) => {
  const getAccentBar = (color: UpcomingMilestoneItem['color']) => {
    switch (color) {
      case 'purple':
        return 'bg-purple-50 text-purple-700 border-purple-200/70';
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200/70';
      case 'blue':
        return 'bg-blue-50 text-blue-700 border-blue-200/70';
      case 'pink':
        return 'bg-rose-50 text-rose-700 border-rose-200/70';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
              Upcoming Milestones
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Scheduled assessments and key academic dates
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1.5 py-0.5"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Milestones list */}
        {isLoading && milestones.length === 0 ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-14 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : milestones.length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-slate-200">
            <p className="text-xs font-semibold text-slate-600">
              No upcoming milestones scheduled.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {milestones.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMilestone?.(m)}
                className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl border border-transparent hover:border-slate-200/80 hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Date Badge */}
                  <div
                    className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 ${getAccentBar(m.color)}`}
                  >
                    <span className="text-[9px] font-bold uppercase leading-none opacity-80">
                      {m.month}
                    </span>
                    <span className="text-sm font-black leading-none mt-1 tabular-nums">
                      {m.day}
                    </span>
                  </div>

                  {/* Full-width Info without middle redundant icon */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">
                      {m.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                      {m.program} · <span className="text-slate-400">{m.time}</span>
                    </p>
                  </div>
                </div>

                {/* Right Arrow */}
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 shrink-0 transition-all" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

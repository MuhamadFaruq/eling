import React from 'react';
import { ChevronRight, FileText } from 'lucide-react';
import { UpcomingMilestoneItem } from '../../models/adminModel';

interface UpcomingMilestonesListProps {
  milestones: UpcomingMilestoneItem[];
  onViewAll?: () => void;
}

export const UpcomingMilestonesList: React.FC<UpcomingMilestonesListProps> = ({
  milestones,
  onViewAll,
}) => {
  const getColorClasses = (color: UpcomingMilestoneItem['color']) => {
    switch (color) {
      case 'purple':
        return 'bg-purple-100 text-purple-600';
      case 'emerald':
        return 'bg-emerald-100 text-emerald-600';
      case 'amber':
        return 'bg-amber-100 text-amber-600';
      case 'blue':
        return 'bg-blue-100 text-blue-600';
      case 'pink':
        return 'bg-rose-100 text-rose-600';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
            Upcoming Milestones
          </h3>
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer transition-colors"
          >
            View All
          </button>
        </div>

        {/* Milestones list */}
        <div className="space-y-3">
          {milestones.map((m) => {
            const iconBg = getColorClasses(m.color);

            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-50/80 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Date Badge */}
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[9px] font-bold text-slate-400 uppercase leading-none">
                      {m.month}
                    </span>
                    <span className="text-xs font-black text-slate-800 leading-none mt-1">
                      {m.day}
                    </span>
                  </div>

                  {/* Icon */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </div>

                  {/* Info */}
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-800 leading-tight truncate">
                      {m.title}
                    </h4>
                    <p className="text-[10.5px] text-slate-500 font-medium truncate mt-0.5">
                      {m.program}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium leading-none mt-0.5">
                      {m.time}
                    </p>
                  </div>
                </div>

                {/* Right Arrow */}
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 shrink-0 transition-colors" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};


import React from 'react';
import { CheckSquare, Award, Sparkles, ArrowRight } from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { StudentProgressMetrics } from '../../models/studentModel';

interface ProgressCardProps {
  metrics: StudentProgressMetrics;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({ metrics }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-xs text-slate-800">My Progress</h3>
        <button type="button" onClick={() => navigateTo('progress')} className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
          <span>View Details</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="flex items-center gap-4">
        {/* Circular Progress Gauge */}
        <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <path
              className="text-slate-100"
              strokeWidth="3.5"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className="text-[#56CCF2]"
              strokeDasharray={`${metrics.overallPercentage}, 100`}
              strokeWidth="3.5"
              strokeLinecap="round"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-xl font-extrabold text-slate-800 tracking-tight">
              {metrics.overallPercentage}%
            </span>
            <span className="text-[9px] text-slate-400 font-semibold -mt-1">Overall Progress</span>
          </div>
        </div>

        {/* Breakdown Items */}
        <div className="space-y-2 flex-1 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-md bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckSquare className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] text-slate-600 font-medium">Completed Units</span>
            </div>
            <span className="font-bold text-slate-800 text-[11px]">
              {metrics.completedUnits} / {metrics.totalUnits}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-md bg-amber-100/80 text-amber-600 flex items-center justify-center shrink-0">
                <Award className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] text-slate-600 font-medium">Average Score</span>
            </div>
            <span className="font-bold text-slate-800 text-[11px]">{metrics.averageScore}%</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-md bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] text-slate-600 font-medium">Learning Streak</span>
            </div>
            <span className="font-bold text-slate-800 text-[11px]">{metrics.learningStreakDays} days</span>
          </div>
        </div>
      </div>
    </div>
  );
};

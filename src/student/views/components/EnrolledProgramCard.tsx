import React from 'react';
import { Calendar, Globe2, BarChart2, ArrowRight } from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { EnrolledProgram } from '../../models/learningProgramModel';

interface EnrolledProgramCardProps {
  program: EnrolledProgram;
}

export const EnrolledProgramCard: React.FC<EnrolledProgramCardProps> = ({ program }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-xs transition-shadow flex flex-col lg:flex-row items-center gap-5 justify-between">
      {/* Left: Thumbnail & Details */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
        {/* Campus Thumbnail */}
        <div className="relative w-full sm:w-44 h-28 shrink-0 rounded-xl overflow-hidden shadow-2xs">
          <img
            src={program.thumbnail}
            alt={program.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Text Info */}
        <div className="space-y-2 flex-1 min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
            {program.title}
          </h2>

          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {program.duration}
            </span>
            <span className="flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-slate-400" />
              {program.category}
            </span>
            <span className="flex items-center gap-1.5">
              <BarChart2 className="w-3.5 h-3.5 text-slate-400" />
              {program.level}
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
            {program.description}
          </p>

          {/* Progress row */}
          <div className="flex items-center gap-3 pt-1">
            <div className="flex-1 max-w-xs bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${program.progressPercent}%` }}
              />
            </div>
            <span className="text-xs font-bold text-slate-600">
              {program.progressPercent}% complete
            </span>
          </div>
        </div>
      </div>

      {/* Right: Program Ends in & Action Button */}
      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
        <div className="bg-blue-50/60 border border-blue-100/70 rounded-xl px-4 py-2.5 text-left lg:text-right min-w-[130px]">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Calendar className="w-3.5 h-3.5 text-blue-600" />
            <span>Program Ends In</span>
          </div>
          <div className="text-lg font-extrabold text-slate-800 leading-tight mt-0.5">
            {program.daysRemaining} days
          </div>
          <p className="text-[10px] text-slate-400 font-medium">{program.endDate}</p>
        </div>

        <button type="button" onClick={() => navigateTo('learnspace')} className="px-5 py-2.5 rounded-xl bg-[#5B50E5] hover:bg-[#4d42db] active:scale-[0.99] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer whitespace-nowrap">
          <span>Continue Learning</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

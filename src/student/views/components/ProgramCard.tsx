import React from 'react';
import { navigateTo } from '../../../lib/navigate';
import { LearningProgram } from '../../models/studentModel';

interface ProgramCardProps {
  program: LearningProgram;
}

export const ProgramCard: React.FC<ProgramCardProps> = ({ program }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
      <div>
        {/* Header with Icon and Title */}
        <div className="flex items-start gap-2.5 mb-3">
          <img
            src={program.icon}
            alt={program.title}
            className="w-9 h-9 object-contain shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">
              {program.title}
            </h4>
            <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
              {program.badge}
            </p>
          </div>
        </div>

        {/* Progress Bar and Indicator */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-500 ${
                program.progress > 0
                  ? program.id === 3
                    ? 'bg-blue-600'
                    : 'bg-teal-500'
                  : 'bg-transparent'
              }`}
              style={{ width: `${program.progress}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-slate-600 shrink-0">
            {program.progress > 0 ? `${program.progress}%` : 'Not Started'}
          </span>
        </div>
      </div>

      {/* Action Button */}
      <button type="button" onClick={() => navigateTo(program.action === 'Continue' ? 'learnspace' : 'assessment')} className="w-full py-1.5 rounded-lg bg-[#F3BA2F] hover:bg-[#E8AF22] active:scale-[0.99] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer">
        {program.action}
      </button>
    </div>
  );
};

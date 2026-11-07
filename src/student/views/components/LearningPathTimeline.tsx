import React from 'react';
import { LearningPathStep } from '../../models/learningProgramModel';

interface LearningPathTimelineProps {
  steps: LearningPathStep[];
  onStepAction: (id: number) => void;
}

export const LearningPathTimeline: React.FC<LearningPathTimelineProps> = ({
  steps,
  onStepAction,
}) => {
  const getStatusBadge = (status: LearningPathStep['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'In Progress':
        return 'bg-blue-50 text-blue-700 border border-blue-200/60';
      case 'Not Started':
        return 'bg-slate-100 text-slate-500 border border-slate-200/60';
    }
  };

  const getCircleStyle = (stepNumber: number) => {
    // Steps 1, 2, 3 are active/completed green circles
    if (stepNumber <= 3) {
      return 'bg-gradient-to-b from-[#10B981] to-[#059669] text-white shadow-xs';
    }
    // Steps 4, 5 are white circles with soft border and dark numbers
    return 'bg-white border-2 border-slate-200 text-slate-800 font-extrabold shadow-2xs';
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-slate-800">Learning Path</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Follow your structured learning path to complete all modules and reach your goals.
        </p>
      </div>

      <div className="space-y-3.5">
        {steps.map((step, index) => {
          const isNotLast = index < steps.length - 1;

          return (
            <div
              key={step.id}
              className="relative flex items-center gap-3 sm:gap-4 bg-white hover:bg-slate-50/70 p-3 sm:p-3.5 rounded-xl border border-slate-100/90 transition-all shadow-2xs group"
            >
              {/* Step Circle & Connecting Green Progress Line */}
              <div className="relative shrink-0 flex items-center justify-center">
                {/* Continuous Green Progress Line going down to the next number */}
                {isNotLast && (
                  <div
                    className="absolute left-1/2 -translate-x-1/2 top-4 w-[2px] bg-[#10B981] z-0 pointer-events-none"
                    style={{
                      // Extends from center of this circle through the card bottom and gap into next card
                      height: 'calc(100% + 56px)',
                    }}
                  />
                )}

                {/* Number Circle Badge */}
                <div
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs transition-transform group-hover:scale-105 ${getCircleStyle(
                    step.stepNumber
                  )}`}
                >
                  {step.stepNumber}
                </div>
              </div>

              {/* Thumbnail */}
              <div className="w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden shrink-0 shadow-2xs border border-slate-100">
                <img
                  src={step.thumbnail}
                  alt={step.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                    {step.title}
                  </h4>
                  <span
                    className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${getStatusBadge(
                      step.status
                    )}`}
                  >
                    {step.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug line-clamp-1">
                  {step.subtitle}
                </p>
              </div>

              {/* Progress Bar & Percentage */}
              <div className="hidden md:flex items-center gap-3 w-40 shrink-0">
                <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      step.status === 'Completed'
                        ? 'bg-emerald-500'
                        : step.status === 'In Progress'
                        ? 'bg-blue-600'
                        : 'bg-transparent'
                    }`}
                    style={{ width: `${step.progress}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-slate-700 w-8 text-right">
                  {step.progress}%
                </span>
              </div>

              {/* Action Button */}
              <div className="shrink-0 pl-1">
                <button
                  onClick={() => onStepAction(step.id)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    step.actionPrimary
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
                  }`}
                >
                  {step.actionText}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

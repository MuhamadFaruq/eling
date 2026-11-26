import React from 'react';
import { ClipboardList } from 'lucide-react';

export const AssessmentHero: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-[#EFF6FF] via-[#E8F1FD] to-[#F0EBF8] rounded-2xl border border-blue-100/80 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Icon, Title & Subtitle */}
        <div className="flex items-start gap-3.5 z-10 max-w-xl">
          <div className="w-12 h-12 rounded-2xl bg-[#1E70EB] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <ClipboardList className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              Assessment Tasks
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Show what you have learned through a variety of tasks designed to build your language skills.
            </p>
          </div>
        </div>

        {/* Right: Illustration Art */}
        <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
          <img
            src="/image/assessment-hero-art.png"
            alt="Assessment Tasks - Practice Apply Collaborate Achieve"
            className="h-full object-contain drop-shadow-sm select-none"
          />
        </div>
      </div>
    </div>
  );
};

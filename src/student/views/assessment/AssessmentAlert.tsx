import React from 'react';
import { Info } from 'lucide-react';

export const AssessmentAlert: React.FC = () => {
  return (
    <div className="bg-[#EBF5FB] border border-[#CDE5F6] rounded-xl px-4 py-3 flex items-start gap-3 shadow-2xs">
      <div className="w-7 h-7 rounded-lg bg-[#2D9CDB] text-white flex items-center justify-center shrink-0 mt-0.5">
        <Info className="w-4 h-4 stroke-[2.5]" />
      </div>
      <div className="text-xs text-slate-700 leading-relaxed">
        <p className="font-bold text-[#1D6FA5]">
          Complete the tasks below to practice specific language forms and skills.
        </p>
        <p className="text-slate-500 text-[11.5px] mt-0.5">
          Each task includes clear instructions, due dates, and assessment criteria.
        </p>
      </div>
    </div>
  );
};

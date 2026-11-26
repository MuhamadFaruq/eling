import React from 'react';
import { MonitorPlay } from 'lucide-react';

export const LearnSpaceAlert: React.FC = () => {
  return (
    <div className="bg-[#EBF7F8] border border-[#C5EBF0] rounded-xl px-4 py-3 flex items-start gap-3 shadow-2xs">
      <div className="w-8 h-8 rounded-lg bg-[#00A8B5] text-white flex items-center justify-center shrink-0 mt-0.5">
        <MonitorPlay className="w-4 h-4" />
      </div>
      <div className="text-xs text-slate-700 leading-relaxed">
        <p className="font-bold text-[#006D77]">
          Watch engaging videos, explore real-world contexts, and build your understanding.
        </p>
        <p className="text-slate-500 text-[11.5px] mt-0.5">
          Each unit includes videos, key takeaways, and interactive elements to help you learn more effectively.
        </p>
      </div>
    </div>
  );
};

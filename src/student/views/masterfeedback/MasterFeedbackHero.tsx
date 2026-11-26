import React from 'react';
import { MessageSquareText } from 'lucide-react';

export const MasterFeedbackHero: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#F0EBF8] rounded-2xl border border-purple-100/80 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Icon, Title & Subtitle */}
        <div className="flex items-start gap-3.5 z-10 max-w-xl">
          <div className="w-12 h-12 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <MessageSquareText className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              MasterFeedback
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Personalized feedback to help you understand, improve, and achieve your English learning goals.
            </p>
          </div>
        </div>

        {/* Right: Illustration Art */}
        <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
          <img
            src="/image/masterfeedback-hero-art.png"
            alt="MasterFeedback - Reflect Understand Improve Grow"
            className="h-full object-contain drop-shadow-sm select-none"
          />
        </div>
      </div>
    </div>
  );
};

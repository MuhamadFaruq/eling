import React from 'react';
import { Layers } from 'lucide-react';

export const AdminHeroSection: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Main Hero Card (Matches Image 2 exactly) */}
      <div className="lg:col-span-9 rounded-2xl bg-gradient-to-r from-[#EBF5FF] via-[#F0F7FF] to-[#E9F3FF] border border-blue-100/70 p-5 sm:p-6 shadow-2xs relative overflow-hidden flex items-center justify-between min-h-[140px] sm:min-h-[155px]">
        {/* Left Side: Circular Purple Icon & Texts */}
        <div className="flex items-center gap-4 sm:gap-5 max-w-sm sm:max-w-md lg:max-w-lg z-10">
          {/* Rounded-full Circular Purple Icon */}
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-purple-500/25 shrink-0">
            <Layers className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" />
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl md:text-[26px] font-black text-slate-900 tracking-tight leading-tight">
              Program Management
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 font-medium leading-relaxed mt-1">
              Manage your programs, monitor implementation, and ensure quality learning experiences.
            </p>
          </div>
        </div>

        {/* Center / Right Content: Slogan Text */}
        <div className="flex items-center z-10 mr-12 sm:mr-28 md:mr-36 lg:mr-44 select-none">
          {/* Stepped Handwritten Script Slogan */}
          <div className="hidden sm:block font-['Caveat',cursive] font-bold text-lg sm:text-xl md:text-[22px] text-[#1D64D8] leading-[1.1] tracking-wide -rotate-2">
            <p>Manage</p>
            <p className="pl-1">Monitor</p>
            <p className="pl-2.5">Improve</p>
            <p className="pl-3.5 whitespace-nowrap">Grow Together</p>
          </div>
        </div>

        {/* Right Edge: hero_laptop.jpg seamlessly blended edge-to-edge */}
        <div className="absolute right-0 top-0 bottom-0 w-[42%] sm:w-[38%] md:w-[35%] lg:w-[32%] overflow-hidden pointer-events-none select-none">
          <img
            src="/image/hero_laptop.webp"
            alt="Program Management Coordinator"
            className="w-full h-full object-cover object-[center_15%]"
          />
          {/* Soft gradient fade on left edge into the sky-blue banner background */}
          <div className="absolute inset-y-0 left-0 w-24 sm:w-36 bg-gradient-to-r from-[#EFF6FF] via-[#EFF6FF]/75 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* Right: Motivational Quote Card */}
      <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-100 p-5 shadow-xs flex flex-col justify-center relative overflow-hidden">
        <div className="text-rose-400 font-serif text-3xl font-black leading-none select-none mb-1">
          &ldquo;
        </div>
        <p className="text-xs sm:text-[12.5px] font-semibold text-slate-700 leading-snug">
          Well-managed programs create better learning experiences and greater impact.
        </p>
        <span className="text-[11px] font-bold text-slate-400 mt-2 block">
          &mdash; Elingway
        </span>
      </div>
    </div>
  );
};

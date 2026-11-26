import React from 'react';
import { BookOpen } from 'lucide-react';

export const LearningProgramHero: React.FC = () => {
  return (
    <div className="relative w-full h-48 sm:h-52 md:h-56 rounded-2xl overflow-hidden border border-slate-200/60 shadow-2xs hover:shadow-xs transition-all flex items-center">
      {/* Background Image: learning program.jpeg fokus avatar */}
      <img
        src="/image/learning program.jpeg"
        alt="Learning Program Campus"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ objectPosition: 'center 68%' }}
      />

      {/* Soft gradient overlay on left to ensure typography is ultra crisp and legible */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 via-45% to-transparent" />

      {/* Slogan Learn Grow Achieve di Pojok Kanan Atas dengan Teks Warna Putih */}
      <div className="absolute top-3.5 sm:top-4 right-5 sm:right-6 z-20 flex flex-col items-end text-white select-none pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
        <span className="text-xs sm:text-sm font-extrabold tracking-wider leading-tight">Learn</span>
        <span className="text-sm sm:text-base font-extrabold tracking-wider leading-tight">Grow</span>
        <span className="text-base sm:text-lg font-black tracking-wider leading-tight">Achieve</span>
      </div>

      {/* Overlay Content Kiri: Icon, Title & Subtitle */}
      <div className="relative z-10 px-6 sm:px-8 flex items-center justify-between w-full">
        <div className="flex items-center gap-4 sm:gap-5 max-w-xl">
          {/* Blue Rounded Book Badge */}
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#1E70EB] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
            <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.2]" />
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#0D386E] tracking-tight leading-tight">
              My Learning Program
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-600 font-medium leading-relaxed mt-1">
              Your personalized learning journey is designed to help you build skills, gain knowledge, and achieve your goals.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

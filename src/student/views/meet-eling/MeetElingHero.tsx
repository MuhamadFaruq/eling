import React from 'react';

export const MeetElingHero: React.FC = () => {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-sky-100/90 shadow-2xs bg-[#EFF6FF] min-h-[160px] sm:min-h-[175px] lg:min-h-[190px] flex items-center">
      {/* 1. Background illustration on right side: hero_eling_ai.jpeg */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src="/image/hero_eling_ai.jpeg"
          alt="Eling AI in learning studio"
          className="absolute right-0 top-0 h-full w-[70%] sm:w-[60%] md:w-[52%] lg:w-[48%] object-cover object-[84%_25%] select-none"
        />
        {/* Soft smooth gradient fade overlay from left to blend background seamlessly without seams */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#EFF6FF] from-35% via-[#EFF6FF]/95 via-50% to-transparent" />
      </div>

      {/* 2. Artistic Script text placed in the open space before the robot */}
      <div
        className="absolute right-[210px] sm:right-[240px] md:right-[270px] lg:right-[320px] top-1/2 -translate-y-1/2 hidden md:flex flex-col items-center justify-center text-[#2563EB] font-bold text-lg sm:text-xl lg:text-[22px] leading-[1.08] select-none -rotate-6 z-10 drop-shadow-2xs pointer-events-none"
        style={{ fontFamily: "'Caveat', cursive" }}
      >
        <span>Ask</span>
        <span className="translate-x-1">Practice</span>
        <span className="translate-x-2">Explore</span>
        <span className="translate-x-3">Grow</span>
      </div>

      {/* 3. Foreground Content: Avatar + Title & Description */}
      <div className="relative z-10 w-full p-4 sm:p-5 lg:p-6 flex items-center">
        <div className="flex items-center gap-3.5 sm:gap-4.5 max-w-xl z-10">
          {/* Circular Robot Avatar Badge matching design */}
          <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-white shadow-md bg-sky-500 shrink-0">
            <img
              src="/image/logo-icon-ai.jpeg"
              alt="Eling AI Icon"
              className="w-full h-full object-cover scale-105"
            />
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl lg:text-[27px] font-black text-[#0B1536] tracking-tight">
              Meet Eling
            </h2>
            <p className="text-xs sm:text-[13.5px] font-medium text-slate-700 mt-1 leading-snug">
              Your AI-powered learning companion for English.
            </p>
            <p className="text-xs sm:text-[13.5px] text-slate-500 leading-snug">
              Ask questions, practice, get feedback, and explore new ways to learn.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

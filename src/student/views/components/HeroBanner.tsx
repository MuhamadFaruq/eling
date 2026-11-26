import React from 'react';

interface HeroBannerProps {
  studentName?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ studentName = 'Alya' }) => {
  return (
    <div className="relative w-full h-52 sm:h-56 md:h-60 rounded-2xl overflow-hidden border border-slate-200/60 shadow-2xs hover:shadow-xs transition-all flex items-center select-none">
      {/* Background Image: Alya dan Kampus dari hero_full.jpeg */}
      <img
        src="/image/hero-alya-clean.webp"
        alt="Campus Background with Alya"
        className="absolute inset-0 w-full h-full object-cover object-[center_35%]"
      />

      {/* Gradient Mask lembut di sisi kiri agar tipografi sangat tajam dan kontras */}
      <div className="absolute inset-0 bg-gradient-to-r from-sky-50/95 via-sky-50/80 via-48% to-transparent pointer-events-none" />

      {/* Konten Teks & Tipografi */}
      <div className="relative z-10 px-6 sm:px-8 py-5 flex flex-col justify-between h-full max-w-xl">
        <div>
          {/* Judul Utama dengan Sparkle Emas */}
          <h1 className="text-xl sm:text-2xl md:text-[27px] font-black text-slate-900 tracking-tight leading-snug flex items-center gap-1.5">
            <span>Welcome back, {studentName}!</span>
            <span className="text-[#F5A623] text-xl sm:text-2xl animate-pulse">✦</span>
          </h1>

          {/* Subjudul */}
          <p className="text-xs sm:text-[13px] font-semibold text-slate-700 leading-relaxed mt-1.5 max-w-md">
            Build your English skills and get ready for an international learning environment.
          </p>
        </div>

        {/* Kotak Kutipan Transparan (Translucent Quote Card) */}
        <div className="p-2.5 sm:p-3 rounded-xl bg-white/80 backdrop-blur-sm border border-white/95 shadow-2xs max-w-sm mt-2">
          <p className="text-xs sm:text-[12px] italic font-semibold text-slate-700 leading-snug">
            &ldquo;Small progress today leads to bigger opportunities tomorrow.&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
};

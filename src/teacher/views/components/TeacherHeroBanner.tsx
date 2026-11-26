import React from 'react';
import { Sparkles } from 'lucide-react';

export interface TeacherHeroBannerProps {
  badge?: string;
  icon?: React.ReactNode;
  title: string;
  description: string;
  image: string;
  imageAlt?: string;
  imageStyle?: 'contain' | 'cover';
  action?: React.ReactNode;
}

export const TeacherHeroBanner: React.FC<TeacherHeroBannerProps> = ({
  badge = 'Portal Pendidik • USH',
  icon,
  title,
  description,
  image,
  imageAlt = 'Illustration',
  imageStyle = 'contain',
  action,
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#E6F5F2] via-[#EEF8F5] to-[#E2F3EF] border border-teal-100/90 p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
        {/* Left: Icon, Badge, Title, Description, Action */}
        <div className="flex items-start gap-4 max-w-xl">
          {icon && (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-700/20 mt-0.5">
              {icon}
            </div>
          )}
          <div className="space-y-1">
            {badge && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-100/70 border border-teal-200/80 text-[11px] font-bold text-teal-800 mb-0.5">
                <Sparkles className="w-3 h-3 text-teal-600" />
                <span>{badge}</span>
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-lg">
              {description}
            </p>
            {action && <div className="pt-2">{action}</div>}
          </div>
        </div>

        {/* Right: Illustration Art */}
        {imageStyle === 'contain' ? (
          <div className="w-full md:w-auto h-24 sm:h-28 md:h-32 flex items-center justify-end shrink-0">
            <img
              src={image}
              alt={imageAlt}
              className="h-full max-h-28 sm:max-h-32 object-contain rounded-xl drop-shadow-xs select-none transition-transform duration-300 hover:scale-105"
            />
          </div>
        ) : (
          <div className="hidden md:block absolute right-0 top-0 bottom-0 w-[42%] lg:w-[38%] overflow-hidden pointer-events-none select-none">
            <img
              src={image}
              alt={imageAlt}
              className="w-full h-full object-cover object-right"
            />
            <div className="absolute inset-y-0 left-0 w-24 sm:w-32 bg-gradient-to-r from-[#EEF8F5] via-[#EEF8F5]/80 to-transparent pointer-events-none" />
          </div>
        )}
      </div>
    </div>
  );
};

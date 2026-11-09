import React from 'react';
import { cn } from '../../../lib/cn';

interface PageHeroProps {
  icon: React.ReactNode;
  iconTone?: 'purple' | 'blue';
  title: string;
  description: string;
  /** Illustration cropped from the design (slogan + character art), anchored right. */
  image: string;
  /** The slogan painted in the illustration, exposed to assistive tech. */
  imageAlt: string;
  /**
   * Primary action rendered in the top-right corner on md+ and below the text on mobile.
   * On md+ it sits exactly over the CTA baked into the illustration (Institutions page).
   */
  action?: React.ReactNode;
}

export const PageHero: React.FC<PageHeroProps> = ({
  icon,
  iconTone = 'purple',
  title,
  description,
  image,
  imageAlt,
  action,
}) => (
  <section className="group animate-card-enter relative overflow-hidden rounded-2xl border border-slate-200/60 bg-gradient-to-r from-[#F3F6FE] via-[#EEF4FE] to-[#E6F1FD] md:h-[120px]">
    <img
      src={image}
      alt={imageAlt}
      className="hidden md:block absolute right-0 top-0 h-full w-auto max-w-[62%] object-cover object-right [mask-image:linear-gradient(to_right,transparent,black_10%)] transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    />
    <div className="relative z-10 h-full flex flex-col md:flex-row md:items-center gap-4 px-5 py-5 md:py-0 md:pr-[46%] lg:pr-[42%]">
      <div className="flex items-center gap-4 min-w-0">
        <div
          className={cn(
            'w-14 h-14 rounded-full flex items-center justify-center shrink-0 text-white shadow-md [&>svg]:w-7 [&>svg]:h-7 transition-transform duration-300 group-hover:scale-105',
            iconTone === 'purple'
              ? 'bg-gradient-to-br from-[#6D4AE8] to-[#4B2BC8] shadow-violet-500/25'
              : 'bg-gradient-to-br from-[#2F80FF] to-[#1958E0] shadow-blue-500/25',
          )}
          aria-hidden
        >
          {icon}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111C4E] tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed mt-1 max-w-xl">{description}</p>
        </div>
      </div>
      {action && (
        <div className="md:absolute md:top-[12px] md:right-[4px] md:w-[112px] md:h-[38px] z-20">
          {action}
        </div>
      )}
    </div>
  </section>
);

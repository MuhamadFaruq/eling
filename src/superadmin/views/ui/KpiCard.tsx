import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { Tone, toneClasses } from './tones';

export interface KpiTrend {
  direction: 'up' | 'down' | 'flat';
  /** Highlighted part, e.g. "+12%" or "75%". */
  value: string;
  /** Muted remainder, e.g. "from last month". */
  text?: string;
  /** Colour of the arrow + value. Up isn't always good (e.g. failed logins), so it's explicit. */
  tone: Tone;
}

export interface KpiCardProps {
  label: React.ReactNode;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  tone: Tone;
  trend?: KpiTrend;
  index?: number;
  onClick?: () => void;
  isLoading?: boolean;
}

/** Smoothly counts up numeric strings like "1,428" or "124,682" on mount. */
function useAnimatedNumber(raw: string, duration = 750) {
  const [display, setDisplay] = useState(raw);

  useEffect(() => {
    const cleaned = raw.replace(/,/g, '');
    const target = Number(cleaned);
    if (!Number.isFinite(target) || target <= 0) {
      setDisplay(raw);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      setDisplay(current.toLocaleString('en-US'));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(raw);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [raw, duration]);

  return display;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  tone,
  trend,
  index = 0,
  onClick,
  isLoading = false,
}) => {
  const animatedValue = useAnimatedNumber(value);

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200/70 rounded-2xl px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] animate-pulse min-w-0">
        <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-3 w-24 bg-slate-100 rounded" />
          <div className="h-5 w-14 bg-slate-200 rounded" />
          <div className="h-2.5 w-28 bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  const cardBody = (
    <>
      <div
        className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center shrink-0 [&>svg]:w-6 [&>svg]:h-6 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3',
          toneClasses[tone].tile,
        )}
        aria-hidden
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[11px] font-semibold text-slate-600 leading-tight truncate">{label}</p>
        <p className="text-xl font-extrabold text-[#111C4E] leading-tight mt-0.5 tabular-nums truncate">
          {animatedValue}
        </p>
        {subtitle && !trend && (
          <p className="text-[10.5px] font-medium text-slate-400 mt-0.5 truncate">{subtitle}</p>
        )}
        {trend && (
          <p className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-1 whitespace-nowrap min-w-0">
            {trend.direction !== 'flat' && (
              <span className={cn('inline-flex', toneClasses[trend.tone].text)} aria-hidden>
                {trend.direction === 'up' ? (
                  <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                ) : (
                  <ArrowDown className="w-3 h-3 stroke-[2.5]" />
                )}
              </span>
            )}
            <span className={cn('font-semibold', toneClasses[trend.tone].text)}>
              <span className="sr-only">
                {trend.direction === 'up' ? 'Up ' : trend.direction === 'down' ? 'Down ' : ''}
              </span>
              {trend.value}
            </span>
            {trend.text && <span className="truncate">{trend.text}</span>}
          </p>
        )}
      </div>
      {onClick && (
        <ChevronRight
          className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0"
          aria-hidden
        />
      )}
    </>
  );

  const sharedClasses =
    'group animate-card-enter bg-white border border-slate-200/70 rounded-2xl px-4 py-3.5 flex items-center gap-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-md hover:border-blue-200/80 transition-all duration-200 min-w-0';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ animationDelay: `${index * 65}ms` }}
        className={cn(
          sharedClasses,
          'w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
        )}
      >
        {cardBody}
      </button>
    );
  }

  return (
    <div style={{ animationDelay: `${index * 65}ms` }} className={sharedClasses}>
      {cardBody}
    </div>
  );
};

/** Responsive KPI row; `columns` matches the mockup (4 on most pages, 5 on Analytics). */
export const KpiGrid: React.FC<{ items: KpiCardProps[]; columns?: 4 | 5 }> = ({
  items,
  columns = 4,
}) => (
  <div
    className={cn(
      'grid grid-cols-1 sm:grid-cols-2 gap-3',
      columns === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3 2xl:grid-cols-5',
    )}
  >
    {items.map((item, i) => (
      <KpiCard key={i} index={i} {...item} />
    ))}
  </div>
);

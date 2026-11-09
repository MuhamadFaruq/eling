import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../../lib/cn';

interface PanelProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Text link in the top-right corner, e.g. "View All". */
  action?: { label: string; onClick: () => void; withArrow?: boolean };
  /** Arbitrary header-right content (dropdown, button). Rendered after `action`. */
  headerRight?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/** White card with optional title row. Base surface for every superadmin widget. */
export const Panel: React.FC<PanelProps> = ({
  title,
  subtitle,
  action,
  headerRight,
  className,
  bodyClassName,
  children,
}) => {
  const hasHeader = title || subtitle || action || headerRight;
  return (
    <section
      className={cn(
        'animate-card-enter bg-white border border-slate-200/70 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.05)] hover:border-slate-300/70 transition-all duration-200 min-w-0',
        className,
      )}
    >
      {hasHeader && (
        <header className="flex items-start justify-between gap-3 px-4 pt-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-extrabold text-[#111C4E] leading-tight">{title}</h2>
            )}
            {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                className="group inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 cursor-pointer"
              >
                {action.label}
                {action.withArrow !== false && (
                  <ArrowRight
                    className="w-3 h-3 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </button>
            )}
            {headerRight}
          </div>
        </header>
      )}
      <div className={cn('p-4 min-w-0', hasHeader && 'pt-3', bodyClassName)}>{children}</div>
    </section>
  );
};

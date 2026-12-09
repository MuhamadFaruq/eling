import React from 'react';
import { cn } from '../../../lib/cn';

interface SuperadminPageProps {
  children: React.ReactNode;
  /** Right-hand column (widgets or a detail drawer). Stacks below main content under xl. */
  aside?: React.ReactNode;
  asideClassName?: string;
  /**
   * When true and `aside` is rendered, locks the desktop grid to viewport height so the
   * main column and detail panel scroll independently side-by-side.
   */
  splitScroll?: boolean;
}

/** Two-column page frame used by every System Administration screen. */
export const SuperadminPage: React.FC<SuperadminPageProps> = ({
  children,
  aside,
  asideClassName,
  splitScroll = false,
}) => {
  const isSplit = Boolean(aside && splitScroll);
  return (
    <div
      className={cn(
        'p-3 sm:p-4 grid grid-cols-1 gap-4 bg-[#F8FAFD]',
        isSplit
          ? 'items-start xl:items-stretch xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_370px] xl:h-[calc(100dvh-6.75rem)] xl:overflow-hidden'
          : 'items-start',
        aside &&
          !isSplit &&
          'xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_320px]',
      )}
    >
      <div
        className={cn(
          'space-y-4 min-w-0',
          isSplit && 'xl:h-full xl:min-h-0 xl:overflow-y-auto xl:pr-1.5 thin-scrollbar',
        )}
      >
        {children}
      </div>
      {aside && (
        <aside
          className={cn(
            'space-y-4 min-w-0',
            isSplit && 'xl:h-full xl:min-h-0 xl:flex xl:flex-col xl:space-y-0',
            asideClassName,
          )}
        >
          {aside}
        </aside>
      )}
    </div>
  );
};

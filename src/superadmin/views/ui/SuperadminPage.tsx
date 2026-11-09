import React from 'react';
import { cn } from '../../../lib/cn';

interface SuperadminPageProps {
  children: React.ReactNode;
  /** Right-hand column (widgets or a detail drawer). Stacks below main content under xl. */
  aside?: React.ReactNode;
  asideClassName?: string;
}

/** Two-column page frame used by every System Administration screen. */
export const SuperadminPage: React.FC<SuperadminPageProps> = ({ children, aside, asideClassName }) => (
  <div
    className={cn(
      'p-3 sm:p-4 grid grid-cols-1 gap-4 items-start bg-[#F8FAFD]',
      aside && 'xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_320px]',
    )}
  >
    <div className="space-y-4 min-w-0">{children}</div>
    {aside && <aside className={cn('space-y-4 min-w-0', asideClassName)}>{aside}</aside>}
  </div>
);

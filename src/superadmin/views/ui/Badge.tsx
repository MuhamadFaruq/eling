import React from 'react';
import { cn } from '../../../lib/cn';
import { Tone, toneClasses } from './tones';

interface BadgeProps {
  tone: Tone;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ tone, children, icon, className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold whitespace-nowrap',
      toneClasses[tone].badge,
      className,
    )}
  >
    {icon && (
      <span className="shrink-0 [&>svg]:w-3 [&>svg]:h-3" aria-hidden>
        {icon}
      </span>
    )}
    {children}
  </span>
);

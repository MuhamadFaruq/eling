import React from 'react';
import { cn } from '../../../lib/cn';

interface AvatarProps {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-14 h-14 text-sm',
};

function initials(name?: string) {
  const safeName = String(name || 'User').trim() || 'User';
  return safeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

/** Round avatar / logo; falls back to initials when no image is available. */
export const Avatar: React.FC<AvatarProps> = ({ name, src, size = 'sm', className }) => {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        className={cn('rounded-full object-cover shrink-0 bg-slate-100', sizeClasses[size], className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        'rounded-full shrink-0 bg-slate-200 text-slate-600 font-bold flex items-center justify-center',
        sizeClasses[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
};

import React, { useEffect, useState } from 'react';
import { cn } from '../../../lib/cn';
import { apiFetch } from '../../../lib/apiClient';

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

function isProtectedFileUrl(src?: string) {
  return Boolean(src && src.startsWith('/api/files/'));
}

/** Round avatar / logo; falls back to initials when no image is available. */
export const Avatar: React.FC<AvatarProps> = ({ name, src, size = 'sm', className }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    setFailed(false);
    setBlobUrl(null);

    if (!src || !isProtectedFileUrl(src)) return;

    (async () => {
      try {
        const res = await apiFetch(src, { headers: {} });
        if (!res.ok) throw new Error('avatar fetch failed');
        const blob = await res.blob();
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        revoked = url;
        setBlobUrl(url);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [src]);

  const resolvedSrc = isProtectedFileUrl(src) ? blobUrl : src;

  if (resolvedSrc && !failed) {
    return (
      <img
        src={resolvedSrc}
        alt=""
        aria-hidden
        onError={() => setFailed(true)}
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

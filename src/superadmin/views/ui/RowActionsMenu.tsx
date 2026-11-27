import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EllipsisVertical } from 'lucide-react';
import { cn } from '../../../lib/cn';

export interface RowAction {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

interface RowActionsMenuProps {
  actions: RowAction[];
  /** Used for the trigger's accessible name, e.g. "Actions for Andi Pratama". */
  label: string;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  right: number;
}

/**
 * Kebab menu for table rows. Portaled into document.body with fixed positioning so it is
 * never clipped by table overflow containers or offset by CSS transforms on ancestor panels.
 */
export const RowActionsMenu: React.FC<RowActionsMenuProps> = ({ actions, label }) => {
  const [pos, setPos] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const onPointer = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) return setPos(null);
    const r = triggerRef.current!.getBoundingClientRect();
    const estimatedMenuHeight = actions.length * 36 + 16;
    const spaceBelow = window.innerHeight - r.bottom;
    const right = Math.max(8, window.innerWidth - r.right);

    if (spaceBelow < estimatedMenuHeight && r.top > estimatedMenuHeight) {
      setPos({ bottom: window.innerHeight - r.top + 4, right });
    } else {
      setPos({ top: r.bottom + 4, right });
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500"
      >
        <EllipsisVertical className="w-4 h-4" aria-hidden />
      </button>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              top: pos.top,
              bottom: pos.bottom,
              right: pos.right,
            }}
            className="fixed z-[9999] min-w-[170px] bg-white border border-slate-200 rounded-xl shadow-lg py-1"
            onClick={(e) => e.stopPropagation()}
          >
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setPos(null);
                  a.onClick();
                }}
                className={cn(
                  'w-full text-left px-3 py-1.5 text-xs font-medium cursor-pointer focus:outline-none',
                  a.danger ? 'text-rose-600 hover:bg-rose-50 focus:bg-rose-50' : 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50',
                )}
              >
                {a.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
};

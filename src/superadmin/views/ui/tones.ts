/**
 * Semantic colour tones shared by badges, KPI icon tiles, quick actions and chart legends.
 * Class strings must stay literal so Tailwind can detect them at build time.
 */
export type Tone =
  | 'blue'
  | 'green'
  | 'amber'
  | 'red'
  | 'purple'
  | 'teal'
  | 'orange'
  | 'pink'
  | 'indigo'
  | 'slate';

interface ToneClasses {
  /** Soft pill badge: background + text + border. */
  badge: string;
  /** Rounded icon tile used by KPI cards and list items. */
  tile: string;
  /** Small legend / status dot. */
  dot: string;
  /** Foreground text colour. */
  text: string;
  /** Tinted full-width action button (quick actions). */
  action: string;
}

export const toneClasses: Record<Tone, ToneClasses> = {
  blue: {
    badge: 'bg-blue-50 text-blue-700 border-blue-100',
    tile: 'bg-blue-50 text-blue-600',
    dot: 'bg-blue-500',
    text: 'text-blue-600',
    action: 'bg-blue-50/80 text-blue-700 border-blue-100 hover:bg-blue-100/70',
  },
  green: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    tile: 'bg-emerald-50 text-emerald-600',
    dot: 'bg-emerald-500',
    text: 'text-emerald-600',
    action: 'bg-emerald-50/80 text-emerald-700 border-emerald-100 hover:bg-emerald-100/70',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 border-amber-100',
    tile: 'bg-amber-50 text-amber-500',
    dot: 'bg-amber-400',
    text: 'text-amber-600',
    action: 'bg-amber-50/80 text-amber-700 border-amber-100 hover:bg-amber-100/70',
  },
  red: {
    badge: 'bg-rose-50 text-rose-600 border-rose-100',
    tile: 'bg-rose-50 text-rose-500',
    dot: 'bg-rose-500',
    text: 'text-rose-600',
    action: 'bg-rose-50/80 text-rose-600 border-rose-100 hover:bg-rose-100/70',
  },
  purple: {
    badge: 'bg-violet-50 text-violet-700 border-violet-100',
    tile: 'bg-violet-50 text-violet-600',
    dot: 'bg-violet-500',
    text: 'text-violet-600',
    action: 'bg-violet-50/80 text-violet-700 border-violet-100 hover:bg-violet-100/70',
  },
  teal: {
    badge: 'bg-teal-50 text-teal-700 border-teal-100',
    tile: 'bg-teal-50 text-teal-600',
    dot: 'bg-teal-500',
    text: 'text-teal-600',
    action: 'bg-teal-50/80 text-teal-700 border-teal-100 hover:bg-teal-100/70',
  },
  orange: {
    badge: 'bg-orange-50 text-orange-700 border-orange-100',
    tile: 'bg-orange-50 text-orange-500',
    dot: 'bg-orange-400',
    text: 'text-orange-600',
    action: 'bg-orange-50/80 text-orange-700 border-orange-100 hover:bg-orange-100/70',
  },
  pink: {
    badge: 'bg-pink-50 text-pink-700 border-pink-100',
    tile: 'bg-pink-50 text-pink-500',
    dot: 'bg-pink-500',
    text: 'text-pink-600',
    action: 'bg-pink-50/80 text-pink-700 border-pink-100 hover:bg-pink-100/70',
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    tile: 'bg-indigo-50 text-indigo-600',
    dot: 'bg-indigo-500',
    text: 'text-indigo-600',
    action: 'bg-indigo-50/80 text-indigo-700 border-indigo-100 hover:bg-indigo-100/70',
  },
  slate: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    tile: 'bg-slate-100 text-slate-500',
    dot: 'bg-slate-400',
    text: 'text-slate-600',
    action: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
  },
};

/** Hex values for SVG charts, aligned with the Tailwind tones above. */
export const toneHex: Record<Tone, string> = {
  blue: '#2563EB',
  green: '#10B981',
  amber: '#F59E0B',
  red: '#F43F5E',
  purple: '#8B5CF6',
  teal: '#14B8A6',
  orange: '#FB923C',
  pink: '#EC4899',
  indigo: '#6366F1',
  slate: '#94A3B8',
};

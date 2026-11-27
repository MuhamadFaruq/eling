export type CategoryTone =
  | 'emerald'
  | 'indigo'
  | 'purple'
  | 'rose'
  | 'amber'
  | 'blue'
  | 'teal'
  | 'slate';

export interface CatalogCategoryItem {
  label: string;
  tone: CategoryTone;
}

export interface CatalogCategoriesConfig {
  assessmentCategories: CatalogCategoryItem[];
  courseCategories: CatalogCategoryItem[];
}

export const DEFAULT_CATALOG_CATEGORIES: CatalogCategoriesConfig = {
  assessmentCategories: [
    { label: 'Form-focused Task', tone: 'emerald' },
    { label: 'Quiz', tone: 'indigo' },
    { label: 'Individual Assignment', tone: 'purple' },
    { label: 'Group Assignment', tone: 'rose' },
    { label: 'Achievement Test', tone: 'amber' },
  ],
  courseCategories: [
    { label: 'General English', tone: 'blue' },
    { label: 'Speaking', tone: 'emerald' },
    { label: 'Listening', tone: 'indigo' },
    { label: 'Reading', tone: 'purple' },
    { label: 'Writing', tone: 'amber' },
    { label: 'Test Preparation', tone: 'rose' },
  ],
};

const TONE_BADGE_MAP: Record<CategoryTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  purple: 'bg-purple-50 text-purple-700',
  rose: 'bg-rose-50 text-rose-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-sky-50 text-sky-700',
  teal: 'bg-teal-50 text-teal-700',
  slate: 'bg-slate-100 text-slate-600',
};

const TONE_BG_MAP: Record<CategoryTone, string> = {
  emerald: 'bg-emerald-500',
  indigo: 'bg-indigo-500',
  purple: 'bg-purple-500',
  rose: 'bg-rose-500',
  amber: 'bg-amber-500',
  blue: 'bg-blue-500',
  teal: 'bg-teal-500',
  slate: 'bg-slate-500',
};

export function getCategoryBadgeClass(
  label: string,
  categories: CatalogCategoryItem[] = DEFAULT_CATALOG_CATEGORIES.assessmentCategories
): string {
  const match = categories.find((c) => c.label.toLowerCase() === String(label).toLowerCase());
  return TONE_BADGE_MAP[match?.tone || 'blue'];
}

export function getCategoryIconBg(
  label: string,
  categories: CatalogCategoryItem[] = DEFAULT_CATALOG_CATEGORIES.assessmentCategories
): string {
  const match = categories.find((c) => c.label.toLowerCase() === String(label).toLowerCase());
  return TONE_BG_MAP[match?.tone || 'blue'];
}

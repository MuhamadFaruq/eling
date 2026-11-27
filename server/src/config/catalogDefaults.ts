export interface CatalogCategoryItem {
  label: string;
  tone: 'emerald' | 'indigo' | 'purple' | 'rose' | 'amber' | 'blue' | 'teal' | 'slate';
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

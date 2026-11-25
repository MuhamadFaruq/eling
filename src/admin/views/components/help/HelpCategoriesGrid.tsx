import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  BookOpen,
  Settings,
  Layers,
  Users,
  BarChart2,
  BarChart3,
  Wrench,
} from 'lucide-react';
import { HelpCategoryItem } from '../../../models/helpSupportModel';

interface HelpCategoriesGridProps {
  categories: HelpCategoryItem[];
  selectedCategory: string | null;
  onSelectCategory: (title: string) => void;
  onViewAllArticles: () => void;
}

export const HelpCategoriesGrid: React.FC<HelpCategoriesGridProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  onViewAllArticles,
}) => {
  const getTheme = (theme: HelpCategoryItem['theme']) => {
    switch (theme) {
      case 'blue':
        return {
          card: 'bg-[#F2F7FF] border-blue-100',
          icon: 'text-blue-600',
          link: 'text-blue-600',
        };
      case 'emerald':
        return {
          card: 'bg-[#ECFDF5] border-emerald-100',
          icon: 'text-emerald-600',
          link: 'text-emerald-600',
        };
      case 'purple':
        return {
          card: 'bg-[#F5F3FF] border-purple-100',
          icon: 'text-purple-600',
          link: 'text-purple-600',
        };
      case 'amber':
        return {
          card: 'bg-[#FFFBEB] border-amber-100',
          icon: 'text-amber-500',
          link: 'text-amber-600',
        };
      case 'rose':
        return {
          card: 'bg-[#FFF1F2] border-rose-100',
          icon: 'text-rose-500',
          link: 'text-rose-600',
        };
      case 'teal':
        return {
          card: 'bg-[#F0FDFA] border-teal-100',
          icon: 'text-teal-600',
          link: 'text-teal-600',
        };
      case 'indigo':
        return {
          card: 'bg-[#F5F3FF] border-indigo-100',
          icon: 'text-indigo-600',
          link: 'text-indigo-600',
        };
    }
  };

  const getIcon = (iconType: HelpCategoryItem['iconType'], cls: string) => {
    switch (iconType) {
      case 'book':
        return <BookOpen className={`w-6 h-6 ${cls}`} />;
      case 'settings':
        return <Settings className={`w-6 h-6 ${cls}`} />;
      case 'layers':
        return <Layers className={`w-6 h-6 ${cls}`} />;
      case 'users':
        return <Users className={`w-6 h-6 ${cls}`} />;
      case 'chart':
        return <BarChart2 className={`w-6 h-6 ${cls}`} />;
      case 'analytics':
        return <BarChart3 className={`w-6 h-6 ${cls}`} />;
      case 'wrench':
        return <Wrench className={`w-6 h-6 ${cls}`} />;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Help Categories
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Browse help articles by topic.
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllArticles}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
        >
          <span>View All Articles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-2.5">
        {categories.map((cat) => {
          const t = getTheme(cat.theme);
          const isSelected = selectedCategory === cat.title;

          return (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(cat.title)}
              className={`rounded-2xl border p-3.5 shadow-2xs hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between min-h-[145px] ${
                t.card
              } ${isSelected ? 'ring-2 ring-emerald-500' : ''}`}
            >
              <div>
                <div className="mb-2.5">{getIcon(cat.iconType, t.icon)}</div>
                <h3 className="text-xs font-extrabold text-slate-800 leading-snug">
                  {cat.title}
                </h3>
                <p className="text-[10px] text-slate-500 leading-snug mt-1">
                  {cat.description}
                </p>
              </div>

              <div
                className={`flex items-center justify-between text-[10.5px] font-bold pt-2.5 ${t.link}`}
              >
                <span>{cat.articleCount} articles</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};


import React from 'react';
import { Search, BookOpen, Monitor, FileCheck, Settings, ArrowRight } from 'lucide-react';
import { HelpCategory } from '../../models/helpSupportModel';

interface HelpCenterViewProps {
  categories: HelpCategory[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelectCategory?: (category: HelpCategory) => void;
}

export const HelpCenterView: React.FC<HelpCenterViewProps> = ({
  categories,
  searchQuery,
  onSearchChange,
  onSelectCategory,
}) => {
  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'BookOpen':
        return <BookOpen className="w-6 h-6 text-blue-600" />;
      case 'Monitor':
        return <Monitor className="w-6 h-6 text-teal-600" />;
      case 'FileCheck':
        return <FileCheck className="w-6 h-6 text-pink-600" />;
      case 'Settings':
        return <Settings className="w-6 h-6 text-amber-600" />;
      default:
        return <BookOpen className="w-6 h-6 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Large Search Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-sm">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col sm:flex-row items-center gap-3"
        >
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search for help articles, tutorials, or keywords..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 rounded-xl bg-gray-50/70 border border-gray-200 outline-none focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs sm:text-sm shadow-sm shadow-teal-600/20 transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </form>
      </div>

      {/* 2. Four Category Cards in 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {categories.map((cat) => (
          <div
            key={cat.id}
            onClick={() => onSelectCategory && onSelectCategory(cat)}
            className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div
                className={`w-12 h-12 rounded-2xl ${cat.bgColor} flex items-center justify-center mb-4 transition-transform group-hover:scale-105`}
              >
                {getCategoryIcon(cat.iconName)}
              </div>
              <h3 className="text-base font-bold text-gray-900 group-hover:text-indigo-600 transition-colors mb-2">
                {cat.title}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {cat.description}
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-[11px] font-medium text-gray-400">
                {cat.articlesCount} articles available
              </span>
              <span className="text-xs font-semibold text-indigo-600 group-hover:text-indigo-800 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>View Articles</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

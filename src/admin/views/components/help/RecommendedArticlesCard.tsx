import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { RecommendedArticleItem } from '../../../models/helpSupportModel';

interface RecommendedArticlesCardProps {
  articles: RecommendedArticleItem[];
  onOpenArticle: (article: RecommendedArticleItem) => void;
  onResetFilters: () => void;
}

export const RecommendedArticlesCard: React.FC<
  RecommendedArticlesCardProps
> = ({ articles, onOpenArticle, onResetFilters }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Recommended Articles
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Most relevant articles based on your role and recent activities.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetFilters}
          className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 shrink-0 cursor-pointer"
        >
          <span>View All Articles</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="divide-y divide-slate-50 flex-1">
        {articles.length > 0 ? (
          articles.map((art) => (
            <div
              key={art.id}
              onClick={() => onOpenArticle(art)}
              className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 px-1.5 rounded-xl transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${art.badgeClass}`}
                >
                  {art.rank}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                    {art.title}
                  </p>
                  <p className="text-[10.5px] text-slate-500 font-medium truncate mt-0.5">
                    {art.summary}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 shrink-0" />
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            No articles match your search.{' '}
            <button
              type="button"
              onClick={onResetFilters}
              className="text-blue-600 font-bold cursor-pointer"
            >
              Show all
            </button>
          </div>
        )}
      </div>
    </div>
  );
};


import React, { useState } from 'react';
import { Play, PlayCircle, ChevronRight, X } from 'lucide-react';
import { TutorialGuideItem } from '../../models/helpSupportModel';

interface TutorialsGuidesViewProps {
  tutorials: TutorialGuideItem[];
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
}

export const TutorialsGuidesView: React.FC<TutorialsGuidesViewProps> = ({
  tutorials,
  categoryFilter,
  setCategoryFilter,
}) => {
  const [selectedTutorial, setSelectedTutorial] = useState<TutorialGuideItem | null>(null);

  const categories = ['All', 'Getting Started', 'Platform Features', 'Assessment', 'Technical'];

  const filteredTutorials = tutorials.filter((t) => {
    if (categoryFilter === 'All') return true;
    return t.category === categoryFilter;
  });

  const getCategoryBadgeClass = (category: TutorialGuideItem['category']) => {
    switch (category) {
      case 'Getting Started':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Platform Features':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'Assessment':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Technical':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Subtitle & Filter Pills */}
      <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Tutorials &amp; Guides</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Step-by-step guides and video tutorials to help you use Elingway effectively.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tutorials List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
        {filteredTutorials.map((tut) => (
          <div
            key={tut.id}
            onClick={() => setSelectedTutorial(tut)}
            className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-all cursor-pointer group"
          >
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              {/* Thumbnail with Video Duration */}
              <div className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl bg-gradient-to-tr from-indigo-900 via-indigo-700 to-teal-800 relative flex items-center justify-center shrink-0 shadow-xs overflow-hidden group-hover:scale-105 transition-transform">
                <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </div>
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white">
                  {tut.duration}
                </span>
              </div>

              {/* Title & Description */}
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors leading-snug">
                  {tut.title}
                </h3>
                <p className="text-xs text-gray-500 mt-1 line-clamp-1">{tut.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCategoryBadgeClass(
                      tut.category
                    )}`}
                  >
                    {tut.category}
                  </span>
                </div>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        ))}
      </div>

      {/* Video Modal Player */}
      {selectedTutorial && (
        <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-100 relative">
            <button
              onClick={() => setSelectedTutorial(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <PlayCircle className="w-5 h-5 text-teal-600" />
              <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/50">
                {selectedTutorial.category}
              </span>
            </div>

            <h3 className="text-base font-bold text-gray-900 mb-1">{selectedTutorial.title}</h3>
            <p className="text-xs text-gray-500 mb-4">{selectedTutorial.description}</p>

            {/* Video Player Box */}
            <div className="w-full aspect-video rounded-xl bg-slate-900 flex flex-col items-center justify-center text-white relative shadow-inner overflow-hidden mb-4">
              <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                <Play className="w-6 h-6 fill-white ml-1" />
              </div>
              <span className="text-xs text-gray-300 mt-2 font-medium">Click to play tutorial</span>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-gray-400">Duration: {selectedTutorial.duration} min</span>
              <button
                onClick={() => setSelectedTutorial(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

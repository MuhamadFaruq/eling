import React, { useState } from 'react';
import {
  Compass,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { PracticeScenarioItem } from '../../models/meetElingModel';

interface PracticeScenariosViewProps {
  scenarios: PracticeScenarioItem[];
  filter: string;
  setFilter: (val: string) => void;
  onStartScenario: (scenario: PracticeScenarioItem) => void;
}

export const PracticeScenariosView: React.FC<PracticeScenariosViewProps> = ({
  scenarios,
  filter,
  setFilter,
  onStartScenario,
}) => {
  const [customInput, setCustomInput] = useState<string>('');

  const categories = [
    'All Scenarios',
    'Campus Life',
    'Daily Life',
    'Academic',
    'Work & Career',
    'Travel & Culture',
  ];

  const filtered = scenarios.filter((s) => {
    if (filter === 'All Scenarios') return true;
    return s.category === filter;
  });

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onStartScenario({
      id: Date.now(),
      title: customInput,
      level: 'Intermediate',
      category: 'Custom',
      description: `Custom practice scenario created: "${customInput}"`,
      thumbnail: '/image/toefl-campus.webp',
    });
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF6FF] via-[#E0E7FE] to-[#EFF6FF] rounded-2xl border border-indigo-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Practice Scenarios
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Practice real-life English communication with interactive scenarios and role-plays.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-campus-life.webp"
              alt="Practice Scenarios"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Categories Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2 text-xs font-bold">
        {categories.map((cat) => {
          const isActive = filter === cat;
          return (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white font-extrabold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Scenarios Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-2xs hover:shadow-sm hover:border-indigo-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="h-32 bg-slate-100 overflow-hidden relative">
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <span
                  className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-extrabold shadow-xs ${
                    item.level === 'Beginner'
                      ? 'bg-emerald-500 text-white'
                      : item.level === 'Intermediate'
                      ? 'bg-blue-600 text-white'
                      : 'bg-purple-600 text-white'
                  }`}
                >
                  {item.level}
                </span>
              </div>

              <div className="p-3.5 space-y-1">
                <h4 className="text-xs font-extrabold text-slate-800 leading-snug">
                  {item.title}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>

            <div className="p-3.5 pt-0">
              <button
                onClick={() => onStartScenario(item)}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Start Scenario</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Scenario Generator Box matching slide 10 */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-50/70 via-purple-50/50 to-blue-50/60 border border-indigo-100 space-y-3 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-slate-800">
              Custom Scenario
            </h4>
            <p className="text-[11px] text-slate-500">
              Create your own scenario based on your personal learning needs.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Describe the situation you want to practice (e.g. Asking for refund at a bookstore)..."
            className="flex-1 rounded-xl bg-white border border-indigo-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>Generate Scenario</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

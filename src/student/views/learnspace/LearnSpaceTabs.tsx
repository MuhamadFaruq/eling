import React from 'react';
import { Play, Gamepad2, BookOpen } from 'lucide-react';
import { LearnSpaceTab } from '../../models/learnSpaceModel';

interface LearnSpaceTabsProps {
  activeTab: LearnSpaceTab;
  onSelect: (tab: LearnSpaceTab) => void;
}

export const LearnSpaceTabs: React.FC<LearnSpaceTabsProps> = ({ activeTab, onSelect }) => {
  const tabs: { key: LearnSpaceTab; label: string; icon: React.ReactNode }[] = [
    { key: 'watch-explore', label: 'Watch & Explore', icon: <Play className="w-3.5 h-3.5 fill-current" /> },
    { key: 'gamified', label: 'Gamified Comprehension', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { key: 'smartbook', label: 'SmartBook', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isActive
                ? 'bg-[#E3F4EA] text-[#1E7E44] border-b-2 border-[#1E7E44] shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

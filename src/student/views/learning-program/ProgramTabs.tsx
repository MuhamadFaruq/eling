import React from 'react';
import {
  FileText,
  GitFork,
  BookOpen,
  CheckSquare,
  Video,
  FolderOpen,
  CalendarCheck,
  MessageSquare,
} from 'lucide-react';
import { ProgramTabKey } from '../../controllers/useLearningProgram';

interface ProgramTabsProps {
  activeTab: ProgramTabKey;
  onSelect: (tab: ProgramTabKey) => void;
}

export const ProgramTabs: React.FC<ProgramTabsProps> = ({ activeTab, onSelect }) => {
  const tabs: { key: ProgramTabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <FileText className="w-3.5 h-3.5" /> },
    { key: 'learning-path', label: 'Learning Path', icon: <GitFork className="w-3.5 h-3.5" /> },
    { key: 'modules', label: 'Modules', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { key: 'assessments', label: 'Assessments', icon: <CheckSquare className="w-3.5 h-3.5" /> },
    { key: 'live-sessions', label: 'Live Sessions', icon: <Video className="w-3.5 h-3.5" /> },
    { key: 'attendance', label: 'Attendance', icon: <CalendarCheck className="w-3.5 h-3.5" /> },
    { key: 'discussions', label: 'Discussions', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { key: 'resources', label: 'Resources', icon: <FolderOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto border-b border-slate-100 pb-1 scrollbar-none">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-emerald-50/80 text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

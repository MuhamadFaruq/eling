import React from 'react';
import {
  BookOpen,
  Bookmark,
  Headphones,
  MessageSquare,
  PenTool,
  ChevronRight,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { SkillDetailItem } from '../../models/myProgressModel';

interface SkillsProgressViewProps {
  skillDetails: SkillDetailItem[];
  classSkillFocus?: string;
  onStartPractice?: () => void;
}

export const SkillsProgressView: React.FC<SkillsProgressViewProps> = ({
  skillDetails,
  classSkillFocus,
  onStartPractice,
}) => {
  const getSkillIcon = (id: string) => {
    switch (id) {
      case 'sk-1':
        return <BookOpen className="w-5 h-5 text-blue-600" />;
      case 'sk-2':
        return <Bookmark className="w-5 h-5 text-purple-600" />;
      case 'sk-3':
        return <BookOpen className="w-5 h-5 text-pink-600" />;
      case 'sk-4':
        return <Headphones className="w-5 h-5 text-orange-600" />;
      case 'sk-5':
        return <MessageSquare className="w-5 h-5 text-yellow-600" />;
      case 'sk-6':
        return <PenTool className="w-5 h-5 text-emerald-600" />;
      default:
        return <BookOpen className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {classSkillFocus && (
        <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
          Class skill focus: {classSkillFocus}. Percentages come from submitted exams.
        </p>
      )}
      {/* 6 Skill Cards in 3x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {skillDetails.map((skill) => (
          <div
            key={skill.id}
            className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div>
              {/* Top row: Icon, Name, and Level Badge */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center">
                    {getSkillIcon(skill.id)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                      {skill.name}
                    </h3>
                    <span className="text-[11px] font-semibold text-gray-400">CEFR B1 Track</span>
                  </div>
                </div>

                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${skill.levelBadgeColor}`}
                >
                  {skill.level}
                </span>
              </div>

              {/* Score bar */}
              <div className="space-y-1.5 mb-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-gray-500">Proficiency Score</span>
                  <span className="text-lg font-black text-gray-900">{skill.percentage}%</span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${skill.percentage}%`,
                      backgroundColor: skill.color,
                    }}
                  />
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 leading-relaxed mb-4">{skill.description}</p>
            </div>

            {/* Bottom link */}
            <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
              <span className="text-[11px] text-gray-400 font-medium">{skill.percentage}% stored</span>
              <button type="button" onClick={onStartPractice} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform cursor-pointer">
                <span>View Details</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Focus Area Banner (Slide 12) */}
      <div className="bg-gradient-to-r from-teal-50 via-teal-100/50 to-emerald-50 rounded-2xl p-5 border border-teal-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-teal-600/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-200/60 px-2 py-0.5 rounded-full">
                Focus Area
              </span>
              <span className="text-xs font-semibold text-teal-700 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> High Impact
              </span>
            </div>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              Your speaking skill is developing (68%).
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Try more speaking practice with Meet Eling and take simulated conversations to boost
              fluency.
            </p>
          </div>
        </div>

        <button
          onClick={onStartPractice}
          className="shrink-0 px-5 py-2.5 rounded-xl bg-teal-600 text-white font-semibold text-sm hover:bg-teal-700 transition-colors shadow-sm shadow-teal-600/20 flex items-center gap-2"
        >
          <span>Start Practice</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

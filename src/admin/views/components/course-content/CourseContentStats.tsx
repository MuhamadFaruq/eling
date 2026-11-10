import React from 'react';
import {
  GraduationCap,
  FileText,
  PlayCircle,
  Users,
  Cloud,
  ArrowUp,
} from 'lucide-react';
import { CourseStatItem } from '../../../models/courseContentModel';

interface CourseContentStatsProps {
  stats: CourseStatItem[];
}

export const CourseContentStats: React.FC<CourseContentStatsProps> = ({ stats }) => {
  const getIconConfig = (type: CourseStatItem['type']) => {
    switch (type) {
      case 'courses':
        return {
          icon: <GraduationCap className="w-4 h-4 text-purple-600" />,
          bg: 'bg-purple-100/80',
        };
      case 'units':
        return {
          icon: <FileText className="w-4 h-4 text-blue-600" />,
          bg: 'bg-blue-100/80',
        };
      case 'multimedia':
        return {
          icon: <PlayCircle className="w-4 h-4 text-emerald-600" />,
          bg: 'bg-emerald-100/80',
        };
      case 'programs':
        return {
          icon: <Users className="w-4 h-4 text-blue-600" />,
          bg: 'bg-sky-100/80',
        };
      case 'storage':
        return {
          icon: <Cloud className="w-4 h-4 text-blue-600" />,
          bg: 'bg-sky-100/80',
        };
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {stats.map((stat) => {
        const { icon, bg } = getIconConfig(stat.type);
        const isStorage = stat.type === 'storage';

        return (
          <div
            key={stat.id}
            className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${bg}`}
              >
                {icon}
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold text-slate-500 block truncate">
                  {stat.label}
                </span>
                <span className="text-xl font-black text-slate-800 leading-tight block mt-0.5">
                  {stat.value}
                </span>

                {!isStorage && (
                  <div className="mt-1 flex items-center gap-1 text-[10.5px] font-bold">
                    {stat.isPositive ? (
                      <>
                        <ArrowUp className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
                        <span className="text-emerald-600 truncate">
                          {stat.subtext}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500 font-semibold">
                        {stat.subtext}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {isStorage && (
              <div className="mt-2.5 space-y-1">
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${stat.progressPercent ?? 41}%` }}
                  />
                </div>
                <p className="text-[10px] font-semibold text-slate-400 text-right">
                  {stat.subtext}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

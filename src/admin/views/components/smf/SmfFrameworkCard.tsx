import React from 'react';
import {
  Info,
  PlaySquare,
  FileCheck2,
  Sparkles,
  UserCheck,
  BarChart3,
} from 'lucide-react';
import { SmfPhaseItem, SmfPillarItem } from '../../../models/smfMonitoringModel';

interface SmfFrameworkCardProps {
  pillars: SmfPillarItem[];
  phases: SmfPhaseItem[];
  onViewModel: () => void;
}

export const SmfFrameworkCard: React.FC<SmfFrameworkCardProps> = ({
  pillars,
  phases,
  onViewModel,
}) => {
  const getPillarStyle = (color: SmfPillarItem['color'], num: number) => {
    switch (color) {
      case 'blue':
        return {
          card: 'bg-[#EFF6FF] border-blue-100/90',
          iconBg: 'bg-blue-600 text-white',
          title: 'text-blue-800',
          icon: <PlaySquare className="w-4 h-4" />,
        };
      case 'purple':
        return {
          card: 'bg-[#F5F3FF] border-purple-100/90',
          iconBg: 'bg-purple-600 text-white',
          title: 'text-purple-800',
          icon: <FileCheck2 className="w-4 h-4" />,
        };
      case 'emerald':
        return {
          card: 'bg-[#ECFDF5] border-emerald-100/90',
          iconBg: 'bg-emerald-600 text-white',
          title: 'text-emerald-800',
          icon: <Sparkles className="w-4 h-4" />,
        };
      case 'rose':
        return {
          card: 'bg-[#FFF1F2] border-rose-100/90',
          iconBg: 'bg-rose-500 text-white',
          title: 'text-rose-800',
          icon: <UserCheck className="w-4 h-4" />,
        };
      case 'amber':
      default:
        return {
          card: 'bg-[#FFFBEB] border-amber-100/90',
          iconBg: 'bg-amber-500 text-white',
          title: 'text-amber-800',
          icon:
            num === 5 ? (
              <BarChart3 className="w-4 h-4" />
            ) : (
              <BarChart3 className="w-4 h-4" />
            ),
        };
    }
  };

  const getPhaseStyle = (color: SmfPhaseItem['color']) => {
    switch (color) {
      case 'blue':
        return 'bg-[#E0EFFE] text-blue-900 border-blue-200/70';
      case 'purple':
        return 'bg-[#EDE9FE] text-purple-900 border-purple-200/70';
      case 'emerald':
        return 'bg-[#D1FAE5] text-emerald-900 border-emerald-200/70';
      case 'amber':
        return 'bg-[#FEF3C7] text-amber-900 border-amber-200/70';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            The SMF Framework
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Five integrated pillars across four monitoring phases to support effective online English learning.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewModel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shrink-0 transition-colors"
        >
          <span>View Model</span>
          <Info className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>

      {/* 5 Pillars Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {pillars.map((pil) => {
          const style = getPillarStyle(pil.color, pil.number);
          return (
            <div
              key={pil.id}
              className={`rounded-2xl border p-3 flex items-start gap-2.5 ${style.card}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${style.iconBg}`}
              >
                {style.icon}
              </div>
              <div className="min-w-0">
                <h3
                  className={`text-[11px] font-extrabold leading-snug ${style.title}`}
                >
                  {pil.title}
                </h3>
                <p className="text-[10px] text-slate-600 font-medium leading-snug mt-1">
                  {pil.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4 Monitoring Phases Chevron Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-0.5">
        {phases.map((phase) => (
          <div
            key={phase.id}
            className={`rounded-xl border px-3 py-2 text-center ${getPhaseStyle(
              phase.color
            )}`}
          >
            <p className="text-xs font-extrabold leading-tight">{phase.name}</p>
            <p className="text-[10px] opacity-80 font-medium mt-0.5 leading-tight">
              {phase.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};


import React from 'react';
import { BarChart2, MessageSquareText, Users, ArrowUp } from 'lucide-react';
import { SmfDimensionCardItem } from '../../../models/smfMonitoringModel';

interface SmfDimensionsOverviewProps {
  dimensions: SmfDimensionCardItem[];
  onViewDetails: (dimension: SmfDimensionCardItem) => void;
}

export const SmfDimensionsOverview: React.FC<SmfDimensionsOverviewProps> = ({
  dimensions,
  onViewDetails,
}) => {
  const getThemeClasses = (color: SmfDimensionCardItem['color']) => {
    switch (color) {
      case 'blue':
        return {
          card: 'bg-[#F5F9FF] border-blue-100',
          iconBg: 'bg-blue-600 text-white',
          codeText: 'text-blue-700',
          buttonBg: 'bg-blue-100/80 hover:bg-blue-200/80 text-blue-700',
          icon: <BarChart2 className="w-4 h-4" />,
        };
      case 'rose':
        return {
          card: 'bg-[#FFF5F7] border-rose-100',
          iconBg: 'bg-rose-500 text-white',
          codeText: 'text-rose-700',
          buttonBg: 'bg-rose-100/80 hover:bg-rose-200/80 text-rose-700',
          icon: <MessageSquareText className="w-4 h-4" />,
        };
      case 'amber':
        return {
          card: 'bg-[#FFFBEB] border-amber-100',
          iconBg: 'bg-amber-500 text-white',
          codeText: 'text-amber-700',
          buttonBg: 'bg-amber-100/80 hover:bg-amber-200/80 text-amber-800',
          icon: <Users className="w-4 h-4" />,
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full space-y-4">
      <div>
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
          SMF Dimensions Overview
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Key indicators from MOELAS, FUSPOEL, and OSEL-OSE.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1">
        {dimensions.map((dim) => {
          const theme = getThemeClasses(dim.color);
          return (
            <div
              key={dim.id}
              className={`rounded-2xl border p-3.5 flex flex-col justify-between space-y-3 ${theme.card}`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${theme.iconBg}`}
                  >
                    {theme.icon}
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`text-xs font-black tracking-tight ${theme.codeText}`}
                    >
                      {dim.code}
                    </h3>
                    <p className="text-[9.5px] text-slate-500 font-medium leading-snug line-clamp-3 mt-0.5">
                      {dim.fullTitle}
                    </p>
                  </div>
                </div>

                {/* Big Score + Delta */}
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-xl font-black text-slate-900">
                    {dim.score.toFixed(1)} / 5
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-600">
                    <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                    {dim.delta}
                  </span>
                </div>

                {/* Sub-Indicators */}
                <div className="mt-3 pt-2.5 border-t border-slate-200/60 space-y-1.5">
                  {dim.subIndicators.map((sub) => (
                    <div
                      key={sub.label}
                      className="flex items-center justify-between text-[10.5px]"
                    >
                      <span className="text-slate-600 font-medium truncate pr-1">
                        {sub.label}
                      </span>
                      <span className="font-bold text-slate-800 shrink-0">
                        {sub.score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* View Details Button */}
              <button
                type="button"
                onClick={() => onViewDetails(dim)}
                className={`w-full py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${theme.buttonBg}`}
              >
                View Details
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};


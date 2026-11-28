import React from 'react';
import {
  Users,
  BarChart2,
  Clock,
  Star,
  ArrowUp,
} from 'lucide-react';
import { ReportStatItem } from '../../../models/reportsAnalyticsModel';

interface ReportsStatsProps {
  stats: ReportStatItem[];
}

export const ReportsStats: React.FC<ReportsStatsProps> = ({ stats }) => {
  const getConfig = (type: ReportStatItem['type']) => {
    switch (type) {
      case 'learners':
        return {
          icon: <Users className="w-[18px] h-[18px] text-emerald-600" />,
          bg: 'bg-emerald-50',
          stroke: '#10B981',
        };
      case 'completion':
        return {
          icon: <BarChart2 className="w-[18px] h-[18px] text-purple-600" />,
          bg: 'bg-purple-50',
          stroke: '#8B5CF6',
        };
      case 'time':
        return {
          icon: <Clock className="w-[18px] h-[18px] text-amber-500" />,
          bg: 'bg-amber-50',
          stroke: '#F59E0B',
        };
      case 'score':
        return {
          icon: <Star className="w-[18px] h-[18px] text-rose-500 fill-rose-500" />,
          bg: 'bg-rose-50',
          stroke: '#F43F5E',
        };
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => {
        const cfg = getConfig(stat.type);

        // SVG geometry with 3px inner padding so stroke & endpoint dot stay neatly inside bounds
        const w = 44;
        const h = 20;
        const pad = 3;
        const coords = stat.sparkline.map((v, idx) => {
          const x =
            pad +
            (idx / Math.max(1, stat.sparkline.length - 1)) * (w - pad * 2);
          const y = pad + (1 - v / 100) * (h - pad * 2);
          return { x, y };
        });
        const pts = coords.map((c) => `${c.x},${c.y}`).join(' ');
        const lastPt = coords[coords.length - 1];

        // Split "+12% from last month" into "+12%" (emerald) and "from last month" (slate)
        const spaceIdx = stat.change.indexOf(' ');
        const changeHighlight =
          spaceIdx > 0 ? stat.change.slice(0, spaceIdx) : stat.change;
        const changeRest =
          spaceIdx > 0 ? stat.change.slice(spaceIdx + 1) : '';

        return (
          <div
            key={stat.id}
            className="bg-white rounded-2xl border border-slate-100 p-3 sm:p-3.5 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between overflow-hidden"
          >
            {/* Top Row: Icon + Label + Value + Sparkline */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 xl:w-10 xl:h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg}`}
              >
                {cfg.icon}
              </div>

              <div className="flex-1 min-w-0">
                <span className="text-[10px] xl:text-[10.5px] font-semibold text-slate-500 leading-tight block">
                  {stat.label}
                </span>

                <div className="flex items-center justify-between gap-1.5 mt-0.5 min-w-0">
                  <span className="text-[16px] xl:text-[17px] 2xl:text-[19px] font-black text-slate-900 leading-tight whitespace-nowrap shrink-0">
                    {stat.value}
                  </span>

                  <svg
                    viewBox={`0 0 ${w} ${h}`}
                    className="w-9 xl:w-10 h-[18px] shrink-0"
                    aria-hidden="true"
                  >
                    <polyline
                      fill="none"
                      stroke={cfg.stroke}
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={pts}
                    />
                    {lastPt && (
                      <circle
                        cx={lastPt.x}
                        cy={lastPt.y}
                        r="1.9"
                        fill={cfg.stroke}
                      />
                    )}
                  </svg>
                </div>
              </div>
            </div>

            {/* Bottom Trend Row (Full width of card, zero clipping) */}
            <div className="mt-2 flex items-center gap-1 text-[10px] xl:text-[10.5px] leading-none min-w-0">
              {(changeHighlight.startsWith('+') || changeHighlight.startsWith('-')) && (
                <ArrowUp className="w-3 h-3 text-emerald-600 stroke-[2.5] shrink-0" />
              )}
              <span className={`font-bold shrink-0 ${changeHighlight.startsWith('+') || changeHighlight.startsWith('-') ? 'text-emerald-600' : 'text-slate-500'}`}>
                {changeHighlight}
              </span>
              {changeRest && (
                <span className="font-semibold text-slate-500 truncate">
                  {changeRest}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

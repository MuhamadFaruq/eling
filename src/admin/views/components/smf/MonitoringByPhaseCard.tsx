import React from 'react';
import { Info, ChevronRight } from 'lucide-react';
import { SmfInsightItem, SmfPhaseItem } from '../../../models/smfMonitoringModel';

interface MonitoringByPhaseCardProps {
  phases: SmfPhaseItem[];
  insights: SmfInsightItem[];
  onViewAllInsights: () => void;
}

export const MonitoringByPhaseCard: React.FC<MonitoringByPhaseCardProps> = ({
  phases,
  insights,
  onViewAllInsights,
}) => {
  const getBarColor = (color: SmfPhaseItem['color']) => {
    switch (color) {
      case 'blue':
        return 'bg-blue-500';
      case 'purple':
        return 'bg-purple-500';
      case 'emerald':
        return 'bg-emerald-500';
      case 'amber':
        return 'bg-amber-400';
    }
  };

  // SVG overlay geometry for the green Average Score line (4 points evenly spaced)
  const svgW = 240;
  const svgH = 100;
  const colWidth = svgW / phases.length;
  const linePoints = phases.map((ph, i) => {
    const x = colWidth * i + colWidth / 2;
    const y = svgH - (ph.averageScore / 100) * svgH;
    return { x, y, score: ph.averageScore };
  });
  const polylineStr = linePoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="space-y-4 flex flex-col justify-between h-full">
      {/* 1. Combined Bar + Line Chart Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Monitoring by Phase
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Learner completion and average scores at each SMF phase.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-4 text-[10px] font-bold text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
            Completion Rate
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-emerald-600 inline-block relative">
              <span className="w-1.5 h-1.5 bg-emerald-600 rotate-45 absolute -top-0.5 left-0.5" />
            </span>
            Average Score
          </span>
        </div>

        {/* Chart Area */}
        <div className="flex items-stretch gap-2 pt-1">
          {/* Left Y-Axis (%) */}
          <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 pb-5 select-none">
            <span>100%</span>
            <span>80%</span>
            <span>60%</span>
            <span>40%</span>
            <span>20%</span>
            <span>0%</span>
          </div>

          {/* Bars + Line Overlay */}
          <div className="flex-1 min-w-0 relative">
            {/* Horizontal grid lines */}
            <div className="h-[108px] relative flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="w-full border-t border-slate-100"
                />
              ))}

              {/* Bars */}
              <div className="absolute inset-0 grid grid-cols-4 gap-3 items-end px-2">
                {phases.map((ph) => (
                  <div
                    key={ph.id}
                    className="flex flex-col items-center justify-end h-full"
                  >
                    <span className="text-[9.5px] font-extrabold text-slate-700 mb-0.5">
                      {ph.completionRate}%
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-lg transition-all duration-500 opacity-85 ${getBarColor(
                        ph.color
                      )}`}
                      style={{ height: `${ph.completionRate * 0.88}%` }}
                    />
                  </div>
                ))}
              </div>

              {/* SVG Line Overlay */}
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-[108px] overflow-visible pointer-events-none"
              >
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.2"
                  points={polylineStr}
                />
                {linePoints.map((pt, i) => (
                  <g key={i}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="3.2"
                      fill="#10B981"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 6}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#047857"
                    >
                      {pt.score}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* X-Axis Labels */}
            <div className="grid grid-cols-4 gap-2 text-center mt-1.5">
              {phases.map((ph) => (
                <span
                  key={ph.id}
                  className="text-[9.5px] font-bold text-slate-500 truncate"
                >
                  {ph.name}
                </span>
              ))}
            </div>
          </div>

          {/* Right Y-Axis (Score) */}
          <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 pb-5 select-none text-right">
            <span>100</span>
            <span>80</span>
            <span>60</span>
            <span>40</span>
            <span>20</span>
            <span>0</span>
          </div>
        </div>
      </div>

      {/* 2. Top Insights Compact Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-600" />
            <h3 className="text-xs font-extrabold text-slate-800">
              Top Insights
            </h3>
          </div>
          <button
            type="button"
            onClick={onViewAllInsights}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="space-y-1.5">
          {insights.map((ins) => (
            <div
              key={ins.id}
              onClick={onViewAllInsights}
              className="flex items-center justify-between gap-2 py-1 px-1.5 rounded-lg hover:bg-slate-50 cursor-pointer group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[9.5px] font-black flex items-center justify-center shrink-0">
                  {ins.rank}
                </span>
                <p className="text-[11px] text-slate-700 font-medium truncate">
                  {ins.text}
                </p>
              </div>
              <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-slate-600 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


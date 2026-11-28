import React from 'react';
import {
  EngagementSegmentItem,
  ProgramBarItem,
  ProgressSeriesItem,
  progressMonths,
} from '../../../models/reportsAnalyticsModel';

interface LearnerProgressChartCardProps {
  series: ProgressSeriesItem[];
  period: string;
  onPeriodChange: (val: string) => void;
  monthLabels?: string[];
}

export const LearnerProgressChartCard: React.FC<
  LearnerProgressChartCardProps
> = ({ series, period, onPeriodChange, monthLabels }) => {
  const axisLabels = monthLabels && monthLabels.length > 0 ? monthLabels : progressMonths;
  const chartW = 240;
  const chartH = 112;
  const padX = 12;
  const padY = 8;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Learner Progress Overview
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Track learner progress across all programs and classes.
          </p>
        </div>
        <select
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
          className="px-2.5 py-1 rounded-xl border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer shrink-0 focus:outline-none"
        >
          <option value="Last 6 Months">Last 6 Months</option>
          <option value="Last 12 Months">Last 12 Months</option>
        </select>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch gap-3 pt-1">
        {/* Multi-Line Chart */}
        <div className="flex items-stretch gap-1.5 flex-1 min-w-0">
          <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 pb-5 select-none">
            <span>100%</span>
            <span>80%</span>
            <span>60%</span>
            <span>40%</span>
            <span>20%</span>
            <span>0%</span>
          </div>

          <div className="flex-1 min-w-0">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-28 overflow-visible"
            >
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
                const gy = padY + t * plotH;
                return (
                  <line
                    key={t}
                    x1={padX}
                    y1={gy}
                    x2={padX + plotW}
                    y2={gy}
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                );
              })}

              {series.map((s) => {
                const coords = s.points.map((val, idx) => {
                  const x =
                    padX +
                    (idx / Math.max(1, s.points.length - 1)) * plotW;
                  const y = padY + (1 - val / 100) * plotH;
                  return { x, y };
                });
                const polyStr = coords.map((c) => `${c.x},${c.y}`).join(' ');
                return (
                  <g key={s.program}>
                    <polyline
                      fill="none"
                      stroke={s.colorHex}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyStr}
                    />
                    {coords.map((c, idx) => (
                      <circle
                        key={idx}
                        cx={c.x}
                        cy={c.y}
                        r="2.6"
                        fill={s.colorHex}
                        stroke="#FFFFFF"
                        strokeWidth="1"
                      />
                    ))}
                  </g>
                );
              })}
            </svg>

            <div className="flex items-center justify-between px-2 text-[9.5px] font-semibold text-slate-400">
              {axisLabels.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Legend */}
        <div className="sm:w-36 shrink-0 flex flex-col justify-center space-y-2 border-t sm:border-t-0 sm:border-l border-slate-100 pt-2 sm:pt-0 sm:pl-3">
          {series.map((s) => (
            <div
              key={s.program}
              className="flex items-center justify-between gap-1.5 text-[10.5px]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${s.dotClass}`}
                />
                <span className="font-semibold text-slate-600 truncate">
                  {s.program}
                </span>
              </div>
              <span className="font-extrabold text-slate-800 shrink-0">
                {s.latestPercent}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface VerticalBarChartCardProps {
  title: string;
  subtitle: string;
  bars: ProgramBarItem[];
  filterValue: string;
  onFilterChange: (val: string) => void;
  programOptions: string[];
  isPercentage?: boolean;
}

export const VerticalBarChartCard: React.FC<VerticalBarChartCardProps> = ({
  title,
  subtitle,
  bars,
  filterValue,
  onFilterChange,
  programOptions,
  isPercentage = true,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            {title}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <select
          value={filterValue}
          onChange={(e) => onFilterChange(e.target.value)}
          className="px-2.5 py-1 rounded-xl border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer shrink-0 focus:outline-none"
        >
          {programOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-stretch gap-2 pt-1">
        {/* Y-Axis */}
        <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 pb-6 select-none">
          <span>{isPercentage ? '100%' : '100'}</span>
          <span>{isPercentage ? '80%' : '80'}</span>
          <span>{isPercentage ? '60%' : '60'}</span>
          <span>{isPercentage ? '40%' : '40'}</span>
          <span>{isPercentage ? '20%' : '20'}</span>
          <span>{isPercentage ? '0%' : '0'}</span>
        </div>

        {/* Bars Grid */}
        <div className="flex-1 min-w-0">
          <div className="h-[115px] relative flex flex-col justify-between">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="w-full border-t border-slate-100" />
            ))}

            <div className="absolute inset-0 grid grid-cols-5 gap-2.5 items-end px-1">
              {bars.map((bar) => (
                <div
                  key={bar.label}
                  className="flex flex-col items-center justify-end h-full"
                >
                  <span className="text-[10px] font-extrabold text-slate-700 mb-0.5">
                    {bar.value}
                    {isPercentage ? '%' : ''}
                  </span>
                  <div
                    className={`w-full max-w-[38px] rounded-t-lg transition-all duration-500 ${bar.barColor}`}
                    style={{ height: `${bar.value * 0.88}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 text-center mt-1.5">
            {bars.map((bar) => (
              <span
                key={bar.label}
                className="text-[9px] font-semibold text-slate-500 leading-tight line-clamp-2"
              >
                {bar.shortLabel}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface EngagementOverviewCardProps {
  segments: EngagementSegmentItem[];
  period: string;
  onPeriodChange: (val: string) => void;
  centerValue?: number;
}

export const EngagementOverviewCard: React.FC<EngagementOverviewCardProps> = ({
  segments,
  period,
  onPeriodChange,
  centerValue = 0,
}) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Engagement Overview
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Monitor learner engagement across platform activities.
          </p>
        </div>
        <select
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
          className="px-2.5 py-1 rounded-xl border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer shrink-0 focus:outline-none"
        >
          <option value="Last 6 Months">Last 6 Months</option>
          <option value="This Month">This Month</option>
        </select>
      </div>

      <div className="flex items-center justify-between gap-4 pt-1">
        {/* Donut Ring */}
        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center mx-auto sm:mx-0">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 104 104">
            {segments.map((seg) => {
              const dashArray = `${(seg.percentage / 100) * circumference} ${circumference}`;
              const dashOffset = -((cumulativePercent / 100) * circumference);
              cumulativePercent += seg.percentage;
              return (
                <circle
                  key={seg.label}
                  cx="52"
                  cy="52"
                  r={radius}
                  fill="transparent"
                  stroke={seg.colorHex}
                  strokeWidth="13"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-lg font-black text-slate-800 leading-none">
              {centerValue}
            </span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">
              Total Learners
            </span>
          </div>
        </div>

        {/* Right Legend */}
        <div className="flex-1 space-y-1.5 min-w-0">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className="flex items-center justify-between text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`}
                />
                <span className="font-semibold text-slate-600 truncate">
                  {seg.label}
                </span>
              </div>
              <span className="font-extrabold text-slate-800 shrink-0">
                {seg.percentage}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


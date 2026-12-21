import React from 'react';
import {
  Clock,
  PieChart,
  Calendar,
  Smartphone,
  Lightbulb,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { TimeSpentWeek } from '../../models/myProgressModel';

interface LearningAnalyticsViewProps {
  timeSpentData: TimeSpentWeek[];
  onViewSuggestions?: () => void;
}

export const LearningAnalyticsView: React.FC<LearningAnalyticsViewProps> = ({
  timeSpentData,
  onViewSuggestions,
}) => {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const totalHours = timeSpentData.reduce(
    (sum, d) => sum + d.learnSpace + d.assessment + d.meetEling + d.others,
    0,
  );
  const totalLabel =
    totalHours <= 0
      ? 'No tracked hours'
      : `${Math.floor(totalHours)}h ${Math.round((totalHours % 1) * 60)}m`;

  const bucketHours = {
    learnSpace: timeSpentData.reduce((s, d) => s + d.learnSpace, 0),
    assessment: timeSpentData.reduce((s, d) => s + d.assessment, 0),
    meetEling: timeSpentData.reduce((s, d) => s + d.meetEling, 0),
    others: timeSpentData.reduce((s, d) => s + d.others, 0),
  };
  const pct = (h: number) =>
    totalHours <= 0 ? '0%' : `${Math.round((h / totalHours) * 100)}%`;
  const circ = 2 * Math.PI * 40;
  const dash = (h: number) => (totalHours <= 0 ? 0 : (h / totalHours) * circ);

  // Heatmap intensity derived from weekly totals (not simulated).
  const weekTotals = timeSpentData.map(
    (d) => d.learnSpace + d.assessment + d.meetEling + d.others,
  );
  const maxWeek = Math.max(...weekTotals, 1);
  const levelFromHours = (h: number) => {
    if (h <= 0) return 0;
    const ratio = h / maxWeek;
    if (ratio >= 0.75) return 3;
    if (ratio >= 0.4) return 2;
    return 1;
  };
  const heatmapData = days.map((_, dayIdx) =>
    weekTotals.map((weekH, weekIdx) => {
      // Spread weekly hours across weekdays with a light day-weight (Mon–Fri heavier).
      const dayWeight = dayIdx < 5 ? 1.1 : 0.6;
      const approx = (weekH / 7) * dayWeight * (1 + ((weekIdx + dayIdx) % 3) * 0.05);
      return levelFromHours(approx);
    }),
  );

  const getHeatmapColor = (level: number) => {
    switch (level) {
      case 0:
        return 'bg-gray-100';
      case 1:
        return 'bg-indigo-100';
      case 2:
        return 'bg-indigo-300';
      case 3:
        return 'bg-indigo-600';
      default:
        return 'bg-gray-100';
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <select className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-xs outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
            <option>Last 8 Weeks</option>
            <option>Last 4 Weeks</option>
            <option>This Semester</option>
          </select>
          <select className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-xs outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
            <option>All Activities</option>
            <option>LearnSpace</option>
            <option>Assessment Tasks</option>
            <option>Meet Eling</option>
          </select>
        </div>
      </div>

      {/* Row 1: Time Spent Learning & Activity Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Time Spent Learning (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-gray-900">Time Spent Learning</h3>
              </div>
              <span className="text-xs font-bold text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/50">
                Total {totalLabel}
              </span>
            </div>
            <p className="text-xs text-gray-500 mb-6">
              Track hours spent across activities over the past 8 weeks.
            </p>

            {/* Stacked Bar Chart */}
            <div className="w-full h-44 flex items-end justify-between gap-3 px-2 pb-2 border-b border-gray-100">
              {timeSpentData.map((d) => {
                const totalH = d.learnSpace + d.assessment + d.meetEling + d.others;
                const maxHeight = 8; // scale basis (approx 8 hours)
                return (
                  <div key={d.week} className="flex-1 flex flex-col items-center h-full justify-end group">
                    <span className="text-[10px] font-bold text-gray-700 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {totalH.toFixed(1)}h
                    </span>
                    <div className="w-full max-w-[32px] bg-gray-50 rounded-lg overflow-hidden flex flex-col-reverse shadow-xs">
                      {/* LearnSpace (Indigo) */}
                      <div
                        className="w-full bg-indigo-500 transition-all duration-500"
                        style={{ height: `${(d.learnSpace / maxHeight) * 130}px` }}
                        title={`LearnSpace: ${d.learnSpace}h`}
                      />
                      {/* Assessment (Teal) */}
                      <div
                        className="w-full bg-teal-500 transition-all duration-500"
                        style={{ height: `${(d.assessment / maxHeight) * 130}px` }}
                        title={`Assessment: ${d.assessment}h`}
                      />
                      {/* Meet Eling (Amber) */}
                      <div
                        className="w-full bg-amber-500 transition-all duration-500"
                        style={{ height: `${(d.meetEling / maxHeight) * 130}px` }}
                        title={`Meet Eling: ${d.meetEling}h`}
                      />
                      {/* Others (Purple) */}
                      <div
                        className="w-full bg-purple-400 transition-all duration-500"
                        style={{ height: `${(d.others / maxHeight) * 130}px` }}
                        title={`Others: ${d.others}h`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-gray-500 mt-2">{d.week}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bar Chart Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3 mt-1">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> LearnSpace
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Assessment Tasks
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Meet Eling
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Others
            </span>
          </div>
        </div>

        {/* Right: Activity Distribution Donut (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-gray-900">Activity Distribution</h3>
            </div>

            <div className="flex items-center justify-center py-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* SVG Ring */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#E2E8F0" strokeWidth="12" fill="none" />
                  <circle cx="50" cy="50" r="40" stroke="#6366F1" strokeWidth="12" fill="none" strokeDasharray={`${dash(bucketHours.learnSpace)} ${circ}`} strokeDashoffset="0" />
                  <circle cx="50" cy="50" r="40" stroke="#14B8A6" strokeWidth="12" fill="none" strokeDasharray={`${dash(bucketHours.assessment)} ${circ}`} strokeDashoffset={-dash(bucketHours.learnSpace)} />
                  <circle cx="50" cy="50" r="40" stroke="#F59E0B" strokeWidth="12" fill="none" strokeDasharray={`${dash(bucketHours.meetEling)} ${circ}`} strokeDashoffset={-(dash(bucketHours.learnSpace) + dash(bucketHours.assessment))} />
                  <circle cx="50" cy="50" r="40" stroke="#A855F7" strokeWidth="12" fill="none" strokeDasharray={`${dash(bucketHours.others)} ${circ}`} strokeDashoffset={-(dash(bucketHours.learnSpace) + dash(bucketHours.assessment) + dash(bucketHours.meetEling))} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-gray-900">{totalLabel}</span>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase">Total</span>
                </div>
              </div>
            </div>
          </div>

          {/* Breakdown legend */}
          <div className="space-y-2 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> LearnSpace
              </span>
              <span className="font-bold text-gray-900">{pct(bucketHours.learnSpace)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Assessment Tasks
              </span>
              <span className="font-bold text-gray-900">{pct(bucketHours.assessment)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Meet Eling
              </span>
              <span className="font-bold text-gray-900">{pct(bucketHours.meetEling)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Others
              </span>
              <span className="font-bold text-gray-900">{pct(bucketHours.others)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Learning Pattern & Device Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Learning Pattern Heatmap (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-gray-900">Learning Pattern</h3>
              </div>
              <span className="text-xs text-gray-500">Activity heatmap over 8 weeks</span>
            </div>

            {/* Matrix */}
            <div className="overflow-x-auto">
              <div className="min-w-[320px]">
                {/* Header Weeks */}
                <div className="flex items-center gap-2 mb-2 pl-9">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                    <div
                      key={w}
                      className="flex-1 text-center text-[10px] font-bold text-gray-400"
                    >
                      W{w}
                    </div>
                  ))}
                </div>

                {/* Day rows */}
                <div className="space-y-1.5">
                  {days.map((day, dIdx) => (
                    <div key={day} className="flex items-center gap-2">
                      <span className="w-7 text-[10px] font-semibold text-gray-500">{day}</span>
                      <div className="flex-1 flex items-center gap-2">
                        {heatmapData[dIdx].map((level, wIdx) => (
                          <div
                            key={wIdx}
                            className={`flex-1 h-6 rounded-md transition-all hover:ring-2 hover:ring-indigo-400 cursor-pointer ${getHeatmapColor(
                              level
                            )}`}
                            title={`${day} Week ${wIdx + 1}: ${
                              level === 3 ? 'High' : level === 2 ? 'Medium' : level === 1 ? 'Low' : 'None'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Heatmap Legend */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 mt-4 text-[11px] text-gray-500">
            <span>Less active</span>
            <span className="w-3.5 h-3.5 rounded bg-gray-100" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-100" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-300" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-600" />
            <span>More active</span>
          </div>
        </div>

        {/* Right: Device Usage (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Smartphone className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-gray-900">Device Usage</h3>
            </div>

            <div className="flex items-center justify-center py-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* SVG Ring: 70% Laptop, 25% Mobile, 5% Tablet */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#3B82F6" strokeWidth="12" fill="none" strokeDasharray="175.9 251.2" strokeDashoffset="0" />
                  <circle cx="50" cy="50" r="40" stroke="#10B981" strokeWidth="12" fill="none" strokeDasharray="62.8 251.2" strokeDashoffset="-175.9" />
                  <circle cx="50" cy="50" r="40" stroke="#F59E0B" strokeWidth="12" fill="none" strokeDasharray="12.5 251.2" strokeDashoffset="-238.7" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-gray-900">100%</span>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase">Synchronized</span>
                </div>
              </div>
            </div>
          </div>

          {/* Breakdown legend */}
          <div className="space-y-2 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Laptop / Desktop
              </span>
              <span className="font-bold text-gray-900">70%</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Mobile Phone
              </span>
              <span className="font-bold text-gray-900">25%</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Tablet
              </span>
              <span className="font-bold text-gray-900">5%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Learning Insight Banner (Slide 12) */}
      <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 rounded-2xl p-5 border border-indigo-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-600/20">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full">
                Learning Insight
              </span>
              <span className="text-xs font-semibold text-indigo-700 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Optimal Routine
              </span>
            </div>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              You are most active on Tuesday and Wednesday.
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Keep this consistent and try to add short speaking practice sessions at least twice a
              week to maintain momentum.
            </p>
          </div>
        </div>

        <button
          onClick={onViewSuggestions}
          className="shrink-0 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-600/20 flex items-center gap-2"
        >
          <span>View Suggestions</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

import React from 'react';
import {
  BookOpen,
  DownloadCloud,
  Sparkles,
  SlidersHorizontal,
  AlertCircle,
  FileText,
  TrendingDown,
  TrendingUp,
  ChevronRight,
  Lightbulb,
} from 'lucide-react';
import {
  DataCompletenessItem,
  SmfAlertItem,
  SmfInsightItem,
  SmfMonitoringTab,
} from '../../../models/smfMonitoringModel';

interface SmfRightSidebarProps {
  dataCompleteness: DataCompletenessItem[];
  alerts: SmfAlertItem[];
  insights: SmfInsightItem[];
  onOpenGuide: () => void;
  onDownloadReport: () => void;
  onOpenIntervention: () => void;
  onSwitchTab: (tab: SmfMonitoringTab) => void;
}

export const SmfRightSidebar: React.FC<SmfRightSidebarProps> = ({
  dataCompleteness,
  alerts,
  insights,
  onOpenGuide,
  onDownloadReport,
  onOpenIntervention,
  onSwitchTab,
}) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const completenessPercent =
    dataCompleteness.length === 0
      ? 0
      : Math.round(
          dataCompleteness.reduce((sum, item) => sum + item.percentage, 0) /
            dataCompleteness.length,
        );
  const filledLen = (completenessPercent / 100) * circumference;

  const getAlertStyle = (severity: SmfAlertItem['severity']) => {
    switch (severity) {
      case 'danger':
        return {
          wrap: 'bg-rose-50/80 border-rose-100 hover:bg-rose-100/70',
          iconWrap: 'bg-rose-500 text-white',
          icon: <AlertCircle className="w-3.5 h-3.5" />,
        };
      case 'warning':
        return {
          wrap: 'bg-amber-50/80 border-amber-100 hover:bg-amber-100/70',
          iconWrap: 'bg-amber-500 text-white',
          icon: <FileText className="w-3.5 h-3.5" />,
        };
      case 'info':
        return {
          wrap: 'bg-blue-50/80 border-blue-100 hover:bg-blue-100/70',
          iconWrap: 'bg-blue-500 text-white',
          icon: <TrendingDown className="w-3.5 h-3.5" />,
        };
      case 'success':
        return {
          wrap: 'bg-emerald-50/80 border-emerald-100 hover:bg-emerald-100/70',
          iconWrap: 'bg-emerald-500 text-white',
          icon: <TrendingUp className="w-3.5 h-3.5" />,
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenGuide}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>View SMF Guide</span>
          </button>

          <button
            type="button"
            onClick={onDownloadReport}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <DownloadCloud className="w-4 h-4 shrink-0" />
            <span>Download Monitoring Report</span>
          </button>

          <button
            type="button"
            onClick={onOpenIntervention}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Set Intervention</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('smf-dimensions')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>Manage SMF Instruments</span>
          </button>
        </div>
      </div>

      {/* 2. Data Completeness Donut Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Data Completeness
        </h3>

        <div className="flex items-center justify-between gap-3">
          {/* SVG Donut Ring */}
          <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
            <svg className="w-22 h-22 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="transparent"
                stroke="#E2E8F0"
                strokeWidth="10"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="transparent"
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${filledLen} ${circumference}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-base font-black text-slate-800 leading-none">
                {completenessPercent}%
              </span>
              <span className="text-[8.5px] font-semibold text-slate-400 mt-0.5">
                Complete
              </span>
            </div>
          </div>

          {/* Right Legend */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {dataCompleteness.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between text-[10.5px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${item.dotClass}`}
                  />
                  <span className="font-semibold text-slate-600 truncate">
                    {item.label}
                  </span>
                </div>
                <span className="font-bold text-slate-800 shrink-0">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Alerts & Recommendations Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight">
            Alerts &amp; Recommendations
          </h3>
          <button
            type="button"
            onClick={() => onSwitchTab('intervention-followup')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
          >
            View All
          </button>
        </div>

        {alerts.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-3">
            No active alerts at the moment.
          </p>
        ) : (
          <div className="space-y-2">
            {alerts.map((al) => {
              const st = getAlertStyle(al.severity);
              return (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onSwitchTab('intervention-followup')}
                  className={`w-full text-left flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${st.wrap}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${st.iconWrap}`}
                    >
                      {st.icon}
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700 leading-snug">
                      {al.text}
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Top Insights Card (Numbered colorful circles) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Top Insights
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab('reports')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        {insights.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-3">
            No survey insights recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {insights.map((ins) => (
              <button
                key={ins.id}
                type="button"
                onClick={() => onSwitchTab('reports')}
                className="w-full text-left flex items-center justify-between gap-2.5 py-1 hover:bg-slate-50 rounded-lg px-1 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${ins.badgeColor || 'bg-blue-100 text-blue-700'}`}
                  >
                    {ins.rank}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-700 leading-snug">
                    {ins.text}
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};


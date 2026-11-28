import React from 'react';
import { Download, FileBarChart2 } from 'lucide-react';
import {
  EngagementSegmentItem,
  ProgramBarItem,
  ProgressSeriesItem,
  RecentReportFile,
  TopClassItem,
} from '../../../models/reportsAnalyticsModel';
import {
  EngagementOverviewCard,
  LearnerProgressChartCard,
  VerticalBarChartCard,
} from './ReportsOverviewCharts';
import { TopPerformingClassesTable } from './TopPerformingClassesTable';

export const LearnerProgressAnalyticsTab: React.FC<{
  series: ProgressSeriesItem[];
  monthLabels?: string[];
  period: string;
  onPeriodChange: (v: string) => void;
  classes: TopClassItem[];
  onExportClass: (name: string) => void;
}> = ({ series, monthLabels, period, onPeriodChange, classes, onExportClass }) => (
  <div className="space-y-4">
    <LearnerProgressChartCard
      series={series}
      monthLabels={monthLabels}
      period={period}
      onPeriodChange={onPeriodChange}
    />
    <TopPerformingClassesTable
      classes={classes}
      onExportClassReport={onExportClass}
    />
  </div>
);

export const EngagementAnalyticsTab: React.FC<{
  segments: EngagementSegmentItem[];
  period: string;
  onPeriodChange: (v: string) => void;
  centerValue?: number;
}> = ({ segments, period, onPeriodChange, centerValue }) => (
  <div className="space-y-4">
    <EngagementOverviewCard
      segments={segments}
      period={period}
      onPeriodChange={onPeriodChange}
      centerValue={centerValue}
    />
  </div>
);

export const AssessmentResultsAnalyticsTab: React.FC<{
  bars: ProgramBarItem[];
  program: string;
  onProgramChange: (v: string) => void;
  programOptions: string[];
}> = ({ bars, program, onProgramChange, programOptions }) => (
  <VerticalBarChartCard
    title="Assessment Performance"
    subtitle="Average scores by assessment type."
    bars={bars}
    filterValue={program}
    onFilterChange={onProgramChange}
    programOptions={programOptions}
    isPercentage={false}
  />
);

export const ProgramPerformanceAnalyticsTab: React.FC<{
  bars: ProgramBarItem[];
  program: string;
  onProgramChange: (v: string) => void;
  programOptions: string[];
  classes: TopClassItem[];
  onExportClass: (name: string) => void;
}> = ({
  bars,
  program,
  onProgramChange,
  programOptions,
  classes,
  onExportClass,
}) => (
  <div className="space-y-4">
    <VerticalBarChartCard
      title="Program Completion Rate"
      subtitle="Completion rate by program."
      bars={bars}
      filterValue={program}
      onFilterChange={onProgramChange}
      programOptions={programOptions}
      isPercentage={true}
    />
    <TopPerformingClassesTable
      classes={classes}
      onExportClassReport={onExportClass}
    />
  </div>
);

export const ExportReportsTabView: React.FC<{
  reports: RecentReportFile[];
  onDownload: (title: string) => void;
  onGenerateNew: () => void;
}> = ({ reports, onDownload, onGenerateNew }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Exported Reports Archive
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Download generated analytics summaries in PDF, CSV, or XLSX formats.
        </p>
      </div>
      <button
        type="button"
        onClick={onGenerateNew}
        className="px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
      >
        + Generate Report
      </button>
    </div>

    <div className="divide-y divide-slate-100">
      {reports.map((rep) => (
        <div
          key={rep.id}
          className="py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileBarChart2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">{rep.title}</p>
              <p className="text-[11px] text-slate-400">
                {rep.date} &bull; {rep.format}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDownload(rep.title)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        </div>
      ))}
    </div>
  </div>
);


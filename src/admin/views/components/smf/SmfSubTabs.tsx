import React from 'react';
import {
  LayoutGrid,
  TrendingUp,
  Zap,
  FileText,
  Download,
} from 'lucide-react';
import {
  SmfDimensionCardItem,
  SmfInterventionItem,
  SmfPhaseItem,
} from '../../../models/smfMonitoringModel';

export const SmfDimensionsTabView: React.FC<{
  dimensions: SmfDimensionCardItem[];
}> = ({ dimensions }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <LayoutGrid className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          SMF Psychometric Instruments &amp; Dimensions
        </h3>
        <p className="text-xs text-slate-500">
          Detailed subscale scores for MOELAS, FUSPOEL, and OSEL-OSE.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {dimensions.map((dim) => (
        <div
          key={dim.id}
          className="p-4 rounded-2xl border border-slate-100 space-y-3 bg-slate-50/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800">{dim.code}</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
              {dim.score.toFixed(1)} / 5 ({dim.delta})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            {dim.fullTitle}
          </p>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {dim.subIndicators.map((sub) => (
              <div key={sub.label} className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-slate-600">{sub.label}</span>
                  <span className="text-slate-800">{sub.score.toFixed(1)}</span>
                </div>
                <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full bg-blue-500"
                    style={{ width: `${(sub.score / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const SmfLearnerProgressTabView: React.FC<{
  phases: SmfPhaseItem[];
}> = ({ phases }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <TrendingUp className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Learner Progress Across SMF Phases
        </h3>
        <p className="text-xs text-slate-500">
          Completion rates and average assessment mastery per monitoring phase.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {phases.map((ph) => (
        <div
          key={ph.id}
          className="p-3.5 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-xs font-extrabold text-slate-800">{ph.name}</p>
            <p className="text-[11px] text-slate-500">{ph.description}</p>
          </div>

          <div className="flex items-center gap-6 sm:w-72">
            <div className="flex-1">
              <div className="flex justify-between text-[10.5px] font-bold text-slate-600 mb-1">
                <span>Completion</span>
                <span>{ph.completionRate}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-emerald-500"
                  style={{ width: `${ph.completionRate}%` }}
                />
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs font-black text-blue-700 block">
                {ph.averageScore} / 100
              </span>
              <span className="text-[10px] text-slate-400">Avg Score</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const SmfInterventionTabView: React.FC<{
  interventions: SmfInterventionItem[];
  onOpenNew: () => void;
}> = ({ interventions, onOpenNew }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
          <Zap className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Intervention &amp; Follow-up Actions
          </h3>
          <p className="text-xs text-slate-500">
            Targeted support actions triggered by SMF indicators.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenNew}
        className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
      >
        + Set Intervention
      </button>
    </div>

    {interventions.length === 0 ? (
      <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
        No interventions activated yet. Click <strong>+ Set Intervention</strong> to create one.
      </div>
    ) : (
      <div className="divide-y divide-slate-100">
        {interventions.map((intv) => (
          <div
            key={intv.id}
            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">{intv.title}</p>
              <p className="text-[11px] text-slate-500">
                Target: {intv.targetGroup} &bull; Phase: {intv.phase}
              </p>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold self-start sm:self-auto ${
                intv.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700'
                  : intv.status === 'Scheduled'
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {intv.status}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const SmfReportsTabView: React.FC<{
  dimensionsCount: number;
  atRiskCount: number;
  interventionsCount: number;
  onExportDimensions: () => void;
  onExportAtRisk: () => void;
  onExportPhases: () => void;
}> = ({
  dimensionsCount,
  atRiskCount,
  interventionsCount,
  onExportDimensions,
  onExportAtRisk,
  onExportPhases,
}) => {
  const reports = [
    {
      title: 'SMF Instruments & Dimensions Summary',
      meta: `CSV • Live DB • ${dimensionsCount} instruments (MOELAS, FUSPOEL, OSEL-OSE) & subscales`,
      onClick: onExportDimensions,
    },
    {
      title: 'At-Risk Learners & AI Follow-Up Queue',
      meta: `CSV • Live DB • ${atRiskCount} at-risk learner(s) with AI intervention recommendations`,
      onClick: onExportAtRisk,
    },
    {
      title: 'SMF Phases & Interventions Audit',
      meta: `CSV • Live DB • 4 learning phases + ${interventionsCount} active intervention(s)`,
      onClick: onExportPhases,
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <FileText className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            SMF Monitoring Reports
          </h3>
          <p className="text-xs text-slate-500">
            Downloadable live CSV snapshots generated from current SMF metrics.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {reports.map((rep) => (
          <div
            key={rep.title}
            className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">{rep.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{rep.meta}</p>
            </div>
            <button
              type="button"
              onClick={rep.onClick}
              className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};


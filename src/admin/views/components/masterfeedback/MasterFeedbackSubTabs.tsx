import React, { useState } from 'react';
import {
  FileText,
  BarChart3,
  MessageCircle,
  Settings,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import {
  FeedbackRecordItem,
  FeedbackTemplateItem,
} from '../../../models/masterFeedbackModel';

export const FeedbackTemplatesTabView: React.FC<{
  templates: FeedbackTemplateItem[];
  onUseTemplate: () => void;
}> = ({ templates, onUseTemplate }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <FileText className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Feedback Templates
        </h3>
        <p className="text-xs text-slate-500">
          Structured comment templates for fast, consistent tutor feedback.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {templates.map((tpl) => (
        <div
          key={tpl.id}
          className="p-4 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-3"
        >
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
              {tpl.category}
            </span>
            <h4 className="text-xs font-extrabold text-slate-800 mt-2">
              {tpl.title}
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 italic leading-relaxed">
              &ldquo;{tpl.snippet}&rdquo;
            </p>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold text-slate-400">
              Used {tpl.usageCount} times
            </span>
            <button
              type="button"
              onClick={onUseTemplate}
              className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Use</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const FeedbackAnalyticsTabView: React.FC<{
  records: FeedbackRecordItem[];
}> = ({ records }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <BarChart3 className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Feedback Impact &amp; Scores
        </h3>
        <p className="text-xs text-slate-500">
          Performance distribution across graded submissions.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {records
        .filter((r) => r.scoreNum > 0)
        .map((r) => (
          <div
            key={r.id}
            className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">
                {r.learnerName} &mdash; {r.activityTitle}{' '}
                {r.activitySubtitle ?? ''}
              </p>
              <p className="text-[11px] text-slate-500">
                {r.program} ({r.classCode})
              </p>
            </div>
            <div className="flex items-center gap-3 sm:w-56">
              <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-emerald-500"
                  style={{ width: `${r.scoreNum}%` }}
                />
              </div>
              <span className="text-xs font-extrabold text-slate-800 w-10 text-right">
                {r.scoreNum}%
              </span>
            </div>
          </div>
        ))}
    </div>
  </div>
);

export const TutorFeedbackSummaryTabView: React.FC<{
  records?: { learnerName: string; scoreNum: number; status: string }[];
}> = ({ records = [] }) => {
  const tutorStats = (() => {
    // No tutor identity on feedback rows yet — show aggregate honesty, not fake tutors.
    if (records.length === 0) return [];
    const given = records.filter((r) => r.status === 'Feedback Given').length;
    const avg =
      records.length === 0
        ? 0
        : records.reduce((sum, r) => sum + (r.scoreNum || 0), 0) / records.length;
    return [
      {
        name: 'All tutors (aggregate)',
        given: records.length,
        avgTime: `${given} completed`,
        rating: Number((avg / 20).toFixed(1)),
      },
    ];
  })();

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
          <MessageCircle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Tutor Feedback Activity
          </h3>
          <p className="text-xs text-slate-500">
            Aggregated from live feedback records (per-tutor breakdown not installed).
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {tutorStats.length === 0 ? (
          <p className="py-4 text-xs text-slate-500">No feedback records available yet.</p>
        ) : (
          tutorStats.map((t) => (
            <div
              key={t.name}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <span className="font-bold text-slate-800">{t.name}</span>
              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
                <span>{t.given} feedback items</span>
                <span>{t.avgTime}</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                  ★ {t.rating || '—'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const FeedbackSettingsTabView: React.FC<{ onSave: () => void }> = ({
  onSave,
}) => {
  const [aiDrafting, setAiDrafting] = useState(true);
  const [slaAlert, setSlaAlert] = useState(true);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
          <Settings className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            MasterFeedback &amp; Rubric Settings
          </h3>
          <p className="text-xs text-slate-500">
            Configure response time targets and Eling AI feedback assistance.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Enable Eling AI Draft Suggestions
            </p>
            <p className="text-[11px] text-slate-500">
              Pre-fill constructive feedback bullets before tutor review.
            </p>
          </div>
          <input
            type="checkbox"
            checked={aiDrafting}
            onChange={(e) => setAiDrafting(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              24-Hour Pending SLA Notification
            </p>
            <p className="text-[11px] text-slate-500">
              Remind tutors automatically when submissions await feedback over 24 hours.
            </p>
          </div>
          <input
            type="checkbox"
            checked={slaAlert}
            onChange={(e) => setSlaAlert(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Save Preferences</span>
        </button>
      </div>
    </div>
  );
};


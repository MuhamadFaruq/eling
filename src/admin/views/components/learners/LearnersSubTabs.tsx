import React from 'react';
import { TrendingUp, Activity, CheckCircle2 } from 'lucide-react';
import { LearnerItem } from '../../../models/learnersModel';

export const ProgressOverviewTabView: React.FC<{ learners: LearnerItem[] }> = ({
  learners,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <TrendingUp className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">Progress Overview</h3>
        <p className="text-xs text-slate-500">
          Unit completion progress per learner across active cohorts.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {learners.map((learner) => (
        <div
          key={learner.id}
          className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800">{learner.name}</p>
            <p className="text-[11px] text-slate-500">
              {learner.program} &bull; {learner.classCode}
            </p>
          </div>
          <div className="flex items-center gap-3 sm:w-64">
            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full ${
                  learner.progress >= 70
                    ? 'bg-emerald-500'
                    : learner.progress >= 40
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${learner.progress}%` }}
              />
            </div>
            <span className="text-xs font-extrabold text-slate-700 w-10 text-right">
              {learner.progress}%
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const EngagementTabView: React.FC<{ learners: LearnerItem[] }> = ({
  learners,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <Activity className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">Learner Engagement</h3>
        <p className="text-xs text-slate-500">
          Activity index based on LearnSpace sessions, Eling AI practice, and attendance.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {learners.map((learner) => (
        <div
          key={learner.id}
          className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-800">{learner.name}</p>
            <p className="text-[10.5px] text-slate-400 mt-0.5">
              Last active: {learner.lastActive}
            </p>
          </div>
          <div className="text-right">
            <span className="text-sm font-black text-blue-600">
              {learner.engagementScore}/100
            </span>
            <p className="text-[10px] font-semibold text-slate-400">
              Engagement Index
            </p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const CompletionTabView: React.FC<{ learners: LearnerItem[] }> = ({
  learners,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
        <CheckCircle2 className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">Unit Completion</h3>
        <p className="text-xs text-slate-500">
          Completed learning modules out of total assigned units.
        </p>
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 text-slate-400 text-[10.5px]">
            <th className="pb-2.5 font-semibold">Learner</th>
            <th className="pb-2.5 font-semibold">Program</th>
            <th className="pb-2.5 font-semibold">Units Completed</th>
            <th className="pb-2.5 text-right font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {learners.map((learner) => (
            <tr key={learner.id}>
              <td className="py-3 font-bold text-slate-800">{learner.name}</td>
              <td className="py-3 text-slate-600">{learner.program}</td>
              <td className="py-3 font-semibold text-slate-700">
                {learner.completedUnits} / {learner.totalUnits} units
              </td>
              <td className="py-3 text-right">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                    learner.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {learner.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);


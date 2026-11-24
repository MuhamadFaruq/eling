import React, { useState } from 'react';
import {
  HelpCircle,
  ClipboardCheck,
  ListChecks,
  BarChart3,
  Settings,
  CheckCircle2,
} from 'lucide-react';
import {
  AdminAssessmentItem,
  RecentSubmissionItem,
  RubricItem,
} from '../../../models/assessmentModel';

export const AssessmentQuestionBankTabView: React.FC = () => {
  const sampleItems = [
    {
      id: 'q1',
      prompt: 'Choose the correct academic transition word for contrasting arguments.',
      type: 'Grammar',
      program: 'Academic English',
      difficulty: 'Intermediate',
    },
    {
      id: 'q2',
      prompt: 'Identify the speaker’s main concern in Campus Dialogue Audio #4.',
      type: 'Listening',
      program: 'TOEFL ITP Prep',
      difficulty: 'Intermediate',
    },
    {
      id: 'q3',
      prompt: 'Record a 90-second self-introduction covering educational background.',
      type: 'Speaking',
      program: 'General English',
      difficulty: 'Beginner',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <HelpCircle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">Question Bank</h3>
          <p className="text-xs text-slate-500">
            Reusable quiz, test, and speaking prompts across all programs.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {sampleItems.map((q) => (
          <div
            key={q.id}
            className="p-3.5 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">{q.prompt}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{q.program}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold">
                {q.type}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                {q.difficulty}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const GradingFeedbackTabView: React.FC<{
  submissions: RecentSubmissionItem[];
  onApproveScore: (name: string) => void;
}> = ({ submissions, onApproveScore }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <ClipboardCheck className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Grading &amp; Feedback Queue
        </h3>
        <p className="text-xs text-slate-500">
          Recent learner submissions ready for score verification and tutor feedback.
        </p>
      </div>
    </div>

    <div className="divide-y divide-slate-100">
      {submissions.map((sub) => (
        <div
          key={sub.id}
          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            {sub.avatar ? (
              <img
                src={sub.avatar}
                alt={sub.learnerName}
                className="w-8 h-8 rounded-full object-cover border border-slate-100"
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${sub.initialsBg}`}
              >
                {sub.initials}
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-slate-800">
                {sub.learnerName}
              </p>
              <p className="text-[11px] text-slate-500">
                {sub.assessmentTitle} &bull; {sub.timeAgo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-extrabold">
              {sub.score}%
            </span>
            <button
              type="button"
              onClick={() => onApproveScore(sub.learnerName)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verify</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const RubricsTabView: React.FC<{ rubrics: RubricItem[] }> = ({
  rubrics,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
        <ListChecks className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Assessment Rubrics
        </h3>
        <p className="text-xs text-slate-500">
          Standardized scoring criteria for speaking, writing, and project tasks.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {rubrics.map((rb) => (
        <div
          key={rb.id}
          className="p-4 rounded-2xl border border-slate-100 space-y-2.5"
        >
          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
            {rb.skill}
          </span>
          <h4 className="text-xs font-extrabold text-slate-800">{rb.title}</h4>
          <p className="text-[11px] text-slate-500">
            {rb.criteriaCount} criteria &bull; Max {rb.maxPoints} pts
          </p>
          <p className="text-[10px] text-slate-400">Updated {rb.lastUpdated}</p>
        </div>
      ))}
    </div>
  </div>
);

export const ResultsAnalyticsTabView: React.FC<{
  assessments: AdminAssessmentItem[];
}> = ({ assessments }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
        <BarChart3 className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Results &amp; Score Analytics
        </h3>
        <p className="text-xs text-slate-500">
          Average score performance across active graded assessments.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {assessments
        .filter((a) => a.avgScoreNum > 0)
        .map((a) => (
          <div
            key={a.id}
            className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">
                {a.title} {a.subtitle ?? ''}
              </p>
              <p className="text-[11px] text-slate-500">
                {a.program} ({a.classCode}) &bull; Submissions: {a.submissions}
              </p>
            </div>
            <div className="flex items-center gap-3 sm:w-56">
              <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-purple-500"
                  style={{ width: `${a.avgScoreNum}%` }}
                />
              </div>
              <span className="text-xs font-extrabold text-slate-800 w-9 text-right">
                {a.avgScore}
              </span>
            </div>
          </div>
        ))}
    </div>
  </div>
);

export const AssessmentSettingsTabView: React.FC<{
  onSave: () => void;
}> = ({ onSave }) => {
  const [autoPublish, setAutoPublish] = useState(true);
  const [aiFeedback, setAiFeedback] = useState(true);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
          <Settings className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Assessment Configuration
          </h3>
          <p className="text-xs text-slate-500">
            Default grading policies and Eling AI auto-feedback settings.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Auto-release Quiz Scores
            </p>
            <p className="text-[11px] text-slate-500">
              Immediately show score breakdown after learner submission.
            </p>
          </div>
          <input
            type="checkbox"
            checked={autoPublish}
            onChange={(e) => setAutoPublish(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Enable Eling AI Pre-Grading Insights
            </p>
            <p className="text-[11px] text-slate-500">
              Generate draft grammar and pronunciation suggestions for tutors.
            </p>
          </div>
          <input
            type="checkbox"
            checked={aiFeedback}
            onChange={(e) => setAiFeedback(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          Save Settings
        </button>
      </div>
    </div>
  );
};


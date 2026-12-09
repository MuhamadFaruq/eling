import React, { useEffect, useState } from 'react';
import {
  HelpCircle,
  ClipboardCheck,
  ListChecks,
  BarChart3,
  Settings,
  CheckCircle2,
  ExternalLink,
  FileText,
  Paperclip,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AdminAssessmentItem,
  RecentSubmissionItem,
  RubricItem,
} from '../../../models/assessmentModel';

export interface QuestionBankItem {
  id: string;
  prompt: string;
  type: string;
  program: string;
  difficulty: string;
}

export const AssessmentQuestionBankTabView: React.FC<{
  questions?: QuestionBankItem[];
}> = ({ questions = [] }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2.5">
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
        <span className="text-[11px] font-bold text-slate-500">
          {questions.length} item(s)
        </span>
      </div>

      {questions.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center">
          <p className="text-xs font-bold text-slate-600">
            No questions synced to the Question Bank yet.
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Questions from published Exam Sections and Quizzes will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {questions.map((q) => (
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
      )}
    </div>
  );
};

export const GradingFeedbackTabView: React.FC<{
  submissions: RecentSubmissionItem[];
  onVerifySubmission: (
    id: string,
    payload: { status: 'Graded' | 'Needs Revision'; score?: number | null; notes?: string }
  ) => Promise<boolean>;
}> = ({ submissions, onVerifySubmission }) => {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Needs Revision' | 'Graded'>('All');
  const [activeSub, setActiveSub] = useState<RecentSubmissionItem | null>(null);
  const [scoreInput, setScoreInput] = useState('');
  const [nextStatus, setNextStatus] = useState<'Graded' | 'Needs Revision'>('Graded');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!activeSub) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) setActiveSub(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSub, isSaving]);

  const openModal = (sub: RecentSubmissionItem) => {
    setActiveSub(sub);
    setScoreInput(sub.score !== null && sub.score !== undefined ? String(sub.score) : '');
    setNextStatus(sub.status === 'Needs Revision' ? 'Needs Revision' : 'Graded');
    setFeedbackNote(sub.notes || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSub) return;
    setIsSaving(true);
    const parsedScore = scoreInput.trim() === '' ? null : Number(scoreInput);
    const ok = await onVerifySubmission(activeSub.id, {
      status: nextStatus,
      score: parsedScore,
      notes: feedbackNote.trim(),
    });
    setIsSaving(false);
    if (ok) {
      setActiveSub(null);
    }
  };

  const counts = {
    All: submissions.length,
    Pending: submissions.filter((s) => (s.status || 'Pending') === 'Pending').length,
    'Needs Revision': submissions.filter((s) => s.status === 'Needs Revision').length,
    Graded: submissions.filter((s) => s.status === 'Graded').length,
  };

  const visibleSubmissions =
    statusFilter === 'All'
      ? submissions
      : submissions.filter((s) => (s.status || 'Pending') === statusFilter);

  const statusBadgeClass = (status?: string) => {
    if (status === 'Graded') return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    if (status === 'Needs Revision') return 'bg-rose-50 text-rose-700 border border-rose-200/70';
    return 'bg-amber-50 text-amber-700 border border-amber-200/70';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Pending', 'Needs Revision', 'Graded'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                statusFilter === tab
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-slate-50 text-slate-500 border border-slate-200/70 hover:text-slate-700'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>
      </div>

      {visibleSubmissions.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center">
          <p className="text-xs font-bold text-slate-600">
            {submissions.length === 0
              ? 'No submissions waiting for review.'
              : `No submissions with status "${statusFilter}".`}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            New learner submissions will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleSubmissions.map((sub) => {
            const st = sub.status || 'Pending';
            const maxPts = sub.maxScore || 100;
            return (
              <div
                key={sub.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {sub.avatar ? (
                    <img
                      src={sub.avatar}
                      alt={sub.learnerName}
                      className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0 mt-0.5"
                    />
                  ) : (
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${sub.initialsBg}`}
                    >
                      {sub.initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-slate-800">{sub.learnerName}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass(st)}`}>
                        {st}
                      </span>
                      {sub.classCode && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {sub.classCode}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {sub.assessmentTitle} &bull; {sub.timeAgo}
                      {sub.gradedBy ? ` · Verified by ${sub.gradedBy}` : ''}
                    </p>
                    {sub.notes && (
                      <p className="text-[11px] text-slate-600 mt-1 line-clamp-1 italic">
                        &ldquo;{sub.notes}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {sub.score !== null && sub.score !== undefined ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-extrabold tabular-nums">
                      {sub.score}/{maxPts}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-bold">
                      Unscored
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => openModal(sub)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 transition-colors ${
                      st === 'Graded'
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        : 'bg-slate-800 hover:bg-slate-900 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{st === 'Graded' ? 'Edit Grade' : 'Verify & Grade'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeSub && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!isSaving) setActiveSub(null);
          }}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  {activeSub.taskType && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                      {activeSub.taskType}
                    </span>
                  )}
                  {activeSub.classCode && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {activeSub.classCode}
                    </span>
                  )}
                  {activeSub.groupName && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold">
                      Group: {activeSub.groupName}
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-extrabold text-slate-800 truncate">
                  Review &amp; Verify — {activeSub.assessmentTitle}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {activeSub.learnerName}
                  {activeSub.studentIdCode ? ` (${activeSub.studentIdCode})` : ''} &bull;{' '}
                  {activeSub.timeAgo}
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setActiveSub(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Student Submission Review Section */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Student Submission Content</span>
                </p>

                {activeSub.directAnswer ? (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 max-h-44 overflow-y-auto">
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {activeSub.directAnswer}
                    </p>
                  </div>
                ) : null}

                {(() => {
                  const rawAttach = String(activeSub.fileAttachment || '').trim();
                  const isDirectPlaceholder =
                    !activeSub.fileId && rawAttach.toLowerCase() === 'direct-answer.txt';
                  const fileUrl =
                    rawAttach.startsWith('http://') ||
                    rawAttach.startsWith('https://') ||
                    rawAttach.startsWith('/api/')
                      ? rawAttach
                      : activeSub.fileId
                        ? `/api/files/${activeSub.fileId}`
                        : '';
                  if (isDirectPlaceholder || (!fileUrl && !rawAttach)) return null;
                  return (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Paperclip className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="text-xs font-semibold text-blue-900 truncate">
                          {rawAttach || `Attachment (${activeSub.fileId})`}
                        </span>
                      </div>
                      {fileUrl && (
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0"
                        >
                          <span>Open File</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  );
                })()}

                {!activeSub.directAnswer && !activeSub.fileAttachment && !activeSub.fileId && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-[11px] text-slate-400">
                    No written answer or file attachment recorded on this submission.
                  </div>
                )}

                {activeSub.aiFeedbackDraft && (
                  <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200/70 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-purple-800 uppercase">
                        <Sparkles className="w-3.5 h-3.5" />
                        Eling AI Pre-Grading Draft
                      </span>
                      <button
                        type="button"
                        onClick={() => setFeedbackNote(activeSub.aiFeedbackDraft || '')}
                        className="text-[10.5px] font-bold text-purple-700 hover:text-purple-900 underline cursor-pointer"
                      >
                        Use as Feedback
                      </button>
                    </div>
                    <p className="text-[11.5px] text-purple-950/80 whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
                      {activeSub.aiFeedbackDraft}
                    </p>
                  </div>
                )}
              </div>

              {/* Grading & Verification Form */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Score (0–{activeSub.maxScore || 100})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={activeSub.maxScore || 100}
                      required={nextStatus === 'Graded'}
                      value={scoreInput}
                      onChange={(e) => setScoreInput(e.target.value)}
                      placeholder="e.g. 85"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Verification Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as 'Graded' | 'Needs Revision')}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Graded">Graded (Verified)</option>
                      <option value="Needs Revision">Needs Revision</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Feedback / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="Write constructive tutor feedback or revision guidance..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setActiveSub(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Verification'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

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

    {rubrics.length === 0 ? (
      <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center">
        <p className="text-xs font-bold text-slate-600">No assessment rubrics configured yet.</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Published scoring rubrics for speaking, writing, and projects will appear here.
        </p>
      </div>
    ) : (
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
    )}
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

    {assessments.filter((a) => a.avgScoreNum > 0).length === 0 ? (
      <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center">
        <p className="text-xs font-bold text-slate-600">No graded assessment results yet.</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Average score breakdowns will populate once learners complete graded assessments.
        </p>
      </div>
    ) : (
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
    )}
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


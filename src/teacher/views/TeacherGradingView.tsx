import React from 'react';
import {
  Search,
  Filter,
  Award,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useTeacherGrading } from '../controllers/useTeacherGrading';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { downloadAuthenticatedFile } from '../../lib/apiClient';
import { teacherApi } from '../services/teacherApi';

export const TeacherGradingView: React.FC = () => {
  const {
    submissions,
    rubrics,
    activeRubric,
    selectedRubricId,
    handleSelectRubric,
    rubricScores,
    handleCriterionScoreChange,
    applyAiRubricSuggestion,
    pendingCount,
    gradedCount,
    statusFilter,
    setStatusFilter,
    classFilter,
    setClassFilter,
    classes,
    searchQuery,
    setSearchQuery,
    selectedSubmission,
    setSelectedSubmission,
    handleOpenGradeModal,
    handleSubmitGrade,
    gradeInput,
    setGradeInput,
    feedbackInput,
    setFeedbackInput,
    toastMessage,
  } = useTeacherGrading();

  const [downloadError, setDownloadError] = React.useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = React.useState(false);

  const handleGenerateAiDraft = async () => {
    if (!selectedSubmission) return;
    setGeneratingAi(true);
    try {
      const res = await teacherApi.generateAiFeedbackDraft(selectedSubmission.id);
      if (res?.success && res.data?.aiFeedbackDraft) {
        setFeedbackInput(res.data.aiFeedbackDraft);
        if (res.data.rubricId && res.data.suggestedRubricScores) {
          applyAiRubricSuggestion(res.data.rubricId, res.data.suggestedRubricScores, res.data.suggestedScore);
        }
      }
    } catch {
      setDownloadError('Failed to generate AI Draft Feedback.');
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {downloadError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between gap-2 shadow-sm">
          <span>{downloadError}</span>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Close
          </button>
        </div>
      )}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner with Illustration */}
      <TeacherHeroBanner
        icon={<Award className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="Assessment & Grading Center"
        description={`There are ${pendingCount} student submissions awaiting your review, and ${gradedCount} submissions have been evaluated with standardized formative feedback.`}
        image="/image/assessment-hero-art.png"
        imageAlt="Assessment Tasks - Practice Apply Collaborate Achieve"
        imageStyle="contain"
      />

      {/* Control Bar & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Student Assignment Submissions</h2>
          <p className="text-xs text-slate-500">Filter by status or class to prioritize your grading queue</p>
        </div>

        {/* Status Quick Pills */}
        <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-xl">
          {(['All', 'Pending', 'Graded'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === status
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {status === 'All' ? 'All' : status === 'Pending' ? `Pending (${pendingCount})` : 'Graded'}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student or assignment title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            Class:
          </span>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            {classes.map((cls) => (
              <option key={cls} value={cls}>
                {cls === 'All' ? 'All Classes' : cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Submissions List */}
      <div className="space-y-3">
        {submissions.map((sub) => {
          const isGraded = sub.status === 'Graded';
          return (
            <div
              key={sub.id}
              className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-2xs hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={sub.studentAvatar}
                  alt={sub.studentName}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.onerror = null;
                    target.src = '/image/avatar-rina.png';
                  }}
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {sub.classCode}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{sub.taskType}</span>
                    <span className="text-xs text-slate-400">• {sub.submittedAt}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800">{sub.taskTitle}</h3>
                  <p className="text-xs text-emerald-600 font-medium">Student: {sub.studentName} ({sub.studentId})</p>

                  {sub.notes && (
                    <p className="text-xs text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1">
                      Note: &ldquo;{sub.notes}&rdquo;
                    </p>
                  )}

                  {sub.fileId && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          downloadAuthenticatedFile(sub.fileId!, sub.fileAttachment || 'attachment').catch(
                            (err: unknown) =>
                              setDownloadError(
                                err instanceof Error ? err.message : 'Failed to download attachment'
                              )
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-700 hover:text-teal-900 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-lg border border-teal-200 transition-colors cursor-pointer"
                      >
                        <span>Download Attachment: {sub.fileAttachment || 'Submission File'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                <div className="text-left sm:text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Status / Score</span>
                  <p className="text-sm font-extrabold text-slate-800">
                    {isGraded ? `${sub.currentScore} / ${sub.maxScore}` : 'Pending Review'}
                  </p>
                </div>

                <button
                  onClick={() => handleOpenGradeModal(sub)}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                    isGraded
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'bg-teal-700 text-white hover:bg-teal-800'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{isGraded ? 'Edit Grade' : 'Grade Now'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grade & Feedback Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                  {selectedSubmission.classCode} • {selectedSubmission.taskType}
                </span>
                <h3 className="text-base font-bold text-slate-800 mt-1">
                  Evaluate: {selectedSubmission.studentName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-xs font-bold text-slate-800">{selectedSubmission.taskTitle}</span>
              <p className="text-[11px] text-slate-500">Maximum Score: {selectedSubmission.maxScore} Points</p>
              {(selectedSubmission as any).groupName && (
                <p className="text-[11px] font-bold text-teal-700">
                  Group Submission: {(selectedSubmission as any).groupName}
                </p>
              )}
              {(selectedSubmission as any).directAnswer && (
                <div className="mt-1.5 p-2 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700 max-h-24 overflow-y-auto">
                  <strong>Direct Answer:</strong> {(selectedSubmission as any).directAnswer}
                </div>
              )}
            </div>

            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              {rubrics.length > 0 && (
                <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-indigo-900">
                      Rubrik CEFR (Opsional)
                    </label>
                    <select
                      value={selectedRubricId}
                      onChange={(e) => handleSelectRubric(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-white text-xs font-semibold text-slate-700"
                    >
                      <option value="">Tanpa Rubrik (Skor Manual)</option>
                      {rubrics.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.skillCategory} · {r.cefrLevel})
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeRubric && (
                    <div className="space-y-2 pt-1">
                      {activeRubric.criteria.map((c) => {
                        const val = rubricScores[c.key] ?? 0;
                        return (
                          <div key={c.key} className="bg-white p-2.5 rounded-xl border border-indigo-100 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-slate-700">{c.label}</span>
                              <span className="font-extrabold text-indigo-700 tabular-nums">
                                {val} / {c.maxPoints}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={c.maxPoints}
                              value={val}
                              onChange={(e) => handleCriterionScoreChange(c.key, Number(e.target.value))}
                              className="w-full accent-indigo-600"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Score Input (0 - 100):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeInput}
                    onChange={(e) => setGradeInput(Number(e.target.value))}
                    className="w-32 px-3 py-2 bg-white border border-slate-200 rounded-xl text-base font-extrabold text-slate-800 text-center focus:outline-none focus:border-teal-500"
                  />
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={gradeInput}
                      onChange={(e) => setGradeInput(Number(e.target.value))}
                      className="w-full accent-teal-600"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Qualitative Feedback (Review &amp; Approve before sending):
                  </label>
                  <button
                    type="button"
                    disabled={generatingAi}
                    onClick={handleGenerateAiDraft}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{generatingAi ? 'Analyzing...' : 'Generate AI Draft Feedback'}</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder="Provide specific advice on grammar, discourse structure, speaking fluency, etc..."
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedSubmission(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitGrade}
                className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs cursor-pointer"
              >
                Submit Grade &amp; Feedback
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

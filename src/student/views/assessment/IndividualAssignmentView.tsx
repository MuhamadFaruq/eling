import React, { useRef } from 'react';
import {
  FileText,
  ChevronRight,
  Calendar,
  UploadCloud,
  FileCode,
  CheckCircle2,
  Download,
  AlertCircle,
  Award,
} from 'lucide-react';
import type { SavedSubmissionRecord } from '../../controllers/useAssessmentTask';

interface IndividualAssignmentViewProps {
  assignmentTab: 'instructions' | 'rubric' | 'submission' | 'feedback';
  setAssignmentTab: (tab: 'instructions' | 'rubric' | 'submission' | 'feedback') => void;
  selectedFile: string | null;
  setSelectedFile: (file: string | null) => void;
  onSelectRawFile?: (file: File | null) => void;
  isSubmitted: boolean;
  setIsSubmitted: (val: boolean) => void;
  assignmentSubmission?: SavedSubmissionRecord | null;
  onSubmitAssignment?: () => Promise<void> | void;
}

export const IndividualAssignmentView: React.FC<IndividualAssignmentViewProps> = ({
  assignmentTab,
  setAssignmentTab,
  selectedFile,
  setSelectedFile,
  onSelectRawFile,
  isSubmitted,
  setIsSubmitted,
  assignmentSubmission,
  onSubmitAssignment,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Individual Assignment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Complete and submit your work to demonstrate your learning.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/girl.png"
              alt="Individual Work"
              className="h-full object-contain drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Assessment Tasks</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Individual Assignment</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-purple-600 font-bold">Assignment: Campus Observation Report</span>
      </div>

      {/* Assignment Header Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
              Unit 3
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              Campus Observation Report
            </h3>
          </div>

          <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
            Observe a campus facility and write a short report describing its function, users, and your personal experience.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">
              Writing
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Individual Work
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Rubric-based
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              100 points
            </span>
          </div>
        </div>

        {/* Due Date & Submission Button */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="space-y-1 text-left lg:text-right text-xs">
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Due Date:</span>
              <span className="font-bold text-slate-800">20 Mar 2025, 23:59</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 font-bold">
              <span className="text-slate-400 font-normal">Status:</span>
              <span className={isSubmitted ? 'text-emerald-600' : 'text-blue-600'}>
                {isSubmitted ? 'Submitted' : 'In Progress'}
              </span>
            </div>
          </div>

          <button
            onClick={() => setAssignmentTab('submission')}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>{isSubmitted ? 'Update Submission' : 'Submit Assignment'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid: Left Tabs Pane (8 cols) & Right Resources (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Tabs Pane */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          {/* Sub-tabs */}
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold">
            {(['instructions', 'rubric', 'submission', 'feedback'] as const).map((tab) => {
              const labels = {
                instructions: 'Instructions',
                rubric: 'Rubric',
                submission: 'Submission',
                feedback: 'Feedback',
              };
              const isActive = assignmentTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setAssignmentTab(tab)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer capitalize ${
                    isActive
                      ? 'bg-purple-50 text-purple-700 border-b-2 border-purple-600 font-extrabold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {labels[tab]}
                </button>
              );
            })}
          </div>

          {/* Instructions Content */}
          {assignmentTab === 'instructions' && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <h4 className="font-extrabold text-slate-800 text-sm">Task Instructions</h4>
              <ol className="list-decimal list-inside space-y-2 pl-1">
                <li>Choose one campus facility (e.g., library, cafeteria, student center).</li>
                <li>
                  Write a 300–350 word report describing:
                  <ul className="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-600">
                    <li>what the facility is,</li>
                    <li>its main function,</li>
                    <li>who uses it,</li>
                    <li>your personal experience or opinion about it.</li>
                  </ul>
                </li>
                <li>Use at least 5 key vocabulary items from Unit 3.</li>
                <li>Submit your report in PDF or Word format.</li>
              </ol>
            </div>
          )}

          {/* Rubric Content */}
          {assignmentTab === 'rubric' && (
            <div className="space-y-3 text-xs">
              <h4 className="font-extrabold text-slate-800 text-sm">Scoring Rubric (100 Points Total)</h4>
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-800">Content & Task Achievement</p>
                    <p className="text-[11px] text-slate-500">Covers all 4 required points clearly</p>
                  </div>
                  <span className="font-black text-purple-700">30 pts</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-800">Vocabulary Range & Accuracy</p>
                    <p className="text-[11px] text-slate-500">At least 5 Unit 3 campus terms used appropriately</p>
                  </div>
                  <span className="font-black text-purple-700">25 pts</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-800">Grammar & Sentence Structure</p>
                    <p className="text-[11px] text-slate-500">Accurate use of past simple and present tenses</p>
                  </div>
                  <span className="font-black text-purple-700">25 pts</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-800">Organization & Coherence</p>
                    <p className="text-[11px] text-slate-500">Logical paragraph flow and connecting words</p>
                  </div>
                  <span className="font-black text-purple-700">20 pts</span>
                </div>
              </div>
            </div>
          )}

          {/* Submission Uploader Content */}
          {assignmentTab === 'submission' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-purple-200 rounded-2xl p-6 text-center bg-purple-50/20 hover:bg-purple-50/40 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file) {
                      onSelectRawFile?.(file);
                      setSelectedFile(file.name);
                    }
                  }}
                />
                <UploadCloud className="w-10 h-10 text-purple-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">
                  Drag and drop your file here, or browse
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Supports PDF or DOCX up to 10 MB
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-2xs cursor-pointer inline-block"
                >
                  Select File
                </button>
              </div>

              {selectedFile && (
                <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-purple-900 font-bold truncate">
                    <FileCode className="w-4 h-4 text-purple-600 shrink-0" />
                    <span className="truncate">{selectedFile}</span>
                  </div>
                  <button
                    onClick={() => {
                      if (onSubmitAssignment) {
                        onSubmitAssignment();
                      } else {
                        setIsSubmitted(true);
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm & Submit
                  </button>
                </div>
              )}

              {isSubmitted && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {assignmentSubmission?.status === 'Graded'
                      ? `Evaluated by ${assignmentSubmission.gradedBy || 'Tutor'} — Score: ${assignmentSubmission.currentScore}/${assignmentSubmission.maxScore}`
                      : 'Your report has been saved and submitted! Awaiting tutor review.'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Feedback Content */}
          {assignmentTab === 'feedback' && (
            assignmentSubmission?.status === 'Graded' ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                    <Award className="w-4 h-4 text-emerald-600" />
                    <span>Tutor Evaluation ({assignmentSubmission.gradedBy || 'Dr. Maya Lin, M.Hum.'})</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black">
                    {assignmentSubmission.currentScore} / {assignmentSubmission.maxScore}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-emerald-100">
                  {assignmentSubmission.notes || 'Great effort! Your report meets the rubric expectations.'}
                </p>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                <p className="font-semibold text-slate-600">
                  {isSubmitted ? 'Submission received — awaiting tutor evaluation.' : 'No feedback available yet.'}
                </p>
                <p>Feedback and grades will appear here once your submission is evaluated.</p>
              </div>
            )
          )}
        </div>

        {/* Right 4 Cols: Resources & Submission Format */}
        <div className="lg:col-span-4 space-y-4">
          {/* Key Resources */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-slate-800">
              Key Resources
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-100 text-red-600 text-[10px] font-black flex items-center justify-center">
                    PDF
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Sample Report</p>
                    <p className="text-[10px] text-slate-400">PDF • 1.2 MB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 text-[10px] font-black flex items-center justify-center">
                    DOC
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Useful Expressions</p>
                    <p className="text-[10px] text-slate-400">DOCX • 340 KB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-red-100 text-red-600 text-[10px] font-black flex items-center justify-center">
                    PDF
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Vocabulary List</p>
                    <p className="text-[10px] text-slate-400">PDF • 850 KB</p>
                  </div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Submission Format */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2">
            <h4 className="text-xs font-black text-slate-800">
              Submission Format
            </h4>
            <ul className="list-disc list-inside space-y-1 text-[11.5px] text-slate-600 leading-relaxed">
              <li>File type: PDF or DOC/DOCX</li>
              <li>Max file size: 10 MB</li>
              <li>Word count: 300–350 words</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

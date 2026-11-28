import React from 'react';
import {
  CheckSquare,
  FileCheck,
  ArrowRight,
} from 'lucide-react';

interface ProgramAssessmentsTabProps {
  onNavigateToAssessment?: () => void;
}

export const ProgramAssessmentsTab: React.FC<ProgramAssessmentsTabProps> = ({
  onNavigateToAssessment,
}) => {
  const assessmentItems = [
    {
      id: 'as-1',
      title: 'Initial Diagnostic Placement Test',
      type: 'Diagnostic Test',
      score: '490 / 677',
      status: 'Completed',
      dueDate: 'Completed on Feb 12, 2025',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 'as-2',
      title: 'Structure & Inversion Form-Focused Quiz',
      type: 'Form-Focused Task',
      score: '85 / 100',
      status: 'Completed',
      dueDate: 'Completed on Feb 24, 2025',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 'as-3',
      title: 'Listening Short Dialogues Checkpoint',
      type: 'Quiz Assessment',
      score: 'Pending',
      status: 'Available Now',
      dueDate: 'Batas akhir: 15 Mar 2025, 23:59 WIB',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 'as-4',
      title: 'Mid-Program Simulated TOEFL ITP (Sections 1-3)',
      type: 'Full Simulation',
      score: 'Not Started',
      status: 'Locked until Week 5',
      dueDate: 'Dibuka: 28 Mar 2025',
      badgeColor: 'bg-slate-100 text-slate-600 border-slate-200',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Assessment Summary Bar */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
            Status Penilaian Kursus
          </span>
          <h3 className="text-lg font-bold mt-0.5">2 of 4 Assessments Completed</h3>
          <p className="text-xs text-emerald-100 mt-1">
            Rata-rata akurasi tes Anda saat ini adalah <strong className="text-white">82%</strong>.
          </p>
        </div>

        <button
          onClick={onNavigateToAssessment}
          className="px-4 py-2 bg-white text-emerald-700 hover:bg-emerald-50 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <span>Pusat Asesmen Lengkap</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* List of Assessments */}
      <div className="space-y-3">
        {assessmentItems.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-2xs hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                    {item.type}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{item.dueDate}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-800 mt-1">{item.title}</h4>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
              <div className="text-left sm:text-right">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Score</span>
                <p className="text-sm font-bold text-slate-800">{item.score}</p>
              </div>

              {item.status === 'Available Now' ? (
                <button
                  onClick={onNavigateToAssessment}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>Kerjakan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : item.status === 'Completed' ? (
                <button
                  onClick={onNavigateToAssessment}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Review</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 italic px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100">
                  Terkunci
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

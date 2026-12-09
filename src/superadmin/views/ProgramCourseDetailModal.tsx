import React, { useEffect } from 'react';
import {
  X,
  BookOpen,
  Users,
  Landmark,
  Layers,
  Edit,
  GraduationCap,
  FileText,
  Video,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { CatalogueProgram } from '../models/superadminModel';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { Badge } from './ui';

interface ProgramCourseDetailModalProps {
  program: CatalogueProgram | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (program: CatalogueProgram) => void;
  onAssignStudents: (program: CatalogueProgram) => void;
}

export const ProgramCourseDetailModal: React.FC<ProgramCourseDetailModalProps> = ({
  program,
  isOpen,
  onClose,
  onEdit,
  onAssignStudents,
}) => {
  const { contentRecords } = useSuperadminStore();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !program) return null;

  // Filter courses/units that belong to this program
  const relatedCourses = contentRecords.filter(
    (c) =>
      c.program.toLowerCase().includes(program.title.toLowerCase()) ||
      program.title.toLowerCase().includes(c.program.toLowerCase()) ||
      (program.title.includes('SHINE') && (c.program.includes('General') || c.program.includes('SHINE'))) ||
      (program.title.includes('GLORY') && (c.program.includes('Academic') || c.program.includes('GLORY'))) ||
      (program.title.includes('TRIUMPH') && (c.program.includes('TOEFL') || c.program.includes('TRIUMPH'))) ||
      (program.title.includes('EXCLUSIVE') && (c.program.includes('Lecturers') || c.program.includes('EXCLUSIVE')))
  );

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-6 border border-slate-100 max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Layers className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-slate-800">{program.title}</h3>
                <Badge tone={program.typeTone}>{program.type}</Badge>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                  {program.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{program.description}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-all shrink-0 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>Enrolled Learners</span>
            </div>
            <p className="text-lg font-black text-slate-800 mt-1">
              {Number(program.enrolled || 0).toLocaleString('en-US')}
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
              <Landmark className="w-3.5 h-3.5 text-purple-500" />
              <span>Partner Campuses</span>
            </div>
            <p className="text-lg font-black text-slate-800 mt-1">{program.institutions}</p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
              <span>Proficiency Level</span>
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1.5 truncate">{program.level}</p>
          </div>
        </div>

        {/* Courses Inside Program List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-600" />
              <h4 className="text-sm font-bold text-slate-800">
                Course Syllabus &amp; Modules ({relatedCourses.length > 0 ? relatedCourses.length : 'Core Curriculum'})
              </h4>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Academic Track Syllabus</span>
          </div>

          {relatedCourses.length === 0 ? (
            <div className="p-5 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 text-center space-y-1.5">
              <Sparkles className="w-6 h-6 text-purple-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">Standardized {program.title} Core Course</p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                Includes interactive speaking drills, multimedia videos, grammar mastery quizzes, and SmartBook units.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {relatedCourses.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs hover:border-purple-200 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      {c.type === 'Video' ? (
                        <Video className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{c.title}</p>
                      <p className="text-[10.5px] text-slate-400 truncate">
                        {c.tabGroup} • {c.duration || c.fileSize || 'Interactive Unit'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {c.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onAssignStudents(program)}
            className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-blue-600" />
            <span>Assign Students</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(program);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Program</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, X, PlusCircle, CalendarClock } from 'lucide-react';
import { AdminAssessmentItem, AssessmentStatus, AssessmentType } from '../../../models/assessmentModel';
import { NewAssessmentInput } from '../../../controllers/useAssessment';
import { useOptionalSuperadminStore } from '../../../../superadmin/controllers/SuperadminContext';

import { CatalogCategoryItem, DEFAULT_CATALOG_CATEGORIES } from '../../../../config/catalogDefaults';

const PROGRAM_TYPE_OPTIONS = ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE'] as const;
type CanonicalProgramType = (typeof PROGRAM_TYPE_OPTIONS)[number];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface CreateAssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: NewAssessmentInput) => void;
  programOptions: string[];
  classOptions?: string[];
  categoryOptions?: CatalogCategoryItem[];
  defaultType?: AssessmentType;
}

export const CreateAssessmentModal: React.FC<CreateAssessmentModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  programOptions,
  classOptions = [],
  categoryOptions = DEFAULT_CATALOG_CATEGORIES.assessmentCategories,
  defaultType,
}) => {
  const superadminStore = useOptionalSuperadminStore();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [type, setType] = useState<AssessmentType>(defaultType || 'Quiz');
  const [programType, setProgramType] = useState<CanonicalProgramType>('SHINE');
  const [programTitle, setProgramTitle] = useState('');
  const [classCode, setClassCode] = useState('');
  const [dueDate, setDueDate] = useState(getTodayIso);
  const [status, setStatus] = useState<AssessmentStatus>('Scheduled');

  const programTitleOptions = useMemo(() => {
    const cataloguePrograms = superadminStore?.programs ?? [];
    const matched = cataloguePrograms
      .filter((p) => {
        const pType = String(p.type || '').trim();
        if (pType === programType) return true;
        // Backward compatibility for legacy Program Type values
        const upperTitle = String(p.title || '').toUpperCase();
        if (upperTitle.includes(programType)) return true;
        if (pType === 'Test Preparation' && programType === 'TRIUMPH') return true;
        if (pType === 'Professional Development' && programType === 'EXCLUSIVE') return true;
        return false;
      })
      .map((p) => String(p.title || '').trim())
      .filter(Boolean);

    if (matched.length > 0) {
      return Array.from(new Set(matched));
    }

    // Fallback to API programOptions matching the selected Program Type if store is empty
    const apiFallback = programOptions
      .filter((p) => p !== 'All Programs')
      .filter((p) => p.toUpperCase().includes(programType));
    if (apiFallback.length > 0) {
      return Array.from(new Set(apiFallback));
    }

    return [];
  }, [superadminStore?.programs, programType, programOptions]);

  useEffect(() => {
    if (!isOpen) return;
    if (defaultType) setType(defaultType);
    if (!classCode && classOptions.length > 0) {
      setClassCode(classOptions[0]!);
    }
  }, [isOpen, defaultType, classOptions]);

  useEffect(() => {
    if (!isOpen) return;
    if (programTitleOptions.length > 0) {
      if (!programTitleOptions.includes(programTitle)) {
        setProgramTitle(programTitleOptions[0]!);
      }
    } else {
      setProgramTitle('');
    }
  }, [isOpen, programTitleOptions, programTitle]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title: title.trim(),
      subtitle: subtitle.trim(),
      type,
      program: programTitle || `${programType} Program`,
      classCode: classCode.trim() || '-',
      dueDate: dueDate || getTodayIso(),
      status,
    });
    setTitle('');
    setSubtitle('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Create New Assessment
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Assessment Title
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Unit 6 Quiz"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Topic / Subtitle
            </label>
            <input
              type="text"
              maxLength={160}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Academic Listening Practice"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AssessmentType)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat.label} value={cat.label}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program Type
              </label>
              <select
                value={programType}
                onChange={(e) => setProgramType(e.target.value as CanonicalProgramType)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {PROGRAM_TYPE_OPTIONS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Program Title
            </label>
            <select
              value={programTitle}
              onChange={(e) => setProgramTitle(e.target.value)}
              disabled={programTitleOptions.length === 0}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 disabled:text-slate-400"
            >
              {programTitleOptions.length === 0 ? (
                <option value="">
                  Belum ada Program Title untuk {programType} di Program Catalogue
                </option>
              ) : (
                programTitleOptions.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class
              </label>
              <input
                type="text"
                maxLength={60}
                list="assessment-class-options"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                placeholder="e.g. SHINE-A1"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              {classOptions.length > 0 && (
                <datalist id="assessment-class-options">
                  {classOptions.map((cls) => (
                    <option key={cls} value={cls} />
                  ))}
                </datalist>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as AssessmentStatus)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Draft">Draft</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Active">Active</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
            >
              Create Assessment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ConfirmDeleteAssessmentModal: React.FC<{
  assessment: AdminAssessmentItem | null;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ assessment, isDeleting = false, onClose, onConfirm }) => {
  useEffect(() => {
    if (!assessment) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [assessment, isDeleting, onClose]);

  if (!assessment) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!isDeleting) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-800">Delete Assessment</h3>
            <p className="text-xs text-slate-500 mt-1">
              Are you sure you want to permanently delete{' '}
              <strong className="text-slate-700">&ldquo;{assessment.title}&rdquo;</strong> (
              {assessment.program})? This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Assessment'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const BulkScheduleModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  draftCount?: number;
  onConfirm: (dateStr: string) => void;
}> = ({ isOpen, onClose, selectedCount, draftCount = 0, onConfirm }) => {
  const [targetDate, setTargetDate] = useState(getTodayIso);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveCount = selectedCount > 0 ? selectedCount : draftCount;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Bulk Schedule Assessments
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          {selectedCount > 0
            ? `Schedule ${selectedCount} selected assessment(s) for:`
            : draftCount > 0
              ? `Schedule ${draftCount} Draft assessment(s) for:`
              : 'No assessments are selected and there are currently 0 Draft assessments.'}
        </p>

        <input
          type="date"
          required
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold bg-white"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={effectiveCount === 0 || !targetDate}
            onClick={() => onConfirm(targetDate)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white cursor-pointer"
          >
            Schedule ({effectiveCount})
          </button>
        </div>
      </div>
    </div>
  );
};


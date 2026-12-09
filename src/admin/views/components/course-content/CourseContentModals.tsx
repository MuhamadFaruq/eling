import React, { useEffect, useState } from 'react';
import { Loader2, Pencil, PlusCircle, Trash2, UploadCloud, X } from 'lucide-react';
import {
  EditCourseInput,
  NewCourseInput,
  NewUploadInput,
} from '../../../controllers/useCourseContent';
import { AdminCourseItem } from '../../../models/courseContentModel';
import { DEFAULT_CATALOG_CATEGORIES } from '../../../../config/catalogDefaults';

interface CreateCourseModalProps {
  isOpen: boolean;
  isSuperadmin?: boolean;
  onClose: () => void;
  onCreate: (input: NewCourseInput) => Promise<{ ok: boolean; error?: string }> | void;
  programOptions: string[];
  categoryOptions?: string[];
}

export const CreateCourseModal: React.FC<CreateCourseModalProps> = ({
  isOpen,
  isSuperadmin = false,
  onClose,
  onCreate,
  programOptions,
  categoryOptions = DEFAULT_CATALOG_CATEGORIES.courseCategories.map((c) => c.label),
}) => {
  const [title, setTitle] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'SHINE Program'
  );
  const [category, setCategory] = useState(categoryOptions[0] || 'General English');
  const [description, setDescription] = useState('');
  const [unitsCount, setUnitsCount] = useState(10);
  const [status, setStatus] = useState<'Published' | 'Pending Approval' | 'Draft'>(
    isSuperadmin ? 'Published' : 'Pending Approval'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setStatus(isSuperadmin ? 'Published' : 'Pending Approval');
  }, [isOpen, isSuperadmin]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || submitting) {
      setErrorMsg('Course title must be at least 3 characters.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await onCreate({
        title: title.trim(),
        program,
        category,
        description:
          description.trim() ||
          'Structured learning module designed for English language fluency.',
        unitsCount,
        status,
      });
      if (result && !result.ok) {
        setErrorMsg(result.error || 'Failed to add course');
      } else {
        setTitle('');
        setDescription('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">Create New Course</h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close create course modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Course Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. IELTS Speaking Mastery"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                {programOptions
                  .filter((p) => p !== 'All Programs')
                  .map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of course learning objectives…"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Number of Units
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={unitsCount}
                onChange={(e) => setUnitsCount(Number(e.target.value) || 8)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'Published' | 'Pending Approval' | 'Draft')
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                {isSuperadmin && <option value="Published">Published (Live Immediately)</option>}
                <option value="Pending Approval">Pending Approval</option>
                <option value="Draft">Save as Draft</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 text-white cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Saving…' : 'Create Course'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const EditCourseModal: React.FC<{
  course: AdminCourseItem | null;
  programOptions: string[];
  categoryOptions: string[];
  onClose: () => void;
  onSave: (id: string, input: EditCourseInput) => Promise<{ ok: boolean; error?: string }>;
}> = ({ course, programOptions, categoryOptions, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [program, setProgram] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [unitsCount, setUnitsCount] = useState(10);
  const [status, setStatus] = useState<AdminCourseItem['status']>('Published');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (course) {
      setTitle(course.title);
      setProgram(course.program);
      setCategory(course.category);
      setDescription(course.description);
      setUnitsCount(Number(course.unitsCount || 8));
      setStatus(course.status);
      setErrorMsg(null);
    }
  }, [course]);

  useEffect(() => {
    if (!course) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [course, submitting, onClose]);

  if (!course) return null;

  const cleanPrograms = Array.from(
    new Set([...programOptions.filter((p) => p !== 'All Programs'), course.program].filter(Boolean))
  );
  const cleanCategories = Array.from(new Set([...categoryOptions, course.category].filter(Boolean)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || submitting) {
      setErrorMsg('Course title must be at least 3 characters.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await onSave(course.id, {
        title: title.trim(),
        program,
        category,
        description: description.trim(),
        unitsCount,
        status,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Failed to save course changes.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">Edit Course</h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close edit course modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Course Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {cleanPrograms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {cleanCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Units Count</label>
              <input
                type="number"
                min={1}
                max={50}
                value={unitsCount}
                onChange={(e) => setUnitsCount(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AdminCourseItem['status'])}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Published">Published</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ConfirmDeleteCourseModal: React.FC<{
  course: AdminCourseItem | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
}> = ({ course, onClose, onConfirm }) => {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!course) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [course, submitting, onClose]);

  if (!course) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-rose-200 shadow-2xl w-full max-w-md p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Delete Course Permanently?</h3>
              <p className="text-[11px] text-rose-600 font-semibold">This action cannot be undone</p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close delete course modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Are you sure you want to delete <strong>{course.title}</strong> ({course.program})?
          If you only want to hide it from students, choose <strong>Archive</strong> instead.
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                const ok = await onConfirm(course.id);
                if (ok) onClose();
              } finally {
                setSubmitting(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? 'Deleting…' : 'Delete Course'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface UploadMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (input: NewUploadInput) => Promise<void> | void;
}

export const UploadMaterialModal: React.FC<UploadMaterialModalProps> = ({
  isOpen,
  onClose,
  onUpload,
}) => {
  const [fileName, setFileName] = useState('');
  const [size, setSize] = useState('4.2 MB');
  const [fileType, setFileType] = useState<'video' | 'pdf' | 'excel'>('pdf');
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, uploading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim() || uploading) return;
    setUploading(true);
    try {
      await onUpload({ fileName: fileName.trim(), size, fileType, rawFile });
      setFileName('');
      setRawFile(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UploadCloud className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">Upload Learning Material</h3>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close upload material modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Select File (PDF, MP4, PPTX, XLSX)
            </label>
            <input
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setRawFile(f);
                setFileName(f.name);
                setSize(`${(f.size / (1024 * 1024)).toFixed(1)} MB`);
                if (f.type.startsWith('video/')) setFileType('video');
                else if (f.name.endsWith('.xlsx') || f.name.endsWith('.csv')) setFileType('excel');
                else setFileType('pdf');
              }}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">File Name *</label>
            <input
              type="text"
              required
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g. Unit-3-Speaking-Guide.pdf"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">File Type</label>
              <select
                value={fileType}
                onChange={(e) => setFileType(e.target.value as 'video' | 'pdf' | 'excel')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="pdf">PDF / Document</option>
                <option value="video">Video</option>
                <option value="excel">Spreadsheet</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Size</label>
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{uploading ? 'Uploading…' : 'Upload Material'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

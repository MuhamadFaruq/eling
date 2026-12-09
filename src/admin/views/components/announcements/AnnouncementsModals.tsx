import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  Pencil,
  FileText,
  Building2,
  Pin,
  Globe2,
  Eye,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MessageCircle,
  Layers,
} from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementStatus,
  AnnouncementTemplateItem,
} from '../../../models/announcementsModel';
import {
  AnnouncementCampusOption,
  AnnouncementClassOption,
  AnnouncementFormInput,
  PendingDeleteTarget,
  TeacherAssignedClassOption,
  toLocalIsoDate,
} from '../../../controllers/useAnnouncements';

interface AnnouncementFormModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  defaultStatus?: AnnouncementStatus;
  editingItem?: AnnouncementItem | null;
  templateDraft?: AnnouncementTemplateItem | null;
  portalRole?: 'admin' | 'superadmin' | 'teacher';
  campusOptions?: AnnouncementCampusOption[];
  programOptions?: string[];
  classOptions?: AnnouncementClassOption[];
  teacherAssignedClasses?: TeacherAssignedClassOption[];
  defaultInstitutionId?: number;
  onClose: () => void;
  onSubmit: (input: AnnouncementFormInput) => void;
}

export const AnnouncementFormModal: React.FC<AnnouncementFormModalProps> = ({
  isOpen,
  isSubmitting = false,
  defaultStatus = 'Published',
  editingItem = null,
  templateDraft = null,
  portalRole = 'admin',
  campusOptions = [],
  programOptions = [],
  classOptions = [],
  teacherAssignedClasses = [],
  defaultInstitutionId,
  onClose,
  onSubmit,
}) => {
  const isEditMode = Boolean(editingItem);
  const isTeacherMode = portalRole === 'teacher';
  const showCampusControls =
    portalRole === 'superadmin' && campusOptions.length > 0;

  const [targetCampusId, setTargetCampusId] = useState<number>(
    defaultInstitutionId ?? campusOptions[0]?.id ?? 1
  );
  const [broadcastAllCampuses, setBroadcastAllCampuses] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] =
    useState<AnnouncementAudience>('All Learners');
  const [category, setCategory] = useState<AnnouncementCategory>('Academic');
  const [publishDateIso, setPublishDateIso] = useState(() =>
    toLocalIsoDate(new Date())
  );
  const [publishTime, setPublishTime] = useState('09:00');
  const [status, setStatus] = useState<AnnouncementStatus>(defaultStatus);
  const [targetProgram, setTargetProgram] = useState('');
  const [targetClass, setTargetClass] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingItem) {
      setTargetCampusId(
        editingItem.institutionId ??
          defaultInstitutionId ??
          campusOptions[0]?.id ??
          1
      );
      setBroadcastAllCampuses(false);
      setTitle(editingItem.title);
      setContent(editingItem.preview);
      setAudience(editingItem.audiences[0] || 'All Users');
      setCategory(editingItem.category);
      setPublishDateIso(
        editingItem.publishDateIso || toLocalIsoDate(new Date())
      );
      setPublishTime(editingItem.publishTime || '09:00');
      setStatus(editingItem.status);
      setTargetProgram(editingItem.targetProgram || '');
      setTargetClass(editingItem.targetClass || '');
      setIsPinned(editingItem.isPinned);
    } else if (templateDraft) {
      setTargetCampusId(defaultInstitutionId ?? campusOptions[0]?.id ?? 1);
      setBroadcastAllCampuses(false);
      setTitle(templateDraft.title);
      setContent(templateDraft.preview);
      setAudience(templateDraft.audience);
      setCategory(templateDraft.category);
      setPublishDateIso(toLocalIsoDate(new Date()));
      setPublishTime('09:00');
      setStatus(defaultStatus);
      setTargetProgram('');
      setTargetClass(
        isTeacherMode ? teacherAssignedClasses[0]?.classCode || '' : ''
      );
      setIsPinned(Boolean(templateDraft.isPinned));
    } else {
      setTargetCampusId(defaultInstitutionId ?? campusOptions[0]?.id ?? 1);
      setBroadcastAllCampuses(false);
      setTitle('');
      setContent('');
      setAudience('All Learners');
      setCategory('Academic');
      setPublishDateIso(toLocalIsoDate(new Date()));
      setPublishTime('09:00');
      setStatus(defaultStatus);
      setTargetProgram('');
      setTargetClass(
        isTeacherMode ? teacherAssignedClasses[0]?.classCode || '' : ''
      );
      setIsPinned(false);
    }
  }, [
    isOpen,
    isTeacherMode,
    teacherAssignedClasses,
    editingItem,
    templateDraft,
    defaultStatus,
    defaultInstitutionId,
    campusOptions,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  const availablePrograms = useMemo(() => {
    const set = new Set(programOptions);
    if (targetProgram) set.add(targetProgram);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [programOptions, targetProgram]);

  const availableClasses = useMemo(() => {
    const filtered = classOptions.filter((c) => {
      if (
        showCampusControls &&
        !broadcastAllCampuses &&
        c.institutionId &&
        c.institutionId !== targetCampusId
      ) {
        return false;
      }
      if (
        targetProgram &&
        c.program &&
        c.program.toLowerCase() !== targetProgram.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
    const names = new Set(filtered.map((c) => c.name));
    if (targetClass) names.add(targetClass);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [
    classOptions,
    showCampusControls,
    broadcastAllCampuses,
    targetCampusId,
    targetProgram,
    targetClass,
  ]);

  if (!isOpen) return null;

  const showLearnerTargeting = audience !== 'All Tutors';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setFormError('Title must be at least 2 characters.');
      return;
    }
    if (!content.trim()) {
      setFormError('Message content is required.');
      return;
    }
    if (isTeacherMode && !targetClass.trim()) {
      setFormError('Please select one of your assigned classes.');
      return;
    }
    if (status === 'Scheduled' && !publishDateIso) {
      setFormError('Please pick a publish date for scheduled announcements.');
      return;
    }
    setFormError(null);
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      audience: isTeacherMode ? 'All Learners' : audience,
      category,
      publishDateIso,
      publishTime: publishTime || '09:00',
      status,
      targetProgram: isTeacherMode ? '' : showLearnerTargeting ? targetProgram : '',
      targetClass: isTeacherMode
        ? targetClass.trim()
        : showLearnerTargeting
          ? targetClass
          : '',
      isPinned,
      broadcastAllCampuses: !isTeacherMode && !isEditMode && broadcastAllCampuses,
      targetInstitutionId:
        showCampusControls && !broadcastAllCampuses
          ? targetCampusId
          : defaultInstitutionId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                isEditMode
                  ? 'bg-blue-50 text-blue-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {isEditMode ? (
                <Pencil className="w-4 h-4" />
              ) : (
                <PlusCircle className="w-4 h-4" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {isTeacherMode
                  ? isEditMode
                    ? 'Edit Class Broadcast'
                    : 'Broadcast to My Class'
                  : isEditMode
                    ? 'Edit Announcement'
                    : defaultStatus === 'Scheduled'
                      ? 'Schedule Broadcast'
                      : 'Create New Announcement'}
              </h3>
              {templateDraft && !isEditMode && (
                <p className="text-[10.5px] font-semibold text-blue-600 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Pre-filled from template — review before saving</span>
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-3.5 overflow-y-auto flex-1"
        >
          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          )}

          {/* Superadmin Campus Scope / Broadcast All Campuses */}
          {showCampusControls && (
            <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2.5">
              {!isEditMode && campusOptions.length > 1 && (
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Globe2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        Broadcast to All Campuses ({campusOptions.length})
                      </span>
                      <span className="text-[10.5px] text-slate-500">
                        Publishes a copy to every active institution simultaneously
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={broadcastAllCampuses}
                    onChange={(e) => setBroadcastAllCampuses(e.target.checked)}
                    className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>
              )}

              {!broadcastAllCampuses && (
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Target Campus</span>
                  </label>
                  {isEditMode ? (
                    <div className="px-3 py-2 rounded-xl bg-white border border-blue-100 text-xs font-bold text-slate-700">
                      {editingItem?.institutionName ||
                        campusOptions.find((c) => c.id === targetCampusId)
                          ?.name ||
                        `Campus #${targetCampusId}`}
                    </div>
                  ) : (
                    <select
                      value={String(targetCampusId)}
                      onChange={(e) => {
                        setTargetCampusId(Number(e.target.value));
                        setTargetClass('');
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-blue-200 bg-white text-slate-800"
                    >
                      {campusOptions.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Announcement Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={255}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Midterm Exam Schedule — All TOEFL Cohorts"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Message Content <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the complete announcement details, schedule, or instructions..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-y"
            />
          </div>

          {/* Teacher Locked Assigned Class Picker */}
          {isTeacherMode && (
            <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200/70 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-teal-900">
                <Layers className="w-3.5 h-3.5 text-teal-600" />
                <span>
                  Target Class (Assigned to You) <span className="text-rose-500">*</span>
                </span>
              </label>
              <select
                required
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-teal-200 bg-white text-slate-800 cursor-pointer"
              >
                {teacherAssignedClasses.length === 0 ? (
                  <option value="">No assigned classes found</option>
                ) : (
                  teacherAssignedClasses.map((cls) => (
                    <option key={cls.classCode} value={cls.classCode}>
                      {cls.classCode}
                      {cls.className && cls.className !== cls.classCode
                        ? ` — ${cls.className}`
                        : ''}
                      {cls.program ? ` (${cls.program})` : ''}
                    </option>
                  ))
                )}
              </select>
              <p className="text-[10.5px] text-teal-700 font-medium">
                Only learners enrolled in this class will receive this announcement.
              </p>
            </div>
          )}

          {/* Audience & Category */}
          <div className={`grid grid-cols-1 ${isTeacherMode ? '' : 'sm:grid-cols-2'} gap-3`}>
            {!isTeacherMode && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Audience
                </label>
                <select
                  value={audience}
                  onChange={(e) =>
                    setAudience(e.target.value as AnnouncementAudience)
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
                >
                  <option value="All Learners">All Learners</option>
                  <option value="All Tutors">All Tutors</option>
                  <option value="All Users">All Users (Learners &amp; Tutors)</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnnouncementCategory)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
              >
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Granular Learner Targeting (Program & Class) */}
          {!isTeacherMode && showLearnerTargeting && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Target Program <span className="text-slate-400 font-medium">(Optional)</span>
                </label>
                <select
                  value={targetProgram}
                  onChange={(e) => {
                    setTargetProgram(e.target.value);
                    setTargetClass('');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
                >
                  <option value="">All Programs</option>
                  {availablePrograms.map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Target Class <span className="text-slate-400 font-medium">(Optional)</span>
                </label>
                <select
                  value={targetClass}
                  onChange={(e) => setTargetClass(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
                >
                  <option value="">All Classes</option>
                  {availableClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Native Date, Time & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Publish Date
              </label>
              <input
                type="date"
                value={publishDateIso}
                onChange={(e) => setPublishDateIso(e.target.value)}
                required={status === 'Scheduled'}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Time
              </label>
              <input
                type="time"
                value={publishTime}
                onChange={(e) => setPublishTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as AnnouncementStatus)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
              >
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
                {isEditMode && <option value="Archived">Archived</option>}
              </select>
            </div>
          </div>

          {status === 'Scheduled' && (
            <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 font-medium">
              Scheduled broadcasts remain hidden from students &amp; tutors until the chosen date and time, then automatically go live.
            </p>
          )}

          {/* Pin / Important Toggle */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-amber-200/70 bg-amber-50/40 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Pin className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Pin as Important Notice
                </span>
                <span className="text-[10.5px] text-slate-500">
                  Keeps this announcement at the top &amp; highlights it in Student Spotlight
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="w-4 h-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
            />
          </label>

          {/* Actions Footer */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditMode
                  ? 'Save Changes'
                  : broadcastAllCampuses
                    ? `Broadcast to ${campusOptions.length} Campuses`
                    : status === 'Scheduled'
                      ? 'Schedule Broadcast'
                      : status === 'Draft'
                        ? 'Save Draft'
                        : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AnnouncementDetailModalProps {
  item: AnnouncementItem | null;
  readOnly?: boolean;
  onClose: () => void;
  onEdit?: (item: AnnouncementItem) => void;
  onCopyWhatsApp?: (item: AnnouncementItem) => void;
}

export const AnnouncementDetailModal: React.FC<AnnouncementDetailModalProps> = ({
  item,
  readOnly = false,
  onClose,
  onEdit,
  onCopyWhatsApp,
}) => {
  const [copiedWa, setCopiedWa] = useState(false);

  useEffect(() => {
    setCopiedWa(false);
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const handleCopyWa = () => {
    onCopyWhatsApp?.(item);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[10px] font-bold">
                {item.category}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-bold">
                {item.status}
              </span>
              {item.isPinned && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-extrabold">
                  <Pin className="w-2.5 h-2.5" />
                  <span>Pinned</span>
                </span>
              )}
              {item.institutionName && (
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold">
                  {item.institutionName}
                </span>
              )}
            </div>
            <h3 className="text-base font-extrabold text-slate-900 leading-snug">
              {item.title}
            </h3>
            <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500 font-medium">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                {item.publishDate}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                {item.publishTime}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-slate-400" />
                {item.audiences.join(', ')}
              </span>
              {!readOnly && (
                <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                  <Eye className="w-3 h-3 text-slate-400" />
                  {item.viewsCount} unique read(s)
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/60 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Target Scope Strip */}
        {(item.targetProgram || item.targetClass) && (
          <div className="px-5 py-2 bg-emerald-50/60 border-b border-emerald-100 text-[11px] font-semibold text-emerald-800 flex items-center gap-2 flex-wrap">
            <span>Targeted Scope:</span>
            {item.targetProgram && (
              <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 font-bold">
                Program: {item.targetProgram}
              </span>
            )}
            {item.targetClass && (
              <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 font-bold">
                Class: {item.targetClass}
              </span>
            )}
          </div>
        )}

        {/* Message Body */}
        <div className="p-5 overflow-y-auto flex-1">
          <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
            {item.preview}
          </p>
          <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
            Published by <span className="font-bold text-slate-600">{item.authorName}</span>
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
          <div>
            {readOnly && item.isRead && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Marked as read</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {onCopyWhatsApp && (
              <button
                type="button"
                onClick={handleCopyWa}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
              >
                {copiedWa ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Copied for WA!</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Copy for WhatsApp</span>
                  </>
                )}
              </button>
            )}
            {!readOnly && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DeleteConfirmModalProps {
  target: PendingDeleteTarget | null;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteAnnouncementConfirmModal: React.FC<
  DeleteConfirmModalProps
> = ({ target, isSubmitting = false, onCancel, onConfirm }) => {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [target, isSubmitting, onCancel]);

  if (!target) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !isSubmitting && onCancel()}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {target.mode === 'bulk'
                ? 'Delete Selected Announcements?'
                : 'Delete Announcement?'}
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <span className="font-bold text-slate-900">“{target.label}”</span>?
              This also removes its read receipts and cannot be undone.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AnnouncementTemplatesModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  templates: AnnouncementTemplateItem[];
  onUseTemplate: (tpl: AnnouncementTemplateItem) => void;
}> = ({ isOpen, onClose, templates, onUseTemplate }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Broadcast Templates
              </h3>
              <p className="text-[10.5px] text-slate-500">
                Select a template to customize before publishing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-0.5">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-3.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  {tpl.title}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold shrink-0">
                  {tpl.category}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {tpl.preview}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-semibold text-slate-400">
                  Audience: {tpl.audience}
                </span>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Customize &amp; Publish &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

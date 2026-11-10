import React, { useState } from 'react';
import { X, PlusCircle, FileText, Folder } from 'lucide-react';
import {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementStatus,
  AnnouncementTemplateItem,
} from '../../../models/announcementsModel';
import { NewAnnouncementInput } from '../../../controllers/useAnnouncements';

interface CreateAnnouncementModalProps {
  isOpen: boolean;
  defaultStatus?: AnnouncementStatus;
  onClose: () => void;
  onCreate: (input: NewAnnouncementInput) => void;
}

export const CreateAnnouncementModal: React.FC<
  CreateAnnouncementModalProps
> = ({ isOpen, defaultStatus = 'Published', onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [preview, setPreview] = useState('');
  const [audience, setAudience] =
    useState<AnnouncementAudience>('All Learners');
  const [category, setCategory] = useState<AnnouncementCategory>('Academic');
  const [publishDate, setPublishDate] = useState('Mar 17, 2025');
  const [publishTime, setPublishTime] = useState('09:00');
  const [status, setStatus] = useState<AnnouncementStatus>(defaultStatus);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title,
      preview: preview || 'New announcement published by Program Manager.',
      audience,
      category,
      publishDate,
      publishTime,
      status,
    });
    setTitle('');
    setPreview('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              {defaultStatus === 'Scheduled'
                ? 'Schedule Announcement'
                : 'Create New Announcement'}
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
              Announcement Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Speaking Practice Week Update"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Message Content
            </label>
            <textarea
              rows={3}
              value={preview}
              onChange={(e) => setPreview(e.target.value)}
              placeholder="Write your announcement message..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Audience
              </label>
              <select
                value={audience}
                onChange={(e) =>
                  setAudience(e.target.value as AnnouncementAudience)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="All Learners">All Learners</option>
                <option value="All Tutors">All Tutors</option>
                <option value="All Users">All Users</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnnouncementCategory)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Academic">Academic</option>
                <option value="System">System</option>
                <option value="Learning Content">Learning Content</option>
                <option value="Reminder">Reminder</option>
                <option value="General">General</option>
                <option value="Event">Event</option>
                <option value="Survey">Survey</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Date
              </label>
              <input
                type="text"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Time
              </label>
              <input
                type="text"
                value={publishTime}
                onChange={(e) => setPublishTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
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
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              Save Announcement
            </button>
          </div>
        </form>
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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Use Announcement Template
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

        <div className="space-y-2.5">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-3.5 rounded-xl border border-slate-100 hover:border-blue-200 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  {tpl.title}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold">
                  {tpl.category}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">{tpl.preview}</p>
              <button
                type="button"
                onClick={() => onUseTemplate(tpl)}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Publish from Template &rarr;
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ManageCategoriesModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const categories = [
    'Academic',
    'System',
    'Learning Content',
    'Reminder',
    'General',
    'Event',
    'Survey',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Folder className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Announcement Categories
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

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c}
              className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold"
            >
              {c}
            </span>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

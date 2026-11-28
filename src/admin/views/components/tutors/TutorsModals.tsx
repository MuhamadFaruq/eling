import React, { useState } from 'react';
import { X, PlusCircle, Megaphone, Users, Calendar } from 'lucide-react';
import { TutorItem, TutorStatus } from '../../../models/tutorsModel';
import { NewTutorInput } from '../../../controllers/useTutors';

interface AddTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: NewTutorInput) => void;
  programOptions: string[];
}

export const AddTutorModal: React.FC<AddTutorModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  programOptions,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [expertisePrimary, setExpertisePrimary] = useState('Speaking');
  const [expertiseSecondary, setExpertiseSecondary] = useState('IELTS');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'General English'
  );
  const [status, setStatus] = useState<TutorStatus>('Active');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAdd({
      name,
      email,
      expertisePrimary,
      expertiseSecondary,
      program,
      status,
    });
    setName('');
    setEmail('');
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
              Add New Tutor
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
              Full Name &amp; Title
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Raka Mahendra, M.A."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. raka.m@elingway.id"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Primary Expertise
              </label>
              <select
                value={expertisePrimary}
                onChange={(e) => setExpertisePrimary(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Speaking">Speaking</option>
                <option value="Writing">Writing</option>
                <option value="Listening">Listening</option>
                <option value="Grammar">Grammar</option>
                <option value="TOEFL ITP">TOEFL ITP</option>
                <option value="Business English">Business English</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Secondary Expertise
              </label>
              <select
                value={expertiseSecondary}
                onChange={(e) => setExpertiseSecondary(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="IELTS">IELTS</option>
                <option value="Academic English">Academic English</option>
                <option value="Conversation">Conversation</option>
                <option value="Test Preparation">Test Preparation</option>
                <option value="Pronunciation">Pronunciation</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Assigned Program
              </label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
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
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TutorStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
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
              Add Tutor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const SendAnnouncementModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSend: (title: string) => void;
}> = ({ isOpen, onClose, onSend }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSend(title.trim());
    setTitle('');
    setMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Send Announcement to Tutors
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

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Details for all active tutors..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              Broadcast
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AssignTutorClassModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tutors: TutorItem[];
  classes: { id: string; name: string; program: string; tutor: string }[];
  onAssign: (tutorId: string, classId: string) => void;
}> = ({ isOpen, onClose, tutors, classes, onAssign }) => {
  const [selectedTutorId, setSelectedTutorId] = useState(tutors[0]?.id ?? '');
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');

  React.useEffect(() => {
    if (isOpen) {
      if (!selectedTutorId && tutors[0]?.id) setSelectedTutorId(tutors[0].id);
      if (!selectedClassId && classes[0]?.id) setSelectedClassId(classes[0].id);
    }
  }, [isOpen, tutors, classes]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Assign Tutor to Class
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

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Select Tutor
            </label>
            <select
              value={selectedTutorId}
              onChange={(e) => setSelectedTutorId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {tutors.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Target Class (Live DB)
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {classes.length === 0 ? (
                <option value="">Belum ada kelas tersedia</option>
              ) : (
                [...classes]
                  .sort((a, b) => {
                    const aPend = !a.tutor || a.tutor.toLowerCase().includes('pending') ? 0 : 1;
                    const bPend = !b.tutor || b.tutor.toLowerCase().includes('pending') ? 0 : 1;
                    return aPend - bPend;
                  })
                  .map((c) => {
                    const isPending = !c.tutor || c.tutor.toLowerCase().includes('pending');
                    return (
                      <option key={c.id} value={c.id}>
                        {isPending ? '⚠️ [Menunggu Teacher] ' : ''}
                        {c.name} ({c.program}) — {isPending ? 'Belum ditentukan' : c.tutor}
                      </option>
                    );
                  })
              )}
            </select>
          </div>
        </div>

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
            disabled={!selectedTutorId || !selectedClassId}
            onClick={() => onAssign(selectedTutorId, selectedClassId)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white cursor-pointer"
          >
            Assign
          </button>
        </div>
      </div>
    </div>
  );
};

export const ManageAvailabilityModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tutors: TutorItem[];
}> = ({ isOpen, onClose, tutors }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Tutor Weekly Availability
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

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
          {tutors.map((t) => (
            <div
              key={t.id}
              className="py-2.5 flex items-center justify-between text-xs"
            >
              <span className="font-bold text-slate-800">{t.name}</span>
              <span className="text-[11px] font-medium text-slate-500">
                {t.availability}
              </span>
            </div>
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


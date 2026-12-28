import React, { useEffect, useState } from 'react';
import { X, MessageSquareText, PlusCircle } from 'lucide-react';
import {
  FeedbackRecordItem,
  FeedbackStatus,
} from '../../../models/masterFeedbackModel';
import { NewFeedbackInput } from '../../../controllers/useMasterFeedback';

interface ViewFeedbackModalProps {
  record: FeedbackRecordItem | null;
  onClose: () => void;
  onSave: (
    id: string,
    scoreNum: number,
    status: FeedbackStatus,
    comment: string
  ) => void;
}

export const ViewFeedbackModal: React.FC<ViewFeedbackModalProps> = ({
  record,
  onClose,
  onSave,
}) => {
  const [scoreNum, setScoreNum] = useState(80);
  const [status, setStatus] = useState<FeedbackStatus>('Feedback Given');
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (record) {
      setScoreNum(record.scoreNum || 85);
      setStatus(
        record.status === 'Pending' ? 'Feedback Given' : record.status
      );
      setComment(record.comment);
    }
  }, [record]);

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(record.id, scoreNum, status, comment);
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {record.learnerName} ({record.studentId})
              </h3>
              <p className="text-[10.5px] text-slate-400">
                {record.activityTitle} {record.activitySubtitle ?? ''} &bull;{' '}
                {record.program}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Score (0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={scoreNum}
                onChange={(e) => setScoreNum(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Feedback Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FeedbackStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Feedback Given">Feedback Given</option>
                <option value="Needs Follow Up">Needs Follow Up</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Actionable Feedback Comment
            </label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write structured, supportive feedback for the learner..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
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
              Save Feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface WriteFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: NewFeedbackInput) => void;
  programOptions: string[];
  initialComment?: string;
}

export const WriteFeedbackModal: React.FC<WriteFeedbackModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  programOptions,
  initialComment = '',
}) => {
  const [learnerName, setLearnerName] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'General English'
  );
  const [classCode, setClassCode] = useState('GE-A1');
  const [activityTitle, setActivityTitle] = useState('Writing Essay 2');
  const [scoreNum, setScoreNum] = useState(85);
  const [status, setStatus] = useState<FeedbackStatus>('Feedback Given');
  const [comment, setComment] = useState(initialComment);

  useEffect(() => {
    if (isOpen) {
      setComment(initialComment || '');
    }
  }, [isOpen, initialComment]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!learnerName.trim() || !activityTitle.trim()) return;
    onSubmit({
      learnerName,
      program,
      classCode,
      activityTitle,
      scoreNum,
      status,
      comment,
    });
    setLearnerName('');
    setComment('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Write New Feedback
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
              Learner Name
            </label>
            <input
              type="text"
              required
              value={learnerName}
              onChange={(e) => setLearnerName(e.target.value)}
              placeholder="e.g. Nadia Kusuma"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program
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
                Class
              </label>
              <input
                type="text"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Activity
              </label>
              <input
                type="text"
                required
                value={activityTitle}
                onChange={(e) => setActivityTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Score
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={scoreNum}
                onChange={(e) => setScoreNum(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Feedback Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as FeedbackStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Feedback Given">Feedback Given</option>
              <option value="Needs Follow Up">Needs Follow Up</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Comment
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write detailed feedback..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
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
              Submit Feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


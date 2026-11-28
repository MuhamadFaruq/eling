import React, { useEffect, useState } from 'react';
import { Send, Clock, CheckCircle2, XCircle, Plus, X } from 'lucide-react';
import { teacherApi } from '../../services/teacherApi';

interface ProposalItem {
  id: string;
  title: string;
  proposalType: 'Material' | 'Course Change' | 'Assessment';
  programCode: string;
  description: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewNote: string;
}

export const TeacherProposalSection: React.FC<{
  onNotify: (msg: string) => void;
}> = ({ onNotify }) => {
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [proposalType, setProposalType] = useState<'Material' | 'Course Change' | 'Assessment'>('Material');
  const [programCode, setProgramCode] = useState('SHINE');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    teacherApi
      .getProposals()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setProposals(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const res = await teacherApi.createProposal({
        title: title.trim(),
        proposalType,
        programCode,
        description: description.trim(),
      });
      if (res?.success) {
        onNotify('Proposal submitted to Superadmin for approval.');
        setTitle('');
        setDescription('');
        setIsOpen(false);
        load();
      }
    } catch {
      onNotify('Failed to submit proposal to Superadmin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Submit Material &amp; Course Proposals to Superadmin
            </h3>
            <p className="text-xs text-slate-500">
              Submit new materials, course updates, or assessment questions for Superadmin approval.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Submit Proposal</span>
        </button>
      </div>

      {proposals.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
          {proposals.slice(0, 5).map((p) => (
            <div key={p.id} className="p-3 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 truncate">{p.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    {p.programCode} · {p.proposalType}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">{p.description}</p>
                {p.reviewNote && (
                  <p className="text-[10.5px] text-indigo-600 mt-0.5">
                    Superadmin Note: {p.reviewNote}
                  </p>
                )}
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${
                  p.status === 'Approved'
                    ? 'bg-emerald-50 text-emerald-700'
                    : p.status === 'Rejected'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-amber-50 text-amber-700'
                }`}
              >
                {p.status === 'Approved' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : p.status === 'Rejected' ? (
                  <XCircle className="w-3 h-3" />
                ) : (
                  <Clock className="w-3 h-3" />
                )}
                {p.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-800">
                Submit Proposal to Superadmin
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Proposal Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Additional Unit 4 Speaking Video"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Proposal Type</label>
                  <select
                    value={proposalType}
                    onChange={(e) => setProposalType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Material">Material</option>
                    <option value="Course Change">Course Change</option>
                    <option value="Assessment">Assessment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
                  <select
                    value={programCode}
                    onChange={(e) => setProgramCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="SHINE">SHINE</option>
                    <option value="GLORY">GLORY</option>
                    <option value="TRIUMPH">TRIUMPH</option>
                    <option value="EXCLUSIVE">EXCLUSIVE</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Description / Rationale</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the proposed material or update in detail..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit to Superadmin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

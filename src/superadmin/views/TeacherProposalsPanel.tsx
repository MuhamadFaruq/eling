import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Inbox } from 'lucide-react';
import { superadminApi } from '../services/superadminApi';

interface TeacherProposal {
  id: string;
  title: string;
  proposalType: string;
  programCode: string;
  description: string;
  submittedByName: string;
  submittedByEmail: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewNote: string;
}

export const TeacherProposalsPanel: React.FC<{
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}> = ({ onNotify }) => {
  const [proposals, setProposals] = useState<TeacherProposal[]>([]);

  const load = () => {
    superadminApi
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

  if (proposals.length === 0) return null;

  const handleReview = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      const res = await superadminApi.reviewProposal(id, {
        status,
        reviewNote: status === 'Approved' ? 'Disetujui oleh Superadmin.' : 'Perlu revisi sebelum dipublikasikan.',
      });
      if (res?.success) {
        setProposals((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status } : p))
        );
        onNotify(`Usulan Teacher berhasil di-${status}.`, status === 'Approved' ? 'success' : 'info');
      }
    } catch {
      onNotify('Gagal memproses persetujuan usulan.', 'info');
    }
  };

  const pendingCount = proposals.filter((p) => p.status === 'Pending').length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Inbox className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-slate-800">
              Teacher Proposals (Approval Queue)
            </h3>
            <p className="text-[11px] text-slate-500">
              Pengajuan materi, perubahan kursus, atau soal dari Teacher yang menunggu ACC Superadmin.
            </p>
          </div>
        </div>
        {pendingCount > 0 && (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
            {pendingCount} Pending
          </span>
        )}
      </div>

      <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
        {proposals.slice(0, 6).map((p) => (
          <div
            key={p.id}
            className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-800">{p.title}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                  {p.programCode}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                  {p.proposalType}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                {p.description} — <span className="font-semibold text-slate-600">{p.submittedByName}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {p.status === 'Pending' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleReview(p.id, 'Approved')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(p.id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </>
              ) : (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                    p.status === 'Approved'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {p.status}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

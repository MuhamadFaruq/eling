import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Inbox, Shuffle, ListOrdered, X } from 'lucide-react';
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
  publishedSectionId?: string | null;
}

export const TeacherProposalsPanel: React.FC<{
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [proposals, setProposals] = useState<TeacherProposal[]>([]);
  const [selectedProposal, setSelectedProposal] = useState<TeacherProposal | null>(null);
  const [rejectTarget, setRejectTarget] = useState<TeacherProposal | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [questionOrderMode, setQuestionOrderMode] = useState<'acak' | 'urut'>('acak');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isSubmitting) return;
      if (rejectTarget) {
        setRejectTarget(null);
        setRejectNote('');
      } else if (selectedProposal) {
        setSelectedProposal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, rejectTarget, selectedProposal]);

  if (proposals.length === 0) return null;

  const handleReview = async (
    id: string,
    status: 'Approved' | 'Rejected',
    orderMode?: 'acak' | 'urut',
    customNote?: string,
  ) => {
    setIsSubmitting(true);
    try {
      const modeLabel = orderMode === 'acak' ? 'dengan urutan Acak (Shuffled)' : 'dengan urutan Tetap (Sequential)';
      const note =
        status === 'Approved'
          ? `Disetujui oleh Superadmin ${modeLabel}.`
          : (customNote?.trim() || 'Perlu revisi sebelum dipublikasikan.');
      const res = await superadminApi.reviewProposal(id, {
        status,
        reviewNote: note,
        shuffleQuestions: status === 'Approved' ? orderMode === 'acak' : undefined,
        navigationMode: status === 'Approved' ? (orderMode === 'urut' ? 'sequential' : 'flexible') : undefined,
      });
      if (res?.success) {
        const pubId = res.data?.publishedSectionId || null;
        setProposals((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status, reviewNote: note, publishedSectionId: pubId } : p))
        );
        onNotify(
          status === 'Approved'
            ? `Proposal guru disetujui ${modeLabel}${pubId ? ` & diterbitkan ke Exam Section #${pubId}` : ''}.`
            : 'Proposal guru ditolak dan dikembalikan untuk revisi.',
          status === 'Approved' ? 'success' : 'info'
        );
        setSelectedProposal(null);
        setRejectTarget(null);
        setRejectNote('');
      } else {
        onNotify(res?.message || 'Gagal memproses review proposal.', 'error');
      }
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memproses review proposal.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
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
              Material, course update, or question proposals from Teachers awaiting Superadmin approval.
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
                    onClick={() => {
                      setSelectedProposal(p);
                      setQuestionOrderMode('acak');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ACC &amp; Setujui</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(p);
                      setRejectNote('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak</span>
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
                  {p.publishedSectionId ? ` · Section #${p.publishedSectionId}` : ''}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ACC Question Proposal Modal */}
      {selectedProposal && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => {
            if (!isSubmitting) setSelectedProposal(null);
          }}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">
                    ACC Proposal Soal Guru
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {selectedProposal.submittedByName} ({selectedProposal.programCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProposal(null)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="font-bold text-slate-800">{selectedProposal.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{selectedProposal.description}</p>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-extrabold text-slate-800 block">
                Pilih Tata Urutan Soal saat Diterbitkan ke Siswa:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQuestionOrderMode('acak')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    questionOrderMode === 'acak'
                      ? 'border-purple-500 bg-purple-50/70 ring-2 ring-purple-300'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-purple-700 font-extrabold mb-1">
                    <Shuffle className="w-4 h-4" />
                    <span>Soal Acak</span>
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-tight">
                    Nomor soal diacak otomatis untuk tiap siswa.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setQuestionOrderMode('urut')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    questionOrderMode === 'urut'
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-300'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-indigo-700 font-extrabold mb-1">
                    <ListOrdered className="w-4 h-4" />
                    <span>Soal Urut</span>
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-tight">
                    Soal berurutan 1, 2, 3... sesuai naskah guru.
                  </p>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedProposal(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleReview(selectedProposal.id, 'Approved', questionOrderMode)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {questionOrderMode === 'acak' ? '✓ ACC Soal (Urutan Acak)' : '✓ ACC Soal (Urutan Tetap)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Reject Proposal Confirmation Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => {
            if (!isSubmitting) {
              setRejectTarget(null);
              setRejectNote('');
            }
          }}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <XCircle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-800">Tolak Proposal Guru</h4>
                  <p className="text-[11px] text-slate-500">
                    {rejectTarget.submittedByName} ({rejectTarget.programCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setRejectTarget(null);
                  setRejectNote('');
                }}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="font-bold text-slate-800">{rejectTarget.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{rejectTarget.description}</p>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 block">
                Catatan Revisi (opsional)
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Contoh: Mohon lengkapi kunci jawaban atau sesuaikan tingkat kesulitan dengan silabus..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
              />
              <p className="text-[10.5px] text-slate-400 text-right">{rejectNote.length}/300</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setRejectTarget(null);
                  setRejectNote('');
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleReview(rejectTarget.id, 'Rejected', undefined, rejectNote)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Memproses...' : 'Tolak Proposal'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

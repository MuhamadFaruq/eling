import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  MessageSquareHeart,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { uploadBinaryFile } from '../../../lib/apiClient';
import { studentApi } from '../../services/studentApi';

interface StudentSmfProfile {
  moelasScore: number;
  fuspoelScore: number;
  oselScore: number;
  overallScore: number;
  riskStatus: 'DO Warning' | 'Watchlist' | 'On Track' | 'Evaluating';
  reasons: string[];
  breakdown: {
    logbooksSubmitted: number;
    mandatoryFeedbackDone: boolean;
    liveProofsVerified: number;
    liveProofsPending: number;
  };
}

type ActiveModal = 'feedback' | 'logbook' | 'live-proof' | null;

export const StudentSmfActionCard: React.FC = () => {
  const [profile, setProfile] = useState<StudentSmfProfile | null>(null);
  const [mandatoryFeedbackRequired, setMandatoryFeedbackRequired] = useState(false);
  const [liveProofRequired, setLiveProofRequired] = useState(false);
  const [logbookRequired, setLogbookRequired] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [uploadedProof, setUploadedProof] = useState<{ id: number; name: string; url: string } | null>(null);
  const [banner, setBanner] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await studentApi.getSmfRequirements();
      if (res?.success && res.data) {
        setProfile(res.data.profile || null);
        setMandatoryFeedbackRequired(Boolean(res.data.mandatoryFeedbackRequired));
        setLiveProofRequired(Boolean(res.data.liveProofRequired));
        setLogbookRequired(Boolean(res.data.logbookRequired));
      }
    } catch {
      // Non-blocking on dashboard
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) setActiveModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, submitting]);

  const showNotice = (text: string, tone: 'success' | 'error') => {
    setBanner({ text, tone });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900">
              SMF Learning Checklist &amp; Standing
            </h3>
            {profile && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
                  profile.riskStatus === 'DO Warning'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : profile.riskStatus === 'Watchlist'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : profile.riskStatus === 'On Track'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {profile.riskStatus} · {profile.overallScore.toFixed(1)} / 5.0
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete mandatory feedback, learning logbook, and live class attendance proof to keep your SMF standing healthy.
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums text-slate-600 shrink-0">
            <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70">
              MOELAS {profile.moelasScore.toFixed(1)}
            </span>
            <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70">
              FUSPOEL {profile.fuspoelScore.toFixed(1)}
            </span>
            <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70">
              OSEL {profile.oselScore.toFixed(1)}
            </span>
          </div>
        )}
      </div>

      {banner && (
        <div
          className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 ${
            banner.tone === 'error'
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {banner.tone === 'error' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. Mandatory Feedback */}
        <div className="rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">Feedback Wajib</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {mandatoryFeedbackRequired ? 'Belum diisi (Wajib)' : 'Sudah diisi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('feedback')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
              mandatoryFeedbackRequired
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            {mandatoryFeedbackRequired ? 'Isi Sekarang' : 'Isi Lagi'}
          </button>
        </div>

        {/* 2. Learning Logbook */}
        <div className="rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">Logbook Belajar</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {logbookRequired
                  ? 'Belum ada catatan'
                  : `${profile?.breakdown.logbooksSubmitted ?? 0} catatan tersimpan`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('logbook')}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
          >
            + Logbook
          </button>
        </div>

        {/* 3. Live Class Attendance Proof */}
        <div className="rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">Bukti Kelas Live</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {liveProofRequired
                  ? 'Belum ada bukti hadir'
                  : `${profile?.breakdown.liveProofsVerified ?? 0} verified · ${profile?.breakdown.liveProofsPending ?? 0} pending`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('live-proof')}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
          >
            Kirim Bukti
          </button>
        </div>
      </div>

      {/* Modal: Mandatory Feedback */}
      {activeModal === 'feedback' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !submitting && setActiveModal(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting) return;
              const fd = new FormData(e.currentTarget);
              setSubmitting(true);
              try {
                await studentApi.submitSmfSurvey({
                  instrument: 'FUSPOEL',
                  scores: {
                    feedbackQuality: Number(fd.get('feedbackQuality') || 4),
                    usefulness: Number(fd.get('usefulness') || 4),
                    satisfaction: Number(fd.get('satisfaction') || 4),
                  },
                  reflectionNote: String(fd.get('reflectionNote') || '').trim(),
                });
                setActiveModal(null);
                showNotice('Feedback wajib berhasil disimpan!', 'success');
                await loadStatus();
              } catch (err: unknown) {
                showNotice(err instanceof Error ? err.message : 'Gagal menyimpan feedback.', 'error');
              } finally {
                setSubmitting(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">Feedback Wajib (FUSPOEL)</h4>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Kualitas (1–5)</span>
                <select name="feedbackQuality" defaultValue="4" className="w-full px-2 py-1.5 rounded-lg border border-slate-200">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Manfaat (1–5)</span>
                <select name="usefulness" defaultValue="4" className="w-full px-2 py-1.5 rounded-lg border border-slate-200">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Kepuasan (1–5)</span>
                <select name="satisfaction" defaultValue="4" className="w-full px-2 py-1.5 rounded-lg border border-slate-200">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Refleksi &amp; Masukan *</label>
              <textarea
                name="reflectionNote"
                required
                minLength={5}
                maxLength={1000}
                rows={3}
                placeholder="Bagaimana pengalaman belajar dan feedback dari tutor minggu ini?"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan…' : 'Simpan Feedback'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Logbook Belajar */}
      {activeModal === 'logbook' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !submitting && setActiveModal(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting) return;
              const fd = new FormData(e.currentTarget);
              setSubmitting(true);
              try {
                await studentApi.createLogbook({
                  sessionDate: String(fd.get('sessionDate') || todayIso),
                  topic: String(fd.get('topic') || '').trim(),
                  reflection: String(fd.get('reflection') || '').trim(),
                  durationMinutes: Number(fd.get('durationMinutes') || 30),
                });
                setActiveModal(null);
                showNotice('Catatan logbook belajar tersimpan!', 'success');
                await loadStatus();
              } catch (err: unknown) {
                showNotice(err instanceof Error ? err.message : 'Gagal menyimpan logbook.', 'error');
              } finally {
                setSubmitting(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">Tambah Logbook Belajar</h4>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Tanggal</span>
                <input
                  type="date"
                  name="sessionDate"
                  defaultValue={todayIso}
                  required
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Durasi (menit)</span>
                <input
                  type="number"
                  name="durationMinutes"
                  defaultValue={45}
                  min={5}
                  max={480}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Topik / Materi *</span>
              <input
                name="topic"
                required
                minLength={3}
                maxLength={200}
                placeholder="Contoh: Unit 2 Listening Practice & Grammar"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Ringkasan &amp; Refleksi *</span>
              <textarea
                name="reflection"
                required
                minLength={5}
                maxLength={2000}
                rows={3}
                placeholder="Apa yang dipelajari dan kendala yang dihadapi hari ini?"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan…' : 'Simpan Logbook'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Live Class Attendance Proof */}
      {activeModal === 'live-proof' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !submitting && setActiveModal(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting) return;
              const fd = new FormData(e.currentTarget);
              setSubmitting(true);
              try {
                const rawUrl = String(fd.get('proofUrl') || '').trim();
                await studentApi.createLiveClassProof({
                  classCode: String(fd.get('classCode') || '').trim(),
                  className: String(fd.get('className') || '').trim(),
                  sessionDate: String(fd.get('sessionDate') || todayIso),
                  proofType: 'upload',
                  fileId: uploadedProof?.id ?? null,
                  proofUrl: uploadedProof?.url || rawUrl || null,
                  note: String(fd.get('note') || '').trim(),
                });
                setUploadedProof(null);
                setActiveModal(null);
                showNotice('Bukti ikut kelas live berhasil dikirim untuk verifikasi!', 'success');
                await loadStatus();
              } catch (err: unknown) {
                showNotice(err instanceof Error ? err.message : 'Gagal mengirim bukti.', 'error');
              } finally {
                setSubmitting(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">Kirim Bukti Ikut Kelas Live</h4>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Kode Kelas *</span>
                <input
                  name="classCode"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Contoh: CLS-41"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Tanggal Sesi *</span>
                <input
                  type="date"
                  name="sessionDate"
                  defaultValue={todayIso}
                  required
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Nama Kelas / Sesi E-Talks</span>
              <input
                name="className"
                maxLength={180}
                placeholder="Contoh: Angkatan 2026 - B (Zoom Live)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 block">
                Upload Foto / Screenshot Kehadiran (PNG, JPG, WebP, PDF)
              </span>
              <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {uploadingProof
                    ? 'Mengunggah file…'
                    : uploadedProof
                      ? `Terunggah: ${uploadedProof.name}`
                      : 'Pilih file screenshot bukti hadir'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  disabled={uploadingProof || submitting}
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) {
                      showNotice('Ukuran file maksimal 5 MB.', 'error');
                      return;
                    }
                    setUploadingProof(true);
                    try {
                      const meta = await uploadBinaryFile(file, 'submissions');
                      setUploadedProof({
                        id: Number(meta.id),
                        name: meta.originalName || file.name,
                        url: `/api/files/${meta.id}/download`,
                      });
                    } catch (err: unknown) {
                      showNotice(err instanceof Error ? err.message : 'Gagal mengunggah bukti.', 'error');
                    } finally {
                      setUploadingProof(false);
                    }
                  }}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Atau Link Bukti (Opsional)</span>
              <input
                name="proofUrl"
                maxLength={400}
                placeholder="https://... (Drive / screenshot link)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Catatan Kehadiran</span>
              <textarea
                name="note"
                maxLength={400}
                rows={2}
                placeholder="Contoh: Hadir penuh 08:00 - 09:30 bersama tutor"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveModal(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Mengirim…' : 'Kirim Bukti'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

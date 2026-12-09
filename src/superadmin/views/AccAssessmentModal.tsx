import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Shuffle,
  ListOrdered,
  Sparkles,
  Layers,
  ShieldCheck,
  Compass,
  Check,
} from 'lucide-react';
import { AssessmentRecord } from '../models/superadminModel';

export interface AccAssessmentConfig {
  shuffleQuestions: boolean; // true = Acak, false = Urut
  shuffleOptions: boolean;
  navigationMode: 'sequential' | 'flexible';
  reviewNote?: string;
}

interface AccAssessmentModalProps {
  isOpen: boolean;
  records: AssessmentRecord[];
  onClose: () => void;
  onConfirm: (config: AccAssessmentConfig) => Promise<boolean> | boolean;
}

export const AccAssessmentModal: React.FC<AccAssessmentModalProps> = ({
  isOpen,
  records,
  onClose,
  onConfirm,
}) => {
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [navigationMode, setNavigationMode] = useState<'sequential' | 'flexible'>('flexible');
  const [reviewNote, setReviewNote] = useState<string>('Disetujui dan diterbitkan oleh Superadmin.');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || records.length === 0) return;
    const first = records[0]!;
    setShuffleQuestions(first.shuffleQuestions ?? true);
    setShuffleOptions(first.shuffleOptions ?? true);
    setNavigationMode(first.navigationMode ?? 'flexible');
    setReviewNote('Disetujui dan diterbitkan oleh Superadmin.');
  }, [isOpen, records]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || records.length === 0) return null;

  const isBulk = records.length > 1;
  const primaryRecord = records[0]!;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      const ok = await onConfirm({
        shuffleQuestions,
        shuffleOptions,
        navigationMode,
        reviewNote: reviewNote.trim() || undefined,
      });
      if (ok) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200/80 shadow-2xl w-full max-w-lg p-5 sm:p-6 space-y-5 animate-scale-in max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#111C4E]">
                {isBulk ? `ACC & Publikasi ${records.length} Paket Soal` : 'ACC & Publikasi Soal Assessment'}
              </h3>
              <p className="text-xs text-slate-500">
                Tentukan tata urutan (acak/urut) dan kebijakan pengerjaan sebelum diterbitkan ke mahasiswa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 overflow-y-auto flex-1 pr-1 text-xs">
          {/* Target Assessment Info Card */}
          <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wide">
                Target Assessment
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-200 text-purple-900">
                {isBulk ? `${records.length} Paket Dipilih` : primaryRecord.type}
              </span>
            </div>
            <h4 className="font-extrabold text-slate-900 text-sm line-clamp-2">
              {isBulk ? `${records.map((r) => r.title).slice(0, 2).join(', ')}${records.length > 2 ? ` (+${records.length - 2} lainnya)` : ''}` : primaryRecord.title}
            </h4>
            <div className="flex items-center gap-2 text-slate-500 text-[11px] pt-0.5">
              <span>Program: <strong className="text-slate-700">{primaryRecord.program}</strong></span>
              {!isBulk && primaryRecord.itemsCount && (
                <>
                  <span>•</span>
                  <span>Jumlah Soal: <strong className="text-slate-700">{primaryRecord.itemsCount} butir</strong></span>
                </>
              )}
            </div>
          </div>

          {/* Setting 1: Tata Urutan Soal (Acak vs Urut) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-purple-600" />
                <span>Pengaturan Tata Urutan Soal (Delivery Mode) *</span>
              </label>
              <span className="text-[10.5px] font-bold text-purple-600">
                {shuffleQuestions ? '🔀 Mode Acak Aktif' : '🔢 Mode Urut Aktif'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Option A: Acak Soal */}
              <button
                type="button"
                onClick={() => setShuffleQuestions(true)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative ${
                  shuffleQuestions
                    ? 'border-purple-500 bg-purple-50/80 ring-2 ring-purple-400/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                      <Shuffle className="w-4 h-4" />
                    </div>
                    {shuffleQuestions && (
                      <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="font-black text-slate-900 text-xs">Soal Acak (Randomized)</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Nomor soal diacak otomatis untuk setiap mahasiswa untuk mencegah kecurangan saat ujian.
                  </p>
                </div>
                <span className="mt-2 text-[10px] font-bold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-md inline-block self-start">
                  Rekomendasi Ujian / Kuis
                </span>
              </button>

              {/* Option B: Urut Sesuai Nomor */}
              <button
                type="button"
                onClick={() => setShuffleQuestions(false)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative ${
                  !shuffleQuestions
                    ? 'border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-400/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                      <ListOrdered className="w-4 h-4" />
                    </div>
                    {!shuffleQuestions && (
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="font-black text-slate-900 text-xs">Soal Urut (Sequential)</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Soal ditampilkan berurutan mulai nomor 1, 2, 3... sesuai struktur kurikulum master.
                  </p>
                </div>
                <span className="mt-2 text-[10px] font-bold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md inline-block self-start">
                  Struktur Kurikulum Tetap
                </span>
              </button>
            </div>
          </div>

          {/* Setting 2: Opsi Tambahan */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <h5 className="font-extrabold text-slate-800 text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>Opsi &amp; Kebijakan Pengerjaan Tambahan</span>
            </h5>

            {/* Shuffle Options Checkbox */}
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 accent-purple-600 mt-0.5"
              />
              <div>
                <span className="font-bold text-slate-800 block">
                  Acak Pilihan Ganda (Shuffle Options A/B/C/D)
                </span>
                <span className="text-[11px] text-slate-500">
                  Mengacak urutan abjad pilihan jawaban dalam setiap butir soal pilihan ganda.
                </span>
              </div>
            </label>

            {/* Navigation Mode */}
            <div className="space-y-1.5 pt-1 border-t border-slate-200/60">
              <label className="font-bold text-slate-700 block flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-slate-500" />
                <span>Mode Navigasi Pengerjaan:</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNavigationMode('flexible')}
                  className={`py-1.5 px-2.5 rounded-xl text-center text-xs font-bold border transition-all cursor-pointer ${
                    navigationMode === 'flexible'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Bebas Lompat Soal (Flexible)
                </button>
                <button
                  type="button"
                  onClick={() => setNavigationMode('sequential')}
                  className={`py-1.5 px-2.5 rounded-xl text-center text-xs font-bold border transition-all cursor-pointer ${
                    navigationMode === 'sequential'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Urut Bertahap (Sequential)
                </button>
              </div>
            </div>
          </div>

          {/* Setting 3: Review Note */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">
              Catatan Review / Persetujuan (Opsional):
            </label>
            <input
              type="text"
              maxLength={200}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Contoh: Telah direviu dan disetujui untuk ujian semester."
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white font-sans"
            />
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer shadow-md shadow-purple-200 hover:shadow-purple-300 transition-all disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'Menyimpan...'
                : shuffleQuestions
                  ? '✓ ACC Soal dengan Urutan Acak'
                  : '✓ ACC Soal dengan Urutan Tetap'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

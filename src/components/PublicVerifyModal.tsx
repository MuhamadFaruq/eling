import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, ShieldCheck, X } from 'lucide-react';

interface PublicVerifyModalProps {
  code: string;
  onClose: () => void;
}

export const PublicVerifyModal: React.FC<PublicVerifyModalProps> = ({ code, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/public/verify/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok || !json?.success) {
          setError(json?.message || 'Credential tidak ditemukan atau kode tidak valid.');
          setRecord(null);
        } else {
          setRecord(json.data);
        }
      })
      .catch(() => {
        if (active) setError('Gagal menghubungi server verifikasi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  const isIssued = record?.status === 'Issued';

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Official Credential Verification
              </h2>
              <p className="text-xs text-slate-500 font-mono">Code: {code}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Memverifikasi keaslian dokumen...</p>
        ) : error ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2.5 text-xs text-rose-800">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Verifikasi Gagal</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        ) : record ? (
          <div className="space-y-4">
            <div
              className={`rounded-xl p-3.5 border flex items-center gap-2.5 ${
                isIssued
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {isIssued ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0" />
              )}
              <div className="text-xs">
                <p className="font-bold">
                  {isIssued
                    ? 'VALID & TERVERIFIKASI RESMI'
                    : `DICABUT (REVOKED) — ${record.revokedReason || ''}`}
                </p>
                <p className="text-[11px] opacity-90">
                  No. Dokumen: <span className="font-mono font-semibold">{record.certificateNo}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <img
                src="/image/brand/logo-icon.png"
                alt="Elingway"
                className="h-8 w-auto object-contain"
              />
              <span className="text-slate-300 font-bold">×</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 text-right">
                  {record.institutionName}
                </span>
                <img
                  src={record.institutionLogoUrl || '/image/ush-logo.png'}
                  alt={record.institutionName}
                  className="h-9 w-9 object-contain rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-400">Nama Siswa</p>
                <p className="font-bold text-slate-900">{record.studentName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-400">Program</p>
                <p className="font-semibold text-slate-800">{record.program}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-400">Nilai Akhir</p>
                <p className="font-bold text-slate-900">
                  {record.overallScore}/100 ({record.gradeLetter}) · {record.cefrLevel}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-400">Tanggal Terbit</p>
                <p className="font-semibold text-slate-800">
                  {new Date(record.issuedAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, FileText, Printer, ShieldCheck, X } from 'lucide-react';

export interface OfficialDocPayload {
  documentType: 'certificate' | 'raport';
  certificateNo?: string;
  verificationCode?: string;
  status?: 'Issued' | 'Revoked' | 'Preview';
  issuedAt?: string;
  periodLabel?: string;
  student: {
    name: string;
    email: string;
    studentCode: string;
    program: string;
    className: string;
  };
  branding: {
    institutionName: string;
    institutionCode?: string;
    institutionLogoUrl: string;
    elingwayLogoUrl: string;
    primaryColor?: string;
    directorName: string;
    directorTitle: string;
    elingwaySignatoryName: string;
    elingwaySignatoryTitle: string;
  };
  academics: {
    numericScore100: number;
    gradeLetter: string;
    cefrLevel: string;
    toeflEstimate: number | null;
    skills6: {
      listening: number;
      reading: number;
      speaking: number;
      writing: number;
      vocabulary: number;
      grammar: number;
    };
    smf: {
      moelasScore: number;
      fuspoelScore: number;
      oselScore: number;
      overallScore: number;
      riskStatus: string;
      breakdown?: {
        attendancePct?: number;
        logbooksSubmitted?: number;
        meetElingCount?: number;
        etalksCount?: number;
        liveProofsVerified?: number;
      };
    };
    tutorNote?: string;
  };
}

interface OfficialDocumentPreviewModalProps {
  doc: OfficialDocPayload;
  onClose: () => void;
  onIssueOfficial?: () => void;
  issuing?: boolean;
  issueLabel?: string;
}

/** Deterministic crisp vector QR-style verification matrix */
const VerificationMatrixSvg: React.FC<{ code: string; size?: number }> = ({ code, size = 64 }) => {
  const grid = 11;
  const cells: { x: number; y: number }[] = [];
  let seed = 0;
  for (let i = 0; i < code.length; i++) {
    seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
  }
  const isFinder = (x: number, y: number) =>
    (x < 3 && y < 3) || (x >= grid - 3 && y < 3) || (x < 3 && y >= grid - 3);

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      if (isFinder(x, y)) {
        const lx = x < 3 ? x : x - (grid - 3);
        const ly = y < 3 ? y : y - (grid - 3);
        if (lx === 0 || lx === 2 || ly === 0 || ly === 2 || (lx === 1 && ly === 1)) {
          cells.push({ x, y });
        }
      } else {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        if ((seed & 3) === 0 || (seed & 3) === 1) {
          cells.push({ x, y });
        }
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="bg-white p-1 rounded border border-slate-200 shrink-0"
      aria-label={`Verification code ${code}`}
    >
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={0.92} height={0.92} fill="#0F172A" rx={0.12} />
      ))}
    </svg>
  );
};

export const OfficialDocumentPreviewModal: React.FC<OfficialDocumentPreviewModalProps> = ({
  doc,
  onClose,
  onIssueOfficial,
  issuing = false,
  issueLabel,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [elingwayLogoFailed, setElingwayLogoFailed] = useState(false);
  const [campusLogoFailed, setCampusLogoFailed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isCert = doc.documentType === 'certificate';
  const accent = doc.branding.primaryColor || '#1E3A8A';
  const issuedDateStr = doc.issuedAt
    ? new Date(doc.issuedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
  const verifyCode = doc.verificationCode || 'PREVIEW-ONLY';
  const certNo = doc.certificateNo || 'DRAFT-PREVIEW';
  const verifyUrl =
    typeof window !== 'undefined' && doc.verificationCode
      ? `${window.location.origin}/?verify=${encodeURIComponent(doc.verificationCode)}`
      : '';

  const handlePrintPdf = () => {
    const node = sheetRef.current;
    if (!node) return;
    const printWin = window.open('', '_blank', 'width=1100,height=800');
    if (!printWin) {
      window.print();
      return;
    }

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n');

    printWin.document.open();
    printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${isCert ? 'Official Certificate' : 'Academic Raport'} — ${doc.student.name}</title>
  ${styles}
  <style>
    @page {
      size: A4 ${isCert ? 'landscape' : 'portrait'};
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-shell {
      width: ${isCert ? '297mm' : '210mm'};
      min-height: ${isCert ? '210mm' : '297mm'};
      margin: 0 auto;
      box-sizing: border-box;
    }
  </style>
</head>
<body>
  <div class="print-shell">${node.outerHTML}</div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`);
    printWin.document.close();
  };

  const skillsList = [
    { label: 'Listening', value: doc.academics.skills6.listening },
    { label: 'Reading', value: doc.academics.skills6.reading },
    { label: 'Speaking', value: doc.academics.skills6.speaking },
    { label: 'Writing', value: doc.academics.skills6.writing },
    { label: 'Vocabulary', value: doc.academics.skills6.vocabulary },
    { label: 'Grammar', value: doc.academics.skills6.grammar },
  ];

  const campusInitials = doc.branding.institutionName
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-slate-100 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh]"
      >
        {/* Top Action Bar */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              {isCert ? <Award className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isCert ? 'Official Dual-Brand Certificate' : 'Official Academic Report (Raport)'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {doc.student.name} · {doc.branding.institutionName} ·{' '}
                <span className="font-mono font-semibold text-slate-700">{certNo}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {doc.status === 'Preview' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                Draft Preview
              </span>
            )}
            {doc.status === 'Issued' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Official Issued
              </span>
            )}
            {doc.status === 'Revoked' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold">
                Revoked
              </span>
            )}
            {doc.status === 'Preview' && onIssueOfficial && (
              <button
                type="button"
                disabled={issuing}
                onClick={onIssueOfficial}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {issuing ? 'Menerbitkan...' : issueLabel || 'Terbitkan Resmi Sekarang'}
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF (A4)
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Document Canvas */}
        <div className="p-4 sm:p-6 overflow-y-auto flex justify-center">
          <div
            ref={sheetRef}
            className={`bg-white shadow-lg border border-slate-200 text-slate-900 relative overflow-hidden ${
              isCert ? 'w-full max-w-[920px] p-8 sm:p-10' : 'w-full max-w-[780px] p-7 sm:p-9'
            }`}
          >
            {doc.status === 'Revoked' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <span className="text-6xl font-black uppercase tracking-widest text-rose-600/20 -rotate-12 border-4 border-rose-600/20 px-8 py-3 rounded-xl">
                  REVOKED
                </span>
              </div>
            )}
            {doc.status === 'Preview' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <span className="text-5xl font-black uppercase tracking-widest text-slate-900/10 -rotate-12 border-4 border-slate-900/10 px-6 py-2 rounded-xl">
                  DRAFT PREVIEW
                </span>
              </div>
            )}

            {isCert ? (
              /* ===================== A4 LANDSCAPE CERTIFICATE ===================== */
              <div
                className="border-2 rounded-xl p-6 sm:p-8 relative"
                style={{ borderColor: accent }}
              >
                <div className="border border-slate-300/90 rounded-lg p-6 sm:p-8 space-y-6">
                  {/* Dual Branding Header */}
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                      {!elingwayLogoFailed ? (
                        <img
                          src={doc.branding.elingwayLogoUrl || '/image/logo-1-new.png'}
                          alt="Elingway Logo"
                          onError={() => setElingwayLogoFailed(true)}
                          className="h-11 w-auto object-contain"
                        />
                      ) : (
                        <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-black text-sm tracking-wide">
                          ELINGWAY
                        </div>
                      )}
                      <div className="h-8 w-px bg-slate-200" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Digital English Village
                        </p>
                        <p className="text-xs font-bold text-slate-800">
                          ELINGWAY Academic Consortium
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          In Academic Partnership With
                        </p>
                        <p className="text-xs font-bold text-slate-800">
                          {doc.branding.institutionName}
                        </p>
                      </div>
                      {!campusLogoFailed && doc.branding.institutionLogoUrl ? (
                        <img
                          src={doc.branding.institutionLogoUrl}
                          alt={`${doc.branding.institutionName} Logo`}
                          onError={() => setCampusLogoFailed(true)}
                          className="h-12 w-12 object-contain rounded-lg border border-slate-200 bg-white p-1"
                        />
                      ) : (
                        <div
                          className="h-12 w-12 rounded-lg text-white font-black text-sm flex items-center justify-center"
                          style={{ backgroundColor: accent }}
                        >
                          {campusInitials || 'UNI'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Certificate Centerpiece */}
                  <div className="text-center space-y-3 py-2">
                    <p
                      className="text-[11px] font-extrabold uppercase tracking-[0.25em]"
                      style={{ color: accent }}
                    >
                      Certificate of Achievement
                    </p>
                    <p className="text-xs text-slate-500">This official credential is proudly awarded to</p>
                    <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight">
                      {doc.student.name}
                    </h1>
                    <p className="text-xs text-slate-500 font-mono">
                      Student ID: {doc.student.studentCode} · {doc.student.className}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed pt-1">
                      For successfully completing the{' '}
                      <strong className="text-slate-900">{doc.student.program}</strong> curriculum
                      under the Standardized Monitoring Framework (SMF) in collaboration with{' '}
                      <strong className="text-slate-900">{doc.branding.institutionName}</strong>.
                    </p>
                  </div>

                  {/* Score & Competency Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-center tabular-nums">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Final Score
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.numericScore100} / 100{' '}
                        <span className="text-sm font-bold text-emerald-700">
                          ({doc.academics.gradeLetter})
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        CEFR Proficiency
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.cefrLevel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        SMF Index
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.smf.overallScore.toFixed(1)} / 5.0
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {doc.academics.toeflEstimate ? 'Est. TOEFL ITP' : 'Academic Period'}
                      </p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.toeflEstimate
                          ? `${doc.academics.toeflEstimate}`
                          : doc.periodLabel || '2026/2027'}
                      </p>
                    </div>
                  </div>

                  {/* Dual Signatures & Verification QR */}
                  <div className="grid grid-cols-3 gap-4 items-end pt-4 border-t border-slate-200">
                    <div className="text-center">
                      <div className="h-12 flex items-end justify-center pb-1">
                        <span className="font-serif italic text-slate-700 text-base">
                          {doc.branding.elingwaySignatoryName}
                        </span>
                      </div>
                      <div className="border-t border-slate-300 pt-1.5">
                        <p className="text-xs font-bold text-slate-900">
                          {doc.branding.elingwaySignatoryName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {doc.branding.elingwaySignatoryTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5">
                      <VerificationMatrixSvg code={verifyCode} size={62} />
                      <p className="text-[9.5px] font-mono text-slate-600 font-semibold">
                        ID: {certNo}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        Verify Code: <span className="font-mono font-bold text-slate-600">{verifyCode}</span> · Issued {issuedDateStr}
                      </p>
                    </div>

                    <div className="text-center">
                      <div className="h-12 flex items-end justify-center pb-1">
                        <span className="font-serif italic text-slate-700 text-base">
                          {doc.branding.directorName}
                        </span>
                      </div>
                      <div className="border-t border-slate-300 pt-1.5">
                        <p className="text-xs font-bold text-slate-900">
                          {doc.branding.directorName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {doc.branding.directorTitle}, {doc.branding.institutionName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ===================== A4 PORTRAIT ACADEMIC RAPORT ===================== */
              <div className="space-y-6">
                {/* Dual Logo Letterhead */}
                <div
                  className="flex items-center justify-between gap-4 pb-4 border-b-2"
                  style={{ borderColor: accent }}
                >
                  <div className="flex items-center gap-3">
                    {!elingwayLogoFailed ? (
                      <img
                        src={doc.branding.elingwayLogoUrl || '/image/logo-1-new.png'}
                        alt="Elingway Logo"
                        onError={() => setElingwayLogoFailed(true)}
                        className="h-11 w-auto object-contain"
                      />
                    ) : (
                      <div className="px-2.5 py-1 rounded bg-slate-900 text-white font-black text-xs">
                        ELINGWAY
                      </div>
                    )}
                    <div className="h-9 w-px bg-slate-200" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Official Academic Progress Report
                      </p>
                      <h1 className="text-base font-extrabold text-slate-900">
                        {doc.branding.institutionName}
                      </h1>
                      <p className="text-[11px] text-slate-500">
                        Powered by ELINGWAY Digital English Village
                      </p>
                    </div>
                  </div>

                  {!campusLogoFailed && doc.branding.institutionLogoUrl ? (
                    <img
                      src={doc.branding.institutionLogoUrl}
                      alt={`${doc.branding.institutionName} Logo`}
                      onError={() => setCampusLogoFailed(true)}
                      className="h-13 w-13 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div
                      className="h-12 w-12 rounded-lg text-white font-black text-sm flex items-center justify-center shrink-0"
                      style={{ backgroundColor: accent }}
                    >
                      {campusInitials || 'UNI'}
                    </div>
                  )}
                </div>

                {/* Learner Identity Table */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl border border-slate-200/80 p-4 text-xs">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Learner Name</p>
                    <p className="font-bold text-slate-900 mt-0.5">{doc.student.name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Student Code</p>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5">{doc.student.studentCode}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Program Track</p>
                    <p className="font-bold text-slate-900 mt-0.5">{doc.student.program}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Class / Cohort</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{doc.student.className}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Academic Period</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{doc.periodLabel || '2026/2027'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Document No.</p>
                    <p className="font-mono font-semibold text-slate-800 mt-0.5">{certNo}</p>
                  </div>
                </div>

                {/* Overall Grade Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Overall Score</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">
                      {doc.academics.numericScore100}
                      <span className="text-xs font-semibold text-slate-400">/100</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">Grade &amp; CEFR</p>
                    <p className="text-xl font-black text-slate-900 mt-1">
                      {doc.academics.gradeLetter}{' '}
                      <span className="text-xs font-bold text-indigo-700">· {doc.academics.cefrLevel}</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">SMF Standing</p>
                    <p className="text-xl font-black text-slate-900 mt-1">
                      {doc.academics.smf.overallScore.toFixed(1)}/5.0
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">{doc.academics.smf.riskStatus}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      {doc.academics.toeflEstimate ? 'Est. TOEFL ITP' : 'Attendance'}
                    </p>
                    <p className="text-xl font-black text-slate-900 mt-1">
                      {doc.academics.toeflEstimate
                        ? doc.academics.toeflEstimate
                        : `${doc.academics.smf.breakdown?.attendancePct ?? 0}%`}
                    </p>
                  </div>
                </div>

                {/* 6-Skill Breakdown */}
                <div className="space-y-2.5">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    1. Six-Skill Language Competency Profile
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                    {skillsList.map((sk) => (
                      <div key={sk.label} className="rounded-lg border border-slate-200/80 p-3">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-slate-700">{sk.label}</span>
                          <span className="font-bold text-slate-900">{sk.value} / 100</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.min(100, sk.value)}%`, backgroundColor: accent }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SMF Pillar Breakdown */}
                <div className="space-y-2.5">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    2. Standardized Monitoring Framework (SMF) Evaluation
                  </h2>
                  <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">MOELAS (Asesmen)</p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.smf.moelasScore.toFixed(1)} / 5.0
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">FUSPOEL (Disiplin)</p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.smf.fuspoelScore.toFixed(1)} / 5.0
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Logbook {doc.academics.smf.breakdown?.logbooksSubmitted ?? 0}x
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">OSEL-OSE (Aktivitas)</p>
                      <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                        {doc.academics.smf.oselScore.toFixed(1)} / 5.0
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Meet Eling {doc.academics.smf.breakdown?.meetElingCount ?? 0}x · E-Talks{' '}
                        {doc.academics.smf.breakdown?.etalksCount ?? 0}x
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tutor Qualitative Evaluation */}
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    3. Academic Advisor &amp; Tutor Evaluation
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {doc.academics.tutorNote ||
                      'Learner has demonstrated consistent academic progress across the program.'}
                  </p>
                </div>

                {/* Dual Signature & QR Footer */}
                <div className="grid grid-cols-3 gap-4 items-end pt-4 border-t border-slate-200">
                  <div className="text-center">
                    <div className="h-11 flex items-end justify-center pb-1">
                      <span className="font-serif italic text-slate-700 text-sm">
                        {doc.branding.elingwaySignatoryName}
                      </span>
                    </div>
                    <div className="border-t border-slate-300 pt-1">
                      <p className="text-[11px] font-bold text-slate-900">
                        {doc.branding.elingwaySignatoryName}
                      </p>
                      <p className="text-[9.5px] text-slate-500">
                        {doc.branding.elingwaySignatoryTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center gap-1">
                    <VerificationMatrixSvg code={verifyCode} size={56} />
                    <p className="text-[9px] font-mono text-slate-600 font-semibold">
                      Verify: {verifyCode}
                    </p>
                    <p className="text-[9px] text-slate-400">Issued {issuedDateStr}</p>
                  </div>

                  <div className="text-center">
                    <div className="h-11 flex items-end justify-center pb-1">
                      <span className="font-serif italic text-slate-700 text-sm">
                        {doc.branding.directorName}
                      </span>
                    </div>
                    <div className="border-t border-slate-300 pt-1">
                      <p className="text-[11px] font-bold text-slate-900">
                        {doc.branding.directorName}
                      </p>
                      <p className="text-[9.5px] text-slate-500">
                        {doc.branding.directorTitle}
                      </p>
                    </div>
                  </div>
                </div>

                {verifyUrl && (
                  <p className="text-[9.5px] text-slate-400 text-center flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>Authenticity verifiable online at {verifyUrl}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

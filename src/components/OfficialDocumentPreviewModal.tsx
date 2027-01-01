import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, FileText, Printer, ShieldCheck, X } from 'lucide-react';
import QRCode from 'qrcode';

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

/** Real ISO/IEC 18004 scannable QR Code (renders as crisp DataURL image for both screen & A4 PDF print) */
const RealQrCode: React.FC<{ value: string; size?: number }> = ({ value, size = 72 }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'ELINGWAY-VERIFY', {
      width: size * 3,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F1C3F', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-white border border-[#C8B27A]/60 flex items-center justify-center text-[8px] font-mono text-slate-400 shrink-0"
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`Verification QR ${value}`}
      className="bg-white p-1 border border-[#C8B27A]/70 shrink-0 block"
      style={{ width: size, height: size }}
    />
  );
};

/** Classical gold corner ornament for formal academic certificates */
const CornerOrnament: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const posClass =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
        ? 'top-2.5 right-2.5 -scale-x-100'
        : position === 'bl'
          ? 'bottom-2.5 left-2.5 -scale-y-100'
          : 'bottom-2.5 right-2.5 -scale-x-100 -scale-y-100';
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className={`absolute pointer-events-none ${posClass}`}
    >
      <path d="M1 31V1H31" stroke="#B59449" strokeWidth="1.5" />
      <path d="M5 24V5H24" stroke="#0F1C3F" strokeWidth="0.9" strokeOpacity="0.6" />
      <rect x="3.5" y="3.5" width="3" height="3" fill="#B59449" />
    </svg>
  );
};

/** Formal embossed-style academic seal */
const OfficialAcademicSeal: React.FC<{ code?: string }> = ({ code = 'USH' }) => (
  <svg width="64" height="64" viewBox="0 0 80 80" fill="none" aria-hidden className="shrink-0">
    <circle cx="40" cy="40" r="36" stroke="#B59449" strokeWidth="1.8" strokeDasharray="3 2" />
    <circle cx="40" cy="40" r="31" fill="#FDF8EC" stroke="#B59449" strokeWidth="1.4" />
    <circle cx="40" cy="40" r="24" stroke="#0F1C3F" strokeWidth="0.9" strokeOpacity="0.65" />
    <text
      x="40"
      y="36"
      textAnchor="middle"
      fill="#0F1C3F"
      fontSize="8"
      fontWeight="800"
      fontFamily="Georgia, serif"
      letterSpacing="1.2"
    >
      OFFICIAL
    </text>
    <text
      x="40"
      y="47"
      textAnchor="middle"
      fill="#9A7830"
      fontSize="9.5"
      fontWeight="800"
      fontFamily="Georgia, serif"
      letterSpacing="1"
    >
      {code.slice(0, 5)}
    </text>
    <text
      x="40"
      y="56"
      textAnchor="middle"
      fill="#0F1C3F"
      fontSize="5.8"
      fontWeight="700"
      fontFamily="Georgia, serif"
      letterSpacing="0.8"
    >
      VERIFIED
    </text>
  </svg>
);

function sanitizeCampusLogoUrl(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean || clean.toLowerCase().includes('hero_laptop') || clean.toLowerCase().includes('hero-')) {
    return '/image/ush-logo.png';
  }
  return clean;
}

function formatCleanPeriod(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '2026/2027';
  return clean.replace(/^academic\s+period\s*/i, '').trim() || clean;
}

function skillBandLabel(score: number): string {
  if (score >= 85) return 'Distinction (A)';
  if (score >= 75) return 'Proficient (B)';
  if (score >= 65) return 'Satisfactory (C)';
  if (score >= 50) return 'Developing (D)';
  return 'Foundation';
}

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
      : `https://elingway.id/?verify=${encodeURIComponent(verifyCode)}`;
  const qrPayload = verifyUrl || verifyCode;
  const resolvedCampusLogo = sanitizeCampusLogoUrl(doc.branding.institutionLogoUrl);
  const cleanPeriodLabel = formatCleanPeriod(doc.periodLabel);
  const hasAssignedClass =
    Boolean(doc.student.className) &&
    doc.student.className.trim().toLowerCase() !== 'unassigned';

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
            className={`bg-white shadow-lg border border-slate-200 text-slate-900 relative overflow-hidden ${isCert ? 'w-full max-w-[920px] p-8 sm:p-10' : 'w-full max-w-[780px] p-7 sm:p-9'
              }`}
          >
            {doc.status === 'Revoked' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <span className="text-6xl font-black uppercase tracking-widest text-rose-600/20 -rotate-12 border-4 border-rose-600/20 px-8 py-3 rounded-xl">
                  REVOKED
                </span>
              </div>
            )}
            {doc.status !== 'Issued' && doc.status !== 'Revoked' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <span className="text-4xl sm:text-5xl font-serif font-bold uppercase tracking-[0.22em] text-slate-900/10 -rotate-12 border-2 border-slate-900/15 px-7 py-2.5">
                  DRAFT — PREVIEW ONLY
                </span>
              </div>
            )}

            {isCert ? (
              /* ===================== FORMAL A4 LANDSCAPE ACADEMIC CERTIFICATE ===================== */
              <div className="bg-[#FDFBF7] border-[3px] border-[#0F1C3F] p-2.5 sm:p-3 relative">
                <div className="border border-[#B59449] p-6 sm:p-9 relative space-y-6 bg-[#FDFBF7]">
                  <CornerOrnament position="tl" />
                  <CornerOrnament position="tr" />
                  <CornerOrnament position="bl" />
                  <CornerOrnament position="br" />

                  {/* Subtle Centered Crest Watermark */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.035]">
                    <img
                      src={doc.branding.elingwayLogoUrl || '/image/brand/logo-icon.png'}
                      alt=""
                      className="w-64 h-64 object-contain grayscale"
                    />
                  </div>

                  {/* Formal Dual-Institution Letterhead */}
                  <div className="relative z-10 flex items-center justify-between gap-4 pb-4 border-b border-[#D8C9A3]">
                    <div className="flex items-center gap-3">
                      {!elingwayLogoFailed ? (
                        <img
                          src={doc.branding.elingwayLogoUrl || '/image/brand/logo-icon.png'}
                          alt="Elingway Logo"
                          onError={() => setElingwayLogoFailed(true)}
                          className="h-11 w-auto object-contain"
                        />
                      ) : (
                        <div className="px-3 py-1.5 bg-[#0F1C3F] text-white font-serif font-bold text-sm tracking-widest">
                          ELINGWAY
                        </div>
                      )}
                      <div className="h-9 w-px bg-[#D8C9A3]" />
                      <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#8E702E]">
                          Digital English Village
                        </p>
                        <p className="text-xs font-serif font-bold text-[#0F1C3F]">
                          ELINGWAY Academic Consortium
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#8E702E]">
                          In Academic Partnership With
                        </p>
                        <p className="text-xs font-serif font-bold text-[#0F1C3F]">
                          {doc.branding.institutionName}
                        </p>
                      </div>
                      {!campusLogoFailed ? (
                        <img
                          src={resolvedCampusLogo}
                          alt={`${doc.branding.institutionName} Logo`}
                          onError={() => setCampusLogoFailed(true)}
                          className="h-12 w-12 object-contain bg-white border border-[#D8C9A3] p-1"
                        />
                      ) : (
                        <div className="h-12 w-12 bg-[#0F1C3F] text-[#E6D29E] font-serif font-bold text-sm flex items-center justify-center border border-[#B59449]">
                          {campusInitials || 'UNI'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Certificate Centerpiece */}
                  <div className="relative z-10 text-center space-y-2.5 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-[#8E702E]">
                      Official Academic Credential
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-serif font-bold uppercase tracking-[0.14em] text-[#0F1C3F]">
                      Certificate of Achievement
                    </h2>
                    <div className="flex items-center justify-center gap-3 pt-0.5">
                      <span className="h-px w-16 bg-[#C8B27A]" />
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#B59449]" />
                      <span className="h-px w-16 bg-[#C8B27A]" />
                    </div>

                    <p className="text-xs font-serif italic text-slate-600 pt-2">
                      This is to certify that
                    </p>
                    <h1 className="text-3xl sm:text-[40px] font-serif font-bold text-[#0F1C3F] tracking-tight leading-tight px-4 inline-block border-b border-[#C8B27A] pb-1.5">
                      {doc.student.name}
                    </h1>
                    <p className="text-[11px] text-slate-600 font-mono tracking-wide pt-0.5">
                      Student ID: {doc.student.studentCode}
                      {hasAssignedClass ? ` · Class ${doc.student.className}` : ''}
                    </p>
                    <p className="text-xs sm:text-[13px] font-serif text-slate-700 max-w-2xl mx-auto leading-relaxed pt-1">
                      has fulfilled the academic requirements of the{' '}
                      <strong className="text-[#0F1C3F] font-semibold">{doc.student.program}</strong>{' '}
                      curriculum evaluated under the Standardized Monitoring Framework (SMF) in
                      collaboration with{' '}
                      <strong className="text-[#0F1C3F] font-semibold">
                        {doc.branding.institutionName}
                      </strong>
                      .
                    </p>
                  </div>

                  {/* Formal Credential Summary Table (Hairline Academic Grid) */}
                  <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 border-y border-[#D8C9A3] bg-white/70 divide-y sm:divide-y-0 sm:divide-x divide-[#E6DCC2] py-3 text-center tabular-nums">
                    <div className="px-3 py-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#8E702E]">
                        Final Score
                      </p>
                      <p className="text-base sm:text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                        {doc.academics.numericScore100} / 100{' '}
                        <span className="text-sm font-semibold text-slate-600">
                          ({doc.academics.gradeLetter})
                        </span>
                      </p>
                    </div>
                    <div className="px-3 py-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#8E702E]">
                        CEFR Proficiency
                      </p>
                      <p className="text-base sm:text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                        {doc.academics.cefrLevel}
                      </p>
                    </div>
                    <div className="px-3 py-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#8E702E]">
                        SMF Index
                      </p>
                      <p className="text-base sm:text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                        {doc.academics.smf.overallScore.toFixed(1)} / 5.0
                      </p>
                    </div>
                    <div className="px-3 py-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#8E702E]">
                        {doc.academics.toeflEstimate ? 'Est. TOEFL ITP' : 'Academic Period'}
                      </p>
                      <p className="text-base sm:text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                        {doc.academics.toeflEstimate
                          ? `${doc.academics.toeflEstimate}`
                          : cleanPeriodLabel}
                      </p>
                    </div>
                  </div>

                  {/* Formal Signatories, Academic Seal & Real Scannable Verification QR */}
                  <div className="relative z-10 grid grid-cols-3 gap-5 items-end pt-3">
                    <div className="text-center px-2">
                      {/* Reserved space for wet or uploaded official signature */}
                      <div className="h-14" aria-hidden />
                      <div className="border-t border-[#0F1C3F]/50 pt-2">
                        <p className="text-xs font-serif font-bold text-[#0F1C3F]">
                          {doc.branding.elingwaySignatoryName}
                        </p>
                        <p className="text-[10px] text-slate-600 mt-0.5">
                          {doc.branding.elingwaySignatoryTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5">
                      <div className="flex items-center justify-center gap-2.5">
                        <OfficialAcademicSeal code={doc.branding.institutionCode || campusInitials} />
                        <RealQrCode value={qrPayload} size={66} />
                      </div>
                      <p className="text-[9.5px] font-mono text-[#0F1C3F] font-semibold">
                        No. {certNo}
                      </p>
                      <p className="text-[8.5px] text-slate-500">
                        Verify: <span className="font-mono font-bold text-slate-700">{verifyCode}</span> · Issued {issuedDateStr}
                      </p>
                    </div>

                    <div className="text-center px-2">
                      {/* Reserved space for wet or uploaded official signature */}
                      <div className="h-14" aria-hidden />
                      <div className="border-t border-[#0F1C3F]/50 pt-2">
                        <p className="text-xs font-serif font-bold text-[#0F1C3F]">
                          {doc.branding.directorName}
                        </p>
                        <p className="text-[10px] text-slate-600 mt-0.5">
                          {doc.branding.directorTitle}, {doc.branding.institutionName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ===================== FORMAL A4 PORTRAIT ACADEMIC RAPORT / TRANSCRIPT ===================== */
              <div className="bg-white border border-[#D8C9A3] p-6 sm:p-8 space-y-5 relative">
                {/* Formal Dual-Institution Letterhead */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-[#0F1C3F]">
                  <div className="flex items-center gap-3">
                    {!elingwayLogoFailed ? (
                      <img
                        src={doc.branding.elingwayLogoUrl || '/image/brand/logo-icon.png'}
                        alt="Elingway Logo"
                        onError={() => setElingwayLogoFailed(true)}
                        className="h-11 w-auto object-contain"
                      />
                    ) : (
                      <div className="px-2.5 py-1 bg-[#0F1C3F] text-white font-serif font-bold text-xs tracking-wider">
                        ELINGWAY
                      </div>
                    )}
                    <div className="h-10 w-px bg-[#D8C9A3]" />
                    <div>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#8E702E]">
                        Official Academic Progress Report
                      </p>
                      <h1 className="text-base sm:text-lg font-serif font-bold text-[#0F1C3F] leading-tight">
                        {doc.branding.institutionName}
                      </h1>
                      <p className="text-[10.5px] text-slate-500">
                        In Academic Partnership with ELINGWAY Digital English Village
                      </p>
                    </div>
                  </div>

                  {!campusLogoFailed ? (
                    <img
                      src={resolvedCampusLogo}
                      alt={`${doc.branding.institutionName} Logo`}
                      onError={() => setCampusLogoFailed(true)}
                      className="h-12 w-12 object-contain border border-[#D8C9A3] bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="h-12 w-12 bg-[#0F1C3F] text-[#E6D29E] font-serif font-bold text-sm flex items-center justify-center border border-[#B59449] shrink-0">
                      {campusInitials || 'UNI'}
                    </div>
                  )}
                </div>

                {/* Learner Identity Grid (Formal Bordered Metadata Table) */}
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="w-[18%] bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Learner Name
                      </td>
                      <td className="w-[32%] px-3 py-2 font-serif font-bold text-[#0F1C3F] border-r border-slate-200">
                        {doc.student.name}
                      </td>
                      <td className="w-[18%] bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Document No.
                      </td>
                      <td className="w-[32%] px-3 py-2 font-mono font-semibold text-slate-800">
                        {certNo}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Student ID
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-slate-800 border-r border-slate-200">
                        {doc.student.studentCode}
                      </td>
                      <td className="bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Academic Period
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {cleanPeriodLabel}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Program Track
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#0F1C3F] border-r border-slate-200">
                        {doc.student.program}
                      </td>
                      <td className="bg-[#F8F6F0] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                        Class / Cohort
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {hasAssignedClass ? doc.student.className : '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Executive Standing Strip */}
                <div className="grid grid-cols-4 border-y border-[#D8C9A3] bg-[#FDFBF7] divide-x divide-[#E6DCC2] py-2.5 text-center tabular-nums">
                  <div className="px-2">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8E702E]">
                      Overall Score
                    </p>
                    <p className="text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                      {doc.academics.numericScore100}
                      <span className="text-xs font-normal text-slate-500"> / 100</span>
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8E702E]">
                      Grade &amp; CEFR
                    </p>
                    <p className="text-base font-serif font-bold text-[#0F1C3F] mt-0.5">
                      {doc.academics.gradeLetter}{' '}
                      <span className="text-xs font-sans font-semibold text-slate-600">
                        · {doc.academics.cefrLevel}
                      </span>
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8E702E]">
                      SMF Standing
                    </p>
                    <p className="text-base font-serif font-bold text-[#0F1C3F] mt-0.5">
                      {doc.academics.smf.overallScore.toFixed(1)} / 5.0
                    </p>
                    <p className="text-[9.5px] font-semibold text-slate-500">
                      {doc.academics.smf.riskStatus}
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8E702E]">
                      {doc.academics.toeflEstimate ? 'Est. TOEFL ITP' : 'Attendance'}
                    </p>
                    <p className="text-lg font-serif font-bold text-[#0F1C3F] mt-0.5">
                      {doc.academics.toeflEstimate
                        ? doc.academics.toeflEstimate
                        : `${doc.academics.smf.breakdown?.attendancePct ?? 0}%`}
                    </p>
                  </div>
                </div>

                {/* Section 1: Formal Six-Skill Transcript Table */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F1C3F] border-b border-slate-300 pb-1">
                    I. Six-Skill Language Competency Profile
                  </h2>
                  <table className="w-full border-collapse border border-slate-300 text-xs tabular-nums">
                    <thead>
                      <tr className="bg-[#0F1C3F] text-white text-[10px] uppercase tracking-wider">
                        <th className="text-left px-3 py-2 font-bold border-r border-white/15">
                          Skill Competency
                        </th>
                        <th className="text-center px-3 py-2 font-bold w-24 border-r border-white/15">
                          Score
                        </th>
                        <th className="text-left px-3 py-2 font-bold w-36 border-r border-white/15">
                          Performance Band
                        </th>
                        <th className="text-left px-3 py-2 font-bold w-36">
                          Mastery Bar
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {skillsList.map((sk, idx) => (
                        <tr
                          key={sk.label}
                          className={`border-b border-slate-200 ${idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}`}
                        >
                          <td className="px-3 py-2 font-semibold text-slate-800 border-r border-slate-200">
                            {sk.label}
                          </td>
                          <td className="px-3 py-2 text-center font-mono font-bold text-[#0F1C3F] border-r border-slate-200">
                            {sk.value} / 100
                          </td>
                          <td className="px-3 py-2 text-[11px] font-medium text-slate-700 border-r border-slate-200">
                            {skillBandLabel(sk.value)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="h-2 bg-slate-200/80 overflow-hidden">
                              <div
                                className="h-full bg-[#0F1C3F]"
                                style={{ width: `${Math.min(100, sk.value)}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Section 2: Formal SMF Evaluation Table */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F1C3F] border-b border-slate-300 pb-1">
                    II. Standardized Monitoring Framework (SMF) Evaluation
                  </h2>
                  <table className="w-full border-collapse border border-slate-300 text-xs tabular-nums">
                    <thead>
                      <tr className="bg-[#F8F6F0] text-[#0F1C3F] text-[10px] uppercase tracking-wider border-b border-slate-300">
                        <th className="text-left px-3 py-2 font-bold border-r border-slate-200">
                          SMF Pillar
                        </th>
                        <th className="text-center px-3 py-2 font-bold w-28 border-r border-slate-200">
                          Index (0–5.0)
                        </th>
                        <th className="text-left px-3 py-2 font-bold">
                          Recorded Academic Evidence
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-200">
                        <td className="px-3 py-2 font-semibold text-slate-800 border-r border-slate-200">
                          MOELAS — Assessment Performance
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-bold text-[#0F1C3F] border-r border-slate-200">
                          {doc.academics.smf.moelasScore.toFixed(1)} / 5.0
                        </td>
                        <td className="px-3 py-2 text-[11px] text-slate-600">
                          Quizzes, Adaptive CAT exams, and graded assignments
                        </td>
                      </tr>
                      <tr className="border-b border-slate-200 bg-slate-50/70">
                        <td className="px-3 py-2 font-semibold text-slate-800 border-r border-slate-200">
                          FUSPOEL — Discipline &amp; Feedback
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-bold text-[#0F1C3F] border-r border-slate-200">
                          {doc.academics.smf.fuspoelScore.toFixed(1)} / 5.0
                        </td>
                        <td className="px-3 py-2 text-[11px] text-slate-600">
                          Learning Logbook entries: {doc.academics.smf.breakdown?.logbooksSubmitted ?? 0}x · Attendance: {doc.academics.smf.breakdown?.attendancePct ?? 0}%
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-semibold text-slate-800 border-r border-slate-200">
                          OSEL–OSE — Self-Regulation &amp; Engagement
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-bold text-[#0F1C3F] border-r border-slate-200">
                          {doc.academics.smf.oselScore.toFixed(1)} / 5.0
                        </td>
                        <td className="px-3 py-2 text-[11px] text-slate-600">
                          Meet Eling AI practice: {doc.academics.smf.breakdown?.meetElingCount ?? 0}x · Student E-Talks: {doc.academics.smf.breakdown?.etalksCount ?? 0}x
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section 3: Formal Qualitative Advisor Remark */}
                <div className="space-y-1.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0F1C3F] border-b border-slate-300 pb-1">
                    III. Academic Advisor &amp; Tutor Remarks
                  </h2>
                  <div className="border border-slate-200 bg-[#FDFBF7] px-3.5 py-2.5">
                    <p className="text-xs font-serif text-slate-700 leading-relaxed">
                      {doc.academics.tutorNote ||
                        'The learner has participated in the curriculum and continues to develop core English competencies under institutional supervision.'}
                    </p>
                  </div>
                </div>

                {/* Formal Dual Signature, Official Seal & Scannable QR Footer */}
                <div className="grid grid-cols-3 gap-4 items-end pt-4 border-t border-[#D8C9A3]">
                  <div className="text-center px-2">
                    <div className="h-12" aria-hidden />
                    <div className="border-t border-[#0F1C3F]/50 pt-1.5">
                      <p className="text-[11px] font-serif font-bold text-[#0F1C3F]">
                        {doc.branding.elingwaySignatoryName}
                      </p>
                      <p className="text-[9.5px] text-slate-600">
                        {doc.branding.elingwaySignatoryTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center gap-1">
                    <div className="flex items-center justify-center gap-2">
                      <OfficialAcademicSeal code={doc.branding.institutionCode || campusInitials} />
                      <RealQrCode value={qrPayload} size={58} />
                    </div>
                    <p className="text-[9px] font-mono text-[#0F1C3F] font-semibold">
                      Verify: {verifyCode}
                    </p>
                    <p className="text-[8.5px] text-slate-500">Issued {issuedDateStr}</p>
                  </div>

                  <div className="text-center px-2">
                    <div className="h-12" aria-hidden />
                    <div className="border-t border-[#0F1C3F]/50 pt-1.5">
                      <p className="text-[11px] font-serif font-bold text-[#0F1C3F]">
                        {doc.branding.directorName}
                      </p>
                      <p className="text-[9.5px] text-slate-600">
                        {doc.branding.directorTitle}
                      </p>
                    </div>
                  </div>
                </div>

                {verifyUrl && (
                  <p className="text-[9px] text-slate-500 text-center flex items-center justify-center gap-1 pt-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-700" />
                    <span>Official digital verification available at {verifyUrl}</span>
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

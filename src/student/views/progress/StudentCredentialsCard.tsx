import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Eye, FileText, Lock, ShieldCheck } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import {
  OfficialDocPayload,
  OfficialDocumentPreviewModal,
} from '../../../components/OfficialDocumentPreviewModal';

export const StudentCredentialsCard: React.FC = () => {
  const [report, setReport] = useState<any>(null);
  const [issued, setIssued] = useState<any[]>([]);
  const [busy, setBusy] = useState<'raport' | 'certificate' | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<OfficialDocPayload | null>(null);

  const loadCredentials = useCallback(async () => {
    try {
      const res = await studentApi.getCredentials();
      if (res?.success && res.data) {
        setReport(res.data.report || null);
        setIssued(Array.isArray(res.data.issued) ? res.data.issued : []);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void loadCredentials();
  }, [loadCredentials]);

  if (!report) return null;

  const openDoc = (documentType: 'certificate' | 'raport', existing?: any) => {
    if (existing?.snapshot?.student) {
      setPreviewDoc({
        documentType,
        certificateNo: existing.certificateNo,
        verificationCode: existing.verificationCode,
        status: existing.status,
        issuedAt: existing.issuedAt,
        periodLabel: existing.periodLabel,
        student: existing.snapshot.student,
        branding: existing.snapshot.branding || report.branding,
        academics: existing.snapshot.academics,
      });
      return;
    }
    setPreviewDoc({
      documentType,
      status: 'Preview',
      periodLabel: `Academic Period ${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
      student: {
        name: report.studentName,
        email: report.studentEmail,
        studentCode: report.studentCode,
        program: report.program,
        className: report.className,
      },
      branding: report.branding,
      academics: {
        numericScore100: report.numericScore100,
        gradeLetter: report.gradeLetter,
        cefrLevel: report.cefrLevel,
        toeflEstimate: report.toeflEstimate,
        skills6: report.skills6,
        smf: report.smf,
        tutorNote: report.tutorNote,
      },
    });
  };

  const handleGenerate = async (documentType: 'certificate' | 'raport') => {
    setBusy(documentType);
    setNotice(null);
    try {
      const res = await studentApi.selfIssueCredential({ documentType });
      await loadCredentials();
      if (res?.data) {
        openDoc(documentType, res.data);
      }
      setNotice({
        text: `Official ${documentType === 'certificate' ? 'Certificate' : 'Report'} generated successfully.`,
        tone: 'success',
      });
    } catch (err: unknown) {
      setNotice({
        text: err instanceof Error ? err.message : 'Failed to generate official document.',
        tone: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const latestCert = issued.find((i) => i.documentType === 'certificate' && i.status === 'Issued');
  const latestRaport = issued.find((i) => i.documentType === 'raport' && i.status === 'Issued');
  const eligible = Boolean(report.eligibility?.eligible);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 shrink-0">
            <img
              src={report.branding?.elingwayLogoUrl || '/image/brand/logo-icon.png'}
              alt="Elingway"
              className="h-6 w-auto object-contain"
            />
            <span className="text-slate-300 text-xs font-bold">×</span>
            <img
              src={
                report.branding?.institutionLogoUrl &&
                !report.branding.institutionLogoUrl.includes('hero_laptop')
                  ? report.branding.institutionLogoUrl
                  : '/image/ush-logo.png'
              }
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/image/ush-logo.png';
              }}
              alt={report.branding?.institutionName || 'Campus'}
              className="h-6 w-6 object-contain"
            />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Official Academic Report &amp; Certificate
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Official document co-branded by ELINGWAY × {report.branding?.institutionName} with an authenticity verification code.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openDoc('raport', latestRaport)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            {latestRaport ? 'Open Official Report' : 'Preview Report'}
          </button>

          <button
            type="button"
            onClick={() => openDoc('certificate', latestCert)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {latestCert ? 'Open Official Certificate' : 'Preview Certificate'}
          </button>

          {!latestCert && (
            <button
              type="button"
              disabled={busy === 'certificate' || !eligible}
              onClick={() => void handleGenerate('certificate')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                eligible
                  ? 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {eligible ? (
                <Award className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              {busy === 'certificate'
                ? 'Generating...'
                : eligible
                  ? 'Generate Official Certificate'
                  : 'Certificate Locked'}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl px-3 py-2 text-xs font-medium border ${
            notice.tone === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Eligibility Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(report.eligibility?.checks || []).map((chk: any) => (
          <div
            key={chk.key}
            className={`rounded-xl p-3 border text-xs ${
              chk.passed
                ? 'bg-emerald-50/50 border-emerald-200/70'
                : 'bg-amber-50/50 border-amber-200/80'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
              {chk.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span className="truncate">{chk.label}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{chk.detail}</p>
          </div>
        ))}
      </div>

      {previewDoc && (
        <OfficialDocumentPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          issuing={busy === previewDoc.documentType}
          issueLabel={
            previewDoc.documentType === 'raport'
              ? 'Generate Official Report'
              : 'Generate Official Certificate'
          }
          onIssueOfficial={
            previewDoc.status === 'Preview' &&
            (previewDoc.documentType === 'raport' || eligible)
              ? () => void handleGenerate(previewDoc.documentType)
              : undefined
          }
        />
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  RefreshCw,
  ShieldAlert,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { TransferProofPreviewModal } from '../../../../components/TransferProofPreviewModal';
import { adminApi } from '../../../services/adminApi';

interface EarlyWarningItem {
  learnerId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  program: string;
  className: string;
  moelasScore: number;
  fuspoelScore: number;
  oselScore: number;
  overallScore: number;
  riskStatus: 'DO Warning' | 'Watchlist' | 'On Track' | 'Evaluating';
  reasons: string[];
  breakdown: {
    assessmentAvg100: number;
    assessmentCount: number;
    attendancePct: number;
    attendanceTotal: number;
    tasksSubmitted: number;
    logbooksSubmitted: number;
    mandatoryFeedbackDone: boolean;
    meetElingCount: number;
    etalksCount?: number;
    liveProofsVerified: number;
    liveProofsPending: number;
  };
}

interface EarlyWarningSummary {
  totalLearners: number;
  doWarning: number;
  watchlist: number;
  onTrack: number;
  evaluating: number;
  pendingLiveProofs: number;
}

interface LiveProofRecord {
  id: number;
  studentEmail: string;
  studentName: string;
  classCode: string;
  className: string;
  sessionDate: string;
  proofType: 'auto_join' | 'upload';
  fileId?: number | null;
  proofUrl?: string | null;
  note?: string | null;
  status: 'Pending' | 'Verified' | 'Rejected';
}

interface SmfEarlyWarningPanelProps {
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  onCreateIntervention?: (title: string, targetGroup: string, phase: string) => void;
}

const RISK_BADGE: Record<EarlyWarningItem['riskStatus'], string> = {
  'DO Warning': 'bg-rose-50 text-rose-700 border border-rose-200',
  Watchlist: 'bg-amber-50 text-amber-800 border border-amber-200',
  'On Track': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Evaluating: 'bg-slate-100 text-slate-600 border border-slate-200',
};

export const SmfEarlyWarningPanel: React.FC<SmfEarlyWarningPanelProps> = ({
  onNotify,
  onCreateIntervention,
}) => {
  const [summary, setSummary] = useState<EarlyWarningSummary>({
    totalLearners: 0,
    doWarning: 0,
    watchlist: 0,
    onTrack: 0,
    evaluating: 0,
    pendingLiveProofs: 0,
  });
  const [items, setItems] = useState<EarlyWarningItem[]>([]);
  const [proofs, setProofs] = useState<LiveProofRecord[]>([]);
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<EarlyWarningItem | null>(null);
  const [previewProof, setPreviewProof] = useState<{
    fileId: string;
    title: string;
    subtitle: string;
  } | null>(null);

  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;
  const inFlightRef = useRef(false);

  const loadData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      const [ewRes, proofRes] = await Promise.all([
        adminApi.getSmfEarlyWarning(),
        adminApi.getLiveClassProofs({ status: 'Pending' }),
      ]);
      if (ewRes?.success && ewRes.data) {
        setSummary(ewRes.data.summary);
        setItems(Array.isArray(ewRes.data.items) ? ewRes.data.items : []);
      }
      if (proofRes?.success && Array.isArray(proofRes.data)) {
        setProofs(proofRes.data);
      }
    } catch {
      onNotifyRef.current('Failed to load SMF Early Warning data.', 'error');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedStudent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedStudent(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStudent]);

  const handleVerifyProof = async (proof: LiveProofRecord, status: 'Verified' | 'Rejected') => {
    setVerifyingId(proof.id);
    try {
      await adminApi.verifyLiveClassProof(proof.id, { status });
      onNotifyRef.current(`Live proof for ${proof.studentName} marked as ${status}.`, 'success');
      await loadData();
    } catch (err: unknown) {
      onNotifyRef.current(err instanceof Error ? err.message : 'Verification failed.', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const visibleItems =
    riskFilter === 'All' ? items : items.filter((i) => i.riskStatus === riskFilter);

  return (
    <div className="space-y-4">
      {/* Early Warning DO Prediction Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-start gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Early Warning &amp; DO Risk Prediction (0.0 – 5.0)
              </h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Computed live from MOELAS (Assessments), FUSPOEL (Attendance, Tasks, Logbook, Mandatory Feedback), and OSEL-OSE (E-Talks, Meet Eling, Live Proof). Score ≤ 2.0 triggers DO Warning.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer shrink-0 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'All', label: `All (${summary.totalLearners})` },
            { key: 'DO Warning', label: `Potensi DO ≤ 2.0 (${summary.doWarning})` },
            { key: 'Watchlist', label: `Watchlist 2.1–3.4 (${summary.watchlist})` },
            { key: 'On Track', label: `On Track ≥ 3.5 (${summary.onTrack})` },
            { key: 'Evaluating', label: `New / Evaluating (${summary.evaluating})` },
          ].map((pill) => {
            const active = riskFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setRiskFilter(pill.key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? pill.key === 'DO Warning'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Learners Table */}
        {loading && items.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">Calculating SMF risk scores…</p>
        ) : visibleItems.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl">
            <p className="text-xs font-semibold text-slate-500">
              No learners in &ldquo;{riskFilter}&rdquo; category.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 pr-3">Learner</th>
                  <th className="pb-2.5 px-2 text-center">MOELAS</th>
                  <th className="pb-2.5 px-2 text-center">FUSPOEL</th>
                  <th className="pb-2.5 px-2 text-center">OSEL-OSE</th>
                  <th className="pb-2.5 px-2 text-center">Overall</th>
                  <th className="pb-2.5 px-2 text-center">Status</th>
                  <th className="pb-2.5 pl-2">Key Factors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.slice(0, 12).map((row) => (
                  <tr
                    key={row.learnerId}
                    onClick={() => setSelectedStudent(row)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="font-bold text-slate-900 leading-tight">{row.studentName}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {row.studentCode} · {row.className || row.program}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-center font-semibold tabular-nums text-slate-700">
                      {row.moelasScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-semibold tabular-nums text-slate-700">
                      {row.fuspoelScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-semibold tabular-nums text-slate-700">
                      {row.oselScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-extrabold tabular-nums text-slate-900">
                      {row.overallScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${RISK_BADGE[row.riskStatus]}`}
                      >
                        {row.riskStatus}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-[11px] text-slate-600 max-w-[240px] truncate">
                      {row.reasons.length > 0 ? row.reasons.slice(0, 2).join(' · ') : 'All indicators healthy'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Live Class Attendance Proofs Verification */}
      {proofs.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200/90 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-amber-600" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  Live Class Attendance Proofs Pending Verification ({proofs.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Verifying student proof immediately updates their OSEL-OSE &amp; DO Risk score.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {proofs.map((proof) => (
              <div
                key={proof.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                    <span>{proof.studentName}</span>
                    <span className="text-slate-400 font-normal">({proof.studentEmail})</span>
                    {proof.proofType === 'auto_join' ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                        Auto-Join Click · Perlu Verifikasi
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                        Screenshot Uploaded
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {proof.classCode} {proof.className ? `· ${proof.className}` : ''} ·{' '}
                    {proof.sessionDate}
                    {proof.note ? ` · "${proof.note}"` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {proof.fileId ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewProof({
                          fileId: String(proof.fileId),
                          title: `Live Class Proof — ${proof.studentName}`,
                          subtitle: `${proof.classCode} · ${proof.sessionDate}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                  ) : proof.proofUrl && /^https?:\/\//i.test(proof.proofUrl) ? (
                    <a
                      href={proof.proofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Open Link
                    </a>
                  ) : null}
                  <button
                    type="button"
                    disabled={verifyingId === proof.id}
                    onClick={() => void handleVerifyProof(proof, 'Verified')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify
                  </button>
                  <button
                    type="button"
                    disabled={verifyingId === proof.id}
                    onClick={() => void handleVerifyProof(proof, 'Rejected')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student Breakdown Modal */}
      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedStudent(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${RISK_BADGE[selectedStudent.riskStatus]}`}
                  >
                    {selectedStudent.riskStatus} · {selectedStudent.overallScore.toFixed(1)} / 5.0
                  </span>
                  <span className="text-[11px] text-slate-400">{selectedStudent.studentCode}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">
                  {selectedStudent.studentName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {selectedStudent.studentEmail} · {selectedStudent.className || selectedStudent.program}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-[10px] font-semibold text-slate-500">MOELAS (Asesmen)</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedStudent.moelasScore.toFixed(1)} / 5
                </p>
                <p className="text-[10.5px] text-slate-500 mt-1">
                  Avg {selectedStudent.breakdown.assessmentAvg100}/100 ({selectedStudent.breakdown.assessmentCount} items)
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-[10px] font-semibold text-slate-500">FUSPOEL</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedStudent.fuspoelScore.toFixed(1)} / 5
                </p>
                <p className="text-[10.5px] text-slate-500 mt-1">
                  Absen {selectedStudent.breakdown.attendancePct}% · Logbook {selectedStudent.breakdown.logbooksSubmitted} · Feedback {selectedStudent.breakdown.mandatoryFeedbackDone ? 'OK' : 'Belum'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-[10px] font-semibold text-slate-500">OSEL-OSE</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedStudent.oselScore.toFixed(1)} / 5
                </p>
                <p className="text-[10.5px] text-slate-500 mt-1">
                  Meet Eling {selectedStudent.breakdown.meetElingCount}x · E-Talks {selectedStudent.breakdown.etalksCount ?? 0}x · Live Proof {selectedStudent.breakdown.liveProofsVerified} verified
                </p>
              </div>
            </div>

            {selectedStudent.reasons.length > 0 && (
              <div className="rounded-xl bg-rose-50/70 border border-rose-200/80 p-3 space-y-1">
                <p className="text-[11px] font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Detected Risk Factors
                </p>
                <ul className="list-disc list-inside text-xs text-rose-900 space-y-0.5">
                  {selectedStudent.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {onCreateIntervention && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateIntervention(
                      `DO Prevention Follow-up: ${selectedStudent.studentName}`,
                      `${selectedStudent.studentName} (${selectedStudent.className || selectedStudent.program})`,
                      'Ongoing Monitoring'
                    );
                    setSelectedStudent(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Create Intervention
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {previewProof && (
        <TransferProofPreviewModal
          fileId={previewProof.fileId}
          title={`${previewProof.title} (${previewProof.subtitle})`}
          onClose={() => setPreviewProof(null)}
        />
      )}
    </div>
  );
};

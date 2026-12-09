import React, { useEffect, useMemo, useRef, useState } from 'react';
import type ExcelJS from 'exceljs';

async function loadExcelJS() {
  const mod = await import('exceljs/dist/exceljs.min.js');
  return (mod as any).default ?? mod;
}
import {
  X,
  PlusCircle,
  UploadCloud,
  Download,
  FileSpreadsheet,
  Users,
  BookOpen,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  AlertTriangle,
  UserX,
  UserCheck,
  IdCard,
  Search,
  Loader2,
  Info,
  Building2,
  Check,
  Copy,
  KeyRound,
  Megaphone,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import { LearnerItem, LearnerStatus } from '../../../models/learnersModel';
import {
  AddLearnerResult,
  AssignableClassOption,
  AssignSuccessPayload,
  CampusOption,
  EditLearnerInput,
  EditLearnerResult,
  ImportLearnersResult,
  NewLearnerInput,
  ResetPasswordResult,
} from '../../../controllers/useLearners';
import { navigateTo } from '../../../../lib/navigate';

interface ClassRecordOption {
  institutionId?: number;
  name: string;
  program: string;
  tutor: string;
  enrolled?: number;
  capacity?: number;
  status?: string;
  unitPrice?: number;
  currency?: string;
  paymentStatus?: string;
  paymentAmount?: number;
  paymentProofUploaded?: boolean;
}

function formatLearnerMoney(amount: number, currency = 'IDR'): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Free / not set';
  if (currency === 'USD') return `$${amount.toLocaleString('en-US')}`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

interface ProgramPriceOption {
  name: string;
  code: string;
  unitPrice: number;
  currency: string;
}

interface ClassPaymentOption {
  className: string;
  programCode: string;
  status: string;
  amount: number;
  currency: string;
  proofUploaded: boolean;
  studentCount: number;
}

interface AddLearnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (
    input: NewLearnerInput,
    targetInstitutionId?: number
  ) => Promise<AddLearnerResult> | void;
  onContinueToPayment?: (opts: { email?: string; className?: string }) => void;
  onOpenImport?: () => void;
  portalRole?: 'admin' | 'superadmin';
  campusOptions?: CampusOption[];
  defaultInstitutionId?: number;
  programOptions: string[];
  classOptions: string[];
  classRecords?: ClassRecordOption[];
  programPrices?: ProgramPriceOption[];
  classPayments?: ClassPaymentOption[];
  /** Live roster counts — preferred over stale class.enrolled */
  learnerRoster?: { classCode: string; program: string; institutionId?: number }[];
}

export const AddLearnerModal: React.FC<AddLearnerModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  onContinueToPayment,
  onOpenImport,
  portalRole = 'admin',
  campusOptions = [],
  defaultInstitutionId,
  programOptions,
  classOptions,
  classRecords = [],
  programPrices = [],
  learnerRoster = [],
}) => {
  const showCampusPicker = portalRole === 'superadmin' && campusOptions.length > 0;
  const [targetCampusId, setTargetCampusId] = useState<number>(
    defaultInstitutionId ?? campusOptions[0]?.id ?? 1
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'GLORY Program'
  );
  const [status, setStatus] = useState<LearnerStatus>('Active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<AddLearnerResult | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetCampusId(defaultInstitutionId ?? campusOptions[0]?.id ?? 1);
      setSubmitError(null);
      setCreatedResult(null);
      setCopiedPwd(false);
    }
  }, [isOpen, defaultInstitutionId, campusOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  const matchingClasses = useMemo(() => {
    const scopedRecords = showCampusPicker
      ? classRecords.filter((c) => (c.institutionId ?? 1) === targetCampusId)
      : classRecords;
    if (scopedRecords.length > 0) return scopedRecords;
    if (showCampusPicker) return [];
    return classOptions
      .filter((c) => c !== 'All Classes')
      .map((c) => ({ name: c, program: '', tutor: '' }) as ClassRecordOption);
  }, [classRecords, classOptions, showCampusPicker, targetCampusId]);

  const [classCode, setClassCode] = useState(
    matchingClasses[0]?.name ?? 'Unassigned'
  );

  useEffect(() => {
    if (matchingClasses.length > 0) {
      if (!matchingClasses.some((c) => c.name === classCode)) {
        setClassCode(matchingClasses[0]!.name);
      }
    } else {
      setClassCode('Unassigned');
    }
  }, [matchingClasses, classCode]);

  const selectedClass = useMemo(
    () => matchingClasses.find((c) => c.name === classCode) || null,
    [matchingClasses, classCode]
  );

  const newLearnerSummary = useMemo(() => {
    const progLower = String(program || '').toLowerCase().trim();
    const progCode = (progLower.split(/\s+/)[0] || '').toUpperCase();
    const priceRow =
      programPrices.find((p) => p.name.toLowerCase() === progLower) ||
      programPrices.find((p) => progCode && p.code.toUpperCase() === progCode) ||
      programPrices.find(
        (p) =>
          progCode.length >= 3 &&
          (p.name.toLowerCase().includes(progCode.toLowerCase()) ||
            p.code.toUpperCase().includes(progCode))
      );
    const unitPrice = Number(priceRow?.unitPrice || 0);
    const currency = priceRow?.currency || 'IDR';

    const classLower = String(classCode || '').toLowerCase();
    const alreadyInClass = learnerRoster.filter(
      (l) =>
        (!showCampusPicker || (l.institutionId ?? 1) === targetCampusId) &&
        String(l.classCode || '').toLowerCase() === classLower
    ).length;

    return {
      newStudentCount: 1,
      initialStatus: status,
      unitPrice,
      currency,
      newBillAmount: unitPrice,
      programLabel: priceRow?.name || program,
      classStatus: selectedClass?.status || 'Scheduled',
      alreadyInClass,
    };
  }, [program, classCode, programPrices, learnerRoster, selectedClass, status, showCampusPicker, targetCampusId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await onAdd(
        { name, email, program, classCode: classCode || 'Unassigned', status },
        showCampusPicker ? targetCampusId : defaultInstitutionId
      );
      if (res && !res.success) {
        setSubmitError(res.message || 'Failed to save learner.');
        return;
      }
      setName('');
      setEmail('');
      if (res) {
        setCreatedResult(res);
      } else {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyTempPassword = () => {
    if (!createdResult?.tempPassword) return;
    void navigator.clipboard?.writeText(createdResult.tempPassword);
    setCopiedPwd(true);
    window.setTimeout(() => setCopiedPwd(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              {createdResult ? 'Learner Account Created' : 'Add New Learner'}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {!createdResult && onOpenImport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImport();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
            )}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {createdResult ? (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-extrabold text-emerald-900 truncate">
                  {createdResult.name} has been added to the roster
                </p>
                <p className="text-[11px] text-emerald-700 truncate">
                  {createdResult.email}
                  {createdResult.learnerId ? ` · ID: ${createdResult.learnerId}` : ''}
                </p>
              </div>
            </div>

            {createdResult.tempPassword ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Temporary Student Login Password (shown once)</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200">
                  <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide">
                    {createdResult.tempPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyTempPassword}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedPwd ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-500">
                  Share this temporary password securely with the learner so they can sign in to the Student Portal.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5">
                Linked to the learner&apos;s existing student account. Their current password was preserved.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {portalRole === 'admin' && onContinueToPayment ? 'Stay in Roster' : 'Done'}
              </button>
              {portalRole === 'admin' && onContinueToPayment && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onContinueToPayment({
                      email: createdResult.email,
                      className: createdResult.className,
                    });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
                >
                  Continue to Payment Status
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
            {showCampusPicker && (
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Target Campus</span>
                </label>
                <select
                  value={String(targetCampusId)}
                  onChange={(e) => {
                    setSubmitError(null);
                    setTargetCampusId(Number(e.target.value));
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-blue-200 bg-blue-50/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {campusOptions.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setSubmitError(null);
                  setName(e.target.value);
                }}
                placeholder="e.g. Nadia Kusuma"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setSubmitError(null);
                  setEmail(e.target.value);
                }}
                placeholder="e.g. nadia.k@elingway.id"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Program
                </label>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {programOptions
                    .filter((p) => p !== 'All Programs')
                    .map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Class
                </label>
                <select
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  disabled={matchingClasses.length === 0}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 disabled:text-slate-400"
                >
                  {matchingClasses.length > 0 ? (
                    matchingClasses.map((c) => (
                      <option key={`${c.institutionId ?? 1}-${c.name}`} value={c.name}>
                        {c.tutor ? `${c.name} (${c.tutor})` : c.name}
                      </option>
                    ))
                  ) : (
                    <option value="Unassigned">No classes yet (Unassigned)</option>
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LearnerStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Active">Active</option>
                <option value="At Risk">At Risk</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {matchingClasses.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 space-y-1.5">
                <p className="text-[11px] font-bold text-amber-900">
                  No active classes found for this campus yet
                </p>
                <p className="text-[10.5px] text-amber-800/90 leading-relaxed">
                  You can still add this learner as <span className="font-bold">Unassigned</span>, or
                  create a class first in <span className="font-bold">Classes &amp; Scheduling</span>{' '}
                  before assigning learners.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigateTo('classes-scheduling');
                  }}
                  className="inline-flex items-center gap-1 mt-0.5 px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Go to Classes &amp; Scheduling
                </button>
              </div>
            ) : selectedClass || classCode !== 'Unassigned' ? (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-3 py-2.5 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700/80">
                  Enrollment Summary · {newLearnerSummary.programLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-slate-400">New Learner</p>
                    <p className="text-sm font-extrabold text-slate-800 mt-0.5 tabular-nums">
                      {newLearnerSummary.newStudentCount}
                    </p>
                    <p className="text-[9.5px] text-slate-400 mt-0.5">student account</p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-slate-400">Initial Status</p>
                    <p
                      className={`text-sm font-extrabold mt-0.5 ${
                        newLearnerSummary.initialStatus === 'Active'
                          ? 'text-emerald-700'
                          : newLearnerSummary.initialStatus === 'At Risk'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {newLearnerSummary.initialStatus}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-100 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-slate-400">Program Fee</p>
                    <p className="text-sm font-extrabold text-blue-700 mt-0.5 tabular-nums">
                      {formatLearnerMoney(
                        newLearnerSummary.newBillAmount,
                        newLearnerSummary.currency
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-600">
                  <span>
                    Billing: <span className="font-bold text-amber-700">Pending Approval</span>
                  </span>
                  <span className="text-slate-400">
                    Class {classCode || '-'} · {newLearnerSummary.classStatus}
                    {newLearnerSummary.alreadyInClass > 0
                      ? ` · ${newLearnerSummary.alreadyInClass} enrolled`
                      : ' · currently empty'}
                  </span>
                </div>
              </div>
            ) : null}

            {submitError && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? 'Creating...' : 'Add Learner'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface ImportedLearnerRow {
  name: string;
  email: string;
  program: string;
  classCode: string;
  status: string;
  batchClassName: string;
}

export const ImportCsvModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    rows: ImportedLearnerRow[],
    batchClassName?: string,
    targetInstitutionId?: number
  ) => Promise<ImportLearnersResult> | void;
  onContinueToPayment?: (opts: { className?: string }) => void;
  portalRole?: 'admin' | 'superadmin';
  campusOptions?: CampusOption[];
  defaultInstitutionId?: number;
  programOptions?: string[];
  classOptions?: string[];
}> = ({
  isOpen,
  onClose,
  onConfirm,
  onContinueToPayment,
  portalRole = 'admin',
  campusOptions = [],
  defaultInstitutionId,
  programOptions = [],
  classOptions = [],
}) => {
  const showCampusPicker = portalRole === 'superadmin' && campusOptions.length > 0;
  const [targetCampusId, setTargetCampusId] = useState<number>(
    defaultInstitutionId ?? campusOptions[0]?.id ?? 1
  );
  const [parsedRows, setParsedRows] = useState<ImportedLearnerRow[]>([]);
  const [batchClassName, setBatchClassName] = useState('');
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportLearnersResult | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetCampusId(defaultInstitutionId ?? campusOptions[0]?.id ?? 1);
      setImportResult(null);
      setCopiedPwd(false);
      setParseError(null);
    }
  }, [isOpen, defaultInstitutionId, campusOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isImporting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isImporting, onClose]);

  if (!isOpen) return null;

  const cleanPrograms = programOptions.filter((p) => p && p !== 'All Programs');
  const cleanClasses = classOptions.filter((c) => c && c !== 'All Classes');

  const handleDownloadTemplate = async () => {
    const ExcelJSRuntime = await loadExcelJS();
    const wb = new ExcelJSRuntime.Workbook();
    const ws = wb.addWorksheet('Learners');
    const lists = wb.addWorksheet('_Lists');
    lists.state = 'veryHidden';

    const progs = cleanPrograms.length > 0 ? cleanPrograms : ['GLORY Program', 'SHINE Program', 'TRIUMPH Program', 'EXCLUSIVE Program'];
    const classes = cleanClasses.length > 0 ? cleanClasses : ['Unassigned'];
    const statuses = ['Active', 'At Risk', 'Inactive'];

    progs.forEach((p, idx) => {
      lists.getCell(`A${idx + 1}`).value = p;
    });
    classes.forEach((c, idx) => {
      lists.getCell(`B${idx + 1}`).value = c;
    });
    statuses.forEach((s, idx) => {
      lists.getCell(`C${idx + 1}`).value = s;
    });

    ws.columns = [
      { header: 'Full Name', key: 'name', width: 26 },
      { header: 'Email Address', key: 'email', width: 30 },
      { header: 'Program', key: 'program', width: 22 },
      { header: 'Class', key: 'classCode', width: 22 },
      { header: 'Initial Status', key: 'status', width: 16 },
      { header: 'Batch Class Name', key: 'batchClassName', width: 26 },
    ];
    ws.getRow(1).font = { bold: true };

    ws.addRow({
      name: 'Nadia Kusuma',
      email: 'nadia.kusuma@student.ush.ac.id',
      program: progs[0],
      classCode: classes[0],
      status: 'Active',
      batchClassName: 'Angkatan 2026 - A',
    });

    for (let r = 2; r <= 200; r++) {
      ws.getCell(`C${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$A$1:$A$${progs.length}`],
      };
      ws.getCell(`D${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$B$1:$B$${classes.length}`],
      };
      ws.getCell(`E${r}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`_Lists!$C$1:$C$${statuses.length}`],
      };
    }

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'elingway-learners-template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError(null);
    if (!file) {
      setFileName('');
      setParsedRows([]);
      return;
    }
    setFileName(file.name);
    try {
      const rows: ImportedLearnerRow[] = [];
      if (/\.xlsx?$/i.test(file.name)) {
        const ExcelJSRuntime = await loadExcelJS();
        const wb = new ExcelJSRuntime.Workbook();
        await wb.xlsx.load(await file.arrayBuffer());
        const ws = wb.worksheets[0];
        if (!ws) {
          setParseError('Excel worksheet is empty.');
          setParsedRows([]);
          return;
        }
        ws.eachRow((row: ExcelJS.Row, rowNumber: number) => {
          if (rows.length >= 500) return;
          const vals = [1, 2, 3, 4, 5, 6].map((idx) => {
            const v = row.getCell(idx).text ?? row.getCell(idx).value ?? '';
            return String(v).trim();
          });
          if (rowNumber === 1 && /^(full name|name|nama|learner)/i.test(vals[0] || '')) {
            return;
          }
          const [name, email, program, classCode, status, batchCol] = vals;
          if (name && email && email.includes('@')) {
            rows.push({
              name,
              email,
              program: program || cleanPrograms[0] || 'GLORY Program',
              classCode: classCode || cleanClasses[0] || 'Unassigned',
              status: status || 'Active',
              batchClassName: batchCol || '',
            });
          }
        });
      } else {
        const text = await file.text();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) {
          setParseError('File is empty.');
          setParsedRows([]);
          return;
        }
        for (let i = 0; i < lines.length && rows.length < 500; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (i === 0 && /^(full name|name|nama|learner)/i.test(cols[0] || '')) {
            continue;
          }
          const [name, email, program, classCode, status, batchCol] = cols;
          if (name && email && email.includes('@')) {
            rows.push({
              name,
              email,
              program: program || cleanPrograms[0] || 'GLORY Program',
              classCode: classCode || cleanClasses[0] || 'Unassigned',
              status: status || 'Active',
              batchClassName: batchCol || '',
            });
          }
        }
      }
      if (rows.length === 0) {
        setParseError(
          'No valid rows found (expected columns: Full Name, Email Address, Program, Class, Initial Status, Batch Class Name).'
        );
      }
      setParsedRows(rows);
    } catch {
      setParseError('Failed to read Excel / CSV file.');
      setParsedRows([]);
    }
  };

  const handleConfirm = async () => {
    if (parsedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    setParseError(null);
    try {
      const res = await onConfirm(
        parsedRows,
        batchClassName.trim() || undefined,
        showCampusPicker ? targetCampusId : defaultInstitutionId
      );
      if (res && !res.success) {
        setParseError(res.message || 'Failed to import learners.');
        return;
      }
      setFileName('');
      setParsedRows([]);
      setBatchClassName('');
      setParseError(null);
      if (res) {
        setImportResult(res);
      } else {
        onClose();
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isImporting) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {importResult ? 'Import Completed' : 'Import Learners (Excel / CSV)'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {importResult
                  ? 'Learner accounts and roster entries have been saved.'
                  : 'Use the Excel template with built-in Program, Class, and Status dropdowns.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {importResult ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <p className="font-extrabold text-emerald-900">
                  Imported {importResult.imported ?? 0} learner(s) successfully
                </p>
                {Number(importResult.skipped || 0) > 0 && (
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    {importResult.skipped} row(s) skipped (invalid email or email already used on another role/campus).
                  </p>
                )}
              </div>
            </div>

            {importResult.tempPassword && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Batch Temporary Login Password (shown once)</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200">
                  <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide">
                    {importResult.tempPassword}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      if (!importResult.tempPassword) return;
                      void navigator.clipboard?.writeText(importResult.tempPassword);
                      setCopiedPwd(true);
                      window.setTimeout(() => setCopiedPwd(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedPwd ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-500">
                  Assigned to newly provisioned student accounts in this batch. Existing accounts kept their current passwords.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {portalRole === 'admin' && onContinueToPayment ? 'Stay in Roster' : 'Done'}
              </button>
              {portalRole === 'admin' && onContinueToPayment && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onContinueToPayment({ className: importResult.firstClass });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Continue to Payment Status
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {showCampusPicker && (
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Target Campus</span>
                </label>
                <select
                  value={String(targetCampusId)}
                  onChange={(e) => setTargetCampusId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-blue-200 bg-blue-50/40 text-slate-800"
                >
                  {campusOptions.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-xs">
                <p className="font-bold text-emerald-900">Download Excel Template (.xlsx)</p>
                <p className="text-[11px] text-emerald-700">
                  Includes dropdowns for Program, Class, Status, and Batch Class Name.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Template .xlsx</span>
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class / Cohort Override (Optional for all rows)
              </label>
              <input
                type="text"
                value={batchClassName}
                onChange={(e) => setBatchClassName(e.target.value)}
                placeholder="e.g. Cohort 2026 - Class A (leave blank to use file column)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-5 text-center bg-slate-50/60 hover:border-blue-400 transition-colors cursor-pointer">
              <input
                type="file"
                accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                className="sr-only"
              />
              <UploadCloud className="w-7 h-7 text-blue-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">
                {fileName || 'Choose an Excel (.xlsx) or CSV file to upload'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {parsedRows.length > 0
                  ? `${parsedRows.length} learner(s) ready to import (grouped into 1 invoice per class)`
                  : 'Maximum 500 learners per upload'}
              </p>
            </label>

            {parseError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {parseError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isImporting}
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={parsedRows.length === 0 || isImporting}
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
              >
                {isImporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isImporting ? 'Importing...' : `Import ${parsedRows.length || ''} Learners`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const SendMessageModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  selectedCount?: number;
  portalRole?: 'admin' | 'superadmin';
  campusOptions?: CampusOption[];
  defaultInstitutionId?: number;
  onSend: (subject: string, body: string, targetInstitutionId?: number) => void;
}> = ({
  isOpen,
  onClose,
  portalRole = 'admin',
  campusOptions = [],
  defaultInstitutionId,
  onSend,
}) => {
  const showCampusPicker = portalRole === 'superadmin' && campusOptions.length > 0;
  const [targetCampusId, setTargetCampusId] = useState<number>(
    defaultInstitutionId ?? campusOptions[0]?.id ?? 1
  );
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTargetCampusId(defaultInstitutionId ?? campusOptions[0]?.id ?? 1);
    }
  }, [isOpen, defaultInstitutionId, campusOptions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSend(
      subject.trim(),
      body.trim(),
      showCampusPicker ? targetCampusId : defaultInstitutionId
    );
    setSubject('');
    setBody('');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Broadcast Learner Announcement
              </h3>
              <p className="text-[10.5px] text-slate-400">
                Publishes a campus announcement visible to all learners (no direct inbox DM).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {showCampusPicker && (
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1">
                <Building2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Target Campus</span>
              </label>
              <select
                value={String(targetCampusId)}
                onChange={(e) => setTargetCampusId(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-purple-200 bg-purple-50/40 text-slate-800"
              >
                {campusOptions.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Announcement title..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write the announcement details for learners..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
            >
              Publish Announcement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AssignClassModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  portalRole?: 'admin' | 'superadmin';
  campusOptions?: CampusOption[];
  defaultInstitutionId?: number;
  assignableClasses: AssignableClassOption[];
  learners: LearnerItem[];
  selectedIds: string[];
  onAssign: (
    learnerIds: string[],
    targetClass: string,
    targetInstitutionId?: number
  ) => Promise<{ success: boolean; message?: string }> | void;
}> = ({
  isOpen,
  onClose,
  portalRole = 'admin',
  campusOptions = [],
  defaultInstitutionId,
  assignableClasses,
  learners,
  selectedIds,
  onAssign,
}) => {
  const showCampusPicker = portalRole === 'superadmin' && campusOptions.length > 0;
  const resolveInitialCampus = () => {
    if (selectedIds.length > 0) {
      const firstPicked = learners.find((l) => selectedIds.includes(l.id));
      if (firstPicked?.institutionId) return firstPicked.institutionId;
    }
    return defaultInstitutionId ?? campusOptions[0]?.id ?? 1;
  };
  const [targetCampusId, setTargetCampusId] = useState<number>(resolveInitialCampus);

  const scopedClasses = useMemo(
    () =>
      showCampusPicker
        ? assignableClasses.filter((c) => (c.institutionId ?? 1) === targetCampusId)
        : assignableClasses,
    [assignableClasses, showCampusPicker, targetCampusId]
  );

  const scopedLearners = useMemo(
    () =>
      showCampusPicker
        ? learners.filter((l) => (l.institutionId ?? 1) === targetCampusId)
        : learners,
    [learners, showCampusPicker, targetCampusId]
  );

  const [targetClass, setTargetClass] = useState(scopedClasses[0]?.name ?? '');
  const [pickedIds, setPickedIds] = useState<string[]>(selectedIds);
  const [learnerSearch, setLearnerSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const wasOpenRef = useRef(false);

  const selectedClassInfo = useMemo(
    () =>
      scopedClasses.find(
        (c) => c.name.trim().toLowerCase() === targetClass.trim().toLowerCase()
      ) ?? null,
    [scopedClasses, targetClass]
  );

  const targetClassKeys = useMemo(() => {
    const keys = new Set<string>();
    if (selectedClassInfo?.name) keys.add(selectedClassInfo.name.trim().toLowerCase());
    if (selectedClassInfo?.classCode) {
      keys.add(selectedClassInfo.classCode.trim().toLowerCase());
    }
    if (targetClass.trim()) keys.add(targetClass.trim().toLowerCase());
    return keys;
  }, [selectedClassInfo, targetClass]);

  const getIneligibleReason = (learner: LearnerItem): 'inactive' | 'same-class' | null => {
    if (learner.status === 'Inactive') return 'inactive';
    const current = String(learner.classCode || '').trim().toLowerCase();
    if (current && targetClassKeys.has(current)) return 'same-class';
    return null;
  };

  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        const initCampus = resolveInitialCampus();
        setTargetCampusId(initCampus);
        const initPicked = showCampusPicker
          ? selectedIds.filter((id) => {
              const found = learners.find((l) => l.id === id);
              return found ? (found.institutionId ?? 1) === initCampus : false;
            })
          : selectedIds;
        setPickedIds(initPicked);
        setLearnerSearch('');
        setIsSubmitting(false);
        setSubmitError(null);
      }
      wasOpenRef.current = true;
      setIsRendered(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }

    wasOpenRef.current = false;
    setIsVisible(false);
    const timer = window.setTimeout(() => setIsRendered(false), 220);
    return () => window.clearTimeout(timer);
  }, [isOpen, selectedIds]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (scopedClasses.length === 0) {
      setTargetClass('');
    } else if (
      !targetClass ||
      !scopedClasses.some((c) => c.name === targetClass)
    ) {
      setTargetClass(scopedClasses[0].name);
    }
  }, [scopedClasses, targetClass]);

  // Automatically drop ineligible or out-of-campus learners when campus or destination changes
  useEffect(() => {
    if (!isOpen) return;
    const eligibleIdSet = new Set(
      scopedLearners
        .filter((l) => {
          if (l.status === 'Inactive') return false;
          const current = String(l.classCode || '').trim().toLowerCase();
          return !(current && targetClassKeys.has(current));
        })
        .map((l) => l.id)
    );
    setPickedIds((prev) => {
      const next = prev.filter((id) => eligibleIdSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [isOpen, scopedLearners, targetClassKeys]);

  const filteredLearners = useMemo(() => {
    const q = learnerSearch.trim().toLowerCase();
    const matched = q
      ? scopedLearners.filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.studentId.toLowerCase().includes(q) ||
            String(l.classCode || '').toLowerCase().includes(q)
        )
      : scopedLearners;

    // Smart sort: eligible learners first, then already-in-class, then inactive
    const rank = (l: LearnerItem) => {
      if (l.status === 'Inactive') return 2;
      const current = String(l.classCode || '').trim().toLowerCase();
      if (current && targetClassKeys.has(current)) return 1;
      return 0;
    };
    return [...matched].sort((a, b) => rank(a) - rank(b));
  }, [scopedLearners, learnerSearch, targetClassKeys]);

  const { totalEligibleCount, totalUnavailableCount } = useMemo(() => {
    let eligible = 0;
    let unavailable = 0;
    for (const l of scopedLearners) {
      if (l.status === 'Inactive') {
        unavailable++;
        continue;
      }
      const current = String(l.classCode || '').trim().toLowerCase();
      if (current && targetClassKeys.has(current)) {
        unavailable++;
      } else {
        eligible++;
      }
    }
    return { totalEligibleCount: eligible, totalUnavailableCount: unavailable };
  }, [scopedLearners, targetClassKeys]);

  if (!isRendered) return null;

  const pickedSet = new Set(pickedIds);
  const eligibleVisibleIds = filteredLearners
    .filter((l) => getIneligibleReason(l) === null)
    .map((l) => l.id);
  const allVisibleSelected =
    eligibleVisibleIds.length > 0 &&
    eligibleVisibleIds.every((id) => pickedSet.has(id));

  const hasCapacityLimit = Boolean(selectedClassInfo && selectedClassInfo.capacity > 0);
  const remainingSeats = selectedClassInfo && hasCapacityLimit
    ? Math.max(0, selectedClassInfo.capacity - selectedClassInfo.enrolled)
    : null;
  const isClassFull = remainingSeats !== null && remainingSeats === 0;
  const isOverCapacity =
    remainingSeats !== null && pickedIds.length > remainingSeats;

  const destProgramClean = String(selectedClassInfo?.program || '').trim();
  const hasConcreteDestProgram =
    Boolean(destProgramClean) && destProgramClean.toLowerCase() !== 'all programs';
  const crossProgramCount = hasConcreteDestProgram
    ? scopedLearners.filter(
        (l) =>
          pickedSet.has(l.id) &&
          String(l.program || '').trim().toLowerCase() !== destProgramClean.toLowerCase()
      ).length
    : 0;

  const toggleLearner = (id: string) => {
    setSubmitError(null);
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllVisible = () => {
    setSubmitError(null);
    if (allVisibleSelected) {
      const visibleSet = new Set(eligibleVisibleIds);
      setPickedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setPickedIds((prev) => Array.from(new Set([...prev, ...eligibleVisibleIds])));
    }
  };

  const canSubmit =
    pickedIds.length > 0 &&
    Boolean(selectedClassInfo) &&
    !isClassFull &&
    !isOverCapacity &&
    !isSubmitting;

  const handleConfirm = async () => {
    if (!canSubmit || !selectedClassInfo) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await onAssign(
        pickedIds,
        selectedClassInfo.name,
        showCampusPicker ? targetCampusId : defaultInstitutionId
      );
      if (result && !result.success) {
        setSubmitError(result.message || 'Failed to save class assignment to server.');
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to save class assignment to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-200 ease-out ${
        isVisible
          ? 'bg-slate-900/20 backdrop-blur-sm opacity-100'
          : 'bg-slate-900/0 backdrop-blur-none opacity-0 pointer-events-none'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-class-modal-title"
        className={`bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4 transform transition-all duration-200 ease-out ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-3 scale-95'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="assign-class-modal-title"
                className="text-sm font-extrabold text-slate-800 tracking-tight"
              >
                Assign to Class
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Move eligible learners into an active class
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close Assign to Class modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showCampusPicker && (
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Target Campus</span>
            </label>
            <select
              value={String(targetCampusId)}
              onChange={(e) => {
                setSubmitError(null);
                setTargetCampusId(Number(e.target.value));
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-blue-200 bg-blue-50/40 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              {campusOptions.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Destination Class
          </label>
          {scopedClasses.length === 0 ? (
            <div className="px-3 py-2.5 text-xs rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-500">
              No active classes found for this campus. Please create an active class first.
            </div>
          ) : (
            <>
              <select
                value={targetClass}
                onChange={(e) => {
                  setSubmitError(null);
                  setTargetClass(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 transition-shadow focus:outline-none focus:ring-2 focus:ring-amber-200 focus:border-amber-300"
              >
                {scopedClasses.map((c) => (
                  <option key={`${c.institutionId ?? 1}-${c.name}`} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              {selectedClassInfo && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]">
                  <span className="text-slate-500 truncate">
                    {selectedClassInfo.program
                      ? `Program: ${selectedClassInfo.program}`
                      : 'General Program'}
                  </span>
                  {hasCapacityLimit && remainingSeats !== null ? (
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${
                        isClassFull
                          ? 'bg-rose-50 text-rose-700 border border-rose-200/80'
                          : isOverCapacity
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                      }`}
                    >
                      {isClassFull
                        ? `Class full (${selectedClassInfo.enrolled}/${selectedClassInfo.capacity})`
                        : `${selectedClassInfo.enrolled}/${selectedClassInfo.capacity} · ${remainingSeats} seat(s) left`}
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium whitespace-nowrap">
                      {selectedClassInfo.enrolled} enrolled
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                Select Learners
              </span>
              <span className="text-[11px] text-slate-400 truncate">
                {totalEligibleCount} eligible
                {totalUnavailableCount > 0 ? ` · ${totalUnavailableCount} unavailable` : ''}
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition-all duration-200 ${
                pickedIds.length > 0
                  ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                  : 'bg-slate-50 text-slate-400 border-slate-200/70'
              }`}
            >
              {pickedIds.length} selected
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={learnerSearch}
                onChange={(e) => setLearnerSearch(e.target.value)}
                placeholder="Search name, email, or class..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 text-slate-700 placeholder:text-slate-400 transition-all focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-200"
              />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleAllVisible}
                disabled={eligibleVisibleIds.length === 0 || isClassFull}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 active:scale-[0.97] transition-all whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {allVisibleSelected ? 'Unselect visible' : 'Select all'}
              </button>
              {pickedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmitError(null);
                    setPickedIds([]);
                  }}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-500 hover:bg-slate-100 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {filteredLearners.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                {scopedLearners.length === 0
                  ? 'No learners found in this campus.'
                  : 'No learners match your search.'}
              </div>
            ) : (
              filteredLearners.map((learner) => {
                const reason = getIneligibleReason(learner);
                const disabled = reason !== null || isClassFull;
                const checked = !disabled && pickedSet.has(learner.id);
                return (
                  <label
                    key={learner.id}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2.5 transition-colors duration-150 ${
                      disabled
                        ? 'bg-slate-50/70 opacity-60 cursor-not-allowed'
                        : checked
                          ? 'bg-amber-50/60 cursor-pointer'
                          : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => !disabled && toggleLearner(learner.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400 disabled:cursor-not-allowed cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-700 truncate">
                          {learner.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {learner.email || learner.studentId}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {reason === 'same-class' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200/80 whitespace-nowrap">
                          Already in class
                        </span>
                      ) : reason === 'inactive' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200/80 whitespace-nowrap">
                          Inactive
                        </span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                            checked
                              ? 'bg-amber-100/80 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {learner.classCode || 'Unassigned'}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {crossProgramCount > 0 && !isClassFull && !isOverCapacity && (
          <div className="animate-row-enter flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-50/80 border border-sky-200/70 text-sky-800 text-xs">
            <Info className="w-4 h-4 shrink-0 text-sky-600" />
            <span>
              Program for {crossProgramCount} selected learner(s) will update to{' '}
              <strong className="font-bold">{destProgramClean}</strong>.
            </span>
          </div>
        )}

        {(isClassFull || isOverCapacity) && selectedClassInfo && (
          <div className="animate-row-enter flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isClassFull
                ? `Class "${selectedClassInfo.name}" is already at full capacity (${selectedClassInfo.enrolled}/${selectedClassInfo.capacity}).`
                : `Selected ${pickedIds.length} learner(s), but only ${remainingSeats} seat(s) left in "${selectedClassInfo.name}".`}
            </span>
          </div>
        )}

        {submitError && (
          <div className="animate-row-enter flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 active:scale-[0.98] transition-all disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {isSubmitting
                ? 'Assigning...'
                : pickedIds.length > 0
                  ? `Confirm Assignment (${pickedIds.length})`
                  : 'Confirm Assignment'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const AssignSuccessModal: React.FC<{
  result: AssignSuccessPayload | null;
  onClose: () => void;
  autoCloseMs?: number;
}> = ({ result, onClose, autoCloseMs = 2000 }) => {
  const [renderedResult, setRenderedResult] = useState<AssignSuccessPayload | null>(result);
  const [isVisible, setIsVisible] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (result) {
      setRenderedResult(result);
      setAnimKey((k) => k + 1);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      const autoTimer = window.setTimeout(() => {
        onCloseRef.current();
      }, autoCloseMs);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(autoTimer);
      };
    }

    setIsVisible(false);
    const exitTimer = window.setTimeout(() => setRenderedResult(null), 220);
    return () => window.clearTimeout(exitTimer);
  }, [result, autoCloseMs]);

  useEffect(() => {
    if (!result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result]);

  const active = result ?? renderedResult;
  if (!active) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-200 ease-out ${
        isVisible
          ? 'bg-slate-900/20 backdrop-blur-sm opacity-100'
          : 'bg-slate-900/0 backdrop-blur-none opacity-0 pointer-events-none'
      }`}
    >
      <div
        role="status"
        aria-live="polite"
        className={`relative overflow-hidden bg-white rounded-2xl border border-emerald-100 shadow-2xl w-full max-w-[300px] px-6 py-7 transform transition-all duration-200 ease-out ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-3 scale-95'
        }`}
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <div key={animKey} className="relative flex items-center justify-center w-14 h-14">
            <span className="animate-success-ring absolute inset-0 rounded-full border-2 border-emerald-400 pointer-events-none" />
            <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center">
              <svg
                className="w-9 h-9 text-emerald-600"
                viewBox="0 0 52 52"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  className="animate-check-circle"
                />
                <path
                  d="M16 26.8L22.8 33.4L36.5 19.5"
                  stroke="currentColor"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-check-mark"
                />
              </svg>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-slate-800 tracking-tight">
              Assignment Successful
            </h3>
            <p className="text-xs text-slate-500">
              Learners have been successfully assigned.
            </p>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-1 bg-emerald-100/70">
          <div
            key={animKey}
            style={{ animationDuration: `${autoCloseMs}ms` }}
            className="h-full bg-emerald-500 animate-countdown-bar"
          />
        </div>
      </div>
    </div>
  );
};

export const LearnerDetailModal: React.FC<{
  learner: LearnerItem | null;
  onClose: () => void;
  onStatusChange: (id: string, status: LearnerStatus) => void;
  onSendMessage?: () => void;
  onResetPassword?: (learner: LearnerItem) => void;
  onEdit?: (learner: LearnerItem) => void;
}> = ({ learner, onClose, onStatusChange, onSendMessage, onResetPassword, onEdit }) => {
  const [renderedLearner, setRenderedLearner] = useState<LearnerItem | null>(learner);
  const [isVisible, setIsVisible] = useState(false);

  React.useEffect(() => {
    if (learner) {
      setRenderedLearner(learner);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
    const timer = setTimeout(() => setRenderedLearner(null), 240);
    return () => clearTimeout(timer);
  }, [learner]);

  React.useEffect(() => {
    if (!learner) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [learner, onClose]);

  const activeLearner = learner ?? renderedLearner;
  if (!activeLearner) return null;

  const statusBadge =
    activeLearner.status === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : activeLearner.status === 'At Risk'
        ? 'bg-rose-50 text-rose-600 border-rose-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  const progressColor =
    activeLearner.progress >= 70
      ? 'bg-[#10B981]'
      : activeLearner.progress >= 40
        ? 'bg-amber-400'
        : 'bg-rose-500';

  return (
    <div
      className={`fixed inset-0 z-50 bg-transparent flex items-center justify-center p-4 transition-all duration-300 ease-out ${isVisible ? 'backdrop-blur-md opacity-100' : 'backdrop-blur-none opacity-0 pointer-events-none'
        }`}
      onClick={onClose}
    >
      <div
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        className={`bg-white rounded-2xl border border-slate-200/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] w-full max-w-lg overflow-hidden transition-all duration-300 ${isVisible
          ? 'opacity-100 scale-100 translate-y-0'
          : 'opacity-0 scale-95 translate-y-3'
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-3 min-w-0">
            {activeLearner.avatar ? (
              <img
                src={activeLearner.avatar}
                alt={activeLearner.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold shrink-0 ${activeLearner.initialsBg}`}
              >
                {activeLearner.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-800 truncate">
                  {activeLearner.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}
                >
                  {activeLearner.status}
                </span>
                {activeLearner.institutionName && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70">
                    {activeLearner.institutionName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">{activeLearner.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0 transition-colors"
            aria-label="Close student detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Identity & Academic Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <IdCard className="w-3.5 h-3.5" />
                <span>Student ID</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.studentId}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Program</span>
              </div>
              <p className="font-extrabold text-slate-800 truncate">{activeLearner.program}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Users className="w-3.5 h-3.5" />
                <span>Class</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.classCode || '-'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Calendar className="w-3.5 h-3.5" />
                <span>Enrollment Date</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.enrollmentDate || '-'}</p>
            </div>
          </div>

          {/* Assigned Teacher */}
          {(() => {
            const rawTutor = activeLearner.tutorName || '';
            const isPendingTutor =
              !rawTutor || rawTutor.toLowerCase().includes('pending') || rawTutor.toLowerCase().includes('tba');
            return (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${isPendingTutor
                  ? 'bg-amber-50/70 border-amber-200/80'
                  : 'bg-purple-50/60 border-purple-200/70'
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isPendingTutor
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-purple-100 text-purple-700'
                      }`}
                  >
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Assigned Class Teacher
                    </p>
                    <p
                      className={`text-xs font-extrabold truncate mt-0.5 ${isPendingTutor ? 'text-amber-800' : 'text-[#111C4E]'
                        }`}
                    >
                      {isPendingTutor ? 'Pending Superadmin Assignment' : rawTutor}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${isPendingTutor
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-white text-purple-700 border border-purple-200'
                    }`}
                >
                  {isPendingTutor ? 'Pending' : 'By Superadmin'}
                </span>
              </div>
            );
          })()}

          {/* Learning Progress */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-800">Learning Progress</span>
              <span className="font-extrabold text-emerald-700">{activeLearner.progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${activeLearner.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-600">
                <Award className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>
                  Units:{' '}
                  <strong>
                    {activeLearner.totalUnits > 0
                      ? `${activeLearner.completedUnits}/${activeLearner.totalUnits}`
                      : 'Not started'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Engagement:{' '}
                  <strong>
                    {activeLearner.hasActivityData
                      ? `${activeLearner.engagementScore}/100`
                      : 'No activity'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{activeLearner.lastActive}</span>
              </div>
            </div>
          </div>

          {/* Quick Status Update */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Update Learner Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Active', 'At Risk', 'Inactive'] as LearnerStatus[]).map((st) => {
                const isCurrent = activeLearner.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(activeLearner.id, st)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${isCurrent
                      ? st === 'Active'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : st === 'At Risk'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-700 text-white border-slate-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    {st === 'Active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {st === 'At Risk' && <AlertTriangle className="w-3.5 h-3.5" />}
                    {st === 'Inactive' && <UserX className="w-3.5 h-3.5" />}
                    <span>{st}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(activeLearner);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
            {onResetPassword && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onResetPassword(activeLearner);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Reset Password</span>
              </button>
            )}
            {onSendMessage && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSendMessage();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Broadcast Announcement</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export interface ResetPasswordTarget {
  name: string;
  email: string;
  institutionId?: number;
  institutionName?: string;
}

export const ResetLearnerPasswordModal: React.FC<{
  target: ResetPasswordTarget | null;
  onClose: () => void;
  onReset: (
    email: string,
    name?: string,
    newPassword?: string,
    targetInstitutionId?: number
  ) => Promise<ResetPasswordResult>;
}> = ({ target, onClose, onReset }) => {
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');
  const [customPassword, setCustomPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (target) {
      setMode('auto');
      setCustomPassword('');
      setError(null);
      setIssuedPassword(null);
      setCopied(false);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, isSubmitting, onClose]);

  if (!target) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (mode === 'custom' && customPassword.trim().length < 6) {
      setError('Custom password must be at least 6 characters.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await onReset(
        target.email,
        target.name,
        mode === 'custom' ? customPassword.trim() : undefined,
        target.institutionId
      );
      if (!res.success) {
        setError(res.message || 'Failed to reset learner password.');
        return;
      }
      setIssuedPassword(res.tempPassword || customPassword.trim());
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!issuedPassword) return;
    void navigator.clipboard?.writeText(issuedPassword);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-amber-100 shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Reset Learner Password
              </h3>
              <p className="text-[11px] text-slate-400">
                Revokes active sessions and issues a new student password
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <p className="font-bold text-slate-800">{target.name}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {target.email}
              {target.institutionName ? ` · ${target.institutionName}` : ''}
            </p>
          </div>

          {issuedPassword ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Password reset complete (shown once)</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                  <code className="text-sm font-mono font-extrabold text-slate-900 tracking-wide">
                    {issuedPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10.5px] text-emerald-800/80">
                  All previous login sessions for this student have been revoked immediately.
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('auto');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    mode === 'auto'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Auto-generate Secure
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('custom');
                    setError(null);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    mode === 'custom'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Set Custom Password
                </button>
              </div>

              {mode === 'auto' ? (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5">
                  The server will generate a unique random temporary password and sign out any active devices for this learner.
                </p>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    New Password (min. 6 characters)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={customPassword}
                    onChange={(e) => {
                      setError(null);
                      setCustomPassword(e.target.value);
                    }}
                    placeholder="Enter temporary password..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                  />
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Resetting...' : 'Confirm Reset'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const EditLearnerModal: React.FC<{
  learner: LearnerItem | null;
  onClose: () => void;
  programOptions: string[];
  classRecords?: ClassRecordOption[];
  onSave: (
    id: string,
    input: EditLearnerInput,
    targetInstitutionId?: number
  ) => Promise<EditLearnerResult>;
}> = ({ learner, onClose, programOptions, classRecords = [], onSave }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [program, setProgram] = useState('General Program');
  const [classCode, setClassCode] = useState('Unassigned');
  const [status, setStatus] = useState<LearnerStatus>('Active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (learner) {
      setName(learner.name);
      setEmail(learner.email);
      setStudentId(learner.studentId);
      setProgram(learner.program || 'General Program');
      setClassCode(learner.classCode || 'Unassigned');
      setStatus(learner.status);
      setError(null);
    }
  }, [learner]);

  useEffect(() => {
    if (!learner) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [learner, isSubmitting, onClose]);

  const campusClasses = useMemo(() => {
    if (!learner) return [];
    const targetInst = learner.institutionId ?? 1;
    const names = new Set<string>();
    const list: string[] = [];
    for (const c of classRecords) {
      if ((c.institutionId ?? 1) !== targetInst) continue;
      const n = c.name.trim();
      if (n && !names.has(n.toLowerCase())) {
        names.add(n.toLowerCase());
        list.push(n);
      }
    }
    const current = (learner.classCode || '').trim();
    if (current && current.toLowerCase() !== 'unassigned' && !names.has(current.toLowerCase())) {
      list.unshift(current);
    }
    return list;
  }, [learner, classRecords]);

  const cleanPrograms = useMemo(() => {
    const set = new Set(programOptions.filter((p) => p && p !== 'All Programs'));
    if (learner?.program) set.add(learner.program);
    return Array.from(set);
  }, [programOptions, learner]);

  if (!learner) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!name.trim() || !email.trim() || !studentId.trim()) {
      setError('Name, email, and student ID are required.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await onSave(
        learner.id,
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          studentId: studentId.trim(),
          program,
          classCode: classCode || 'Unassigned',
          status,
        },
        learner.institutionId
      );
      if (!res.success) {
        setError(res.message || 'Failed to update learner.');
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Edit Learner Profile</h3>
              <p className="text-[11px] text-slate-400">
                Updates roster, login account email/status, and teacher class list together
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {learner.institutionName && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">
              <Building2 className="w-3.5 h-3.5" />
              <span>{learner.institutionName}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setError(null);
                  setName(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Student ID
              </label>
              <input
                type="text"
                required
                value={studentId}
                onChange={(e) => {
                  setError(null);
                  setStudentId(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Email Address (Login Email)
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setError(null);
                setEmail(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
            {email.trim().toLowerCase() !== learner.email.trim().toLowerCase() && (
              <p className="text-[10.5px] text-amber-700 mt-1">
                Changing the email updates this student&apos;s login address and revokes active sessions.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program
              </label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {cleanPrograms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class
              </label>
              <select
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Unassigned">Unassigned</option>
                {campusClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Account Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LearnerStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Active">Active</option>
              <option value="At Risk">At Risk</option>
              <option value="Inactive">Inactive (revokes student login)</option>
            </select>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


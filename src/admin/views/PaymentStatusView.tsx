import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  FileWarning,
  Plus,
  RefreshCw,
  Search,
  UploadCloud,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { uploadBinaryFile } from '../../lib/apiClient';
import { TransferProofPreviewModal } from '../../components/TransferProofPreviewModal';
import { B2bInvoiceModal } from '../../components/B2bInvoiceModal';
import { consumePaymentFocus } from '../lib/paymentFocus';

interface AdminPaymentRow {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  className: string;
  institutionName: string;
  studentCount: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentProofNote: string;
  proofFileId: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy: string | null;
  createdAt: string;
}

interface AdminProgramOption {
  id: string;
  code: string;
  name: string;
  unitPrice: number;
  currency: string;
  billingCycle: string;
}

interface AdminPaymentMethod {
  id: string;
  name: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
}

interface AdminClassOption {
  id: string;
  name: string;
  program: string;
  tutor: string;
}

function formatMoney(amount: number, currency = 'IDR'): string {
  if (amount <= 0) return 'Free';
  if (currency === 'USD') return `$${amount.toLocaleString('en-US')}`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export const PaymentStatusView: React.FC = () => {
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [programs, setPrograms] = useState<AdminProgramOption[]>([]);
  const [methods, setMethods] = useState<AdminPaymentMethod[]>([]);
  const [classes, setClasses] = useState<AdminClassOption[]>([]);
  const [registeredStudents, setRegisteredStudents] = useState(0);
  const [defaultInstName, setDefaultInstName] = useState('Universitas Sugeng Hartono (USH)');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [proofFilter, setProofFilter] = useState<'all' | 'missing' | 'uploaded'>('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewProofFileId, setPreviewProofFileId] = useState<string | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<AdminPaymentRow | null>(null);

  // Selected payment detail (step before / beside bukti upload)
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentRow | null>(null);

  // Proof upload modal for existing Pending row
  const [proofTarget, setProofTarget] = useState<AdminPaymentRow | null>(null);
  const [proofClassName, setProofClassName] = useState('');
  const [proofInstName, setProofInstName] = useState('');
  const [proofMethod, setProofMethod] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  // New class/cohort payment form state
  const [programCode, setProgramCode] = useState('GLORY');
  const [className, setClassName] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [studentCount, setStudentCount] = useState(1);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentProofNote, setPaymentProofNote] = useState('');
  const [newProofFile, setNewProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3500);
  };

  const openProofModal = (row: AdminPaymentRow) => {
    setProofTarget(row);
    setProofClassName(row.className || '');
    setProofInstName(row.institutionName || defaultInstName);
    setProofMethod(row.paymentMethod || methods[0]?.name || 'Bank Transfer');
    setProofNote(row.paymentProofNote || '');
    setProofFile(null);
  };

  const loadData = (opts?: { focusAfterLoad?: boolean }) => {
    setLoading(true);
    adminApi
      .getPayments()
      .then((res) => {
        if (res?.success && res.data) {
          const nextPayments: AdminPaymentRow[] = res.data.payments || [];
          setPayments(nextPayments);
          setRegisteredStudents(Number(res.data.registeredStudents || 0));
          const instName = res.data.defaultInstitutionName || 'Universitas Sugeng Hartono (USH)';
          setDefaultInstName(instName);
          if (!institutionName) setInstitutionName(instName);
          const progs: AdminProgramOption[] = res.data.programs || [];
          setPrograms(progs);
          if (progs.length > 0 && !progs.some((p) => p.code === programCode)) {
            setProgramCode(progs[0]!.code);
          }
          const meths: AdminPaymentMethod[] = res.data.paymentMethods || [];
          setMethods(meths);
          if (meths.length > 0 && !paymentMethod) {
            setPaymentMethod(meths[0]!.name);
          }
          setClasses(res.data.classes || []);

          if (opts?.focusAfterLoad) {
            const focus = consumePaymentFocus();
            if (focus) {
              const email = String(focus.email || '').trim().toLowerCase();
              const classNameFocus = String(focus.className || '').trim().toLowerCase();
              const match =
                nextPayments.find(
                  (p) =>
                    p.status === 'Pending' &&
                    email &&
                    p.studentEmail.toLowerCase() === email
                ) ||
                nextPayments.find(
                  (p) =>
                    p.status === 'Pending' &&
                    classNameFocus &&
                    p.className.toLowerCase() === classNameFocus
                ) ||
                nextPayments.find((p) => p.status === 'Pending');
              if (match) {
                setStatusFilter('Pending');
                setSelectedPayment(match);
                // Professional pattern: land on detail/selection only.
                // Admin must click "Input Bukti Transfer" — never auto-open modal.
                notify(
                  focus.source === 'learner-import'
                    ? 'Tagihan import siap. Cek rincian di panel kanan, lalu klik Input Bukti Transfer.'
                    : 'Tagihan learner baru siap. Cek rincian, lalu klik Input Bukti Transfer.'
                );
              } else {
                notify(
                  'Learner tersimpan, tetapi tagihan Pending belum ditemukan. Buat/submit pembayaran manual.'
                );
              }
            }
          }
        }
      })
      .catch(() => notify('Gagal memuat data pembayaran dari server.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData({ focusAfterLoad: true });
    // Intentionally once on mount (after add/import redirect).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.code === programCode) || null,
    [programs, programCode]
  );

  const estimatedTotal = useMemo(() => {
    const unit = selectedProgram?.unitPrice ?? 0;
    return unit * Math.max(1, Number(studentCount) || 1);
  }, [selectedProgram, studentCount]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      const hasProof = Boolean(p.proofFileId);
      if (proofFilter === 'missing' && hasProof) return false;
      if (proofFilter === 'uploaded' && !hasProof) return false;
      if (!q) return true;
      return (
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        p.institutionName.toLowerCase().includes(q) ||
        p.programCode.toLowerCase().includes(q) ||
        p.programName.toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, proofFilter, search]);

  const stats = useMemo(() => {
    const pending = payments.filter((p) => p.status === 'Pending').length;
    const approved = payments.filter((p) => p.status === 'Approved').length;
    const proofMissing = payments.filter((p) => !p.proofFileId).length;
    const proofUploaded = payments.filter((p) => Boolean(p.proofFileId)).length;
    // Unique learners from DB — NOT sum of invoice student_count (that double-counts batches).
    return {
      total: payments.length,
      totalStudents: registeredStudents,
      pending,
      approved,
      proofMissing,
      proofUploaded,
    };
  }, [payments, registeredStudents]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setSubmitting(true);
    try {
      let proofFileId: string | undefined;
      if (newProofFile) {
        const uploaded = await uploadBinaryFile(newProofFile, 'submissions');
        if (uploaded?.id) {
          proofFileId = String(uploaded.id);
        }
      }
      await adminApi.submitPayment({
        programCode,
        className: className.trim(),
        institutionName: institutionName.trim() || defaultInstName,
        studentCount: Math.max(1, Number(studentCount) || 1),
        studentName: studentName.trim() || undefined,
        studentEmail: studentEmail.trim() || undefined,
        paymentMethod: paymentMethod || 'Bank Transfer',
        paymentProofNote: paymentProofNote.trim() || undefined,
        proofFileId,
      });
      notify('Pengajuan pembayaran & bukti transfer berhasil dikirim. Menunggu ACC Superadmin.');
      setClassName('');
      setStudentCount(1);
      setStudentName('');
      setStudentEmail('');
      setPaymentProofNote('');
      setNewProofFile(null);
      setIsModalOpen(false);
      loadData();
    } catch {
      notify('Gagal mengirim pengajuan pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofTarget) return;
    setUploadingProof(true);
    try {
      let proofFileId: string | undefined;
      if (proofFile) {
        const uploaded = await uploadBinaryFile(proofFile, 'submissions');
        if (uploaded?.id) {
          proofFileId = String(uploaded.id);
        }
      }
      await adminApi.updatePaymentProof(proofTarget.id, {
        className: proofClassName.trim(),
        institutionName: proofInstName.trim(),
        paymentMethod: proofMethod,
        paymentProofNote: proofNote.trim(),
        proofFileId,
      });
      notify('Bukti transfer berhasil diunggah untuk verifikasi Superadmin.');
      setProofTarget(null);
      loadData();
    } catch {
      notify('Gagal mengunggah bukti transfer.');
    } finally {
      setUploadingProof(false);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">
              Payment Status &amp; Class Enrollment
            </h2>
            <p className="text-xs text-slate-500">
              Upload bukti transfer atas nama kelas &amp; institusi, lalu pantau status ACC Superadmin.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit Class / Cohort Payment</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Total Submissions</p>
          <p className="text-xl font-black text-slate-800 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Students Registered</p>
          <p className="text-xl font-black text-blue-600 mt-1">{stats.totalStudents}</p>
        </div>
        <button
          type="button"
          onClick={() => setProofFilter('missing')}
          className={`text-left rounded-2xl border p-4 shadow-xs cursor-pointer transition-colors ${
            proofFilter === 'missing'
              ? 'bg-rose-50 border-rose-200'
              : 'bg-white border-slate-100 hover:border-rose-100'
          }`}
        >
          <p className="text-[11px] font-bold text-slate-400">Belum Upload Bukti</p>
          <p className="text-xl font-black text-rose-600 mt-1">{stats.proofMissing}</p>
        </button>
        <button
          type="button"
          onClick={() => setProofFilter('uploaded')}
          className={`text-left rounded-2xl border p-4 shadow-xs cursor-pointer transition-colors ${
            proofFilter === 'uploaded'
              ? 'bg-sky-50 border-sky-200'
              : 'bg-white border-slate-100 hover:border-sky-100'
          }`}
        >
          <p className="text-[11px] font-bold text-slate-400">Sudah Upload Bukti</p>
          <p className="text-xl font-black text-sky-600 mt-1">{stats.proofUploaded}</p>
        </button>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Pending Superadmin ACC</p>
          <p className="text-xl font-black text-amber-600 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Approved (Access Active)</p>
          <p className="text-xl font-black text-emerald-600 mt-1">{stats.approved}</p>
        </div>
      </div>

      {/* Table + Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200/70">
                {(['all', 'Pending', 'Approved', 'Rejected'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      statusFilter === tab
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kelas, institusi, program..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mr-1">
                Bukti transfer
              </span>
              {(
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'missing', label: 'Belum upload' },
                  { key: 'uploaded', label: 'Sudah upload' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setProofFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors border ${
                    proofFilter === tab.key
                      ? tab.key === 'missing'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : tab.key === 'uploaded'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-white text-slate-700 border-slate-200 shadow-xs'
                      : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-2.5 px-3">Class &amp; Institution</th>
                  <th className="py-2.5 px-3">Student / Batch</th>
                  <th className="py-2.5 px-3">Program</th>
                  <th className="py-2.5 px-3 text-center">Students</th>
                  <th className="py-2.5 px-3 text-right">Total Amount</th>
                  <th className="py-2.5 px-3 text-center">Bukti</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Loading payment status...
                    </td>
                  </tr>
                ) : filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Belum ada data pembayaran. Import siswa di menu Learners atau klik{' '}
                      <strong>Submit Class / Cohort Payment</strong>.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => {
                    const isSelected = selectedPayment?.id === p.id;
                    const hasProof = Boolean(p.proofFileId);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPayment(p)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/80' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-800">{p.className || '-'}</p>
                          <p className="text-[11px] text-slate-400">{p.institutionName}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">{p.studentName}</p>
                          <p className="text-[11px] text-slate-400">{p.studentEmail}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                            {p.programCode}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3 text-slate-400" />
                            {p.studentCount}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-slate-800 tabular-nums">
                          {formatMoney(p.amount, p.currency)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {hasProof ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-sky-50 text-sky-700">
                              <FileCheck2 className="w-3 h-3" />
                              Sudah upload
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-50 text-rose-700">
                              <FileWarning className="w-3 h-3" />
                              Belum upload
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                              p.status === 'Approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : p.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {p.status === 'Approved' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : p.status === 'Rejected' ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {p.status === 'Pending' ? 'Pending ACC' : p.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInvoiceTarget(p);
                              }}
                              title="Cetak Invoice / Kwitansi PDF"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              <span>{p.status === 'Approved' ? 'Kwitansi' : 'Invoice'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPayment(p);
                                if (p.status === 'Pending') openProofModal(p);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                hasProof
                                  ? 'bg-sky-50 hover:bg-sky-100 text-sky-700'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                              }`}
                            >
                              {p.status === 'Pending' ? (
                                <>
                                  <UploadCloud className="w-3 h-3" />
                                  <span>{hasProof ? 'Update Bukti' : 'Upload Bukti'}</span>
                                </>
                              ) : (
                                <span>Lihat Rincian</span>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3 xl:sticky xl:top-4">
          <h3 className="text-xs font-extrabold text-slate-800">Rincian Pembayaran</h3>
          {!selectedPayment ? (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Pilih baris tagihan di tabel untuk melihat detail status, lalu input bukti transfer
              jika status masih Pending ACC.
            </p>
          ) : (
            <>
              <dl className="space-y-2 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Kelas</dt>
                  <dd className="font-bold text-slate-800 text-right">{selectedPayment.className || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Institusi</dt>
                  <dd className="font-medium text-slate-700 text-right">
                    {selectedPayment.institutionName || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Siswa / Batch</dt>
                  <dd className="font-medium text-slate-700 text-right">{selectedPayment.studentName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-700 text-right truncate max-w-[160px]">
                    {selectedPayment.studentEmail}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Program</dt>
                  <dd className="font-bold text-blue-700">{selectedPayment.programCode}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Jumlah siswa</dt>
                  <dd className="font-bold text-slate-800">{selectedPayment.studentCount}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Total tagihan</dt>
                  <dd className="font-extrabold text-slate-900 tabular-nums">
                    {formatMoney(selectedPayment.amount, selectedPayment.currency)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Metode</dt>
                  <dd className="font-medium text-slate-700">{selectedPayment.paymentMethod}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Status ACC</dt>
                  <dd
                    className={`font-bold ${
                      selectedPayment.status === 'Approved'
                        ? 'text-emerald-700'
                        : selectedPayment.status === 'Rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {selectedPayment.status === 'Pending' ? 'Pending ACC' : selectedPayment.status}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 items-center">
                  <dt className="text-slate-500">Bukti transfer</dt>
                  <dd>
                    {selectedPayment.proofFileId ? (
                      <span className="inline-flex items-center gap-1 font-bold text-sky-700">
                        <FileCheck2 className="w-3 h-3" />
                        Sudah upload
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                        <FileWarning className="w-3 h-3" />
                        Belum upload
                      </span>
                    )}
                  </dd>
                </div>
                {selectedPayment.paymentProofNote ? (
                  <div>
                    <dt className="text-slate-500 mb-0.5">Catatan bukti</dt>
                    <dd className="font-medium text-slate-700">{selectedPayment.paymentProofNote}</dd>
                  </div>
                ) : null}
              </dl>

              {selectedPayment.proofFileId ? (
                <button
                  type="button"
                  onClick={() => setPreviewProofFileId(selectedPayment.proofFileId)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 text-[11px] font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Lihat bukti tersimpan
                </button>
              ) : (
                <p className="text-[10.5px] text-rose-600/80 leading-relaxed bg-rose-50 rounded-xl px-3 py-2">
                  Belum ada file bukti transfer. Upload dulu sebelum menunggu ACC Superadmin.
                </p>
              )}

              {selectedPayment.status === 'Pending' ? (
                <button
                  type="button"
                  onClick={() => openProofModal(selectedPayment)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer ${
                    selectedPayment.proofFileId
                      ? 'bg-sky-600 hover:bg-sky-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  {selectedPayment.proofFileId ? 'Update Bukti Transfer' : 'Input Bukti Transfer'}
                </button>
              ) : (
                <p className="text-[10.5px] text-slate-400 leading-relaxed">
                  Tagihan ini sudah {selectedPayment.status.toLowerCase()} oleh Superadmin. Bukti
                  tidak bisa diubah dari sini.
                </p>
              )}
            </>
          )}
        </aside>
      </div>

      {/* Upload / Update Transfer Proof Modal */}
      {proofTarget && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProof}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Input Bukti Transfer
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tagihan: {formatMoney(proofTarget.amount, proofTarget.currency)} ({proofTarget.studentCount} siswa)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Atas Nama Institusi *
              </label>
              <input
                type="text"
                required
                value={proofInstName}
                onChange={(e) => setProofInstName(e.target.value)}
                placeholder="e.g. Universitas Sugeng Hartono (USH)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Atas Nama Kelas *
                </label>
                <input
                  type="text"
                  required
                  value={proofClassName}
                  onChange={(e) => setProofClassName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Jenis Payment
                </label>
                <select
                  value={proofMethod}
                  onChange={(e) => setProofMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {methods.length > 0 ? (
                    methods.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.accountNumber ? `(${m.accountNumber})` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="Bank Transfer">Bank Transfer</option>
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Catatan / No. Referensi Transfer
              </label>
              <input
                type="text"
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                placeholder="e.g. Transfer BCA #889911 a.n. Kampus USH"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                File Bukti Transfer (JPG / PNG / PDF)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProofTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingProof}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
              >
                {uploadingProof ? 'Uploading...' : 'Simpan Bukti Transfer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submit Class / Cohort Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Submit Class / Cohort Payment
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ajukan pembayaran beserta bukti transfer atas nama kelas &amp; institusi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Atas Nama Institusi *
              </label>
              <input
                type="text"
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                placeholder="e.g. Universitas Sugeng Hartono (USH)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Program *
                </label>
                <select
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {programs.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.name} ({formatMoney(p.unitPrice, p.currency)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Atas Nama Kelas / Angkatan *
                </label>
                <input
                  type="text"
                  required
                  list="admin-class-suggestions"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. Angkatan 2026 - A"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
                <datalist id="admin-class-suggestions">
                  {classes.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Jumlah Siswa yang Didaftarkan *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={studentCount}
                  onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {methods.length > 0 ? (
                    methods.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.accountNumber ? `(${m.accountNumber})` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="Bank Transfer">Bank Transfer</option>
                  )}
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-emerald-900">Estimasi Total Pembayaran</p>
                <p className="text-[11px] text-emerald-700">
                  {formatMoney(selectedProgram?.unitPrice ?? 0, selectedProgram?.currency)} ×{' '}
                  {studentCount} siswa
                </p>
              </div>
              <p className="text-sm font-black text-emerald-700">
                {formatMoney(estimatedTotal, selectedProgram?.currency)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  PIC / Student Name (Opsional)
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Kosongkan jika 1 kelas/angkatan"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  PIC / Student Email (Opsional)
                </label>
                <input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="e.g. rina@student.ush.ac.id"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Catatan / No. Referensi Transfer
              </label>
              <input
                type="text"
                value={paymentProofNote}
                onChange={(e) => setPaymentProofNote(e.target.value)}
                placeholder="e.g. Transfer BCA #889911 a.n. Kampus USH"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                File Bukti Transfer (JPG / PNG / PDF)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setNewProofFile(e.target.files?.[0] || null)}
                className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit for Superadmin ACC'}
              </button>
            </div>
          </form>
        </div>
      )}

      <TransferProofPreviewModal
        fileId={previewProofFileId}
        onClose={() => setPreviewProofFileId(null)}
      />

      <B2bInvoiceModal
        payment={invoiceTarget}
        bankAccount={
          methods.find((m) => m.name === invoiceTarget?.paymentMethod) || methods[0] || null
        }
        onClose={() => setInvoiceTarget(null)}
      />
    </div>
  );
};

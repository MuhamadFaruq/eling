import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';

interface AdminPaymentRow {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  className: string;
  studentCount: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentProofNote: string;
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
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [programCode, setProgramCode] = useState('GLORY');
  const [className, setClassName] = useState('');
  const [studentCount, setStudentCount] = useState(1);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentProofNote, setPaymentProofNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3500);
  };

  const loadData = () => {
    setLoading(true);
    adminApi
      .getPayments()
      .then((res) => {
        if (res?.success && res.data) {
          setPayments(res.data.payments || []);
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
        }
      })
      .catch(() => notify('Gagal memuat data pembayaran dari server.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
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
      if (!q) return true;
      return (
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        p.programCode.toLowerCase().includes(q) ||
        p.programName.toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, search]);

  const stats = useMemo(() => {
    const totalStudents = payments.reduce((sum, p) => sum + Number(p.studentCount || 1), 0);
    const pending = payments.filter((p) => p.status === 'Pending').length;
    const approved = payments.filter((p) => p.status === 'Approved').length;
    return { total: payments.length, totalStudents, pending, approved };
  }, [payments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setSubmitting(true);
    try {
      await adminApi.submitPayment({
        programCode,
        className: className.trim(),
        studentCount: Math.max(1, Number(studentCount) || 1),
        studentName: studentName.trim() || undefined,
        studentEmail: studentEmail.trim() || undefined,
        paymentMethod: paymentMethod || 'Bank Transfer',
        paymentProofNote: paymentProofNote.trim() || undefined,
      });
      notify('Pengajuan pembayaran berhasil dikirim. Menunggu ACC Superadmin.');
      setClassName('');
      setStudentCount(1);
      setStudentName('');
      setStudentEmail('');
      setPaymentProofNote('');
      setIsModalOpen(false);
      loadData();
    } catch {
      notify('Gagal mengirim pengajuan pembayaran.');
    } finally {
      setSubmitting(false);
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
              Pantau status pembayaran per siswa, per kelas, atau per angkatan yang menunggu ACC Superadmin.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Total Submissions</p>
          <p className="text-xl font-black text-slate-800 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Students Registered</p>
          <p className="text-xl font-black text-blue-600 mt-1">{stats.totalStudents}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Pending Superadmin ACC</p>
          <p className="text-xl font-black text-amber-600 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400">Approved (Access Active)</p>
          <p className="text-xl font-black text-emerald-600 mt-1">{stats.approved}</p>
        </div>
      </div>

      {/* Table Panel */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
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
              placeholder="Cari kelas, siswa, program..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                <th className="py-2.5 px-3">Class / Cohort</th>
                <th className="py-2.5 px-3">Student / Batch</th>
                <th className="py-2.5 px-3">Program</th>
                <th className="py-2.5 px-3 text-center">Students</th>
                <th className="py-2.5 px-3 text-right">Total Amount</th>
                <th className="py-2.5 px-3">Method &amp; Note</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Loading payment status...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Belum ada data pembayaran. Daftarkan siswa di menu Learners atau klik{' '}
                    <strong>Submit Class / Cohort Payment</strong>.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-800">
                      {p.className || '-'}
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
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-700">{p.paymentMethod}</p>
                      {p.paymentProofNote && (
                        <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {p.paymentProofNote}
                        </p>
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submit Class / Cohort Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Submit Class / Cohort Payment
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ajukan pembayaran untuk 1 kelas atau 1 angkatan sekaligus.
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
                  Class / Cohort Name *
                </label>
                <input
                  type="text"
                  required
                  list="admin-class-suggestions"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. GE-A1 atau Angkatan 2026"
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
                Bukti / Catatan Pembayaran (Opsional)
              </label>
              <input
                type="text"
                value={paymentProofNote}
                onChange={(e) => setPaymentProofNote(e.target.value)}
                placeholder="e.g. Transfer BCA #889911 a.n. Kampus USH"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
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
    </div>
  );
};

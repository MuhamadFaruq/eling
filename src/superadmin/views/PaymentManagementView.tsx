import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  DataTable,
  FilterBar,
  KpiGrid,
  PageHero,
  Pagination,
  Panel,
  SuperadminPage,
  TabBar,
  useToast,
} from './ui';
import { useTableControls } from '../controllers/useTableControls';
import { superadminApi } from '../services/superadminApi';
import { TransferProofPreviewModal } from '../../components/TransferProofPreviewModal';

interface PaymentRecord {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  className?: string;
  institutionName?: string;
  studentCount?: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentProofNote: string;
  proofFileId?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

interface PaymentMethodItem {
  id: string;
  name: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
  isActive: boolean;
}

type PaymentTab = 'all' | 'Pending' | 'Approved' | 'Rejected' | 'methods';

function formatMoney(amount: number, currency = 'IDR'): string {
  if (amount <= 0) return 'Free';
  if (currency === 'USD') return `$${amount.toLocaleString('en-US')}`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export const PaymentManagementView: React.FC<{ mode?: 'payments' | 'methods' }> = ({
  mode = 'payments',
}) => {
  const notify = useToast();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [methods, setMethods] = useState<PaymentMethodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PaymentTab>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isMethodOpen, setIsMethodOpen] = useState(false);
  const [previewProofFileId, setPreviewProofFileId] = useState<string | null>(null);

  // Add payment form state
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [programCode, setProgramCode] = useState('GLORY');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentProofNote, setPaymentProofNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Add payment method form state
  const [methodName, setMethodName] = useState('');
  const [methodAccNo, setMethodAccNo] = useState('');
  const [methodHolder, setMethodHolder] = useState('');
  const [methodInstr, setMethodInstr] = useState('');
  const [savingMethod, setSavingMethod] = useState(false);

  const loadAll = () => {
    setLoading(true);
    Promise.all([superadminApi.getPayments(), superadminApi.getPaymentMethods()])
      .then(([payRes, methRes]) => {
        if (payRes?.success && Array.isArray(payRes.data)) {
          setPayments(payRes.data);
        }
        if (methRes?.success && Array.isArray(methRes.data)) {
          setMethods(methRes.data);
          const firstActive = methRes.data.find((m: PaymentMethodItem) => m.isActive);
          if (firstActive && !paymentMethod) {
            setPaymentMethod(firstActive.name);
          }
        }
      })
      .catch(() => notify('Failed to load payment records.', 'info'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const kpis = useMemo(() => {
    const pending = payments.filter((p) => p.status === 'Pending').length;
    const approved = payments.filter((p) => p.status === 'Approved');
    const rejected = payments.filter((p) => p.status === 'Rejected').length;
    const totalRevenueIdr = approved
      .filter((p) => p.currency !== 'USD')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      total: payments.length.toLocaleString('en-US'),
      pending: pending.toLocaleString('en-US'),
      approved: approved.length.toLocaleString('en-US'),
      rejected: rejected.toLocaleString('en-US'),
      revenue: `Rp ${totalRevenueIdr.toLocaleString('id-ID')}`,
    };
  }, [payments]);

  const table = useTableControls({
    rows: payments,
    getRowId: (r) => r.id,
    initialPageSize: 10,
    matches: (row, q) => {
      if (activeTab !== 'all' && activeTab !== 'methods' && row.status !== activeTab) return false;
      if (!q) return true;
      const needle = q.toLowerCase();
      return (
        row.studentName.toLowerCase().includes(needle) ||
        row.studentEmail.toLowerCase().includes(needle) ||
        row.programCode.toLowerCase().includes(needle) ||
        row.programName.toLowerCase().includes(needle) ||
        row.paymentProofNote.toLowerCase().includes(needle)
      );
    },
  });

  const handleApprove = async (item: PaymentRecord) => {
    try {
      await superadminApi.approvePayment(item.id);
      notify(
        `Payment approved for ${item.studentName}. Course access (${item.programCode}) is now unlocked!`,
        'success'
      );
      loadAll();
    } catch {
      notify('Failed to approve payment.', 'info');
    }
  };

  const handleReject = async (item: PaymentRecord) => {
    try {
      await superadminApi.rejectPayment(item.id);
      notify(`Payment rejected for ${item.studentName}. Course access revoked.`, 'info');
      loadAll();
    } catch {
      notify('Failed to reject payment.', 'info');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentEmail.trim()) return;
    setSaving(true);
    try {
      await superadminApi.createPayment({
        studentName: studentName.trim(),
        studentEmail: studentEmail.trim(),
        programCode,
        paymentMethod: paymentMethod || 'Bank Transfer',
        paymentProofNote: paymentProofNote.trim(),
      });
      notify('Payment record created (Pending ACC).', 'success');
      setStudentName('');
      setStudentEmail('');
      setPaymentProofNote('');
      setIsAddOpen(false);
      loadAll();
    } catch {
      notify('Failed to create payment record.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!methodName.trim()) return;
    setSavingMethod(true);
    try {
      await superadminApi.createPaymentMethod({
        name: methodName.trim(),
        accountNumber: methodAccNo.trim(),
        accountHolder: methodHolder.trim(),
        instructions: methodInstr.trim(),
      });
      notify(`Payment method "${methodName.trim()}" added.`, 'success');
      setMethodName('');
      setMethodAccNo('');
      setMethodHolder('');
      setMethodInstr('');
      setIsMethodOpen(false);
      loadAll();
    } catch {
      notify('Failed to add payment method.', 'info');
    } finally {
      setSavingMethod(false);
    }
  };

  const activeMethods = methods.filter((m) => m.isActive);

  const isMethodsOnly = mode === 'methods';

  return (
    <SuperadminPage>
      <PageHero
        title={isMethodsOnly ? 'Payment Types & Accounts' : 'Payments & Course Access'}
        description={
          isMethodsOnly
            ? 'Manage bank accounts, Virtual Accounts, QRIS, and payment methods offered for program enrollment.'
            : 'Verify student program payments and approve (ACC) access to LearnSpace courses.'
        }
        image="/image/hero_laptop.webp"
        imageAlt="Payments and Course Access"
        icon={isMethodsOnly ? <Building2 className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            {!isMethodsOnly && (
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Payment</span>
              </button>
            )}
          </div>
        }
      />

      {!isMethodsOnly && (
        <KpiGrid
          items={[
            {
              label: 'Total Transactions',
              value: kpis.total,
              icon: <CreditCard />,
              tone: 'blue',
              trend: { direction: 'up', value: 'Live DB', text: 'all enrollments', tone: 'blue' },
            },
            {
              label: 'Pending ACC',
              value: kpis.pending,
              icon: <Clock />,
              tone: 'amber',
              trend: { direction: 'up', value: 'Needs review', text: 'awaiting approval', tone: 'amber' },
            },
            {
              label: 'Approved (Access Active)',
              value: kpis.approved,
              icon: <CheckCircle2 />,
              tone: 'green',
              trend: { direction: 'up', value: 'Unlocked', text: 'LearnSpace enabled', tone: 'green' },
            },
            {
              label: 'Approved Revenue (IDR)',
              value: kpis.revenue,
              icon: <Wallet />,
              tone: 'teal',
              trend: { direction: 'up', value: `${methods.length} methods`, text: 'paid total', tone: 'teal' },
            },
          ]}
        />
      )}

      <Panel className="space-y-4">
        {!isMethodsOnly && (
          <TabBar
            ariaLabel="Filter payments by approval status"
            tabs={[
              { key: 'all', label: `All (${payments.length})`, icon: <CreditCard /> },
              {
                key: 'Pending',
                label: `Pending ACC (${payments.filter((p) => p.status === 'Pending').length})`,
                icon: <Clock />,
              },
              {
                key: 'Approved',
                label: `Approved (${payments.filter((p) => p.status === 'Approved').length})`,
                icon: <CheckCircle2 />,
              },
              {
                key: 'Rejected',
                label: `Rejected (${payments.filter((p) => p.status === 'Rejected').length})`,
                icon: <XCircle />,
              },
            ]}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k as PaymentTab);
              table.resetPage();
            }}
          />
        )}

        {isMethodsOnly ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-600">
                Configured Payment Methods ({methods.length})
              </p>
              <button
                type="button"
                onClick={() => setIsMethodOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Payment Type</span>
              </button>
            </div>
            {methods.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                <p className="font-bold text-slate-700">No payment types configured yet</p>
                <p className="mt-1">
                  Click <strong>Add Payment Type</strong> to add bank transfer accounts, VA, QRIS, or campus cash payment options.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {methods.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800">{m.name}</span>
                        <Badge tone={m.isActive ? 'green' : 'slate'}>
                          {m.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      {m.accountNumber && (
                        <p className="text-xs font-mono font-bold text-blue-700">
                          {m.accountNumber}
                        </p>
                      )}
                      {m.accountHolder && (
                        <p className="text-[11px] text-slate-600">a.n. {m.accountHolder}</p>
                      )}
                      {m.instructions && (
                        <p className="text-[11px] text-slate-400">{m.instructions}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={async () => {
                          await superadminApi.togglePaymentMethod(m.id);
                          loadAll();
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        {m.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await superadminApi.deletePaymentMethod(m.id);
                          notify(`Deleted "${m.name}".`, 'info');
                          loadAll();
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete payment method"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <FilterBar
              search={{
                value: table.search,
                onChange: (v: string) => {
                  table.setSearch(v);
                  table.resetPage();
                },
                placeholder: 'Search student name, email, program, or note...',
              }}
              filters={[]}
              activeFilterCount={0}
              onClear={() => {
                table.setSearch('');
                table.resetPage();
              }}
            />

            <DataTable
              caption="Program payments and access approvals"
              rows={loading ? [] : table.visibleRows}
              getRowId={(r) => r.id}
              getRowLabel={(r) => `${r.studentName} - ${r.programCode}`}
              emptyState={
                <div className="py-8 text-center text-xs text-slate-500">
                  <p className="font-bold text-slate-700">
                    {loading ? 'Loading payments...' : 'No payment records found'}
                  </p>
                  <p className="mt-1">
                    When Admin enrolls a learner into a program or Superadmin records a payment, it
                    appears here for ACC.
                  </p>
                </div>
              }
              columns={[
                {
                  key: 'student',
                  header: 'Student',
                  render: (r) => (
                    <div className="leading-tight">
                      <p className="font-bold text-slate-800">{r.studentName}</p>
                      <p className="text-[11px] text-slate-400">{r.studentEmail}</p>
                    </div>
                  ),
                },
                {
                  key: 'program',
                  header: 'Program, Class & Institution',
                  render: (r) => (
                    <div className="leading-tight">
                      <Badge tone="blue">{r.programCode}</Badge>
                      <p className="text-[11px] font-semibold text-slate-700 mt-0.5">
                        {r.className ? `${r.className} · ` : ''}
                        {r.studentCount ?? 1} siswa
                      </p>
                      {r.institutionName && (
                        <p className="text-[10.5px] text-slate-400">{r.institutionName}</p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  align: 'right',
                  render: (r) => (
                    <span className="font-extrabold text-slate-800 tabular-nums">
                      {formatMoney(r.amount, r.currency)}
                    </span>
                  ),
                },
                {
                  key: 'method',
                  header: 'Method & Proof',
                  render: (r) => (
                    <div className="leading-tight max-w-[220px] space-y-0.5">
                      <p className="text-xs font-semibold text-slate-700">{r.paymentMethod}</p>
                      {r.paymentProofNote && (
                        <p className="text-[11px] text-slate-400 truncate">{r.paymentProofNote}</p>
                      )}
                      {r.proofFileId && (
                        <button
                          type="button"
                          onClick={() => setPreviewProofFileId(r.proofFileId || null)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          <span>Lihat Bukti</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status & Access',
                  align: 'center',
                  render: (r) => (
                    <div className="flex flex-col items-center gap-0.5">
                      <Badge
                        tone={
                          r.status === 'Approved'
                            ? 'green'
                            : r.status === 'Rejected'
                              ? 'red'
                              : 'amber'
                        }
                      >
                        {r.status}
                      </Badge>
                      {r.reviewedBy && (
                        <span className="text-[10px] text-slate-400">by {r.reviewedBy}</span>
                      )}
                    </div>
                  ),
                },
              ]}
              rowActions={(r) => [
                ...(r.status !== 'Approved'
                  ? [{ label: 'ACC / Approve Access', onClick: () => handleApprove(r) }]
                  : []),
                ...(r.status !== 'Rejected'
                  ? [{ label: 'Reject / Revoke', danger: true, onClick: () => handleReject(r) }]
                  : []),
              ]}
            />

            <Pagination
              from={table.from}
              to={table.to}
              total={table.total}
              noun="payments"
              page={table.page}
              pageCount={table.pageCount}
              onPageChange={table.setPage}
              pageSize={table.pageSize}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={table.setPageSize}
            />
          </>
        )}
      </Panel>

      {/* Add Payment Type Modal */}
      {isMethodOpen && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMethod}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-800">Add Payment Type / Method</h3>
              <button
                type="button"
                onClick={() => setIsMethodOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Payment Type Name *
              </label>
              <input
                type="text"
                required
                value={methodName}
                onChange={(e) => setMethodName(e.target.value)}
                placeholder="e.g. Transfer Bank BCA, QRIS ELINGWAY, Mandiri VA"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Account / VA Number
                </label>
                <input
                  type="text"
                  value={methodAccNo}
                  onChange={(e) => setMethodAccNo(e.target.value)}
                  placeholder="e.g. 1234567890"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Account Holder
                </label>
                <input
                  type="text"
                  value={methodHolder}
                  onChange={(e) => setMethodHolder(e.target.value)}
                  placeholder="e.g. Yayasan ELINGWAY"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={methodInstr}
                onChange={(e) => setMethodInstr(e.target.value)}
                placeholder="e.g. Kirim bukti transfer ke admin sebelum ACC..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsMethodOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMethod}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
              >
                {savingMethod ? 'Saving...' : 'Save Payment Type'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Payment Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-800">Record Student Payment</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Student Name *
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Rina Wijaya"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Student Email *
              </label>
              <input
                type="email"
                required
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="e.g. rina@student.ush.ac.id"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
                <select
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="SHINE">SHINE</option>
                  <option value="GLORY">GLORY</option>
                  <option value="TRIUMPH">TRIUMPH</option>
                  <option value="EXCLUSIVE">EXCLUSIVE</option>
                </select>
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
                  {activeMethods.length > 0 ? (
                    activeMethods.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="QRIS">QRIS</option>
                      <option value="Cash / Campus">Cash / Campus</option>
                    </>
                  )}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Proof / Note (Optional)
              </label>
              <input
                type="text"
                value={paymentProofNote}
                onChange={(e) => setPaymentProofNote(e.target.value)}
                placeholder="e.g. Transfer BCA #12345"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      <TransferProofPreviewModal
        fileId={previewProofFileId}
        onClose={() => setPreviewProofFileId(null)}
      />
    </SuperadminPage>
  );
};

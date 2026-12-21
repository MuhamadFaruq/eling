import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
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
import { B2bInvoiceModal } from '../../components/B2bInvoiceModal';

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
  const [programFilter, setProgramFilter] = useState('All');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isMethodOpen, setIsMethodOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<PaymentRecord | null>(null);
  const [detailTarget, setDetailTarget] = useState<PaymentRecord | null>(null);
  const [deleteMethodTarget, setDeleteMethodTarget] = useState<PaymentMethodItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewProofFileId, setPreviewProofFileId] = useState<string | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<PaymentRecord | null>(null);

  // Add payment form state
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [programCode, setProgramCode] = useState('GLORY');
  const [customAmount, setCustomAmount] = useState('');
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
      .catch(() => notify('Failed to load payment records.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || busyId || saving || savingMethod) return;
      if (deleteMethodTarget) {
        setDeleteMethodTarget(null);
      } else if (rejectTarget) {
        setRejectTarget(null);
      } else if (detailTarget) {
        setDetailTarget(null);
      } else if (isAddOpen) {
        setIsAddOpen(false);
      } else if (isMethodOpen) {
        setIsMethodOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busyId, saving, savingMethod, deleteMethodTarget, rejectTarget, detailTarget, isAddOpen, isMethodOpen]);

  const programOptions = useMemo(() => {
    const base = ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE'];
    const set = new Set<string>(base);
    for (const p of payments) {
      const code = String(p.programCode || '').trim().toUpperCase();
      if (code) set.add(code);
    }
    return Array.from(set);
  }, [payments]);

  const institutionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of payments) {
      const name = String(p.institutionName || '').trim();
      if (name) set.add(name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [payments]);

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
      if (programFilter !== 'All' && row.programCode !== programFilter) return false;
      if (institutionFilter !== 'All' && (row.institutionName || '') !== institutionFilter) {
        return false;
      }
      if (!q) return true;
      const needle = q.toLowerCase();
      return (
        row.studentName.toLowerCase().includes(needle) ||
        row.studentEmail.toLowerCase().includes(needle) ||
        row.programCode.toLowerCase().includes(needle) ||
        row.programName.toLowerCase().includes(needle) ||
        (row.institutionName || '').toLowerCase().includes(needle) ||
        row.paymentProofNote.toLowerCase().includes(needle)
      );
    },
  });

  const activeFilterCount =
    (programFilter !== 'All' ? 1 : 0) + (institutionFilter !== 'All' ? 1 : 0);

  const handleApprove = async (item: PaymentRecord) => {
    setBusyId(item.id);
    try {
      const res = await superadminApi.approvePayment(item.id);
      if (res && res.success === false) {
        notify(res.message || 'Failed to approve payment.', 'error');
        return;
      }
      notify(
        `Payment approved for ${item.studentName}. Course access (${item.programCode}) is now unlocked!`,
        'success'
      );
      loadAll();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to approve payment.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      const res = await superadminApi.rejectPayment(rejectTarget.id);
      if (res && res.success === false) {
        notify(res.message || 'Failed to reject payment.', 'error');
        return;
      }
      notify(
        `Payment rejected for ${rejectTarget.studentName}. Course access revoked.`,
        'info'
      );
      setRejectTarget(null);
      loadAll();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to reject payment.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteMethod = async () => {
    if (!deleteMethodTarget) return;
    setBusyId(deleteMethodTarget.id);
    try {
      const res = await superadminApi.deletePaymentMethod(deleteMethodTarget.id);
      if (res && res.success === false) {
        notify(res.message || 'Failed to delete payment method.', 'error');
        return;
      }
      notify(`Deleted "${deleteMethodTarget.name}".`, 'success');
      setDeleteMethodTarget(null);
      loadAll();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to delete payment method.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentEmail.trim()) return;
    setSaving(true);
    try {
      const parsedAmount = customAmount.trim() !== '' ? Number(customAmount) : undefined;
      const res = await superadminApi.createPayment({
        studentName: studentName.trim(),
        studentEmail: studentEmail.trim(),
        programCode,
        ...(parsedAmount !== undefined && Number.isFinite(parsedAmount) && parsedAmount >= 0
          ? { amount: parsedAmount }
          : {}),
        paymentMethod: paymentMethod || 'Bank Transfer',
        paymentProofNote: paymentProofNote.trim(),
      });
      if (res && res.success === false) {
        notify(res.message || 'Failed to create payment record.', 'error');
        return;
      }
      notify('Payment record created (Pending ACC).', 'success');
      setStudentName('');
      setStudentEmail('');
      setCustomAmount('');
      setPaymentProofNote('');
      setIsAddOpen(false);
      loadAll();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to create payment record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!methodName.trim()) return;
    setSavingMethod(true);
    try {
      const res = await superadminApi.createPaymentMethod({
        name: methodName.trim(),
        accountNumber: methodAccNo.trim(),
        accountHolder: methodHolder.trim(),
        instructions: methodInstr.trim(),
      });
      if (res && res.success === false) {
        notify(res.message || 'Failed to add payment method.', 'error');
        return;
      }
      notify(`Payment method "${methodName.trim()}" added.`, 'success');
      setMethodName('');
      setMethodAccNo('');
      setMethodHolder('');
      setMethodInstr('');
      setIsMethodOpen(false);
      loadAll();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to add payment method.', 'error');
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
              <>
                <button
                  type="button"
                  onClick={() => {
                    downloadCsv(
                      'elingway-payments.csv',
                      [
                        'Student Name',
                        'Email',
                        'Program',
                        'Class',
                        'Institution',
                        'Students',
                        'Amount',
                        'Method',
                        'Status',
                      ],
                      payments.map((p) => [
                        p.studentName,
                        p.studentEmail,
                        p.programCode,
                        p.className || '-',
                        p.institutionName || '-',
                        String(p.studentCount ?? 1),
                        formatMoney(p.amount, p.currency),
                        p.paymentMethod,
                        p.status,
                      ]),
                    );
                    notify(`Exported ${payments.length} payment record(s) to CSV.`, 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record Payment</span>
                </button>
              </>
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
                          try {
                            const res = await superadminApi.togglePaymentMethod(m.id);
                            if (res && res.success === false) {
                              notify(res.message || 'Failed to update payment method.', 'error');
                              return;
                            }
                            notify(
                              `"${m.name}" ${m.isActive ? 'deactivated' : 'activated'}.`,
                              'success',
                            );
                            loadAll();
                          } catch {
                            notify('Failed to update payment method.', 'error');
                          }
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        {m.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteMethodTarget(m)}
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
                placeholder: 'Search student name, email, program, institution, or note...',
              }}
              filters={[
                {
                  id: 'program',
                  label: 'Program',
                  value: programFilter,
                  options: [
                    { value: 'All', label: 'All Programs' },
                    ...programOptions.map((code) => ({ value: code, label: code })),
                  ],
                  onChange: (v) => {
                    setProgramFilter(v);
                    table.resetPage();
                  },
                },
                ...(institutionOptions.length > 0
                  ? [
                      {
                        id: 'institution',
                        label: 'Institution',
                        value: institutionFilter,
                        options: [
                          { value: 'All', label: 'All Institutions' },
                          ...institutionOptions.map((name) => ({ value: name, label: name })),
                        ],
                        onChange: (v: string) => {
                          setInstitutionFilter(v);
                          table.resetPage();
                        },
                      },
                    ]
                  : []),
              ]}
              activeFilterCount={activeFilterCount}
              onClear={() => {
                table.setSearch('');
                setProgramFilter('All');
                setInstitutionFilter('All');
                table.resetPage();
              }}
            />

            <DataTable
              caption="Program payments and access approvals"
              rows={loading ? [] : table.visibleRows}
              getRowId={(r) => r.id}
              getRowLabel={(r) => `${r.studentName} - ${r.programCode}`}
              onRowClick={(r) => setDetailTarget(r)}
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
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewProofFileId(r.proofFileId || null);
                          }}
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
                    <div className="flex flex-col items-center gap-1">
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
                      {r.status === 'Pending' && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApprove(r);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{busyId === r.id ? 'ACC...' : 'ACC'}</span>
                        </button>
                      )}
                      {r.reviewedBy && (
                        <span className="text-[10px] text-slate-400">by {r.reviewedBy}</span>
                      )}
                    </div>
                  ),
                },
              ]}
              rowActions={(r) => [
                { label: 'View Details', onClick: () => setDetailTarget(r) },
                {
                  label: r.status === 'Approved' ? 'Print Receipt / Kwitansi PDF' : 'Print Invoice PDF',
                  onClick: () => setInvoiceTarget(r),
                },
                ...(r.status !== 'Approved'
                  ? [{ label: 'ACC / Approve Access', onClick: () => handleApprove(r) }]
                  : []),
                ...(r.status !== 'Rejected'
                  ? [{ label: 'Reject / Revoke', danger: true, onClick: () => setRejectTarget(r) }]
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
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!savingMethod) setIsMethodOpen(false);
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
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
                maxLength={100}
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
                  maxLength={60}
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
                  maxLength={100}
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
                maxLength={300}
                value={methodInstr}
                onChange={(e) => setMethodInstr(e.target.value)}
                placeholder="e.g. Kirim bukti transfer ke admin sebelum ACC..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingMethod}
                onClick={() => setIsMethodOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer disabled:opacity-50"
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
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!saving) setIsAddOpen(false);
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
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
                maxLength={120}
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
                maxLength={120}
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
                  {programOptions.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Amount (IDR, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Auto from program price"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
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
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Proof / Note (Optional)
              </label>
              <input
                type="text"
                maxLength={250}
                value={paymentProofNote}
                onChange={(e) => setPaymentProofNote(e.target.value)}
                placeholder="e.g. Transfer BCA #12345"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer disabled:opacity-50"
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

      {/* Transaction Detail Modal */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailTarget(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono font-bold text-slate-500">
                    TXN #{detailTarget.id}
                  </span>
                  <Badge
                    tone={
                      detailTarget.status === 'Approved'
                        ? 'green'
                        : detailTarget.status === 'Rejected'
                          ? 'red'
                          : 'amber'
                    }
                  >
                    {detailTarget.status}
                  </Badge>
                  <Badge tone="blue">{detailTarget.programCode}</Badge>
                </div>
                <h3 className="text-sm font-extrabold text-slate-800 mt-1 truncate">
                  {detailTarget.studentName}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">{detailTarget.studentEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Amount</p>
                  <p className="text-base font-extrabold text-slate-800 mt-0.5 tabular-nums">
                    {formatMoney(detailTarget.amount, detailTarget.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Payment Method</p>
                  <p className="text-xs font-extrabold text-slate-800 mt-1">
                    {detailTarget.paymentMethod}
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-slate-100 border border-slate-100 rounded-xl px-3.5 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Program</dt>
                  <dd className="font-bold text-slate-800 text-right">
                    {detailTarget.programName || detailTarget.programCode}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Class / Cohort</dt>
                  <dd className="font-semibold text-slate-700 text-right">
                    {detailTarget.className || 'Individual Enrollment'} ({detailTarget.studentCount ?? 1}{' '}
                    siswa)
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Institution</dt>
                  <dd className="font-semibold text-slate-700 text-right">
                    {detailTarget.institutionName || '-'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Created At</dt>
                  <dd className="font-medium text-slate-700 text-right">
                    {detailTarget.createdAt
                      ? new Date(detailTarget.createdAt).toLocaleString('id-ID')
                      : '-'}
                  </dd>
                </div>
                {detailTarget.reviewedBy && (
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Reviewed By</dt>
                    <dd className="font-medium text-slate-700 text-right">
                      {detailTarget.reviewedBy}
                      {detailTarget.reviewedAt
                        ? ` · ${new Date(detailTarget.reviewedAt).toLocaleString('id-ID')}`
                        : ''}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase text-slate-400">
                  Payment Proof / Notes
                </p>
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {detailTarget.paymentProofNote || 'No additional proof notes recorded.'}
                </p>
                {detailTarget.proofFileId ? (
                  <button
                    type="button"
                    onClick={() => setPreviewProofFileId(detailTarget.proofFileId || null)}
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <span>Lihat Bukti Transfer</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                ) : (
                  <p className="text-[11px] text-slate-400 italic pt-0.5">
                    Belum ada file gambar bukti transfer yang diunggah untuk transaksi ini.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-2">
                {detailTarget.status !== 'Approved' && (
                  <button
                    type="button"
                    disabled={busyId === detailTarget.id}
                    onClick={async () => {
                      const target = detailTarget;
                      await handleApprove(target);
                      setDetailTarget(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{busyId === detailTarget.id ? 'Approving...' : 'ACC / Approve'}</span>
                  </button>
                )}
                {detailTarget.status !== 'Rejected' && (
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => {
                      const target = detailTarget;
                      setDetailTarget(null);
                      setRejectTarget(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject / Revoke</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reject / Revoke Access Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!busyId) setRejectTarget(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-800">
                  Reject Payment &amp; Revoke Access
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Reject payment for{' '}
                  <strong className="text-slate-700">{rejectTarget.studentName}</strong> (
                  {rejectTarget.programCode})? LearnSpace access for{' '}
                  {rejectTarget.className
                    ? `all learners in class ${rejectTarget.className}`
                    : 'this learner'}{' '}
                  will be revoked immediately.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {busyId === rejectTarget.id ? 'Revoking...' : 'Reject & Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Payment Method Modal */}
      {deleteMethodTarget && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!busyId) setDeleteMethodTarget(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-800">Delete Payment Method</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Permanently remove{' '}
                  <strong className="text-slate-700">&ldquo;{deleteMethodTarget.name}&rdquo;</strong>?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteMethodTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmDeleteMethod}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {busyId === deleteMethodTarget.id ? 'Deleting...' : 'Delete Method'}
              </button>
            </div>
          </div>
        </div>
      )}

      <TransferProofPreviewModal
        fileId={previewProofFileId}
        onClose={() => setPreviewProofFileId(null)}
      />

      <B2bInvoiceModal
        payment={invoiceTarget}
        bankAccount={
          methods.find((m) => m.name === invoiceTarget?.paymentMethod) ||
          methods.find((m) => m.isActive) ||
          null
        }
        onClose={() => setInvoiceTarget(null)}
      />
    </SuperadminPage>
  );
};

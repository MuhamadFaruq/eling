import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import { setPaymentFocus } from '../lib/paymentFocus';
import { navigateTo } from '../../lib/navigate';
import {
  LearnerItem,
  LearnerStatItem,
  LearnerStatus,
  LearnerSummarySegment,
  LearnersTab,
} from '../models/learnersModel';

export interface NewLearnerInput {
  name: string;
  email: string;
  program: string;
  classCode: string;
  status: LearnerStatus;
}

export function useLearners() {
  const [activeTab, setActiveTab] = useState<LearnersTab>('learner-list');
  const [learners, setLearners] = useState<LearnerItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [classRecords, setClassRecords] = useState<
    {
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
    }[]
  >([]);
  const [programPrices, setProgramPrices] = useState<
    { name: string; code: string; unitPrice: number; currency: string }[]
  >([]);
  const [classPayments, setClassPayments] = useState<
    {
      className: string;
      programCode: string;
      status: string;
      amount: number;
      currency: string;
      proofUploaded: boolean;
      studentCount: number;
    }[]
  >([]);

  // Search & applied filters
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedProgram, setAppliedProgram] = useState('All Programs');
  const [appliedClass, setAppliedClass] = useState('All Classes');
  const [appliedStatus, setAppliedStatus] = useState('All Status');
  const [appliedMaxProgress, setAppliedMaxProgress] = useState(100);
  const [appliedDate, setAppliedDate] = useState('');

  // Draft sidebar filter states (committed on "Apply Filters")
  const [draftProgram, setDraftProgram] = useState('All Programs');
  const [draftClass, setDraftClass] = useState('All Classes');
  const [draftStatus, setDraftStatus] = useState('All Status');
  const [draftMaxProgress, setDraftMaxProgress] = useState(100);
  const [draftDate, setDraftDate] = useState('');

  // Selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & notifications
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [isAssignClassModalOpen, setIsAssignClassModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi.getLearners({ limit: 200 })
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          const mapped: LearnerItem[] = res.data.map((l: any, idx: number) => {
            const initials = l.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();
            return {
              id: l.id || `lr-${idx}`,
              name: l.name,
              email: l.email,
              studentId: l.learnerId || `USH24-00${idx + 1}`,
              avatarUrl: l.avatar,
              initials,
              initialsBg: 'bg-emerald-100 text-emerald-700',
              program: l.program,
              classCode: l.className,
              progress: l.progress || 0,
              status: (l.status as LearnerStatus) || 'Active',
              lastActive: 'Active today',
              enrollmentDate: l.joinDate ? String(l.joinDate).slice(0, 10) : '2024-09-01',
              engagementScore: 85,
              completedUnits: Math.round((l.progress || 50) / 10),
              totalUnits: 10,
            };
          });
          setLearners(mapped);
        }
      })
      .catch(() => {
        if (active) {
          showToast('Failed to load learners from server (ensure backend port 5001 is running).');
        }
      });
    adminApi.getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
          setProgramPrices(
            res.data.map((p: any) => {
              const promo = p.discount_price ?? p.discountPrice;
              const regular = p.price ?? p.regularPrice ?? 0;
              const unit =
                promo !== null && promo !== undefined && promo !== ''
                  ? Number(promo)
                  : Number(regular);
              return {
                name: String(p.name || ''),
                code: String(p.code || ''),
                unitPrice: Number.isFinite(unit) ? unit : 0,
                currency: String(p.currency || 'IDR'),
              };
            })
          );
        }
      })
      .catch(() => {});
    adminApi.getClasses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          const schedNames = res.data.map((c: any) => c.name).filter(Boolean);
          setAvailableClasses((prev) => Array.from(new Set([...prev, ...schedNames])));
          setClassRecords((prev) => {
            const mapped = res.data.map((c: any) => ({
              name: String(c.name || ''),
              program: String(c.program || ''),
              tutor: String(c.tutor || ''),
              enrolled: Number(c.enrolled || 0),
              capacity: Number(c.capacity || 0),
              status: String(c.status || 'Scheduled'),
            }));
            const seen = new Set(mapped.map((m: any) => m.name));
            return [...mapped, ...prev.filter((p) => !seen.has(p.name))];
          });
        }
      })
      .catch(() => {});
    adminApi.getInstitutionClasses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          const instNames = res.data.map((c: any) => c.name).filter(Boolean);
          setAvailableClasses((prev) => Array.from(new Set([...instNames, ...prev])));
          setClassRecords((prev) => {
            const seen = new Set(prev.map((p) => p.name));
            const extras = res.data
              .filter((c: any) => c.name && !seen.has(c.name))
              .map((c: any) => ({
                name: String(c.name),
                program: String(c.program || ''),
                tutor: 'Institution Class',
                enrolled: 0,
                capacity: 0,
                status: 'Scheduled',
              }));
            return [...extras, ...prev];
          });
        }
      })
      .catch(() => {});
    adminApi
      .getPayments()
      .then((res) => {
        if (!active || !res?.success || !res.data?.payments) return;
        setClassPayments(
          (res.data.payments as any[]).map((p) => ({
            className: String(p.className || ''),
            programCode: String(p.programCode || ''),
            status: String(p.status || ''),
            amount: Number(p.amount || 0),
            currency: String(p.currency || 'IDR'),
            proofUploaded: Boolean(p.proofFileId),
            studentCount: Number(p.studentCount || 0),
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const stats = useMemo<LearnerStatItem[]>(() => {
    const total = learners.length;
    const active = learners.filter((l) => l.status === 'Active').length;
    const atRisk = learners.filter((l) => l.status === 'At Risk').length;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const neu = learners.filter((l) => {
      const t = Date.parse(l.enrollmentDate);
      return Number.isFinite(t) && t >= thirtyDaysAgo;
    }).length;
    return [
      {
        id: 'ls-1',
        label: 'Total Learners',
        value: String(total),
        change: 'From live roster',
        isPositive: true,
        type: 'total',
      },
      {
        id: 'ls-2',
        label: 'Active Learners',
        value: String(active),
        change: total ? `${Math.round((active / total) * 100)}% of total` : 'No data',
        isPositive: true,
        type: 'active',
      },
      {
        id: 'ls-3',
        label: 'New Learners',
        value: String(neu),
        change: 'Joined in last 30 days',
        isPositive: true,
        type: 'new',
      },
      {
        id: 'ls-4',
        label: 'At Risk Learners',
        value: String(atRisk),
        change: total ? `${Math.round((atRisk / total) * 100)}% of total` : 'No data',
        isPositive: false,
        type: 'at-risk',
      },
    ];
  }, [learners]);

  const summarySegments = useMemo<LearnerSummarySegment[]>(() => {
    const total = Math.max(learners.length, 1);
    const active = learners.filter((l) => l.status === 'Active').length;
    const atRisk = learners.filter((l) => l.status === 'At Risk').length;
    const inactive = learners.filter((l) => l.status === 'Inactive').length;
    const pct = (n: number) => Math.round((n / total) * 100);
    return [
      {
        label: 'Active',
        count: active,
        percentage: learners.length ? pct(active) : 0,
        colorHex: '#10B981',
        dotClass: 'bg-emerald-500',
      },
      {
        label: 'At Risk',
        count: atRisk,
        percentage: learners.length ? pct(atRisk) : 0,
        colorHex: '#F43F5E',
        dotClass: 'bg-rose-500',
      },
      {
        label: 'Inactive',
        count: inactive,
        percentage: learners.length ? pct(inactive) : 0,
        colorHex: '#CBD5E1',
        dotClass: 'bg-slate-300',
      },
    ];
  }, [learners]);

  // Entire Admin program catalogue comes from Superadmin-managed programs API only.
  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  const classOptions = useMemo(() => {
    const unique = Array.from(new Set([...availableClasses, ...learners.map((l) => l.classCode)]));
    return ['All Classes', ...unique];
  }, [learners, availableClasses]);

  const enrichedClassRecords = useMemo(() => {
    const resolvePrice = (programName: string) => {
      const progLower = String(programName || '').toLowerCase().trim();
      const code = progLower.split(/\s+/)[0] || '';
      const matched =
        programPrices.find((p) => p.name.toLowerCase() === progLower) ||
        programPrices.find((p) => code && p.code.toLowerCase() === code) ||
        programPrices.find(
          (p) =>
            code.length >= 3 &&
            (p.name.toLowerCase().includes(code) || p.code.toLowerCase().includes(code))
        );
      return matched
        ? {
            unitPrice: matched.unitPrice,
            currency: matched.currency,
            code: matched.code,
          }
        : { unitPrice: 0, currency: 'IDR', code: code.toUpperCase() };
    };

    // Prefer scheduled classes; if empty, synthesize from learner roster + payments.
    const byName = new Map<string, (typeof classRecords)[number]>();
    for (const cls of classRecords) {
      if (!cls.name) continue;
      byName.set(cls.name.toLowerCase(), { ...cls });
    }
    for (const l of learners) {
      const name = String(l.classCode || '').trim();
      if (!name || name.toLowerCase() === 'unassigned') continue;
      const key = name.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          name,
          program: String(l.program || ''),
          tutor: '',
          status: 'Scheduled',
          enrolled: 0,
          capacity: 0,
        });
      }
    }
    for (const pay of classPayments) {
      const name = String(pay.className || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          name,
          program: pay.programCode || '',
          tutor: '',
          status: 'Scheduled',
          enrolled: 0,
          capacity: 0,
        });
      }
    }

    return Array.from(byName.values()).map((cls) => {
      const classLower = cls.name.toLowerCase();
      const liveCount = learners.filter(
        (l) => String(l.classCode || '').toLowerCase() === classLower
      ).length;
      const price = resolvePrice(cls.program);
      const pay =
        classPayments.find(
          (p) =>
            p.className.toLowerCase() === classLower &&
            price.code &&
            p.programCode.toLowerCase() === price.code.toLowerCase() &&
            p.status === 'Pending'
        ) ||
        classPayments.find(
          (p) => p.className.toLowerCase() === classLower && p.status === 'Pending'
        ) ||
        classPayments.find((p) => p.className.toLowerCase() === classLower);
      return {
        ...cls,
        enrolled: liveCount,
        capacity:
          cls.capacity && cls.capacity > 0
            ? Math.max(cls.capacity, liveCount)
            : Math.max(liveCount, 1),
        unitPrice: price.unitPrice,
        currency: pay?.currency || price.currency,
        paymentStatus: pay?.status,
        paymentAmount: pay?.amount,
        paymentProofUploaded: pay?.proofUploaded,
      };
    });
  }, [classRecords, learners, programPrices, classPayments]);

  const enrichedLearners = useMemo(() => {
    if (classRecords.length === 0) return learners;
    return learners.map((learner) => {
      const codeLower = String(learner.classCode || '').toLowerCase();
      const progLower = String(learner.program || '').toLowerCase();
      const matched =
        classRecords.find(
          (c) =>
            codeLower &&
            (c.name.toLowerCase() === codeLower || c.name.toLowerCase().includes(codeLower))
        ) ||
        classRecords.find(
          (c) =>
            progLower &&
            (c.program.toLowerCase() === progLower ||
              c.program.toLowerCase().includes(progLower) ||
              progLower.includes(c.program.toLowerCase()))
        );
      return {
        ...learner,
        tutorName: matched?.tutor || learner.tutorName || 'Pending Superadmin Assignment',
      };
    });
  }, [learners, classRecords]);

  const filteredLearners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enrichedLearners.filter((learner) => {
      if (activeTab === 'at-risk' && learner.status !== 'At Risk') return false;
      if (appliedProgram !== 'All Programs' && learner.program !== appliedProgram) {
        return false;
      }
      if (appliedClass !== 'All Classes' && learner.classCode !== appliedClass) {
        return false;
      }
      if (appliedStatus !== 'All Status' && learner.status !== appliedStatus) {
        return false;
      }
      if (learner.progress > appliedMaxProgress) return false;
      if (appliedDate && learner.enrollmentDate < appliedDate) return false;
      if (q) {
        const hay = `${learner.name} ${learner.email} ${learner.studentId} ${learner.program} ${learner.classCode} ${learner.tutorName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    enrichedLearners,
    activeTab,
    appliedProgram,
    appliedClass,
    appliedStatus,
    appliedMaxProgress,
    appliedDate,
    searchQuery,
  ]);

  const applyFilters = () => {
    setAppliedProgram(draftProgram);
    setAppliedClass(draftClass);
    setAppliedStatus(draftStatus);
    setAppliedMaxProgress(draftMaxProgress);
    setAppliedDate(draftDate);
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setDraftProgram('All Programs');
    setDraftClass('All Classes');
    setDraftStatus('All Status');
    setDraftMaxProgress(100);
    setDraftDate('');
    setAppliedProgram('All Programs');
    setAppliedClass('All Classes');
    setAppliedStatus('All Status');
    setAppliedMaxProgress(100);
    setAppliedDate('');
    setCurrentPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLearners.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLearners.map((l) => l.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addLearner = (input: NewLearnerInput) => {
    const parts = input.name.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : input.name.slice(0, 2).toUpperCase();

    const nextNum = String(learners.length + 1).padStart(3, '0');
    const newLearner: LearnerItem = {
      id: `lr-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim(),
      studentId: `USH24-${nextNum}`,
      initials,
      initialsBg: 'bg-emerald-100 text-emerald-700',
      program: input.program,
      classCode: input.classCode,
      progress: input.status === 'Active' ? 20 : 10,
      status: input.status,
      lastActive: 'Just now',
      enrollmentDate: new Date().toISOString().slice(0, 10),
      engagementScore: 80,
      completedUnits: 1,
      totalUnits: 10,
    };

    // Persist first — then open Payment Status for bukti transfer.
    adminApi
      .createLearner({
        learnerId: newLearner.studentId,
        name: newLearner.name,
        email: newLearner.email,
        program: newLearner.program,
        className: newLearner.classCode,
        status: newLearner.status,
      })
      .then((res) => {
        if (!res?.success) {
          showToast(res?.message || 'Gagal menyimpan learner ke server.');
          return;
        }
        const savedId = res.data?.id ? String(res.data.id) : newLearner.id;
        setLearners((prev) => [{ ...newLearner, id: savedId }, ...prev]);
        setIsAddModalOpen(false);
        showToast(`${newLearner.name} tersimpan. Lanjut ke status pembayaran.`);
        setPaymentFocus({
          source: 'learner-add',
          email: newLearner.email,
          className: newLearner.classCode,
        });
        navigateTo('payment-status');
      })
      .catch(() => {
        showToast('Gagal menyimpan learner ke server.');
      });
  };

  const importLearnersCsv = async (
    rows: Array<{
      name: string;
      email: string;
      program: string;
      classCode: string;
      status?: string;
      batchClassName?: string;
    }>,
    batchClassName?: string
  ) => {
    try {
      const res = await adminApi.bulkImportLearners({ batchClassName, rows });
      if (res?.success && res.data) {
        const importedList: any[] = res.data.learners || [];
        const mappedNew: LearnerItem[] = importedList.map((item: any, idx: number) => {
          const parts = String(item.name || '').trim().split(/\s+/);
          const initials =
            parts.length >= 2
              ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
              : String(item.name || 'ST').slice(0, 2).toUpperCase();
          return {
            id: String(item.id || `lr-${Date.now()}-${idx}`),
            name: item.name,
            email: item.email,
            studentId: item.learnerId,
            initials,
            initialsBg: 'bg-emerald-100 text-emerald-700',
            program: item.program,
            classCode: item.className,
            progress: 0,
            status: (item.status as LearnerStatus) || 'Active',
            lastActive: 'Just now',
            enrollmentDate: new Date().toISOString().slice(0, 10),
            engagementScore: 80,
            completedUnits: 0,
            totalUnits: 10,
          };
        });
        if (mappedNew.length > 0) {
          setLearners((prev) => {
            const existingEmails = new Set(mappedNew.map((m) => m.email.toLowerCase()));
            return [...mappedNew, ...prev.filter((p) => !existingEmails.has(p.email.toLowerCase()))];
          });
        }
        setIsImportModalOpen(false);
        const firstClass =
          mappedNew[0]?.classCode ||
          String(batchClassName || rows[0]?.batchClassName || rows[0]?.classCode || '').trim();
        showToast(
          `Berhasil import ${res.data.imported} siswa. Lanjut ke Payment Status untuk upload bukti.`
        );
        setPaymentFocus({
          source: 'learner-import',
          className: firstClass || undefined,
        });
        navigateTo('payment-status');
      } else {
        showToast('Gagal mengimport siswa.');
      }
    } catch {
      showToast('Gagal mengimport siswa ke server.');
    }
  };

  const resetLearnerPassword = async (email: string, name?: string, newPassword?: string) => {
    try {
      const res = await adminApi.resetLearnerPassword({ email, name, newPassword });
      if (res?.success) {
        showToast(`Password ${email} direset ke: ${res.data?.tempPassword || 'student123'}`);
        return true;
      }
    } catch {
      showToast('Gagal mereset password siswa.');
    }
    return false;
  };

  const updateLearnerStatus = (id: string, status: LearnerStatus) => {
    setLearners((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status } : l))
    );
    adminApi
      .updateLearner(id, { status })
      .then(() => showToast(`Learner status updated to ${status}.`))
      .catch(() => showToast('Failed to save learner status to server.'));
  };

  const assignLearnersToClass = (targetClass: string) => {
    const targetIds =
      selectedIds.length > 0 ? selectedIds : learners.slice(0, 1).map((l) => l.id);
    setLearners((prev) =>
      prev.map((l) =>
        targetIds.includes(l.id) ? { ...l, classCode: targetClass } : l
      )
    );
    setIsAssignClassModalOpen(false);
    setSelectedIds([]);
    adminApi
      .bulkAssignLearners(targetIds, targetClass)
      .then(() => showToast(`Assigned ${targetIds.length} learner(s) to ${targetClass}.`))
      .catch(() => showToast('Failed to save class assignment to server.'));
  };

  const deleteLearner = (id: string) => {
    setLearners((prev) => prev.filter((l) => l.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    adminApi
      .deleteLearner(id)
      .then(() => showToast('Learner deleted from MySQL.'))
      .catch(() => showToast('Failed to delete learner on server.'));
  };

  const exportLearnersCsv = () => {
    adminApi
      .downloadLearnersCsv()
      .then(() => showToast('Learners CSV exported successfully.'))
      .catch(() => showToast('Failed to download learners CSV from server.'));
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    learners: filteredLearners,
    allLearners: enrichedLearners,
    summarySegments,
    searchQuery,
    setSearchQuery,
    programOptions,
    classOptions,
    classRecords: enrichedClassRecords,
    programPrices,
    classPayments,
    draftProgram,
    setDraftProgram,
    draftClass,
    setDraftClass,
    draftStatus,
    setDraftStatus,
    draftMaxProgress,
    setDraftMaxProgress,
    draftDate,
    setDraftDate,
    applyFilters,
    clearAllFilters,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isAddModalOpen,
    setIsAddModalOpen,
    isImportModalOpen,
    setIsImportModalOpen,
    isMessageModalOpen,
    setIsMessageModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    toastMessage,
    showToast,
    addLearner,
    importLearnersCsv,
    resetLearnerPassword,
    updateLearnerStatus,
    assignLearnersToClass,
    deleteLearner,
    exportLearnersCsv,
  };
}


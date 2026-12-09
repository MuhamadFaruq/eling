import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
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

export interface AssignSuccessPayload {
  targetClass: string;
  learners: { id: string; name: string; previousClass: string }[];
}

export interface AssignableClassOption {
  institutionId?: number;
  name: string;
  classCode?: string;
  program: string;
  status: string;
  enrolled: number;
  capacity: number;
}

export interface AddLearnerResult {
  success: boolean;
  learnerId?: string;
  name?: string;
  email?: string;
  className?: string;
  tempPassword?: string;
  message?: string;
}

export interface ImportLearnersResult {
  success: boolean;
  imported?: number;
  skipped?: number;
  tempPassword?: string;
  firstClass?: string;
  message?: string;
}

export interface ResetPasswordResult {
  success: boolean;
  email?: string;
  tempPassword?: string;
  message?: string;
}

export type ProgressFilterPreset = 'all' | 'not-started' | 'behind' | 'on-track' | 'high';

export interface EditLearnerInput {
  name: string;
  email: string;
  studentId: string;
  program: string;
  classCode: string;
  status: LearnerStatus;
}

export interface EditLearnerResult {
  success: boolean;
  message?: string;
}

export interface CampusOption {
  id: number;
  name: string;
}

export interface CampusSummaryItem {
  institutionId: number;
  name: string;
  shortName: string;
  type: string;
  status: string;
  logo?: string;
  totalLearners: number;
  activeLearners: number;
  atRiskLearners: number;
  inactiveLearners: number;
  newLast30Days: number;
  classesCount: number;
  activeClassesCount: number;
  avgProgress: number;
}

export interface CampusDirectoryData {
  totals: {
    campuses: number;
    totalLearners: number;
    activeLearners: number;
    atRiskLearners: number;
    inactiveLearners: number;
    newLast30Days: number;
    totalClasses: number;
    activeClasses: number;
    avgProgress: number;
  };
  campuses: CampusSummaryItem[];
}

function mapApiLearnerRow(l: any, idx: number): LearnerItem {
  const cleanName = String(l.name || 'Learner').trim();
  const parts = cleanName.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();
  return {
    id: String(l.id || `lr-${idx}`),
    name: cleanName,
    email: String(l.email || ''),
    studentId: String(l.learnerId || `STD-${idx + 1}`),
    avatar: l.avatar ? String(l.avatar) : undefined,
    institutionId: l.institutionId ? Number(l.institutionId) : undefined,
    institutionName: l.institutionName ? String(l.institutionName) : undefined,
    initials,
    initialsBg: 'bg-emerald-100 text-emerald-700',
    program: String(l.program || 'General Program'),
    classCode: String(l.className || 'Unassigned'),
    progress: Number(l.progress || 0),
    attendance: Number(l.attendance || 0),
    avgScore: Number(l.avgScore || 0),
    status: (l.status as LearnerStatus) || 'Active',
    lastActive: String(l.lastActive || 'Never logged in'),
    enrollmentDate: l.joinDate ? String(l.joinDate).slice(0, 10) : '',
    engagementScore: Number(l.engagementScore || 0),
    hasActivityData: Boolean(l.hasActivityData),
    completedUnits: Number(l.completedUnits || 0),
    totalUnits: Number(l.totalUnits || 0),
  };
}

export function useLearners(portalRole: 'admin' | 'superadmin' = 'admin') {
  const [activeTab, setActiveTab] = useState<LearnersTab>('learner-list');
  const [learners, setLearners] = useState<LearnerItem[]>([]);
  const [isLoading, setIsLoading] = useState(portalRole === 'admin');
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const [totalInDatabase, setTotalInDatabase] = useState(0);
  const [serverSummary, setServerSummary] = useState<{
    total: number;
    active: number;
    atRisk: number;
    inactive: number;
    newLast30Days: number;
  } | null>(null);
  const [campusOptions, setCampusOptions] = useState<CampusOption[]>([]);
  const [campusDirectory, setCampusDirectory] = useState<CampusDirectoryData | null>(null);
  const [directoryLoading, setDirectoryLoading] = useState(portalRole === 'superadmin');
  // For Superadmin: null = Level 1 (Campus Directory), number = Level 2 (Campus-Scoped Roster Drill-Down)
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<number | null>(null);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [classRecords, setClassRecords] = useState<
    {
      institutionId?: number;
      name: string;
      classCode?: string;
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

  // Live search & filters (instant apply, auto-reset pagination)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('All Programs');
  const [selectedClass, setSelectedClass] = useState('All Classes');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [progressPreset, setProgressPreset] = useState<ProgressFilterPreset>('all');
  const [enrollmentDate, setEnrollmentDate] = useState('');

  // Selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & notifications
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [isAssignClassModalOpen, setIsAssignClassModalOpen] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState<AssignSuccessPayload | null>(null);
  const assignSuccessTimerRef = useRef<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isDirectoryView = portalRole === 'superadmin' && selectedInstitutionId === null;

  const activeInstitutionId =
    portalRole === 'superadmin' && selectedInstitutionId !== null
      ? selectedInstitutionId
      : undefined;

  const writeInstitutionId =
    portalRole === 'superadmin'
      ? selectedInstitutionId !== null
        ? selectedInstitutionId
        : campusOptions[0]?.id ?? 1
      : undefined;

  const activeCampusInfo = useMemo<CampusSummaryItem | null>(() => {
    if (portalRole !== 'superadmin' || selectedInstitutionId === null) return null;
    return (
      campusDirectory?.campuses.find((c) => c.institutionId === selectedInstitutionId) ?? null
    );
  }, [portalRole, selectedInstitutionId, campusDirectory]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const refreshCampusDirectory = useCallback(async () => {
    if (portalRole !== 'superadmin') return;
    setDirectoryLoading(true);
    try {
      const res = await adminApi.getLearnerCampusesSummary();
      if (res?.success && res.data) {
        const data = res.data as CampusDirectoryData;
        setCampusDirectory(data);
        if (Array.isArray(data.campuses) && data.campuses.length > 0) {
          setCampusOptions(
            data.campuses.map((c) => ({
              id: Number(c.institutionId),
              name: c.shortName ? `${c.name} (${c.shortName})` : c.name,
            }))
          );
        }
      }
    } catch {
      showToast('Failed to load campus directory summary.');
    } finally {
      setDirectoryLoading(false);
    }
  }, [portalRole, showToast]);

  const searchLearnersAcrossCampuses = useCallback(async (query: string): Promise<LearnerItem[]> => {
    const res = await adminApi.getLearners({ search: query, limit: 25 });
    if (res?.success && Array.isArray(res.data)) {
      return res.data.map((l: any, idx: number) => mapApiLearnerRow(l, idx));
    }
    return [];
  }, []);

  const refreshClasses = useCallback(async () => {
    if (isDirectoryView) return;
    try {
      const targetInst =
        portalRole === 'superadmin' && selectedInstitutionId !== null
          ? selectedInstitutionId
          : undefined;
      const schedRes = await adminApi
        .getClasses(targetInst, false)
        .catch(() => null);
      if (!schedRes?.success || !Array.isArray(schedRes.data)) return;

      const nextRecords: {
        institutionId?: number;
        name: string;
        classCode?: string;
        program: string;
        tutor: string;
        enrolled?: number;
        capacity?: number;
        status?: string;
      }[] = [];
      const seenKeys = new Set<string>();
      const uniqueClassNames = new Set<string>();

      for (const c of schedRes.data) {
        const name = String(c.name || '').trim();
        if (!name) continue;
        const instId = Number(c.institutionId || targetInst || 1) || 1;
        const key = `${instId}:${name.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        uniqueClassNames.add(name);
        nextRecords.push({
          institutionId: instId,
          name,
          classCode: c.classCode ? String(c.classCode).trim() : undefined,
          program: String(c.program || ''),
          tutor: String(c.tutor || ''),
          enrolled: Number(c.enrolled || 0),
          capacity: Number(c.capacity || 0),
          status: String(c.status || 'Scheduled'),
        });
      }

      setClassRecords(nextRecords);
      setAvailableClasses(Array.from(uniqueClassNames));
    } catch {
      // ignore background refresh error
    }
  }, [portalRole, selectedInstitutionId, isDirectoryView]);

  const refreshLearners = useCallback(async () => {
    if (isDirectoryView) return;
    setIsLoading(true);
    try {
      const res = await adminApi.getLearners({
        limit: 500,
        institutionId: activeInstitutionId,
      });
      if (res?.success && Array.isArray(res.data)) {
        const mapped = res.data.map((l: any, idx: number) => mapApiLearnerRow(l, idx));
        setLearners(mapped);
        setIsTruncated(Boolean(res.meta?.isTruncated));
        setTotalInDatabase(Number(res.meta?.total ?? mapped.length));
        if (res.meta?.summary && typeof res.meta.summary === 'object') {
          setServerSummary({
            total: Number(res.meta.summary.total || 0),
            active: Number(res.meta.summary.active || 0),
            atRisk: Number(res.meta.summary.atRisk || 0),
            inactive: Number(res.meta.summary.inactive || 0),
            newLast30Days: Number(res.meta.summary.newLast30Days || 0),
          });
        } else {
          setServerSummary(null);
        }
        if (
          portalRole === 'superadmin' &&
          campusOptions.length === 0 &&
          Array.isArray(res.meta?.campuses) &&
          res.meta.campuses.length > 0
        ) {
          setCampusOptions(
            res.meta.campuses.map((c: any) => ({
              id: Number(c.id),
              name: String(c.name || `Campus #${c.id}`),
            }))
          );
        }
      }
    } catch {
      showToast('Failed to load learners from server (ensure backend port 5001 is running).');
    } finally {
      setIsLoading(false);
      setHasLoadedOnce(true);
    }
  }, [activeInstitutionId, isDirectoryView, portalRole, campusOptions.length, showToast]);

  useEffect(() => {
    if (portalRole === 'superadmin') {
      void refreshCampusDirectory();
    }
  }, [portalRole, refreshCampusDirectory]);

  useEffect(() => {
    if (isDirectoryView) return;
    void refreshClasses();
  }, [refreshClasses, isDirectoryView]);

  useEffect(() => {
    if (isDirectoryView) return;
    void refreshLearners();
  }, [refreshLearners, isDirectoryView]);

  useEffect(() => {
    setSelectedIds([]);
    setCurrentPage(1);
    setSearchQuery('');
    setSelectedProgram('All Programs');
    setSelectedClass('All Classes');
    setSelectedStatus('All Status');
    setProgressPreset('all');
    setEnrollmentDate('');
    if (selectedInstitutionId !== null) {
      setLearners([]);
      setClassRecords([]);
      setAvailableClasses([]);
    }
  }, [selectedInstitutionId]);

  useEffect(() => {
    return () => {
      if (assignSuccessTimerRef.current !== null) {
        window.clearTimeout(assignSuccessTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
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

  const stats = useMemo<LearnerStatItem[]>(() => {
    const useServerTotals = isTruncated && serverSummary !== null;
    const total = useServerTotals ? serverSummary.total : learners.length;
    const active = useServerTotals
      ? serverSummary.active
      : learners.filter((l) => l.status === 'Active').length;
    const atRisk = useServerTotals
      ? serverSummary.atRisk
      : learners.filter((l) => l.status === 'At Risk').length;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const neu = useServerTotals
      ? serverSummary.newLast30Days
      : learners.filter((l) => {
          const t = Date.parse(l.enrollmentDate);
          return Number.isFinite(t) && t >= thirtyDaysAgo;
        }).length;
    return [
      {
        id: 'ls-1',
        label: 'Total Learners',
        value: String(total),
        change:
          portalRole === 'superadmin' && activeCampusInfo
            ? activeCampusInfo.shortName || activeCampusInfo.name
            : 'In current roster',
        isPositive: true,
        trend: 'neutral',
        type: 'total',
      },
      {
        id: 'ls-2',
        label: 'Active Learners',
        value: String(active),
        change: total ? `${Math.round((active / total) * 100)}% of roster` : 'No learners yet',
        isPositive: true,
        trend: 'neutral',
        type: 'active',
      },
      {
        id: 'ls-3',
        label: 'New Learners',
        value: String(neu),
        change: 'Joined in last 30 days',
        isPositive: true,
        trend: 'neutral',
        type: 'new',
      },
      {
        id: 'ls-4',
        label: 'At Risk Learners',
        value: String(atRisk),
        change: total ? `${Math.round((atRisk / total) * 100)}% of roster` : 'No learners yet',
        isPositive: atRisk === 0,
        trend: 'neutral',
        type: 'at-risk',
      },
    ];
  }, [learners, isTruncated, serverSummary, portalRole, activeCampusInfo]);

  const atRiskCount = useMemo(() => {
    if (isTruncated && serverSummary !== null) return serverSummary.atRisk;
    return learners.filter((l) => l.status === 'At Risk').length;
  }, [learners, isTruncated, serverSummary]);

  const summarySegments = useMemo<LearnerSummarySegment[]>(() => {
    const useServerTotals = isTruncated && serverSummary !== null;
    const rawTotal = useServerTotals ? serverSummary.total : learners.length;
    const total = Math.max(rawTotal, 1);
    const active = useServerTotals
      ? serverSummary.active
      : learners.filter((l) => l.status === 'Active').length;
    const atRisk = useServerTotals
      ? serverSummary.atRisk
      : learners.filter((l) => l.status === 'At Risk').length;
    const inactive = useServerTotals
      ? serverSummary.inactive
      : learners.filter((l) => l.status === 'Inactive').length;
    const pct = (n: number) => Math.round((n / total) * 100);
    return [
      {
        label: 'Active',
        count: active,
        percentage: rawTotal ? pct(active) : 0,
        colorHex: '#10B981',
        dotClass: 'bg-emerald-500',
      },
      {
        label: 'At Risk',
        count: atRisk,
        percentage: rawTotal ? pct(atRisk) : 0,
        colorHex: '#F43F5E',
        dotClass: 'bg-rose-500',
      },
      {
        label: 'Inactive',
        count: inactive,
        percentage: rawTotal ? pct(inactive) : 0,
        colorHex: '#CBD5E1',
        dotClass: 'bg-slate-300',
      },
    ];
  }, [learners, isTruncated, serverSummary]);

  // Entire Admin program catalogue comes from Superadmin-managed programs API only.
  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  const classOptions = useMemo(() => {
    const unique = Array.from(new Set([...availableClasses, ...learners.map((l) => l.classCode)]));
    return ['All Classes', ...unique];
  }, [learners, availableClasses]);

  // Strict DB-only active classes for Assign to Class (excludes phantom learner strings & completed/cancelled classes)
  const assignableClasses = useMemo<AssignableClassOption[]>(() => {
    return classRecords
      .filter((cls) => {
        if (!cls.name?.trim()) return false;
        const st = String(cls.status || 'Scheduled').trim().toLowerCase();
        return !['completed', 'cancelled', 'archived'].includes(st);
      })
      .map((cls) => {
        const clsInst = cls.institutionId ?? 1;
        const keys = new Set(
          [cls.name, cls.classCode]
            .filter(Boolean)
            .map((v) => String(v).trim().toLowerCase())
        );
        const liveCount = learners.filter(
          (l) =>
            (l.institutionId ?? 1) === clsInst &&
            keys.has(String(l.classCode || '').trim().toLowerCase())
        ).length;
        return {
          institutionId: clsInst,
          name: cls.name.trim(),
          classCode: cls.classCode,
          program: cls.program || '',
          status: cls.status || 'Scheduled',
          enrolled: liveCount,
          capacity: Number(cls.capacity || 0),
        };
      });
  }, [classRecords, learners]);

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

    // Prefer scheduled classes tagged by institutionId; if empty, synthesize from learner roster.
    const byKey = new Map<string, (typeof classRecords)[number]>();
    for (const cls of classRecords) {
      if (!cls.name) continue;
      const inst = cls.institutionId ?? 1;
      byKey.set(`${inst}:${cls.name.toLowerCase()}`, { ...cls, institutionId: inst });
    }
    for (const l of learners) {
      const name = String(l.classCode || '').trim();
      if (!name || name.toLowerCase() === 'unassigned') continue;
      const inst = l.institutionId ?? 1;
      const key = `${inst}:${name.toLowerCase()}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          institutionId: inst,
          name,
          program: String(l.program || ''),
          tutor: '',
          status: 'Scheduled',
          enrolled: 0,
          capacity: 0,
        });
      }
    }

    return Array.from(byKey.values()).map((cls) => {
      const classLower = cls.name.toLowerCase();
      const clsInst = cls.institutionId ?? 1;
      const liveCount = learners.filter(
        (l) =>
          (l.institutionId ?? 1) === clsInst &&
          String(l.classCode || '').toLowerCase() === classLower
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
      const codeLower = String(learner.classCode || '').trim().toLowerCase();
      const learnerInst = learner.institutionId ?? 1;
      const matched =
        codeLower && codeLower !== 'unassigned'
          ? classRecords.find(
              (c) =>
                (c.institutionId ?? 1) === learnerInst &&
                (c.name.trim().toLowerCase() === codeLower ||
                  (c.classCode && c.classCode.trim().toLowerCase() === codeLower))
            )
          : undefined;
      return {
        ...learner,
        tutorName: matched?.tutor || learner.tutorName || 'Pending Teacher Assignment',
      };
    });
  }, [learners, classRecords]);

  const filteredLearners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enrichedLearners.filter((learner) => {
      if (activeTab === 'at-risk' && learner.status !== 'At Risk') return false;
      if (selectedProgram !== 'All Programs' && learner.program !== selectedProgram) {
        return false;
      }
      if (selectedClass !== 'All Classes' && learner.classCode !== selectedClass) {
        return false;
      }
      if (selectedStatus !== 'All Status' && learner.status !== selectedStatus) {
        return false;
      }
      if (progressPreset === 'not-started' && learner.progress > 0) return false;
      if (progressPreset === 'behind' && (learner.progress < 1 || learner.progress >= 40)) {
        return false;
      }
      if (progressPreset === 'on-track' && (learner.progress < 40 || learner.progress >= 70)) {
        return false;
      }
      if (progressPreset === 'high' && learner.progress < 70) return false;
      if (enrollmentDate && learner.enrollmentDate < enrollmentDate) return false;
      if (q) {
        const hay = `${learner.name} ${learner.email} ${learner.studentId} ${learner.program} ${learner.classCode} ${learner.tutorName || ''} ${learner.institutionName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    enrichedLearners,
    activeTab,
    selectedProgram,
    selectedClass,
    selectedStatus,
    progressPreset,
    enrollmentDate,
    searchQuery,
  ]);

  // Auto-reset pagination whenever search, live filters, or tab change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedProgram,
    selectedClass,
    selectedStatus,
    progressPreset,
    enrollmentDate,
    activeTab,
  ]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedProgram('All Programs');
    setSelectedClass('All Classes');
    setSelectedStatus('All Status');
    setProgressPreset('all');
    setEnrollmentDate('');
    setCurrentPage(1);
  };

  const activeFilterCount =
    (selectedProgram !== 'All Programs' ? 1 : 0) +
    (selectedClass !== 'All Classes' ? 1 : 0) +
    (selectedStatus !== 'All Status' ? 1 : 0) +
    (progressPreset !== 'all' ? 1 : 0) +
    (enrollmentDate ? 1 : 0);

  const hasActiveFilters = Boolean(searchQuery.trim() || activeFilterCount > 0);

  const clearSelection = () => setSelectedIds([]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLearners.length && filteredLearners.length > 0) {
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

  const addLearner = async (
    input: NewLearnerInput,
    targetInstitutionId?: number
  ): Promise<AddLearnerResult> => {
    const cleanName = input.name.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const effectiveInst = targetInstitutionId ?? writeInstitutionId;

    try {
      const res = await adminApi.createLearner(
        {
          name: cleanName,
          email: cleanEmail,
          program: input.program,
          className: input.classCode,
          status: input.status,
        },
        effectiveInst
      );
      if (!res?.success) {
        const msg = res?.message || 'Failed to save learner to server.';
        showToast(msg);
        return { success: false, message: msg };
      }
      void refreshLearners();
      void refreshClasses();
      const created = res.data || {};
      const resolvedClass = String(created.className || input.classCode || 'Unassigned');
      showToast(`${cleanName} added to learner roster.`);
      return {
        success: true,
        learnerId: created.learnerId ? String(created.learnerId) : undefined,
        name: cleanName,
        email: cleanEmail,
        className: resolvedClass,
        tempPassword: created.tempPassword ? String(created.tempPassword) : undefined,
      };
    } catch (err: any) {
      const msg = err?.message || 'Failed to save learner to server.';
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const continueToPaymentStatus = (opts: {
    source: 'learner-add' | 'learner-import';
    email?: string;
    className?: string;
  }) => {
    setPaymentFocus(opts);
    navigateTo('payment-status');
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
    batchClassName?: string,
    targetInstitutionId?: number
  ): Promise<ImportLearnersResult> => {
    const effectiveInst = targetInstitutionId ?? writeInstitutionId;
    try {
      const res = await adminApi.bulkImportLearners(
        { batchClassName, rows },
        effectiveInst
      );
      if (res?.success && res.data) {
        void refreshLearners();
        void refreshClasses();
        const firstClass =
          res.data.learners?.[0]?.className ||
          String(batchClassName || rows[0]?.batchClassName || rows[0]?.classCode || '').trim();
        showToast(`Imported ${res.data.imported} learner(s) into roster.`);
        return {
          success: true,
          imported: Number(res.data.imported || 0),
          skipped: Number(res.data.skipped || 0),
          tempPassword: res.data.tempPassword ? String(res.data.tempPassword) : undefined,
          firstClass: firstClass || undefined,
        };
      }
      const msg = res?.message || 'Failed to import learners.';
      showToast(msg);
      return { success: false, message: msg };
    } catch (err: any) {
      const msg = err?.message || 'Failed to import learners to server.';
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const resetLearnerPassword = async (
    email: string,
    name?: string,
    newPassword?: string,
    targetInstitutionId?: number
  ): Promise<ResetPasswordResult> => {
    const effectiveInst = targetInstitutionId ?? writeInstitutionId;
    try {
      const res = await adminApi.resetLearnerPassword({
        email,
        name,
        newPassword,
        institutionId: effectiveInst,
      });
      if (res?.success) {
        showToast(`Password updated for ${email}.`);
        return {
          success: true,
          email: res.data?.email || email,
          tempPassword: res.data?.tempPassword ? String(res.data.tempPassword) : undefined,
        };
      }
      const msg = res?.message || 'Failed to reset learner password.';
      showToast(msg);
      return { success: false, message: msg };
    } catch (err: any) {
      const msg = err?.message || 'Failed to reset learner password.';
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const editLearner = async (
    id: string,
    input: EditLearnerInput,
    targetInstitutionId?: number
  ): Promise<EditLearnerResult> => {
    try {
      const res = await adminApi.updateLearner(
        id,
        {
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          learnerId: input.studentId.trim(),
          program: input.program,
          className: input.classCode || 'Unassigned',
          status: input.status,
        },
        targetInstitutionId ?? activeInstitutionId
      );
      if (!res?.success) {
        const msg = res?.message || 'Failed to update learner.';
        showToast(msg);
        return { success: false, message: msg };
      }
      void refreshLearners();
      void refreshClasses();
      showToast(`${input.name.trim()} updated successfully.`);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Failed to update learner on server.';
      showToast(msg);
      return { success: false, message: msg };
    }
  };

  const updateLearnerStatus = async (id: string, status: LearnerStatus) => {
    const prevLearner = learners.find((l) => l.id === id);
    if (!prevLearner || prevLearner.status === status) return;
    const prevStatus = prevLearner.status;
    setLearners((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status } : l))
    );
    try {
      const res = await adminApi.updateLearner(id, { status }, activeInstitutionId);
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to save learner status.');
      }
      showToast(`Learner status updated to ${status}.`);
    } catch (err: any) {
      setLearners((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: prevStatus } : l))
      );
      showToast(err?.message || 'Failed to save learner status to server.');
    }
  };

  const bulkUpdateStatus = async (
    learnerIds: string[],
    status: LearnerStatus
  ): Promise<boolean> => {
    if (learnerIds.length === 0) return false;
    const idSet = new Set(learnerIds);
    const prevSnapshot = learners;
    setLearners((prev) =>
      prev.map((l) => (idSet.has(l.id) ? { ...l, status } : l))
    );
    try {
      const res = await adminApi.bulkUpdateLearnerStatus(
        learnerIds,
        status,
        activeInstitutionId
      );
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to update learner status.');
      }
      setSelectedIds([]);
      showToast(
        `Updated ${res.data?.updatedCount ?? learnerIds.length} learner(s) to ${status}.`
      );
      if (isTruncated) {
        void refreshLearners();
      }
      return true;
    } catch (err: any) {
      setLearners(prevSnapshot);
      showToast(err?.message || 'Failed to update learner status on server.');
      return false;
    }
  };

  const assignLearnersToClass = async (
    learnerIds: string[],
    targetClass: string,
    targetInstitutionId?: number
  ): Promise<{ success: boolean; message?: string }> => {
    const cleanTarget = targetClass.trim();
    if (learnerIds.length === 0 || !cleanTarget) {
      const msg = 'Please select at least one learner and a destination class.';
      showToast(msg);
      return { success: false, message: msg };
    }
    const idSet = new Set(learnerIds);
    const snapshot = learners
      .filter((l) => idSet.has(l.id))
      .map((l) => ({
        id: l.id,
        name: l.name,
        previousClass: l.classCode || 'Unassigned',
      }));

    try {
      const res = await adminApi.bulkAssignLearners(
        learnerIds,
        cleanTarget,
        targetInstitutionId ?? writeInstitutionId
      );
      if (res?.success) {
        const canonicalTarget = String(res.data?.targetClass || cleanTarget).trim();
        const syncedProgram = res.data?.targetProgram
          ? String(res.data.targetProgram).trim()
          : undefined;
        setLearners((prev) =>
          prev.map((l) =>
            idSet.has(l.id)
              ? {
                  ...l,
                  classCode: canonicalTarget,
                  ...(syncedProgram ? { program: syncedProgram } : {}),
                }
              : l
          )
        );
        setSelectedIds([]);
        setIsAssignClassModalOpen(false);
        void refreshClasses();
        if (assignSuccessTimerRef.current !== null) {
          window.clearTimeout(assignSuccessTimerRef.current);
        }
        assignSuccessTimerRef.current = window.setTimeout(() => {
          setAssignSuccess({
            targetClass: canonicalTarget,
            learners:
              snapshot.length > 0
                ? snapshot
                : learnerIds.map((id) => ({
                    id,
                    name: 'Learner',
                    previousClass: 'Unassigned',
                  })),
          });
          assignSuccessTimerRef.current = null;
        }, 150);
        return { success: true };
      }
      const errMsg = res?.message || 'Failed to save class assignment to server.';
      showToast(errMsg);
      return { success: false, message: errMsg };
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to save class assignment to server.';
      showToast(errMsg);
      return { success: false, message: errMsg };
    }
  };

  const deleteLearner = async (id: string): Promise<boolean> => {
    const prevSnapshot = learners;
    setLearners((prev) => prev.filter((l) => l.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    try {
      const res = await adminApi.deleteLearner(id, activeInstitutionId);
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to delete learner.');
      }
      void refreshClasses();
      showToast('Learner removed from roster.');
      return true;
    } catch (err: any) {
      setLearners(prevSnapshot);
      showToast(err?.message || 'Failed to delete learner on server.');
      return false;
    }
  };

  const exportLearnersCsv = () => {
    adminApi
      .downloadLearnersCsv(activeInstitutionId)
      .then(() => showToast('Learners CSV exported successfully.'))
      .catch(() => showToast('Failed to download learners CSV from server.'));
  };

  return {
    activeTab,
    setActiveTab,
    isLoading,
    hasLoadedOnce,
    isTruncated,
    totalInDatabase,
    atRiskCount,
    stats,
    learners: filteredLearners,
    allLearners: enrichedLearners,
    campusOptions,
    campusDirectory,
    directoryLoading,
    refreshCampusDirectory,
    searchLearnersAcrossCampuses,
    isDirectoryView,
    activeCampusInfo,
    selectedInstitutionId,
    setSelectedInstitutionId,
    activeInstitutionId,
    writeInstitutionId,
    activeFilterCount,
    hasActiveFilters,
    summarySegments,
    searchQuery,
    setSearchQuery,
    programOptions,
    classOptions,
    assignableClasses,
    refreshClasses,
    refreshLearners,
    classRecords: enrichedClassRecords,
    programPrices,
    classPayments,
    selectedProgram,
    setSelectedProgram,
    selectedClass,
    setSelectedClass,
    selectedStatus,
    setSelectedStatus,
    progressPreset,
    setProgressPreset,
    enrollmentDate,
    setEnrollmentDate,
    clearAllFilters,
    selectedIds,
    clearSelection,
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
    assignSuccess,
    setAssignSuccess,
    toastMessage,
    showToast,
    addLearner,
    editLearner,
    continueToPaymentStatus,
    importLearnersCsv,
    resetLearnerPassword,
    updateLearnerStatus,
    bulkUpdateStatus,
    assignLearnersToClass,
    deleteLearner,
    exportLearnersCsv,
  };
}


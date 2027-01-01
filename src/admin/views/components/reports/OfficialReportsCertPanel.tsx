import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Palette,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../../../services/adminApi';
import { uploadBinaryFile } from '../../../../lib/apiClient';
import {
  OfficialDocPayload,
  OfficialDocumentPreviewModal,
} from '../../../../components/OfficialDocumentPreviewModal';

interface LearnerReportItem {
  learnerId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  program: string;
  className: string;
  institutionId: number;
  institutionName: string;
  branding: OfficialDocPayload['branding'];
  numericScore100: number;
  gradeLetter: string;
  cefrLevel: string;
  toeflEstimate: number | null;
  smf: OfficialDocPayload['academics']['smf'];
  skills6: OfficialDocPayload['academics']['skills6'];
  tutorNote: string;
  eligibility: {
    eligible: boolean;
    passedCount: number;
    totalCount: number;
    unmetCriteria: string[];
  };
  issuedCertificate: IssuedCredItem | null;
  issuedRaport: IssuedCredItem | null;
}

interface IssuedCredItem {
  id: number;
  certificateNo: string;
  verificationCode: string;
  documentType: 'certificate' | 'raport';
  studentEmail: string;
  studentName: string;
  studentCode: string;
  program: string;
  className: string;
  institutionId: number;
  institutionName: string;
  institutionLogoUrl: string;
  overallScore: number;
  smfScore: number;
  gradeLetter: string;
  cefrLevel: string;
  toeflEstimate: number | null;
  periodLabel: string;
  status: 'Issued' | 'Revoked';
  issuedBy: string;
  revokedReason: string | null;
  issuedAt: string;
  snapshot: Record<string, any>;
}

interface InstitutionCardSummary {
  institutionId: number;
  institutionName: string;
  logoUrl: string;
  primaryColor: string;
  totalLearners: number;
  eligibleCount: number;
  issuedCerts: number;
  issuedRaports: number;
  avgScore100: number;
  branding: OfficialDocPayload['branding'];
}

interface OfficialReportsCertPanelProps {
  isSuperadmin?: boolean;
  onNotify?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

type PanelTab = 'learners' | 'issued' | 'branding';
type EligibilityFilter = 'All' | 'Eligible' | 'Not Eligible' | 'Issued';

export const OfficialReportsCertPanel: React.FC<OfficialReportsCertPanelProps> = ({
  isSuperadmin = false,
  onNotify,
}) => {
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;
  const inFlightRef = useRef(false);

  const [activeTab, setActiveTab] = useState<PanelTab>('learners');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<LearnerReportItem[]>([]);
  const [issuedList, setIssuedList] = useState<IssuedCredItem[]>([]);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<number | null>(null);
  const [campusSearch, setCampusSearch] = useState('');

  const [branding, setBranding] = useState<OfficialDocPayload['branding']>({
    institutionName: 'Universitas Sugeng Hartono (USH)',
    institutionLogoUrl: '/image/ush-logo.png',
    elingwayLogoUrl: '/image/brand/logo-icon.png',
    primaryColor: '#1E3A8A',
    directorName: 'Dr. Academic Director',
    directorTitle: 'Head of Language Center',
    elingwaySignatoryName: 'Elingway Academic Board',
    elingwaySignatoryTitle: 'Director of Digital English Village',
  });

  // Multi-level filters & pagination
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [eligibilityFilter, setEligibilityFilter] = useState<EligibilityFilter>('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk selection & actions
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<OfficialDocPayload | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    item: LearnerReportItem;
    documentType: 'certificate' | 'raport';
  } | null>(null);
  const [savingBranding, setSavingBranding] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const loadData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    try {
      const [repRes, certRes] = await Promise.all([
        adminApi.getLearnerReports(),
        adminApi.listIssuedCertificates(),
      ]);
      if (repRes?.success && repRes.data) {
        setItems(Array.isArray(repRes.data.items) ? repRes.data.items : []);
        if (repRes.data.branding) setBranding(repRes.data.branding);
      }
      if (certRes?.success && Array.isArray(certRes.data)) {
        setIssuedList(certRes.data);
      }
    } catch {
      onNotifyRef.current?.('Failed to load official report & certificate data.', 'error');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Group institutions for Superadmin Institution Cards Hub
  const institutionCards = useMemo<InstitutionCardSummary[]>(() => {
    const map = new Map<number, LearnerReportItem[]>();
    for (const item of items) {
      const id = item.institutionId || 1;
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(item);
    }
    const list: InstitutionCardSummary[] = [];
    map.forEach((rows, instId) => {
      const first = rows[0];
      const avg =
        rows.length > 0
          ? Math.round(rows.reduce((acc, r) => acc + r.numericScore100, 0) / rows.length)
          : 0;
      list.push({
        institutionId: instId,
        institutionName: first.institutionName || `Institution #${instId}`,
        logoUrl: first.branding?.institutionLogoUrl || '/image/ush-logo.png',
        primaryColor: first.branding?.primaryColor || '#1E3A8A',
        totalLearners: rows.length,
        eligibleCount: rows.filter((r) => r.eligibility.eligible).length,
        issuedCerts: rows.filter((r) => Boolean(r.issuedCertificate)).length,
        issuedRaports: rows.filter((r) => Boolean(r.issuedRaport)).length,
        avgScore100: avg,
        branding: first.branding,
      });
    });
    return list.sort((a, b) => b.totalLearners - a.totalLearners);
  }, [items]);

  const filteredCampusCards = useMemo(() => {
    const q = campusSearch.trim().toLowerCase();
    if (!q) return institutionCards;
    return institutionCards.filter((c) => c.institutionName.toLowerCase().includes(q));
  }, [institutionCards, campusSearch]);

  const activeCampus = useMemo(
    () => institutionCards.find((c) => c.institutionId === selectedInstitutionId) || null,
    [institutionCards, selectedInstitutionId]
  );

  // Sync branding editor whenever Superadmin drills into a specific campus
  useEffect(() => {
    if (activeCampus?.branding) {
      setBranding(activeCampus.branding);
    }
  }, [activeCampus]);

  // Scoped items & issued credentials for the selected campus (or all for non-superadmin)
  const scopedItems = useMemo(() => {
    if (selectedInstitutionId === null) return items;
    return items.filter((i) => (i.institutionId || 1) === selectedInstitutionId);
  }, [items, selectedInstitutionId]);

  const scopedIssued = useMemo(() => {
    if (selectedInstitutionId === null) return issuedList;
    return issuedList.filter((c) => (c.institutionId || 1) === selectedInstitutionId);
  }, [issuedList, selectedInstitutionId]);

  const scopedSummary = useMemo(() => {
    const avg =
      scopedItems.length > 0
        ? Math.round(scopedItems.reduce((acc, i) => acc + i.numericScore100, 0) / scopedItems.length)
        : 0;
    return {
      totalLearners: scopedItems.length,
      eligibleCount: scopedItems.filter((i) => i.eligibility.eligible).length,
      issuedCertificates: scopedItems.filter((i) => Boolean(i.issuedCertificate)).length,
      issuedRaports: scopedItems.filter((i) => Boolean(i.issuedRaport)).length,
      avgScore100: avg,
    };
  }, [scopedItems]);

  const programs = useMemo(() => {
    const set = new Set(scopedItems.map((i) => i.program).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [scopedItems]);

  const classes = useMemo(() => {
    const pool =
      programFilter === 'All'
        ? scopedItems
        : scopedItems.filter((i) => i.program === programFilter);
    const set = new Set(pool.map((i) => i.className).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [scopedItems, programFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedItems.filter((item) => {
      if (programFilter !== 'All' && item.program !== programFilter) return false;
      if (classFilter !== 'All' && item.className !== classFilter) return false;
      if (eligibilityFilter === 'Eligible' && !item.eligibility.eligible) return false;
      if (eligibilityFilter === 'Not Eligible' && item.eligibility.eligible) return false;
      if (eligibilityFilter === 'Issued' && !item.issuedCertificate && !item.issuedRaport)
        return false;
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.studentEmail.toLowerCase().includes(q) ||
        item.studentCode.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q)
      );
    });
  }, [scopedItems, search, programFilter, classFilter, eligibilityFilter]);

  // Reset to page 1 whenever filters or campus change
  useEffect(() => {
    setPage(1);
  }, [search, programFilter, classFilter, eligibilityFilter, selectedInstitutionId, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const openLearnerPreview = (
    item: LearnerReportItem,
    documentType: 'certificate' | 'raport'
  ) => {
    const existing =
      documentType === 'certificate' ? item.issuedCertificate : item.issuedRaport;
    if (existing?.snapshot?.student) {
      setPreviewTarget(null);
      setPreviewDoc({
        documentType,
        certificateNo: existing.certificateNo,
        verificationCode: existing.verificationCode,
        status: existing.status,
        issuedAt: existing.issuedAt,
        periodLabel: existing.periodLabel,
        student: existing.snapshot.student,
        branding: existing.snapshot.branding || item.branding,
        academics: existing.snapshot.academics,
      });
      return;
    }
    setPreviewTarget({ item, documentType });
    setPreviewDoc({
      documentType,
      status: 'Preview',
      periodLabel: `Academic Period ${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
      student: {
        name: item.studentName,
        email: item.studentEmail,
        studentCode: item.studentCode,
        program: item.program,
        className: item.className,
      },
      branding: item.branding,
      academics: {
        numericScore100: item.numericScore100,
        gradeLetter: item.gradeLetter,
        cefrLevel: item.cefrLevel,
        toeflEstimate: item.toeflEstimate,
        skills6: item.skills6,
        smf: item.smf,
        tutorNote: item.tutorNote,
      },
    });
  };

  const openIssuedPreview = (cred: IssuedCredItem) => {
    setPreviewTarget(null);
    const snap = cred.snapshot || {};
    setPreviewDoc({
      documentType: cred.documentType,
      certificateNo: cred.certificateNo,
      verificationCode: cred.verificationCode,
      status: cred.status,
      issuedAt: cred.issuedAt,
      periodLabel: cred.periodLabel,
      student: snap.student || {
        name: cred.studentName,
        email: cred.studentEmail,
        studentCode: cred.studentCode,
        program: cred.program,
        className: cred.className,
      },
      branding: snap.branding || branding,
      academics: snap.academics || {
        numericScore100: cred.overallScore,
        gradeLetter: cred.gradeLetter,
        cefrLevel: cred.cefrLevel,
        toeflEstimate: cred.toeflEstimate,
        skills6: {
          listening: 75,
          reading: 75,
          speaking: 75,
          writing: 75,
          vocabulary: 75,
          grammar: 75,
        },
        smf: {
          moelasScore: cred.smfScore,
          fuspoelScore: cred.smfScore,
          oselScore: cred.smfScore,
          overallScore: cred.smfScore,
          riskStatus: 'On Track',
        },
      },
    });
  };

  const handleIssue = async (
    item: LearnerReportItem,
    documentType: 'certificate' | 'raport',
    overrideEligibility = false
  ) => {
    const key = `${item.studentEmail}-${documentType}`;
    setBusyKey(key);
    try {
      const res = await adminApi.issueCertificate({
        studentEmail: item.studentEmail,
        documentType,
        overrideEligibility,
        institutionId: item.institutionId,
      });
      onNotifyRef.current?.(
        `${documentType === 'certificate' ? 'Sertifikat' : 'Raport'} resmi diterbitkan untuk ${item.studentName}.`,
        'success'
      );
      await loadData();
      if (res?.data) {
        openIssuedPreview(res.data);
      }
    } catch (err: unknown) {
      onNotifyRef.current?.(
        err instanceof Error ? err.message : 'Gagal menerbitkan dokumen resmi.',
        'error'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkIssue = async (documentType: 'certificate' | 'raport') => {
    const targets = filteredItems.filter((i) => selectedEmails.has(i.studentEmail));
    if (targets.length === 0) return;
    setBulkBusy(true);
    let successCount = 0;
    let failCount = 0;
    for (const item of targets) {
      try {
        await adminApi.issueCertificate({
          studentEmail: item.studentEmail,
          documentType,
          overrideEligibility: documentType === 'raport' || !item.eligibility.eligible,
          institutionId: item.institutionId,
        });
        successCount += 1;
      } catch {
        failCount += 1;
      }
    }
    setBulkBusy(false);
    setSelectedEmails(new Set());
    onNotifyRef.current?.(
      `Bulk Issue ${documentType === 'certificate' ? 'Sertifikat' : 'Raport'}: ${successCount} berhasil${failCount > 0 ? `, ${failCount} gagal` : ''}.`,
      failCount > 0 ? 'info' : 'success'
    );
    await loadData();
  };

  const [revokeTarget, setRevokeTarget] = useState<IssuedCredItem | null>(null);
  const [revokeReason, setRevokeReason] = useState('Administrative correction / re-issuance');

  const handleRevoke = (cred: IssuedCredItem) => {
    setRevokeTarget(cred);
    setRevokeReason('Administrative correction / re-issuance');
  };

  const handleConfirmRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget) return;
    const trimmed = revokeReason.trim();
    if (trimmed.length < 3) return;
    const cred = revokeTarget;
    setBusyKey(`revoke-${cred.id}`);
    try {
      await adminApi.revokeCertificate(cred.id, trimmed);
      onNotifyRef.current?.(`Dokumen ${cred.certificateNo} telah dicabut (Revoked).`, 'info');
      setRevokeTarget(null);
      await loadData();
    } catch (err: unknown) {
      onNotifyRef.current?.(
        err instanceof Error ? err.message : 'Gagal mencabut dokumen.',
        'error'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      await adminApi.updateCertificateBranding({
        institutionId: selectedInstitutionId ?? undefined,
        logoUrl: branding.institutionLogoUrl,
        directorName: branding.directorName,
        directorTitle: branding.directorTitle,
        elingwaySignatoryName: branding.elingwaySignatoryName,
        elingwaySignatoryTitle: branding.elingwaySignatoryTitle,
      });
      onNotifyRef.current?.(
        `Dual-logo & penandatangan ${branding.institutionName} disimpan.`,
        'success'
      );
      await loadData();
    } catch (err: unknown) {
      onNotifyRef.current?.(
        err instanceof Error ? err.message : 'Gagal menyimpan branding.',
        'error'
      );
    } finally {
      setSavingBranding(false);
    }
  };

  const toggleSelectOne = (email: string) => {
    setSelectedEmails((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  const allOnPageSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((item) => selectedEmails.has(item.studentEmail));

  const toggleSelectPage = () => {
    setSelectedEmails((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paginatedItems.forEach((i) => next.delete(i.studentEmail));
      } else {
        paginatedItems.forEach((i) => next.add(i.studentEmail));
      }
      return next;
    });
  };

  const selectAllEligible = () => {
    const eligible = filteredItems.filter((i) => i.eligibility.eligible).map((i) => i.studentEmail);
    setSelectedEmails(new Set(eligible));
  };

  const showInstitutionHub = isSuperadmin && selectedInstitutionId === null;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
            <Award className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Official Academic Reports (Raport) &amp; Dual-Logo Certificates
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {showInstitutionHub
                ? 'Pilih institusi/kampus terlebih dahulu untuk mengelola raport, sertifikat massal, dan dual-logo kampus.'
                : activeCampus
                  ? `Ruang kerja dokumen resmi: ${activeCampus.institutionName} (${scopedSummary.totalLearners} siswa)`
                  : 'Analisa performa 6-Skill + SMF per siswa, penerbitan raport & sertifikat resmi berlogo ELINGWAY × Kampus.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isSuperadmin && selectedInstitutionId !== null && (
            <button
              type="button"
              onClick={() => {
                setSelectedInstitutionId(null);
                setSelectedEmails(new Set());
                setProgramFilter('All');
                setClassFilter('All');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Semua Institusi
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* LEVEL 1: SUPERADMIN INSTITUTION CARDS HUB */}
      {showInstitutionHub ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={campusSearch}
                onChange={(e) => setCampusSearch(e.target.value)}
                placeholder="Cari institusi / kampus..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <p className="text-xs text-slate-500 font-medium tabular-nums">
              {filteredCampusCards.length} institusi · {items.length} total siswa
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCampusCards.map((card) => (
              <button
                key={card.institutionId}
                type="button"
                onClick={() => {
                  setSelectedInstitutionId(card.institutionId);
                  setActiveTab('learners');
                }}
                className="text-left rounded-xl border border-slate-200/90 hover:border-indigo-300 hover:shadow-sm bg-white p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={card.logoUrl}
                      alt={card.institutionName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="w-10 h-10 rounded-lg object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-700">
                        {card.institutionName}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3" />
                        {card.totalLearners} siswa terdaftar
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-bold tabular-nums shrink-0">
                    Avg {card.avgScore100}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-100 tabular-nums">
                  <div className="rounded-lg bg-emerald-50/70 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-emerald-800">{card.eligibleCount}</p>
                    <p className="text-[9.5px] font-medium text-emerald-700">Eligible</p>
                  </div>
                  <div className="rounded-lg bg-indigo-50/70 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-indigo-800">{card.issuedCerts}</p>
                    <p className="text-[9.5px] font-medium text-indigo-700">Cert Terbit</p>
                  </div>
                  <div className="rounded-lg bg-amber-50/70 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-amber-900">{card.issuedRaports}</p>
                    <p className="text-[9.5px] font-medium text-amber-800">Raport</p>
                  </div>
                </div>
              </button>
            ))}

            {!loading && filteredCampusCards.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs text-slate-400">
                Tidak ada institusi yang cocok dengan pencarian.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* LEVEL 2 & 3: CAMPUS WORKSPACE (KPIs + FILTERS + PAGINATION + BULK ISSUE) */
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Avg Academic Score</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{scopedSummary.avgScore100}/100</p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3">
              <p className="text-[11px] font-medium text-emerald-700">Eligible for Certificate</p>
              <p className="text-lg font-bold text-emerald-800 mt-0.5">
                {scopedSummary.eligibleCount} / {scopedSummary.totalLearners}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 p-3">
              <p className="text-[11px] font-medium text-indigo-700">Certificates Issued</p>
              <p className="text-lg font-bold text-indigo-800 mt-0.5">
                {scopedSummary.issuedCertificates}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-3">
              <p className="text-[11px] font-medium text-amber-800">Raports Issued</p>
              <p className="text-lg font-bold text-amber-900 mt-0.5">{scopedSummary.issuedRaports}</p>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2.5">
            {(
              [
                { id: 'learners', label: `Learner Report Cards (${scopedItems.length})`, icon: FileText },
                { id: 'issued', label: `Issued Credentials (${scopedIssued.length})`, icon: ShieldCheck },
                { id: 'branding', label: 'Dual-Logo & Signatories', icon: Palette },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: LEARNER REPORT CARDS */}
          {activeTab === 'learners' && (
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
                <div className="relative lg:col-span-4">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, kode, email, kelas..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <select
                  value={programFilter}
                  onChange={(e) => {
                    setProgramFilter(e.target.value);
                    setClassFilter('All');
                  }}
                  className="lg:col-span-3 px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-medium text-slate-700"
                >
                  {programs.map((p) => (
                    <option key={p} value={p}>
                      {p === 'All' ? 'All Programs' : p}
                    </option>
                  ))}
                </select>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="lg:col-span-3 px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-medium text-slate-700"
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Classes / Cohorts' : c}
                    </option>
                  ))}
                </select>
                <select
                  value={eligibilityFilter}
                  onChange={(e) => setEligibilityFilter(e.target.value as EligibilityFilter)}
                  className="lg:col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white font-medium text-slate-700"
                >
                  <option value="All">All Status</option>
                  <option value="Eligible">Eligible (4/4)</option>
                  <option value="Not Eligible">Belum Eligible</option>
                  <option value="Issued">Sudah Terbit</option>
                </select>
              </div>

              {/* Bulk Selection & Batch Issue Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {selectedEmails.size} dipilih
                  </span>
                  <button
                    type="button"
                    onClick={selectAllEligible}
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-emerald-700 cursor-pointer"
                  >
                    Select All Eligible ({filteredItems.filter((i) => i.eligibility.eligible).length})
                  </button>
                  {selectedEmails.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmails(new Set())}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {selectedEmails.size > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkIssue('raport')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {bulkBusy ? 'Memproses...' : `Bulk Issue Raport (${selectedEmails.size})`}
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkIssue('certificate')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Award className="w-3.5 h-3.5" />
                      {bulkBusy ? 'Memproses...' : `Bulk Issue Cert (${selectedEmails.size})`}
                    </button>
                  </div>
                )}
              </div>

              {/* Learner Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                      <th className="py-2 pr-2 w-7">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleSelectPage}
                          aria-label="Select all on page"
                          className="rounded border-slate-300 cursor-pointer"
                        />
                      </th>
                      <th className="py-2 pr-3">Learner</th>
                      <th className="py-2 px-2">Score / Grade</th>
                      <th className="py-2 px-2">CEFR / SMF</th>
                      <th className="py-2 px-2">Eligibility</th>
                      <th className="py-2 pl-2 text-right">Official Raport &amp; Certificate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {paginatedItems.map((item) => (
                      <tr key={item.learnerId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedEmails.has(item.studentEmail)}
                            onChange={() => toggleSelectOne(item.studentEmail)}
                            aria-label={`Select ${item.studentName}`}
                            className="rounded border-slate-300 cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="font-bold text-slate-900">{item.studentName}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.studentCode} · {item.program} · {item.className}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 tabular-nums">
                          <span className="font-bold text-slate-900">{item.numericScore100}/100</span>{' '}
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                            {item.gradeLetter}
                          </span>
                          {item.toeflEstimate && (
                            <p className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                              Est. TOEFL {item.toeflEstimate}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-2 tabular-nums">
                          <p className="font-semibold text-slate-800">{item.cefrLevel}</p>
                          <p className="text-[10.5px] text-slate-500">
                            SMF {item.smf.overallScore.toFixed(1)}/5 ({item.smf.riskStatus})
                          </p>
                        </td>
                        <td className="py-2.5 px-2">
                          {item.eligibility.eligible ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Eligible (4/4)
                            </span>
                          ) : (
                            <span
                              title={item.eligibility.unmetCriteria.join(' • ')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10.5px] font-semibold"
                            >
                              <ShieldAlert className="w-3 h-3" />
                              {item.eligibility.passedCount}/{item.eligibility.totalCount} Met
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openLearnerPreview(item, 'raport')}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              Raport
                            </button>
                            <button
                              type="button"
                              onClick={() => openLearnerPreview(item, 'certificate')}
                              className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-[11px] font-semibold text-indigo-800 cursor-pointer"
                            >
                              Certificate
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `${item.studentEmail}-raport`}
                              onClick={() => void handleIssue(item, 'raport', true)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {item.issuedRaport ? 'Re-Issue Raport' : 'Issue Raport'}
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `${item.studentEmail}-certificate`}
                              onClick={() =>
                                void handleIssue(item, 'certificate', !item.eligibility.eligible)
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {item.issuedCertificate
                                ? 'Re-Issue Cert'
                                : item.eligibility.eligible
                                  ? 'Issue Cert'
                                  : 'Override & Issue'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!loading && paginatedItems.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                          Tidak ada data siswa yang cocok dengan filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600 tabular-nums">
                <div className="flex items-center gap-2">
                  <span>
                    Showing{' '}
                    <strong>
                      {filteredItems.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                      {Math.min(safePage * pageSize, filteredItems.length)}
                    </strong>{' '}
                    of <strong>{filteredItems.length}</strong> learners
                  </span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white text-xs"
                  >
                    <option value={10}>10 / page</option>
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-semibold">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ISSUED CREDENTIALS */}
          {activeTab === 'issued' && (
            <div className="divide-y divide-slate-100">
              {scopedIssued.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  Belum ada Raport atau Sertifikat resmi yang diterbitkan untuk institusi ini.
                </p>
              )}
              {scopedIssued.map((cred) => (
                <div
                  key={cred.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          cred.documentType === 'certificate'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {cred.documentType}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{cred.studentName}</span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {cred.certificateNo}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          cred.status === 'Issued'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {cred.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {cred.institutionName} · {cred.program} · Score {cred.overallScore}/100 (
                      {cred.gradeLetter}) · Verify Code:{' '}
                      <span className="font-mono font-semibold text-slate-700">
                        {cred.verificationCode}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openIssuedPreview(cred)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Open / Print PDF
                    </button>
                    {cred.status === 'Issued' && (
                      <button
                        type="button"
                        disabled={busyKey === `revoke-${cred.id}`}
                        onClick={() => void handleRevoke(cred)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3 h-3" />
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: DUAL-LOGO & SIGNATORY BRANDING */}
          {activeTab === 'branding' && (
            <form onSubmit={handleSaveBranding} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={branding.elingwayLogoUrl || '/image/brand/logo-icon.png'}
                    alt="Elingway Logo"
                    className="h-10 w-auto object-contain"
                  />
                  <span className="text-slate-300 font-bold">×</span>
                  <img
                    src={branding.institutionLogoUrl || '/image/ush-logo.png'}
                    alt={branding.institutionName}
                    className="h-11 w-11 object-contain rounded-lg border border-slate-200 bg-white p-1"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Live Dual-Logo Preview ({branding.institutionName})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Kedua logo ini akan tampil otomatis di header Raport &amp; Sertifikat Resmi kampus ini.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingLogo ? 'Mengunggah...' : 'Upload Logo Kampus'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingLogo(true);
                      try {
                        const up = await uploadBinaryFile(file, 'materials');
                        setBranding((prev) => ({
                          ...prev,
                          institutionLogoUrl: up.downloadUrl || `/api/files/${up.id}/download`,
                        }));
                        onNotifyRef.current?.(
                          'Logo kampus berhasil diunggah. Klik Simpan Branding.',
                          'success'
                        );
                      } catch {
                        onNotifyRef.current?.('Gagal mengunggah logo kampus.', 'error');
                      } finally {
                        setUploadingLogo(false);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Logo Kampus URL</label>
                  <input
                    type="text"
                    value={branding.institutionLogoUrl}
                    onChange={(e) =>
                      setBranding((prev) => ({ ...prev, institutionLogoUrl: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div className="hidden sm:block" />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Penandatangan Kampus (Nama)
                  </label>
                  <input
                    type="text"
                    value={branding.directorName}
                    onChange={(e) =>
                      setBranding((prev) => ({ ...prev, directorName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan Penandatangan Kampus
                  </label>
                  <input
                    type="text"
                    value={branding.directorTitle}
                    onChange={(e) =>
                      setBranding((prev) => ({ ...prev, directorTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Penandatangan ELINGWAY (Nama)
                  </label>
                  <input
                    type="text"
                    value={branding.elingwaySignatoryName}
                    onChange={(e) =>
                      setBranding((prev) => ({ ...prev, elingwaySignatoryName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan Penandatangan ELINGWAY
                  </label>
                  <input
                    type="text"
                    value={branding.elingwaySignatoryTitle}
                    onChange={(e) =>
                      setBranding((prev) => ({ ...prev, elingwaySignatoryTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingBranding}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingBranding ? 'Menyimpan...' : 'Simpan Branding & Penandatangan'}
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-doc-title"
        >
          <form
            onSubmit={handleConfirmRevoke}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <h3 id="revoke-doc-title" className="text-sm font-extrabold text-slate-900">
              Cabut Dokumen {revokeTarget.certificateNo}
            </h3>
            <div>
              <label htmlFor="revoke-doc-reason" className="block text-xs font-bold text-slate-700 mb-1.5">
                Alasan pencabutan (min. 3 karakter)
              </label>
              <textarea
                id="revoke-doc-reason"
                rows={3}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                required
                minLength={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busyKey === `revoke-${revokeTarget.id}` || revokeReason.trim().length < 3}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyKey === `revoke-${revokeTarget.id}` ? 'Mencabut...' : 'Cabut Dokumen'}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewDoc && (
        <OfficialDocumentPreviewModal
          doc={previewDoc}
          onClose={() => {
            setPreviewDoc(null);
            setPreviewTarget(null);
          }}
          issuing={
            previewTarget
              ? busyKey === `${previewTarget.item.studentEmail}-${previewTarget.documentType}`
              : false
          }
          issueLabel={
            previewTarget?.documentType === 'certificate'
              ? previewTarget.item.eligibility.eligible
                ? 'Terbitkan Sertifikat Resmi'
                : 'Override & Terbitkan Sertifikat'
              : 'Terbitkan Raport Resmi'
          }
          onIssueOfficial={
            previewTarget
              ? () =>
                  void handleIssue(
                    previewTarget.item,
                    previewTarget.documentType,
                    previewTarget.documentType === 'raport' ||
                      !previewTarget.item.eligibility.eligible
                  )
              : undefined
          }
        />
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  GraduationCap,
  Loader2,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { LearnerItem } from '../../../models/learnersModel';
import { CampusDirectoryData, CampusSummaryItem } from '../../../controllers/useLearners';

interface CampusDirectoryPanelProps {
  directory: CampusDirectoryData | null;
  loading: boolean;
  onOpenCampus: (institutionId: number) => void;
  onSearchLearnersAcrossCampuses: (query: string) => Promise<LearnerItem[]>;
  onJumpToLearner: (learner: LearnerItem) => void;
}

type CampusSortMode = 'learners' | 'at-risk' | 'name';

export const CampusDirectoryPanel: React.FC<CampusDirectoryPanelProps> = ({
  directory,
  loading,
  onOpenCampus,
  onSearchLearnersAcrossCampuses,
  onJumpToLearner,
}) => {
  const [campusSearch, setCampusSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<CampusSortMode>('learners');

  // Global cross-campus learner quick lookup (live server-side search)
  const [globalLearnerQuery, setGlobalLearnerQuery] = useState('');
  const [globalMatches, setGlobalMatches] = useState<LearnerItem[]>([]);
  const [globalSearching, setGlobalSearching] = useState(false);

  useEffect(() => {
    const q = globalLearnerQuery.trim();
    if (q.length < 2) {
      setGlobalMatches([]);
      setGlobalSearching(false);
      return;
    }
    let cancelled = false;
    setGlobalSearching(true);
    const timer = window.setTimeout(() => {
      onSearchLearnersAcrossCampuses(q)
        .then((rows) => {
          if (!cancelled) setGlobalMatches(rows);
        })
        .catch(() => {
          if (!cancelled) setGlobalMatches([]);
        })
        .finally(() => {
          if (!cancelled) setGlobalSearching(false);
        });
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [globalLearnerQuery, onSearchLearnersAcrossCampuses]);

  const campuses = directory?.campuses ?? [];
  const totals = directory?.totals;

  const filteredCampuses = useMemo(() => {
    const q = campusSearch.trim().toLowerCase();
    const matched = campuses.filter((c) => {
      if (statusFilter !== 'All' && c.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'at-risk') {
        if (b.atRiskLearners !== a.atRiskLearners) return b.atRiskLearners - a.atRiskLearners;
        return b.totalLearners - a.totalLearners;
      }
      if (b.totalLearners !== a.totalLearners) return b.totalLearners - a.totalLearners;
      return a.name.localeCompare(b.name);
    });
  }, [campuses, campusSearch, statusFilter, sortBy]);

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const renderCampusBadgeStatus = (status: string) => {
    const st = status.toLowerCase();
    if (st === 'active') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
    }
    if (st === 'pending') {
      return 'bg-amber-50 text-amber-700 border-amber-200/70';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const kpis = [
    {
      label: 'Subscribed Campuses',
      value: String(totals?.campuses ?? campuses.length),
      caption: `${totals?.activeClasses ?? 0} active classes`,
      icon: <Building2 className="w-5 h-5 text-blue-600" />,
      bg: 'bg-blue-100/80',
    },
    {
      label: 'Total Learners',
      value: (totals?.totalLearners ?? 0).toLocaleString('en-US'),
      caption: `${totals?.newLast30Days ?? 0} joined in last 30d`,
      icon: <Users className="w-5 h-5 text-indigo-600" />,
      bg: 'bg-indigo-100/80',
    },
    {
      label: 'Active Learners',
      value: (totals?.activeLearners ?? 0).toLocaleString('en-US'),
      caption:
        totals && totals.totalLearners > 0
          ? `${Math.round((totals.activeLearners / totals.totalLearners) * 100)}% across platform`
          : 'No learners yet',
      icon: <UserCheck className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-100/80',
    },
    {
      label: 'At Risk Learners',
      value: (totals?.atRiskLearners ?? 0).toLocaleString('en-US'),
      caption:
        totals && totals.totalLearners > 0
          ? `Avg progress ${totals.avgProgress}%`
          : 'No alerts',
      icon: <AlertTriangle className="w-5 h-5 text-rose-600" />,
      bg: 'bg-rose-100/80',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Platform-Wide KPI Summary (Live MySQL Aggregate) */}
      {loading && !directory ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5 animate-pulse"
            >
              <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 bg-slate-100 rounded" />
                <div className="h-6 w-12 bg-slate-200/80 rounded" />
                <div className="h-2.5 w-20 bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${kpi.bg}`}
              >
                {kpi.icon}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 block truncate">
                  {kpi.label}
                </span>
                <span className="text-2xl font-black text-slate-800 leading-tight block mt-0.5">
                  {kpi.value}
                </span>
                <span className="text-[10.5px] font-semibold text-slate-400 block mt-1 truncate">
                  {kpi.caption}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. Cross-Campus Learner Quick Lookup */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-800 leading-tight">
                Quick Lookup Across All Campuses
              </h2>
              <p className="text-[11px] text-slate-400">
                Search any learner by name, email, or student ID to jump directly to their campus roster.
              </p>
            </div>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalLearnerQuery}
              onChange={(e) => setGlobalLearnerQuery(e.target.value)}
              placeholder="Search student name, email, or ID..."
              className="w-full pl-8 pr-8 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:bg-white text-slate-700"
            />
            {globalSearching ? (
              <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
            ) : globalLearnerQuery ? (
              <button
                type="button"
                onClick={() => setGlobalLearnerQuery('')}
                aria-label="Clear cross-campus search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {globalLearnerQuery.trim().length >= 2 && !globalSearching && (
          <div className="border-t border-slate-100 pt-3">
            {globalMatches.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">
                No learners found across any campus for &ldquo;{globalLearnerQuery.trim()}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl max-h-64 overflow-y-auto">
                {globalMatches.map((learner) => (
                  <button
                    key={`${learner.institutionId ?? 1}-${learner.id}`}
                    type="button"
                    onClick={() => onJumpToLearner(learner)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-emerald-50/40 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {learner.avatar ? (
                        <img
                          src={learner.avatar}
                          alt={learner.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-100 shrink-0"
                        />
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${learner.initialsBg}`}
                        >
                          {learner.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {learner.name}{' '}
                          <span className="font-mono text-[10.5px] font-medium text-slate-400">
                            · {learner.studentId}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {learner.email} · {learner.classCode}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {learner.institutionName && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold whitespace-nowrap">
                          {learner.institutionName}
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Per-Campus Directory Grid */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
              Campus Roster Directory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select an institution to manage its classes, learners, enrollment, and progress in isolation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={campusSearch}
                onChange={(e) => setCampusSearch(e.target.value)}
                placeholder="Filter campus name..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <select
              aria-label="Filter campus status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Inactive">Inactive</option>
            </select>
            <select
              aria-label="Sort campuses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CampusSortMode)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
            >
              <option value="learners">Most Learners</option>
              <option value="at-risk">Most At Risk</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {loading && !directory ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-100 p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-36 bg-slate-200/80 rounded" />
                    <div className="h-2.5 w-20 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-14 rounded-xl bg-slate-50" />
                  <div className="h-14 rounded-xl bg-slate-50" />
                  <div className="h-14 rounded-xl bg-slate-50" />
                </div>
                <div className="h-8 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredCampuses.length === 0 ? (
          <div className="py-12 text-center rounded-2xl border border-dashed border-slate-200 space-y-2">
            <p className="text-xs font-bold text-slate-600">
              No institutions match your current filter.
            </p>
            {(campusSearch || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setCampusSearch('');
                  setStatusFilter('All');
                }}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Reset Campus Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCampuses.map((campus: CampusSummaryItem) => (
              <div
                key={campus.institutionId}
                onClick={() => onOpenCampus(campus.institutionId)}
                className="group rounded-2xl border border-slate-200/90 bg-white p-4 flex flex-col justify-between gap-3.5 hover:border-emerald-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {campus.logo ? (
                        <img
                          src={campus.logo}
                          alt={campus.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center text-xs font-black shrink-0">
                          {getInitials(campus.shortName || campus.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-xs font-extrabold text-slate-900 leading-snug truncate group-hover:text-emerald-700 transition-colors">
                          {campus.name}
                        </h3>
                        <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {campus.shortName ? `${campus.shortName} · ` : ''}
                          {campus.type}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${renderCampusBadgeStatus(
                        campus.status
                      )}`}
                    >
                      {campus.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100/80 text-center">
                      <p className="text-sm font-black text-slate-800 tabular-nums">
                        {campus.totalLearners}
                      </p>
                      <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Learners</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-100/80 text-center">
                      <p className="text-sm font-black text-slate-800 tabular-nums">
                        {campus.activeClassesCount}
                      </p>
                      <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Classes</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100/80 text-center">
                      <p className="text-sm font-black text-emerald-700 tabular-nums">
                        {campus.avgProgress}%
                      </p>
                      <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Avg Prog.</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 min-w-0">
                    <span>
                      Active: <strong className="text-emerald-700">{campus.activeLearners}</strong>
                    </span>
                    {campus.atRiskLearners > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-bold">
                        {campus.atRiskLearners} At Risk
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCampus(campus.institutionId);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    <span>Open Roster</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

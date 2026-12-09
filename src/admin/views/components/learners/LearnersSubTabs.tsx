import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, Activity, CheckCircle2, ArrowUpDown } from 'lucide-react';
import { LearnerItem } from '../../../models/learnersModel';
import { paginateMeta } from '../../../lib/pagination';
import { TablePagination } from '../TablePagination';

const SubTabSkeleton: React.FC = () => (
  <div className="space-y-2.5 animate-pulse">
    {[0, 1, 2, 3, 4].map((idx) => (
      <div
        key={idx}
        className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between gap-3"
      >
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-36 bg-slate-200/80 rounded" />
          <div className="h-2.5 w-48 bg-slate-100 rounded" />
        </div>
        <div className="h-3 w-28 bg-slate-100 rounded-full shrink-0" />
      </div>
    ))}
  </div>
);

export const ProgressOverviewTabView: React.FC<{
  learners: LearnerItem[];
  isLoading?: boolean;
}> = ({ learners, isLoading = false }) => {
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(learners.length / perPage));
    if (page > totalPages) setPage(1);
  }, [learners.length, perPage, page]);

  const sorted = useMemo(
    () =>
      [...learners].sort((a, b) =>
        sortOrder === 'desc' ? b.progress - a.progress : a.progress - b.progress
      ),
    [learners, sortOrder]
  );

  const { start, end } = paginateMeta(sorted.length, page, perPage);
  const pageRows = sorted.slice(start, end);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">Progress Overview</h3>
            <p className="text-xs text-slate-500">
              Live progress per learner ({learners.length} matching current filters).
            </p>
          </div>
        </div>
        {learners.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
              setPage(1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <span>{sortOrder === 'desc' ? 'Highest First' : 'Lowest First'}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <SubTabSkeleton />
      ) : pageRows.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No learners match the current filters.
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {pageRows.map((learner) => (
              <div
                key={learner.id}
                className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{learner.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {learner.program} &bull; {learner.classCode}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:w-64 shrink-0">
                  <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        learner.progress >= 70
                          ? 'bg-emerald-500'
                          : learner.progress >= 40
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${learner.progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-extrabold text-slate-700 w-10 text-right">
                    {learner.progress}%
                  </span>
                </div>
              </div>
            ))}
          </div>
          {sorted.length > perPage && (
            <TablePagination
              total={sorted.length}
              noun="learners"
              currentPage={page}
              perPage={perPage}
              onPageChange={setPage}
              onPerPageChange={(n) => {
                setPerPage(n);
                setPage(1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

export const EngagementTabView: React.FC<{
  learners: LearnerItem[];
  isLoading?: boolean;
}> = ({ learners, isLoading = false }) => {
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(learners.length / perPage));
    if (page > totalPages) setPage(1);
  }, [learners.length, perPage, page]);

  const sorted = useMemo(
    () =>
      [...learners].sort((a, b) =>
        sortOrder === 'desc'
          ? b.engagementScore - a.engagementScore
          : a.engagementScore - b.engagementScore
      ),
    [learners, sortOrder]
  );

  const { start, end } = paginateMeta(sorted.length, page, perPage);
  const pageRows = sorted.slice(start, end);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">Learner Engagement</h3>
            <p className="text-xs text-slate-500">
              Computed from live progress, scores, attendance, and sign-in recency.
            </p>
          </div>
        </div>
        {learners.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
              setPage(1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <span>{sortOrder === 'desc' ? 'Most Engaged' : 'Needs Attention'}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <SubTabSkeleton />
      ) : pageRows.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No learners match the current filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pageRows.map((learner) => (
              <div
                key={learner.id}
                className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{learner.name}</p>
                  <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">
                    Last login: {learner.lastActive}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {learner.hasActivityData ? (
                    <>
                      <span className="text-sm font-black text-blue-600">
                        {learner.engagementScore}/100
                      </span>
                      <p className="text-[10px] font-semibold text-slate-400">
                        Engagement Index
                      </p>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-bold text-slate-400">No activity</span>
                      <p className="text-[10px] font-medium text-slate-400">Not started</p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          {sorted.length > perPage && (
            <TablePagination
              total={sorted.length}
              noun="learners"
              currentPage={page}
              perPage={perPage}
              onPageChange={setPage}
              onPerPageChange={(n) => {
                setPerPage(n);
                setPage(1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

export const CompletionTabView: React.FC<{
  learners: LearnerItem[];
  isLoading?: boolean;
}> = ({ learners, isLoading = false }) => {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(learners.length / perPage));
    if (page > totalPages) setPage(1);
  }, [learners.length, perPage, page]);

  const { start, end } = paginateMeta(learners.length, page, perPage);
  const pageRows = learners.slice(start, end);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">Unit Completion</h3>
          <p className="text-xs text-slate-500">
            Completed learning steps and unit contents tracked in LearnSpace.
          </p>
        </div>
      </div>

      {isLoading ? (
        <SubTabSkeleton />
      ) : pageRows.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No learners match the current filters.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10.5px]">
                  <th className="pb-2.5 font-semibold">Learner</th>
                  <th className="pb-2.5 font-semibold">Program</th>
                  <th className="pb-2.5 font-semibold">Units Completed</th>
                  <th className="pb-2.5 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {pageRows.map((learner) => (
                  <tr key={learner.id}>
                    <td className="py-3 font-bold text-slate-800">{learner.name}</td>
                    <td className="py-3 text-slate-600">{learner.program}</td>
                    <td className="py-3 font-semibold text-slate-700">
                      {learner.totalUnits > 0 ? (
                        `${learner.completedUnits} / ${learner.totalUnits} items`
                      ) : (
                        <span className="text-slate-400 font-medium">Not started (0)</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          learner.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : learner.status === 'At Risk'
                              ? 'bg-rose-50 text-rose-600'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {learner.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {learners.length > perPage && (
            <TablePagination
              total={learners.length}
              noun="learners"
              currentPage={page}
              perPage={perPage}
              onPageChange={setPage}
              onPerPageChange={(n) => {
                setPerPage(n);
                setPage(1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
};


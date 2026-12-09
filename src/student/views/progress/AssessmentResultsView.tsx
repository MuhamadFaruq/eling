import React, { useState } from 'react';
import {
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Award,
  ChevronRight,
  FileCheck,
} from 'lucide-react';
import { AssessmentRecord } from '../../models/myProgressModel';

interface AssessmentResultsViewProps {
  records: AssessmentRecord[];
  onViewDetails?: (record: AssessmentRecord) => void;
}

export const AssessmentResultsView: React.FC<AssessmentResultsViewProps> = ({
  records,
  onViewDetails,
}) => {
  const [typeFilter, setTypeFilter] = useState('All');
  const [unitFilter, setUnitFilter] = useState('All');
  const [timeFilter, setTimeFilter] = useState('All Time');

  const timeDays =
    timeFilter === 'Last Month'
      ? 30
      : timeFilter === 'Last 3 Months'
      ? 90
      : timeFilter === 'Last 6 Months'
      ? 180
      : 0;

  const filteredRecords = records.filter((r) => {
    if (typeFilter !== 'All' && r.type !== typeFilter) return false;
    if (unitFilter !== 'All' && !r.unit.includes(unitFilter)) return false;
    if (timeDays > 0 && r.date) {
      const parsed = new Date(r.date);
      if (!Number.isNaN(parsed.getTime())) {
        const diffDays = (Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > timeDays) return false;
      }
    }
    return true;
  });

  const numericScores = filteredRecords
    .map((r) => {
      const m = String(r.score || '').match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
      if (!m) return null;
      const num = Number(m[1]);
      const den = Number(m[2]);
      if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
      return Math.round((num / den) * 100);
    })
    .filter((v): v is number => v !== null);

  const avgScore =
    numericScores.length > 0
      ? Math.round(numericScores.reduce((a, b) => a + b, 0) / numericScores.length)
      : null;
  const completedCount = numericScores.length;
  const inProgressCount = filteredRecords.filter((r) =>
    String(r.score || '').toLowerCase().includes('pending')
  ).length;
  const notStartedCount = Math.max(0, filteredRecords.length - completedCount - inProgressCount);

  const getTypeBadge = (type: AssessmentRecord['type']) => {
    switch (type) {
      case 'Quiz':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Assignment':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Speaking':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Group Assignment':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Achievement Test':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mr-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <span>Filters:</span>
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option value="All">All Types</option>
            <option value="Quiz">Quiz</option>
            <option value="Assignment">Assignment</option>
            <option value="Speaking">Speaking</option>
            <option value="Group Assignment">Group Assignment</option>
            <option value="Achievement Test">Achievement Test</option>
          </select>

          {/* Unit Filter */}
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option value="All">All Units</option>
            <option value="Unit 1">Unit 1</option>
            <option value="Unit 2">Unit 2</option>
            <option value="Unit 3">Unit 3</option>
          </select>

          {/* Time Filter */}
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            <option>Last 6 Months</option>
            <option>Last 3 Months</option>
            <option>Last Month</option>
            <option>All Time</option>
          </select>
        </div>

        <span className="text-xs text-gray-500">
          Showing <span className="font-bold text-gray-800">{filteredRecords.length}</span> results
        </span>
      </div>

      {/* 2. Stat Summary Cards (4 Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Average Score</div>
            <div className="text-lg font-bold text-gray-900">
              {avgScore !== null ? `${avgScore} / 100` : '—'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Completed</div>
            <div className="text-lg font-bold text-gray-900">{completedCount}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">In Progress</div>
            <div className="text-lg font-bold text-gray-900">{inProgressCount}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gray-50 text-gray-400 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Not Started</div>
            <div className="text-lg font-bold text-gray-900">{notStartedCount}</div>
          </div>
        </div>
      </div>

      {/* 3. Detailed Assessment Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-200/80 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Assessment Task</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Score</th>
                <th className="py-3.5 px-4">Feedback</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {filteredRecords.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50/60 transition-colors group">
                  {/* Title & Unit */}
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center shrink-0">
                        <FileCheck className="w-4 h-4 text-teal-600" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                          {record.title}
                        </div>
                        <div className="text-[11px] text-gray-500">{record.unit}</div>
                      </div>
                    </div>
                  </td>

                  {/* Type Badge */}
                  <td className="py-4 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getTypeBadge(
                        record.type
                      )}`}
                    >
                      {record.type}
                    </span>
                  </td>

                  {/* Score */}
                  <td className="py-4 px-4 font-bold text-gray-900">{record.score}</td>

                  {/* Feedback Badge */}
                  <td className="py-4 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${record.feedbackColor}`}
                    >
                      {record.feedback}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="py-4 px-4 text-gray-500">{record.date}</td>

                  {/* Action */}
                  <td className="py-4 px-5 text-right">
                    <button
                      onClick={() => onViewDetails && onViewDetails(record)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>View Details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

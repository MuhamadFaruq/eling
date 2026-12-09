import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Award,
  ArrowRight,
  Lock,
  ChevronDown,
  Play,
} from 'lucide-react';
import { FormFocusedTaskItem } from '../../models/assessmentTaskModel';

interface FormFocusedTasksViewProps {
  tasks: FormFocusedTaskItem[];
  unitFilter: string;
  setUnitFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  onOpenTask?: (task: FormFocusedTaskItem) => void;
}

export const FormFocusedTasksView: React.FC<FormFocusedTasksViewProps> = ({
  tasks,
  unitFilter,
  setUnitFilter,
  statusFilter,
  setStatusFilter,
  onOpenTask,
}) => {
  const [openDetailId, setOpenDetailId] = useState<number | string | null>(null);
  const normalizedStatusMap: Record<string, string> = {
    'In Progress': 'in-progress',
    'Not Started': 'not-started',
    Locked: 'locked',
  };
  const filteredTasks = tasks.filter((t) => {
    if (unitFilter && unitFilter !== 'All Units') {
      const unitPrefix = unitFilter.split(':')[0].trim().toLowerCase();
      if (unitPrefix && !t.unit.toLowerCase().includes(unitPrefix)) return false;
    }
    if (statusFilter && statusFilter !== 'All Status') {
      const target = normalizedStatusMap[statusFilter] || statusFilter.toLowerCase();
      if (t.status !== target) return false;
    }
    return true;
  });
  return (
    <div className="space-y-4">
      {/* Title & Filter Dropdowns Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-800">
            Form-focused Tasks
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Practice and apply specific language forms in meaningful contexts.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Unit Filter */}
          <div className="relative">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="appearance-none bg-white border border-slate-200/90 rounded-xl px-3 py-1.5 pr-8 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option>All Units</option>
              <option>Unit 3: Campus Life</option>
              <option>Unit 2: Academic Goals</option>
              <option>Unit 1: Introductions</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-white border border-slate-200/90 rounded-xl px-3 py-1.5 pr-8 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option>All Status</option>
              <option>In Progress</option>
              <option>Not Started</option>
              <option>Locked</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Filtered Task Cards Stack */}
      <div className="space-y-3.5">
        {filteredTasks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500">
            Tidak ada tugas untuk filter yang dipilih.
          </div>
        ) : (
          filteredTasks.map((task) => {
          const isLocked = task.status === 'locked';
          const isInProgress = task.status === 'in-progress';

          return (
            <div
              key={task.id}
              className={`bg-white rounded-2xl border p-4 sm:p-4.5 transition-all duration-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 ${
                isLocked
                  ? 'border-slate-200/60 opacity-80 bg-slate-50/50'
                  : 'border-slate-200/80 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              {/* Left Part: Thumbnail + Information */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1 min-w-0">
                {/* Thumbnail */}
                <div className="relative w-full sm:w-44 h-28 shrink-0 rounded-xl overflow-hidden bg-slate-100 shadow-2xs">
                  <img
                    src={task.thumbnail}
                    alt={task.title}
                    className="w-full h-full object-cover"
                  />
                  {!isLocked && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-white/90 text-slate-800 flex items-center justify-center shadow-sm">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5 text-blue-600" />
                      </div>
                    </div>
                  )}
                  {isLocked && (
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-slate-900/80 text-white flex items-center justify-center shadow-sm">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70 inline-block">
                    {task.unit}
                  </span>

                  <h4 className="text-sm font-extrabold text-slate-800 leading-snug">
                    {task.title}
                  </h4>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {task.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Middle/Right Part: Metadata + Status + Action Button */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                {/* Meta details */}
                <div className="space-y-1 text-right sm:text-left lg:text-right">
                  <div className="flex items-center lg:justify-end gap-1.5 text-[11px] text-slate-500 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Due Date</span>
                    <span className="font-bold text-slate-700">{task.dueDate}</span>
                  </div>
                  <div className="flex items-center lg:justify-end gap-1.5 text-[11px] text-slate-500 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Estimated Time:</span>
                    <span className="font-bold text-slate-700">{task.estimatedTime}</span>
                  </div>
                  <div className="flex items-center lg:justify-end gap-1.5 text-[11px] text-amber-600 font-bold">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>Points: {task.points} points</span>
                  </div>
                </div>

                {/* Status and Action Button */}
                <div className="flex flex-col items-end gap-1.5 w-full sm:w-auto">
                  {/* Status Badge */}
                  <div>
                    {isInProgress && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        In Progress
                      </span>
                    )}
                    {task.status === 'not-started' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-600">
                        Not Started
                      </span>
                    )}
                    {isLocked && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-500 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Locked
                      </span>
                    )}
                  </div>

                  {/* Primary Button */}
                  {!isLocked ? (
                    <button
                      onClick={() => onOpenTask?.(task)}
                      className={`w-full sm:w-auto px-5 py-2 rounded-xl text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        isInProgress
                          ? 'bg-[#1E70EB] hover:bg-blue-700'
                          : 'bg-[#1E70EB] hover:bg-blue-700'
                      }`}
                    >
                      <span>{isInProgress ? 'Continue' : 'Start Task'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <p className="text-[10px] text-slate-400 font-medium">
                      Complete previous tasks to unlock
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpenDetailId(openDetailId === task.id ? null : task.id)}
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {openDetailId === task.id ? 'Hide Details' : 'View Details'}
                  </button>
                  {openDetailId === task.id ? (
                    <p className="w-full text-[11px] text-slate-500 leading-relaxed">
                      {task.description || task.title}. Status: {task.status}.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })
        )}
      </div>
    </div>
  );
};

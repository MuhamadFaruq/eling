import React, { useState } from 'react';
import {
  Users,
  ChevronRight,
  Calendar,
  Presentation,
  Video,
  Crown,
  MessageSquare,
} from 'lucide-react';
import { GroupMember } from '../../models/assessmentTaskModel';

interface GroupAssignmentViewProps {
  members: GroupMember[];
}

export const GroupAssignmentView: React.FC<GroupAssignmentViewProps> = ({ members }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'members' | 'discussion' | 'submission'>('details');

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#FFF1F2] via-[#FFE4E6] to-[#FFF1F2] rounded-2xl border border-rose-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Group Assignment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Collaborate with your peers to complete meaningful tasks.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-campus-life.webp"
              alt="Group Collaboration"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Assessment Tasks</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Group Assignment</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-rose-600 font-bold">Group Project: Campus Life Presentation</span>
      </div>

      {/* Header Info Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
              Unit 3
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              Group Project: Campus Life Presentation
            </h3>
          </div>

          <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
            Work in a group to create a short presentation about campus life at your university.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-rose-50 text-rose-700 border border-rose-100">
              Speaking
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Group Work
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Presentation
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              100 points
            </span>
          </div>
        </div>

        {/* Due Date & Action */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="space-y-1 text-left lg:text-right text-xs">
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Due Date:</span>
              <span className="font-bold text-slate-800">25 Mar 2025, 23:59</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Users className="w-3.5 h-3.5 text-rose-600" />
              <span>Your Group:</span>
              <span className="font-bold text-slate-800">Group 3 (4 members)</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 font-bold">
              <span className="text-slate-400 font-normal">Status:</span>
              <span className="text-blue-600">In Progress</span>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('submission')}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>Go to Submission</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid: Left Task Details (8 cols) & Right Group Members (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Instructions & Submission Tabs */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold overflow-x-auto">
            {(['details', 'members', 'discussion', 'submission'] as const).map((tab) => {
              const labels = {
                details: 'Task Details',
                members: 'Group Members',
                discussion: 'Discussion',
                submission: 'Submission',
              };
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-rose-50 text-rose-700 border-b-2 border-rose-600 font-extrabold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {labels[tab]}
                </button>
              );
            })}
          </div>

          {activeTab === 'details' && (
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              <h4 className="font-extrabold text-slate-800 text-sm">Task Instructions</h4>
              <ol className="list-decimal list-inside space-y-2 pl-1">
                <li>Work in a group of 4–5 members.</li>
                <li>
                  Create a 5–7 minute presentation about campus life at your university.
                </li>
                <li>
                  Include the following:
                  <ul className="list-disc list-inside pl-5 mt-1 space-y-1 text-slate-600">
                    <li>key facilities,</li>
                    <li>popular activities,</li>
                    <li>student support services,</li>
                    <li>your personal impressions.</li>
                  </ul>
                </li>
                <li>Use slides, visuals, or short videos to make your presentation engaging.</li>
                <li>Submit your final presentation file and present it during the scheduled session.</li>
              </ol>

              <div className="pt-2 border-t border-slate-100">
                <h5 className="font-extrabold text-slate-800 mb-2">Submission Requirements</h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                    <Presentation className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Presentation File</p>
                      <p className="text-[10.5px] text-slate-500">PPT / PDF (Max 20 MB)</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2.5">
                    <Video className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">Presentation Video</p>
                      <p className="text-[10.5px] text-slate-500">MP4 (Max 100 MB, optional)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'discussion' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 flex items-center gap-2 text-xs text-rose-900">
                <MessageSquare className="w-4 h-4 text-rose-600" />
                <span>Group Chat space for Group 3 is active!</span>
              </div>
              <p className="text-xs text-slate-500 text-center py-6">
                Use this board to coordinate roles: slide deck, script drafting, and speaking order.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Group Members (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-800">
              Group Members ({members.length})
            </h4>
            <span className="text-[11px] font-bold text-rose-600">Group 3</span>
          </div>

          <div className="space-y-2.5">
            {members.map((member, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <div className="truncate">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-slate-400">Student</p>
                  </div>
                </div>

                {member.role === 'Leader' ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 flex items-center gap-1 shrink-0">
                    <Crown className="w-3 h-3 text-amber-600" />
                    Leader
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-600 shrink-0">
                    Member
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

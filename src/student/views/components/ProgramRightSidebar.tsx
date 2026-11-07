import React from 'react';
import { Target, Video, CheckCircle2, User, FileText, ArrowRight, ExternalLink } from 'lucide-react';

export const ProgramRightSidebar: React.FC = () => {
  const activities = [
    {
      id: 1,
      title: 'Live Class: Listening Practice',
      tag: 'E-Talks',
      date: 'Mar 16, 2025',
      time: '10:00 - 11:00 WIB',
      icon: <Video className="w-3.5 h-3.5 text-red-600" />,
      iconBg: 'bg-red-50',
      action: 'Join',
      actionStyle: 'bg-white hover:bg-slate-50 text-blue-600 border border-blue-200',
    },
    {
      id: 2,
      title: 'Quiz: Unit 3 Vocabulary',
      tag: 'Assessment',
      date: 'Mar 17, 2025',
      time: '',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
      iconBg: 'bg-emerald-50',
      action: 'Start',
      actionStyle: 'bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-200',
    },
    {
      id: 3,
      title: 'Meet Tutor Session',
      tag: 'One-on-one feedback',
      date: 'Mar 18, 2025',
      time: '14:00 - 14:30 WIB',
      icon: <User className="w-3.5 h-3.5 text-purple-600" />,
      iconBg: 'bg-purple-50',
      action: 'Book',
      actionStyle: 'bg-white hover:bg-slate-50 text-purple-700 border border-purple-200',
    },
    {
      id: 4,
      title: 'Assignment: Essay Writing',
      tag: 'Assignment',
      date: 'Mar 19, 2025',
      time: '',
      icon: <FileText className="w-3.5 h-3.5 text-rose-600" />,
      iconBg: 'bg-rose-50',
      action: 'View',
      actionStyle: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. My Progress Donut */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs text-slate-800">My Progress</h3>
          <button className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
            <span>View Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          {/* Donut Chart */}
          <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-[#2D9CDB]"
                strokeDasharray="62, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-xl font-extrabold text-slate-800 tracking-tight">62%</span>
              <span className="text-[8.5px] text-slate-400 font-semibold -mt-1">Program Progress</span>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-2 flex-1 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-slate-600 font-medium text-[11px]">Completed</span>
              </div>
              <span className="font-bold text-slate-800 text-[11px]">3</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-slate-600 font-medium text-[11px]">In Progress</span>
              </div>
              <span className="font-bold text-slate-800 text-[11px]">1</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-slate-300" />
                <span className="text-slate-600 font-medium text-[11px]">Not Started</span>
              </div>
              <span className="font-bold text-slate-800 text-[11px]">1</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. My Goal */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-bold text-xs text-slate-800">My Goal</h3>
          <button className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 cursor-pointer">
            Edit Goal
          </button>
        </div>

        <div className="flex items-center gap-3 p-2 rounded-xl bg-purple-50/50 border border-purple-100/60">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">Achieve TOEFL ITP score ≥ 550</h4>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Target Date: Apr 30, 2025</p>
          </div>
        </div>
      </div>

      {/* 3. Upcoming Activities */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xs text-slate-800">Upcoming Activities</h3>
          <button className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 cursor-pointer">
            View All
          </button>
        </div>

        <div className="space-y-2.5">
          {activities.map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between gap-2 p-1.5 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className={`w-7 h-7 rounded-lg ${act.iconBg} flex items-center justify-center shrink-0`}>
                  {act.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[11.5px] font-bold text-slate-800 truncate leading-tight">
                    {act.title}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {act.tag} • {act.date} {act.time && `• ${act.time}`}
                  </p>
                </div>
              </div>
              <button
                className={`px-3 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer shrink-0 shadow-2xs ${act.actionStyle}`}
              >
                {act.action}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Need Help? Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs flex flex-col items-start gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-extrabold text-sm shrink-0">
            ?
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">Need Help?</h4>
            <p className="text-[10px] text-slate-400 leading-tight">
              Contact our support team or check our Help Center.
            </p>
          </div>
        </div>
        <button className="w-full py-1.5 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs">
          <span>Go to Help & Support</span>
          <ExternalLink className="w-3 h-3 text-slate-400" />
        </button>
      </div>
    </div>
  );
};

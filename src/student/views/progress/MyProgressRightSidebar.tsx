import React, { useState } from 'react';
import {
  Flame,
  CheckCircle2,
  PlayCircle,
  Video,
  Users,
  ChevronRight,
  Target,
  BookOpen,
  MessageCircle,
  FileCheck,
  Lock,
  Calendar,
} from 'lucide-react';
import { AssessmentPerformanceItem, BadgeItem } from '../../models/myProgressModel';

interface MyProgressRightSidebarProps {
  streakDays: number;
  assessmentPerformance: AssessmentPerformanceItem[];
  badges: BadgeItem[];
  onNavigateToCalendar?: () => void;
  onNavigateToResults?: () => void;
}

export const MyProgressRightSidebar: React.FC<MyProgressRightSidebarProps> = ({
  streakDays,
  assessmentPerformance,
  badges,
  onNavigateToCalendar,
  onNavigateToResults,
}) => {
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const [badgeNote, setBadgeNote] = useState<string | null>(null);

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Target':
        return <Target className="w-5 h-5 text-teal-600" />;
      case 'BookOpen':
        return <BookOpen className="w-5 h-5 text-purple-600" />;
      case 'MessageCircle':
        return <MessageCircle className="w-5 h-5 text-amber-600" />;
      case 'CheckCircle':
        return <FileCheck className="w-5 h-5 text-blue-600" />;
      case 'Users':
        return <Users className="w-5 h-5 text-rose-600" />;
      default:
        return <Lock className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Learning Streak Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
            <Flame className="w-6 h-6 fill-orange-500 text-orange-500 animate-pulse" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{streakDays} days</span>
              <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                On Fire!
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Keep your streak going! You&apos;ve been active for {streakDays} consecutive days.
            </p>
          </div>
        </div>

        {/* 7-day checkboxes */}
        <div className="grid grid-cols-7 gap-1 pt-2">
          {daysOfWeek.map((day, idx) => {
            const todayIndex = (new Date().getDay() + 6) % 7;
            const isDone = streakDays > 0 && idx <= todayIndex && todayIndex - idx < streakDays;
            const isToday = idx === todayIndex;
            return (
              <div key={day} className="flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-medium text-gray-500">{day}</span>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                    isDone
                      ? 'bg-teal-500 text-white shadow-sm shadow-teal-500/20'
                      : isToday
                      ? 'border-2 border-dashed border-teal-400 bg-teal-50/50 text-teal-600'
                      : 'border border-gray-200 bg-gray-50 text-gray-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : isToday ? '•' : ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. This Week's Activity Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-900">This Week&apos;s Activity</h3>
          <button
            onClick={onNavigateToCalendar}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
          >
            <span>View Calendar</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-purple-50/60 border border-purple-100/80 rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              <PlayCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold text-gray-900">0</div>
              <div className="text-[11px] text-gray-500">Videos Watched</div>
            </div>
          </div>

          <div className="bg-teal-50/60 border border-teal-100/80 rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold text-gray-900">{assessmentPerformance.length}</div>
              <div className="text-[11px] text-gray-500">Tasks Completed</div>
            </div>
          </div>

          <div className="bg-amber-50/60 border border-amber-100/80 rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold text-gray-900">0</div>
              <div className="text-[11px] text-gray-500">E-Talks Joined</div>
            </div>
          </div>

          <div className="bg-blue-50/60 border border-blue-100/80 rounded-xl p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold text-gray-900">0</div>
              <div className="text-[11px] text-gray-500">Learning Session</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Assessment Performance Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Assessment Performance</h3>
            <p className="text-[11px] text-gray-500">Nilai riil &amp; status evaluasi</p>
          </div>
          <button
            onClick={onNavigateToResults}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
          >
            <span>View All Results</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {assessmentPerformance.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={onNavigateToResults}
              className="w-full text-left flex items-center justify-between p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50/80 transition-colors cursor-pointer group"
            >
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-gray-800 truncate group-hover:text-indigo-600">
                  {item.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-600">
                    {item.type}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <span className="text-[10px] block font-semibold text-gray-400">Nilai</span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-md inline-block ${
                      item.isGood
                        ? 'bg-teal-50 text-teal-700 border border-teal-200/60'
                        : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    }`}
                  >
                    {item.scoreText}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Congratulations Badges Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-lg">🎉</span>
            <h3 className="text-sm font-bold text-gray-900">Congratulations!</h3>
          </div>
          <button
            type="button"
            onClick={() => setBadgeNote(
              badges.some((badge) => badge.isUnlocked)
                ? 'The badges stored for this account are listed below.'
                : 'No badges are stored yet.',
            )}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
          >
            <span>View Badges</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          {badgeNote ||
            (badges.filter((badge) => badge.isUnlocked).length === 0
              ? 'No badges yet.'
              : `You've earned ${badges.filter((badge) => badge.isUnlocked).length} badges.`)}
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                badge.isUnlocked
                  ? `${badge.bgColor} border-gray-100 hover:shadow-sm`
                  : 'bg-gray-50/60 border-dashed border-gray-200 opacity-60'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-xs mb-1.5">
                {getBadgeIcon(badge.icon)}
              </div>
              <span className="text-[10px] font-semibold text-gray-700 leading-tight">
                {badge.title}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

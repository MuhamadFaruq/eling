import React, { useState } from 'react';
import {
  ChevronRight,
  Star,
  Gamepad2,
} from 'lucide-react';

interface GameActivity {
  id: number;
  title: string;
  description: string;
  thumbnail: string;
  status: 'completed' | 'in-progress' | 'not-started';
  score?: string;
  stars?: number;
  progressPercent?: number;
}

const mockActivities: GameActivity[] = [
  {
    id: 1,
    title: '1. Listening Quest',
    description: 'Listen to a conversation about campus facilities and answer the questions.',
    thumbnail: '/image/game-listening.png',
    status: 'completed',
    score: '90 / 100',
    stars: 3,
    progressPercent: 100,
  },
  {
    id: 2,
    title: '2. Reading Challenge',
    description: 'Read a short article about student life and complete the interactive tasks.',
    thumbnail: '/image/game-reading.png',
    status: 'in-progress',
    progressPercent: 60,
  },
  {
    id: 3,
    title: '3. Grammar Match',
    description: 'Drag and drop the words to make correct sentences.',
    thumbnail: '/image/game-grammar.png',
    status: 'not-started',
    progressPercent: 0,
  },
  {
    id: 4,
    title: '4. Vocabulary Game',
    description: 'Match the words with the correct pictures and definitions.',
    thumbnail: '/image/game-vocab.png',
    status: 'completed',
    stars: 3,
    progressPercent: 100,
  },
  {
    id: 5,
    title: '5. Real-Life Scenario',
    description: 'Choose the best response in different campus situations.',
    thumbnail: '/image/game-scenario.png',
    status: 'not-started',
    progressPercent: 0,
  },
];

const mockLeaderboard = [
  { rank: 1, name: 'Alya Santosa (You)', score: 90, avatar: '/image/avatar-alya.png', isUser: true },
  { rank: 2, name: 'Rina Putri', score: 88, avatar: '/image/avatar-rina.png' },
  { rank: 3, name: 'Dimas Arif', score: 85, avatar: '/image/girl.png' },
  { rank: 4, name: 'Siti Rahma', score: 82, avatar: '/image/avatar-alya.png' },
  { rank: 5, name: 'Budi Setiawan', score: 80, avatar: '/image/avatar-rina.png' },
];

export const GamifiedComprehensionView: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'todo' | 'completed'>('all');
  const [selectedActivity, setSelectedActivity] = useState<GameActivity | null>(null);

  const filtered = mockActivities.filter((act) => {
    if (filter === 'todo') return act.status !== 'completed';
    if (filter === 'completed') return act.status === 'completed';
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Gamified Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF4FF] via-[#E8F0FE] to-[#F3E8FF] rounded-2xl border border-indigo-100/70 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Gamified Comprehension
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Turn what you learn into real understanding through interactive and game-based activities.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/gamified-hero-art.png"
              alt="Gamified Comprehension"
              className="h-full object-contain drop-shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Academic English Readiness</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-indigo-600 font-bold">Gamified Comprehension</span>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: Activities */}
        <div className="xl:col-span-8 space-y-4">
          {/* Unit header and filter tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Unit 3
                </span>
                <h3 className="text-base font-extrabold text-slate-800">
                  Campus Life
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Practice your comprehension through fun and interactive activities based on real-life campus situations.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-100 self-start sm:self-auto shrink-0">
              <button
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === 'all'
                    ? 'bg-white text-indigo-700 shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                All Activities (5)
              </button>
              <button
                onClick={() => setFilter('todo')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === 'todo'
                    ? 'bg-white text-indigo-700 shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                To Do (2)
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === 'completed'
                    ? 'bg-white text-indigo-700 shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Completed (3)
              </button>
            </div>
          </div>

          {/* Activity Cards Horizontal / Responsive Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {filtered.map((activity) => (
              <div
                key={activity.id}
                onClick={() => setSelectedActivity(activity)}
                className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-2xs hover:shadow-sm hover:border-indigo-300 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail header */}
                  <div className="h-28 overflow-hidden bg-slate-50 relative">
                    <img
                      src={activity.thumbnail}
                      alt={activity.title}
                      className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Body */}
                  <div className="p-3">
                    <h4 className="text-xs font-bold text-slate-800 leading-snug">
                      {activity.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-3">
                      {activity.description}
                    </p>
                  </div>
                </div>

                {/* Footer status & progress */}
                <div className="p-3 pt-0">
                  {activity.status === 'completed' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700">
                        <span>{activity.score ? `Score: ${activity.score}` : 'Completed'}</span>
                        {activity.stars && (
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[...Array(activity.stars)].map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-current" />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full w-full" />
                      </div>
                    </div>
                  )}

                  {activity.status === 'in-progress' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-blue-700">
                        <span>In Progress</span>
                        <span>{activity.progressPercent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${activity.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {activity.status === 'not-started' && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500">
                        Not Started
                      </div>
                      <div className="w-full h-1.5 bg-slate-150 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-300 rounded-full w-0" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Modal / Active Quiz Preview */}
          {selectedActivity && (
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-sm font-extrabold text-slate-800">
                    Playing: {selectedActivity.title}
                  </h4>
                </div>
                <button
                  onClick={() => setSelectedActivity(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedActivity.description}
              </p>
              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 text-center space-y-3">
                <p className="text-xs font-bold text-indigo-900">
                  Drag and drop the campus words to form polite inquiries:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 shadow-2xs">
                    Central Library
                  </span>
                  <span className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 shadow-2xs">
                    Excuse me
                  </span>
                  <span className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 shadow-2xs">
                    Where is
                  </span>
                  <span className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 shadow-2xs">
                    the
                  </span>
                </div>
                <button className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer">
                  Check Answer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 cols: Gamified Sidebar */}
        <div className="xl:col-span-4 space-y-4">
          {/* Progress in Unit */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
            <h4 className="text-sm font-extrabold text-slate-800 mb-3">
              Your Progress in This Unit
            </h4>

            <div className="flex items-center gap-4">
              {/* Donut chart 3/5 */}
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    className="text-slate-100"
                    strokeWidth="10"
                    stroke="currentColor"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    stroke="#10B981"
                    strokeWidth="10"
                    strokeDasharray={2 * Math.PI * 38}
                    strokeDashoffset={2 * Math.PI * 38 * (1 - 3 / 5)}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-sm font-black text-slate-800 leading-none">3/5</span>
                  <span className="text-[9px] text-slate-400 font-semibold mt-0.5">Activities</span>
                </div>
              </div>

              {/* Status List */}
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    <span className="text-slate-600 font-medium">Completed</span>
                  </div>
                  <span className="font-bold text-slate-800">3</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                    <span className="text-slate-600 font-medium">In Progress</span>
                  </div>
                  <span className="font-bold text-slate-800">1</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />
                    <span className="text-slate-600 font-medium">Not Started</span>
                  </div>
                  <span className="font-bold text-slate-800">1</span>
                </div>
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-extrabold text-slate-800">
                Achievements
              </h4>
              <button className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer">
                View All →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100 flex flex-col items-center">
                <img
                  src="/image/badge-listening.png"
                  alt="Listening Explorer"
                  className="w-10 h-10 object-contain mb-1.5 drop-shadow-xs"
                />
                <span className="text-[11px] font-bold text-slate-800 leading-tight">
                  Listening Explorer
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100 flex flex-col items-center">
                <img
                  src="/image/badge-vocab.png"
                  alt="Vocabulary Master"
                  className="w-10 h-10 object-contain mb-1.5 drop-shadow-xs"
                />
                <span className="text-[11px] font-bold text-slate-800 leading-tight">
                  Vocabulary Master
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-150 flex flex-col items-center opacity-60">
                <img
                  src="/image/badge-grammar.png"
                  alt="Grammar Champion"
                  className="w-10 h-10 object-contain mb-1.5 grayscale"
                />
                <span className="text-[11px] font-bold text-slate-600 leading-tight">
                  Grammar Champion
                </span>
              </div>
            </div>
          </div>

          {/* Leaderboard */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-extrabold text-slate-800">
                Leaderboard (This Unit)
              </h4>
              <button className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer">
                View All →
              </button>
            </div>

            <div className="space-y-2">
              {mockLeaderboard.map((user) => (
                <div
                  key={user.rank}
                  className={`flex items-center justify-between p-2 rounded-xl transition-colors text-xs ${
                    user.isUser
                      ? 'bg-emerald-50/80 border border-emerald-200/60 font-bold text-emerald-900'
                      : 'hover:bg-slate-50 border border-transparent text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                        user.rank === 1
                          ? 'bg-amber-400 text-amber-950'
                          : user.rank === 2
                          ? 'bg-slate-200 text-slate-700'
                          : user.rank === 3
                          ? 'bg-amber-100 text-amber-800'
                          : 'text-slate-500'
                      }`}
                    >
                      {user.rank}
                    </span>
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200"
                    />
                    <span className="truncate">{user.name}</span>
                  </div>

                  <span className="font-extrabold text-slate-800 shrink-0">
                    {user.score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

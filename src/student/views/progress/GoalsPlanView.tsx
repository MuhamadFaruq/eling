import React, { useState } from 'react';
import {
  Plus,
  Target,
  Calendar,
  ChevronRight,
  Bot,
  Sparkles,
  ArrowRight,
  Check,
} from 'lucide-react';
import { GoalItem, LearningPlanTask } from '../../models/myProgressModel';

interface GoalsPlanViewProps {
  goals: GoalItem[];
  learningPlanTasks: LearningPlanTask[];
  onToggleTask: (id: string) => void;
  onAddNewGoal: (title: string, subtitle: string, targetDate: string) => void;
  onNavigateToCalendar?: () => void;
}

export const GoalsPlanView: React.FC<GoalsPlanViewProps> = ({
  goals,
  learningPlanTasks,
  onToggleTask,
  onAddNewGoal,
  onNavigateToCalendar,
}) => {
  const [planPeriod, setPlanPeriod] = useState<'week' | 'month' | 'custom'>('week');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [planNote, setPlanNote] = useState<string | null>(null);

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddNewGoal(
      newTitle.trim(),
      newSubtitle.trim() || 'Custom goal',
      newDate || '30 Dec 2025'
    );
    setNewTitle('');
    setNewSubtitle('');
    setNewDate('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Goals &amp; Study Plan</h2>
          <p className="text-xs text-gray-500">
            Set your learning goals, plan your weekly activities, and track your achievements.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-teal-600 text-white font-semibold text-xs hover:bg-teal-700 transition-colors shadow-sm shadow-teal-600/20 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Goal</span>
        </button>
      </div>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: My Goals (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-600" />
              <div>
                <h3 className="text-sm font-bold text-gray-900">My Goals</h3>
                <p className="text-[11px] text-teal-600 font-medium">Sinkron dengan progress submission tugas</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-gray-500">
              {goals.length} Active Goals
            </span>
          </div>

          <div className="space-y-4 pt-1">
            {goals.map((goal) => (
              <div
                key={goal.id}
                className="p-4 rounded-xl border border-gray-100 bg-gray-50/40 hover:bg-white hover:border-gray-200 transition-all shadow-xs"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 leading-snug">{goal.title}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">{goal.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-black text-teal-600">{goal.progress}%</span>
                    <div>
                      <span
                        className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
                          goal.status === 'On Track'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200/60'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                        }`}
                      >
                        {goal.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 bg-gray-200/80 rounded-full overflow-hidden mt-3 mb-2">
                  <div
                    className="h-full bg-teal-500 rounded-full transition-all duration-700"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-400 font-medium">
                  <span>Target: {goal.targetDate}</span>
                  <span className="text-indigo-600 hover:text-indigo-800 cursor-pointer">
                    Edit details &rarr;
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: My Learning Plan (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="text-sm font-bold text-gray-900">My Learning Plan</h3>
              <div className="flex items-center bg-gray-100 p-0.5 rounded-lg text-[11px] font-semibold">
                <button
                  onClick={() => setPlanPeriod('week')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    planPeriod === 'week' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  This Week
                </button>
                <button
                  onClick={() => setPlanPeriod('month')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    planPeriod === 'month' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  This Month
                </button>
                <button
                  onClick={() => setPlanPeriod('custom')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    planPeriod === 'custom' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                  }`}
                >
                  Custom
                </button>
              </div>
            </div>

            {/* Checklist items */}
            <div className="space-y-3">
              {learningPlanTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => onToggleTask(task.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                    task.completed
                      ? 'bg-teal-50/40 border-teal-100 text-gray-500'
                      : 'bg-white border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                      task.completed
                        ? 'bg-teal-500 text-white shadow-xs'
                        : 'border-2 border-gray-300 hover:border-teal-400 bg-white'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold leading-tight ${
                        task.completed ? 'line-through text-gray-400' : 'text-gray-800'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">{task.subtitle}</p>
                  </div>

                  <span className="text-[10px] font-semibold text-gray-400 whitespace-nowrap">
                    {task.date}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Calendar link */}
          <div className="pt-4 border-t border-gray-100 mt-6 flex items-center justify-between">
            <span className="text-xs text-gray-500">Sync with your study calendar</span>
            <button
              onClick={onNavigateToCalendar}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>View Calendar</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Banner: AI Recommendation */}
      <div className="bg-gradient-to-r from-teal-50 via-indigo-50/50 to-blue-50 rounded-2xl p-5 border border-indigo-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-600/20">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full">
                AI Recommendation
              </span>
              <span className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Smart Study Plan
              </span>
            </div>
            <p className="text-sm font-semibold text-gray-900 mt-1">
              Based on your progress, focus on speaking practice and academic vocabulary this month.
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Eling AI can generate a personalized 4-week structured schedule tailored to your pace.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPlanNote('A generated study plan is not installed. Add a goal on this page instead.')}
          className="shrink-0 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-600/20 flex items-center gap-2"
        >
          <span>Generate Study Plan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        {planNote ? <p className="w-full text-xs text-indigo-800">{planNote}</p> : null}
      </div>

      {/* Add New Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-1">Add New Learning Goal</h3>
            <p className="text-xs text-gray-500 mb-4">
              Define a measurable goal to keep your studies focused and achievable.
            </p>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Master 50 irregular verbs"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-teal-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description / Subtitle
                </label>
                <input
                  type="text"
                  placeholder="e.g. Practice daily using SmartBook flashcards"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Target Completion Date
                </label>
                <input
                  type="text"
                  placeholder="e.g. 30 Jun 2025"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-colors shadow-sm"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

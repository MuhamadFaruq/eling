import React, { useMemo, useState } from 'react';
import {
  FileText,
  BarChart3,
  MessageCircle,
  Settings,
  Copy,
  CheckCircle2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  FeedbackRecordItem,
  FeedbackTemplateItem,
} from '../../../models/masterFeedbackModel';

export const FeedbackTemplatesTabView: React.FC<{
  templates: FeedbackTemplateItem[];
  onUseTemplate: (tpl: FeedbackTemplateItem) => void;
  onAddTemplate?: (input: { title: string; category: string; snippet: string }) => void;
  onDeleteTemplate?: (id: string) => void;
}> = ({ templates, onUseTemplate, onAddTemplate, onDeleteTemplate }) => {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Writing');
  const [newSnippet, setNewSnippet] = useState('');

  const categories = useMemo(() => {
    const base = ['Writing', 'Speaking', 'Remedial', 'General'];
    const dynamic = templates.map((t) => t.category).filter(Boolean);
    return ['All', ...Array.from(new Set([...base, ...dynamic]))];
  }, [templates]);

  const visibleTemplates = useMemo(() => {
    if (categoryFilter === 'All') return templates;
    return templates.filter((t) => t.category === categoryFilter);
  }, [templates, categoryFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSnippet.trim()) return;
    onAddTemplate?.({
      title: newTitle.trim(),
      category: newCategory,
      snippet: newSnippet.trim(),
    });
    setNewTitle('');
    setNewSnippet('');
    setIsCreating(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Feedback Templates
            </h3>
            <p className="text-xs text-slate-500">
              Structured comment templates for fast, consistent tutor feedback.
            </p>
          </div>
        </div>

        {onAddTemplate && (
          <button
            type="button"
            onClick={() => setIsCreating((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
          >
            {isCreating ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isCreating ? 'Cancel' : 'New Template'}</span>
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              categoryFilter === cat
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Inline Create Template Form */}
      {isCreating && onAddTemplate && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Template Title
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. TOEFL Speaking Fluency Praise"
                className="w-full px-3 py-2 text-xs rounded-xl border border-blue-200 bg-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-blue-200 bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="Writing">Writing</option>
                <option value="Speaking">Speaking</option>
                <option value="Remedial">Remedial</option>
                <option value="General">General</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Comment Snippet
            </label>
            <textarea
              rows={2}
              required
              value={newSnippet}
              onChange={(e) => setNewSnippet(e.target.value)}
              placeholder="Write reusable constructive feedback text..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-blue-200 bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Save Template
            </button>
          </div>
        </form>
      )}

      {visibleTemplates.length === 0 ? (
        <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 space-y-1.5">
          <FileText className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-600">
            No feedback templates in this category
          </p>
          <p className="text-[11px] text-slate-400">
            Create a new template or switch category filters above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {visibleTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all flex flex-col justify-between space-y-3 bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                    {tpl.category}
                  </span>
                  {onDeleteTemplate && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      className="p-1 text-slate-300 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                      title="Delete template"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h4 className="text-xs font-extrabold text-slate-800 mt-2">
                  {tpl.title}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 italic leading-relaxed">
                  &ldquo;{tpl.snippet}&rdquo;
                </p>
              </div>
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-slate-400">
                  Used {tpl.usageCount} times
                </span>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Use</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const FeedbackAnalyticsTabView: React.FC<{
  records: FeedbackRecordItem[];
}> = ({ records }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <BarChart3 className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Feedback Impact &amp; Scores
        </h3>
        <p className="text-xs text-slate-500">
          Performance distribution across graded submissions.
        </p>
      </div>
    </div>

    <div className="space-y-3">
      {records
        .filter((r) => r.scoreNum > 0)
        .map((r) => (
          <div
            key={r.id}
            className="p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">
                {r.learnerName} &mdash; {r.activityTitle}{' '}
                {r.activitySubtitle ?? ''}
              </p>
              <p className="text-[11px] text-slate-500">
                {r.program} ({r.classCode})
              </p>
            </div>
            <div className="flex items-center gap-3 sm:w-56">
              <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-emerald-500"
                  style={{ width: `${r.scoreNum}%` }}
                />
              </div>
              <span className="text-xs font-extrabold text-slate-800 w-10 text-right">
                {r.scoreNum}%
              </span>
            </div>
          </div>
        ))}
    </div>
  </div>
);

export const TutorFeedbackSummaryTabView: React.FC<{
  records?: { learnerName: string; scoreNum: number; status: string }[];
}> = ({ records = [] }) => {
  const tutorStats = (() => {
    // No tutor identity on feedback rows yet — show aggregate honesty, not fake tutors.
    if (records.length === 0) return [];
    const given = records.filter((r) => r.status === 'Feedback Given').length;
    const avg =
      records.length === 0
        ? 0
        : records.reduce((sum, r) => sum + (r.scoreNum || 0), 0) / records.length;
    return [
      {
        name: 'All tutors (aggregate)',
        given: records.length,
        avgTime: `${given} completed`,
        rating: Number((avg / 20).toFixed(1)),
      },
    ];
  })();

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
          <MessageCircle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Tutor Feedback Activity
          </h3>
          <p className="text-xs text-slate-500">
            Aggregated from live feedback records (per-tutor breakdown not installed).
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {tutorStats.length === 0 ? (
          <p className="py-4 text-xs text-slate-500">No feedback records available yet.</p>
        ) : (
          tutorStats.map((t) => (
            <div
              key={t.name}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <span className="font-bold text-slate-800">{t.name}</span>
              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
                <span>{t.given} feedback items</span>
                <span>{t.avgTime}</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                  ★ {t.rating || '—'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const FeedbackSettingsTabView: React.FC<{ onSave: () => void }> = ({
  onSave,
}) => {
  const [aiDrafting, setAiDrafting] = useState(true);
  const [slaAlert, setSlaAlert] = useState(true);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
          <Settings className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            MasterFeedback &amp; Rubric Settings
          </h3>
          <p className="text-xs text-slate-500">
            Configure response time targets and Eling AI feedback assistance.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Enable Eling AI Draft Suggestions
            </p>
            <p className="text-[11px] text-slate-500">
              Pre-fill constructive feedback bullets before tutor review.
            </p>
          </div>
          <input
            type="checkbox"
            checked={aiDrafting}
            onChange={(e) => setAiDrafting(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              24-Hour Pending SLA Notification
            </p>
            <p className="text-[11px] text-slate-500">
              Remind tutors automatically when submissions await feedback over 24 hours.
            </p>
          </div>
          <input
            type="checkbox"
            checked={slaAlert}
            onChange={(e) => setSlaAlert(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Save Preferences</span>
        </button>
      </div>
    </div>
  );
};


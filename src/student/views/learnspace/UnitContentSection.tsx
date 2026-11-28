import React, { useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Headphones,
  Layers,
  PlayCircle,
  BookOpen,
  ExternalLink,
} from 'lucide-react';

export interface StudentUnitContentItem {
  id: string;
  programCode: string;
  unitNumber: number;
  unitTitle: string;
  contentType: 'watch_explore' | 'gamified' | 'smartbook';
  title: string;
  description: string;
  learningObjectives?: string;
  bodyText: string;
  videoUrl: string;
  audioUrl: string;
  pptUrl: string;
  embeddedQuiz: { question: string; options: string[]; answerIndex: number }[];
  durationLabel: string;
  progressStatus: 'not-started' | 'in-progress' | 'completed';
  quizScore: number | null;
  locked?: boolean;
}

export const UnitContentSection: React.FC<{
  contentType: 'watch_explore' | 'gamified' | 'smartbook';
  items: StudentUnitContentItem[];
  onMarkProgress: (contentId: string, status: 'in-progress' | 'completed', quizScore?: number) => void;
}> = ({ contentType, items, onMarkProgress }) => {
  const filtered = items.filter((i) => i.contentType === contentType);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});

  if (filtered.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800">No units published yet</h3>
        <p className="text-xs text-slate-500 mt-1">
          This page lists units from the learning catalog. Superadmin publishes them by program and unit.
        </p>
      </div>
    );
  }

  const activeItem = filtered.find((i) => i.id === selectedId) || filtered.find((i) => !i.locked) || filtered[0]!;

  const handleQuizSubmit = (item: StudentUnitContentItem) => {
    const q = item.embeddedQuiz[0];
    if (!q) return;
    const chosen = quizChoice[item.id];
    if (chosen === undefined) return;
    const score = chosen === q.answerIndex ? 100 : 50;
    onMarkProgress(item.id, 'completed', score);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              {contentType === 'watch_explore'
                ? 'Unit Video Modules (Watch & Explore)'
                : contentType === 'gamified'
                  ? 'Unit Navigation — Gamified Learning (PPT & Embedded Quiz)'
                  : 'Unit Smartbook — Multimodal Content'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Official unit-based learning materials from Superadmin ({filtered.length} modules available)
            </p>
          </div>
        </div>
      </div>

      {/* Unit Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filtered.map((item) => {
          const isSelected = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!item.locked) setSelectedId(item.id);
              }}
              disabled={item.locked}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 flex items-center gap-1.5 ${
                item.locked
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : isSelected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 cursor-pointer'
                  : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-slate-100 cursor-pointer'
              }`}
            >
              <span>
                Unit {item.unitNumber}: {item.title}
              </span>
              {item.locked ? <span>Locked</span> : item.progressStatus === 'completed' && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Unit Content Card */}
      <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 mb-1">
              {activeItem.programCode} · Unit {activeItem.unitNumber} ({activeItem.unitTitle})
            </span>
            <h4 className="text-sm font-extrabold text-slate-800">{activeItem.title}</h4>
            {activeItem.description && (
              <p className="text-xs text-slate-600 mt-0.5">{activeItem.description}</p>
            )}
            {activeItem.learningObjectives && (
              <div className="mt-2 p-2.5 rounded-lg bg-white border border-emerald-100">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Learning objectives</p>
                <p className="text-xs text-slate-700 mt-1 whitespace-pre-line">{activeItem.learningObjectives}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={activeItem.locked}
            onClick={() => onMarkProgress(activeItem.id, 'completed')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
              activeItem.progressStatus === 'completed'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-[#10B981] hover:bg-emerald-600 text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {activeItem.progressStatus === 'completed'
                ? `Completed${activeItem.quizScore !== null ? ` (Score ${activeItem.quizScore})` : ''}`
                : 'Mark Unit Complete'}
            </span>
          </button>
        </div>

        {/* Multimodal Resources */}
        <div className="flex flex-wrap gap-2">
          {activeItem.videoUrl && (
            <a
              href={activeItem.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Buka Video Pembelajaran</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {activeItem.pptUrl && (
            <a
              href={activeItem.pptUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-amber-700 hover:bg-amber-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Buka Presentasi (PPT)</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {activeItem.audioUrl && (
            <a
              href={activeItem.audioUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-purple-700 hover:bg-purple-50"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Putar Audio Smartbook</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {activeItem.bodyText && (
          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>{activeItem.bodyText}</p>
          </div>
        )}

        {/* Embedded Quiz / Competency Check */}
        {activeItem.embeddedQuiz.length > 0 && (
          <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2.5">
            <p className="text-xs font-extrabold text-indigo-900">
              {contentType === 'gamified' ? 'Quiz Sisipan Unit:' : 'Uji Kompetensi Smartbook:'}{' '}
              {activeItem.embeddedQuiz[0]!.question}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeItem.embeddedQuiz[0]!.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuizChoice((prev) => ({ ...prev, [activeItem.id]: idx }))}
                  className={`px-3 py-2 rounded-lg text-left text-xs font-semibold border cursor-pointer ${
                    quizChoice[activeItem.id] === idx
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleQuizSubmit(activeItem)}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              Check Answer &amp; Save Progress
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

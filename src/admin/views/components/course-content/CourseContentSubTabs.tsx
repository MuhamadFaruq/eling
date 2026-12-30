import React, { useState } from 'react';
import {
  Clock,
  FileText,
  Layers,
  CheckCircle2,
  Download,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  ContentTemplateItem,
  LearningUnitItem,
  MaterialLibraryItem,
  QuestionBankItem,
} from '../../../models/courseContentModel';

export const LearningUnitsTabView: React.FC<{
  units: LearningUnitItem[];
  selectedCourseTitle?: string | null;
  onClearCourseFilter?: () => void;
  onOpenUnitInStudio?: (unitId: string) => void;
}> = ({ units, selectedCourseTitle, onClearCourseFilter, onOpenUnitInStudio }) => {
  const visibleUnits = selectedCourseTitle
    ? units.filter((u) =>
        u.course.toLowerCase().includes(selectedCourseTitle.toLowerCase()) ||
        selectedCourseTitle.toLowerCase().includes(u.course.toLowerCase()),
      )
    : units;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Syllabus (Units)
            {selectedCourseTitle ? ` · ${selectedCourseTitle}` : ''}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured syllabus units and attached learning materials across active courses.
          </p>
        </div>
        {selectedCourseTitle && onClearCourseFilter && (
          <button
            type="button"
            onClick={onClearCourseFilter}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer shrink-0 self-start sm:self-center"
          >
            Show all courses ({units.length})
          </button>
        )}
      </div>

      {visibleUnits.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
          <p className="text-xs font-bold text-slate-600">
            {selectedCourseTitle
              ? `No syllabus units found for "${selectedCourseTitle}" yet.`
              : 'No syllabus units configured yet.'}
          </p>
          {selectedCourseTitle && onClearCourseFilter && (
            <button
              type="button"
              onClick={onClearCourseFilter}
              className="mt-2 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              View all syllabus units
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleUnits.map((unit) => (
            <div
              key={unit.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{unit.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{unit.course}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {unit.duration}
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  {unit.materialsCount} materials
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                    unit.status === 'Published'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {unit.status}
                </span>
                {onOpenUnitInStudio && unit.id.startsWith('lsu-') && (
                  <button
                    type="button"
                    onClick={() => onOpenUnitInStudio(unit.id.replace(/^lsu-/, ''))}
                    className="px-2.5 py-1 rounded-lg bg-[#0da678] hover:bg-[#07805c] text-white text-[10.5px] font-bold cursor-pointer"
                  >
                    Buka di Studio
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MaterialsLibraryTabView: React.FC<{
  materials: MaterialLibraryItem[];
  onOpenUpload: () => void;
}> = ({ materials, onOpenUpload }) => {
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  return (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">Materials Library</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          All uploaded PDFs, videos, audios, and rubrics.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenUpload}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Upload File</span>
      </button>
    </div>
    {downloadNote ? <p className="text-[11px] text-slate-500">{downloadNote}</p> : null}

    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 text-slate-400 text-[10.5px]">
            <th className="pb-2.5 font-semibold">File Name</th>
            <th className="pb-2.5 font-semibold">Type</th>
            <th className="pb-2.5 font-semibold">Category</th>
            <th className="pb-2.5 font-semibold">Size</th>
            <th className="pb-2.5 font-semibold">Uploaded</th>
            <th className="pb-2.5 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {materials.map((m) => (
            <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3 font-bold text-slate-800">{m.title}</td>
              <td className="py-3 text-slate-600 font-medium">{m.type}</td>
              <td className="py-3">
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                  {m.category}
                </span>
              </td>
              <td className="py-3 text-slate-500">{m.size}</td>
              <td className="py-3 text-slate-400">{m.uploadedAt}</td>
              <td className="py-3 text-right">
                <button
                  type="button"
                  onClick={() => setDownloadNote(`"${m.title}" has no downloadable file path stored.`)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                  aria-label="Download material"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
  );
};

export const QuestionBankTabView: React.FC<{ questions: QuestionBankItem[] }> = ({
  questions,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div>
      <h3 className="text-sm font-extrabold text-slate-800">Question Bank</h3>
      <p className="text-xs text-slate-500 mt-0.5">
        Curated assessment items categorized by skill and difficulty.
      </p>
    </div>

    <div className="space-y-2.5">
      {questions.map((q) => (
        <div
          key={q.id}
          className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div>
            <p className="text-xs font-bold text-slate-800">{q.question}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{q.program}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold">
              {q.skill}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
              {q.difficulty}
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const ContentTemplatesTabView: React.FC<{
  templates: ContentTemplateItem[];
  onUseTemplate: () => void;
}> = ({ templates, onUseTemplate }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div>
      <h3 className="text-sm font-extrabold text-slate-800">Content Templates</h3>
      <p className="text-xs text-slate-500 mt-0.5">
        Reusable curriculum structures to launch new courses faster.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      {templates.map((tpl) => (
        <div
          key={tpl.id}
          className="p-4 rounded-2xl border border-slate-100 bg-slate-50/40 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between"
        >
          <div>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-extrabold text-slate-800">{tpl.title}</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              {tpl.description}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              {tpl.unitsPreset} preset units
            </span>
            <button
              type="button"
              onClick={onUseTemplate}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Use Template &rarr;
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

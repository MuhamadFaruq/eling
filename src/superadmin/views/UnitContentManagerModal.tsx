import React, { useEffect, useState } from 'react';
import { BookOpen, Layers, Plus, Trash2, Video, X } from 'lucide-react';
import { superadminApi } from '../services/superadminApi';

interface UnitContentItem {
  id: string;
  programCode: string;
  unitNumber: number;
  unitTitle: string;
  contentType: 'watch_explore' | 'gamified' | 'smartbook';
  title: string;
  description: string;
  learningObjectives?: string;
  durationLabel: string;
  status: 'Published' | 'Draft';
}

export const UnitContentManagerModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}> = ({ isOpen, onClose, onNotify }) => {
  const [items, setItems] = useState<UnitContentItem[]>([]);
  const [programCode, setProgramCode] = useState('SHINE');
  const [unitNumber, setUnitNumber] = useState(1);
  const [unitTitle, setUnitTitle] = useState('Unit 1: Everyday English');
  const [contentType, setContentType] = useState<'watch_explore' | 'gamified' | 'smartbook'>('watch_explore');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [learningObjectives, setLearningObjectives] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [pptUrl, setPptUrl] = useState('');
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptA, setQuizOptA] = useState('');
  const [quizOptB, setQuizOptB] = useState('');
  const [quizAnswerIdx, setQuizAnswerIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = () => {
    superadminApi
      .getLearningContents()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setItems(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !unitTitle.trim()) return;
    setSaving(true);
    try {
      const embeddedQuiz =
        quizQuestion.trim() && quizOptA.trim() && quizOptB.trim()
          ? [{ question: quizQuestion.trim(), options: [quizOptA.trim(), quizOptB.trim()], answerIndex: quizAnswerIdx }]
          : [];
      const res = await superadminApi.createLearningContent({
        programCode,
        unitNumber,
        unitTitle: unitTitle.trim(),
        contentType,
        title: title.trim(),
        description: description.trim(),
        learningObjectives: learningObjectives.trim(),
        bodyText: bodyText.trim(),
        videoUrl: videoUrl.trim(),
        audioUrl: audioUrl.trim(),
        pptUrl: pptUrl.trim(),
        embeddedQuiz,
        status: 'Published',
      });
      if (res?.success) {
        onNotify(`Unit content "${title.trim()}" published to Student LearnSpace.`, 'success');
        setTitle('');
        setDescription('');
        setLearningObjectives('');
        setBodyText('');
        setVideoUrl('');
        setAudioUrl('');
        setPptUrl('');
        setQuizQuestion('');
        setQuizOptA('');
        setQuizOptB('');
        load();
      }
    } catch {
      onNotify('Failed to save unit content.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await superadminApi.deleteLearningContent(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      onNotify('Unit content removed.', 'info');
    } catch {
      onNotify('Failed to delete content.', 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Unit Learning Content CMS (Watch & Explore, Gamified, Smartbook)
              </h3>
              <p className="text-[11px] text-slate-500">
                All content is structured by Program &amp; Unit for consistent student navigation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
                <select
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="SHINE">SHINE</option>
                  <option value="GLORY">GLORY</option>
                  <option value="TRIUMPH">TRIUMPH</option>
                  <option value="EXCLUSIVE">EXCLUSIVE</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit #</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(Number(e.target.value) || 1)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Content Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="watch_explore">Watch & Explore (Video)</option>
                  <option value="gamified">Gamified (PPT + Quiz)</option>
                  <option value="smartbook">Smartbook (Multimodal)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit Name</label>
                <input
                  type="text"
                  required
                  value={unitTitle}
                  onChange={(e) => setUnitTitle(e.target.value)}
                  placeholder="Unit 1: Everyday English"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Content Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Campus Dialogue Video"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Learning Objectives</label>
              <textarea
                value={learningObjectives}
                onChange={(e) => setLearningObjectives(e.target.value)}
                rows={3}
                placeholder="What the student should be able to do after this unit"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Short Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summary of learning outcomes for this unit..."
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              />
            </div>

            {(contentType === 'watch_explore' || contentType === 'smartbook') && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Video URL (MP4 / Embed)
                </label>
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://... or /media/unit1.mp4"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
            )}

            {contentType === 'gamified' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Presentation / PPT URL
                </label>
                <input
                  type="text"
                  value={pptUrl}
                  onChange={(e) => setPptUrl(e.target.value)}
                  placeholder="https://... (PPT / Slide deck)"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
            )}

            {contentType === 'smartbook' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Audio URL</label>
                  <input
                    type="text"
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    placeholder="https://... (MP3 / Audio Narration)"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Smartbook Text</label>
                  <input
                    type="text"
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    placeholder="Internal multimodal reading content..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              </div>
            )}

            {(contentType === 'gamified' || contentType === 'smartbook') && (
              <div className="p-3 rounded-lg bg-white border border-slate-200/80 space-y-2">
                <p className="text-[11px] font-bold text-indigo-700">
                  {contentType === 'gamified' ? 'Embedded Mid-Lesson Quiz (Optional)' : 'Smartbook Competency Check (Optional)'}
                </p>
                <input
                  type="text"
                  value={quizQuestion}
                  onChange={(e) => setQuizQuestion(e.target.value)}
                  placeholder="Short quiz question..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={quizOptA}
                    onChange={(e) => setQuizOptA(e.target.value)}
                    placeholder="Option A"
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    value={quizOptB}
                    onChange={(e) => setQuizOptB(e.target.value)}
                    placeholder="Option B"
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                  <select
                    value={quizAnswerIdx}
                    onChange={(e) => setQuizAnswerIdx(Number(e.target.value))}
                    className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value={0}>Answer: A</option>
                    <option value={1}>Answer: B</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Publish Unit Content'}</span>
              </button>
            </div>
          </form>

          <div>
            <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">
              Saved Unit Content ({items.length})
            </h4>
            {items.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No unit content in the database yet. Add one using the form above.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {items.map((item) => (
                  <li key={item.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        {item.contentType === 'watch_explore' ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <BookOpen className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{item.title}</p>
                        <p className="text-[10.5px] text-slate-500 truncate">
                          {item.programCode} · Unit {item.unitNumber} ({item.unitTitle}) · {item.contentType}
                        </p>
                        {item.learningObjectives && (
                          <p className="text-[10.5px] text-slate-600 line-clamp-2">{item.learningObjectives}</p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

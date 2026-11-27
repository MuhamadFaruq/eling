import React, { useEffect, useState } from 'react';
import { Layers, Plus, Trash2, X } from 'lucide-react';
import { superadminApi } from '../services/superadminApi';

interface ExamQuestion {
  id: string;
  questionOrder: number;
  questionType: string;
  skillCategory: string;
  difficulty: string;
  weight: number;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

interface ExamSection {
  id: string;
  title: string;
  sectionOrder: number;
  navigationMode: 'sequential' | 'flexible';
  programCode: string;
  timeLimitMinutes: number;
  maxAttempts: number;
  passingScore: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  reviewPolicy: 'full_review' | 'score_only' | 'after_deadline';
  status: 'Published' | 'Draft' | 'Archived';
  questions: ExamQuestion[];
}

const SIX_SKILLS = ['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'];
const FIVE_TYPES = [
  'Multiple Choice',
  'Fill in the Blank',
  'Individual Assignment',
  'Group Assignment',
  'Assessment Test / Task',
];

export const QuestionSectionBuilderModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}> = ({ isOpen, onClose, onNotify }) => {
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');

  // Section form
  const [secTitle, setSecTitle] = useState('');
  const [secProgram, setSecProgram] = useState('SHINE');
  const [secOrder, setSecOrder] = useState(1);
  const [secMode, setSecMode] = useState<'sequential' | 'flexible'>('flexible');
  const [secTimeLimit, setSecTimeLimit] = useState(15);
  const [secMaxAttempts, setSecMaxAttempts] = useState(3);
  const [secPassingScore, setSecPassingScore] = useState(70);
  const [secShuffleQ, setSecShuffleQ] = useState(false);
  const [secShuffleO, setSecShuffleO] = useState(false);
  const [secReviewPolicy, setSecReviewPolicy] = useState<'full_review' | 'score_only' | 'after_deadline'>('full_review');
  const [secStatus, setSecStatus] = useState<'Published' | 'Draft' | 'Archived'>('Published');

  // Question form
  const [qType, setQType] = useState(FIVE_TYPES[0]!);
  const [qSkill, setQSkill] = useState('Grammar');
  const [qDifficulty, setQDifficulty] = useState('Intermediate');
  const [qWeight, setQWeight] = useState(20);
  const [qOrder, setQOrder] = useState(1);
  const [qPrompt, setQPrompt] = useState('');
  const [qOptionsRaw, setQOptionsRaw] = useState('Option A, Option B, Option C, Option D');
  const [qAnswer, setQAnswer] = useState('');

  const load = () => {
    superadminApi
      .getExamSections()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setSections(res.data);
          if (!selectedSectionId && res.data.length > 0) {
            setSelectedSectionId(res.data[0].id);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secTitle.trim()) return;
    try {
      const res = await superadminApi.createExamSection({
        title: secTitle.trim(),
        programCode: secProgram,
        sectionOrder: secOrder,
        navigationMode: secMode,
        timeLimitMinutes: secTimeLimit,
        maxAttempts: secMaxAttempts,
        passingScore: secPassingScore,
        shuffleQuestions: secShuffleQ,
        shuffleOptions: secShuffleO,
        reviewPolicy: secReviewPolicy,
        status: secStatus,
      });
      if (res?.success) {
        onNotify(`Test Section "${secTitle.trim()}" dibuat.`, 'success');
        setSecTitle('');
        setSelectedSectionId(res.data.id);
        load();
      }
    } catch {
      onNotify('Gagal membuat Test Section.', 'info');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSectionId || !qPrompt.trim()) return;
    try {
      const options =
        qType === 'Multiple Choice'
          ? qOptionsRaw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      const res = await superadminApi.createExamQuestion({
        sectionId: Number(selectedSectionId),
        questionOrder: qOrder,
        questionType: qType,
        skillCategory: qSkill,
        difficulty: qDifficulty,
        weight: qWeight,
        prompt: qPrompt.trim(),
        options,
        correctAnswer: qAnswer.trim(),
      });
      if (res?.success) {
        onNotify(`Soal (${qType} · ${qSkill}) ditambahkan ke section.`, 'success');
        setQPrompt('');
        setQAnswer('');
        setQOrder((o) => o + 1);
        load();
      }
    } catch {
      onNotify('Gagal menambahkan soal.', 'info');
    }
  };

  const activeSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Test Sections & 5-Type / 6-Skill Question Builder
              </h3>
              <p className="text-[11px] text-slate-500">
                Atur urutan section (Sequential / Flexible), 6 kategori skill wajib, bobot, & kunci jawaban.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* 1. Create Section */}
          <form onSubmit={handleCreateSection} className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2.5">
            <p className="text-[11px] font-extrabold text-slate-700">1. Buat Test Section Baru</p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                required
                value={secTitle}
                onChange={(e) => setSecTitle(e.target.value)}
                placeholder="Nama Section (mis. Section 1: Grammar)"
                className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              />
              <select
                value={secProgram}
                onChange={(e) => setSecProgram(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="SHINE">SHINE</option>
                <option value="GLORY">GLORY</option>
                <option value="TRIUMPH">TRIUMPH</option>
                <option value="EXCLUSIVE">EXCLUSIVE</option>
              </select>
              <select
                value={secMode}
                onChange={(e) => setSecMode(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="flexible">Mode: Flexible (Bebas Pilih)</option>
                <option value="sequential">Mode: Sequential (Berurutan)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Time Limit (mnt)</label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={secTimeLimit}
                  onChange={(e) => setSecTimeLimit(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Max Attempts</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={secMaxAttempts}
                  onChange={(e) => setSecMaxAttempts(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">KKM (Passing)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={secPassingScore}
                  onChange={(e) => setSecPassingScore(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Review Policy</label>
                <select
                  value={secReviewPolicy}
                  onChange={(e) => setSecReviewPolicy(e.target.value as any)}
                  className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="full_review">Skor + Kunci</option>
                  <option value="score_only">Hanya Skor</option>
                  <option value="after_deadline">Setelah Deadline</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Status</label>
                <select
                  value={secStatus}
                  onChange={(e) => setSecStatus(e.target.value as any)}
                  className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-semibold">Urutan:</span>
                  <input
                    type="number"
                    min={1}
                    value={secOrder}
                    onChange={(e) => setSecOrder(Number(e.target.value) || 1)}
                    className="w-14 px-2 py-1 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={secShuffleQ} onChange={(e) => setSecShuffleQ(e.target.checked)} />
                  <span>Acak Soal</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={secShuffleO} onChange={(e) => setSecShuffleO(e.target.checked)} />
                  <span>Acak Opsi</span>
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Section</span>
              </button>
            </div>
          </form>

          {/* Section Picker */}
          {sections.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {sections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSectionId(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 cursor-pointer ${
                    activeSection?.id === s.id
                      ? 'bg-purple-50 text-purple-700 border-purple-300'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  #{s.sectionOrder} {s.title} ({s.questions.length} soal · {s.navigationMode})
                </button>
              ))}
            </div>
          )}

          {/* 2. Add Question to Selected Section */}
          {activeSection && (
            <form onSubmit={handleCreateQuestion} className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2.5">
              <p className="text-[11px] font-extrabold text-slate-700">
                2. Tambah Soal ke: <span className="text-purple-700">{activeSection.title}</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select value={qType} onChange={(e) => setQType(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white">
                  {FIVE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select value={qSkill} onChange={(e) => setQSkill(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white">
                  {SIX_SKILLS.map((sk) => (
                    <option key={sk} value={sk}>Skill: {sk}</option>
                  ))}
                </select>
                <select value={qDifficulty} onChange={(e) => setQDifficulty(e.target.value)} className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={qWeight}
                  onChange={(e) => setQWeight(Number(e.target.value) || 10)}
                  placeholder="Bobot"
                  className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <textarea
                rows={2}
                required
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Tulis pertanyaan / instruksi soal..."
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              />
              {qType === 'Multiple Choice' && (
                <input
                  type="text"
                  value={qOptionsRaw}
                  onChange={(e) => setQOptionsRaw(e.target.value)}
                  placeholder="Opsi jawaban dipisah koma (mis. goes, went, going, gone)"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={qAnswer}
                  onChange={(e) => setQAnswer(e.target.value)}
                  placeholder="Kunci jawaban (wajib untuk Multiple Choice / Fill in the Blank)"
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Simpan Soal
                </button>
              </div>
            </form>
          )}

          {/* Question List */}
          {activeSection && activeSection.questions.length > 0 && (
            <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
              {activeSection.questions.map((q) => (
                <li key={q.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">
                      #{q.questionOrder}. {q.prompt}
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      {q.questionType} · Skill: <strong>{q.skillCategory}</strong> · {q.difficulty} · Bobot: {q.weight}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await superadminApi.deleteExamQuestion(q.id);
                      load();
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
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
  );
};

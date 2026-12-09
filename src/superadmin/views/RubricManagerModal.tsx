import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Plus, Power, Trash2, X } from 'lucide-react';
import { superadminApi } from '../services/superadminApi';

interface RubricCriterion {
  key: string;
  label: string;
  maxPoints: number;
  description?: string;
}

interface RubricItem {
  id: string;
  title: string;
  skillCategory: string;
  cefrLevel: string;
  criteria: RubricCriterion[];
  maxScore: number;
  isActive: boolean;
  isDefault: boolean;
}

interface RubricManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

const DEFAULT_CRITERIA: RubricCriterion[] = [
  { key: 'taskAchievement', label: 'Task Achievement & Content', maxPoints: 25, description: 'Relevance and completeness of task response' },
  { key: 'coherence', label: 'Coherence & Cohesion', maxPoints: 25, description: 'Logical organization and transitions' },
  { key: 'lexicalResource', label: 'Lexical Resource', maxPoints: 25, description: 'Vocabulary range and accuracy' },
  { key: 'grammar', label: 'Grammatical Range & Accuracy', maxPoints: 25, description: 'Sentence control and syntax' },
];

export const RubricManagerModal: React.FC<RubricManagerModalProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [rubrics, setRubrics] = useState<RubricItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [skillCategory, setSkillCategory] = useState('Writing');
  const [cefrLevel, setCefrLevel] = useState('B1-B2');
  const [criteria, setCriteria] = useState<RubricCriterion[]>(DEFAULT_CRITERIA);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    superadminApi
      .getRubrics()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setRubrics(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggle = async (id: string) => {
    try {
      const res = await superadminApi.toggleRubric(id);
      if (res?.success) {
        setRubrics((prev) =>
          prev.map((r) => (r.id === id ? { ...r, isActive: Boolean(res.data.isActive) } : r))
        );
        onNotify(
          res.data.isActive
            ? 'Rubrik CEFR diaktifkan (tersedia opsional untuk Teacher).'
            : 'Rubrik CEFR dinonaktifkan dari pilihan Teacher.',
          'info'
        );
      }
    } catch {
      onNotify('Gagal mengubah status rubrik.', 'info');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await superadminApi.deleteRubric(id);
      setRubrics((prev) => prev.filter((r) => r.id !== id));
      onNotify('Rubrik berhasil dihapus.', 'info');
    } catch {
      onNotify('Gagal menghapus rubrik.', 'info');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await superadminApi.createRubric({
        title: title.trim(),
        skillCategory,
        cefrLevel,
        criteria,
        isActive: true,
      });
      if (res?.success && res.data) {
        setRubrics((prev) => [...prev, res.data]);
        setTitle('');
        setCriteria(DEFAULT_CRITERIA);
        setShowCreate(false);
        onNotify('Rubrik CEFR baru berhasil disimpan.', 'success');
      }
    } catch {
      onNotify('Gagal menyimpan rubrik baru.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl p-5 sm:p-6 space-y-4 animate-scale-in max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#111C4E]">
                Manajemen Rubrik CEFR (Opsional untuk Teacher)
              </h3>
              <p className="text-xs text-slate-500">
                Aktif/nonaktifkan rubrik yang muncul sebagai opsi penilaian di Teacher Grading Center.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600">
            {rubrics.filter((r) => r.isActive).length} dari {rubrics.length} rubrik aktif
          </span>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showCreate ? 'Tutup Form' : 'Tambah Rubrik'}</span>
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nama rubrik (mis. TOEFL Essay B2)"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                {['Writing', 'Speaking', 'Reading', 'Listening', 'Grammar', 'Vocabulary'].map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {criteria.map((c, idx) => (
                <div key={c.key} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    value={c.label}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    className="flex-1 text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={c.maxPoints}
                    onChange={(e) =>
                      setCriteria((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, maxPoints: Math.max(1, Number(e.target.value)) } : item
                        )
                      )
                    }
                    className="w-14 px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold text-center"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Level CEFR:{' '}
                <input
                  type="text"
                  value={cefrLevel}
                  onChange={(e) => setCefrLevel(e.target.value)}
                  className="w-20 px-2 py-0.5 rounded border border-slate-200 bg-white text-xs font-bold"
                />
                {' · '}Total Max: {criteria.reduce((s, c) => s + Number(c.maxPoints || 0), 0)} pts
              </span>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Rubrik'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-6">Memuat daftar rubrik...</p>
          ) : rubrics.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Belum ada rubrik terdaftar.</p>
          ) : (
            rubrics.map((r) => (
              <div
                key={r.id}
                className={`p-3.5 rounded-2xl border space-y-2 ${
                  r.isActive ? 'bg-white border-slate-200' : 'bg-slate-50/70 border-slate-200/60 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-800">{r.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                      {r.skillCategory} · CEFR {r.cefrLevel}
                    </span>
                    {r.isDefault && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> Default
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggle(r.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        r.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{r.isActive ? 'Aktif' : 'Nonaktif'}</span>
                    </button>
                    {!r.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        aria-label="Hapus rubrik"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.criteria.map((c) => (
                    <span
                      key={c.key}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10.5px] font-semibold text-slate-700"
                    >
                      {c.label} ({c.maxPoints} pts)
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

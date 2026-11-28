import React, { useEffect, useState } from 'react';
import { X, Check, Layers } from 'lucide-react';
import { CatalogueProgram, ProgramLevel, ProgramStatus, ProgramType } from '../models/superadminModel';
import { Tone } from './ui/tones';

interface ProgramManagerModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  program: CatalogueProgram | null;
  onClose: () => void;
  onSave: (programData: {
    title: string;
    description: string;
    type: ProgramType;
    typeTone: Tone;
    level: ProgramLevel;
    levelTone: Tone;
    institutions: number;
    enrolled: number;
    status: ProgramStatus;
  }) => void;
}

const PROGRAM_TYPES: { label: ProgramType; tone: Tone }[] = [
  { label: 'Language Program', tone: 'blue' },
  { label: 'Test Preparation', tone: 'purple' },
  { label: 'Professional Development', tone: 'red' },
  { label: 'Community Program', tone: 'teal' },
  { label: 'School Program', tone: 'green' },
];

const PROGRAM_LEVELS: { label: ProgramLevel; tone: Tone }[] = [
  { label: 'Beginner - Intermediate', tone: 'green' },
  { label: 'Intermediate', tone: 'blue' },
  { label: 'Intermediate - Advanced', tone: 'amber' },
  { label: 'Advanced', tone: 'red' },
  { label: 'All Levels', tone: 'slate' },
];

export const ProgramManagerModal: React.FC<ProgramManagerModalProps> = ({
  isOpen,
  mode,
  program,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ProgramType>('Language Program');
  const [level, setLevel] = useState<ProgramLevel>('Intermediate');
  const [status, setStatus] = useState<ProgramStatus>('Active');
  const [institutions, setInstitutions] = useState(1);
  const [enrolled, setEnrolled] = useState(0);

  useEffect(() => {
    if (mode === 'edit' && program) {
      setTitle(program.title || '');
      setDescription(program.description || '');
      setType(program.type || 'Language Program');
      setLevel(program.level || 'Intermediate');
      setStatus(program.status || 'Active');
      setInstitutions(Number(program.institutions || 1));
      setEnrolled(Number(program.enrolled || 0));
    } else {
      setTitle('');
      setDescription('');
      setType('Language Program');
      setLevel('Intermediate');
      setStatus('Active');
      setInstitutions(1);
      setEnrolled(0);
    }
  }, [mode, program, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const selectedType = PROGRAM_TYPES.find((t) => t.label === type);
    const selectedLevel = PROGRAM_LEVELS.find((l) => l.label === level);

    onSave({
      title: title.trim(),
      description: description.trim(),
      type,
      typeTone: selectedType?.tone || 'blue',
      level,
      levelTone: selectedLevel?.tone || 'blue',
      institutions: Math.max(1, Number(institutions) || 1),
      enrolled: Math.max(0, Number(enrolled) || 0),
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-scale-in border border-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {mode === 'create' ? 'Add New Learning Program' : `Edit Program: ${program?.title}`}
              </h3>
              <p className="text-xs text-slate-400">
                {mode === 'create'
                  ? 'Define program track, category, and availability'
                  : 'Update program settings and status'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Program Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SHINE Program"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Comprehensive details about curriculum goals and target learners..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Program Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ProgramType)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
              >
                {PROGRAM_TYPES.map((t) => (
                  <option key={t.label} value={t.label}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Proficiency Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as ProgramLevel)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
              >
                {PROGRAM_LEVELS.map((l) => (
                  <option key={l.label} value={l.label}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProgramStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 bg-white"
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Institutions</label>
              <input
                type="number"
                min={1}
                value={institutions}
                onChange={(e) => setInstitutions(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Enrolled Learners</label>
              <input
                type="number"
                min={0}
                value={enrolled}
                onChange={(e) => setEnrolled(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{mode === 'create' ? 'Create Program' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { X, Info, BookOpen, Sparkles, BarChart2 } from 'lucide-react';
import { SmfDimensionCardItem } from '../../../models/smfMonitoringModel';

function useEscapeClose(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onClose]);
}

export const SmfModelModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  useEscapeClose(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Info className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Standardized Monitoring Framework (SMF) Model
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          SMF integrates <strong>5 pedagogical pillars</strong> (Content Delivery, Assessment Strategies, Formative Feedback, Engagement Optimization, and Comprehensive Evaluation) across <strong>4 learning phases</strong> (Preparation, Exploration, Adjustment, and Mastery) measured via MOELAS, FUSPOEL, and OSEL-OSE scales.
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export const SmfGuideModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  useEscapeClose(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              SMF Coordinator Quick Guide
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
          <li>Check <strong>Data Completeness</strong> weekly to ensure 90%+ survey &amp; LMS coverage.</li>
          <li>Review <strong>Adjustment Phase</strong> drop-offs and trigger interventions when completion falls below 75%.</li>
          <li>Track <strong>FUSPOEL</strong> feedback quality scores alongside MasterFeedback SLA times.</li>
        </ul>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] text-white cursor-pointer"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};

export const SetInterventionModal: React.FC<{
  isOpen: boolean;
  defaultTargetGroup?: string;
  onClose: () => void;
  onCreate: (title: string, targetGroup: string, phase: string) => void;
}> = ({ isOpen, defaultTargetGroup = '', onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [targetGroup, setTargetGroup] = useState(defaultTargetGroup);
  const [phase, setPhase] = useState('Adjustment');

  useEscapeClose(isOpen, onClose);

  useEffect(() => {
    if (isOpen && defaultTargetGroup) {
      setTargetGroup(defaultTargetGroup);
    }
  }, [isOpen, defaultTargetGroup]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title, targetGroup || 'All At-Risk Learners', phase);
    setTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Set Monitoring Intervention
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Intervention Action Title
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Guided Speaking Remedial Session"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Target Group
            </label>
            <input
              type="text"
              maxLength={120}
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value)}
              placeholder="e.g. At-Risk Learners (SHINE-A1)"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Target SMF Phase
            </label>
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Preparation">Preparation</option>
              <option value="Exploration">Exploration</option>
              <option value="Adjustment">Adjustment</option>
              <option value="Mastery">Mastery</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
            >
              Activate Intervention
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const DimensionDetailModal: React.FC<{
  dimension: SmfDimensionCardItem | null;
  onClose: () => void;
}> = ({ dimension, onClose }) => {
  useEscapeClose(Boolean(dimension), onClose);
  if (!dimension) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BarChart2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {dimension.code} Breakdown
              </h3>
              <p className="text-[10.5px] text-slate-400">
                Overall Score: {dimension.score.toFixed(1)} / 5 ({dimension.delta})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600">{dimension.fullTitle}</p>

        <div className="space-y-2.5">
          {dimension.subIndicators.map((sub) => (
            <div key={sub.label} className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-700">{sub.label}</span>
                <span className="text-slate-900">{sub.score.toFixed(1)} / 5</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full bg-blue-600"
                  style={{ width: `${(sub.score / 5) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};


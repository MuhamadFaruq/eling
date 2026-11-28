import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, HeartHandshake, Send, Sparkles, Target } from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface PersonalMoelas {
  quizAvg: number;
  testAvg: number;
  assignmentAvg: number;
  overallPct: number;
  overall5Scale: number;
}

interface SmfSurveyRecord {
  id: string;
  programCode: string;
  instrument: 'FUSPOEL' | 'OSEL_OSE';
  scores: Record<string, number>;
  reflectionNote: string;
  createdAt: string;
}

const FUSPOEL_FIELDS = [
  { key: 'feedbackQuality', label: 'Feedback Quality (Clarity & accuracy of feedback)' },
  { key: 'usefulness', label: 'Usefulness (Helpfulness of feedback for improvement)' },
  { key: 'satisfaction', label: 'Satisfaction (Satisfaction with MasterFeedback)' },
  { key: 'perception', label: 'Perception (Perceived effectiveness of online learning)' },
];

const OSEL_FIELDS = [
  { key: 'goalSetting', label: 'Goal Setting & Planning (OSEL)' },
  { key: 'strategyReflection', label: 'Strategy Use & Reflection (OSEL)' },
  { key: 'behavioralEngagement', label: 'Behavioral Engagement (OSE)' },
  { key: 'cognitiveEngagement', label: 'Cognitive Engagement (OSE)' },
  { key: 'emotionalEngagement', label: 'Emotional Engagement (OSE)' },
  { key: 'socialEngagement', label: 'Social Engagement (OSE)' },
];

export const SmfReflectionSection: React.FC = () => {
  const [moelas, setMoelas] = useState<PersonalMoelas>({
    quizAvg: 84,
    testAvg: 80,
    assignmentAvg: 86,
    overallPct: 83,
    overall5Scale: 4.2,
  });
  const [surveys, setSurveys] = useState<SmfSurveyRecord[]>([]);
  const [activeForm, setActiveForm] = useState<'FUSPOEL' | 'OSEL_OSE'>('FUSPOEL');
  const [fusScores, setFusScores] = useState<Record<string, number>>({
    feedbackQuality: 4,
    usefulness: 4,
    satisfaction: 4,
    perception: 4,
  });
  const [oselScores, setOselScores] = useState<Record<string, number>>({
    goalSetting: 4,
    strategyReflection: 4,
    behavioralEngagement: 4,
    cognitiveEngagement: 4,
    emotionalEngagement: 4,
    socialEngagement: 4,
  });
  const [reflectionNote, setReflectionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const load = () => {
    studentApi
      .getSmfSurveys()
      .then((res) => {
        if (res?.success && res.data) {
          if (res.data.personalMoelas) setMoelas(res.data.personalMoelas);
          if (Array.isArray(res.data.surveys)) setSurveys(res.data.surveys);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      const scores = activeForm === 'FUSPOEL' ? fusScores : oselScores;
      const res = await studentApi.submitSmfSurvey({
        instrument: activeForm,
        programCode: 'SHINE',
        scores,
        reflectionNote: reflectionNote.trim() || undefined,
      });
      if (res?.success) {
        setFeedbackMsg(
          `${activeForm === 'FUSPOEL' ? 'FUSPOEL' : 'OSEL–OSE'} instrument submitted to SMF Analytics!`,
        );
        setReflectionNote('');
        load();
      }
    } catch {
      setFeedbackMsg('Failed to save SMF reflection.');
    } finally {
      setSubmitting(false);
    }
  };

  const fields = activeForm === 'FUSPOEL' ? FUSPOEL_FIELDS : OSEL_FIELDS;
  const currentScores = activeForm === 'FUSPOEL' ? fusScores : oselScores;
  const setScore = (key: string, val: number) => {
    if (activeForm === 'FUSPOEL') {
      setFusScores((prev) => ({ ...prev, [key]: val }));
    } else {
      setOselScores((prev) => ({ ...prev, [key]: val }));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              AI-Powered SMF Check-In (MOELAS · FUSPOEL · OSEL–OSE)
            </h3>
            <p className="text-xs text-slate-500">
              Track your MOELAS assessment scores &amp; submit FUSPOEL / OSEL–OSE reflections for adaptive learning insights.
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
          {surveys.length} Check-Ins Saved
        </span>
      </div>

      {/* Live Personal MOELAS Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100">
          <p className="text-[10.5px] font-bold text-blue-600 uppercase flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5" /> MOELAS Score
          </p>
          <p className="text-lg font-black text-[#111C4E] mt-0.5">{moelas.overall5Scale} / 5.0</p>
          <p className="text-[10px] text-slate-500">Avg {moelas.overallPct}%</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-[10.5px] font-bold text-slate-500 uppercase">Quiz Analytics</p>
          <p className="text-lg font-extrabold text-slate-800 mt-0.5">{moelas.quizAvg}%</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-[10.5px] font-bold text-slate-500 uppercase">Test Analytics</p>
          <p className="text-lg font-extrabold text-slate-800 mt-0.5">{moelas.testAvg}%</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <p className="text-[10.5px] font-bold text-slate-500 uppercase">Assignment Analytics</p>
          <p className="text-lg font-extrabold text-slate-800 mt-0.5">{moelas.assignmentAvg}%</p>
        </div>
      </div>

      {/* Instrument Switcher + Form */}
      <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveForm('FUSPOEL')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeForm === 'FUSPOEL'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Complete FUSPOEL Survey (Feedback)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveForm('OSEL_OSE')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeForm === 'OSEL_OSE'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Complete OSEL–OSE Reflection (Engagement)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {fields.map((f) => (
            <div key={f.key} className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-2">
              <p className="text-[11px] font-bold text-slate-700">{f.label}</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => {
                  const selected = currentScores[f.key] === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setScore(f.key, num)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Learning Reflection Note (Optional — shared with Teacher &amp; SMF Analytics)
          </label>
          <textarea
            rows={2}
            value={reflectionNote}
            onChange={(e) => setReflectionNote(e.target.value)}
            placeholder="Share your learning experience, challenges, or strategies that helped you most this week..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {feedbackMsg ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              {feedbackMsg}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">
              Scale: 1 (Poor) – 5 (Excellent)
            </span>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Saving...' : `Submit ${activeForm === 'FUSPOEL' ? 'FUSPOEL' : 'OSEL–OSE'}`}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

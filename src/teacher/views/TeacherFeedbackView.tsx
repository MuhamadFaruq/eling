import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { teacherApi } from '../services/teacherApi';

type FeedbackRow = {
  id: string;
  student: string;
  avatar: string;
  class: string;
  category: string;
  text: string;
  date: string;
  status: string;
};

type StudentOption = {
  label: string;
  name: string;
  email: string;
  avatar: string;
  classCode: string;
};

export const TeacherFeedbackView: React.FC = () => {
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState('Grammar & Structure');
  const [feedbackText, setFeedbackText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackRow[]>([]);

  useEffect(() => {
    let active = true;
    teacherApi
      .getFeedbacks()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data)) {
          setFeedbackHistory(res.data);
        }
      })
      .catch(() => {});
    teacherApi
      .getStudents({ limit: 100 })
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        const opts: StudentOption[] = res.data.map((s: any) => {
          const name = String(s.name || s.studentName || 'Learner');
          const classCode = String(s.classCode || s.className || '—');
          return {
            label: `${name} (${classCode})`,
            name,
            email: String(s.email || ''),
            avatar: String(s.avatar || '/image/avatar-student-1.png'),
            classCode,
          };
        });
        setStudents(opts);
        if (opts[0]) setSelectedStudent(opts[0].label);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const quickTemplates = [
    'Inversion and conditional sentence structures are well mastered.',
    'Pay close attention to subject-verb agreement across complex clauses.',
    'Improve cohesion transitions between paragraphs using conjunctive adverbs.',
    'Vowel and consonant cluster pronunciation is very clear and natural.',
  ];

  const handleSendFeedback = async () => {
    if (!feedbackText.trim() || !selectedStudent) return;

    const meta =
      students.find((s) => s.label === selectedStudent) || {
        name: selectedStudent.split(' (')[0],
        email: '',
        avatar: '/image/avatar-student-1.png',
        classCode: '—',
        label: selectedStudent,
      };

    try {
      const res = await teacherApi.createFeedback({
        studentName: meta.name,
        studentEmail: meta.email,
        studentAvatar: meta.avatar,
        classCode: meta.classCode,
        category: feedbackCategory,
        text: feedbackText.trim(),
      });
      const created = res.data;
      if (created) {
        setFeedbackHistory([created, ...feedbackHistory]);
      }
      setFeedbackText('');
      setToastMessage(`Feedback sent and saved to the database for ${meta.name}.`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch {
      const newFeedback = {
        id: `f-${Date.now()}`,
        student: meta.name,
        avatar: meta.avatar,
        class: meta.classCode,
        category: feedbackCategory,
        text: feedbackText.trim(),
        date: 'Just now',
        status: 'Sent',
      };
      setFeedbackHistory([newFeedback, ...feedbackHistory]);
      setFeedbackText('');
      setToastMessage(`Feedback sent locally to ${meta.name}.`);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <TeacherHeroBanner
        icon={<MessageSquare className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="Educator MasterFeedback (Tutor Feedback Hub)"
        description="Send personalized evaluations and guidance on grammar, pronunciation, and lexicogrammar directly to your students."
        image="/image/masterfeedback-hero-art.png"
        imageAlt="MasterFeedback - Reflect Understand Improve Grow"
        imageStyle="contain"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Send New Feedback</h3>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Student:
              </label>
              <select
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              >
                {students.length === 0 ? (
                  <option value="">No students loaded</option>
                ) : (
                  students.map((s) => (
                    <option key={s.label} value={s.label}>
                      {s.label}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Skill Category:
              </label>
              <select
                value={feedbackCategory}
                onChange={(e) => setFeedbackCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              >
                <option>Grammar & Structure</option>
                <option>Pronunciation & Speaking</option>
                <option>Academic Vocabulary</option>
                <option>Writing Cohesion</option>
                <option>Listening Comprehension</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Feedback Message:
              </label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={5}
                placeholder="Write constructive feedback for your student..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {quickTemplates.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFeedbackText(t)}
                  className="text-[10px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-700 cursor-pointer"
                >
                  {t.slice(0, 42)}…
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSendFeedback}
              disabled={!feedbackText.trim() || !selectedStudent}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send Feedback
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Recent Feedback Sent</h3>
          {feedbackHistory.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No feedback history yet. Send feedback or wait for live records to load.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
              {feedbackHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-100 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.avatar || '/image/avatar-student-1.png'}
                      alt={item.student}
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {item.student}{' '}
                          <span className="font-semibold text-slate-400">· {item.class}</span>
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">{item.date}</span>
                      </div>
                      <p className="text-[10px] font-bold text-teal-700 mt-0.5">{item.category}</p>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{item.text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

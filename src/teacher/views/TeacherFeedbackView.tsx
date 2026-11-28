import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { teacherApi } from '../services/teacherApi';

const STUDENT_META: Record<string, { email: string; avatar: string; classCode: string }> = {
  'Rina Wijaya': { email: 'rina@student.ush.ac.id', avatar: '/image/avatar-rina.png', classCode: 'TOEFL-01' },
  'Alya Rahmawati': { email: 'alya@student.ush.ac.id', avatar: '/image/avatar-alya.png', classCode: 'TOEFL-01' },
  'Budi Santoso': { email: 'budi@student.ush.ac.id', avatar: '/image/avatar-student-1.png', classCode: 'AER-02' },
  'Siti Nurhaliza': { email: 'siti@student.ush.ac.id', avatar: '/image/avatar-student-2.png', classCode: 'GE-03' },
};

export const TeacherFeedbackView: React.FC = () => {
  const [selectedStudent, setSelectedStudent] = useState('Rina Wijaya (TOEFL-01)');
  const [feedbackCategory, setFeedbackCategory] = useState('Grammar & Structure');
  const [feedbackText, setFeedbackText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [feedbackHistory, setFeedbackHistory] = useState([
    {
      id: 'f-1',
      student: 'Rina Wijaya',
      avatar: '/image/avatar-rina.png',
      class: 'TOEFL-01',
      category: 'Grammar & Structure',
      text: 'Your inversion structure in the second clause is accurate, but watch your subject-verb agreement with plural noun phrases.',
      date: 'Today, 10:30',
      status: 'Sent',
    },
    {
      id: 'f-2',
      student: 'Alya Rahmawati',
      avatar: '/image/avatar-alya.png',
      class: 'TOEFL-01',
      category: 'Pronunciation & Speaking',
      text: 'Your long vowel pronunciation is clear. Practice syllable stress on academic words ending in -tion and -ity.',
      date: 'Yesterday, 14:15',
      status: 'Sent',
    },
    {
      id: 'f-3',
      student: 'Budi Santoso',
      avatar: '/image/avatar-student-1.png',
      class: 'AER-02',
      category: 'Academic Vocabulary',
      text: 'Great variety of academic vocabulary. Maintain a consistent formal writing tone and avoid contractions.',
      date: '2 days ago',
      status: 'Sent',
    },
  ]);

  useEffect(() => {
    let active = true;
    teacherApi
      .getFeedbacks()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setFeedbackHistory(res.data);
        }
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
    if (!feedbackText.trim()) return;

    const studentName = selectedStudent.split(' (')[0];
    const meta = STUDENT_META[studentName] || {
      email: 'rina@student.ush.ac.id',
      avatar: '/image/avatar-rina.png',
      classCode: selectedStudent.includes('GE-03') ? 'GE-03' : selectedStudent.includes('AER-02') ? 'AER-02' : 'TOEFL-01',
    };

    try {
      const res = await teacherApi.createFeedback({
        studentName,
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
      setToastMessage(`Feedback sent and saved to the database for ${studentName}.`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch {
      const newFeedback = {
        id: `f-${Date.now()}`,
        student: studentName,
        avatar: meta.avatar,
        class: meta.classCode,
        category: feedbackCategory,
        text: feedbackText.trim(),
        date: 'Just now',
        status: 'Sent',
      };
      setFeedbackHistory([newFeedback, ...feedbackHistory]);
      setFeedbackText('');
      setToastMessage(`Feedback sent locally to ${studentName}.`);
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

      {/* Hero Banner with Illustration */}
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
        {/* Left Column: Feedback Composer Form */}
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
                <option value="Rina Wijaya (TOEFL-01)">Rina Wijaya (TOEFL-01 - TOEFL ITP Preparation)</option>
                <option value="Alya Rahmawati (TOEFL-01)">Alya Rahmawati (TOEFL-01 - TOEFL ITP Preparation)</option>
                <option value="Budi Santoso (AER-02)">Budi Santoso (AER-02 - Academic English Readiness)</option>
                <option value="Siti Nurhaliza (GE-03)">Siti Nurhaliza (GE-03 - General English USH)</option>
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
                <option value="Grammar & Structure">Grammar & Structure</option>
                <option value="Pronunciation & Speaking">Pronunciation & Speaking</option>
                <option value="Academic Vocabulary">Academic Vocabulary</option>
                <option value="Reading & Inferences">Reading & Inferences</option>
              </select>
            </div>

            {/* Quick Templates */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quick Feedback Templates:
              </label>
              <div className="space-y-1.5">
                {quickTemplates.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFeedbackText(t)}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 transition-colors border border-slate-100 cursor-pointer line-clamp-1"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Feedback Message:
              </label>
              <textarea
                rows={4}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write detailed feedback notes for this student..."
                className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            <button
              onClick={handleSendFeedback}
              className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send MasterFeedback</span>
            </button>
          </div>
        </div>

        {/* Right Column: Feedback History List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">Sent Feedback History</h3>
            <span className="text-xs text-slate-400">{feedbackHistory.length} Notes</span>
          </div>

          <div className="space-y-3">
            {feedbackHistory.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-100 rounded-2xl p-4.5 shadow-2xs space-y-2.5 hover:border-slate-200 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={item.avatar}
                      alt={item.student}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/image/avatar-rina.png';
                      }}
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{item.student}</h4>
                      <p className="text-[11px] text-slate-400">{item.class} • {item.date}</p>
                    </div>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    {item.category}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

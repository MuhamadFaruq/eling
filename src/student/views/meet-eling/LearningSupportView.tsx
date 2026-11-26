import React from 'react';
import {
  BookOpen,
  Send,
  Languages,
  FileText,
  Headphones,
  Compass,
  Award,
} from 'lucide-react';

interface LearningSupportViewProps {
  question: string;
  setQuestion: (val: string) => void;
  answer: string | null;
  onAsk: (e?: React.FormEvent) => void;
}

export const LearningSupportView: React.FC<LearningSupportViewProps> = ({
  question,
  setQuestion,
  answer,
  onAsk,
}) => {
  const cards = [
    {
      title: 'Grammar Explanation',
      desc: 'Get clear and simple explanations with examples.',
      icon: <Languages className="w-4 h-4 text-emerald-600" />,
      bg: 'bg-emerald-50 border-emerald-100',
    },
    {
      title: 'Vocabulary Help',
      desc: 'Find meanings, examples, and usage in context.',
      icon: <BookOpen className="w-4 h-4 text-purple-600" />,
      bg: 'bg-purple-50 border-purple-100',
    },
    {
      title: 'Reading Support',
      desc: 'Understand texts and difficult passages.',
      icon: <FileText className="w-4 h-4 text-rose-600" />,
      bg: 'bg-rose-50 border-rose-100',
    },
    {
      title: 'Listening Support',
      desc: 'Get tips and practice for better listening.',
      icon: <Headphones className="w-4 h-4 text-amber-600" />,
      bg: 'bg-amber-50 border-amber-100',
    },
    {
      title: 'Study Strategies',
      desc: 'Learn effective ways to improve your English.',
      icon: <Compass className="w-4 h-4 text-blue-600" />,
      bg: 'bg-blue-50 border-blue-100',
    },
    {
      title: 'Exam Preparation',
      desc: 'Get tips and practice for TOEFL, IELTS, or other tests.',
      icon: <Award className="w-4 h-4 text-cyan-600" />,
      bg: 'bg-cyan-50 border-cyan-100',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF6FF] via-[#E0F2FE] to-[#EFF6FF] rounded-2xl border border-sky-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#0284C7] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Learning Support
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Get help with your English learning journey, from explanations to study strategies.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-facilities.png"
              alt="Learning Support"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* What do you need help with? Cards Grid */}
      <div className="space-y-3">
        <h4 className="text-sm font-extrabold text-slate-800">
          What do you need help with?
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {cards.map((c, idx) => (
            <button
              key={idx}
              onClick={() => setQuestion(`Can you help me with: ${c.title}?`)}
              className="p-3.5 rounded-2xl border border-slate-150 bg-white hover:border-blue-300 hover:shadow-xs transition-all text-left flex items-start gap-3 cursor-pointer group"
            >
              <div className={`w-8 h-8 rounded-xl ${c.bg} flex items-center justify-center shrink-0`}>
                {c.icon}
              </div>
              <div>
                <h5 className="text-xs font-extrabold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {c.title}
                </h5>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {c.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Ask a Question Box */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs space-y-3">
        <h4 className="text-xs font-black text-slate-800">
          Ask a Question
        </h4>

        {answer && (
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-950 leading-relaxed">
            {answer}
          </div>
        )}

        <form onSubmit={onAsk} className="relative">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your question here... Example: Can you explain passive voice with examples?"
            className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 pr-10 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Popular Questions */}
        <div className="space-y-1.5 pt-1">
          <p className="text-[11px] font-bold text-slate-400">Popular Questions</p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
            {[
              'Explain passive voice',
              'Difference between affect and effect',
              'Tips for TOEFL Listening',
              'How to write a good introduction',
              'Examples of linking words',
              'How to improve pronunciation',
            ].map((q, i) => (
              <button
                key={i}
                onClick={() => setQuestion(q)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

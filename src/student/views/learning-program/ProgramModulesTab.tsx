import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  PlayCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface Lesson {
  id: string;
  title: string;
  duration: string;
  type: 'video' | 'quiz' | 'reading';
  completed: boolean;
}

interface Module {
  id: number;
  title: string;
  subtitle: string;
  progress: number;
  totalLessons: number;
  completedLessons: number;
  lessons: Lesson[];
}

export const ProgramModulesTab: React.FC<{ onNavigateToLearnSpace?: () => void }> = ({
  onNavigateToLearnSpace,
}) => {
  const [expandedModules, setExpandedModules] = useState<number[]>([1, 2]);

  const modules: Module[] = [
    {
      id: 1,
      title: 'Module 1: Orientation & Listening Foundations',
      subtitle: 'Strategies for Part A (Short Dialogues) and identifying negative expressions.',
      progress: 100,
      totalLessons: 4,
      completedLessons: 4,
      lessons: [
        { id: '1-1', title: '1.1 Diagnostic Test Overview & Scoring System', duration: '25 min', type: 'video', completed: true },
        { id: '1-2', title: '1.2 Restatement & Synonym Recognition Strategies', duration: '35 min', type: 'video', completed: true },
        { id: '1-3', title: '1.3 Negative Expressions & "Almost/Barely" Clues', duration: '20 min', type: 'reading', completed: true },
        { id: '1-4', title: '1.4 Mini Practice: 15 Short Conversations Quiz', duration: '15 min', type: 'quiz', completed: true },
      ],
    },
    {
      id: 2,
      title: 'Module 2: Structure & Written Expression (Grammar Patterns)',
      subtitle: 'Mastering sentence structure, clauses, subject-verb agreement, and inversion.',
      progress: 60,
      totalLessons: 5,
      completedLessons: 3,
      lessons: [
        { id: '2-1', title: '2.1 Clauses with One & Multiple Connectors', duration: '40 min', type: 'video', completed: true },
        { id: '2-2', title: '2.2 Reduced Adverb and Adjective Clauses', duration: '30 min', type: 'video', completed: true },
        { id: '2-3', title: '2.3 Inverted Subjects and Verbs with Negatives', duration: '35 min', type: 'video', completed: true },
        { id: '2-4', title: '2.4 Parallel Structure with Coordinate Conjunctions', duration: '25 min', type: 'reading', completed: false },
        { id: '2-5', title: '2.5 Checkpoint Quiz: 25 Structure Questions', duration: '30 min', type: 'quiz', completed: false },
      ],
    },
    {
      id: 3,
      title: 'Module 3: Reading Comprehension Mastery',
      subtitle: 'Main ideas, inference questions, and vocabulary in academic passages.',
      progress: 0,
      totalLessons: 4,
      completedLessons: 0,
      lessons: [
        { id: '3-1', title: '3.1 Skimming for Main Ideas and Topic Sentences', duration: '30 min', type: 'video', completed: false },
        { id: '3-2', title: '3.2 Locating Specific Facts and Stated Details', duration: '25 min', type: 'reading', completed: false },
        { id: '3-3', title: '3.3 Making Inferences & Pronoun Referents', duration: '35 min', type: 'video', completed: false },
        { id: '3-4', title: '3.4 Reading Practice Passages 1-3 with Timer', duration: '40 min', type: 'quiz', completed: false },
      ],
    },
    {
      id: 4,
      title: 'Module 4: Full-Length Simulation & Exam Tactics',
      subtitle: 'Complete 140-question simulation under official time constraints.',
      progress: 0,
      totalLessons: 3,
      completedLessons: 0,
      lessons: [
        { id: '4-1', title: '4.1 Time Management and Pacing Techniques', duration: '20 min', type: 'video', completed: false },
        { id: '4-2', title: '4.2 Full Simulation Test 1 (115 Minutes)', duration: '115 min', type: 'quiz', completed: false },
        { id: '4-3', title: '4.3 Post-Test Error Analysis & AI Recommendations', duration: '45 min', type: 'reading', completed: false },
      ],
    },
  ];

  const toggleExpand = (id: number) => {
    setExpandedModules((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      {modules.map((mod) => {
        const isExpanded = expandedModules.includes(mod.id);
        const isComplete = mod.progress === 100;

        return (
          <div
            key={mod.id}
            className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-2xs transition-all"
          >
            {/* Header Accordion */}
            <div
              onClick={() => toggleExpand(mod.id)}
              className="p-5 flex items-start sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/60 transition-colors"
            >
              <div className="flex items-start sm:items-center gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                    isComplete
                      ? 'bg-emerald-50 text-emerald-600'
                      : mod.progress > 0
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <BookOpen className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{mod.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{mod.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs font-bold text-slate-700">
                    {mod.completedLessons} / {mod.totalLessons} Pelajaran
                  </span>
                  <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isComplete ? 'bg-emerald-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${mod.progress}%` }}
                    />
                  </div>
                </div>

                <div className="text-slate-400 p-1 rounded-lg hover:bg-slate-100">
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </div>
            </div>

            {/* Expanded Lessons List */}
            {isExpanded && (
              <div className="border-t border-slate-100 bg-slate-50/30 px-5 py-3 space-y-2">
                {mod.lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-100 hover:border-slate-200 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {lesson.completed ? (
                        <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : lesson.type === 'video' ? (
                        <PlayCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : lesson.type === 'quiz' ? (
                        <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-teal-500 shrink-0" />
                      )}

                      <span
                        className={`text-xs font-medium truncate ${
                          lesson.completed ? 'text-slate-500 line-through' : 'text-slate-800'
                        }`}
                      >
                        {lesson.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-2">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {lesson.duration}
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onNavigateToLearnSpace) onNavigateToLearnSpace();
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                          lesson.completed
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs'
                        }`}
                      >
                        <span>{lesson.completed ? 'Review' : 'Buka'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

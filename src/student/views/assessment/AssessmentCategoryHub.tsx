import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Gamepad2,
  ListFilter,
  Lock,
  Trophy,
  Users,
} from 'lucide-react';
import { AssessmentTab } from '../../models/assessmentTaskModel';

export interface AssessmentUnitItem {
  id: string;
  unitNumber: number;
  unitTitle: string;
  taskTitle: string;
  description: string;
  skills: string[];
  durationOrDue: string;
  status: 'completed' | 'in-progress' | 'not-started' | 'locked';
  scoreLabel?: string;
}

export interface AssessmentCategoryMeta {
  key: AssessmentTab;
  title: string;
  subtitle: string;
  badgeText: string;
  accentBg: string;
  accentText: string;
  borderHover: string;
  icon: React.ReactNode;
  units: AssessmentUnitItem[];
}

export const ASSESSMENT_CATEGORIES: AssessmentCategoryMeta[] = [
  {
    key: 'form-focused',
    title: 'Form-focused Task',
    subtitle: 'Focused practice on grammar, vocabulary, and sentence structure per unit.',
    badgeText: '3 Units',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    borderHover: 'hover:border-emerald-300',
    icon: <ListFilter className="w-5 h-5" />,
    units: [
      {
        id: 'ff-u1',
        unitNumber: 1,
        unitTitle: 'Unit 1: Getting to Know Each Other',
        taskTitle: 'Grammar Drill: Present Simple & Introductions',
        description: 'Foundational practice on to-be, pronouns, and academic introductions.',
        skills: ['Grammar', 'Vocabulary'],
        durationOrDue: '15 mins',
        status: 'completed',
        scoreLabel: '92/100',
      },
      {
        id: 'ff-u2',
        unitNumber: 2,
        unitTitle: 'Unit 2: Daily Routines',
        taskTitle: 'Sentence Structure & Adverbs of Frequency',
        description: 'Building accurate sentences describing daily campus routines.',
        skills: ['Grammar', 'Writing'],
        durationOrDue: '20 mins',
        status: 'completed',
        scoreLabel: '88/100',
      },
      {
        id: 'ff-u3',
        unitNumber: 3,
        unitTitle: 'Unit 3: Campus Life & Facilities',
        taskTitle: 'Form-focused Task: Prepositions & Campus Vocabulary',
        description: 'Practice describing campus locations and facilities accurately.',
        skills: ['Grammar', 'Vocabulary', 'Reading'],
        durationOrDue: 'Due: Mar 22',
        status: 'in-progress',
      },
    ],
  },
  {
    key: 'quiz',
    title: 'Quiz',
    subtitle: 'Timed interactive quizzes with automatic grading per unit.',
    badgeText: '4 Units',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    borderHover: 'hover:border-indigo-300',
    icon: <Gamepad2 className="w-5 h-5" />,
    units: [
      {
        id: 'qz-u1',
        unitNumber: 1,
        unitTitle: 'Unit 1: Academic Greetings',
        taskTitle: 'Quiz 1: Everyday Expressions',
        description: '10 multiple-choice questions on campus greetings and communication etiquette.',
        skills: ['Vocabulary', 'Listening'],
        durationOrDue: '10 mins',
        status: 'completed',
        scoreLabel: '90/100',
      },
      {
        id: 'qz-u2',
        unitNumber: 2,
        unitTitle: 'Unit 2: Schedule & Time',
        taskTitle: 'Quiz 2: Tenses & Time Expressions',
        description: 'Quick evaluation of time expressions and verb tenses.',
        skills: ['Grammar'],
        durationOrDue: '15 mins',
        status: 'completed',
        scoreLabel: '85/100',
      },
      {
        id: 'qz-u3',
        unitNumber: 3,
        unitTitle: 'Unit 3: Campus Life',
        taskTitle: 'Quiz 3: Vocabulary in Context',
        description: 'Test your understanding of campus facility vocabulary (10 items • Auto-graded).',
        skills: ['Vocabulary', 'Reading'],
        durationOrDue: '15 mins • Attempts 1/3',
        status: 'in-progress',
        scoreLabel: 'Best: 80/100',
      },
      {
        id: 'qz-u4',
        unitNumber: 4,
        unitTitle: 'Unit 4: Academic Discussion',
        taskTitle: 'Quiz 4: Expressing Opinions',
        description: 'Unlocks after completing Unit 3.',
        skills: ['Speaking', 'Vocabulary'],
        durationOrDue: '15 mins',
        status: 'locked',
      },
    ],
  },
  {
    key: 'individual',
    title: 'Individual Assignment',
    subtitle: 'Individual tasks submitted via Direct Answer or file upload.',
    badgeText: '3 Units',
    accentBg: 'bg-purple-50',
    accentText: 'text-purple-700',
    borderHover: 'hover:border-purple-300',
    icon: <FileText className="w-5 h-5" />,
    units: [
      {
        id: 'ind-u1',
        unitNumber: 1,
        unitTitle: 'Unit 1: Self Introduction',
        taskTitle: 'Personal Profile Essay',
        description: 'Write a self-introduction paragraph and your academic goals on campus.',
        skills: ['Writing', 'Grammar'],
        durationOrDue: 'Submitted',
        status: 'completed',
        scoreLabel: '90/100',
      },
      {
        id: 'ind-u3',
        unitNumber: 3,
        unitTitle: 'Unit 3: Campus Life',
        taskTitle: 'Campus Observation Report',
        description: 'Campus facilities observation report (Direct Answer / Upload PDF).',
        skills: ['Writing', 'Reading'],
        durationOrDue: 'Due: Mar 25',
        status: 'in-progress',
      },
      {
        id: 'ind-u4',
        unitNumber: 4,
        unitTitle: 'Unit 4: Academic Presentation',
        taskTitle: 'Individual Speaking Reflection',
        description: 'Audio or text reflection on the class discussion topic.',
        skills: ['Speaking', 'Writing'],
        durationOrDue: 'Due: Apr 2',
        status: 'not-started',
      },
    ],
  },
  {
    key: 'group',
    title: 'Group Assignment',
    subtitle: 'Collaborative group projects with class teammates assigned by your Teacher.',
    badgeText: '2 Units',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-700',
    borderHover: 'hover:border-rose-300',
    icon: <Users className="w-5 h-5" />,
    units: [
      {
        id: 'grp-u3',
        unitNumber: 3,
        unitTitle: 'Unit 3: Campus Life',
        taskTitle: 'Group Project: Campus Life Presentation',
        description: 'Group presentation with Group 3 (4 members) — Direct Answer / Upload.',
        skills: ['Speaking', 'Writing', 'Vocabulary'],
        durationOrDue: 'Due: Mar 28',
        status: 'in-progress',
      },
      {
        id: 'grp-u5',
        unitNumber: 5,
        unitTitle: 'Unit 5: Cross-Cultural Project',
        taskTitle: 'Mini Research & Group Report',
        description: 'Collaborative cross-cultural case study analysis.',
        skills: ['Reading', 'Writing'],
        durationOrDue: 'Due: Apr 15',
        status: 'not-started',
      },
    ],
  },
  {
    key: 'achievement',
    title: 'Achievement Test',
    subtitle: 'Comprehensive competency evaluation tests (6 Skills & Test Sections) at period end.',
    badgeText: '2 Units',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    borderHover: 'hover:border-amber-300',
    icon: <Trophy className="w-5 h-5" />,
    units: [
      {
        id: 'ach-mid',
        unitNumber: 3,
        unitTitle: 'Mid-Term Evaluation (Units 1–3)',
        taskTitle: 'Mid-Term Achievement Test',
        description: '6-skill evaluation: Listening, Reading, Grammar, Vocabulary, Writing, Speaking.',
        skills: ['Listening', 'Reading', 'Grammar', 'Vocabulary'],
        durationOrDue: '60 mins',
        status: 'in-progress',
      },
      {
        id: 'ach-fin',
        unitNumber: 6,
        unitTitle: 'Final Evaluation (Units 1–6)',
        taskTitle: 'Final Competency & Certification Test',
        description: 'Final program graduation exam for competency certification.',
        skills: ['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'],
        durationOrDue: '90 mins',
        status: 'locked',
      },
    ],
  },
];

export const AssessmentCategoryCards: React.FC<{
  onSelectCategory: (cat: AssessmentTab) => void;
}> = ({ onSelectCategory }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-base font-extrabold text-slate-800">Select Assessment Category</h2>
        <p className="text-xs text-slate-500">
          Choose a category below to view the available units.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {ASSESSMENT_CATEGORIES.map((cat) => {
        const completedCount = cat.units.filter((u) => u.status === 'completed').length;
        return (
          <button
            key={cat.key}
            type="button"
            onClick={() => onSelectCategory(cat.key)}
            className={`group text-left bg-white rounded-2xl border border-slate-200/80 ${cat.borderHover} p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className={`w-11 h-11 rounded-2xl ${cat.accentBg} ${cat.accentText} flex items-center justify-center`}>
                  {cat.icon}
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${cat.accentBg} ${cat.accentText}`}>
                  {cat.badgeText}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-800 group-hover:text-slate-950">
                  {cat.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {cat.subtitle}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">
                {completedCount}/{cat.units.length} Units Completed
              </span>
              <span className={`inline-flex items-center gap-1 font-bold ${cat.accentText} group-hover:translate-x-0.5 transition-transform`}>
                <span>View Units</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

export const AssessmentUnitsGrid: React.FC<{
  category: AssessmentCategoryMeta;
  onBackToCategories: () => void;
  onSelectUnit: (unit: AssessmentUnitItem) => void;
  lockedByLearnSpace?: Record<number, { unitTitle: string; reason: string }>;
  onOpenLearnSpace?: () => void;
}> = ({
  category,
  onBackToCategories,
  onSelectUnit,
  lockedByLearnSpace,
  onOpenLearnSpace,
}) => (
  <div className="space-y-4">
    {/* Breadcrumb & Back */}
    <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-100 px-4 py-3 shadow-xs">
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onBackToCategories}
          className="inline-flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Assessment Tasks</span>
        </button>
        <span className="text-slate-300">/</span>
        <span className={`font-extrabold ${category.accentText}`}>{category.title}</span>
      </div>
      <span className="text-[11px] font-semibold text-slate-500">
        Select a unit to get started
      </span>
    </div>

    {/* Category Header */}
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex items-center gap-4">
      <div className={`w-12 h-12 rounded-2xl ${category.accentBg} ${category.accentText} flex items-center justify-center shrink-0`}>
        {category.icon}
      </div>
      <div>
        <h2 className="text-base font-extrabold text-slate-800">{category.title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{category.subtitle}</p>
      </div>
    </div>

    {/* Units List */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {category.units.map((unit) => {
        const prereqLock =
          unit.status !== 'completed' ? lockedByLearnSpace?.[unit.unitNumber] : undefined;
        const isLocked = unit.status === 'locked' || Boolean(prereqLock);
        return (
          <div
            key={unit.id}
            className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 transition-all ${
              isLocked
                ? 'border-amber-200/70 bg-slate-50/40'
                : 'border-slate-200/80 hover:border-indigo-300 hover:shadow-md'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${category.accentBg} ${category.accentText}`}>
                  {unit.unitTitle}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    unit.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : prereqLock
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : unit.status === 'in-progress'
                          ? 'bg-blue-50 text-blue-700'
                          : unit.status === 'locked'
                            ? 'bg-slate-100 text-slate-500'
                            : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {unit.status === 'completed' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : isLocked ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  <span>
                    {unit.status === 'completed'
                      ? unit.scoreLabel || 'Completed'
                      : prereqLock
                        ? 'Prasyarat LearnSpace'
                        : unit.status === 'in-progress'
                          ? 'In Progress'
                          : unit.status === 'locked'
                            ? 'Locked'
                            : 'Not Started'}
                  </span>
                </span>
              </div>

              <h3 className="text-sm font-extrabold text-slate-800">{unit.taskTitle}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{unit.description}</p>

              {prereqLock && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-semibold text-amber-900 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Unit {unit.unitNumber} ({prereqLock.unitTitle}):</strong>{' '}
                    {prereqLock.reason}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {unit.skills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                {unit.durationOrDue}
              </span>
              {prereqLock && onOpenLearnSpace ? (
                <button
                  type="button"
                  onClick={onOpenLearnSpace}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <span>Selesaikan di LearnSpace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSelectUnit(unit)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <span>{unit.status === 'completed' ? 'Review Unit' : 'Start Task'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

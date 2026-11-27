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
    subtitle: 'Latihan terfokus pada grammar, kosakata, dan struktur kalimat per unit.',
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
        description: 'Latihan dasar penggunaan to-be, pronouns, dan perkenalan akademik.',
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
        description: 'Menyusun kalimat rutinitas harian kampus dengan tepat.',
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
        description: 'Latihan mendeskripsikan lokasi dan fasilitas kampus secara akurat.',
        skills: ['Grammar', 'Vocabulary', 'Reading'],
        durationOrDue: 'Due: Mar 22',
        status: 'in-progress',
      },
    ],
  },
  {
    key: 'quiz',
    title: 'Quiz',
    subtitle: 'Kuis interaktif berbatas waktu dengan penilaian otomatis per unit.',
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
        description: '10 soal pilihan ganda seputar salam dan etika komunikasi kampus.',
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
        description: 'Evaluasi singkat penggunaan kata keterangan waktu dan tenses.',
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
        description: 'Uji pemahaman kosakata fasilitas kampus (10 soal • Auto-graded).',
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
        description: 'Terbuka setelah menyelesaikan Unit 3.',
        skills: ['Speaking', 'Vocabulary'],
        durationOrDue: '15 mins',
        status: 'locked',
      },
    ],
  },
  {
    key: 'individual',
    title: 'Individual Assignment',
    subtitle: 'Tugas individu berupa jawaban langsung (Direct Answer) atau unggah file.',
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
        description: 'Menulis paragraf perkenalan diri dan tujuan studi di kampus.',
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
        description: 'Laporan observasi fasilitas kampus (Direct Answer / Upload PDF).',
        skills: ['Writing', 'Reading'],
        durationOrDue: 'Due: Mar 25',
        status: 'in-progress',
      },
      {
        id: 'ind-u4',
        unitNumber: 4,
        unitTitle: 'Unit 4: Academic Presentation',
        taskTitle: 'Individual Speaking Reflection',
        description: 'Rekaman audio/teks refleksi topik diskusi kelas.',
        skills: ['Speaking', 'Writing'],
        durationOrDue: 'Due: Apr 2',
        status: 'not-started',
      },
    ],
  },
  {
    key: 'group',
    title: 'Group Assignment',
    subtitle: 'Proyek kolaborasi kelompok bersama anggota tim kelas yang ditentukan Teacher.',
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
        description: 'Presentasi kelompok bersama Group 3 (4 anggota) — Direct Answer / Upload.',
        skills: ['Speaking', 'Writing', 'Vocabulary'],
        durationOrDue: 'Due: Mar 28',
        status: 'in-progress',
      },
      {
        id: 'grp-u5',
        unitNumber: 5,
        unitTitle: 'Unit 5: Cross-Cultural Project',
        taskTitle: 'Mini Research & Group Report',
        description: 'Kolaborasi analisis studi kasus lintas budaya.',
        skills: ['Reading', 'Writing'],
        durationOrDue: 'Due: Apr 15',
        status: 'not-started',
      },
    ],
  },
  {
    key: 'achievement',
    title: 'Achievement Test',
    subtitle: 'Tes evaluasi kompetensi menyeluruh (6 Skill & Test Sections) di akhir periode.',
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
        description: 'Evaluasi 6 skill: Listening, Reading, Grammar, Vocabulary, Writing, Speaking.',
        skills: ['Listening', 'Reading', 'Grammar', 'Vocabulary'],
        durationOrDue: '60 mins',
        status: 'in-progress',
      },
      {
        id: 'ach-fin',
        unitNumber: 6,
        unitTitle: 'Final Evaluation (Units 1–6)',
        taskTitle: 'Final Competency & Certification Test',
        description: 'Ujian akhir kelulusan program untuk sertifikasi kompetensi.',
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
        <h2 className="text-base font-extrabold text-slate-800">Pilih Kategori Assessment</h2>
        <p className="text-xs text-slate-500">
          Klik salah satu kategori di bawah ini untuk melihat daftar unit yang tersedia.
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
                {completedCount}/{cat.units.length} Unit Selesai
              </span>
              <span className={`inline-flex items-center gap-1 font-bold ${cat.accentText} group-hover:translate-x-0.5 transition-transform`}>
                <span>Lihat Unit</span>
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
}> = ({ category, onBackToCategories, onSelectUnit }) => (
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
        Pilih unit untuk mulai mengerjakan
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
        const isLocked = unit.status === 'locked';
        return (
          <div
            key={unit.id}
            className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 transition-all ${
              isLocked
                ? 'border-slate-100 opacity-65'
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
                      : unit.status === 'in-progress'
                        ? 'bg-blue-50 text-blue-700'
                        : unit.status === 'locked'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {unit.status === 'completed' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : unit.status === 'locked' ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  <span>
                    {unit.status === 'completed'
                      ? unit.scoreLabel || 'Completed'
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
              <button
                type="button"
                disabled={isLocked}
                onClick={() => onSelectUnit(unit)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <span>{unit.status === 'completed' ? 'Review Unit' : 'Mulai Kerjakan'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

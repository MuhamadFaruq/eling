import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  Download,
  FileQuestionMark,
  FileText,
  Gamepad2,
  Headphones,
  Layers,
  LayoutGrid,
  ListFilter,
  Plus,
  Settings2,
  Tag,
  Trophy,
  Users,
  X,
  Shuffle,
  ListOrdered,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import {
  AssessmentRecord,
  DifficultyLevel,
  assessmentSkillFilters,
} from '../models/superadminModel';
import {
  Badge,
  DataTable,
  FilterBar,
  KpiGrid,
  PageHero,
  Pagination,
  Panel,
  QuickActionList,
  SuperadminPage,
  TabBar,
  useToast,
} from './ui';
import { CategoryManagerModal } from './CategoryManagerModal';
import { QuestionSectionBuilderModal } from './QuestionSectionBuilderModal';
import { AccAssessmentModal, AccAssessmentConfig } from './AccAssessmentModal';
import { RubricManagerModal } from './RubricManagerModal';
import { superadminApi } from '../services/superadminApi';

type AssessmentTab = 'all' | 'Question Bank' | 'Test Package' | 'Rubric' | 'analysis';

interface LibraryCategoryMeta {
  subtitle: string;
  accentBg: string;
  accentText: string;
  borderHover: string;
  icon: React.ReactNode;
}

const getLibraryCategoryMeta = (label: string): LibraryCategoryMeta => {
  const lower = label.toLowerCase();
  if (lower.includes('form-focused') || lower.includes('grammar')) {
    return {
      subtitle: 'Grammar, vocabulary, and sentence structure practice bank per unit.',
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      borderHover: 'hover:border-emerald-300',
      icon: <ListFilter className="w-5 h-5" />,
    };
  }
  if (lower.includes('quiz')) {
    return {
      subtitle: 'Timed interactive quizzes with timer, attempt, and review policy settings.',
      accentBg: 'bg-indigo-50',
      accentText: 'text-indigo-700',
      borderHover: 'hover:border-indigo-300',
      icon: <Gamepad2 className="w-5 h-5" />,
    };
  }
  if (lower.includes('individual')) {
    return {
      subtitle: 'Individual assignments, writing/speaking rubrics, and Direct Answer guidelines.',
      accentBg: 'bg-purple-50',
      accentText: 'text-purple-700',
      borderHover: 'hover:border-purple-300',
      icon: <FileText className="w-5 h-5" />,
    };
  }
  if (lower.includes('group')) {
    return {
      subtitle: 'Collaborative group projects and cross-unit team evaluation rubrics.',
      accentBg: 'bg-rose-50',
      accentText: 'text-rose-700',
      borderHover: 'hover:border-rose-300',
      icon: <Users className="w-5 h-5" />,
    };
  }
  if (lower.includes('achievement') || lower.includes('test')) {
    return {
      subtitle: 'Mid-Term / Final exam packages (6 Skills, Sequential/Flexible Test Sections).',
      accentBg: 'bg-amber-50',
      accentText: 'text-amber-700',
      borderHover: 'hover:border-amber-300',
      icon: <Trophy className="w-5 h-5" />,
    };
  }
  return {
    subtitle: 'Custom assessment category managed by Superadmin.',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-700',
    borderHover: 'hover:border-slate-300',
    icon: <Tag className="w-5 h-5" />,
  };
};

const matchesCategoryCard = (row: AssessmentRecord, categoryLabel: string): boolean => {
  const lowerCat = categoryLabel.toLowerCase();
  const rowType = String(row.type || '').toLowerCase();
  const rowTitle = String(row.title || '').toLowerCase();

  if (rowType === lowerCat) return true;
  if (lowerCat.includes('quiz')) {
    return rowType === 'quiz' || rowTitle.includes('quiz');
  }
  if (lowerCat.includes('form-focused')) {
    return (
      rowType === 'question bank' ||
      rowTitle.includes('grammar') ||
      rowTitle.includes('vocabulary') ||
      rowTitle.includes('form')
    );
  }
  if (lowerCat.includes('individual')) {
    return (
      rowType === 'rubric' ||
      rowTitle.includes('writing') ||
      rowTitle.includes('speaking') ||
      rowTitle.includes('essay')
    );
  }
  if (lowerCat.includes('group')) {
    return rowTitle.includes('group') || rowTitle.includes('project') || rowType === 'rubric';
  }
  if (lowerCat.includes('achievement')) {
    return (
      rowType === 'test package' ||
      rowTitle.includes('toefl') ||
      rowTitle.includes('test') ||
      rowTitle.includes('exam')
    );
  }
  return rowType.includes(lowerCat) || rowTitle.includes(lowerCat);
};

export const AssessmentLibraryView: React.FC = () => {
  const notify = useToast();
  const {
    assessmentRecords: records,
    setAssessmentRecords: setRecords,
    programs,
    catalogCategories,
    setCatalogCategories,
  } = useSuperadminStore();
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBuilderModalOpen, setIsBuilderModalOpen] = useState(false);
  const [isRubricModalOpen, setIsRubricModalOpen] = useState(false);
  const [isAccModalOpen, setIsAccModalOpen] = useState(false);
  const [accModalRecords, setAccModalRecords] = useState<AssessmentRecord[]>([]);
  const [selectedCategoryCard, setSelectedCategoryCard] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewRecord, setPreviewRecord] = useState<AssessmentRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<AssessmentRecord | null>(null);
  const [activeTab, setActiveTab] = useState<AssessmentTab>('all');
  const [programFilter, setProgramFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(() => new Set());
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [examSections, setExamSections] = useState<
    Array<{
      id: string;
      title: string;
      status?: string;
      programCode?: string;
      questions?: Array<{
        id?: string;
        questionType?: string;
        skillCategory?: string;
        difficulty?: string;
        weight?: number;
        prompt?: string;
        passage?: string;
        options?: string[];
      }>;
    }>
  >([]);

  useEffect(() => {
    let active = true;
    superadminApi
      .getExamSections()
      .then((res: any) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setExamSections(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isBuilderModalOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (editingRecord) {
        setEditingRecord(null);
      } else if (previewRecord) {
        setPreviewRecord(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingRecord, previewRecord]);

  const programNames = useMemo(() => {
    const set = new Set<string>();
    for (const p of programs) {
      const name = String(p.title || '').trim();
      if (name) set.add(name);
    }
    for (const r of records) {
      const name = String(r.program || '').trim();
      if (name) set.add(name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [programs, records]);

  const getMatchedQuestions = (record: AssessmentRecord | undefined | null) => {
    if (!record || examSections.length === 0) return [];
    const titleLower = String(record.title || '').toLowerCase();
    const progUpper = String(record.program || '').toUpperCase();
    const progCode = progUpper.includes('GLORY')
      ? 'GLORY'
      : progUpper.includes('TRIUMPH')
        ? 'TRIUMPH'
        : progUpper.includes('EXCLUSIVE')
          ? 'EXCLUSIVE'
          : progUpper.includes('SHINE')
            ? 'SHINE'
            : '';

    const exact = examSections.filter((s) => {
      const st = String(s.title || '').toLowerCase();
      return st && (st === titleLower || st.includes(titleLower) || titleLower.includes(st));
    });
    const byProgram =
      exact.length > 0
        ? exact
        : progCode
          ? examSections.filter((s) => String(s.programCode || '').toUpperCase() === progCode)
          : [];
    const pool = byProgram.length > 0 ? byProgram : examSections;
    return pool.flatMap((s) => s.questions || []).filter((q) => Boolean(q.prompt));
  };

  const skillCounts = useMemo(() => {
    const questions = examSections.flatMap((s) => s.questions || []);
    const counts = new Map<string, number>();
    assessmentSkillFilters.forEach((sf) => {
      const labelLower = sf.label.toLowerCase();
      const matched = questions.filter((q) => {
        const cat = String(q.skillCategory || '').trim().toLowerCase();
        if (!cat) return false;
        return cat === labelLower || labelLower.includes(cat) || cat.includes(labelLower);
      }).length;
      counts.set(sf.label, matched);
    });
    return counts;
  }, [examSections]);

  const analysisMetrics = useMemo(() => {
    const totalSections = examSections.length;
    const publishedSections = examSections.filter(
      (s) => String(s.status || '').toLowerCase() === 'published',
    ).length;
    const allQuestions = examSections.flatMap((s) => s.questions || []);
    const totalQuestions = allQuestions.length;
    const avgWeight =
      totalQuestions > 0
        ? (
            allQuestions.reduce((sum, q) => sum + Number(q.weight ?? 1), 0) /
            totalQuestions
          ).toFixed(2)
        : '0.00';
    let easyCount = 0;
    let mediumCount = 0;
    let hardCount = 0;
    allQuestions.forEach((q) => {
      const diff = String(q.difficulty || '').toLowerCase();
      if (diff.includes('easy') || diff.includes('beginner') || diff.includes('a1') || diff.includes('a2')) {
        easyCount += 1;
      } else if (diff.includes('hard') || diff.includes('advanced') || diff.includes('c1') || diff.includes('c2')) {
        hardCount += 1;
      } else {
        mediumCount += 1;
      }
    });
    return {
      totalSections,
      publishedSections,
      totalQuestions,
      avgWeight,
      easyCount,
      mediumCount,
      hardCount,
    };
  }, [examSections]);

  const selectedRecord = (selectedId ? records.find((r) => r.id === selectedId) : null) ?? records[0];

  const categoryScopedRecords = useMemo(
    () =>
      selectedCategoryCard && selectedCategoryCard !== '__ALL__'
        ? records.filter((r) => matchesCategoryCard(r, selectedCategoryCard))
        : records,
    [records, selectedCategoryCard],
  );

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });
  };

  const handleConfirmAcc = async (config: AccAssessmentConfig): Promise<boolean> => {
    const targetIds = new Set(accModalRecords.map((r) => r.id));
    const titles = accModalRecords.map((r) => r.title);
    const firstProgram = accModalRecords[0]?.program || 'SHINE';
    const programCode = firstProgram.toUpperCase().includes('GLORY')
      ? 'GLORY'
      : firstProgram.toUpperCase().includes('TRIUMPH')
      ? 'TRIUMPH'
      : firstProgram.toUpperCase().includes('EXCLUSIVE')
      ? 'EXCLUSIVE'
      : 'SHINE';

    try {
      const res = await superadminApi.accAssessments({
        recordIds: Array.from(targetIds),
        titles,
        programCode,
        shuffleQuestions: config.shuffleQuestions,
        shuffleOptions: config.shuffleOptions,
        navigationMode: config.navigationMode,
        reviewNote: config.reviewNote,
      });
      if (res && res.success === false) {
        notify(res.message || 'Gagal menerbitkan paket soal ACC ke server.', 'error');
        return false;
      }
      setRecords((prev) =>
        prev.map((a) =>
          targetIds.has(a.id)
            ? {
                ...a,
                status: 'Published',
                shuffleQuestions: config.shuffleQuestions,
                shuffleOptions: config.shuffleOptions,
                navigationMode: config.navigationMode,
              }
            : a,
        ),
      );
      table.selection.onClear?.();
      notify(
        `✓ Berhasil di-ACC & diterbitkan ke MySQL! ${accModalRecords.length} paket soal aktif dengan urutan: ${
          config.shuffleQuestions ? '🔀 Acak (Shuffled)' : '🔢 Urut (Sequential)'
        }.`,
        'success',
      );
      return true;
    } catch (err: unknown) {
      notify(
        err instanceof Error ? err.message : 'Gagal menerbitkan paket soal ACC ke server.',
        'error',
      );
      return false;
    }
  };

  const table = useTableControls({
    rows: records,
    getRowId: (r) => r.id,
    initialPageSize: 8,
    matches: (row, q) => {
      if (
        selectedCategoryCard &&
        selectedCategoryCard !== '__ALL__' &&
        !matchesCategoryCard(row, selectedCategoryCard)
      ) {
        return false;
      }
      if (activeTab !== 'all' && activeTab !== 'analysis' && row.type !== activeTab) return false;
      if (programFilter !== 'All' && row.program !== programFilter) return false;
      if (typeFilter !== 'All' && row.type !== typeFilter) return false;
      if (difficultyFilter !== 'All' && row.difficulty !== difficultyFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (
        selectedSkills.size > 0 &&
        !(row.skills || []).some((s) => selectedSkills.has(s.label))
      ) {
        return false;
      }
      if (!q) return true;
      return (
        String(row.title || '').toLowerCase().includes(q) ||
        String(row.description || '').toLowerCase().includes(q) ||
        String(row.program || '').toLowerCase().includes(q) ||
        (row.skills || []).some((s) => s.label.toLowerCase().includes(q))
      );
    },
  });

  const activeFilterCount =
    (programFilter !== 'All' ? 1 : 0) +
    (typeFilter !== 'All' ? 1 : 0) +
    (difficultyFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0) +
    selectedSkills.size;

  const rowIcon = (row: AssessmentRecord) => {
    if (row.title.includes('Listening')) {
      return (
        <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <Headphones className="w-4 h-4" />
        </span>
      );
    }
    if (row.type === 'Quiz') {
      return (
        <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
          <FileQuestionMark className="w-4 h-4" />
        </span>
      );
    }
    if (row.type === 'Rubric') {
      return (
        <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </span>
      );
    }
    return (
      <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
        <ClipboardList className="w-4 h-4" />
      </span>
    );
  };

  return (
    <SuperadminPage
      aside={
        <>
          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <QuickActionList
              actions={[
                {
                  label: 'Questions & Test Builder',
                  icon: <Plus />,
                  tone: 'blue',
                  primary: true,
                  onClick: () => setIsBuilderModalOpen(true),
                },
                {
                  label: 'Rubrik CEFR (Opsional)',
                  icon: <ClipboardCheck />,
                  tone: 'purple',
                  onClick: () => setIsRubricModalOpen(true),
                },
                {
                  label: 'Manage Categories',
                  icon: <Tag />,
                  tone: 'green',
                  onClick: () => setIsCategoryModalOpen(true),
                },
                {
                  label: 'Export Library (CSV)',
                  icon: <Download />,
                  tone: 'blue',
                  onClick: () => {
                    downloadCsv(
                      'elingway-assessment-library.csv',
                      ['Title', 'Type', 'Program', 'Skills', 'Items', 'Difficulty', 'Status', 'Delivery Mode'],
                      records.map((item) => [
                        item.title,
                        item.type,
                        item.program,
                        (item.skills || []).map((s) => s.label).join('; '),
                        item.itemsCount !== null ? String(item.itemsCount) : '-',
                        item.difficulty || '-',
                        item.status,
                        item.shuffleQuestions !== false ? 'Acak' : 'Urut',
                      ]),
                    );
                    notify(`Downloaded ${records.length} assessment library rows.`, 'success');
                  },
                },
              ]}
            />
          </Panel>

          {/* Filters by Skill Focus */}
          <Panel title="Filters by Skill Focus">
            <ul className="space-y-1.5 text-[11.5px]">
              {assessmentSkillFilters.map((sf) => {
                const checked = selectedSkills.has(sf.label);
                return (
                  <li key={sf.label}>
                    <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer select-none">
                      <span className="flex items-center gap-2 text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            toggleSkill(sf.label);
                            table.resetPage();
                          }}
                          className="w-3.5 h-3.5 rounded border-slate-300 accent-blue-600 cursor-pointer"
                        />
                        <span>{sf.label}</span>
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {(skillCounts.get(sf.label) ?? 0).toLocaleString('en-US')}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Panel>

          {/* Item Preview */}
          <Panel
            title="Item Preview"
            action={
              selectedRecord
                ? {
                    label: 'View Full',
                    withArrow: false,
                    onClick: () => setPreviewRecord(selectedRecord),
                  }
                : undefined
            }
          >
            {selectedRecord ? (
              (() => {
                const liveQuestions = getMatchedQuestions(selectedRecord);
                const firstQ = liveQuestions[0];
                const opts = Array.isArray(firstQ?.options) ? firstQ.options : [];
                return (
                  <>
                    <p className="text-[10.5px] font-bold text-blue-600 mb-1.5 truncate">
                      {selectedRecord.title}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge tone="blue">
                        {firstQ?.skillCategory || selectedRecord.skills[0]?.label || selectedRecord.type}
                      </Badge>
                      <Badge tone="amber">
                        {firstQ?.difficulty || selectedRecord.difficulty || 'Intermediate'}
                      </Badge>
                    </div>
                    {firstQ ? (
                      <>
                        <h3 className="text-xs font-extrabold text-[#111C4E] mt-2.5">
                          Live Question ({liveQuestions.length} synced)
                        </h3>
                        {firstQ.passage && (
                          <p className="text-[11px] text-slate-600 leading-relaxed mt-1 line-clamp-3">
                            {firstQ.passage}
                          </p>
                        )}
                        <p className="text-[11.5px] font-bold text-slate-800 mt-2">
                          {firstQ.prompt}
                        </p>
                        {opts.length > 0 && (
                          <fieldset className="mt-2 space-y-1.5">
                            <legend className="sr-only">{firstQ.prompt}</legend>
                            {opts.slice(0, 4).map((optText, idx) => {
                              const optKey = `${firstQ.id || 'q'}-${idx}`;
                              const active = selectedOption === optKey;
                              return (
                                <label
                                  key={optKey}
                                  className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer select-none"
                                >
                                  <input
                                    type="radio"
                                    name="sample-assessment-option"
                                    checked={active}
                                    onChange={() => setSelectedOption(optKey)}
                                    className="w-3.5 h-3.5 accent-blue-600 cursor-pointer"
                                  />
                                  <span className={active ? 'font-semibold text-slate-900' : ''}>
                                    {optText}
                                  </span>
                                </label>
                              );
                            })}
                          </fieldset>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                        No live questions synced for this package yet. Open{' '}
                        <strong className="text-slate-600">Questions &amp; Test Builder</strong> to
                        add questions.
                      </p>
                    )}
                  </>
                );
              })()
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                No assessment items available yet.
              </p>
            )}
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<BookOpen />}
        iconTone="purple"
        title="Assessment Library"
        description="Manage all assessment items, question banks, rubrics, and test packages across programs and institutions."
        image="/image/superadmin/hero-assessment.png"
        imageAlt="Reliable Assessment for Meaningful Learning"
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Items',
            value: records.length.toLocaleString('en-US'),
            icon: <FileText />,
            tone: 'blue',
          },
          {
            label: 'Question Banks',
            value: records.filter((r) => r.type === 'Question Bank').length.toLocaleString('en-US'),
            icon: <Layers />,
            tone: 'purple',
          },
          {
            label: 'Test Packages',
            value: records.filter((r) => r.type === 'Test Package').length.toLocaleString('en-US'),
            icon: <ClipboardCheck />,
            tone: 'amber',
          },
          {
            label: 'Rubrics',
            value: records.filter((r) => r.type === 'Rubric').length.toLocaleString('en-US'),
            icon: <ChartColumn />,
            tone: 'red',
          },
        ]}
      />

      {/* Main Panel: Category Cards Hub (default) -> Drill-down Table */}
      <Panel className="space-y-4">
        {selectedCategoryCard === null ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#111C4E]">
                  Select Assessment Category
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Category structure aligned with the Student portal. Click any card to manage its question banks, test packages, rubrics, and quiz settings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Manage Categories</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBuilderModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Questions &amp; Quiz Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryCard('__ALL__');
                    table.resetPage();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111C4E] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>View All ({records.length})</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {catalogCategories.assessmentCategories.map((cat) => {
                const meta = getLibraryCategoryMeta(cat.label);
                const matchingItems = records.filter((r) => matchesCategoryCard(r, cat.label));
                const publishedCount = matchingItems.filter((r) => r.status === 'Published').length;
                const totalQuestions = matchingItems.reduce(
                  (sum, r) => sum + (typeof r.itemsCount === 'number' ? r.itemsCount : 0),
                  0,
                );

                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryCard(cat.label);
                      setActiveTab('all');
                      table.resetPage();
                    }}
                    className={`group text-left bg-white rounded-2xl border border-slate-200/80 ${meta.borderHover} p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-11 h-11 rounded-2xl ${meta.accentBg} ${meta.accentText} flex items-center justify-center`}
                        >
                          {meta.icon}
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${meta.accentBg} ${meta.accentText}`}
                        >
                          {matchingItems.length} {matchingItems.length === 1 ? 'Package' : 'Packages'}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-slate-800 group-hover:text-slate-950">
                          {cat.label}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {meta.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-500">
                        {publishedCount} Published{totalQuestions > 0 ? ` • ${totalQuestions} Questions` : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${meta.accentText} group-hover:translate-x-0.5 transition-transform`}
                      >
                        <span>Manage Items</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Breadcrumb & Back to Category Cards */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryCard(null);
                    setActiveTab('all');
                    table.setSearch('');
                    setProgramFilter('All');
                    setTypeFilter('All');
                    setDifficultyFilter('All');
                    setStatusFilter('All');
                    setSelectedSkills(new Set());
                    table.resetPage();
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Categories</span>
                </button>
                <span className="text-slate-300">/</span>
                <span
                  className={`font-extrabold ${
                    selectedCategoryCard !== '__ALL__'
                      ? getLibraryCategoryMeta(selectedCategoryCard).accentText
                      : 'text-[#111C4E]'
                  }`}
                >
                  {selectedCategoryCard === '__ALL__'
                    ? 'All Assessment Library'
                    : selectedCategoryCard}
                </span>
                {selectedCategoryCard !== '__ALL__' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryCard('__ALL__');
                      setActiveTab('all');
                      table.resetPage();
                    }}
                    className="ml-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                  >
                    Show All ({records.length})
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsBuilderModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Manage Questions &amp; Settings</span>
              </button>
            </div>

            <TabBar
              ariaLabel="Filter assessments by type"
              tabs={[
                {
                  key: 'all',
                  label:
                    selectedCategoryCard === '__ALL__'
                      ? `All Assessments (${categoryScopedRecords.length})`
                      : `All in ${selectedCategoryCard} (${categoryScopedRecords.length})`,
                  icon: <ClipboardList />,
                },
                {
                  key: 'Question Bank',
                  label: `Question Banks (${categoryScopedRecords.filter((r) => r.type === 'Question Bank').length})`,
                  icon: <Layers />,
                },
                {
                  key: 'Test Package',
                  label: `Test Packages (${categoryScopedRecords.filter((r) => r.type === 'Test Package').length})`,
                  icon: <ClipboardCheck />,
                },
                {
                  key: 'Rubric',
                  label: `Rubrics (${categoryScopedRecords.filter((r) => r.type === 'Rubric').length})`,
                  icon: <FileText />,
                },
                { key: 'analysis', label: `Item Analysis (${examSections.length})`, icon: <ChartColumn /> },
              ]}
              active={activeTab}
              onChange={(k) => {
                setActiveTab(k);
                table.resetPage();
              }}
            />

            {activeTab === 'analysis' ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                    <p className="text-[10.5px] font-bold text-slate-500 uppercase">
                      Total Published Sections
                    </p>
                    <p className="text-base font-extrabold text-[#111C4E] mt-0.5">
                      {analysisMetrics.publishedSections} / {analysisMetrics.totalSections}
                    </p>
                    <p className="text-[10.5px] text-emerald-600 font-semibold">
                      {records.length} library record(s) synced
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                    <p className="text-[10.5px] font-bold text-slate-500 uppercase">
                      Total Live Questions
                    </p>
                    <p className="text-base font-extrabold text-[#111C4E] mt-0.5">
                      {analysisMetrics.totalQuestions.toLocaleString('en-US')}
                    </p>
                    <p className="text-[10.5px] text-blue-600 font-semibold">
                      Across {analysisMetrics.totalSections} test section(s)
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                    <p className="text-[10.5px] font-bold text-slate-500 uppercase">
                      Average Question Weight
                    </p>
                    <p className="text-base font-extrabold text-[#111C4E] mt-0.5">
                      {analysisMetrics.avgWeight}x
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      Easy {analysisMetrics.easyCount} • Medium {analysisMetrics.mediumCount} • Hard {analysisMetrics.hardCount}
                    </p>
                  </div>
                </div>

                {examSections.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    No exam sections published yet. Open <strong>Manage Questions &amp; Settings</strong> to create one.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                    {examSections.map((sec) => (
                      <div
                        key={sec.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{sec.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Program: {sec.programCode || 'General'} &bull; {(sec.questions || []).length} question(s)
                          </p>
                        </div>
                        <Badge
                          tone={
                            String(sec.status || '').toLowerCase() === 'published' ? 'green' : 'amber'
                          }
                        >
                          {sec.status || 'Draft'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                <FilterBar
              search={{
                value: table.search,
                onChange: table.setSearch,
                placeholder: 'Search assessment by title, keyword, skill, or tag...',
              }}
              filters={[
                {
                  id: 'program',
                  label: 'Program',
                  value: programFilter,
                  options: [
                    { value: 'All', label: 'All Programs' },
                    ...programNames.map((name) => ({ value: name, label: name })),
                  ],
                  onChange: (v) => {
                    setProgramFilter(v);
                    table.resetPage();
                  },
                },
                {
                  id: 'type',
                  label: 'Assessment Type',
                  value: typeFilter,
                  options: [
                    { value: 'All', label: 'All Types' },
                    { value: 'Test Package', label: 'Test Package' },
                    { value: 'Question Bank', label: 'Question Bank' },
                    { value: 'Quiz', label: 'Quiz' },
                    { value: 'Rubric', label: 'Rubric' },
                  ],
                  onChange: (v) => {
                    setTypeFilter(v);
                    table.resetPage();
                  },
                },
                {
                  id: 'difficulty',
                  label: 'Difficulty Level',
                  value: difficultyFilter,
                  options: [
                    { value: 'All', label: 'All Levels' },
                    { value: 'Beginner', label: 'Beginner' },
                    { value: 'Intermediate', label: 'Intermediate' },
                    { value: 'Advanced', label: 'Advanced' },
                  ],
                  onChange: (v) => {
                    setDifficultyFilter(v);
                    table.resetPage();
                  },
                },
                {
                  id: 'status',
                  label: 'Status',
                  value: statusFilter,
                  options: [
                    { value: 'All', label: 'All Status' },
                    { value: 'Published', label: 'Published' },
                    { value: 'Draft', label: 'Draft' },
                    { value: 'Archived', label: 'Archived' },
                  ],
                  onChange: (v) => {
                    setStatusFilter(v);
                    table.resetPage();
                  },
                },
              ]}
              activeFilterCount={activeFilterCount}
              onClear={() => {
                setProgramFilter('All');
                setTypeFilter('All');
                setDifficultyFilter('All');
                setStatusFilter('All');
                setSelectedSkills(new Set());
                table.resetPage();
              }}
            />

            <DataTable
              caption="Assessment library items"
              rows={table.visibleRows}
              getRowId={(r) => r.id}
              getRowLabel={(r) => r.title}
              selection={table.selection}
              activeRowId={selectedId ?? undefined}
              onRowClick={(r) => setSelectedId(r.id)}
              onResetFilters={() => {
                table.setSearch('');
                setActiveTab('all');
                setProgramFilter('All');
                setTypeFilter('All');
                setDifficultyFilter('All');
                setStatusFilter('All');
                setSelectedSkills(new Set());
                table.resetPage();
              }}
              bulkActions={[
                {
                  label: 'ACC & Publikasikan Terpilih (Acak/Urut)',
                  icon: <ClipboardCheck className="w-3.5 h-3.5" />,
                  onClick: (ids) => {
                    const selectedList = records.filter((r) => ids.includes(r.id));
                    setAccModalRecords(selectedList);
                    setIsAccModalOpen(true);
                  },
                },
              ]}
              columns={[
                {
                  key: 'title',
                  header: 'Title',
                  render: (r) => (
                    <div className="flex items-center gap-2.5 min-w-[165px] max-w-[210px]">
                      {rowIcon(r)}
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 leading-tight line-clamp-2">{r.title}</p>
                        <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-1">
                          {r.description}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'type',
                  header: 'Type',
                  render: (r) => <Badge tone={r.typeTone}>{r.type}</Badge>,
                },
                {
                  key: 'skill',
                  header: 'Skill Focus',
                  render: (r) => (
                    <div className="flex flex-col items-start gap-1">
                      {(r.skills || []).map((s) => (
                        <Badge key={s.label} tone={s.tone}>
                          {s.label}
                        </Badge>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'program',
                  header: 'Program',
                  render: (r) => <span className="text-slate-700 font-medium">{r.program}</span>,
                },
                {
                  key: 'items',
                  header: 'Items',
                  align: 'center',
                  render: (r) => (
                    <span className="font-semibold text-slate-700">
                      {r.itemsCount !== null ? r.itemsCount : '-'}
                    </span>
                  ),
                },
                {
                  key: 'difficulty',
                  header: 'Difficulty',
                  align: 'center',
                  render: (r) =>
                    r.difficulty && r.difficultyTone ? (
                      <Badge tone={r.difficultyTone}>{r.difficulty}</Badge>
                    ) : (
                      <span className="text-slate-400">-</span>
                    ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  align: 'center',
                  render: (r) => (
                    <Badge
                      tone={
                        r.status === 'Published' ? 'green' : r.status === 'Draft' ? 'amber' : 'red'
                      }
                    >
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  key: 'delivery',
                  header: 'Urutan Soal',
                  align: 'center',
                  render: (r) => (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAccModalRecords([r]);
                        setIsAccModalOpen(true);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold cursor-pointer transition-colors shadow-2xs ${
                        r.shuffleQuestions !== false
                          ? 'bg-purple-100 text-purple-800 hover:bg-purple-200 border border-purple-200'
                          : 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200 border border-indigo-200'
                      }`}
                      title="Klik untuk mengubah setting urutan acak / urut"
                    >
                      {r.shuffleQuestions !== false ? (
                        <>
                          <Shuffle className="w-3 h-3 text-purple-600" />
                          <span>Acak</span>
                        </>
                      ) : (
                        <>
                          <ListOrdered className="w-3 h-3 text-indigo-600" />
                          <span>Urut</span>
                        </>
                      )}
                    </button>
                  ),
                },
                {
                  key: 'updated',
                  header: 'Last Updated',
                  render: (r) => (
                    <div className="leading-tight text-slate-600">
                      <p>{r.lastUpdatedDate}</p>
                      <p className="text-[10.5px] text-slate-400">{r.lastUpdatedAuthor}</p>
                    </div>
                  ),
                },
              ]}
              rowActions={(r) => [
                {
                  label: 'Preview Items',
                  onClick: () => {
                    setSelectedId(r.id);
                    setPreviewRecord(r);
                  },
                },
                {
                  label: 'Edit Assessment',
                  onClick: () => setEditingRecord({ ...r }),
                },
                {
                  label: 'Questions & Quiz Settings',
                  onClick: () => setIsBuilderModalOpen(true),
                },
                {
                  label: r.status === 'Published' ? 'Setting Acak / Urut Soal' : 'ACC & Publikasikan Soal',
                  onClick: () => {
                    setAccModalRecords([r]);
                    setIsAccModalOpen(true);
                  },
                },
                ...(r.status === 'Published'
                  ? [
                      {
                        label: 'Arsipkan Soal',
                        danger: true,
                        onClick: () => {
                          setRecords((prev) =>
                            prev.map((a) => (a.id === r.id ? { ...a, status: 'Archived' } : a)),
                          );
                          notify(`${r.title} diarsipkan.`, 'info');
                        },
                      },
                    ]
                  : []),
              ]}
            />

            <Pagination
              from={table.from}
              to={table.to}
              total={table.total}
              noun="assessment items"
              page={table.page}
              pageCount={table.pageCount}
              onPageChange={table.setPage}
              pageSize={table.pageSize}
              pageSizeOptions={[8, 10, 20]}
              onPageSizeChange={table.setPageSize}
            />
              </>
            )}
          </>
        )}
      </Panel>

      {/* Full Preview Modal */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewRecord(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3 min-w-0">
                {rowIcon(previewRecord)}
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-[#111C4E] leading-tight">
                    {previewRecord.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{previewRecord.program}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={previewRecord.typeTone}>{previewRecord.type}</Badge>
                {previewRecord.difficulty && previewRecord.difficultyTone && (
                  <Badge tone={previewRecord.difficultyTone}>{previewRecord.difficulty}</Badge>
                )}
                <Badge
                  tone={
                    previewRecord.status === 'Published'
                      ? 'green'
                      : previewRecord.status === 'Draft'
                        ? 'amber'
                        : 'red'
                  }
                >
                  {previewRecord.status}
                </Badge>
                {(previewRecord.skills || []).map((s) => (
                  <Badge key={s.label} tone={s.tone}>
                    {s.label}
                  </Badge>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10.5px] font-bold text-slate-400 uppercase">Total Questions</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                    {previewRecord.itemsCount ?? '-'} Items
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10.5px] font-bold text-slate-400 uppercase">Last Updated</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                    {previewRecord.lastUpdatedDate}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10.5px] font-bold text-slate-400 uppercase">Author</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5 truncate">
                    {previewRecord.lastUpdatedAuthor}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Description</p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {previewRecord.description || 'No additional description.'}
                </p>
              </div>

              {(() => {
                const liveQuestions = getMatchedQuestions(previewRecord);
                const firstQ = liveQuestions[0];
                const opts = Array.isArray(firstQ?.options) ? firstQ.options : [];
                return (
                  <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#111C4E]">
                        Live Question Preview ({liveQuestions.length} synced)
                      </span>
                      <span className="text-[10.5px] font-semibold text-indigo-600">
                        From Exam Sections
                      </span>
                    </div>
                    {firstQ ? (
                      <>
                        {firstQ.passage && (
                          <p className="text-xs text-slate-600 leading-relaxed">{firstQ.passage}</p>
                        )}
                        <p className="text-xs font-bold text-slate-800">{firstQ.prompt}</p>
                        {opts.length > 0 && (
                          <div className="space-y-1.5">
                            {opts.map((optText, idx) => {
                              const optKey = `modal-${firstQ.id || 'q'}-${idx}`;
                              const active = selectedOption === optKey;
                              return (
                                <label
                                  key={optKey}
                                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name="modal-preview-option"
                                    checked={active}
                                    onChange={() => setSelectedOption(optKey)}
                                    className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer"
                                  />
                                  <span>{optText}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-slate-500">
                        No live questions synced for this assessment yet. Click{' '}
                        <strong>Manage Questions &amp; Quiz Settings</strong> below to author
                        questions.
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = previewRecord;
                  setPreviewRecord(null);
                  setEditingRecord({ ...target });
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Edit Metadata
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRecord(null);
                    setIsBuilderModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Manage Questions &amp; Quiz Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewRecord(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Assessment Modal */}
      {editingRecord && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingRecord(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-[#111C4E]">Edit Assessment</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Changes are saved directly to the MySQL database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close edit modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              className="p-5 space-y-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingRecord.title.trim()) return;
                const diffTone =
                  editingRecord.difficulty === 'Beginner'
                    ? 'green'
                    : editingRecord.difficulty === 'Advanced'
                      ? 'red'
                      : 'blue';
                setRecords((prev) =>
                  prev.map((a) =>
                    a.id === editingRecord.id
                      ? {
                          ...editingRecord,
                          title: editingRecord.title.trim(),
                          description: editingRecord.description.trim(),
                          difficultyTone: editingRecord.difficulty ? diffTone : undefined,
                          lastUpdatedDate: 'Just now',
                        }
                      : a,
                  ),
                );
                notify(`Assessment "${editingRecord.title.trim()}" updated successfully.`, 'success');
                setEditingRecord(null);
              }}
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Assessment Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={editingRecord.title}
                  onChange={(e) =>
                    setEditingRecord((prev) => (prev ? { ...prev, title: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={editingRecord.description}
                  onChange={(e) =>
                    setEditingRecord((prev) =>
                      prev ? { ...prev, description: e.target.value } : null,
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Program
                  </label>
                  <select
                    value={editingRecord.program}
                    onChange={(e) =>
                      setEditingRecord((prev) =>
                        prev ? { ...prev, program: e.target.value } : null,
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {Array.from(new Set([editingRecord.program, ...programNames])).map((prog) => (
                      <option key={prog} value={prog}>
                        {prog}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Question Count (Items)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingRecord.itemsCount ?? 0}
                    onChange={(e) =>
                      setEditingRecord((prev) =>
                        prev ? { ...prev, itemsCount: Number(e.target.value) || 0 } : null,
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={editingRecord.difficulty ?? 'Intermediate'}
                    onChange={(e) =>
                      setEditingRecord((prev) =>
                        prev
                          ? { ...prev, difficulty: e.target.value as DifficultyLevel }
                          : null,
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editingRecord.status}
                    onChange={(e) =>
                      setEditingRecord((prev) =>
                        prev
                          ? {
                              ...prev,
                              status: e.target.value as AssessmentRecord['status'],
                            }
                          : null,
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecord(null);
                    setIsBuilderModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Edit Questions &amp; Quiz Settings</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingRecord(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Manage Assessment Categories"
        subtitle="Changes sync dynamically to Admin Assessment & Student Calendar."
        items={catalogCategories.assessmentCategories}
        onSave={(nextAssCats) => {
          setCatalogCategories((prev) => ({
            ...prev,
            assessmentCategories: nextAssCats,
          }));
          notify('Assessment categories saved to MySQL.', 'success');
        }}
      />

      <QuestionSectionBuilderModal
        isOpen={isBuilderModalOpen}
        onClose={() => setIsBuilderModalOpen(false)}
        onNotify={notify}
      />

      <AccAssessmentModal
        isOpen={isAccModalOpen}
        records={accModalRecords}
        onClose={() => {
          setIsAccModalOpen(false);
          setAccModalRecords([]);
        }}
        onConfirm={handleConfirmAcc}
      />

      <RubricManagerModal
        isOpen={isRubricModalOpen}
        onClose={() => setIsRubricModalOpen(false)}
        onNotify={notify}
      />
    </SuperadminPage>
  );
};

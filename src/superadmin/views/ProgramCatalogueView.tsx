import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CircleCheck,
  Clock,
  Download,
  FileText,
  Landmark,
  Plus,
  Users,
  LayoutGrid,
  List,
  Edit3,
  Trash2,
  GraduationCap,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import {
  CatalogueProgram,
  ContentRecord,
  ProgramStatus,
} from '../models/superadminModel';
import {
  Badge,
  CategoryList,
  DataTable,
  FilterBar,
  KpiGrid,
  PageHero,
  Pagination,
  Panel,
  QuickActionList,
  SuperadminPage,
  TabBar,
  Tone,
  useToast,
} from './ui';
import { AssignProgramModal, deriveProgramCode } from './AssignProgramModal';
import { ProgramManagerModal } from './ProgramManagerModal';
import { ProgramCourseDetailModal } from './ProgramCourseDetailModal';

type ProgramTab = 'all' | ProgramStatus;

const statusTone: Record<ProgramStatus, Tone> = {
  Active: 'green',
  Draft: 'amber',
  Archived: 'slate',
};

function formatCurrencyAmount(amount: number, currency = 'IDR'): string {
  if (amount <= 0) return 'Free';
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US')}`;
  }
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

const getTierTheme = (title: string) => {
  const upper = title.toUpperCase();
  if (upper.includes('SHINE')) {
    return {
      border: 'border-emerald-200 hover:border-emerald-400',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      accentBar: 'from-emerald-400 to-teal-500',
      tag: 'SHINE TRACK',
    };
  }
  if (upper.includes('GLORY')) {
    return {
      border: 'border-blue-200 hover:border-blue-400',
      badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
      accentBar: 'from-blue-400 to-indigo-500',
      tag: 'GLORY TRACK',
    };
  }
  if (upper.includes('TRIUMPH')) {
    return {
      border: 'border-purple-200 hover:border-purple-400',
      badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
      accentBar: 'from-purple-400 to-fuchsia-500',
      tag: 'TRIUMPH TRACK',
    };
  }
  if (upper.includes('EXCLUSIVE')) {
    return {
      border: 'border-amber-200 hover:border-amber-400',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      accentBar: 'from-amber-400 to-orange-500',
      tag: 'EXCLUSIVE TRACK',
    };
  }
  return {
    border: 'border-slate-200 hover:border-slate-300',
    badgeBg: 'bg-slate-50 text-slate-700 border-slate-200',
    accentBar: 'from-slate-400 to-slate-500',
    tag: 'PROGRAM TRACK',
  };
};

export const ProgramCatalogueView: React.FC = () => {
  const notify = useToast();
  const { programs, setPrograms, setContentRecords } = useSuperadminStore();
  const [activeTab, setActiveTab] = useState<ProgramTab>('all');
  const [typeFilter, setTypeFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignDefaultCode, setAssignDefaultCode] = useState<string | undefined>(undefined);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [programModalMode, setProgramModalMode] = useState<'create' | 'edit'>('create');
  const [selectedProgram, setSelectedProgram] = useState<CatalogueProgram | null>(null);
  const [deleteConfirmProgram, setDeleteConfirmProgram] = useState<CatalogueProgram | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [inspectProgram, setInspectProgram] = useState<CatalogueProgram | null>(null);

  useEffect(() => {
    if (!deleteConfirmProgram) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteConfirmProgram(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteConfirmProgram]);

  const kpiCounts = useMemo(() => {
    const total = programs.length;
    const active = programs.filter((p) => p.status === 'Active').length;
    const draft = programs.filter((p) => p.status === 'Draft').length;
    const archived = programs.filter((p) => p.status === 'Archived').length;
    const pct = (n: number) => (total > 0 ? `${Math.round((n / total) * 100)}%` : '0%');
    return {
      total,
      active,
      draft,
      archived,
      activePct: pct(active),
      draftPct: pct(draft),
      archivedPct: pct(archived),
    };
  }, [programs]);

  const liveProgramCategories = useMemo(() => {
    const toneByType: Record<string, Tone> = {
      SHINE: 'green',
      GLORY: 'blue',
      TRIUMPH: 'purple',
      EXCLUSIVE: 'red',
    };
    const counts = new Map<string, number>();
    for (const key of Object.keys(toneByType)) counts.set(key, 0);
    for (const p of programs) {
      const t = String(p.type || 'SHINE').trim();
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      tone: toneByType[label] || ('slate' as Tone),
    }));
  }, [programs]);

  const typeFilterOptions = useMemo(() => {
    const set = new Set<string>([
      'SHINE',
      'GLORY',
      'TRIUMPH',
      'EXCLUSIVE',
    ]);
    for (const p of programs) {
      if (p.type) set.add(p.type);
    }
    return [
      { value: 'All', label: 'All Types' },
      ...Array.from(set).map((v) => ({ value: v, label: v })),
    ];
  }, [programs]);

  const levelFilterOptions = useMemo(() => {
    const set = new Set<string>([
      'Beginner - Intermediate',
      'Intermediate',
      'Intermediate - Advanced',
      'Beginner - Advanced',
      'Advanced',
      'All Levels',
    ]);
    for (const p of programs) {
      if (p.level) set.add(p.level);
    }
    return [
      { value: 'All', label: 'All Levels' },
      ...Array.from(set).map((v) => ({ value: v, label: v })),
    ];
  }, [programs]);

  const featuredProgram = useMemo(
    () => programs.find((p) => p.status === 'Active') ?? programs[0] ?? null,
    [programs]
  );

  const table = useTableControls({
    rows: programs,
    getRowId: (r) => r.id,
    initialPageSize: 10,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.status !== activeTab) return false;
      if (typeFilter !== 'All' && row.type !== typeFilter) return false;
      if (levelFilter !== 'All' && row.level !== levelFilter) return false;
      if (!q) return true;
      return (
        String(row.title || '').toLowerCase().includes(q) ||
        String(row.description || '').toLowerCase().includes(q) ||
        String(row.type || '').toLowerCase().includes(q)
      );
    },
  });

  const activeFilterCount =
    (typeFilter !== 'All' ? 1 : 0) + (levelFilter !== 'All' ? 1 : 0);

  const exportFullCsv = () => {
    downloadCsv(
      'elingway-programs-catalogue.csv',
      [
        'Title',
        'Type',
        'Level',
        'Status',
        'Currency',
        'Price',
        'Discount Price',
        'Billing Cycle',
        'Enrolled',
        'Institutions',
      ],
      programs.map((item) => [
        item.title,
        item.type,
        item.level,
        item.status,
        item.currency || 'IDR',
        String(item.price ?? 0),
        item.discountPrice !== null && item.discountPrice !== undefined
          ? String(item.discountPrice)
          : '',
        item.billingCycle || 'Per Program',
        String(item.enrolled ?? 0),
        String(item.institutions ?? 0),
      ])
    );
    notify(`Downloaded ${programs.length} program row(s) with pricing & enrollment.`, 'success');
  };

  return (
    <SuperadminPage
      aside={
        <>
          {/* Program Categories */}
          <Panel
            title="Program Categories"
            subtitle="Click a category to filter the catalogue."
            action={
              typeFilter !== 'All'
                ? {
                    label: 'Clear',
                    withArrow: false,
                    onClick: () => {
                      setTypeFilter('All');
                      table.resetPage();
                    },
                  }
                : undefined
            }
          >
            <CategoryList
              items={liveProgramCategories}
              activeLabel={typeFilter === 'All' ? null : typeFilter}
              onSelect={(label) => {
                setTypeFilter((prev) => (prev === label ? 'All' : label));
                table.resetPage();
              }}
            />
          </Panel>

          {/* Featured Program */}
          <Panel
            title="Featured Program"
            action={
              featuredProgram
                ? {
                    label: 'Edit',
                    withArrow: false,
                    onClick: () => {
                      setSelectedProgram(featuredProgram);
                      setProgramModalMode('edit');
                      setIsProgramModalOpen(true);
                    },
                  }
                : undefined
            }
          >
            {featuredProgram ? (
              <>
                <div className="rounded-xl overflow-hidden border border-slate-100">
                  <img
                    src={featuredProgram.thumbnail || '/image/superadmin/prog-featured-banner.png'}
                    alt={featuredProgram.title}
                    className="w-full h-28 object-cover"
                  />
                </div>
                <p className="text-[11px] font-bold text-slate-800 mt-2.5">
                  {featuredProgram.title}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed mt-1">
                  {featuredProgram.description}
                </p>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-100 flex items-center gap-1.5 min-w-0">
                    <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#111C4E] leading-none">
                        {Number(featuredProgram.enrolled || 0).toLocaleString('en-US')}
                      </p>
                      <p className="text-[9.5px] text-slate-500 mt-0.5 truncate">Enrolled</p>
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-100 flex items-center gap-1.5 min-w-0">
                    <Landmark className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#111C4E] leading-none">
                        {Number(featuredProgram.institutions || 0).toLocaleString('en-US')}
                      </p>
                      <p className="text-[9.5px] text-slate-500 mt-0.5 truncate">Institutions</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[11px] text-slate-500">No programs available yet.</p>
            )}
          </Panel>

          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <QuickActionList
              actions={[
                {
                  label: 'Assign Program to Student',
                  icon: <Users />,
                  tone: 'green',
                  onClick: () => {
                    setAssignDefaultCode(undefined);
                    setIsAssignModalOpen(true);
                  },
                },
                {
                  label: 'Add New Program',
                  icon: <Plus />,
                  tone: 'blue',
                  onClick: () => {
                    setSelectedProgram(null);
                    setProgramModalMode('create');
                    setIsProgramModalOpen(true);
                  },
                },
                {
                  label: 'Export Full Catalogue CSV',
                  icon: <Download />,
                  tone: 'amber',
                  onClick: exportFullCsv,
                },
              ]}
            />
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<BookOpen />}
        iconTone="purple"
        title="Program Catalogue"
        description="Manage all learning programs available on Elingway, including program information, settings, content, and availability across institutions."
        image="/image/superadmin/hero-programs.png"
        imageAlt="Diverse Programs for Real Language Growth"
      />

      {/* 4 KPI Cards (100% live computed counts & shares) */}
      <KpiGrid
        items={[
          {
            label: 'Total Programs',
            value: String(kpiCounts.total),
            icon: <BookOpen />,
            tone: 'blue',
            trend: {
              direction: 'up',
              value: `${kpiCounts.active} live`,
              text: 'in catalogue',
              tone: 'green',
            },
          },
          {
            label: 'Active Programs',
            value: String(kpiCounts.active),
            icon: <CircleCheck />,
            tone: 'green',
            trend: {
              direction: 'up',
              value: kpiCounts.activePct,
              text: 'of total',
              tone: 'green',
            },
          },
          {
            label: 'Draft Programs',
            value: String(kpiCounts.draft),
            icon: <Clock />,
            tone: 'amber',
            trend: {
              direction: 'up',
              value: kpiCounts.draftPct,
              text: 'of total',
              tone: 'amber',
            },
          },
          {
            label: 'Archived Programs',
            value: String(kpiCounts.archived),
            icon: <Archive />,
            tone: 'red',
            trend: {
              direction: 'up',
              value: kpiCounts.archivedPct,
              text: 'of total',
              tone: 'slate',
            },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabBar
            ariaLabel="Filter programs by status"
            tabs={[
              { key: 'all', label: `All Programs (${kpiCounts.total})`, icon: <BookOpen /> },
              { key: 'Active', label: `Active (${kpiCounts.active})`, icon: <CircleCheck /> },
              { key: 'Draft', label: `Draft (${kpiCounts.draft})`, icon: <FileText /> },
              { key: 'Archived', label: `Archived (${kpiCounts.archived})`, icon: <Archive /> },
            ]}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              table.resetPage();
            }}
          />
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* View Switcher Toggle */}
            <div className="flex items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200/60">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-800 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-800 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Table View"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedProgram(null);
                setProgramModalMode('create');
                setIsProgramModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Program</span>
            </button>
          </div>
        </div>

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search programs by name, category, or description…',
          }}
          filters={[
            {
              id: 'type',
              label: 'Program Type',
              value: typeFilter,
              options: typeFilterOptions,
              onChange: (v) => {
                setTypeFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'level',
              label: 'Level',
              value: levelFilter,
              options: levelFilterOptions,
              onChange: (v) => {
                setLevelFilter(v);
                table.resetPage();
              },
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setTypeFilter('All');
            setLevelFilter('All');
            table.resetPage();
          }}
        />

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-1">
            {table.visibleRows.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">No programs match your filter</p>
                <p className="text-[11px] text-slate-400">
                  Try clearing your search query or status filter.
                </p>
              </div>
            ) : (
              table.visibleRows.map((r) => {
                const theme = getTierTheme(r.title);
                return (
                  <div
                    key={r.id}
                    className={`bg-white border rounded-2xl shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group cursor-pointer ${theme.border}`}
                    onClick={() => setInspectProgram(r)}
                  >
                    <div>
                      {/* Top Gradient Banner */}
                      <div className={`h-2 w-full bg-gradient-to-r ${theme.accentBar}`} />

                      <div className="p-4 space-y-3">
                        {/* Upper Badges */}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${theme.badgeBg}`}
                          >
                            {theme.tag}
                          </span>
                          <Badge tone={statusTone[r.status]}>{r.status}</Badge>
                        </div>

                        {/* Title & Level */}
                        <div>
                          <h3 className="text-base font-extrabold text-slate-800 group-hover:text-purple-600 transition-colors">
                            {r.title}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                            <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{r.level}</span>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 min-h-[32px]">
                          {r.description}
                        </p>

                        {/* Price Pill */}
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xs font-black text-emerald-700">
                              {r.discountPrice !== null &&
                              r.discountPrice !== undefined &&
                              r.discountPrice < Number(r.price || 0)
                                ? formatCurrencyAmount(r.discountPrice, r.currency)
                                : formatCurrencyAmount(Number(r.price || 0), r.currency)}
                            </span>
                            {r.discountPrice !== null &&
                              r.discountPrice !== undefined &&
                              r.discountPrice < Number(r.price || 0) && (
                                <span className="text-[10px] text-slate-400 line-through">
                                  {formatCurrencyAmount(Number(r.price || 0), r.currency)}
                                </span>
                              )}
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-600">
                            {r.billingCycle || 'Per Program'}
                          </span>
                        </div>

                        {/* Metrics Pills */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-800 leading-none">
                                {Number(r.enrolled || 0).toLocaleString('en-US')}
                              </p>
                              <p className="text-[9.5px] text-slate-400 mt-0.5 truncate">Students</p>
                            </div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                            <Landmark className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-800 leading-none">
                                {r.institutions}
                              </p>
                              <p className="text-[9.5px] text-slate-400 mt-0.5 truncate">Campuses</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div
                      className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setInspectProgram(r)}
                        className="px-2.5 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Syllabus</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProgram(r);
                            setProgramModalMode('edit');
                            setIsProgramModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-white rounded-lg transition-all cursor-pointer border border-transparent hover:border-slate-200"
                          title="Edit Program"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmProgram(r)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Delete Program"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <DataTable
            caption="Learning programs catalogue"
            rows={table.visibleRows}
            getRowId={(r) => r.id}
            getRowLabel={(r) => r.title}
            selection={table.selection}
            onResetFilters={() => {
              table.setSearch('');
              setActiveTab('all');
              setTypeFilter('All');
              setLevelFilter('All');
              table.resetPage();
            }}
            bulkActions={[
              {
                label: 'Activate Selected',
                icon: <CircleCheck className="w-3.5 h-3.5" />,
                onClick: (ids) => {
                  const idSet = new Set(ids);
                  setPrograms((prev) =>
                    prev.map((p) => (idSet.has(p.id) ? { ...p, status: 'Active' } : p)),
                  );
                  table.selection.onClear?.();
                  notify(`Activated ${ids.length} selected program(s).`, 'success');
                },
              },
              {
                label: 'Archive Selected',
                icon: <Archive className="w-3.5 h-3.5" />,
                danger: true,
                onClick: (ids) => {
                  const idSet = new Set(ids);
                  setPrograms((prev) =>
                    prev.map((p) => (idSet.has(p.id) ? { ...p, status: 'Archived' } : p)),
                  );
                  table.selection.onClear?.();
                  notify(`Archived ${ids.length} selected program(s).`, 'success');
                },
              },
            ]}
            columns={[
              {
                key: 'program',
                header: 'Program',
                render: (r) => (
                  <div className="flex items-center gap-3 min-w-[230px]">
                    <img
                      src={r.thumbnail}
                      alt=""
                      aria-hidden
                      className="w-12 h-8 rounded-lg object-cover border border-slate-200/70 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 leading-tight">{r.title}</p>
                      <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-2 max-w-[230px]">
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
                key: 'level',
                header: 'Level',
                render: (r) => <Badge tone={r.levelTone}>{r.level}</Badge>,
              },
              {
                key: 'institutions',
                header: 'Institutions',
                align: 'center',
                render: (r) => <span className="font-semibold text-slate-700">{r.institutions}</span>,
              },
              {
                key: 'enrolled',
                header: 'Enrolled',
                align: 'center',
                render: (r) => (
                  <span className="font-semibold text-slate-700">
                    {Number(r.enrolled || 0).toLocaleString('en-US')}
                  </span>
                ),
              },
              {
                key: 'price',
                header: 'Price',
                align: 'right',
                render: (r) => {
                  const hasDiscount =
                    r.discountPrice !== null &&
                    r.discountPrice !== undefined &&
                    r.discountPrice < Number(r.price || 0);
                  return (
                    <div className="leading-tight text-right">
                      <p className="font-bold text-emerald-700 text-xs">
                        {hasDiscount
                          ? formatCurrencyAmount(r.discountPrice!, r.currency)
                          : formatCurrencyAmount(Number(r.price || 0), r.currency)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {hasDiscount ? (
                          <span className="line-through mr-1">
                            {formatCurrencyAmount(Number(r.price || 0), r.currency)}
                          </span>
                        ) : null}
                        {r.billingCycle || 'Per Program'}
                      </p>
                    </div>
                  );
                },
              },
              {
                key: 'status',
                header: 'Status',
                align: 'center',
                render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge>,
              },
              {
                key: 'updated',
                header: 'Last Updated',
                render: (r) => (
                  <div className="leading-tight text-slate-600">
                    <p>{r.lastUpdatedDate}</p>
                    <p className="text-[10.5px] text-slate-400">{r.lastUpdatedTime}</p>
                  </div>
                ),
              },
            ]}
            rowActions={(r) => [
              {
                label: 'View Syllabus & Courses',
                onClick: () => setInspectProgram(r),
              },
              {
                label: 'Edit Program',
                onClick: () => {
                  setSelectedProgram(r);
                  setProgramModalMode('edit');
                  setIsProgramModalOpen(true);
                },
              },
              {
                label: r.status === 'Archived' ? 'Restore to Active' : 'Archive Program',
                onClick: () => {
                  const nextStatus: ProgramStatus = r.status === 'Archived' ? 'Active' : 'Archived';
                  setPrograms((prev) =>
                    prev.map((p) => (p.id === r.id ? { ...p, status: nextStatus } : p)),
                  );
                  notify(`${r.title} marked as ${nextStatus}.`, 'success');
                },
              },
              {
                label: 'Delete Program',
                danger: true,
                onClick: () => setDeleteConfirmProgram(r),
              },
            ]}
          />
        )}

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="programs"
          page={table.page}
          pageCount={table.pageCount}
          onPageChange={table.setPage}
          pageSize={table.pageSize}
          pageSizeOptions={[8, 10, 20]}
          onPageSizeChange={table.setPageSize}
        />
      </Panel>

      <AssignProgramModal
        isOpen={isAssignModalOpen}
        defaultProgramCode={assignDefaultCode}
        onClose={() => {
          setIsAssignModalOpen(false);
          setAssignDefaultCode(undefined);
        }}
        onNotify={notify}
      />

      <ProgramCourseDetailModal
        program={inspectProgram}
        isOpen={Boolean(inspectProgram)}
        onClose={() => setInspectProgram(null)}
        onEdit={(p) => {
          setSelectedProgram(p);
          setProgramModalMode('edit');
          setIsProgramModalOpen(true);
        }}
        onAssignStudents={(p) => {
          setInspectProgram(null);
          setAssignDefaultCode(deriveProgramCode(p.title));
          setIsAssignModalOpen(true);
        }}
      />

      <ProgramManagerModal
        isOpen={isProgramModalOpen}
        mode={programModalMode}
        program={selectedProgram}
        onClose={() => {
          setIsProgramModalOpen(false);
          setSelectedProgram(null);
        }}
        onSave={(data, updatedCourses) => {
          if (programModalMode === 'create') {
            const newProg: CatalogueProgram = {
              id: `prog-custom-${Date.now()}`,
              title: data.title,
              description: data.description,
              thumbnail: '/image/superadmin/prog-general-english.png',
              type: data.type,
              typeTone: data.typeTone,
              level: data.level,
              levelTone: data.levelTone,
              institutions: data.institutions,
              enrolled: data.enrolled,
              status: data.status,
              price: data.price,
              discountPrice: data.discountPrice,
              discountPercent: data.discountPercent,
              currency: data.currency,
              billingCycle: data.billingCycle,
              lastUpdatedDate: 'Just now',
              lastUpdatedTime: 'Live',
            };
            setPrograms((prev) => [newProg, ...prev]);

            if (updatedCourses && updatedCourses.length > 0) {
              const assessmentTypes = new Set([
                'Form-focused Task',
                'Quiz',
                'Individual Assignment',
                'Group Assignment',
                'Achievement Test',
              ]);
              const newRecords: ContentRecord[] = updatedCourses.map((c, i) => {
                const isAssessment = assessmentTypes.has(c.type || '');
                return {
                  id: c.id || `cnt-new-${Date.now()}-${i}`,
                  title: c.title,
                  description: `${data.title} syllabus course`,
                  type: (c.type as any) || 'Watch & Explore',
                  typeTone: isAssessment ? 'purple' : 'blue',
                  tabGroup: isAssessment ? 'Assessments' : 'Learning Materials',
                  program: data.title,
                  lastUpdatedDate: 'Just now',
                  lastUpdatedAuthor: 'Super Admin',
                  status: c.status || 'Published',
                  views: c.views || 0,
                  level: data.level,
                  duration: c.duration || '8 units',
                  fileSize: '-',
                };
              });
              setContentRecords((prev) => [...newRecords, ...prev]);
            }
            notify(`Program "${data.title}" added successfully.`, 'success');
          } else if (programModalMode === 'edit' && selectedProgram) {
            setPrograms((prev) =>
              prev.map((p) =>
                p.id === selectedProgram.id
                  ? {
                      ...p,
                      ...data,
                      lastUpdatedDate: 'Just now',
                      lastUpdatedTime: 'Live',
                    }
                  : p
              )
            );

            if (updatedCourses) {
              const assessmentTypes = new Set([
                'Form-focused Task',
                'Quiz',
                'Individual Assignment',
                'Group Assignment',
                'Achievement Test',
              ]);
              setContentRecords((prev) => {
                const other = prev.filter(
                  (c) =>
                    !c.program.toLowerCase().includes(selectedProgram.title.toLowerCase()) &&
                    !selectedProgram.title.toLowerCase().includes(c.program.toLowerCase())
                );
                const currentUpdated: ContentRecord[] = updatedCourses.map((c, i) => {
                  const isAssessment = assessmentTypes.has(c.type || '');
                  return {
                    id: c.id || `cnt-upd-${Date.now()}-${i}`,
                    title: c.title,
                    description: `${data.title} syllabus course`,
                    type: (c.type as any) || 'Watch & Explore',
                    typeTone: isAssessment ? 'purple' : 'blue',
                    tabGroup: isAssessment ? 'Assessments' : 'Learning Materials',
                    program: data.title,
                    lastUpdatedDate: 'Just now',
                    lastUpdatedAuthor: 'Super Admin',
                    status: c.status || 'Published',
                    views: c.views || 0,
                    level: data.level,
                    duration: c.duration || '8 units',
                    fileSize: '-',
                  };
                });
                return [...other, ...currentUpdated];
              });
            }
            notify(`Program "${data.title}" and its syllabus updated successfully.`, 'success');
          }
        }}
      />

      {deleteConfirmProgram && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteConfirmProgram(null);
          }}
          className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-program-title"
            className="animate-card-enter bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-rose-200"
          >
            <h3 id="delete-program-title" className="text-base font-bold text-slate-800">
              Delete Learning Program
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <span className="font-bold text-slate-900">{deleteConfirmProgram.title}</span>?
              This action will remove the program from the catalogue and database.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmProgram(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrograms((prev) => prev.filter((p) => p.id !== deleteConfirmProgram.id));
                  notify(`Program "${deleteConfirmProgram.title}" deleted successfully.`, 'success');
                  setDeleteConfirmProgram(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs cursor-pointer"
              >
                Delete Program
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperadminPage>
  );
};

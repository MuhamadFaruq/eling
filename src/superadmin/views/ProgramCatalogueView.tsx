import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CircleCheck,
  Clock,
  Download,
  FileText,
  Landmark,
  Plus,
  Star,
  Tag,
  Upload,
  Users,
} from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import {
  programCategories,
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
import { AssignProgramModal } from './AssignProgramModal';
import { ProgramManagerModal } from './ProgramManagerModal';
import { CatalogueProgram } from '../models/superadminModel';

type ProgramTab = 'all' | ProgramStatus;

const statusTone: Record<ProgramStatus, Tone> = {
  Active: 'green',
  Draft: 'amber',
  Archived: 'slate',
};

export const ProgramCatalogueView: React.FC = () => {
  const notify = useToast();
  const { programs, setPrograms } = useSuperadminStore();
  const [activeTab, setActiveTab] = useState<ProgramTab>('all');
  const [typeFilter, setTypeFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [programModalMode, setProgramModalMode] = useState<'create' | 'edit'>('create');
  const [selectedProgram, setSelectedProgram] = useState<CatalogueProgram | null>(null);
  const [deleteConfirmProgram, setDeleteConfirmProgram] = useState<CatalogueProgram | null>(null);

  const kpiCounts = useMemo(() => {
    return {
      total: programs.length,
      active: programs.filter((p) => p.status === 'Active').length,
      draft: programs.filter((p) => p.status === 'Draft').length,
      archived: programs.filter((p) => p.status === 'Archived').length,
    };
  }, [programs]);

  const table = useTableControls({
    rows: programs,
    getRowId: (r) => r.id,
    virtualTotal: programs.length,
    initialPageSize: 10,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.status !== activeTab) return false;
      if (typeFilter !== 'All' && row.type !== typeFilter) return false;
      if (levelFilter !== 'All' && row.level !== levelFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(row.title || '').toLowerCase().includes(q) ||
        String(row.description || '').toLowerCase().includes(q) ||
        String(row.type || '').toLowerCase().includes(q)
      );
    },
  });

  const activeFilterCount =
    (typeFilter !== 'All' ? 1 : 0) +
    (levelFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0);

  return (
    <SuperadminPage
      aside={
        <>
          {/* Program Categories */}
          <Panel
            title="Program Categories"
            subtitle="Manage categories for better organization."
            action={{
              label: 'Manage',
              withArrow: false,
              onClick: () => notify('Opening Program Category Manager...'),
            }}
          >
            <CategoryList
              items={programCategories}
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
            action={{
              label: 'Edit',
              withArrow: false,
              onClick: () => notify('Editing Featured Program...'),
            }}
          >
            <div className="rounded-xl overflow-hidden border border-slate-100">
              <img
                src="/image/superadmin/prog-featured-banner.png"
                alt="General English Program"
                className="w-full h-28 object-cover"
              />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-2.5">
              Comprehensive English learning for academic and professional needs, with standardized
              monitoring and personalized feedback.
            </p>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-100 flex items-center gap-1.5 min-w-0">
                <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111C4E] leading-none">1,248</p>
                  <p className="text-[9.5px] text-slate-500 mt-0.5 truncate">Enrolled</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-100 flex items-center gap-1.5 min-w-0">
                <Landmark className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111C4E] leading-none">12</p>
                  <p className="text-[9.5px] text-slate-500 mt-0.5 truncate">Institutions</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-100 flex items-center gap-1.5 min-w-0">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111C4E] leading-none">4.8</p>
                  <p className="text-[9.5px] text-slate-500 mt-0.5 truncate">Rating</p>
                </div>
              </div>
            </div>
          </Panel>

          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <QuickActionList
              actions={[
                {
                  label: 'Assign Program to Student',
                  icon: <Users />,
                  tone: 'green',
                  onClick: () => setIsAssignModalOpen(true),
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
                  label: 'Manage Categories',
                  icon: <Tag />,
                  tone: 'purple',
                  onClick: () => notify('Opening Program Categories...'),
                },
                {
                  label: 'Import Program Data',
                  icon: <Upload />,
                  tone: 'green',
                  onClick: () => notify('Select a CSV/JSON file to import programs.'),
                },
                {
                  label: 'Export Program List',
                  icon: <Download />,
                  tone: 'amber',
                  onClick: () => notify('Exporting 48 programs to CSV...', 'success'),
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

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Programs',
            value: String(kpiCounts.total),
            icon: <BookOpen />,
            tone: 'blue',
            trend: { direction: 'up', value: '+8', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Active Programs',
            value: String(kpiCounts.active),
            icon: <CircleCheck />,
            tone: 'green',
            trend: { direction: 'up', value: '75%', text: 'of total', tone: 'green' },
          },
          {
            label: 'Draft Programs',
            value: String(kpiCounts.draft),
            icon: <Clock />,
            tone: 'amber',
            trend: { direction: 'up', value: '13%', text: 'of total', tone: 'amber' },
          },
          {
            label: 'Archived Programs',
            value: String(kpiCounts.archived),
            icon: <Archive />,
            tone: 'red',
            trend: { direction: 'up', value: '12%', text: 'of total', tone: 'slate' },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabBar
            ariaLabel="Filter programs by status"
            tabs={[
              { key: 'all', label: 'All Programs', icon: <BookOpen /> },
              { key: 'Active', label: 'Active', icon: <CircleCheck /> },
              { key: 'Draft', label: 'Draft', icon: <FileText /> },
              { key: 'Archived', label: 'Archived', icon: <Archive /> },
            ]}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              table.resetPage();
            }}
          />
          <button
            type="button"
            onClick={() => {
              setSelectedProgram(null);
              setProgramModalMode('create');
              setIsProgramModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-all cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Program</span>
          </button>
        </div>

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search programs by name, category, or description...',
          }}
          filters={[
            {
              id: 'type',
              label: 'Program Type',
              value: typeFilter,
              options: [
                { value: 'All', label: 'All Types' },
                { value: 'Language Program', label: 'Language Program' },
                { value: 'Test Preparation', label: 'Test Preparation' },
                { value: 'Professional Development', label: 'Professional Development' },
                { value: 'Community Program', label: 'Community Program' },
              ],
              onChange: (v) => {
                setTypeFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'level',
              label: 'Level',
              value: levelFilter,
              options: [
                { value: 'All', label: 'All Levels' },
                { value: 'Beginner - Advanced', label: 'Beginner - Advanced' },
                { value: 'Intermediate - Advanced', label: 'Intermediate - Advanced' },
                { value: 'Beginner - Intermediate', label: 'Beginner - Intermediate' },
              ],
              onChange: (v) => {
                setLevelFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'status',
              label: 'Status',
              value: statusFilter,
              options: [
                { value: 'All', label: 'All Status' },
                { value: 'Active', label: 'Active' },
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
            setTypeFilter('All');
            setLevelFilter('All');
            setStatusFilter('All');
            table.resetPage();
          }}
        />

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
            setStatusFilter('All');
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
                notify(`Archived ${ids.length} selected program(s).`, 'info');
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
        onClose={() => setIsAssignModalOpen(false)}
        onNotify={notify}
      />

      <ProgramManagerModal
        isOpen={isProgramModalOpen}
        mode={programModalMode}
        program={selectedProgram}
        onClose={() => {
          setIsProgramModalOpen(false);
          setSelectedProgram(null);
        }}
        onSave={(data) => {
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
              lastUpdatedDate: 'Just now',
              lastUpdatedTime: 'Live',
            };
            setPrograms((prev) => [newProg, ...prev]);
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
            notify(`Program "${data.title}" updated successfully.`, 'success');
          }
        }}
      />

      {deleteConfirmProgram && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 animate-scale-in border border-slate-100">
            <h3 className="text-base font-bold text-slate-800">Delete Learning Program</h3>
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
                  notify(`Program "${deleteConfirmProgram.title}" deleted successfully.`, 'info');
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

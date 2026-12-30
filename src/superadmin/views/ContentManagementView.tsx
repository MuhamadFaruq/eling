import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CircleCheck,
  ClipboardCheck,
  Clock,
  CloudUpload,
  ExternalLink,
  FileText,
  Folder,
  Headphones,
  Mic,
  PlayCircle,
  Plus,
  Puzzle,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { uploadBinaryFile } from '../../lib/apiClient';
import { downloadCsv } from '../../lib/downloadCsv';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import {
  ContentItemType,
  ContentRecord,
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
  useToast,
} from './ui';
import { CategoryManagerModal } from './CategoryManagerModal';
import { TeacherProposalsPanel } from './TeacherProposalsPanel';
import { UnitContentManagerModal } from './UnitContentManagerModal';
import { LearnSpaceStudio } from '../../components/learnspace-editor/LearnSpaceStudio';
import { superadminApi } from '../services/superadminApi';

type ContentTab =
  | 'all'
  | 'Learning Materials'
  | 'Multimedia'
  | 'Assessments'
  | 'Supporting Resources'
  | 'Templates';

function typeIcon(type: ContentItemType) {
  switch (type) {
    case 'Video':
      return <Video />;
    case 'PDF':
    case 'Template':
    case 'Reading':
      return <FileText />;
    case 'Interactive':
      return <Puzzle />;
    case 'Audio':
      return <Mic />;
    case 'Quiz':
      return <ClipboardCheck />;
    case 'Resource':
      return <Folder />;
  }
}

export const ContentManagementView: React.FC = () => {
  const notify = useToast();
  const uploadRef = useRef<HTMLInputElement>(null);
  const [metaEdit, setMetaEdit] = useState<ContentRecord | null>(null);
  const {
    contentRecords: records,
    setContentRecords: setRecords,
    programs,
    catalogCategories,
    setCatalogCategories,
  } = useSuperadminStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isUnitContentModalOpen, setIsUnitContentModalOpen] = useState(false);
  const [courseContents, setCourseContents] = useState<any[]>([]);
  const [loadingCourseContents, setLoadingCourseContents] = useState(false);
  const [previewContentId, setPreviewContentId] = useState<string | null>(null);
  const [previewCategoryTab, setPreviewCategoryTab] = useState<
    'all' | 'watch_explore' | 'gamified' | 'smartbook'
  >('all');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [isDeletingContent, setIsDeletingContent] = useState(false);
  const [activeTab, setActiveTab] = useState<ContentTab>('all');
  const [workspaceMode, setWorkspaceMode] = useState<'studio' | 'repository'>('studio');

  const selectedCourse = useMemo(
    () => records.find((r) => r.id === selectedId) || null,
    [records, selectedId]
  );

  const selectedProgramCode = useMemo(() => {
    const prog = String(selectedCourse?.program || '').toUpperCase();
    if (prog.includes('GLORY')) return 'GLORY';
    if (prog.includes('TRIUMPH')) return 'TRIUMPH';
    if (prog.includes('EXCLUSIVE')) return 'EXCLUSIVE';
    if (prog.includes('SHINE')) return 'SHINE';
    return '';
  }, [selectedCourse]);

  useEffect(() => {
    if (!selectedCourse) {
      setCourseContents([]);
      setPreviewContentId(null);
      setPreviewCategoryTab('all');
      return;
    }
    setLoadingCourseContents(true);
    superadminApi
      .getLearningContents(
        selectedProgramCode ? { programCode: selectedProgramCode } : undefined
      )
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setCourseContents(res.data);
          setPreviewContentId(res.data[0]?.id ?? null);
        } else {
          setCourseContents([]);
        }
      })
      .catch(() => setCourseContents([]))
      .finally(() => setLoadingCourseContents(false));
  }, [selectedCourse, selectedProgramCode, isUnitContentModalOpen]);
  const [programFilter, setProgramFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (deleteTarget && !isDeletingContent) {
        setDeleteTarget(null);
      } else if (metaEdit) {
        setMetaEdit(null);
      } else if (selectedId) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, isDeletingContent, metaEdit, selectedId]);

  const handleConfirmDeleteContent = async () => {
    if (!deleteTarget) return;
    setIsDeletingContent(true);
    try {
      await superadminApi.deleteLearningContent(deleteTarget.id);
      setCourseContents((prev) => {
        const next = prev.filter((c) => c.id !== deleteTarget.id);
        setPreviewContentId((curr) => (curr === deleteTarget.id ? next[0]?.id ?? null : curr));
        return next;
      });
      notify(`Removed "${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
    } catch (err: unknown) {
      notify(
        err instanceof Error ? err.message : 'Failed to remove learning content.',
        'error',
      );
    } finally {
      setIsDeletingContent(false);
    }
  };

  const kpiCounts = useMemo(() => {
    const published = records.filter((c) => c.status === 'Published').length;
    const pendingApproval = records.filter((c) => c.status === 'Pending Approval').length;
    const drafts = records.filter((c) => c.status === 'Draft').length;
    const archived = records.filter((c) => c.status === 'Archived').length;
    const pct = (n: number) =>
      records.length === 0 ? '0%' : `${Math.round((n / records.length) * 100)}%`;
    return {
      total: records.length.toLocaleString('en-US'),
      published: published.toLocaleString('en-US'),
      pendingApprovalNum: pendingApproval,
      pendingApproval: pendingApproval.toLocaleString('en-US'),
      drafts: drafts.toLocaleString('en-US'),
      archived: archived.toLocaleString('en-US'),
      publishedPct: pct(published),
      draftsPct: pct(drafts),
      archivedPct: pct(archived),
    };
  }, [records]);

  const tabCounts = useMemo(() => {
    const counts: Record<ContentTab, number> = {
      all: records.length,
      'Learning Materials': 0,
      Multimedia: 0,
      Assessments: 0,
      'Supporting Resources': 0,
      Templates: 0,
    };
    for (const r of records) {
      if (r.tabGroup && r.tabGroup in counts) {
        counts[r.tabGroup as ContentTab] += 1;
      }
    }
    return counts;
  }, [records]);

  const liveCategoryItems = useMemo(
    () => [
      { label: 'Learning Materials', count: tabCounts['Learning Materials'], tone: 'blue' as const },
      { label: 'Multimedia', count: tabCounts.Multimedia, tone: 'purple' as const },
      { label: 'Assessments', count: tabCounts.Assessments, tone: 'amber' as const },
      { label: 'Supporting Resources', count: tabCounts['Supporting Resources'], tone: 'green' as const },
      { label: 'Templates', count: tabCounts.Templates, tone: 'slate' as const },
    ],
    [tabCounts],
  );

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

  const table = useTableControls({
    rows: records,
    getRowId: (r) => r.id,
    initialPageSize: 8,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.tabGroup !== activeTab) return false;
      if (programFilter !== 'All' && row.program !== programFilter) return false;
      if (typeFilter !== 'All' && row.type !== typeFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(row.title || '').toLowerCase().includes(q) ||
        String(row.description || '').toLowerCase().includes(q) ||
        String(row.program || '').toLowerCase().includes(q) ||
        String(row.type || '').toLowerCase().includes(q)
      );
    },
  });

  const selected: ContentRecord | null =
    (selectedId ? records.find((r) => r.id === selectedId) : null) ?? records[0] ?? null;

  const activeFilterCount =
    (programFilter !== 'All' ? 1 : 0) +
    (typeFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0);

  return (
    <SuperadminPage
      aside={workspaceMode === 'studio' ? undefined : (
        <>
          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <input
              ref={uploadRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = Array.from(event.target.files || []);
                event.target.value = '';
                if (files.length === 0) return;
                void (async () => {
                  const created: ContentRecord[] = [];
                  for (const file of files) {
                    const uploaded = await uploadBinaryFile(file, 'materials');
                    const type: ContentItemType = file.type.startsWith('video')
                      ? 'Video'
                      : file.type.startsWith('audio')
                        ? 'Audio'
                        : 'PDF';
                    created.push({
                      id: `file-${uploaded.id}`,
                      title: file.name,
                      description: uploaded.downloadUrl,
                      type,
                      typeTone: 'blue',
                      tabGroup: 'Learning Materials',
                      program: programs[0]?.title || 'General English Program',
                      lastUpdatedDate: 'Today',
                      lastUpdatedAuthor: 'Upload',
                      status: 'Draft',
                      views: 0,
                      level: 'Not set',
                      duration: 'Not set',
                      fileSize: uploaded.sizeLabel,
                    });
                  }
                  setRecords((prev) => [...created, ...prev]);
                  notify(`Uploaded ${created.length} file(s) as draft content.`, 'success');
                })().catch((err: unknown) => {
                  notify(err instanceof Error ? err.message : 'The upload did not finish.', 'error');
                });
              }}
            />
            <QuickActionList
              actions={[
                {
                  label: 'Add New Content',
                  icon: <Plus />,
                  tone: 'blue',
                  primary: true,
                  onClick: () => setIsUnitContentModalOpen(true),
                },
                {
                  label: 'Bulk Upload Content',
                  icon: <CloudUpload />,
                  tone: 'purple',
                  onClick: () => uploadRef.current?.click(),
                },
                {
                  label: 'Manage Categories',
                  icon: <Tag />,
                  tone: 'green',
                  onClick: () => setIsCategoryModalOpen(true),
                },
                {
                  label: 'Export Content List',
                  icon: <Upload />,
                  tone: 'blue',
                  onClick: () => {
                    downloadCsv(
                      'elingway-content.csv',
                      ['Title', 'Type', 'Category', 'Program', 'Level', 'Status', 'Views', 'Last Updated'],
                      records.map((item) => [
                        item.title,
                        item.type,
                        item.tabGroup,
                        item.program,
                        item.level,
                        item.status,
                        String(item.views ?? 0),
                        `${item.lastUpdatedDate} ${item.lastUpdatedAuthor}`.trim(),
                      ]),
                    );
                    notify(`Downloaded ${records.length} content rows.`, 'success');
                  },
                },
              ]}
            />
          </Panel>

          {/* Content Categories */}
          <Panel
            title="Content Categories"
            action={{
              label: 'Manage',
              withArrow: false,
              onClick: () => setIsCategoryModalOpen(true),
            }}
          >
            <CategoryList
              items={liveCategoryItems}
              activeLabel={activeTab === 'all' ? null : activeTab}
              onSelect={(label) => {
                setActiveTab((prev) => (prev === label ? 'all' : (label as ContentTab)));
                table.resetPage();
              }}
            />
          </Panel>

          {/* Content Preview */}
          <Panel
            title="Content Preview"
            action={
              selected
                ? {
                    label: 'View Full',
                    withArrow: false,
                    onClick: () => {
                      if (
                        selected.description.startsWith('http') ||
                        selected.description.startsWith('/api')
                      ) {
                        window.open(selected.description, '_blank', 'noopener,noreferrer');
                        return;
                      }
                      setSelectedId(selected.id);
                    },
                  }
                : undefined
            }
          >
            {selected ? (
              <>
                <div className="flex items-start gap-3">
                  {selected.thumbnail ? (
                    <img
                      src={selected.thumbnail}
                      alt=""
                      aria-hidden
                      className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-14 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 [&>svg]:w-6 [&>svg]:h-6">
                      {typeIcon(selected.type)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-[#111C4E] leading-snug">
                      {selected.title}
                    </h3>
                    <div className="mt-1">
                      <Badge tone={selected.typeTone} icon={typeIcon(selected.type)}>
                        {selected.type}
                      </Badge>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-1.5 leading-relaxed">
                      {selected.description}
                    </p>
                  </div>
                </div>

                <dl className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Program</dt>
                    <dd className="font-semibold text-slate-800 truncate">{selected.program}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Level</dt>
                    <dd className="font-medium text-slate-700">{selected.level}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Duration</dt>
                    <dd className="font-medium text-slate-700">{selected.duration}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">File Size</dt>
                    <dd className="font-medium text-slate-700">{selected.fileSize}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Last Updated</dt>
                    <dd className="font-medium text-slate-700">
                      {selected.lastUpdatedDate} {selected.lastUpdatedAuthor}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                No content records available yet.
              </p>
            )}
          </Panel>
        </>
      )}
    >
      {/* Hero Banner */}
      <PageHero
        icon={<BookOpen />}
        iconTone="purple"
        title="Content Management & LearnSpace Studio"
        description="Satu Editor Unit terpadu untuk 3 mode LearnSpace (Watch & Explore → Gamified Comprehension → SmartBook) serta katalog materi pendukung."
        image="/image/superadmin/hero-content.png"
        imageAlt="Quality Content for Better Learning"
      />

      {/* Workspace Mode Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setWorkspaceMode('studio')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
            workspaceMode === 'studio'
              ? 'bg-[#0da678] text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Kelola LearnSpace (Editor Unit 3-Mode)
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceMode('repository')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
            workspaceMode === 'repository'
              ? 'bg-[#111C4E] text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Katalog Course &amp; File Pendukung ({kpiCounts.total})
        </button>
      </div>

      {workspaceMode === 'studio' ? (
        <LearnSpaceStudio canPublish isSuperadmin />
      ) : (
        <>
      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Content',
            value: kpiCounts.total,
            icon: <FileText />,
            tone: 'blue',
            trend:
              kpiCounts.pendingApprovalNum > 0
                ? {
                    direction: 'up',
                    value: kpiCounts.pendingApproval,
                    text: 'pending approval',
                    tone: 'amber',
                  }
                : { direction: 'up', value: '0', text: 'pending approval', tone: 'green' },
          },
          {
            label: 'Published',
            value: kpiCounts.published,
            icon: <CircleCheck />,
            tone: 'green',
            trend: { direction: 'up', value: kpiCounts.publishedPct, text: 'of total', tone: 'green' },
          },
          {
            label: 'Drafts',
            value: kpiCounts.drafts,
            icon: <Clock />,
            tone: 'amber',
            trend: { direction: 'up', value: kpiCounts.draftsPct, text: 'of total', tone: 'amber' },
          },
          {
            label: 'Archived',
            value: kpiCounts.archived,
            icon: <Archive />,
            tone: 'red',
            trend: { direction: 'up', value: kpiCounts.archivedPct, text: 'of total', tone: 'red' },
          },
        ]}
      />

      {/* Teacher Proposals Approval Queue */}
      <TeacherProposalsPanel onNotify={notify} />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <TabBar
          ariaLabel="Filter content by category"
          tabs={[
            { key: 'all', label: `All Content (${tabCounts.all})`, icon: <FileText /> },
            {
              key: 'Learning Materials',
              label: `Learning Materials (${tabCounts['Learning Materials']})`,
              icon: <BookOpen />,
            },
            { key: 'Multimedia', label: `Multimedia (${tabCounts.Multimedia})`, icon: <Video /> },
            {
              key: 'Assessments',
              label: `Assessments (${tabCounts.Assessments})`,
              icon: <ClipboardCheck />,
            },
            {
              key: 'Supporting Resources',
              label: `Supporting Resources (${tabCounts['Supporting Resources']})`,
              icon: <Folder />,
            },
            { key: 'Templates', label: `Templates (${tabCounts.Templates})`, icon: <FileText /> },
          ]}
          active={activeTab}
          onChange={(k) => {
            setActiveTab(k);
            table.resetPage();
          }}
        />

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search content by title, keyword, or tag...',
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
              label: 'Content Type',
              value: typeFilter,
              options: [
                { value: 'All', label: 'All Types' },
                { value: 'Video', label: 'Video' },
                { value: 'PDF', label: 'PDF' },
                { value: 'Interactive', label: 'Interactive' },
                { value: 'Audio', label: 'Audio' },
                { value: 'Quiz', label: 'Quiz' },
                { value: 'Template', label: 'Template' },
                { value: 'Reading', label: 'Reading' },
                { value: 'Resource', label: 'Resource' },
              ],
              onChange: (v) => {
                setTypeFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'status',
              label: 'Status',
              value: statusFilter,
              options: [
                { value: 'All', label: 'All Status' },
                { value: 'Pending Approval', label: 'Pending Approval' },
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
            setStatusFilter('All');
            table.resetPage();
          }}
        />

        <DataTable
          caption="Learning content items"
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
            setStatusFilter('All');
            table.resetPage();
          }}
          bulkActions={[
            {
              label: 'Approve & Publish Selected',
              icon: <CircleCheck className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setRecords((prev) =>
                  prev.map((c) => (idSet.has(c.id) ? { ...c, status: 'Published' } : c)),
                );
                table.selection.onClear?.();
                notify(`Approved & published ${ids.length} content item(s) to Student portal.`, 'success');
              },
            },
            {
              label: 'Archive Selected',
              icon: <Archive className="w-3.5 h-3.5" />,
              danger: true,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setRecords((prev) =>
                  prev.map((c) => (idSet.has(c.id) ? { ...c, status: 'Archived' } : c)),
                );
                table.selection.onClear?.();
                notify(`Archived ${ids.length} content item(s).`, 'info');
              },
            },
          ]}
          columns={[
            {
              key: 'title',
              header: 'Title',
              render: (r) => (
                <div className="flex items-center gap-3 min-w-[230px]">
                  {r.thumbnail ? (
                    <img
                      src={r.thumbnail}
                      alt=""
                      aria-hidden
                      className="w-12 h-8 rounded-lg object-cover border border-slate-200/70 shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-12 h-8 rounded-lg flex items-center justify-center shrink-0 [&>svg]:w-4 [&>svg]:h-4 ${
                        r.type === 'Audio'
                          ? 'bg-blue-50 text-blue-600'
                          : r.type === 'Quiz'
                            ? 'bg-amber-50 text-amber-500'
                            : r.type === 'Template'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-blue-50 text-blue-600'
                      }`}
                      aria-hidden
                    >
                      {typeIcon(r.type)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 leading-tight">{r.title}</p>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-2 max-w-[220px]">
                      {r.description}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              key: 'type',
              header: 'Type',
              render: (r) => (
                <Badge tone={r.typeTone} icon={typeIcon(r.type)}>
                  {r.type}
                </Badge>
              ),
            },
            {
              key: 'program',
              header: 'Program',
              render: (r) => <span className="text-slate-700 font-medium">{r.program}</span>,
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
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => (
                <Badge
                  tone={
                    r.status === 'Published'
                      ? 'green'
                      : r.status === 'Pending Approval'
                        ? 'blue'
                        : r.status === 'Draft'
                          ? 'amber'
                          : 'slate'
                  }
                >
                  {r.status}
                </Badge>
              ),
            },
            {
              key: 'views',
              header: 'View',
              align: 'right',
              render: (r) => (
                <span className="font-semibold text-slate-700 tabular-nums">
                  {Number(r.views || 0).toLocaleString('en-US')}
                </span>
              ),
            },
          ]}
          rowActions={(r) => [
            { label: 'Preview Content', onClick: () => setSelectedId(r.id) },
            { label: 'Edit Metadata', onClick: () => setMetaEdit(r) },
            ...(r.status === 'Pending Approval'
              ? [
                  {
                    label: 'Approve & Publish',
                    onClick: () => {
                      setRecords((prev) =>
                        prev.map((c) => (c.id === r.id ? { ...c, status: 'Published' } : c)),
                      );
                      notify(`${r.title} approved & published to Student portal.`, 'success');
                    },
                  },
                  {
                    label: 'Reject to Draft',
                    danger: true,
                    onClick: () => {
                      setRecords((prev) =>
                        prev.map((c) => (c.id === r.id ? { ...c, status: 'Draft' } : c)),
                      );
                      notify(`${r.title} returned to Admin as Draft.`, 'info');
                    },
                  },
                ]
              : [
                  {
                    label: r.status === 'Published' ? 'Archive Item' : 'Approve & Publish',
                    danger: r.status === 'Published',
                    onClick: () => {
                      const nextStatus = r.status === 'Published' ? 'Archived' : 'Published';
                      setRecords((prev) =>
                        prev.map((c) => (c.id === r.id ? { ...c, status: nextStatus } : c)),
                      );
                      notify(`${r.title} marked as ${nextStatus}.`, 'success');
                    },
                  },
                ]),
          ]}
        />

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="content items"
          page={table.page}
          pageCount={table.pageCount}
          onPageChange={table.setPage}
          pageSize={table.pageSize}
          pageSizeOptions={[8, 10, 20]}
          onPageSizeChange={table.setPageSize}
        />
      </Panel>
        </>
      )}

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Manage Course Categories"
        subtitle="Changes sync dynamically to Admin Course & Content."
        items={catalogCategories.courseCategories}
        onSave={(nextCourseCats) => {
          setCatalogCategories((prev) => ({
            ...prev,
            courseCategories: nextCourseCats,
          }));
          notify('Course categories saved to MySQL.', 'success');
        }}
      />

      <UnitContentManagerModal
        isOpen={isUnitContentModalOpen}
        onClose={() => setIsUnitContentModalOpen(false)}
        onNotify={notify}
      />
      {selectedCourse && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                    {selectedCourse.program}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                    {selectedCourse.status}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-800 mt-1">
                  {selectedCourse.title} — Unit Contents &amp; Preview
                </h3>
                <p className="text-xs text-slate-500">{selectedCourse.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsUnitContentModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Content</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* 3 LearnSpace Category Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                {(
                  [
                    { id: 'all', label: `All (${courseContents.length})` },
                    {
                      id: 'watch_explore',
                      label: `Watch & Explore (${courseContents.filter((c) => c.contentType === 'watch_explore').length})`,
                    },
                    {
                      id: 'gamified',
                      label: `Gamified (${courseContents.filter((c) => c.contentType === 'gamified').length})`,
                    },
                    {
                      id: 'smartbook',
                      label: `SmartBook (${courseContents.filter((c) => c.contentType === 'smartbook').length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setPreviewCategoryTab(tab.id);
                      const firstMatch =
                        tab.id === 'all'
                          ? courseContents[0]
                          : courseContents.find((c) => c.contentType === tab.id);
                      setPreviewContentId(firstMatch?.id ?? null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      previewCategoryTab === tab.id
                        ? 'bg-white text-emerald-700 shadow-xs border border-emerald-200/70'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Left: List of Unit Contents inside this Course */}
                {(() => {
                  const filteredCourseContents =
                    previewCategoryTab === 'all'
                      ? courseContents
                      : courseContents.filter((c) => c.contentType === previewCategoryTab);
                  const categoryMeta = (type: string) =>
                    type === 'watch_explore'
                      ? { label: 'Watch & Explore', cls: 'bg-blue-50 text-blue-700' }
                      : type === 'gamified'
                        ? { label: 'Gamified', cls: 'bg-purple-50 text-purple-700' }
                        : { label: 'SmartBook', cls: 'bg-teal-50 text-teal-700' };

                  return (
                    <>
                      <div className="md:col-span-5 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          Content List ({filteredCourseContents.length})
                        </p>
                        {loadingCourseContents ? (
                          <p className="text-xs text-slate-400 py-4">Loading contents...</p>
                        ) : filteredCourseContents.length === 0 ? (
                          <div className="p-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                            No unit contents in this category for{' '}
                            <strong>{selectedProgramCode || selectedCourse.program}</strong> yet.
                            Click <strong>Add Content</strong> above to add one.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {filteredCourseContents.map((item) => {
                              const isActive = item.id === previewContentId;
                              const meta = categoryMeta(item.contentType);
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => setPreviewContentId(item.id)}
                                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-2 ${
                                    isActive
                                      ? 'bg-emerald-50/70 border-emerald-300'
                                      : 'bg-slate-50/60 border-slate-200/70 hover:bg-slate-50'
                                  }`}
                                >
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[10px] font-bold text-slate-600">
                                        Unit {item.unitNumber}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.cls}`}
                                      >
                                        {meta.label}
                                      </span>
                                    </div>
                                    <p className="text-xs font-extrabold text-slate-800 truncate">
                                      {item.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                      {item.unitTitle} · {item.durationLabel} · {item.status}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteTarget({ id: item.id, title: item.title });
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                    title="Delete content"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Right: Live Preview of Selected Content */}
                      <div className="md:col-span-7 bg-slate-50/80 rounded-xl border border-slate-100 p-4 space-y-3">
                        {(() => {
                          const active =
                            filteredCourseContents.find((c) => c.id === previewContentId) ||
                            filteredCourseContents[0];
                          if (!active) {
                            return (
                              <div className="h-full flex items-center justify-center text-xs text-slate-400 py-10">
                                Select a content item on the left to preview it.
                              </div>
                            );
                          }
                          const meta = categoryMeta(active.contentType);
                          const mediaUrl = active.videoUrl || active.pptUrl || '';
                          const ytMatch = String(mediaUrl).match(
                            /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([A-Za-z0-9_-]{6,})/
                          );
                          const ytEmbed = ytMatch?.[1]
                            ? `https://www.youtube.com/embed/${ytMatch[1]}`
                            : null;
                          return (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.cls}`}
                                    >
                                      {meta.label}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                      {active.programCode} · Unit {active.unitNumber} ·{' '}
                                      {active.durationLabel}
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-extrabold text-slate-800">
                                    {active.title}
                                  </h4>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                                  {active.status}
                                </span>
                              </div>

                              {ytEmbed && (
                                <div className="w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                                  <iframe
                                    src={ytEmbed}
                                    title={active.title}
                                    className="w-full h-full"
                                    allowFullScreen
                                  />
                                </div>
                              )}

                              {active.description && (
                                <p className="text-xs text-slate-600">{active.description}</p>
                              )}

                              {active.learningObjectives && (
                                <div className="p-2.5 rounded-lg bg-white border border-emerald-100 text-xs">
                                  <p className="text-[10px] font-bold uppercase text-emerald-700">
                                    Learning Objectives
                                  </p>
                                  <p className="text-slate-700 mt-1 whitespace-pre-line">
                                    {active.learningObjectives}
                                  </p>
                                </div>
                              )}

                              {active.bodyText && (
                                <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 text-xs text-slate-700 whitespace-pre-line">
                                  {active.bodyText}
                                </div>
                              )}

                              {Array.isArray(active.embeddedQuiz) &&
                                active.embeddedQuiz.length > 0 && (
                                  <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-100 text-xs space-y-1">
                                    <p className="text-[10px] font-bold uppercase text-indigo-700">
                                      Embedded Quiz
                                    </p>
                                    <p className="font-bold text-indigo-950">
                                      {active.embeddedQuiz[0].question}
                                    </p>
                                    <p className="text-[11px] text-indigo-700">
                                      Options:{' '}
                                      {(active.embeddedQuiz[0].options || []).join(' · ')}
                                    </p>
                                  </div>
                                )}

                              <div className="flex flex-wrap gap-2">
                                {active.videoUrl && (
                                  <a
                                    href={active.videoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-blue-700"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" /> Video{' '}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {active.audioUrl && (
                                  <a
                                    href={active.audioUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-purple-700"
                                  >
                                    <Headphones className="w-3.5 h-3.5" /> Audio{' '}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {active.pptUrl && (
                                  <a
                                    href={active.pptUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-amber-700"
                                  >
                                    <FileText className="w-3.5 h-3.5" /> PPT{' '}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!isDeletingContent) setDeleteTarget(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-800">Delete Unit Content</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to permanently remove{' '}
                  <strong className="text-slate-700">&ldquo;{deleteTarget.title}&rdquo;</strong>? This
                  cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isDeletingContent}
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingContent}
                onClick={handleConfirmDeleteContent}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isDeletingContent ? 'Removing...' : 'Delete Content'}
              </button>
            </div>
          </div>
        </div>
      )}

      {metaEdit ? (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setMetaEdit(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              const fd = new FormData(event.currentTarget);
              const title = String(fd.get('title') || '').trim();
              const description = String(fd.get('description') || '').trim();
              const program = String(fd.get('program') || metaEdit.program).trim();
              const status = String(fd.get('status') || metaEdit.status) as ContentRecord['status'];
              if (!title) return;
              setRecords((prev) =>
                prev.map((item) =>
                  item.id === metaEdit.id
                    ? { ...item, title, description, program, status, lastUpdatedDate: 'Today' }
                    : item,
                ),
              );
              setMetaEdit(null);
              notify(`${title} was saved.`, 'success');
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-800">Edit Content Metadata</h3>
              <button
                type="button"
                onClick={() => setMetaEdit(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">Title</label>
              <input
                name="title"
                required
                maxLength={140}
                defaultValue={metaEdit.title}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">Description</label>
              <textarea
                name="description"
                maxLength={500}
                defaultValue={metaEdit.description}
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Program</label>
                <select
                  name="program"
                  defaultValue={metaEdit.program}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                >
                  {Array.from(new Set([metaEdit.program, ...programNames])).map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Status</label>
                <select
                  name="status"
                  defaultValue={metaEdit.status}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Pending Approval">Pending Approval</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMetaEdit(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </SuperadminPage>
  );
};

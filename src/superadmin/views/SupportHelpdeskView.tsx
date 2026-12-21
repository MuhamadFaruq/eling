import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CircleCheck,
  Clock,
  CreditCard,
  Download,
  Ellipsis,
  FileText,
  Headset,
  Landmark,
  Lightbulb,
  Lock,
  MessageSquare,
  Plus,
  Send,
  Settings,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';
import { useTableControls } from '../controllers/useTableControls';
import {
  knowledgeBaseArticles,
  supportCategoriesList,
  SupportTicketRecord,
  TicketPriority,
  TicketStatus,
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
  SearchInput,
  SuperadminPage,
  TabBar,
  Tone,
  toneClasses,
  useToast,
} from './ui';

type TicketTab = 'all' | TicketStatus;

const STATUS_TONE: Record<TicketStatus, Tone> = {
  Open: 'red',
  'In Progress': 'amber',
  Resolved: 'green',
  Closed: 'slate',
};

const PRIORITY_TONE: Record<TicketPriority, Tone> = {
  High: 'red',
  Medium: 'amber',
  Low: 'blue',
};

const CATEGORY_TONE: Record<string, Tone> = {
  'Technical Issue': 'blue',
  'Account Access': 'purple',
  Certification: 'green',
  'Content Issue': 'blue',
  'Institution Setup': 'amber',
  Assessment: 'purple',
  'Feature Request': 'amber',
  'Data Update': 'green',
};

const NAMED_SIDEBAR_CATEGORIES = new Set(
  supportCategoriesList.filter((c) => c.label !== 'Other').map((c) => c.label),
);

const KB_GUIDE_STEPS: Record<string, string[]> = {
  'kb-1': [
    'Sign in with your institutional email or learner credentials provided by your campus admin.',
    'Review your assigned programs on the Dashboard and open Learn Space to access units and quizzes.',
    'Track progress and upcoming assessments from the Schedule and Progress tabs.',
  ],
  'kb-2': [
    'Open Profile Settings from the top-right account menu to update your name, phone number, or avatar.',
    'Use the Security section to change your password or request a 15-minute reset code via Login -> Forgot Password.',
    'Contact your Institution Admin if your campus assignment or role needs updating.',
  ],
  'kb-3': [
    'Navigate to Classes & Scheduling to view upcoming E-Talks and Meet Tutors sessions.',
    'Verify your microphone and camera permissions at least 5 minutes before joining a live room.',
    'If a room link fails to load, refresh the page or submit a Technical Issue ticket with the class code.',
  ],
  'kb-4': [
    'Check your network bandwidth and try switching video quality or reloading the unit player.',
    'Disable aggressive browser ad-blockers or tracking shields that may block embedded media players.',
    'Test in a recent version of Chrome, Safari, or Edge, then report persistent errors with the unit title.',
  ],
  'kb-5': [
    'Complete all required course units and pass the final assessment above the program threshold.',
    'Verify that your payment status is approved by the Superadmin before downloading official certificates.',
    'Digital certificates appear automatically under your completed program record once verified.',
  ],
};

export const SupportHelpdeskView: React.FC = () => {
  const notify = useToast();
  const { tickets, setTickets } = useSuperadminStore();
  const [ticketOpen, setTicketOpen] = useState(false);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [kbModalArticleId, setKbModalArticleId] = useState<string | 'all' | null>(null);
  const [activeTab, setActiveTab] = useState<TicketTab>('all');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kbQuery, setKbQuery] = useState('');

  const activeTicket = useMemo(
    () => (activeTicketId ? tickets.find((t) => t.id === activeTicketId) ?? null : null),
    [activeTicketId, tickets],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (ticketOpen && !creatingTicket) setTicketOpen(false);
      else if (activeTicketId) setActiveTicketId(null);
      else if (kbModalArticleId) setKbModalArticleId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticketOpen, creatingTicket, activeTicketId, kbModalArticleId]);

  const kpiCounts = useMemo(() => {
    const total = tickets.length;
    const resolved = tickets.filter((t) => t.status === 'Resolved').length;
    const inProgress = tickets.filter((t) => t.status === 'In Progress').length;
    const open = tickets.filter((t) => t.status === 'Open').length;
    const closed = tickets.filter((t) => t.status === 'Closed').length;
    const highPriority = tickets.filter(
      (t) => t.priority === 'High' && t.status !== 'Resolved' && t.status !== 'Closed',
    ).length;
    const pct = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);
    return {
      total,
      resolved,
      inProgress,
      open,
      closed,
      highPriority,
      resolvedPct: pct(resolved),
      inProgressPct: pct(inProgress),
      openPct: pct(open),
    };
  }, [tickets]);

  const liveCategories = useMemo(() => {
    return supportCategoriesList.map((c) => {
      const count =
        c.label === 'Other'
          ? tickets.filter((t) => !NAMED_SIDEBAR_CATEGORIES.has(t.category)).length
          : tickets.filter((t) => t.category === c.label).length;
      return { ...c, count };
    });
  }, [tickets]);

  const institutionOptions = useMemo(() => {
    const names = Array.from(
      new Set(tickets.map((t) => String(t.userInstitution || '').trim()).filter(Boolean))
    ).sort();
    return [{ value: 'All', label: 'All Institutions' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [tickets]);

  const table = useTableControls({
    rows: tickets,
    getRowId: (r) => r.id,
    initialPageSize: 8,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.status !== activeTab) return false;
      if (institutionFilter !== 'All' && (row.userInstitution || '') !== institutionFilter) return false;
      if (categoryFilter !== 'All') {
        if (categoryFilter === 'Other') {
          if (NAMED_SIDEBAR_CATEGORIES.has(row.category)) return false;
        } else if (row.category !== categoryFilter) {
          return false;
        }
      }
      if (priorityFilter !== 'All' && row.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.ticketCode.toLowerCase().includes(q) ||
        row.subject.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        row.userName.toLowerCase().includes(q) ||
        row.userInstitution.toLowerCase().includes(q)
      );
    },
  });

  const filteredKb = useMemo(() => {
    const q = kbQuery.trim().toLowerCase();
    if (!q) return knowledgeBaseArticles;
    return knowledgeBaseArticles.filter(
      (a) => a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q),
    );
  }, [kbQuery]);

  const updateTicketStatus = (ticket: SupportTicketRecord, nextStatus: TicketStatus) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? { ...t, status: nextStatus, statusTone: STATUS_TONE[nextStatus] }
          : t,
      ),
    );
    notify(`Ticket ${ticket.ticketCode} marked as ${nextStatus}.`, 'success');
  };

  const updateTicketPriority = (ticket: SupportTicketRecord, nextPriority: TicketPriority) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? { ...t, priority: nextPriority, priorityTone: PRIORITY_TONE[nextPriority] }
          : t,
      ),
    );
    notify(`Ticket ${ticket.ticketCode} priority updated to ${nextPriority}.`, 'success');
  };

  const exportTicketsCsv = (rows: SupportTicketRecord[]) => {
    if (rows.length === 0) {
      notify('No tickets available to export.', 'info');
      return;
    }
    downloadCsv(
      'elingway-support-tickets.csv',
      ['Code', 'Subject', 'Category', 'Priority', 'Status', 'User', 'Institution', 'Created At'],
      rows.map((ticket) => [
        ticket.ticketCode,
        ticket.subject,
        ticket.category,
        ticket.priority,
        ticket.status,
        ticket.userName,
        ticket.userInstitution,
        `${ticket.createdDate} ${ticket.createdTime}`.trim(),
      ]),
    );
    notify(`Exported ${rows.length} ticket(s) to CSV.`, 'success');
  };

  const categoryIcon = (icon: (typeof supportCategoriesList)[number]['icon']) => {
    switch (icon) {
      case 'settings':
        return <Settings />;
      case 'lock':
        return <Lock />;
      case 'video':
        return <Video />;
      case 'file':
        return <FileText />;
      case 'award':
        return <Award />;
      case 'landmark':
        return <Landmark />;
      case 'card':
        return <CreditCard />;
      case 'bulb':
        return <Lightbulb />;
      case 'dots':
        return <Ellipsis />;
    }
  };

  const kbIcon = (icon: (typeof knowledgeBaseArticles)[number]['icon']) => {
    switch (icon) {
      case 'book':
        return <BookOpen className="w-4 h-4" />;
      case 'user':
        return <UserRound className="w-4 h-4" />;
      case 'video':
      case 'play':
        return <Video className="w-4 h-4" />;
      case 'award':
        return <FileText className="w-4 h-4" />;
    }
  };

  const activeFilterCount =
    (categoryFilter !== 'All' ? 1 : 0) +
    (priorityFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0);

  return (
    <SuperadminPage
      aside={
        <>
          {/* Create New Ticket */}
          <Panel title="Create New Ticket">
            <button
              type="button"
              onClick={() => setTicketOpen(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Support Ticket
            </button>
          </Panel>

          {/* Support Categories */}
          <Panel title="Support Categories">
            <CategoryList
              items={liveCategories.map((c) => ({
                label: c.label,
                count: c.count,
                tone: c.tone,
                icon: categoryIcon(c.icon),
              }))}
              activeLabel={categoryFilter === 'All' ? null : categoryFilter}
              onSelect={(label) => {
                setCategoryFilter((prev) => (prev === label ? 'All' : label));
                table.resetPage();
              }}
            />
          </Panel>

          {/* Knowledge Base */}
          <Panel
            title="Knowledge Base"
            action={{
              label: 'View All',
              withArrow: false,
              onClick: () => setKbModalArticleId('all'),
            }}
          >
            <SearchInput
              value={kbQuery}
              onChange={setKbQuery}
              placeholder="Search help articles..."
            />

            <ul className="mt-3 space-y-2.5">
              {filteredKb.map((art) => (
                <li key={art.id}>
                  <button
                    type="button"
                    onClick={() => setKbModalArticleId(art.id)}
                    className="w-full flex items-start gap-2.5 text-left p-1.5 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${toneClasses[art.tone].tile}`}
                      aria-hidden
                    >
                      {kbIcon(art.icon)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111C4E] leading-snug">{art.title}</p>
                      <p className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">
                        {art.description}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
              {filteredKb.length === 0 ? (
                <li className="text-[11px] text-slate-400 text-center py-3">
                  No articles match &ldquo;{kbQuery}&rdquo;.
                </li>
              ) : null}
            </ul>

            {/* Need Additional Help Callout */}
            <div className="mt-4 p-3 rounded-xl bg-violet-50/70 border border-violet-100">
              <div className="flex items-start gap-2.5">
                <span className="w-8 h-8 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#111C4E]">Need Additional Help?</p>
                  <p className="text-[10.5px] text-slate-600 mt-0.5">
                    Contact our support team directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTicketOpen(true)}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-blue-700 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Contact Support
              </button>
            </div>
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<Headset />}
        iconTone="purple"
        title="Support & Helpdesk"
        description="Manage user support requests, track issues, and provide assistance to ensure a smooth learning experience on Elingway."
        image="/image/superadmin/hero-support.png"
        imageAlt="Support Today for a Better Learning Tomorrow"
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Tickets',
            value: String(kpiCounts.total),
            icon: <MessageSquare />,
            tone: 'blue',
            trend: {
              direction: kpiCounts.highPriority > 0 ? 'up' : 'flat',
              value: `${kpiCounts.highPriority} high`,
              text: 'active priority',
              tone: kpiCounts.highPriority > 0 ? 'amber' : 'green',
            },
          },
          {
            label: 'Resolved',
            value: String(kpiCounts.resolved),
            icon: <CircleCheck />,
            tone: 'green',
            trend: {
              direction: 'up',
              value: `${kpiCounts.resolvedPct}%`,
              text: 'of total tickets',
              tone: 'green',
            },
          },
          {
            label: 'In Progress',
            value: String(kpiCounts.inProgress),
            icon: <Clock />,
            tone: 'amber',
            trend: {
              direction: 'flat',
              value: `${kpiCounts.inProgressPct}%`,
              text: 'being handled',
              tone: 'amber',
            },
          },
          {
            label: 'Open',
            value: String(kpiCounts.open),
            icon: <AlertCircle />,
            tone: 'red',
            trend: {
              direction: kpiCounts.open > 0 ? 'down' : 'flat',
              value: `${kpiCounts.openPct}%`,
              text: 'awaiting response',
              tone: kpiCounts.open > 0 ? 'red' : 'green',
            },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabBar
            ariaLabel="Filter tickets by status"
            tabs={[
              { key: 'all', label: `All Tickets (${kpiCounts.total})`, icon: <MessageSquare /> },
              { key: 'Open', label: `Open (${kpiCounts.open})`, icon: <AlertCircle /> },
              { key: 'In Progress', label: `In Progress (${kpiCounts.inProgress})`, icon: <Clock /> },
              { key: 'Resolved', label: `Resolved (${kpiCounts.resolved})`, icon: <CircleCheck /> },
              { key: 'Closed', label: `Closed (${kpiCounts.closed})`, icon: <CircleCheck /> },
            ]}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              table.resetPage();
            }}
          />
          <button
            type="button"
            onClick={() => exportTicketsCsv(table.filteredRows)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </button>
        </div>

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search tickets by subject, user, or ticket ID...',
          }}
          filters={[
            {
              id: 'institution',
              label: 'Institution',
              value: institutionFilter,
              options: institutionOptions,
              onChange: (v) => {
                setInstitutionFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'category',
              label: 'Category',
              value: categoryFilter,
              options: [
                { value: 'All', label: 'All Categories' },
                { value: 'Technical Issue', label: 'Technical Issue' },
                { value: 'Account Access', label: 'Account Access' },
                { value: 'Certification', label: 'Certification' },
                { value: 'Content Issue', label: 'Content Issue' },
                { value: 'Institution Setup', label: 'Institution Setup' },
                { value: 'Assessment', label: 'Assessment' },
                { value: 'Feature Request', label: 'Feature Request' },
                { value: 'Data Update', label: 'Data Update' },
              ],
              onChange: (v) => {
                setCategoryFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'priority',
              label: 'Priority',
              value: priorityFilter,
              options: [
                { value: 'All', label: 'All Priorities' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ],
              onChange: (v) => {
                setPriorityFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'status',
              label: 'Status',
              value: statusFilter,
              options: [
                { value: 'All', label: 'All Status' },
                { value: 'Open', label: 'Open' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Resolved', label: 'Resolved' },
                { value: 'Closed', label: 'Closed' },
              ],
              onChange: (v) => {
                setStatusFilter(v);
                table.resetPage();
              },
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setCategoryFilter('All');
            setPriorityFilter('All');
            setStatusFilter('All');
            table.resetPage();
          }}
        />

        <DataTable
          caption="Support helpdesk tickets"
          rows={table.visibleRows}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `${r.ticketCode} ${r.subject}`}
          activeRowId={activeTicketId}
          onRowClick={(r) => setActiveTicketId(r.id)}
          selection={table.selection}
          onResetFilters={() => {
            table.setSearch('');
            setActiveTab('all');
            setCategoryFilter('All');
            setPriorityFilter('All');
            setStatusFilter('All');
            table.resetPage();
          }}
          bulkActions={[
            {
              label: 'Mark Resolved',
              icon: <CircleCheck className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setTickets((prev) =>
                  prev.map((t) =>
                    idSet.has(t.id) ? { ...t, status: 'Resolved', statusTone: 'green' } : t,
                  ),
                );
                table.selection.onClear?.();
                notify(`Marked ${ids.length} ticket(s) as Resolved.`, 'success');
              },
            },
            {
              label: 'Export CSV',
              icon: <Download className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const idSet = new Set(ids);
                const chosen = tickets.filter((ticket) => idSet.has(ticket.id));
                exportTicketsCsv(chosen);
              },
            },
          ]}
          columns={[
            {
              key: 'ticketCode',
              header: 'Ticket ID',
              render: (r) => (
                <span className="font-bold text-blue-600 whitespace-nowrap">{r.ticketCode}</span>
              ),
            },
            {
              key: 'subject',
              header: 'Subject',
              render: (r) => (
                <div className="min-w-[190px] max-w-[230px]">
                  <p className="font-bold text-slate-800 leading-tight">{r.subject}</p>
                  <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-2">
                    {r.description}
                  </p>
                </div>
              ),
            },
            {
              key: 'user',
              header: 'User',
              render: (r) => (
                <div className="leading-tight">
                  <p className="font-bold text-slate-800">{r.userName}</p>
                  <p className="text-[10.5px] text-slate-500">{r.userRole}</p>
                  <p className="text-[10.5px] text-slate-400">{r.userInstitution}</p>
                </div>
              ),
            },
            {
              key: 'category',
              header: 'Category',
              render: (r) => <Badge tone={r.categoryTone}>{r.category}</Badge>,
            },
            {
              key: 'priority',
              header: 'Priority',
              align: 'center',
              render: (r) => <Badge tone={r.priorityTone}>{r.priority}</Badge>,
            },
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => <Badge tone={r.statusTone}>{r.status}</Badge>,
            },
            {
              key: 'created',
              header: 'Created At',
              render: (r) => (
                <div className="leading-tight text-slate-600 whitespace-nowrap">
                  <p>{r.createdDate}</p>
                  <p className="text-[10.5px] text-slate-400">{r.createdTime}</p>
                </div>
              ),
            },
          ]}
          rowActions={(r) => [
            {
              label: 'View Ticket Details',
              onClick: () => setActiveTicketId(r.id),
            },
            {
              label: 'Mark In Progress',
              onClick: () => updateTicketStatus(r, 'In Progress'),
            },
            {
              label: 'Mark as Resolved',
              onClick: () => updateTicketStatus(r, 'Resolved'),
            },
          ]}
        />

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="tickets"
          page={table.page}
          pageCount={table.pageCount}
          onPageChange={table.setPage}
          pageSize={table.pageSize}
          pageSizeOptions={[8, 10, 20]}
          onPageSizeChange={table.setPageSize}
        />
      </Panel>

      {/* Ticket Detail & Status Modal */}
      {activeTicket ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-detail-title"
          onClick={() => setActiveTicketId(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-blue-600">
                    {activeTicket.ticketCode}
                  </span>
                  <Badge tone={activeTicket.categoryTone}>{activeTicket.category}</Badge>
                  <Badge tone={activeTicket.priorityTone}>{activeTicket.priority}</Badge>
                  <Badge tone={activeTicket.statusTone}>{activeTicket.status}</Badge>
                </div>
                <h3
                  id="ticket-detail-title"
                  className="text-base font-extrabold text-[#111C4E] mt-1.5"
                >
                  {activeTicket.subject}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reported by <span className="font-bold text-slate-700">{activeTicket.userName}</span>{' '}
                  ({activeTicket.userRole} · {activeTicket.userInstitution}) ·{' '}
                  {activeTicket.createdDate} {activeTicket.createdTime}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close ticket details"
                onClick={() => setActiveTicketId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {activeTicket.description || 'No description provided for this ticket.'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-600">Status</span>
                <select
                  value={activeTicket.status}
                  onChange={(e) => updateTicketStatus(activeTicket, e.target.value as TicketStatus)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800"
                >
                  {(['Open', 'In Progress', 'Resolved', 'Closed'] as TicketStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-600">Priority</span>
                <select
                  value={activeTicket.priority}
                  onChange={(e) =>
                    updateTicketPriority(activeTicket, e.target.value as TicketPriority)
                  }
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800"
                >
                  {(['High', 'Medium', 'Low'] as TicketPriority[]).map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {activeTicket.status !== 'Resolved' ? (
                <button
                  type="button"
                  onClick={() => updateTicketStatus(activeTicket, 'Resolved')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CircleCheck className="w-3.5 h-3.5" />
                  Mark Resolved
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setActiveTicketId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Knowledge Base Guide Modal */}
      {kbModalArticleId ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kb-modal-title"
          onClick={() => setKbModalArticleId(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[82vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <h3 id="kb-modal-title" className="text-sm font-extrabold text-[#111C4E]">
                  {kbModalArticleId === 'all'
                    ? 'Knowledge Base Guides'
                    : knowledgeBaseArticles.find((a) => a.id === kbModalArticleId)?.title ||
                      'Help Guide'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close knowledge base"
                onClick={() => setKbModalArticleId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {(kbModalArticleId === 'all'
                ? knowledgeBaseArticles
                : knowledgeBaseArticles.filter((a) => a.id === kbModalArticleId)
              ).map((art) => (
                <div
                  key={art.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${toneClasses[art.tone].tile}`}
                    >
                      {kbIcon(art.icon)}
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#111C4E]">{art.title}</p>
                      <p className="text-[11px] text-slate-500">{art.description}</p>
                    </div>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 pl-1">
                    {(KB_GUIDE_STEPS[art.id] || []).map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100">
              {kbModalArticleId !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setKbModalArticleId('all')}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  View all guides
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">
                  {knowledgeBaseArticles.length} help articles
                </span>
              )}
              <button
                type="button"
                onClick={() => setKbModalArticleId(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* New Support Ticket Modal */}
      {ticketOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-ticket-title"
          onClick={() => {
            if (!creatingTicket) setTicketOpen(false);
          }}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (event) => {
              event.preventDefault();
              if (creatingTicket) return;
              const form = event.currentTarget;
              const data = new FormData(form);
              const subject = String(data.get('subject') || '').trim();
              const category = String(data.get('category') || 'Technical Issue');
              const priority = (String(data.get('priority') || 'Medium') as TicketPriority);
              const description = String(data.get('description') || '').trim();
              const userName = String(data.get('userName') || '').trim();
              if (subject.length < 3) {
                notify('Subject must be at least 3 characters.', 'error');
                return;
              }
              setCreatingTicket(true);
              try {
                const res = await superadminApi.createTicket({
                  subject,
                  category,
                  description,
                  userName,
                });
                const created = res?.data;
                if (!created?.ticketCode) {
                  notify(res?.message || 'The ticket was not created.', 'error');
                  return;
                }
                const record: SupportTicketRecord = {
                  id: String(created.id),
                  ticketCode: created.ticketCode,
                  subject: created.subject,
                  description: created.description || description,
                  userName: created.userName || userName || 'Super Administrator',
                  userRole: 'System Admin',
                  userInstitution: 'USH',
                  category: category as SupportTicketRecord['category'],
                  categoryTone: CATEGORY_TONE[category] || 'blue',
                  priority,
                  priorityTone: PRIORITY_TONE[priority],
                  status: 'Open',
                  statusTone: 'red',
                  createdDate: created.createdDate || 'Today',
                  createdTime: 'Now',
                };
                setTickets((prev) => [record, ...prev]);
                setTicketOpen(false);
                notify(`${created.ticketCode} was saved.`, 'success');
              } catch (err: unknown) {
                notify(err instanceof Error ? err.message : 'The ticket was not created.', 'error');
              } finally {
                setCreatingTicket(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="create-ticket-title" className="text-sm font-extrabold text-[#111C4E]">
                New Support Ticket
              </h3>
              <button
                type="button"
                disabled={creatingTicket}
                aria-label="Close new ticket modal"
                onClick={() => setTicketOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">Subject *</label>
              <input
                name="subject"
                required
                minLength={3}
                maxLength={120}
                placeholder="Brief summary of the issue"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">Reported By</label>
              <input
                name="userName"
                maxLength={80}
                placeholder="Reporter name (optional)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Category</label>
                <select
                  name="category"
                  defaultValue="Technical Issue"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {[
                    'Technical Issue',
                    'Account Access',
                    'Certification',
                    'Content Issue',
                    'Institution Setup',
                    'Assessment',
                    'Feature Request',
                    'Data Update',
                  ].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Priority</label>
                <select
                  name="priority"
                  defaultValue="Medium"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">Description</label>
              <textarea
                name="description"
                rows={3}
                maxLength={1000}
                placeholder="Describe what happened and steps to reproduce..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={creatingTicket}
                onClick={() => setTicketOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingTicket}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
              >
                {creatingTicket ? 'Saving...' : 'Save Ticket'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </SuperadminPage>
  );
};

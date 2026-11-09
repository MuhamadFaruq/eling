import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import {
  initialSupportTickets,
  knowledgeBaseArticles,
  supportCategoriesList,
  SupportTicketRecord,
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
  toneClasses,
  useToast,
} from './ui';

type TicketTab = 'all' | TicketStatus;

const initialResolvedBaseline = initialSupportTickets.filter((t) => t.status === 'Resolved').length;
const initialInProgressBaseline = initialSupportTickets.filter(
  (t) => t.status === 'In Progress',
).length;
const initialOpenBaseline = initialSupportTickets.filter((t) => t.status === 'Open').length;

export const SupportHelpdeskView: React.FC = () => {
  const notify = useToast();
  const { tickets, setTickets } = useSuperadminStore();
  const [activeTab, setActiveTab] = useState<TicketTab>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kbQuery, setKbQuery] = useState('');

  const kpiCounts = useMemo(() => {
    const resolvedNow = tickets.filter((t) => t.status === 'Resolved').length;
    const inProgressNow = tickets.filter((t) => t.status === 'In Progress').length;
    const openNow = tickets.filter((t) => t.status === 'Open').length;
    return {
      total: 243 + (tickets.length - initialSupportTickets.length),
      resolved: Math.max(0, 187 + (resolvedNow - initialResolvedBaseline)),
      inProgress: Math.max(0, 32 + (inProgressNow - initialInProgressBaseline)),
      open: Math.max(0, 24 + (openNow - initialOpenBaseline)),
    };
  }, [tickets]);

  const table = useTableControls({
    rows: tickets,
    getRowId: (r) => r.id,
    virtualTotal: 243,
    initialPageSize: 8,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.status !== activeTab) return false;
      if (categoryFilter !== 'All' && row.category !== categoryFilter) return false;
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

  const markResolved = (ticket: SupportTicketRecord) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id ? { ...t, status: 'Resolved', statusTone: 'green' } : t,
      ),
    );
    notify(`Ticket ${ticket.ticketCode} marked as Resolved.`, 'success');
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
              onClick={() => notify('Opening New Support Ticket form...')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Support Ticket
            </button>
          </Panel>

          {/* Support Categories */}
          <Panel title="Support Categories">
            <CategoryList
              items={supportCategoriesList.map((c) => ({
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
              onClick: () => notify('Opening Help Center & Knowledge Base...'),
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
                    onClick={() => notify(`Opening article: "${art.title}"`)}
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
                onClick={() => notify('Connecting to Elingway Priority Support Desk...')}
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
            trend: { direction: 'up', value: '12%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Resolved',
            value: String(kpiCounts.resolved),
            icon: <CircleCheck />,
            tone: 'green',
            trend: { direction: 'up', value: '18%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'In Progress',
            value: String(kpiCounts.inProgress),
            icon: <Clock />,
            tone: 'amber',
            trend: { direction: 'down', value: '8%', text: 'from last month', tone: 'red' },
          },
          {
            label: 'Open',
            value: String(kpiCounts.open),
            icon: <AlertCircle />,
            tone: 'red',
            trend: { direction: 'down', value: '15%', text: 'from last month', tone: 'red' },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <TabBar
          ariaLabel="Filter tickets by status"
          tabs={[
            { key: 'all', label: 'All Tickets', icon: <MessageSquare /> },
            { key: 'Open', label: 'Open', icon: <AlertCircle /> },
            { key: 'In Progress', label: 'In Progress', icon: <Clock /> },
            { key: 'Resolved', label: 'Resolved', icon: <CircleCheck /> },
            { key: 'Closed', label: 'Closed', icon: <CircleCheck /> },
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
            placeholder: 'Search tickets by subject, user, or ticket ID...',
          }}
          filters={[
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
                notify(`Exported ${ids.length} ticket(s) to CSV.`, 'success');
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
              label: 'View Ticket Thread',
              onClick: () => notify(`Opening ${r.ticketCode}: ${r.subject}`),
            },
            {
              label: 'Mark as Resolved',
              onClick: () => markResolved(r),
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
    </SuperadminPage>
  );
};

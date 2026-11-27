import React, { useState, useEffect } from 'react';
import { superadminApi } from '../services/superadminApi';
import {
  AlertTriangle,
  ClipboardList,
  Database,
  Download,
  FileText,
  Info,
  Landmark,
  Lock,
  LogIn,
  Pencil,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTableControls } from '../controllers/useTableControls';
import {
  initialSecurityLogs,
  loginActivityLast7Days,
  recentSecurityEvents,
  SecurityLogRecord,
} from '../models/superadminModel';
import {
  Badge,
  DataTable,
  FilterBar,
  KpiGrid,
  LineChart,
  PageHero,
  Pagination,
  Panel,
  SelectField,
  SuperadminPage,
  TabBar,
  toneClasses,
  useToast,
} from './ui';

type LogTab =
  | 'all'
  | 'Login History'
  | 'Security Events'
  | 'Access Control'
  | 'Audit Trail';

export const LogsSecurityView: React.FC = () => {
  const notify = useToast();
  const [logs, setLogs] = useState<SecurityLogRecord[]>(initialSecurityLogs);
  const [activeTab, setActiveTab] = useState<LogTab>('all');
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [roleFilter, setRoleFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [loginChartRange, setLoginChartRange] = useState('Last 7 Days');

  useEffect(() => {
    let active = true;
    superadminApi
      .getSecurityLogs()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data) || res.data.length === 0) return;
        setLogs((prev) => {
          const existingIds = new Set(prev.map((l) => l.id));
          const liveRows = res.data.filter((r: SecurityLogRecord) => !existingIds.has(r.id));
          return [...liveRows, ...prev];
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const table = useTableControls({
    rows: logs,
    getRowId: (r) => r.id,
    virtualTotal: 124682,
    initialPageSize: 8,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.tabGroup !== activeTab) return false;
      if (roleFilter !== 'All' && row.role !== roleFilter) return false;
      if (actionFilter !== 'All' && row.action !== actionFilter) return false;
      if (!q) return true;
      return (
        row.user.toLowerCase().includes(q) ||
        row.action.toLowerCase().includes(q) ||
        row.details.toLowerCase().includes(q) ||
        row.ipAddress.toLowerCase().includes(q)
      );
    },
  });

  const logIcon = (row: SecurityLogRecord) => {
    const cls = `w-6 h-6 rounded-lg flex items-center justify-center shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5 ${toneClasses[row.iconTone].tile}`;
    switch (row.iconType) {
      case 'login':
        return (
          <span className={cls}>
            <LogIn />
          </span>
        );
      case 'edit':
        return (
          <span className={cls}>
            <Pencil />
          </span>
        );
      case 'user-plus':
        return (
          <span className={cls}>
            <UserPlus />
          </span>
        );
      case 'shield-alert':
        return (
          <span className={cls}>
            <ShieldAlert />
          </span>
        );
      case 'file':
        return (
          <span className={cls}>
            <FileText />
          </span>
        );
      case 'institution':
        return (
          <span className={cls}>
            <Landmark />
          </span>
        );
      case 'database':
        return (
          <span className={cls}>
            <Database />
          </span>
        );
      case 'download':
        return (
          <span className={cls}>
            <Download />
          </span>
        );
    }
  };

  const activeFilterCount =
    (dateRange !== 'Last 30 Days' ? 1 : 0) +
    (roleFilter !== 'All' ? 1 : 0) +
    (actionFilter !== 'All' ? 1 : 0);

  return (
    <SuperadminPage
      aside={
        <>
          {/* Security Overview */}
          <Panel
            title="Security Overview"
            action={{
              label: 'View Details',
              withArrow: false,
              onClick: () => notify('Opening full security posture report...'),
            }}
          >
            <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-100 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-emerald-700">System Secure</p>
                <p className="text-[10.5px] text-slate-600">No critical issues detected</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Firewall Status</p>
                  <p className="font-bold text-emerald-600 mt-0.5">Active</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">SSL Certificate</p>
                  <p className="font-bold text-emerald-600 mt-0.5">Valid</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <Search className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Last Security Scan</p>
                  <p className="font-bold text-slate-800 leading-tight mt-0.5">
                    Mar 15, 2025 02:00
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <Database className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Uptime</p>
                  <p className="font-bold text-emerald-600 leading-tight mt-0.5">99.8%</p>
                  <p className="text-[9.5px] text-slate-400">(Last 30 Days)</p>
                </div>
              </div>
            </div>
          </Panel>

          {/* Login Activity */}
          <Panel
            title="Login Activity"
            headerRight={
              <SelectField
                label="Login activity range"
                hideLabel
                value={loginChartRange}
                options={[
                  { value: 'Last 7 Days', label: 'Last 7 Days' },
                  { value: 'Last 14 Days', label: 'Last 14 Days' },
                  { value: 'Last 30 Days', label: 'Last 30 Days' },
                ]}
                onChange={setLoginChartRange}
                className="w-[110px]"
              />
            }
          >
            <LineChart
              showLegend={false}
              height={145}
              series={[
                {
                  label: 'Logins',
                  tone: 'blue',
                  values: loginActivityLast7Days.values,
                },
              ]}
              xLabels={loginActivityLast7Days.xLabels}
              yMax={200}
              ySteps={4}
            />
          </Panel>

          {/* Recent Security Events */}
          <Panel
            title="Recent Security Events"
            action={{
              label: 'View All',
              withArrow: false,
              onClick: () => setActiveTab('Security Events'),
            }}
          >
            <ul className="divide-y divide-slate-100">
              {recentSecurityEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${toneClasses[ev.tone].tile}`}
                      aria-hidden
                    >
                      {ev.tone === 'red' ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : ev.tone === 'amber' ? (
                        <ShieldAlert className="w-4 h-4" />
                      ) : (
                        <Info className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 text-[11px]">
                      <p className="font-bold text-slate-800 leading-snug">{ev.title}</p>
                      <p className="text-slate-500 text-[10.5px]">{ev.subtitle}</p>
                      <p className="text-slate-400 text-[10px]">{ev.timestamp}</p>
                    </div>
                  </div>
                  <Badge tone={ev.tone}>{ev.severity}</Badge>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<ShieldCheck />}
        iconTone="purple"
        title="Logs & Security"
        description="Monitor system activity, track access logs, and manage security settings to keep the Elingway platform safe and reliable."
        image="/image/superadmin/hero-logs.png"
        imageAlt="Secure Learning for a Brighter Future"
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Log Entries',
            value: '124,682',
            icon: <FileText />,
            tone: 'blue',
            trend: { direction: 'up', value: '18%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Unique Users',
            value: '3,426',
            icon: <Users />,
            tone: 'green',
            trend: { direction: 'up', value: '12%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Security Events',
            value: '256',
            icon: <ShieldCheck />,
            tone: 'amber',
            trend: { direction: 'up', value: '35%', text: 'from last month', tone: 'red' },
          },
          {
            label: 'Failed Login Attempts',
            value: '87',
            icon: <AlertTriangle />,
            tone: 'red',
            trend: { direction: 'up', value: '28%', text: 'from last month', tone: 'red' },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <TabBar
          ariaLabel="Filter security logs by category"
          tabs={[
            { key: 'all', label: 'Activity Logs', icon: <FileText /> },
            { key: 'Login History', label: 'Login History', icon: <Lock /> },
            { key: 'Security Events', label: 'Security Events', icon: <ShieldCheck /> },
            { key: 'Access Control', label: 'Access Control', icon: <Users /> },
            { key: 'Audit Trail', label: 'Audit Trail', icon: <ClipboardList /> },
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
            placeholder: 'Search logs by user, action, or IP address...',
          }}
          filters={[
            {
              id: 'dateRange',
              label: 'Date Range',
              value: dateRange,
              options: [
                { value: 'Last 30 Days', label: 'Last 30 Days' },
                { value: 'Last 7 Days', label: 'Last 7 Days' },
                { value: 'Today', label: 'Today' },
              ],
              onChange: setDateRange,
            },
            {
              id: 'role',
              label: 'User Role',
              value: roleFilter,
              options: [
                { value: 'All', label: 'All Roles' },
                { value: 'Learner', label: 'Learner' },
                { value: 'Tutor', label: 'Tutor' },
                { value: 'System Admin', label: 'System Admin' },
                { value: 'Institution Admin', label: 'Institution Admin' },
              ],
              onChange: (v) => {
                setRoleFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'action',
              label: 'Action Type',
              value: actionFilter,
              options: [
                { value: 'All', label: 'All Actions' },
                { value: 'Login', label: 'Login' },
                { value: 'Failed Login', label: 'Failed Login' },
                { value: 'Update Content', label: 'Update Content' },
                { value: 'Create User', label: 'Create User' },
                { value: 'Backup', label: 'Backup' },
              ],
              onChange: (v) => {
                setActionFilter(v);
                table.resetPage();
              },
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setDateRange('Last 30 Days');
            setRoleFilter('All');
            setActionFilter('All');
            table.resetPage();
          }}
        />

        <DataTable
          caption="System activity and security logs"
          rows={table.visibleRows}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `${r.date} ${r.time} ${r.action}`}
          onResetFilters={() => {
            table.setSearch('');
            setActiveTab('all');
            setDateRange('Last 30 Days');
            setRoleFilter('All');
            setActionFilter('All');
            table.resetPage();
          }}
          columns={[
            {
              key: 'dateTime',
              header: 'Date & Time',
              render: (r) => (
                <div className="flex items-center gap-2.5 whitespace-nowrap">
                  {logIcon(r)}
                  <div className="leading-tight text-slate-700">
                    <p>{r.date}</p>
                    <p className="text-[10.5px] text-slate-400">{r.time}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'user',
              header: 'User',
              render: (r) => <span className="font-semibold text-slate-800">{r.user}</span>,
            },
            {
              key: 'role',
              header: 'Role',
              render: (r) => <span className="text-slate-600">{r.role}</span>,
            },
            {
              key: 'action',
              header: 'Action',
              render: (r) => (
                <span
                  className={
                    r.actionDanger ? 'font-bold text-rose-600' : 'font-medium text-slate-700'
                  }
                >
                  {r.action}
                </span>
              ),
            },
            {
              key: 'details',
              header: 'Details',
              render: (r) => <span className="text-slate-600">{r.details}</span>,
            },
            {
              key: 'ip',
              header: 'IP Address',
              render: (r) => (
                <span className="text-slate-600 font-mono text-[11px]">{r.ipAddress}</span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => (
                <Badge tone={r.status === 'Success' ? 'green' : 'red'}>{r.status}</Badge>
              ),
            },
          ]}
          rowActions={(r) => [
            {
              label: 'Inspect Log Payload',
              onClick: () => notify(`Log ${r.id}: ${r.details}`),
            },
            {
              label: 'Block IP Address',
              danger: true,
              onClick: () => notify(`IP ${r.ipAddress} added to firewall blocklist.`),
            },
          ]}
        />

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="log entries"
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

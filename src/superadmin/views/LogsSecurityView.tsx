import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Copy,
  Database,
  Download,
  FileText,
  Filter,
  Info,
  Landmark,
  Lock,
  LogIn,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { superadminApi } from '../services/superadminApi';
import { useTableControls } from '../controllers/useTableControls';
import { initialSecurityLogs, SecurityLogRecord } from '../models/superadminModel';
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

type DateRangeKey = 'All Time' | 'Last 30 Days' | 'Last 7 Days' | 'Today';
type ChartRangeKey = 'Last 7 Days' | 'Last 14 Days' | 'Last 30 Days';

function parseLogTimestamp(dateStr: string): number | null {
  if (!dateStr) return null;
  if (/^today$/i.test(dateStr.trim())) return Date.now();
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? null : parsed;
}

function matchesDateRange(dateStr: string, range: DateRangeKey): boolean {
  if (range === 'All Time') return true;
  const ts = parseLogTimestamp(dateStr);
  if (ts === null) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (range === 'Today') return ts >= startOfToday;
  const days = range === 'Last 7 Days' ? 7 : 30;
  return ts >= startOfToday - (days - 1) * 86_400_000;
}

export const LogsSecurityView: React.FC = () => {
  const notify = useToast();
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const [logs, setLogs] = useState<SecurityLogRecord[]>(initialSecurityLogs);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [liveCount, setLiveCount] = useState(0);
  const [activeTab, setActiveTab] = useState<LogTab>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('All Time');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [loginChartRange, setLoginChartRange] = useState<ChartRangeKey>('Last 7 Days');
  const [selectedLog, setSelectedLog] = useState<SecurityLogRecord | null>(null);

  const fetchLogs = useCallback(async (showToast = false) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await superadminApi.getSecurityLogs();
      if (!res?.success || !Array.isArray(res.data)) {
        throw new Error(res?.message || 'Failed to load security logs.');
      }
      const liveRows = res.data as SecurityLogRecord[];
      setLiveCount(liveRows.length);
      setLogs(() => {
        const liveIds = new Set(liveRows.map((r) => r.id));
        const fallbackRows = initialSecurityLogs.filter((l) => !liveIds.has(l.id));
        return [...liveRows, ...fallbackRows];
      });
      if (showToast) {
        notifyRef.current(`Refreshed security logs (${liveRows.length} live record(s)).`, 'success');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load security logs.';
      setLoadError(msg);
      if (showToast) notifyRef.current(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLogs(false);
  }, [fetchLogs]);

  useEffect(() => {
    if (!selectedLog) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedLog(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLog]);

  const institutionOptions = useMemo(() => {
    const names = Array.from(
      new Set(logs.map((l) => String(l.institutionName || '').trim()).filter(Boolean))
    ).sort();
    return [{ value: 'All', label: 'All Institutions' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [logs]);

  const roleOptions = useMemo(() => {
    const roles = Array.from(new Set(logs.map((l) => l.role).filter(Boolean))).sort();
    return [{ value: 'All', label: 'All Roles' }, ...roles.map((r) => ({ value: r, label: r }))];
  }, [logs]);

  const actionOptions = useMemo(() => {
    const actions = Array.from(new Set(logs.map((l) => l.action).filter(Boolean))).sort();
    return [
      { value: 'All', label: 'All Actions' },
      ...actions.map((a) => ({ value: a, label: a })),
    ];
  }, [logs]);

  const tabCounts = useMemo(() => {
    return {
      all: logs.length,
      'Login History': logs.filter((l) => l.tabGroup === 'Login History').length,
      'Security Events': logs.filter((l) => l.tabGroup === 'Security Events').length,
      'Access Control': logs.filter((l) => l.tabGroup === 'Access Control').length,
      'Audit Trail': logs.filter((l) => l.tabGroup === 'Audit Trail').length,
    };
  }, [logs]);

  const stats = useMemo(() => {
    const total = logs.length;
    const uniqueUsers = new Set(logs.map((l) => l.user)).size;
    const securityEvents = logs.filter((l) => l.tabGroup === 'Security Events').length;
    const failedLogins = logs.filter((l) =>
      /fail|denied|invalid/i.test(`${l.action} ${l.details} ${l.status}`),
    ).length;
    const successCount = logs.filter((l) => l.status === 'Success').length;
    const successRate = total > 0 ? Math.round((successCount / total) * 100) : 100;
    return { total, uniqueUsers, securityEvents, failedLogins, successRate };
  }, [logs]);

  const recentAlerts = useMemo(() => {
    return logs
      .filter((l) => l.tabGroup === 'Security Events' || l.status !== 'Success' || l.actionDanger)
      .slice(0, 5);
  }, [logs]);

  const activitySeries = useMemo(() => {
    const totalDays =
      loginChartRange === 'Last 7 Days' ? 7 : loginChartRange === 'Last 14 Days' ? 14 : 30;
    const bucketSize = loginChartRange === 'Last 7 Days' ? 1 : loginChartRange === 'Last 14 Days' ? 2 : 5;
    const bucketCount = Math.ceil(totalDays / bucketSize);

    const parsedTs = logs
      .map((l) => parseLogTimestamp(l.date))
      .filter((ts): ts is number => ts !== null);
    const anchorMs = parsedTs.length > 0 ? Math.max(...parsedTs) : Date.now();
    const anchorDate = new Date(anchorMs);
    const anchorDayStart = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      anchorDate.getDate(),
    ).getTime();
    const windowStart = anchorDayStart - (totalDays - 1) * 86_400_000;

    const values = new Array<number>(bucketCount).fill(0);
    const xLabels: { index: number; label: string }[] = [];

    for (let i = 0; i < bucketCount; i++) {
      const start = new Date(windowStart + i * bucketSize * 86_400_000);
      xLabels.push({
        index: i,
        label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }

    for (const ts of parsedTs) {
      if (ts < windowStart || ts > anchorDayStart + 86_400_000) continue;
      const dayOffset = Math.floor((ts - windowStart) / 86_400_000);
      const bucketIdx = Math.min(bucketCount - 1, Math.max(0, Math.floor(dayOffset / bucketSize)));
      values[bucketIdx] += 1;
    }

    const maxVal = Math.max(4, ...values);
    const yMax = Math.ceil(maxVal / 4) * 4;
    return { values, xLabels, yMax };
  }, [logs, loginChartRange]);

  const table = useTableControls({
    rows: logs,
    getRowId: (r) => r.id,
    initialPageSize: 8,
    matches: (row, q) => {
      if (activeTab !== 'all' && row.tabGroup !== activeTab) return false;
      if (!matchesDateRange(row.date, dateRange)) return false;
      if (institutionFilter !== 'All' && (row.institutionName || '') !== institutionFilter) return false;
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

  const copyIpAddress = async (ip: string) => {
    try {
      await navigator.clipboard.writeText(ip);
      notify(`Copied IP address ${ip}.`, 'success');
    } catch {
      notify(`IP Address: ${ip}`, 'info');
    }
  };

  const filterByIp = (ip: string) => {
    setSelectedLog(null);
    table.setSearch(ip);
    table.resetPage();
    notify(`Filtered logs by IP ${ip}.`, 'info');
  };

  const exportLogsCsv = () => {
    const rows = table.filteredRows;
    if (rows.length === 0) {
      notify('No log entries match the current filters.', 'info');
      return;
    }
    downloadCsv(
      'elingway-security-logs.csv',
      ['Date', 'Time', 'User', 'Role', 'Action', 'Details', 'IP Address', 'Status'],
      rows.map((r) => [
        r.date,
        r.time,
        r.user,
        r.role,
        r.action,
        r.details,
        r.ipAddress,
        r.status,
      ]),
    );
    notify(`Exported ${rows.length} log entries to CSV.`, 'success');
  };

  const logIcon = (row: SecurityLogRecord) => {
    const toneStyle = toneClasses[row.iconTone] ?? toneClasses.blue;
    const cls = `w-6 h-6 rounded-lg flex items-center justify-center shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5 ${toneStyle.tile}`;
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
      case 'file':
      default:
        return (
          <span className={cls}>
            <FileText />
          </span>
        );
    }
  };

  const activeFilterCount =
    (dateRange !== 'All Time' ? 1 : 0) +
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
              label: 'Security Events',
              withArrow: false,
              onClick: () => {
                setActiveTab('Security Events');
                table.resetPage();
              },
            }}
          >
            <div
              className={`p-3 rounded-xl border flex items-center gap-3 ${
                stats.failedLogins > 0
                  ? 'bg-amber-50/80 border-amber-200'
                  : 'bg-emerald-50/80 border-emerald-100'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 ${
                  stats.failedLogins > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              >
                {stats.failedLogins > 0 ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </span>
              <div>
                <p
                  className={`text-xs font-extrabold ${
                    stats.failedLogins > 0 ? 'text-amber-800' : 'text-emerald-700'
                  }`}
                >
                  {stats.failedLogins > 0 ? 'Review Security Alerts' : 'System Secure'}
                </p>
                <p className="text-[10.5px] text-slate-600">
                  {stats.failedLogins > 0
                    ? `${stats.failedLogins} failed/denied event(s) recorded`
                    : 'No failed access attempts recorded'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <Database className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Live DB Logs</p>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {loadError ? 'Offline' : `${liveCount} synced`}
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Success Rate</p>
                  <p className="font-bold text-emerald-600 mt-0.5">{stats.successRate}%</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Failed Access</p>
                  <p className="font-bold text-slate-800 mt-0.5">{stats.failedLogins}</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2 min-w-0">
                <Users className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Active Actors</p>
                  <p className="font-bold text-slate-800 mt-0.5">{stats.uniqueUsers}</p>
                </div>
              </div>
            </div>
          </Panel>

          {/* Activity Volume */}
          <Panel
            title="Activity Volume"
            headerRight={
              <SelectField
                label="Activity range"
                hideLabel
                value={loginChartRange}
                options={[
                  { value: 'Last 7 Days', label: 'Last 7 Days' },
                  { value: 'Last 14 Days', label: 'Last 14 Days' },
                  { value: 'Last 30 Days', label: 'Last 30 Days' },
                ]}
                onChange={(v) => setLoginChartRange(v as ChartRangeKey)}
                className="w-[115px]"
              />
            }
          >
            <LineChart
              showLegend={false}
              height={145}
              series={[
                {
                  label: 'Events',
                  tone: 'blue',
                  values: activitySeries.values,
                },
              ]}
              xLabels={activitySeries.xLabels}
              yMax={activitySeries.yMax}
              ySteps={4}
            />
          </Panel>

          {/* Recent Security Events */}
          <Panel
            title="Recent Security Events"
            action={{
              label: 'View All',
              withArrow: false,
              onClick: () => {
                setActiveTab('Security Events');
                table.resetPage();
              },
            }}
          >
            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No security alerts in current logs.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentAlerts.map((ev) => {
                  const isDanger = ev.status !== 'Success' || ev.actionDanger;
                  const tone = isDanger ? 'red' : 'amber';
                  return (
                    <li key={ev.id} className="py-2 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(ev)}
                        className="w-full text-left flex items-start justify-between gap-2 p-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${toneClasses[tone].tile}`}
                            aria-hidden
                          >
                            {isDanger ? (
                              <AlertTriangle className="w-4 h-4" />
                            ) : (
                              <Info className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0 text-[11px]">
                            <p className="font-bold text-slate-800 leading-snug truncate">
                              {ev.action}
                            </p>
                            <p className="text-slate-500 text-[10.5px] truncate">
                              {ev.user} · {ev.ipAddress}
                            </p>
                            <p className="text-slate-400 text-[10px]">
                              {ev.date} {ev.time}
                            </p>
                          </div>
                        </div>
                        <Badge tone={tone}>{isDanger ? 'Alert' : 'Notice'}</Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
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

      {loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
          <span>Could not sync live audit logs ({loadError}). Showing cached baseline logs.</span>
          <button
            type="button"
            onClick={() => void fetchLogs(true)}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Log Entries',
            value: stats.total.toLocaleString('en-US'),
            icon: <FileText />,
            tone: 'blue',
          },
          {
            label: 'Unique Users',
            value: stats.uniqueUsers.toLocaleString('en-US'),
            icon: <Users />,
            tone: 'green',
          },
          {
            label: 'Security Events',
            value: stats.securityEvents.toLocaleString('en-US'),
            icon: <ShieldCheck />,
            tone: 'amber',
          },
          {
            label: 'Failed Login Attempts',
            value: stats.failedLogins.toLocaleString('en-US'),
            icon: <AlertTriangle />,
            tone: 'red',
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabBar
            ariaLabel="Filter security logs by category"
            tabs={[
              { key: 'all', label: `Activity Logs (${tabCounts.all})`, icon: <FileText /> },
              {
                key: 'Login History',
                label: `Login History (${tabCounts['Login History']})`,
                icon: <Lock />,
              },
              {
                key: 'Security Events',
                label: `Security Events (${tabCounts['Security Events']})`,
                icon: <ShieldCheck />,
              },
              {
                key: 'Access Control',
                label: `Access Control (${tabCounts['Access Control']})`,
                icon: <Users />,
              },
              {
                key: 'Audit Trail',
                label: `Audit Trail (${tabCounts['Audit Trail']})`,
                icon: <ClipboardList />,
              },
            ]}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              table.resetPage();
            }}
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchLogs(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={exportLogsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Export CSV
            </button>
          </div>
        </div>

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search logs by user, action, or IP address...',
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
              id: 'dateRange',
              label: 'Date Range',
              value: dateRange,
              options: [
                { value: 'All Time', label: 'All Time' },
                { value: 'Last 30 Days', label: 'Last 30 Days' },
                { value: 'Last 7 Days', label: 'Last 7 Days' },
                { value: 'Today', label: 'Today' },
              ],
              onChange: (v) => {
                setDateRange(v as DateRangeKey);
                table.resetPage();
              },
            },
            {
              id: 'role',
              label: 'User Role',
              value: roleFilter,
              options: roleOptions,
              onChange: (v) => {
                setRoleFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'action',
              label: 'Action Type',
              value: actionFilter,
              options: actionOptions,
              onChange: (v) => {
                setActionFilter(v);
                table.resetPage();
              },
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setDateRange('All Time');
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
          activeRowId={selectedLog?.id ?? null}
          onRowClick={(r) => setSelectedLog(r)}
          onResetFilters={() => {
            table.setSearch('');
            setActiveTab('all');
            setDateRange('All Time');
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
              label: 'Inspect Log Details',
              onClick: () => setSelectedLog(r),
            },
            {
              label: 'Filter by IP Address',
              onClick: () => filterByIp(r.ipAddress),
            },
            {
              label: 'Copy IP Address',
              onClick: () => void copyIpAddress(r.ipAddress),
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

      {/* Log Detail Modal */}
      {selectedLog ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-detail-title"
          onClick={() => setSelectedLog(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={selectedLog.status === 'Success' ? 'green' : 'red'}>
                    {selectedLog.status}
                  </Badge>
                  <Badge tone="blue">{selectedLog.tabGroup}</Badge>
                  <span className="text-[11px] font-mono text-slate-400">{selectedLog.id}</span>
                </div>
                <h3
                  id="log-detail-title"
                  className="text-base font-extrabold text-[#111C4E] mt-1.5"
                >
                  {selectedLog.action}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selectedLog.date} at {selectedLog.time}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close log details"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                <p className="text-[10.5px] text-slate-500">Actor</p>
                <p className="font-bold text-slate-800 mt-0.5">{selectedLog.user}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                <p className="text-[10.5px] text-slate-500">Role</p>
                <p className="font-bold text-slate-800 mt-0.5">{selectedLog.role}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 col-span-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10.5px] text-slate-500">IP Address</p>
                  <p className="font-mono font-bold text-slate-800 mt-0.5">
                    {selectedLog.ipAddress}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void copyIpAddress(selectedLog.ipAddress)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => filterByIp(selectedLog.ipAddress)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-[11px] font-bold text-blue-700 cursor-pointer"
                  >
                    <Filter className="w-3 h-3" />
                    Filter IP
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {selectedLog.details || 'No additional payload recorded.'}
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </SuperadminPage>
  );
};

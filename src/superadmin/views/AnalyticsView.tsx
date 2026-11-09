import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  ChartColumn,
  Clock,
  Database,
  FileText,
  GraduationCap,
  Mic,
  RotateCcw,
  Server,
  Users,
} from 'lucide-react';
import {
  analyticsActivityTrend,
  analyticsAssessmentPerformance,
  analyticsContentUsage,
  analyticsEnrollmentTrend,
  analyticsPlatformAccess,
  analyticsRoleDistribution,
  analyticsTopContentItems,
  analyticsTopInstitutions,
} from '../models/superadminModel';
import {
  Avatar,
  Badge,
  ComboBarLineChart,
  DonutChart,
  GroupedBarChart,
  KpiGrid,
  LineChart,
  PageHero,
  Panel,
  SelectField,
  toneClasses,
  useToast,
} from './ui';

export const AnalyticsView: React.FC = () => {
  const notify = useToast();
  const [dateRange, setDateRange] = useState('Mar 1, 2025 - Mar 31, 2025');
  const [institutionFilter, setInstitutionFilter] = useState('All Institutions');
  const [programFilter, setProgramFilter] = useState('All Programs');
  const [roleFilter, setRoleFilter] = useState('All User Roles');
  const [contentFilter, setContentFilter] = useState('All Content Types');
  const [enrollmentProgram, setEnrollmentProgram] = useState('All Programs');

  const isFiltered =
    dateRange !== 'Mar 1, 2025 - Mar 31, 2025' ||
    institutionFilter !== 'All Institutions' ||
    programFilter !== 'All Programs' ||
    roleFilter !== 'All User Roles' ||
    contentFilter !== 'All Content Types';

  const scale = useMemo(() => {
    let factor = 1;
    if (dateRange.startsWith('Feb')) factor *= 0.88;
    else if (dateRange.startsWith('Jan')) factor *= 2.65;
    if (institutionFilter === 'USH') factor *= 0.24;
    else if (institutionFilter === 'SMAK PNK') factor *= 0.17;
    else if (institutionFilter === 'Global Language Center') factor *= 0.14;
    if (programFilter !== 'All Programs') factor *= 0.52;
    if (roleFilter === 'Learners') factor *= 0.68;
    else if (roleFilter === 'Tutors') factor *= 0.12;
    if (contentFilter !== 'All Content Types') factor *= 0.38;
    return factor;
  }, [dateRange, institutionFilter, programFilter, roleFilter, contentFilter]);

  const kpiValues = useMemo(() => {
    const fmt = (n: number) => Math.max(1, Math.round(n * scale)).toLocaleString('en-US');
    return {
      totalUsers: fmt(1428),
      activeLearners: fmt(1316),
      totalPrograms: String(
        programFilter !== 'All Programs' ? 1 : Math.max(1, Math.round(48 * Math.min(1, scale * 1.2))),
      ),
      totalContent: fmt(12846),
      totalAssessments: fmt(24320),
    };
  }, [scale, programFilter]);

  const filteredActivityTrend = useMemo(
    () => ({
      totalUsers: analyticsActivityTrend.totalUsers.map((v) => Math.round(v * scale)),
      activeLearners: analyticsActivityTrend.activeLearners.map((v) => Math.round(v * scale)),
      activeTutors: analyticsActivityTrend.activeTutors.map((v) => Math.round(v * scale)),
      xLabels: analyticsActivityTrend.xLabels,
    }),
    [scale],
  );

  const filteredEnrollmentTrend = useMemo(() => {
    const progFactor =
      enrollmentProgram === 'General English Program'
        ? 0.58
        : enrollmentProgram === 'TOEFL ITP Preparation'
          ? 0.34
          : 1;
    return analyticsEnrollmentTrend.values.map((v) => Math.round(v * scale * progFactor));
  }, [scale, enrollmentProgram]);

  const filteredTopInstitutions = useMemo(() => {
    if (institutionFilter === 'All Institutions') return analyticsTopInstitutions;
    return analyticsTopInstitutions.filter((inst) =>
      inst.name.toLowerCase().includes(institutionFilter.toLowerCase()),
    );
  }, [institutionFilter]);

  const filteredTopContent = useMemo(() => {
    if (contentFilter === 'All Content Types') return analyticsTopContentItems;
    return analyticsTopContentItems.filter(
      (item) => item.badge.toLowerCase() === contentFilter.toLowerCase(),
    );
  }, [contentFilter]);

  return (
    <div className="p-3 sm:p-4 space-y-4 bg-[#F8FAFD]">
      {/* Top Row: Hero Banner + Global Filter Box */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8">
          <PageHero
            icon={<ChartColumn />}
            iconTone="purple"
            title="Analytics"
            description="Monitor key platform metrics, user activity, program performance, and system usage to support data-driven decisions."
            image="/image/superadmin/hero-analytics.png"
            imageAlt="Data Insights for a Better Learning Impact"
          />
        </div>

        <div className="xl:col-span-4 bg-white border border-slate-200/70 rounded-2xl p-3 flex flex-col justify-between gap-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="relative">
            <Calendar
              className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none z-10"
              aria-hidden
            />
            <SelectField
              label="Date Range"
              hideLabel
              value={dateRange}
              options={[
                { value: 'Mar 1, 2025 - Mar 31, 2025', label: '    Mar 1, 2025 - Mar 31, 2025' },
                { value: 'Feb 1, 2025 - Feb 28, 2025', label: '    Feb 1, 2025 - Feb 28, 2025' },
                { value: 'Jan 1, 2025 - Mar 31, 2025', label: '    Jan 1, 2025 - Mar 31, 2025' },
              ]}
              onChange={setDateRange}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <SelectField
              label="Institution"
              hideLabel
              value={institutionFilter}
              options={[
                { value: 'All Institutions', label: 'All Institutions' },
                { value: 'USH', label: 'USH' },
                { value: 'SMAK PNK', label: 'SMAK PNK' },
                { value: 'Global Language Center', label: 'Global Language Center' },
              ]}
              onChange={setInstitutionFilter}
            />
            <SelectField
              label="Program"
              hideLabel
              value={programFilter}
              options={[
                { value: 'All Programs', label: 'All Programs' },
                { value: 'General English Program', label: 'General English' },
                { value: 'TOEFL ITP Preparation', label: 'TOEFL ITP' },
              ]}
              onChange={setProgramFilter}
            />
            <SelectField
              label="User Role"
              hideLabel
              value={roleFilter}
              options={[
                { value: 'All User Roles', label: 'All User Roles' },
                { value: 'Learners', label: 'Learners' },
                { value: 'Tutors', label: 'Tutors' },
              ]}
              onChange={setRoleFilter}
            />
            <SelectField
              label="Content Type"
              hideLabel
              value={contentFilter}
              options={[
                { value: 'All Content Types', label: 'All Content Types' },
                { value: 'Video', label: 'Video' },
                { value: 'PDF', label: 'PDF' },
                { value: 'Quiz', label: 'Quiz' },
              ]}
              onChange={setContentFilter}
            />
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setDateRange('Mar 1, 2025 - Mar 31, 2025');
                setInstitutionFilter('All Institutions');
                setProgramFilter('All Programs');
                setRoleFilter('All User Roles');
                setContentFilter('All Content Types');
                setEnrollmentProgram('All Programs');
                notify('Analytics filters reset to global view.', 'info');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Global Filters
            </button>
          )}
        </div>
      </div>

      {/* 5 KPI Cards */}
      <KpiGrid
        columns={5}
        items={[
          {
            label: 'Total Users',
            value: kpiValues.totalUsers,
            icon: <Users />,
            tone: 'blue',
            trend: { direction: 'up', value: '12%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Active Learners',
            value: kpiValues.activeLearners,
            icon: <GraduationCap />,
            tone: 'purple',
            trend: { direction: 'up', value: '15%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Programs',
            value: kpiValues.totalPrograms,
            icon: <BookOpen />,
            tone: 'blue',
            trend: { direction: 'up', value: '9%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Content Items',
            value: kpiValues.totalContent,
            icon: <FileText />,
            tone: 'purple',
            trend: { direction: 'up', value: '8%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Assessments Taken',
            value: kpiValues.totalAssessments,
            icon: <ChartColumn />,
            tone: 'red',
            trend: { direction: 'up', value: '18%', text: 'from last month', tone: 'green' },
          },
        ]}
      />

      {/* Row 1: User Activity Trend, User Distribution by Role, Top Institutions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="User Activity Trend" className="lg:col-span-5">
          <LineChart
            series={[
              { label: 'Total Users', tone: 'blue', values: filteredActivityTrend.totalUsers },
              {
                label: 'Active Learners',
                tone: 'green',
                values: filteredActivityTrend.activeLearners,
              },
              {
                label: 'Active Tutors',
                tone: 'purple',
                values: filteredActivityTrend.activeTutors,
              },
            ]}
            xLabels={filteredActivityTrend.xLabels}
            yMax={2000}
            ySteps={4}
          />
        </Panel>

        <Panel title="User Distribution by Role" className="lg:col-span-4">
          <DonutChart
            centerValue={kpiValues.totalUsers}
            centerLabel="Users"
            slices={analyticsRoleDistribution}
          />
        </Panel>

        <Panel
          title="Top Institutions by Active Users"
          action={{
            label: 'View All',
            withArrow: false,
            onClick: () => notify('Opening full institution activity report...'),
          }}
          className="lg:col-span-3"
        >
          <ol className="space-y-3 text-[11.5px]">
            {filteredTopInstitutions.map((inst) => (
              <li key={inst.rank} className="flex items-center gap-2.5">
                <span className="w-3 text-xs font-bold text-slate-500 tabular-nums">
                  {inst.rank}
                </span>
                <Avatar name={inst.name} src={inst.logo} size="xs" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 truncate">{inst.name}</span>
                    <span className="font-bold text-slate-700 tabular-nums">{inst.users}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 mt-1 overflow-hidden">
                    <div
                      style={{ width: `${inst.barPct}%` }}
                      className={`h-full rounded-full ${toneClasses[inst.tone].dot}`}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      {/* Row 2: Program Enrollment Trend, Content Usage, Top Content Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel
          title="Program Enrollment Trend"
          headerRight={
            <SelectField
              label="Program filter"
              hideLabel
              value={enrollmentProgram}
              options={[
                { value: 'All Programs', label: 'All Programs' },
                { value: 'General English Program', label: 'General English' },
                { value: 'TOEFL ITP Preparation', label: 'TOEFL ITP' },
              ]}
              onChange={setEnrollmentProgram}
              className="w-[125px]"
            />
          }
          className="lg:col-span-5"
        >
          <LineChart
            showLegend={false}
            series={[
              {
                label: 'Enrollments',
                tone: 'green',
                values: filteredEnrollmentTrend,
              },
            ]}
            xLabels={analyticsEnrollmentTrend.xLabels}
            yMax={1200}
            ySteps={4}
          />
        </Panel>

        <Panel title="Content Usage" className="lg:col-span-4">
          <GroupedBarChart
            seriesLabels={[
              { label: 'Views', tone: 'blue' },
              { label: 'Completions', tone: 'green' },
              { label: 'Downloads', tone: 'purple' },
            ]}
            groups={analyticsContentUsage}
            yMax={8000}
            ySteps={4}
          />
        </Panel>

        <Panel
          title="Top Content Items"
          action={{
            label: 'View All',
            withArrow: false,
            onClick: () => notify('Opening full content engagement report...'),
          }}
          className="lg:col-span-3"
        >
          <ol className="space-y-2.5 text-[11px]">
            {filteredTopContent.map((item) => (
              <li key={item.rank} className="flex items-center gap-2">
                <span className="w-3 font-bold text-slate-500 tabular-nums">{item.rank}</span>
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt=""
                    aria-hidden
                    className="w-9 h-6 rounded object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <span className="w-9 h-6 rounded bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Mic className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="flex-1 min-w-0 font-semibold text-slate-800 truncate">
                  {item.title}
                </span>
                <Badge tone={item.tone}>{item.badge}</Badge>
                <span className="text-[10.5px] text-slate-500 whitespace-nowrap tabular-nums">
                  {item.metric}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      {/* Row 3: Assessment Performance, Platform Access, System Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Assessment Performance" className="lg:col-span-5">
          <ComboBarLineChart
            barLabel="Average Score"
            lineLabel="Completion Rate"
            items={analyticsAssessmentPerformance}
          />
        </Panel>

        <Panel title="Platform Access" className="lg:col-span-4">
          <DonutChart
            centerValue="24,320"
            centerLabel="Total Sessions"
            slices={analyticsPlatformAccess}
          />
        </Panel>

        <Panel title="System Overview" className="lg:col-span-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Server className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 leading-tight truncate">System Uptime</p>
                <p className="text-xs sm:text-sm font-extrabold text-[#111C4E] whitespace-nowrap">99.8%</p>
                <p className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                  <ArrowUp className="w-2.5 h-2.5" /> 0.1%
                </p>
              </div>
            </div>

            <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 leading-tight truncate">Avg. Response Time</p>
                <p className="text-xs sm:text-sm font-extrabold text-[#111C4E] whitespace-nowrap">320 ms</p>
                <p className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                  <ArrowDown className="w-2.5 h-2.5" /> 12%
                </p>
              </div>
            </div>

            <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Database className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 leading-tight truncate">Storage Usage</p>
                <p className="text-xs sm:text-sm font-extrabold text-[#111C4E] whitespace-nowrap">68%</p>
                <p className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                  <ArrowUp className="w-2.5 h-2.5" /> 4%
                </p>
              </div>
            </div>

            <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 leading-tight truncate">API Requests</p>
                <p className="text-xs sm:text-sm font-extrabold text-[#111C4E] whitespace-nowrap">1.2M</p>
                <p className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                  <ArrowUp className="w-2.5 h-2.5" /> 15%
                </p>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};

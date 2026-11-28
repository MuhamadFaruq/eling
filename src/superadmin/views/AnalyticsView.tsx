import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { LiveGradeReport } from '../../admin/views/components/reports/LiveGradeReport';
import { adminApi } from '../../admin/services/adminApi';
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
  Tone,
  toneClasses,
  useToast,
} from './ui';

type AnalyticsSummary = {
  users: number;
  learners: number;
  programs: number;
  contentItems: number;
  assessmentsTaken: number;
  gradedSubmissions: number;
  submittedExams: number;
  roles: { role: string; count: number }[];
  months: { label: string; submissions: number; exams: number; avgScore: number }[];
  programsDetail: { name: string; learners: number; avgScore: number; completion: number }[];
  contentTypes: { type: string; published: number; completed: number; inProgress: number }[];
  topContent: { title: string; type: string; completed: number }[];
  topClasses: { name: string; program: string; learners: number; avgScore: number }[];
};

const contentLabel = (type: string) => {
  if (type === 'watch_explore') return 'Watch & Explore';
  if (type === 'gamified') return 'Gamified';
  if (type === 'smartbook') return 'Smartbook';
  return type || 'Other';
};

const roleLabel = (role: string) => {
  if (role === 'student') return 'Students';
  if (role === 'tutor') return 'Tutors';
  if (role === 'admin') return 'Admins';
  if (role === 'program_manager') return 'Program managers';
  if (role === 'superadmin') return 'Superadmins';
  return role;
};

const roleTone = (role: string): Tone => {
  if (role === 'student') return 'green';
  if (role === 'tutor') return 'purple';
  if (role === 'superadmin') return 'amber';
  return 'blue';
};

const contentTone = (type: string): Tone => {
  if (type === 'watch_explore') return 'blue';
  if (type === 'gamified') return 'amber';
  if (type === 'smartbook') return 'green';
  return 'purple';
};

function axisMax(values: number[]) {
  return Math.max(4, ...values, 0);
}

export const AnalyticsView: React.FC = () => {
  const notify = useToast();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [programFilter, setProgramFilter] = useState('All Programs');
  const [roleFilter, setRoleFilter] = useState('All User Roles');
  const [contentFilter, setContentFilter] = useState('All Content Types');

  useEffect(() => {
    let active = true;
    adminApi
      .getAnalyticsSummary()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        setSummary(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const months = summary?.months?.length
    ? summary.months
    : Array.from({ length: 6 }, (_, index) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (5 - index));
        return { label: date.toLocaleString('en-US', { month: 'short' }), submissions: 0, exams: 0, avgScore: 0 };
      });

  const programs = summary?.programsDetail || [];
  const visiblePrograms =
    programFilter === 'All Programs'
      ? programs
      : programs.filter((item) => item.name === programFilter);
  const roles = (summary?.roles || []).filter(
    (item) => roleFilter === 'All User Roles' || roleLabel(item.role) === roleFilter
  );
  const contentTypes = (summary?.contentTypes || []).filter(
    (item) => contentFilter === 'All Content Types' || contentLabel(item.type) === contentFilter
  );
  const topContent = (summary?.topContent || []).filter(
    (item) => contentFilter === 'All Content Types' || contentLabel(item.type) === contentFilter
  );
  const topClasses = (summary?.topClasses || []).filter(
    (item) => programFilter === 'All Programs' || item.program === programFilter
  );

  const isFiltered =
    programFilter !== 'All Programs' ||
    roleFilter !== 'All User Roles' ||
    contentFilter !== 'All Content Types';

  const kpiValues = {
    totalUsers: String(summary?.users ?? 0),
    activeLearners: String(summary?.learners ?? 0),
    totalPrograms: String(programFilter === 'All Programs' ? summary?.programs ?? 0 : visiblePrograms.length),
    totalContent: String(summary?.contentItems ?? 0),
    totalAssessments: String(summary?.assessmentsTaken ?? 0),
  };

  const activityValues = {
    submissions: months.map((month) => month.submissions),
    exams: months.map((month) => month.exams),
    scores: months.map((month) => month.avgScore),
    labels: months.map((month, index) => ({ index, label: month.label })),
  };

  const programOptions = useMemo(
    () => [
      { value: 'All Programs', label: 'All Programs' },
      ...programs.map((item) => ({ value: item.name, label: item.name })),
    ],
    [programs]
  );
  const contentOptions = useMemo(
    () => [
      { value: 'All Content Types', label: 'All Content Types' },
      ...(summary?.contentTypes || []).map((item) => ({
        value: contentLabel(item.type),
        label: contentLabel(item.type),
      })),
    ],
    [summary]
  );

  const contentGroups = contentTypes.length
    ? contentTypes.map((item) => ({
        category: contentLabel(item.type),
        values: [item.published, item.completed, item.inProgress],
      }))
    : [{ category: 'None', values: [0, 0, 0] }];
  const contentMax = axisMax(contentGroups.flatMap((group) => group.values));
  const assessmentItems = visiblePrograms.length
    ? visiblePrograms.map((item) => ({
        label: item.name,
        barValue: item.avgScore,
        lineValue: item.completion,
      }))
    : [{ label: 'No scores yet', barValue: 0, lineValue: 0 }];
  const roleSlices = roles.length
    ? roles.map((item) => ({
        label: roleLabel(item.role),
        value: item.count,
        tone: roleTone(item.role),
        primaryText: String(item.count),
      }))
    : [{ label: 'No users', value: 0, tone: 'blue' as Tone, primaryText: '0' }];
  const progressTotal =
    (summary?.contentTypes || []).reduce((sum, item) => sum + item.completed + item.inProgress, 0);
  const completedTotal = (summary?.contentTypes || []).reduce((sum, item) => sum + item.completed, 0);
  const inProgressTotal = (summary?.contentTypes || []).reduce((sum, item) => sum + item.inProgress, 0);

  return (
    <div className="p-3 sm:p-4 space-y-4 bg-[#F8FAFD]">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8">
          <PageHero
            icon={<ChartColumn />}
            iconTone="purple"
            title="Analytics"
            description="Counts and scores on this page come from saved learners, submissions, exams, and published units."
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
              value="Last 6 months"
              options={[{ value: 'Last 6 months', label: '    Last 6 months' }]}
              onChange={() => {}}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <SelectField
              label="Institution"
              hideLabel
              value="This institution"
              options={[{ value: 'This institution', label: 'This institution' }]}
              onChange={() => {}}
            />
            <SelectField
              label="Program"
              hideLabel
              value={programFilter}
              options={programOptions}
              onChange={setProgramFilter}
            />
            <SelectField
              label="User Role"
              hideLabel
              value={roleFilter}
              options={[
                { value: 'All User Roles', label: 'All User Roles' },
                { value: 'Students', label: 'Students' },
                { value: 'Tutors', label: 'Tutors' },
                { value: 'Admins', label: 'Admins' },
              ]}
              onChange={setRoleFilter}
            />
            <SelectField
              label="Content Type"
              hideLabel
              value={contentFilter}
              options={contentOptions}
              onChange={setContentFilter}
            />
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setProgramFilter('All Programs');
                setRoleFilter('All User Roles');
                setContentFilter('All Content Types');
                notify('Analytics filters reset.', 'info');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Global Filters
            </button>
          )}
        </div>
      </div>

      <KpiGrid
        columns={5}
        items={[
          { label: 'Total Users', value: kpiValues.totalUsers, icon: <Users />, tone: 'blue' },
          { label: 'Learners', value: kpiValues.activeLearners, icon: <GraduationCap />, tone: 'purple' },
          { label: 'Programs', value: kpiValues.totalPrograms, icon: <BookOpen />, tone: 'blue' },
          { label: 'Published Units', value: kpiValues.totalContent, icon: <FileText />, tone: 'purple' },
          { label: 'Submissions and Exams', value: kpiValues.totalAssessments, icon: <ChartColumn />, tone: 'red' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Recorded Work by Month" className="lg:col-span-5">
          <LineChart
            series={[
              { label: 'Submissions', tone: 'blue', values: activityValues.submissions },
              { label: 'Submitted exams', tone: 'green', values: activityValues.exams },
            ]}
            xLabels={activityValues.labels}
            yMax={axisMax([...activityValues.submissions, ...activityValues.exams])}
            ySteps={4}
          />
        </Panel>

        <Panel title="Users by Role" className="lg:col-span-4">
          <DonutChart
            centerValue={String(roles.reduce((sum, item) => sum + item.count, 0))}
            centerLabel="Users"
            slices={roleSlices}
          />
        </Panel>

        <Panel title="Classes by Average Score" className="lg:col-span-3">
          <ol className="space-y-3 text-[11.5px]">
            {topClasses.length === 0 && (
              <li className="text-slate-500">No class scores yet.</li>
            )}
            {topClasses.slice(0, 5).map((item, index) => (
              <li key={item.name} className="flex items-center gap-2.5">
                <span className="w-3 text-xs font-bold text-slate-500 tabular-nums">{index + 1}</span>
                <Avatar name={item.name} size="xs" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                    <span className="font-bold text-slate-700 tabular-nums">{item.avgScore}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 mt-1 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, item.avgScore)}%` }}
                      className={`h-full rounded-full ${toneClasses.blue.dot}`}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Monthly Average Score" className="lg:col-span-5">
          <LineChart
            showLegend={false}
            series={[{ label: 'Average score', tone: 'green', values: activityValues.scores }]}
            xLabels={activityValues.labels}
            yMax={100}
            ySteps={4}
          />
        </Panel>

        <Panel title="Published Content" className="lg:col-span-4">
          <GroupedBarChart
            seriesLabels={[
              { label: 'Published', tone: 'blue' },
              { label: 'Completed', tone: 'green' },
              { label: 'In progress', tone: 'purple' },
            ]}
            groups={contentGroups}
            yMax={contentMax}
            ySteps={4}
          />
        </Panel>

        <Panel title="Unit Completions" className="lg:col-span-3">
          <ol className="space-y-2.5 text-[11px]">
            {topContent.length === 0 && <li className="text-slate-500">No published units yet.</li>}
            {topContent.map((item, index) => (
              <li key={item.title} className="flex items-center gap-2">
                <span className="w-3 font-bold text-slate-500 tabular-nums">{index + 1}</span>
                <span className="w-9 h-6 rounded bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Mic className="w-3.5 h-3.5" />
                </span>
                <span className="flex-1 min-w-0 font-semibold text-slate-800 truncate">{item.title}</span>
                <Badge tone={contentTone(item.type)}>{contentLabel(item.type)}</Badge>
                <span className="text-[10.5px] text-slate-500 whitespace-nowrap tabular-nums">
                  {item.completed} done
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <LiveGradeReport onNotify={notify} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel title="Assessment Performance" className="lg:col-span-5">
          <ComboBarLineChart
            barLabel="Average Score"
            lineLabel="Learners with a Score"
            items={assessmentItems}
          />
        </Panel>

        <Panel title="Unit Progress Records" className="lg:col-span-4">
          <DonutChart
            centerValue={String(progressTotal)}
            centerLabel="Records"
            slices={[
              { label: 'Completed', value: completedTotal, tone: 'green', primaryText: String(completedTotal) },
              { label: 'In progress', value: inProgressTotal, tone: 'blue', primaryText: String(inProgressTotal) },
            ]}
          />
        </Panel>

        <Panel title="Saved Totals" className="lg:col-span-3">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Users', value: String(summary?.users ?? 0), icon: <Server className="w-3.5 h-3.5" />, tile: 'bg-emerald-50 text-emerald-600' },
              { label: 'Learners', value: String(summary?.learners ?? 0), icon: <Users className="w-3.5 h-3.5" />, tile: 'bg-violet-50 text-violet-600' },
              { label: 'Graded work', value: String(summary?.gradedSubmissions ?? 0), icon: <Database className="w-3.5 h-3.5" />, tile: 'bg-blue-50 text-blue-600' },
              { label: 'Submitted exams', value: String(summary?.submittedExams ?? 0), icon: <Clock className="w-3.5 h-3.5" />, tile: 'bg-amber-50 text-amber-500' },
            ].map((item) => (
              <div key={item.label} className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2 min-w-0">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.tile}`}>
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500 leading-tight truncate">{item.label}</p>
                  <p className="text-xs sm:text-sm font-extrabold text-[#111C4E] whitespace-nowrap">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};

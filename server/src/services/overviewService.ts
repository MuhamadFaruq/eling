import { pool } from '../config/db.ts';

function formatRelativeTime(value: unknown): string {
  if (!value) return 'Recently';
  const dt = new Date(String(value));
  if (Number.isNaN(dt.getTime())) return String(value);
  const diffMs = Math.max(0, Date.now() - dt.getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function mapAuditResourceToActivityType(
  resource: unknown
): 'cohort' | 'schedule' | 'enrollment' | 'assessment' | 'tutor' | 'settings' {
  const res = String(resource || '').toUpperCase();
  if (res.includes('CLASS') || res.includes('SCHEDULE') || res.includes('RECURRING')) {
    return 'schedule';
  }
  if (res.includes('LEARNER') || res.includes('PAYMENT') || res.includes('ENROLL')) {
    return 'enrollment';
  }
  if (res.includes('ASSESS') || res.includes('QUIZ') || res.includes('EXAM') || res.includes('GRADE')) {
    return 'assessment';
  }
  if (res.includes('TUTOR') || res.includes('TEACHER')) {
    return 'tutor';
  }
  if (res.includes('PROGRAM') || res.includes('COURSE') || res.includes('ANNOUNCE')) {
    return 'cohort';
  }
  return 'settings';
}

function formatAuditTitle(action: unknown, resource: unknown): string {
  const act = String(action || 'UPDATE').toUpperCase();
  const res = String(resource || 'SYSTEM')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const verb =
    act === 'CREATE'
      ? 'Created'
      : act === 'DELETE'
        ? 'Removed'
        : act === 'LOGIN'
          ? 'Signed in'
          : 'Updated';
  return `${verb} ${res}`;
}

function parseDateBadge(rawDate: unknown): { month: string; day: string } | null {
  const text = String(rawDate || '').trim();
  if (!text) return null;
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      month: parsed.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      day: String(parsed.getDate()).padStart(2, '0'),
    };
  }
  const m = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})\b/i);
  if (m) {
    return {
      month: m[1]!.slice(0, 3).toUpperCase(),
      day: String(Number(m[2])).padStart(2, '0'),
    };
  }
  return null;
}

function matchesProgram(
  candidate: unknown,
  progName: string,
  progCode: string
): boolean {
  const lp = String(candidate || '').trim().toLowerCase();
  if (!lp) return false;
  if (lp === progName) return true;
  if (progCode.length >= 3 && lp.includes(progCode)) return true;
  if (progName.length >= 4 && lp.includes(progName.replace(/\s+program$/i, ''))) return true;
  return false;
}

export const overviewService = {
  async getDashboardData(institutionId?: number) {
    const scoped = typeof institutionId === 'number' && Number.isFinite(institutionId) && institutionId > 0;
    const whereInst = scoped ? 'WHERE COALESCE(institution_id, 1) = ?' : '';
    const params = scoped ? [institutionId] : [];

    // 1. Parallelized live queries across relational tables
    const [
      [programs],
      [learnerRows],
      [classRows],
      [auditRows],
      [fallbackActivities],
      [assessmentRows],
      [calendarRows],
      [milestoneRows],
    ]: any = await Promise.all([
      pool.query(`SELECT * FROM programs ${whereInst} ORDER BY id ASC LIMIT 200`, params),
      pool.query(
        `SELECT program, status, progress, COALESCE(institution_id, 1) AS institution_id FROM learners ${whereInst}`,
        params
      ),
      pool.query(
        `SELECT program, status, COALESCE(institution_id, 1) AS institution_id FROM classes ${whereInst}`,
        params
      ),
      pool
        .query(
          `SELECT id, user_name, action, resource, details, created_at
           FROM audit_logs
           ${whereInst}
           ORDER BY id DESC
           LIMIT 12`,
          params
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT * FROM recent_activities ${whereInst} ORDER BY created_at DESC, id DESC LIMIT 8`,
          params
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, title, type, program, class_name, due_date, status
           FROM assessments
           ${scoped ? "WHERE COALESCE(institution_id, 1) = ? AND status IN ('Active', 'Scheduled')" : "WHERE status IN ('Active', 'Scheduled')"}
           ORDER BY id DESC
           LIMIT 8`,
          params
        )
        .catch(() => [[]]),
      pool
        .query(
          `SELECT id, title, event_type, start_date, end_date, notes
           FROM academic_calendar_events
           ${whereInst}
           ORDER BY start_date ASC, id DESC
           LIMIT 8`,
          params
        )
        .catch(() => [[]]),
      pool
        .query(`SELECT * FROM milestones ${whereInst} ORDER BY id ASC LIMIT 8`, params)
        .catch(() => [[]]),
    ]);

    // 2. Deduplicate/aggregate programs cleanly when viewing across all campuses
    const normalizedPrograms: Array<{
      id: string;
      code: string;
      name: string;
      period: string;
      status: 'Active' | 'Planning';
      tag: string;
      badgeBg: string;
      description: string;
      learners: number;
      classesCount: number;
      progress: number;
    }> = [];

    const seenKeys = new Map<string, number>();
    for (const p of programs as any[]) {
      const progName = String(p.name || '').trim();
      const progCode = String(p.code || '').trim();
      const key = scoped
        ? String(p.id)
        : (progCode || progName).toLowerCase();

      if (seenKeys.has(key)) continue;
      seenKeys.set(key, normalizedPrograms.length);

      const lowerName = progName.toLowerCase();
      const lowerCode = progCode.toLowerCase();

      const matchedLearners = (learnerRows as any[]).filter((l) =>
        matchesProgram(l.program, lowerName, lowerCode)
      );
      const matchedClasses = (classRows as any[]).filter((c) =>
        matchesProgram(c.program, lowerName, lowerCode)
      );

      const liveLearners = matchedLearners.length;
      const liveProgress =
        liveLearners > 0
          ? Math.round(
              matchedLearners.reduce((s, l) => s + Number(l.progress || 0), 0) / liveLearners
            )
          : 0;

      normalizedPrograms.push({
        id: String(p.id),
        code: progCode,
        name: progName,
        period: String(p.period || '2026 Academic Year'),
        status: String(p.status || 'Active') === 'Planning' ? 'Planning' : 'Active',
        tag: String(p.tag || 'Core'),
        badgeBg: String(p.badge_bg || 'bg-emerald-600'),
        description: String(p.description || ''),
        learners: liveLearners,
        classesCount: matchedClasses.length,
        progress: liveProgress,
      });
    }

    const totalPrograms = normalizedPrograms.length;
    const activePrograms = normalizedPrograms.filter((p) => p.status === 'Active').length;

    const totalLearners = (learnerRows as any[]).length;
    const activeLearners = (learnerRows as any[]).filter(
      (l) => String(l.status || '').toLowerCase() === 'active'
    ).length;
    const avgProgress =
      totalLearners > 0
        ? Math.round(
            (learnerRows as any[]).reduce((sum, l) => sum + Number(l.progress || 0), 0) /
              totalLearners
          )
        : 0;

    const totalClasses = (classRows as any[]).length;
    const ongoingClasses = (classRows as any[]).filter(
      (c) => String(c.status || '').toLowerCase() === 'ongoing'
    ).length;

    const dynamicStats = [
      {
        id: '1',
        label: 'Active Programs',
        value: String(activePrograms),
        change: `${totalPrograms} total programs`,
        isPositive: activePrograms > 0,
        type: 'programs' as const,
      },
      {
        id: '2',
        label: 'Total Learners',
        value: String(totalLearners),
        change: `${activeLearners} active enrolled`,
        isPositive: activeLearners > 0,
        type: 'learners' as const,
      },
      {
        id: '3',
        label: 'Ongoing Classes',
        value: String(ongoingClasses),
        change: `${totalClasses} total scheduled`,
        isPositive: ongoingClasses > 0,
        type: 'classes' as const,
      },
      {
        id: '4',
        label: 'Average Completion Rate',
        value: `${avgProgress}%`,
        change: `Across ${totalLearners} enrolled learner(s)`,
        isPositive: avgProgress >= 50,
        type: 'completion' as const,
      },
    ];

    // 3. Merge live Upcoming Milestones from academic_calendar_events + active assessments + milestones
    const mergedMilestones: Array<{
      id: string;
      month: string;
      day: string;
      title: string;
      program: string;
      time: string;
      color: 'purple' | 'emerald' | 'amber' | 'blue' | 'pink';
      status: string;
    }> = [];
    const seenTitles = new Set<string>();

    for (const ev of calendarRows as any[]) {
      const title = String(ev.title || '').trim();
      if (!title || seenTitles.has(title.toLowerCase())) continue;
      seenTitles.add(title.toLowerCase());
      const badge = parseDateBadge(ev.start_date) || { month: 'TBD', day: '--' };
      mergedMilestones.push({
        id: `cal-${ev.id}`,
        month: badge.month,
        day: badge.day,
        title,
        program: String(ev.event_type || 'Academic Event')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        time: ev.end_date ? `Until ${String(ev.end_date).slice(0, 10)}` : 'Scheduled Event',
        color: 'blue',
        status: 'Scheduled',
      });
    }

    for (const asmt of assessmentRows as any[]) {
      const title = String(asmt.title || '').trim();
      if (!title || seenTitles.has(title.toLowerCase())) continue;
      seenTitles.add(title.toLowerCase());
      const badge = parseDateBadge(asmt.due_date) || { month: 'LIVE', day: '★' };
      mergedMilestones.push({
        id: `asmt-${asmt.id}`,
        month: badge.month,
        day: badge.day,
        title,
        program: String(asmt.program || asmt.class_name || 'Assessment'),
        time: asmt.due_date ? `Due ${asmt.due_date}` : String(asmt.type || 'Assessment'),
        color: asmt.status === 'Scheduled' ? 'amber' : 'purple',
        status: String(asmt.status || 'Active'),
      });
    }

    for (const m of milestoneRows as any[]) {
      const title = String(m.title || '').trim();
      if (!title || seenTitles.has(title.toLowerCase())) continue;
      seenTitles.add(title.toLowerCase());
      const validColors = new Set(['purple', 'emerald', 'amber', 'blue', 'pink']);
      mergedMilestones.push({
        id: String(m.id),
        month: String(m.month || 'TBD'),
        day: String(m.day || '--'),
        title,
        program: String(m.program || 'General Program'),
        time: String(m.time || 'Scheduled'),
        color: validColors.has(String(m.color)) ? m.color : 'emerald',
        status: String(m.status || 'Upcoming'),
      });
    }

    // 4. Live Recent Activities from audit_logs (fallback to recent_activities only if empty)
    const liveActivities =
      (auditRows as any[]).length > 0
        ? (auditRows as any[]).slice(0, 8).map((log) => ({
            id: `audit-${log.id}`,
            title: formatAuditTitle(log.action, log.resource),
            subtitle: `${String(log.details || '').trim() || 'Platform operation'}${
              log.user_name ? ` · by ${log.user_name}` : ''
            }`,
            time: formatRelativeTime(log.created_at),
            type: mapAuditResourceToActivityType(log.resource),
          }))
        : (fallbackActivities as any[]).slice(0, 8).map((a) => ({
            id: String(a.id),
            title: String(a.title || 'Activity'),
            subtitle: String(a.subtitle || ''),
            time: String(a.time || 'Recently'),
            type: (a.type || 'settings') as
              | 'cohort'
              | 'schedule'
              | 'enrollment'
              | 'assessment'
              | 'tutor'
              | 'settings',
          }));

    return {
      scope: scoped
        ? { mode: 'campus' as const, institutionId }
        : { mode: 'all' as const, institutionId: null },
      stats: dynamicStats,
      programs: normalizedPrograms,
      milestones: mergedMilestones.slice(0, 8),
      activities: liveActivities,
    };
  },
};

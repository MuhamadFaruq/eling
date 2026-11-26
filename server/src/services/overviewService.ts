import { pool } from '../config/db.ts';

export const overviewService = {
  async getDashboardData(institutionId = 1) {
    // 1. Live aggregations scoped by institution_id
    const [programCount]: any = await pool.query(
      'SELECT COUNT(*) as active FROM programs WHERE institution_id = ? AND status = "Active"',
      [institutionId]
    );
    const [learnerCount]: any = await pool.query(
      'SELECT COUNT(*) as total, COALESCE(ROUND(AVG(progress)), 0) as avgProgress FROM learners WHERE institution_id = ?',
      [institutionId]
    );
    const [classCount]: any = await pool.query(
      'SELECT COUNT(*) as ongoing FROM classes WHERE institution_id = ? AND status = "Ongoing"',
      [institutionId]
    );

    const activePrograms = Number(programCount[0]?.active ?? 0);
    const totalLearners = Number(learnerCount[0]?.total ?? 0);
    const ongoingClasses = Number(classCount[0]?.ongoing ?? 0);
    const avgProgress = Number(learnerCount[0]?.avgProgress ?? 0);

    const dynamicStats = [
      {
        id: '1',
        label: 'Active Programs',
        value: String(activePrograms),
        change: '+2 from last semester',
        isPositive: true,
        type: 'programs',
      },
      {
        id: '2',
        label: 'Total Learners',
        value: String(totalLearners),
        change: '+12% from last month',
        isPositive: true,
        type: 'learners',
      },
      {
        id: '3',
        label: 'Ongoing Classes',
        value: String(ongoingClasses),
        change: '+4 from last week',
        isPositive: true,
        type: 'classes',
      },
      {
        id: '4',
        label: 'Average Completion Rate',
        value: `${avgProgress}%`,
        change: '+6% from last semester',
        isPositive: true,
        type: 'completion',
      },
    ];

    // 2. Programs list
    const [programs]: any = await pool.query(
      'SELECT * FROM programs WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );

    // 3. Milestones
    const [milestones]: any = await pool.query(
      'SELECT * FROM milestones WHERE institution_id = ? ORDER BY id ASC LIMIT 200',
      [institutionId]
    );

    // 4. Recent activities
    const [activities]: any = await pool.query(
      'SELECT * FROM recent_activities WHERE institution_id = ? ORDER BY id DESC LIMIT 8',
      [institutionId]
    );

    return {
      stats: dynamicStats,
      programs: programs.map((p: any) => ({
        id: String(p.id),
        code: p.code,
        name: p.name,
        period: p.period,
        learners: p.learners,
        status: p.status,
        progress: p.progress,
        tag: p.tag,
        badgeBg: p.badge_bg,
        description: p.description,
      })),
      milestones: milestones.map((m: any) => ({
        id: String(m.id),
        month: m.month,
        day: m.day,
        title: m.title,
        program: m.program,
        time: m.time,
        color: m.color,
        status: m.status,
      })),
      activities: activities.map((a: any) => ({
        id: String(a.id),
        title: a.title,
        subtitle: a.subtitle,
        time: a.time,
        type: a.type,
      })),
    };
  },
};

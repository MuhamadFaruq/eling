import { pool } from '../config/db.ts';

export const CORE_SKILLS = [
  'Listening',
  'Reading',
  'Speaking',
  'Writing',
  'Vocabulary',
  'Grammar',
] as const;

type SkillRow = {
  skill: string;
  percentage: number;
  earned: number;
  possible: number;
  isClassFocus: boolean;
  classSkillFocus: string | null;
  className: string;
};

export type GradeReportRow = {
  studentEmail: string;
  studentName: string;
  studentId: string;
  className: string;
  program: string;
  classSkillFocus: string | null;
  assignmentAvg: number | null;
  examAvg: number | null;
  overall: number | null;
  gradedCount: number;
  submissionCount: number;
  examCount: number;
  skills: SkillRow[];
};

function emptySkills(classSkillFocus: string | null, className: string): SkillRow[] {
  return CORE_SKILLS.map((skill) => ({
    skill,
    percentage: 0,
    earned: 0,
    possible: 0,
    isClassFocus: Boolean(classSkillFocus) && skill === classSkillFocus,
    classSkillFocus,
    className,
  }));
}

export async function buildGradeReport(
  institutionId: number,
  emails?: string[]
): Promise<GradeReportRow[]> {
  const [learners]: any = await pool.query(
    'SELECT learner_id, name, email, program, class_name FROM learners WHERE institution_id = ? ORDER BY name ASC LIMIT 500',
    [institutionId]
  );
  const [classes]: any = await pool.query(
    'SELECT class_code, name, program, skill_focus, skill_focus_set FROM classes WHERE institution_id = ?',
    [institutionId]
  );
  const [subs]: any = await pool.query(
    `SELECT student_email, student_name, student_id_code, class_code, task_title, task_type, current_score, max_score, status
     FROM student_submissions WHERE institution_id = ?`,
    [institutionId]
  );
  const [exams]: any = await pool.query(
    `SELECT student_email, total_score, skill_breakdown_json
     FROM student_exam_drafts WHERE institution_id = ? AND status IN ('submitted', 'graded')`,
    [institutionId]
  );
  const [roster]: any = await pool.query(
    'SELECT student_id_code, name, email, program, class_code FROM teacher_students WHERE institution_id = ?',
    [institutionId]
  );

  const classByKey = new Map<string, { skill_focus: string | null; name: string; class_code: string }>();
  for (const c of classes) {
    const entry = {
      skill_focus: Number(c.skill_focus_set) ? c.skill_focus || null : null,
      name: c.name,
      class_code: c.class_code,
    };
    if (c.class_code) classByKey.set(String(c.class_code).toLowerCase(), entry);
    if (c.name) classByKey.set(String(c.name).toLowerCase(), entry);
  }

  type Person = {
    email: string;
    name: string;
    studentId: string;
    program: string;
    className: string;
  };
  const people = new Map<string, Person>();
  const remember = (emailRaw: string, person: Person) => {
    const key = emailRaw.toLowerCase();
    if (!key || people.has(key)) return;
    people.set(key, person);
  };

  for (const l of learners) {
    remember(String(l.email || ''), {
      email: l.email,
      name: l.name,
      studentId: l.learner_id || '',
      program: l.program || '',
      className: l.class_name || '',
    });
  }
  for (const r of roster) {
    remember(String(r.email || ''), {
      email: r.email,
      name: r.name,
      studentId: r.student_id_code || '',
      program: r.program || '',
      className: r.class_code || '',
    });
  }

  const subsByEmail = new Map<string, any[]>();
  for (const s of subs) {
    const key = String(s.student_email || '').toLowerCase();
    if (!key) continue;
    if (!subsByEmail.has(key)) subsByEmail.set(key, []);
    subsByEmail.get(key)!.push(s);
    remember(key, {
      email: s.student_email,
      name: s.student_name || s.student_email,
      studentId: s.student_id_code || '',
      program: '',
      className: s.class_code || '',
    });
  }

  const examsByEmail = new Map<string, any[]>();
  for (const exam of exams) {
    const key = String(exam.student_email || '').toLowerCase();
    if (!key) continue;
    if (!examsByEmail.has(key)) examsByEmail.set(key, []);
    examsByEmail.get(key)!.push(exam);
    remember(key, {
      email: exam.student_email,
      name: exam.student_email,
      studentId: '',
      program: '',
      className: '',
    });
  }

  const emailFilter = emails ? new Set(emails.map((e) => e.toLowerCase())) : null;
  const rows: GradeReportRow[] = [];

  for (const [key, person] of people) {
    if (emailFilter && !emailFilter.has(key)) continue;
    const cls = classByKey.get(person.className.toLowerCase());
    const classSkillFocus = cls?.skill_focus || null;
    const skillTotals: Record<string, { earned: number; possible: number }> = {};
    for (const skill of CORE_SKILLS) skillTotals[skill] = { earned: 0, possible: 0 };

    const examList = examsByEmail.get(key) || [];
    const examScores: number[] = [];
    for (const exam of examList) {
      if (exam.total_score != null) examScores.push(Number(exam.total_score));
      if (!exam.skill_breakdown_json) continue;
      try {
        const parsed = JSON.parse(exam.skill_breakdown_json);
        for (const [skillName, value] of Object.entries<any>(parsed)) {
          if (!skillTotals[skillName]) skillTotals[skillName] = { earned: 0, possible: 0 };
          skillTotals[skillName].earned += Number(value?.earned || 0);
          skillTotals[skillName].possible += Number(value?.possible || 0);
        }
      } catch {
        // Skip malformed breakdown rows.
      }
    }

    const subList = subsByEmail.get(key) || [];
    const graded = subList.filter((s) => s.current_score != null);
    const assignmentAvg = graded.length
      ? Math.round(graded.reduce((sum, s) => sum + Number(s.current_score), 0) / graded.length)
      : null;
    const examAvg = examScores.length
      ? Math.round(examScores.reduce((sum, n) => sum + n, 0) / examScores.length)
      : null;
    const parts = [assignmentAvg, examAvg].filter((n): n is number => n != null);
    const overall = parts.length ? Math.round(parts.reduce((sum, n) => sum + n, 0) / parts.length) : null;

    rows.push({
      studentEmail: person.email,
      studentName: person.name,
      studentId: person.studentId,
      className: person.className,
      program: person.program,
      classSkillFocus,
      assignmentAvg,
      examAvg,
      overall,
      gradedCount: graded.length,
      submissionCount: subList.length,
      examCount: examList.length,
      skills: CORE_SKILLS.map((skill) => {
        const totals = skillTotals[skill] || { earned: 0, possible: 0 };
        return {
          skill,
          percentage: totals.possible > 0 ? Math.round((totals.earned / totals.possible) * 100) : 0,
          earned: totals.earned,
          possible: totals.possible,
          isClassFocus: Boolean(classSkillFocus) && skill === classSkillFocus,
          classSkillFocus,
          className: person.className,
        };
      }),
    });
  }

  rows.sort((a, b) => a.studentName.localeCompare(b.studentName));
  return rows;
}

export function gradeReportToCsv(rows: GradeReportRow[]) {
  const headers = [
    'Student',
    'Email',
    'Student ID',
    'Class',
    'Program',
    'Class Skill Focus',
    ...CORE_SKILLS,
    'Assignment Avg',
    'Exam Avg',
    'Overall',
  ];
  const quote = (value: unknown) => {
    const raw = String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    const bySkill = Object.fromEntries(row.skills.map((skill) => [skill.skill, skill.percentage]));
    lines.push(
      [
        row.studentName,
        row.studentEmail,
        row.studentId,
        row.className,
        row.program,
        row.classSkillFocus || 'Not set',
        ...CORE_SKILLS.map((skill) => bySkill[skill] ?? 0),
        row.assignmentAvg ?? '',
        row.examAvg ?? '',
        row.overall ?? '',
      ]
        .map(quote)
        .join(',')
    );
  }
  return lines.join('\n');
}

function monthKey(value: unknown) {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function recentMonths(count = 6) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
    };
  });
}

export async function buildAnalyticsSummary(institutionId: number) {
  const grades = await buildGradeReport(institutionId);
  const [userRows]: any = await pool.query(
    'SELECT role, COUNT(*) AS cnt FROM users WHERE institution_id = ? GROUP BY role',
    [institutionId]
  );
  const [learnerCountRows]: any = await pool.query(
    'SELECT COUNT(*) AS cnt FROM learners WHERE institution_id = ?',
    [institutionId]
  );
  const [programCountRows]: any = await pool.query(
    'SELECT COUNT(*) AS cnt FROM programs WHERE institution_id = ?',
    [institutionId]
  );
  const [contentRows]: any = await pool.query(
    `SELECT content_type, COUNT(*) AS published
     FROM learning_contents WHERE institution_id = ? AND status = 'Published'
     GROUP BY content_type`,
    [institutionId]
  );
  const [progressRows]: any = await pool.query(
    `SELECT c.content_type, p.status, COUNT(*) AS cnt
     FROM student_unit_content_progress p
     JOIN learning_contents c ON c.id = p.content_id
     WHERE p.institution_id = ?
     GROUP BY c.content_type, p.status`,
    [institutionId]
  );
  const [topRows]: any = await pool.query(
    `SELECT c.title, c.content_type, SUM(p.status = 'completed') AS completed
     FROM learning_contents c
     LEFT JOIN student_unit_content_progress p
       ON p.content_id = c.id AND p.institution_id = c.institution_id
     WHERE c.institution_id = ?
     GROUP BY c.id, c.title, c.content_type
     ORDER BY completed DESC, c.title ASC
     LIMIT 5`,
    [institutionId]
  );
  const [subRows]: any = await pool.query(
    `SELECT student_email, created_at, current_score
     FROM student_submissions WHERE institution_id = ?`,
    [institutionId]
  );
  const [examRows]: any = await pool.query(
    `SELECT student_email, updated_at, total_score
     FROM student_exam_drafts WHERE institution_id = ? AND status IN ('submitted', 'graded')`,
    [institutionId]
  );
  const [[lsuUnits], [lsuProgs]]: any = await Promise.all([
    pool
      .query(
        `SELECT id, unit_number, unit_title FROM learnspace_units
         WHERE (institution_id = ? OR institution_id = 1) AND status = 'Published'`,
        [institutionId]
      )
      .catch(() => [[]]),
    pool
      .query(
        `SELECT unit_id, watch_completed, gamified_completed, smartbook_completed
         FROM learnspace_unit_progress WHERE institution_id = ?`,
        [institutionId]
      )
      .catch(() => [[]]),
  ]);

  const months = recentMonths();
  const monthIndex = new Map(months.map((month, index) => [month.key, index]));
  const programByEmail = new Map(
    grades.map((row) => [String(row.studentEmail || '').toLowerCase(), row.program || 'Unassigned'])
  );
  const programMonths = new Map<string, { sum: number; count: number }[]>();
  const ensureProgram = (name: string) => {
    if (!programMonths.has(name)) {
      programMonths.set(
        name,
        months.map(() => ({ sum: 0, count: 0 }))
      );
    }
    return programMonths.get(name)!;
  };
  const addScore = (email: string, when: unknown, score: unknown) => {
    if (score == null) return;
    const index = monthIndex.get(monthKey(when));
    if (index == null) return;
    const program = programByEmail.get(String(email || '').toLowerCase()) || 'Unassigned';
    const bucket = ensureProgram(program)[index]!;
    bucket.sum += Number(score);
    bucket.count += 1;
  };
  for (const row of subRows) addScore(row.student_email, row.created_at, row.current_score);
  for (const row of examRows) addScore(row.student_email, row.updated_at, row.total_score);

  const byProgram = new Map<string, { learners: number; scored: number; scoreSum: number }>();
  for (const row of grades) {
    const name = row.program || 'Unassigned';
    const bucket = byProgram.get(name) || { learners: 0, scored: 0, scoreSum: 0 };
    bucket.learners += 1;
    if (row.overall != null) {
      bucket.scored += 1;
      bucket.scoreSum += row.overall;
    }
    byProgram.set(name, bucket);
    ensureProgram(name);
  }

  const learnerCount = Number(learnerCountRows[0]?.cnt || 0);
  const gradedLearners = grades.filter((row) => row.gradedCount > 0 || row.examCount > 0).length;
  const submittedOnly = grades.filter(
    (row) => row.submissionCount > 0 && row.gradedCount === 0 && row.examCount === 0
  ).length;
  const inactive = Math.max(0, grades.length - gradedLearners - submittedOnly);
  const scored = grades.filter((row) => row.overall != null);
  const averageScore = scored.length
    ? Math.round(scored.reduce((sum, row) => sum + Number(row.overall), 0) / scored.length)
    : 0;
  const assignmentScores = grades.map((row) => row.assignmentAvg).filter((n): n is number => n != null);
  const examScores = grades.map((row) => row.examAvg).filter((n): n is number => n != null);
  const average = (values: number[]) =>
    values.length ? Math.round(values.reduce((sum, n) => sum + n, 0) / values.length) : 0;

  const classBuckets = new Map<string, { learners: number; scoreSum: number; scored: number; program: string }>();
  for (const row of grades) {
    const name = row.className || 'Unassigned';
    const bucket = classBuckets.get(name) || { learners: 0, scoreSum: 0, scored: 0, program: row.program || '' };
    bucket.learners += 1;
    if (row.overall != null) {
      bucket.scored += 1;
      bucket.scoreSum += row.overall;
    }
    if (!bucket.program && row.program) bucket.program = row.program;
    classBuckets.set(name, bucket);
  }

  const contentByType = new Map<string, { published: number; completed: number; inProgress: number }>();
  for (const row of contentRows) {
    contentByType.set(row.content_type, {
      published: Number(row.published || 0),
      completed: 0,
      inProgress: 0,
    });
  }
  for (const row of progressRows) {
    const bucket = contentByType.get(row.content_type) || { published: 0, completed: 0, inProgress: 0 };
    if (row.status === 'completed') bucket.completed += Number(row.cnt || 0);
    if (row.status === 'in-progress') bucket.inProgress += Number(row.cnt || 0);
    contentByType.set(row.content_type, bucket);
  }

  const lsuPublishedCount = Array.isArray(lsuUnits) ? lsuUnits.length : 0;
  if (lsuPublishedCount > 0) {
    for (const modeKey of ['watch_explore', 'gamified', 'smartbook'] as const) {
      const b = contentByType.get(modeKey) || { published: 0, completed: 0, inProgress: 0 };
      b.published += lsuPublishedCount;
      for (const p of lsuProgs || []) {
        const done =
          modeKey === 'watch_explore'
            ? Number(p.watch_completed) === 1
            : modeKey === 'gamified'
              ? Number(p.gamified_completed) === 1
              : Number(p.smartbook_completed) === 1;
        if (done) b.completed += 1;
        else b.inProgress += 1;
      }
      contentByType.set(modeKey, b);
    }
  }

  const monthSubmissionCounts = months.map((month) =>
    subRows.filter((row: any) => monthKey(row.created_at) === month.key).length
  );
  const monthExamCounts = months.map((month) =>
    examRows.filter((row: any) => monthKey(row.updated_at) === month.key).length
  );
  const monthAverages = months.map((month) => {
    const scores = [
      ...subRows
        .filter((row: any) => row.current_score != null && monthKey(row.created_at) === month.key)
        .map((row: any) => Number(row.current_score)),
      ...examRows
        .filter((row: any) => row.total_score != null && monthKey(row.updated_at) === month.key)
        .map((row: any) => Number(row.total_score)),
    ];
    return average(scores);
  });

  const share = (count: number) => (grades.length ? Math.round((count / grades.length) * 100) : 0);

  return {
    users: userRows.reduce((sum: number, row: any) => sum + Number(row.cnt || 0), 0),
    learners: learnerCount,
    programs: Number(programCountRows[0]?.cnt || 0),
    contentItems:
      contentRows.reduce((sum: number, row: any) => sum + Number(row.published || 0), 0) +
      lsuPublishedCount * 3,
    assessmentsTaken: subRows.length + examRows.length,
    gradedSubmissions: subRows.filter((row: any) => row.current_score != null).length,
    submittedExams: examRows.length,
    averageScore,
    assignmentAvg: average(assignmentScores),
    examAvg: average(examScores),
    completionRate: share(gradedLearners),
    roles: userRows.map((row: any) => ({ role: row.role, count: Number(row.cnt || 0) })),
    months: months.map((month, index) => ({
      label: month.label,
      submissions: monthSubmissionCounts[index],
      exams: monthExamCounts[index],
      avgScore: monthAverages[index],
    })),
    programsDetail: [...byProgram.entries()].map(([name, bucket]) => ({
      name,
      learners: bucket.learners,
      avgScore: bucket.scored ? Math.round(bucket.scoreSum / bucket.scored) : 0,
      completion: bucket.learners ? Math.round((bucket.scored / bucket.learners) * 100) : 0,
      points: (programMonths.get(name) || []).map((point) =>
        point.count ? Math.round(point.sum / point.count) : 0
      ),
    })),
    engagement: [
      { label: 'Graded work', count: gradedLearners, percentage: share(gradedLearners) },
      { label: 'Submitted, not graded', count: submittedOnly, percentage: share(submittedOnly) },
      { label: 'No activity', count: inactive, percentage: share(inactive) },
    ],
    contentTypes: [...contentByType.entries()].map(([type, bucket]) => ({ type, ...bucket })),
    topContent: topRows.map((row: any) => ({
      title: row.title,
      type: row.content_type,
      completed: Number(row.completed || 0),
    })),
    topClasses: [...classBuckets.entries()]
      .map(([name, bucket]) => ({
        name,
        program: bucket.program,
        learners: bucket.learners,
        avgScore: bucket.scored ? Math.round(bucket.scoreSum / bucket.scored) : 0,
        completion: bucket.learners ? Math.round((bucket.scored / bucket.learners) * 100) : 0,
      }))
      .sort((a, b) => b.avgScore - a.avgScore || b.learners - a.learners)
      .slice(0, 8),
  };
}

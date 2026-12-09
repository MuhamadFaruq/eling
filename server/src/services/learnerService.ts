import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.ts';
import { getPagination, buildPaginationMeta } from '../utils/pagination.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';
import { invalidateTokenVersionCache } from '../middlewares/auth.ts';

const TEMP_PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

export function generateTempPassword(): string {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += TEMP_PASSWORD_ALPHABET[bytes[i] % TEMP_PASSWORD_ALPHABET.length];
  }
  return `Elw-${suffix}`;
}

export async function generateUniqueLearnerId(
  institutionId: number,
  requestedId?: string
): Promise<string> {
  const cleanRequested = String(requestedId || '').trim();
  if (cleanRequested) {
    const [existing]: any = await pool.query(
      'SELECT id FROM learners WHERE learner_id = ? LIMIT 1',
      [cleanRequested]
    );
    if (existing.length === 0) {
      return cleanRequested;
    }
  }

  const yy = String(new Date().getFullYear()).slice(-2);
  for (let attempt = 0; attempt < 8; attempt++) {
    const num = crypto.randomInt(10000, 99999);
    const candidate = `STD-${institutionId}-${yy}-${num}`;
    const [existing]: any = await pool.query(
      'SELECT id FROM learners WHERE learner_id = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) {
      return candidate;
    }
  }
  return `STD-${institutionId}-${Date.now().toString().slice(-6)}`;
}

function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export async function ensureMasterClass(
  className: string | undefined,
  program: string | undefined,
  institutionId: number
): Promise<{ id: number; name: string } | null> {
  const cleanName = String(className || '').trim();
  if (!cleanName || ['unassigned', 'n/a', '-'].includes(cleanName.toLowerCase())) {
    return null;
  }

  const [rows]: any = await pool.query(
    `SELECT id, name FROM classes
     WHERE COALESCE(institution_id, 1) = ?
       AND (
         LOWER(TRIM(name)) = LOWER(?)
         OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?))
       )
     LIMIT 1`,
    [institutionId, cleanName, cleanName]
  );
  if (rows.length > 0) {
    return { id: Number(rows[0].id), name: String(rows[0].name).trim() };
  }

  const cleanProgram = String(program || '').trim() || 'General Program';
  const [ins]: any = await pool.query(
    `INSERT INTO classes
       (name, program, tutor, schedule_day, schedule_time, mode, enrolled, capacity, status, institution_id)
     VALUES (?, ?, 'Pending Assignment', 'TBA', 'TBA', 'Online', 0, 25, 'Scheduled', ?)`,
    [cleanName, cleanProgram, institutionId]
  );
  const newId = Number(ins.insertId);
  await pool.query('UPDATE classes SET class_code = ? WHERE id = ?', [`CLS-${newId}`, newId]);
  return { id: newId, name: cleanName };
}

export async function syncClassEnrolledCount(
  classId: number | null | undefined,
  className: string | undefined,
  institutionId: number
) {
  const cleanName = String(className || '').trim();
  if (!classId && !cleanName) return;

  let resolvedId = classId ? Number(classId) : null;
  let resolvedName = cleanName;
  let resolvedCode = '';

  if (resolvedId) {
    const [cRows]: any = await pool.query(
      'SELECT id, name, class_code FROM classes WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [resolvedId, institutionId]
    );
    if (cRows[0]) {
      resolvedName = String(cRows[0].name || resolvedName).trim();
      resolvedCode = String(cRows[0].class_code || '').trim();
    }
  } else if (cleanName) {
    const [cRows]: any = await pool.query(
      `SELECT id, name, class_code FROM classes
       WHERE COALESCE(institution_id, 1) = ?
         AND (LOWER(TRIM(name)) = LOWER(?) OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?)))
       LIMIT 1`,
      [institutionId, cleanName, cleanName]
    );
    if (cRows[0]) {
      resolvedId = Number(cRows[0].id);
      resolvedName = String(cRows[0].name || resolvedName).trim();
      resolvedCode = String(cRows[0].class_code || '').trim();
    }
  }

  if (!resolvedId) return;

  const lookupKeys = Array.from(
    new Set([resolvedName, resolvedCode].filter(Boolean).map((v) => v.toLowerCase()))
  );
  const [cntRows]: any = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM learners
     WHERE COALESCE(institution_id, 1) = ?
       AND (class_id = ? OR LOWER(TRIM(class_name)) IN (?))`,
    [institutionId, resolvedId, lookupKeys.length > 0 ? lookupKeys : ['']]
  );
  const liveCount = Number(cntRows[0]?.cnt || 0);
  await pool.query('UPDATE classes SET enrolled = ? WHERE id = ?', [liveCount, resolvedId]);
  if (resolvedName) {
    await pool.query(
      `UPDATE teacher_classes SET enrolled_count = ?
       WHERE COALESCE(institution_id, 1) = ?
         AND (LOWER(TRIM(class_name)) = LOWER(?) OR LOWER(TRIM(class_code)) = LOWER(?))`,
      [liveCount, institutionId, resolvedName, resolvedCode || resolvedName]
    );
  }
}

function formatLastActiveLabel(rawDate: unknown): { label: string; isRecent: boolean } {
  if (!rawDate) return { label: 'Never logged in', isRecent: false };
  const parsed = new Date(String(rawDate));
  if (Number.isNaN(parsed.getTime())) return { label: 'Never logged in', isRecent: false };
  const diffMs = Date.now() - parsed.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) return { label: 'Today', isRecent: true };
  if (diffDays === 1) return { label: 'Yesterday', isRecent: true };
  if (diffDays <= 7) return { label: `${diffDays} days ago`, isRecent: true };
  return {
    label: parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    isRecent: diffDays <= 30,
  };
}

interface InstitutionDirectoryEntry {
  institutionId: number;
  name: string;
  shortName: string;
  type: string;
  status: string;
  logo?: string;
}

export async function loadInstitutionDirectory(): Promise<{
  nameMap: Map<number, string>;
  entries: Map<number, InstitutionDirectoryEntry>;
  campuses: Array<{ id: number; name: string }>;
}> {
  const nameMap = new Map<number, string>();
  const entries = new Map<number, InstitutionDirectoryEntry>();

  const [collRows]: any = await pool.query(
    "SELECT payload FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
  );
  if (collRows.length > 0 && collRows[0].payload) {
    try {
      const parsed = JSON.parse(collRows[0].payload);
      if (Array.isArray(parsed)) {
        for (const inst of parsed) {
          const n = Number(String(inst?.id ?? '').replace(/\D/g, '')) || Number(inst?.id);
          if (Number.isFinite(n) && n > 0 && inst?.name) {
            const fullName = String(inst.name).trim();
            const shortName = String(inst.shortName || '').trim();
            nameMap.set(n, shortName || fullName);
            entries.set(n, {
              institutionId: n,
              name: fullName,
              shortName,
              type: String(inst.type || 'Institution').trim(),
              status: String(inst.status || 'Active').trim(),
              logo: inst.logo ? String(inst.logo) : undefined,
            });
          }
        }
      }
    } catch {
      // ignore malformed collection payload
    }
  }

  const [profileRows]: any = await pool.query(
    'SELECT institution_id, institution_name, institution_type, logo_url FROM institution_profile'
  );
  for (const p of profileRows) {
    const n = Number(p.institution_id || 0);
    if (n > 0 && p.institution_name) {
      const fullName = String(p.institution_name).trim();
      if (!nameMap.has(n)) {
        nameMap.set(n, fullName);
      }
      const existing = entries.get(n);
      if (!existing) {
        entries.set(n, {
          institutionId: n,
          name: fullName,
          shortName: '',
          type: String(p.institution_type || 'Institution').trim(),
          status: 'Active',
          logo: p.logo_url ? String(p.logo_url) : undefined,
        });
      } else if (!existing.logo && p.logo_url) {
        existing.logo = String(p.logo_url);
      }
    }
  }

  const campuses = Array.from(nameMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([id, name]) => ({ id, name }));
  return { nameMap, entries, campuses };
}

export async function syncLearnersFromUsers(scopedInstitutionId?: number): Promise<void> {
  const instFilterSql = scopedInstitutionId !== undefined ? ' AND COALESCE(u.institution_id, 1) = ?' : '';
  const instParams = scopedInstitutionId !== undefined ? [scopedInstitutionId] : [];

  // 1. O(1) bulk 2-way status sync for existing learners linked to student users
  await pool.query(
    `UPDATE learners l
     INNER JOIN users u
       ON LOWER(u.email) = LOWER(l.email)
      AND COALESCE(u.institution_id, 1) = COALESCE(l.institution_id, 1)
     SET l.status = 'Inactive'
     WHERE u.role = 'student'
       AND u.is_active = 0
       AND l.status <> 'Inactive'${instFilterSql}`,
    instParams
  );

  await pool.query(
    `UPDATE learners l
     INNER JOIN users u
       ON LOWER(u.email) = LOWER(l.email)
      AND COALESCE(u.institution_id, 1) = COALESCE(l.institution_id, 1)
     SET l.status = 'Active'
     WHERE u.role = 'student'
       AND u.is_active <> 0
       AND l.status = 'Inactive'${instFilterSql}`,
    instParams
  );

  // 2. Fetch ONLY active student users that are missing from `learners` (zero work in steady state)
  const [missingUsers]: any = await pool.query(
    `SELECT u.id, u.name, u.email, u.avatar_url, COALESCE(u.institution_id, 1) AS institution_id, u.created_at
     FROM users u
     LEFT JOIN learners l
       ON LOWER(l.email) = LOWER(u.email)
      AND COALESCE(l.institution_id, 1) = COALESCE(u.institution_id, 1)
     WHERE u.role = 'student'
       AND u.is_active <> 0
       AND l.id IS NULL${instFilterSql}
     ORDER BY u.id ASC`,
    instParams
  );
  if (!Array.isArray(missingUsers) || missingUsers.length === 0) return;

  const missingEmails = Array.from(
    new Set(missingUsers.map((u: any) => String(u.email || '').trim().toLowerCase()).filter(Boolean))
  );
  const tsByKey = new Map<string, { program: string; classCode: string }>();
  if (missingEmails.length > 0) {
    const [tsRows]: any = await pool.query(
      `SELECT LOWER(email) AS email, program, class_code, COALESCE(institution_id, 1) AS institution_id
       FROM teacher_students
       WHERE LOWER(email) IN (?)`,
      [missingEmails]
    );
    for (const ts of tsRows) {
      const key = `${Number(ts.institution_id || 1)}:${String(ts.email || '').trim().toLowerCase()}`;
      if (!tsByKey.has(key)) {
        tsByKey.set(key, {
          program: String(ts.program || '').trim(),
          classCode: String(ts.class_code || '').trim(),
        });
      }
    }
  }

  for (const u of missingUsers) {
    const email = String(u.email || '').trim().toLowerCase();
    const instId = Number(u.institution_id || 1) || 1;
    if (!email) continue;

    const key = `${instId}:${email}`;
    const code = await generateUniqueLearnerId(instId, `STD-U${u.id}`);
    const tsInfo = tsByKey.get(key);
    const program = tsInfo?.program || 'General Program';
    const rawClass = tsInfo?.classCode || 'Unassigned';
    const masterClass =
      rawClass && rawClass.toLowerCase() !== 'unassigned'
        ? await ensureMasterClass(rawClass, program, instId)
        : null;
    const classId = masterClass ? masterClass.id : null;
    const className = masterClass ? masterClass.name : 'Unassigned';
    const joinDate = u.created_at
      ? new Date(u.created_at).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    await pool.query(
      `INSERT IGNORE INTO learners
         (learner_id, name, email, avatar, program, class_id, class_name, progress, attendance, avg_score, status, join_date, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 'Active', ?, ?)`,
      [
        code,
        String(u.name || email.split('@')[0]).trim(),
        email,
        u.avatar_url || null,
        program,
        classId,
        className,
        joinDate,
        instId,
      ]
    );
  }
}

export const learnerService = {
  async getCampusesSummary() {
    await syncLearnersFromUsers(undefined);

    const { entries } = await loadInstitutionDirectory();

    const [learnerAgg]: any = await pool.query(
      `SELECT COALESCE(institution_id, 1) AS inst_id,
              COUNT(*) AS total_learners,
              SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_learners,
              SUM(CASE WHEN status = 'At Risk' THEN 1 ELSE 0 END) AS at_risk_learners,
              SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactive_learners,
              SUM(CASE WHEN join_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS new_last_30_days,
              COALESCE(SUM(progress), 0) AS sum_progress
       FROM learners
       GROUP BY COALESCE(institution_id, 1)`
    );

    const [classAgg]: any = await pool.query(
      `SELECT COALESCE(institution_id, 1) AS inst_id,
              COUNT(*) AS classes_count,
              SUM(CASE WHEN LOWER(COALESCE(status, 'scheduled')) NOT IN ('completed', 'cancelled', 'archived') THEN 1 ELSE 0 END) AS active_classes_count
       FROM classes
       GROUP BY COALESCE(institution_id, 1)`
    );

    const learnerByInst = new Map<
      number,
      {
        totalLearners: number;
        activeLearners: number;
        atRiskLearners: number;
        inactiveLearners: number;
        newLast30Days: number;
        sumProgress: number;
      }
    >();
    for (const row of learnerAgg) {
      const id = Number(row.inst_id || 1) || 1;
      learnerByInst.set(id, {
        totalLearners: Number(row.total_learners || 0),
        activeLearners: Number(row.active_learners || 0),
        atRiskLearners: Number(row.at_risk_learners || 0),
        inactiveLearners: Number(row.inactive_learners || 0),
        newLast30Days: Number(row.new_last_30_days || 0),
        sumProgress: Number(row.sum_progress || 0),
      });
    }

    const classByInst = new Map<number, { classesCount: number; activeClassesCount: number }>();
    for (const row of classAgg) {
      const id = Number(row.inst_id || 1) || 1;
      classByInst.set(id, {
        classesCount: Number(row.classes_count || 0),
        activeClassesCount: Number(row.active_classes_count || 0),
      });
    }

    const allInstIds = new Set<number>([
      ...entries.keys(),
      ...learnerByInst.keys(),
      ...classByInst.keys(),
    ]);
    if (allInstIds.size === 0) allInstIds.add(1);

    let totalLearners = 0;
    let activeLearners = 0;
    let atRiskLearners = 0;
    let inactiveLearners = 0;
    let newLast30Days = 0;
    let totalClasses = 0;
    let activeClasses = 0;
    let totalProgressSum = 0;

    const campuses = Array.from(allInstIds)
      .sort((a, b) => a - b)
      .map((instId) => {
        const meta = entries.get(instId) || {
          institutionId: instId,
          name: `Campus #${instId}`,
          shortName: '',
          type: 'Institution',
          status: 'Active',
        };
        const lStats = learnerByInst.get(instId) || {
          totalLearners: 0,
          activeLearners: 0,
          atRiskLearners: 0,
          inactiveLearners: 0,
          newLast30Days: 0,
          sumProgress: 0,
        };
        const cStats = classByInst.get(instId) || {
          classesCount: 0,
          activeClassesCount: 0,
        };

        totalLearners += lStats.totalLearners;
        activeLearners += lStats.activeLearners;
        atRiskLearners += lStats.atRiskLearners;
        inactiveLearners += lStats.inactiveLearners;
        newLast30Days += lStats.newLast30Days;
        totalClasses += cStats.classesCount;
        activeClasses += cStats.activeClassesCount;
        totalProgressSum += lStats.sumProgress;

        return {
          institutionId: instId,
          name: meta.name,
          shortName: meta.shortName,
          type: meta.type,
          status: meta.status,
          logo: meta.logo,
          totalLearners: lStats.totalLearners,
          activeLearners: lStats.activeLearners,
          atRiskLearners: lStats.atRiskLearners,
          inactiveLearners: lStats.inactiveLearners,
          newLast30Days: lStats.newLast30Days,
          classesCount: cStats.classesCount,
          activeClassesCount: cStats.activeClassesCount,
          avgProgress:
            lStats.totalLearners > 0
              ? Math.round(lStats.sumProgress / lStats.totalLearners)
              : 0,
        };
      });

    return {
      totals: {
        campuses: campuses.length,
        totalLearners,
        activeLearners,
        atRiskLearners,
        inactiveLearners,
        newLast30Days,
        totalClasses,
        activeClasses,
        avgProgress: totalLearners > 0 ? Math.round(totalProgressSum / totalLearners) : 0,
      },
      campuses,
    };
  },

  async getLearners(query: any, scopedInstitutionId?: number) {
    await syncLearnersFromUsers(scopedInstitutionId);

    const { page, limit, offset } = getPagination(query, 50);
    const { search, program, status, sortBy = 'id', sortOrder = 'ASC' } = query;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

    if (scopedInstitutionId !== undefined) {
      whereClause += ' AND COALESCE(l.institution_id, 1) = ?';
      params.push(scopedInstitutionId);
    }

    if (search) {
      whereClause += ' AND (l.name LIKE ? OR l.email LIKE ? OR l.learner_id LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (program && program !== 'All' && program !== 'All Programs') {
      whereClause += ' AND l.program = ?';
      params.push(program);
    }

    if (status && status !== 'All' && status !== 'All Status') {
      whereClause += ' AND l.status = ?';
      params.push(status);
    }

    const allowedSort = ['id', 'name', 'email', 'progress', 'attendance', 'avg_score', 'join_date'];
    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : 'id';
    const safeOrder = String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const [countRows]: any = await pool.query(
      `SELECT COUNT(*) as total FROM learners l ${whereClause}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const orderClause =
      scopedInstitutionId === undefined
        ? `ORDER BY COALESCE(l.institution_id, 1) ASC, l.${safeSortBy} ${safeOrder}`
        : `ORDER BY l.${safeSortBy} ${safeOrder}`;

    const [rows]: any = await pool.query(
      `SELECT l.*,
              COALESCE(c.name, l.class_name) AS resolved_class_name,
              u.last_login_at AS user_last_login_at,
              u.avatar_url AS user_avatar_url
       FROM learners l
       LEFT JOIN classes c
         ON l.class_id = c.id
        AND COALESCE(c.institution_id, 1) = COALESCE(l.institution_id, 1)
       LEFT JOIN users u
         ON LOWER(u.email) = LOWER(l.email)
        AND COALESCE(u.institution_id, 1) = COALESCE(l.institution_id, 1)
       ${whereClause}
       ${orderClause} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const { nameMap: instNameMap, campuses } = await loadInstitutionDirectory();

    // Batch aggregate real progress/content/quiz telemetry for the fetched learners
    const emailList = Array.from(
      new Set(rows.map((r: any) => String(r.email || '').trim().toLowerCase()).filter(Boolean))
    );
    const stepMap = new Map<string, { completed: number; total: number }>();
    const contentMap = new Map<string, { completed: number; total: number }>();
    const quizMap = new Map<string, number>();

    if (emailList.length > 0) {
      const [slpRows]: any = await pool.query(
        `SELECT COALESCE(institution_id, 1) AS inst_id,
                LOWER(student_email) AS email,
                COUNT(*) AS total_steps,
                SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_steps
         FROM student_learning_progress
         WHERE LOWER(student_email) IN (?)
         GROUP BY COALESCE(institution_id, 1), LOWER(student_email)`,
        [emailList]
      );
      for (const s of slpRows) {
        stepMap.set(`${Number(s.inst_id || 1)}:${String(s.email)}`, {
          completed: Number(s.completed_steps || 0),
          total: Number(s.total_steps || 0),
        });
      }

      const [ucpRows]: any = await pool.query(
        `SELECT COALESCE(institution_id, 1) AS inst_id,
                LOWER(student_email) AS email,
                COUNT(*) AS total_items,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_items
         FROM student_unit_content_progress
         WHERE LOWER(student_email) IN (?)
         GROUP BY COALESCE(institution_id, 1), LOWER(student_email)`,
        [emailList]
      );
      for (const u of ucpRows) {
        contentMap.set(`${Number(u.inst_id || 1)}:${String(u.email)}`, {
          completed: Number(u.completed_items || 0),
          total: Number(u.total_items || 0),
        });
      }

      const [quizRows]: any = await pool.query(
        `SELECT COALESCE(institution_id, 1) AS inst_id,
                LOWER(student_email) AS email,
                COUNT(*) AS attempts
         FROM student_quiz_attempts
         WHERE LOWER(student_email) IN (?)
         GROUP BY COALESCE(institution_id, 1), LOWER(student_email)`,
        [emailList]
      );
      for (const q of quizRows) {
        quizMap.set(`${Number(q.inst_id || 1)}:${String(q.email)}`, Number(q.attempts || 0));
      }
    }

    const learners = rows.map((l: any) => {
      const instId = Number(l.institution_id || 1) || 1;
      const emailLower = String(l.email || '').trim().toLowerCase();
      const key = `${instId}:${emailLower}`;

      const steps = stepMap.get(key) || { completed: 0, total: 0 };
      const contents = contentMap.get(key) || { completed: 0, total: 0 };
      const quizCount = quizMap.get(key) || 0;

      const completedUnits = steps.completed + contents.completed;
      const totalUnits = steps.total + contents.total;
      const dbProgress = Number(l.progress || 0);
      const computedProgress =
        dbProgress > 0
          ? dbProgress
          : totalUnits > 0
            ? Math.round((completedUnits / totalUnits) * 100)
            : 0;

      const attendance = Number(l.attendance || 0);
      const avgScore = Number(l.avg_score || 0);
      const lastActiveInfo = formatLastActiveLabel(l.user_last_login_at);

      const hasActivityData =
        Boolean(l.user_last_login_at) ||
        computedProgress > 0 ||
        avgScore > 0 ||
        completedUnits > 0 ||
        quizCount > 0;

      const engagementScore = hasActivityData
        ? Math.min(
            100,
            Math.round(
              computedProgress * 0.45 +
                avgScore * 0.3 +
                attendance * 0.15 +
                (lastActiveInfo.isRecent ? 10 : 0)
            )
          )
        : 0;

      const resolvedAvatar =
        l.user_avatar_url && String(l.user_avatar_url).trim()
          ? String(l.user_avatar_url).trim()
          : l.avatar && String(l.avatar).trim() !== '/image/avatar-rina.png'
            ? String(l.avatar).trim()
            : undefined;

      return {
        id: String(l.id),
        learnerId: l.learner_id,
        name: l.name,
        email: l.email,
        avatar: resolvedAvatar,
        institutionId: instId,
        institutionName: instNameMap.get(instId) || `Campus #${instId}`,
        program: l.program,
        classId: l.class_id ? String(l.class_id) : null,
        className: l.resolved_class_name || l.class_name,
        progress: computedProgress,
        attendance,
        avgScore,
        completedUnits,
        totalUnits,
        engagementScore,
        hasActivityData,
        lastActive: lastActiveInfo.label,
        status: l.status,
        joinDate: l.join_date,
      };
    });

    // Live DB-wide summary across the entire scoped campus(es) so KPIs & Donut stay accurate even beyond page limit
    const summaryWhere =
      scopedInstitutionId !== undefined ? 'WHERE COALESCE(institution_id, 1) = ?' : '';
    const [summaryRows]: any = await pool.query(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_count,
              SUM(CASE WHEN status = 'At Risk' THEN 1 ELSE 0 END) AS at_risk_count,
              SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactive_count,
              SUM(CASE WHEN join_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS new_last_30_days
       FROM learners ${summaryWhere}`,
      scopedInstitutionId !== undefined ? [scopedInstitutionId] : []
    );
    const summaryRow = summaryRows[0] || {};
    const summary = {
      total: Number(summaryRow.total || 0),
      active: Number(summaryRow.active_count || 0),
      atRisk: Number(summaryRow.at_risk_count || 0),
      inactive: Number(summaryRow.inactive_count || 0),
      newLast30Days: Number(summaryRow.new_last_30_days || 0),
    };

    return {
      learners,
      meta: {
        ...buildPaginationMeta(total, page, limit),
        campuses,
        summary,
        isTruncated: total > learners.length,
      },
    };
  },

  async createLearner(data: any, authorName = 'Admin', institutionId = 1) {
    const cleanName = String(data.name || '').trim();
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    if (!cleanName) {
      throw ApiError.badRequest('Learner name is required.');
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw ApiError.badRequest('A valid learner email address is required.');
    }

    const [dupLearners]: any = await pool.query(
      'SELECT id FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = ? LIMIT 1',
      [institutionId, cleanEmail]
    );
    if (dupLearners.length > 0) {
      throw ApiError.conflict('A learner with this email already exists in this campus roster.');
    }

    const [existingUsers]: any = await pool.query(
      'SELECT id, role, COALESCE(institution_id, 1) AS institution_id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [cleanEmail]
    );
    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      if (
        existingUser.role !== 'student' ||
        Number(existingUser.institution_id || 1) !== institutionId
      ) {
        throw ApiError.conflict(
          'This email is already registered to another role or another campus.'
        );
      }
    }

    const learnerId = await generateUniqueLearnerId(institutionId, data.learnerId);
    const statusVal = ['Active', 'At Risk', 'Inactive'].includes(String(data.status || ''))
      ? String(data.status)
      : 'Active';
    const cleanProgram = String(data.program || 'General Program').trim() || 'General Program';
    const masterClass = await ensureMasterClass(data.className, cleanProgram, institutionId);
    const resolvedClassName = masterClass
      ? masterClass.name
      : String(data.className || 'Unassigned').trim() || 'Unassigned';
    const resolvedClassId = masterClass ? masterClass.id : null;
    const avatarVal = data.avatar && String(data.avatar).trim() ? String(data.avatar).trim() : null;

    const [result]: any = await pool.query(
      `INSERT INTO learners (learner_id, name, email, avatar, program, class_id, class_name, progress, attendance, avg_score, status, join_date, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, CURDATE(), ?)`,
      [
        learnerId,
        cleanName,
        cleanEmail,
        avatarVal,
        cleanProgram,
        resolvedClassId,
        resolvedClassName,
        statusVal,
        institutionId,
      ]
    );

    if (resolvedClassId) {
      await syncClassEnrolledCount(resolvedClassId, resolvedClassName, institutionId);
    }

    const mappedRosterStatus = statusVal === 'At Risk' ? 'At Risk' : 'Active';
    await pool.query(
      `INSERT INTO teacher_students
       (student_id_code, name, email, avatar, class_code, program, attendance_rate, average_score, completed_tasks, total_tasks, last_active, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 'Never logged in', ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         email = VALUES(email),
         class_code = VALUES(class_code),
         program = VALUES(program),
         status = VALUES(status)`,
      [
        learnerId,
        cleanName,
        cleanEmail,
        avatarVal,
        resolvedClassName,
        cleanProgram,
        mappedRosterStatus,
        institutionId,
      ]
    );

    // Ensure a matching student account exists in `users` so the learner can sign in and stay 2-way synced
    let tempPassword: string | undefined;
    const isActiveFlag = statusVal === 'Inactive' ? 0 : 1;
    if (existingUsers.length > 0) {
      const uid = Number(existingUsers[0].id);
      if (isActiveFlag === 0) {
        await pool.query(
          'UPDATE users SET is_active = 0, token_version = COALESCE(token_version, 0) + 1 WHERE id = ?',
          [uid]
        );
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [uid]);
        invalidateTokenVersionCache(uid);
      } else {
        await pool.query('UPDATE users SET is_active = 1, name = ? WHERE id = ?', [cleanName, uid]);
      }
    } else {
      tempPassword = generateTempPassword();
      const passwordHash = await bcrypt.hash(tempPassword, 10);
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
         VALUES (?, ?, ?, 'student', ?, ?, ?)`,
        [cleanName, cleanEmail, passwordHash, avatarVal, institutionId, isActiveFlag]
      );
    }

    await auditService.record({
      action: 'CREATE',
      resource: 'LEARNERS',
      details: `Created learner ${cleanName} (${learnerId}) in ${cleanProgram}`,
      userName: authorName,
      institutionId,
    });

    // Auto-create a Pending payment record so Superadmin can ACC before unlocking LearnSpace
    if (cleanEmail && cleanProgram) {
      const progRaw = cleanProgram;
      const [progRows]: any = await pool.query(
        `SELECT code, name, price, discount_price, currency FROM programs
         WHERE institution_id = ? AND (LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?) OR LOWER(?) LIKE CONCAT('%', LOWER(code), '%'))
         LIMIT 1`,
        [institutionId, progRaw, progRaw, progRaw]
      );
      const matchedProg = progRows[0];
      const programCode =
        matchedProg?.code ||
        (progRaw.toUpperCase().includes('GLORY')
          ? 'GLORY'
          : progRaw.toUpperCase().includes('TRIUMPH')
          ? 'TRIUMPH'
          : progRaw.toUpperCase().includes('EXCLUSIVE')
          ? 'EXCLUSIVE'
          : progRaw.toUpperCase().includes('SHINE')
          ? 'SHINE'
          : progRaw.slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, ''));
      const programName = matchedProg?.name || progRaw;
      const amount =
        matchedProg?.discount_price !== null && matchedProg?.discount_price !== undefined
          ? Number(matchedProg.discount_price)
          : Number(matchedProg?.price ?? 0);
      const currency = matchedProg?.currency || 'IDR';

      const [existingPay]: any = await pool.query(
        `SELECT id FROM program_payments
         WHERE institution_id = ? AND LOWER(student_email) = LOWER(?) AND program_code = ? AND status IN ('Pending', 'Approved')
         LIMIT 1`,
        [institutionId, cleanEmail, programCode]
      );
      if (existingPay.length === 0) {
        await pool.query(
          `INSERT INTO program_payments
           (student_email, student_name, program_code, program_name, class_name, student_count, amount, currency, payment_method, payment_proof_note, status, institution_id)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, 'Bank Transfer', ?, 'Pending', ?)`,
          [
            cleanEmail,
            cleanName,
            programCode,
            programName,
            resolvedClassName,
            amount,
            currency,
            `Enrolled by ${authorName} (${learnerId})`,
            institutionId,
          ]
        );
      }
    }

    return {
      id: result.insertId,
      learnerId,
      name: cleanName,
      email: cleanEmail,
      program: cleanProgram,
      status: statusVal,
      institutionId,
      classId: resolvedClassId ? String(resolvedClassId) : null,
      className: resolvedClassName,
      ...(tempPassword ? { tempPassword } : {}),
    };
  },

  async updateLearner(id: string, data: any, authorName = 'Admin', institutionId = 1) {
    const [existing]: any = await pool.query(
      'SELECT id, learner_id, name, email, class_id, class_name, program, status FROM learners WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [id, institutionId]
    );
    if (existing.length === 0) {
      throw ApiError.notFound('Learner not found in this institution.');
    }
    const prev = existing[0];

    const fields: string[] = [];
    const values: any[] = [];
    let nextClassId: number | null | undefined;
    let nextClassName: string | undefined;
    let nextName: string | undefined;
    let nextEmail: string | undefined;
    let nextLearnerId: string | undefined;
    let nextProgram: string | undefined;
    let nextStatus: string | undefined;

    if (data.name !== undefined) {
      const cleanName = String(data.name || '').trim();
      if (!cleanName) throw ApiError.badRequest('Learner name cannot be empty.');
      nextName = cleanName;
      fields.push('name = ?');
      values.push(cleanName);
    }

    if (data.email !== undefined) {
      const cleanEmail = String(data.email || '').trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw ApiError.badRequest('A valid learner email address is required.');
      }
      if (cleanEmail !== String(prev.email || '').trim().toLowerCase()) {
        const [dupL]: any = await pool.query(
          'SELECT id FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = ? AND id <> ? LIMIT 1',
          [institutionId, cleanEmail, id]
        );
        if (dupL.length > 0) {
          throw ApiError.conflict('Another learner in this campus already uses this email.');
        }
        const [dupU]: any = await pool.query(
          'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1',
          [cleanEmail]
        );
        if (dupU.length > 0) {
          throw ApiError.conflict('This email is already registered to another user account.');
        }
      }
      nextEmail = cleanEmail;
      fields.push('email = ?');
      values.push(cleanEmail);
    }

    if (data.learnerId !== undefined) {
      const cleanCode = String(data.learnerId || '').trim();
      if (!cleanCode) throw ApiError.badRequest('Student ID cannot be empty.');
      if (cleanCode !== String(prev.learner_id || '').trim()) {
        const [dupCode]: any = await pool.query(
          'SELECT id FROM learners WHERE learner_id = ? AND id <> ? LIMIT 1',
          [cleanCode, id]
        );
        if (dupCode.length > 0) {
          throw ApiError.conflict('This Student ID is already assigned to another learner.');
        }
      }
      nextLearnerId = cleanCode;
      fields.push('learner_id = ?');
      values.push(cleanCode);
    }

    if (data.program !== undefined) {
      const cleanProgram = String(data.program || '').trim() || 'General Program';
      nextProgram = cleanProgram;
      fields.push('program = ?');
      values.push(cleanProgram);
    }

    if (data.className !== undefined) {
      const masterClass = await ensureMasterClass(
        data.className,
        nextProgram ?? prev.program,
        institutionId
      );
      nextClassId = masterClass ? masterClass.id : null;
      nextClassName = masterClass
        ? masterClass.name
        : String(data.className || 'Unassigned').trim() || 'Unassigned';
      fields.push('class_id = ?');
      values.push(nextClassId);
      fields.push('class_name = ?');
      values.push(nextClassName);
    }

    if (data.status !== undefined) {
      if (!['Active', 'At Risk', 'Inactive'].includes(String(data.status))) {
        throw ApiError.badRequest('Invalid learner status.');
      }
      nextStatus = String(data.status);
      fields.push('status = ?');
      values.push(nextStatus);
    }

    if (data.progress !== undefined) {
      fields.push('progress = ?');
      values.push(data.progress);
    }

    if (fields.length === 0) {
      throw ApiError.badRequest('No fields provided for update');
    }

    values.push(id, institutionId);
    await pool.query(
      `UPDATE learners SET ${fields.join(', ')} WHERE id = ? AND COALESCE(institution_id, 1) = ?`,
      values
    );

    if (data.className !== undefined) {
      await syncClassEnrolledCount(prev.class_id, prev.class_name, institutionId);
      await syncClassEnrolledCount(nextClassId, nextClassName, institutionId);
    }

    // Keep teacher_students synchronized with edits
    const rosterFields: string[] = [];
    const rosterVals: any[] = [];
    if (nextLearnerId !== undefined) {
      rosterFields.push('student_id_code = ?');
      rosterVals.push(nextLearnerId);
    }
    if (nextName !== undefined) {
      rosterFields.push('name = ?');
      rosterVals.push(nextName);
    }
    if (nextEmail !== undefined) {
      rosterFields.push('email = ?');
      rosterVals.push(nextEmail);
    }
    if (nextProgram !== undefined) {
      rosterFields.push('program = ?');
      rosterVals.push(nextProgram);
    }
    if (nextClassName !== undefined) {
      rosterFields.push('class_code = ?');
      rosterVals.push(nextClassName);
    }
    if (nextStatus !== undefined) {
      rosterFields.push('status = ?');
      rosterVals.push(nextStatus === 'At Risk' ? 'At Risk' : 'Active');
    }
    if (rosterFields.length > 0) {
      rosterVals.push(institutionId, prev.learner_id, prev.email);
      await pool.query(
        `UPDATE teacher_students SET ${rosterFields.join(', ')}
         WHERE COALESCE(institution_id, 1) = ? AND (student_id_code = ? OR LOWER(email) = LOWER(?))`,
        rosterVals
      );
    }

    // Keep users (student login account) synchronized on name, email, and is_active
    const [uRows]: any = await pool.query(
      `SELECT id FROM users
       WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = LOWER(?) AND role = 'student'
       LIMIT 1`,
      [institutionId, prev.email]
    );
    if (uRows[0]) {
      const uid = Number(uRows[0].id);
      const userFields: string[] = [];
      const userVals: any[] = [];
      if (nextName !== undefined) {
        userFields.push('name = ?');
        userVals.push(nextName);
      }
      if (nextEmail !== undefined) {
        userFields.push('email = ?');
        userVals.push(nextEmail);
      }
      let revokeSessions = false;
      if (nextStatus !== undefined) {
        const nextIsActive = nextStatus === 'Inactive' ? 0 : 1;
        userFields.push('is_active = ?');
        userVals.push(nextIsActive);
        if (nextIsActive === 0) revokeSessions = true;
      }
      if (nextEmail !== undefined && nextEmail !== String(prev.email || '').trim().toLowerCase()) {
        revokeSessions = true;
      }
      if (revokeSessions) {
        userFields.push('token_version = COALESCE(token_version, 0) + 1');
      }
      if (userFields.length > 0) {
        userVals.push(uid);
        await pool.query(`UPDATE users SET ${userFields.join(', ')} WHERE id = ?`, userVals);
      }
      if (revokeSessions) {
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [uid]);
        invalidateTokenVersionCache(uid);
      }
    }

    // Sync pending/existing program_payments student_email & student_name when identity changes
    if (nextEmail !== undefined || nextName !== undefined) {
      const payFields: string[] = [];
      const payVals: any[] = [];
      if (nextEmail !== undefined) {
        payFields.push('student_email = ?');
        payVals.push(nextEmail);
      }
      if (nextName !== undefined) {
        payFields.push('student_name = ?');
        payVals.push(nextName);
      }
      payVals.push(institutionId, prev.email);
      await pool.query(
        `UPDATE program_payments SET ${payFields.join(', ')}
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = LOWER(?)`,
        payVals
      );
    }

    await auditService.record({
      action: 'UPDATE',
      resource: 'LEARNERS',
      details: `Updated learner ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return {
      id,
      learnerId: nextLearnerId ?? prev.learner_id,
      name: nextName ?? prev.name,
      email: nextEmail ?? prev.email,
      program: nextProgram ?? prev.program,
      status: nextStatus ?? prev.status,
      className: nextClassName ?? prev.class_name,
      classId:
        nextClassId !== undefined
          ? nextClassId
            ? String(nextClassId)
            : null
          : prev.class_id
            ? String(prev.class_id)
            : null,
    };
  },

  async deleteLearner(id: string, authorName = 'Admin', institutionId = 1) {
    const [existing]: any = await pool.query(
      'SELECT learner_id, email, class_id, class_name FROM learners WHERE id = ? AND COALESCE(institution_id, 1) = ? LIMIT 1',
      [id, institutionId]
    );
    const [result]: any = await pool.query(
      'DELETE FROM learners WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [id, institutionId]
    );
    if (result.affectedRows === 0) {
      throw ApiError.notFound('Learner not found');
    }

    if (existing.length > 0) {
      await pool.query(
        'DELETE FROM teacher_students WHERE COALESCE(institution_id, 1) = ? AND (student_id_code = ? OR email = ?)',
        [institutionId, existing[0].learner_id, existing[0].email]
      );
      await syncClassEnrolledCount(existing[0].class_id, existing[0].class_name, institutionId);
      // Deactivate matching student user so auto-sync will not re-insert a deleted learner
      const [uRows]: any = await pool.query(
        `SELECT id FROM users
         WHERE COALESCE(institution_id, 1) = ? AND LOWER(email) = LOWER(?) AND role = 'student'
         LIMIT 1`,
        [institutionId, existing[0].email]
      );
      if (uRows[0]) {
        const uid = Number(uRows[0].id);
        await pool.query(
          'UPDATE users SET is_active = 0, token_version = COALESCE(token_version, 0) + 1 WHERE id = ?',
          [uid]
        );
        await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [uid]);
        invalidateTokenVersionCache(uid);
      }
    }

    await auditService.record({
      action: 'DELETE',
      resource: 'LEARNERS',
      details: `Deleted learner ID ${id}`,
      userName: authorName,
      institutionId,
    });

    return { id, deleted: true };
  },

  async bulkAssign(learnerIds: (string | number)[], targetClass: string, authorName = 'Admin', institutionId = 1) {
    const uniqueIds = Array.from(
      new Set((learnerIds || []).map((id) => String(id).trim()).filter(Boolean))
    );
    if (uniqueIds.length === 0) {
      throw ApiError.badRequest('No learner IDs provided');
    }

    const cleanTarget = String(targetClass || '').trim();
    if (!cleanTarget) {
      throw ApiError.badRequest('Target class is required');
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 1. Validate destination class exists in master `classes` table (single source of truth)
      const [classRows]: any = await conn.query(
        `SELECT id, name, class_code, program, status, enrolled, capacity
         FROM classes
         WHERE COALESCE(institution_id, 1) = ?
           AND (
             LOWER(TRIM(name)) = LOWER(?)
             OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?))
           )
         LIMIT 1
         FOR UPDATE`,
        [institutionId, cleanTarget, cleanTarget]
      );
      const classRow = classRows[0] || null;

      if (!classRow) {
        throw ApiError.notFound(
          `Destination class "${cleanTarget}" does not exist in database for this institution.`
        );
      }

      const destClassId = Number(classRow.id);
      const canonicalName = String(classRow.name || cleanTarget).trim();
      const canonicalCode = classRow.class_code ? String(classRow.class_code).trim() : '';

      // 2. Reject closed / inactive destination classes
      const statusLower = String(classRow.status || '').trim().toLowerCase();
      if (['completed', 'cancelled', 'archived'].includes(statusLower)) {
        throw ApiError.badRequest(
          `Cannot assign learners to "${canonicalName}" because its status is ${classRow.status}.`
        );
      }

      // 3. Validate all requested learners exist in this institution
      const [existing]: any = await conn.query(
        `SELECT id, learner_id, name, email, class_id, class_name, program, status
         FROM learners
         WHERE id IN (?) AND COALESCE(institution_id, 1) = ?
         FOR UPDATE`,
        [uniqueIds, institutionId]
      );

      if (existing.length === 0) {
        throw ApiError.notFound('Selected learner(s) were not found in this institution.');
      }
      if (existing.length < uniqueIds.length) {
        throw ApiError.badRequest(
          'Some selected learners do not exist or belong to another institution.'
        );
      }

      // 4. Reject inactive learners
      const inactiveLearners = existing.filter(
        (l: any) => String(l.status || '').trim().toLowerCase() === 'inactive'
      );
      if (inactiveLearners.length > 0) {
        const names = inactiveLearners.slice(0, 3).map((l: any) => l.name).join(', ');
        const suffix = inactiveLearners.length > 3 ? ` (+${inactiveLearners.length - 3} more)` : '';
        throw ApiError.badRequest(
          `Inactive learner(s) cannot be assigned to an active class: ${names}${suffix}.`
        );
      }

      // 5. Reject assigning learners into the same class they are already in
      const targetKeyList = Array.from(
        new Set(
          [canonicalName, canonicalCode]
            .filter(Boolean)
            .map((v) => v.toLowerCase())
        )
      );
      const targetKeySet = new Set(targetKeyList);
      const alreadyInClass = existing.filter(
        (l: any) =>
          (l.class_id !== null && l.class_id !== undefined && Number(l.class_id) === destClassId) ||
          targetKeySet.has(String(l.class_name || '').trim().toLowerCase())
      );
      if (alreadyInClass.length > 0) {
        const names = alreadyInClass.slice(0, 3).map((l: any) => l.name).join(', ');
        const suffix = alreadyInClass.length > 3 ? ` (+${alreadyInClass.length - 3} more)` : '';
        throw ApiError.conflict(
          `Learner(s) already assigned to "${canonicalName}": ${names}${suffix}.`
        );
      }

      // 6. Enforce class capacity (when scheduled class defines capacity > 0)
      const capacity = Number(classRow.capacity || 0);
      if (capacity > 0) {
        const [enrolledRows]: any = await conn.query(
          `SELECT COUNT(*) AS cnt
           FROM learners
           WHERE COALESCE(institution_id, 1) = ?
             AND (class_id = ? OR LOWER(TRIM(class_name)) IN (?))`,
          [institutionId, destClassId, targetKeyList]
        );
        const currentEnrolled = Number(enrolledRows[0]?.cnt || 0);
        const remainingSeats = Math.max(0, capacity - currentEnrolled);
        if (currentEnrolled + existing.length > capacity) {
          throw ApiError.conflict(
            `Class "${canonicalName}" capacity exceeded (${currentEnrolled}/${capacity} filled, ${remainingSeats} seat(s) left).`
          );
        }
      }

      // 7. Determine whether to sync program with destination class
      const rawDestProgram = String(classRow.program || '').trim();
      const hasConcreteProgram =
        Boolean(rawDestProgram) && rawDestProgram.toLowerCase() !== 'all programs';

      const affectedClassNames = new Set<string>([canonicalName]);
      for (const l of existing) {
        const prevName = String(l.class_name || '').trim();
        if (prevName) affectedClassNames.add(prevName);
      }

      // 8. Update learners table (both relational class_id and canonical class_name)
      const [updateResult]: any = hasConcreteProgram
        ? await conn.query(
            `UPDATE learners
             SET class_id = ?, class_name = ?, program = ?
             WHERE id IN (?) AND COALESCE(institution_id, 1) = ?`,
            [destClassId, canonicalName, rawDestProgram, uniqueIds, institutionId]
          )
        : await conn.query(
            `UPDATE learners
             SET class_id = ?, class_name = ?
             WHERE id IN (?) AND COALESCE(institution_id, 1) = ?`,
            [destClassId, canonicalName, uniqueIds, institutionId]
          );

      // 9. Targeted teacher_students sync (match previous class first to avoid clobbering multi-class rows)
      for (const learner of existing) {
        const code = String(learner.learner_id || '').trim();
        if (!code) continue;
        const prevClass = String(learner.class_name || '').trim();
        const [tsMatched]: any = hasConcreteProgram
          ? await conn.query(
              `UPDATE teacher_students
               SET class_code = ?, program = ?
               WHERE COALESCE(institution_id, 1) = ?
                 AND student_id_code = ?
                 AND LOWER(TRIM(class_code)) = LOWER(?)`,
              [canonicalName, rawDestProgram, institutionId, code, prevClass]
            )
          : await conn.query(
              `UPDATE teacher_students
               SET class_code = ?
               WHERE COALESCE(institution_id, 1) = ?
                 AND student_id_code = ?
                 AND LOWER(TRIM(class_code)) = LOWER(?)`,
              [canonicalName, institutionId, code, prevClass]
            );

        if (Number(tsMatched?.affectedRows || 0) === 0) {
          const [tsRows]: any = await conn.query(
            `SELECT id FROM teacher_students
             WHERE COALESCE(institution_id, 1) = ? AND student_id_code = ?`,
            [institutionId, code]
          );
          if (tsRows.length === 1) {
            if (hasConcreteProgram) {
              await conn.query(
                `UPDATE teacher_students SET class_code = ?, program = ? WHERE id = ?`,
                [canonicalName, rawDestProgram, tsRows[0].id]
              );
            } else {
              await conn.query(
                `UPDATE teacher_students SET class_code = ? WHERE id = ?`,
                [canonicalName, tsRows[0].id]
              );
            }
          }
        }
      }

      // 10. Recalculate live enrolled counts for destination & previous classes
      let destinationEnrolled = 0;
      for (const cname of affectedClassNames) {
        const lookupKeys =
          cname.toLowerCase() === canonicalName.toLowerCase()
            ? targetKeyList
            : [cname.toLowerCase()];
        const [cntRows]: any = await conn.query(
          `SELECT COUNT(*) AS cnt
           FROM learners
           WHERE COALESCE(institution_id, 1) = ?
             AND LOWER(TRIM(class_name)) IN (?)`,
          [institutionId, lookupKeys]
        );
        const liveCount = Number(cntRows[0]?.cnt || 0);
        if (cname.toLowerCase() === canonicalName.toLowerCase()) {
          destinationEnrolled = liveCount;
        }
        await conn.query(
          `UPDATE classes
           SET enrolled = ?
           WHERE COALESCE(institution_id, 1) = ?
             AND (
               LOWER(TRIM(name)) = LOWER(?)
               OR (class_code IS NOT NULL AND LOWER(TRIM(class_code)) = LOWER(?))
             )`,
          [liveCount, institutionId, cname, cname]
        );
        await conn.query(
          `UPDATE teacher_classes
           SET enrolled_count = ?
           WHERE COALESCE(institution_id, 1) = ?
             AND (
               LOWER(TRIM(class_name)) = LOWER(?)
               OR LOWER(TRIM(class_code)) = LOWER(?)
             )`,
          [liveCount, institutionId, cname, cname]
        );
      }

      await conn.commit();

      const assignedCount = Number(updateResult?.affectedRows || existing.length);
      await auditService.record({
        action: 'UPDATE',
        resource: 'LEARNERS',
        details: `Bulk assigned ${assignedCount} learner(s) to ${canonicalName}`,
        userName: authorName,
        institutionId,
      });

      return {
        assignedCount,
        targetClassId: String(destClassId),
        targetClass: canonicalName,
        targetProgram: hasConcreteProgram ? rawDestProgram : undefined,
        enrolled: destinationEnrolled,
        capacity: capacity > 0 ? capacity : null,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async bulkUpdateStatus(
    learnerIds: (string | number)[],
    status: string,
    authorName = 'Admin',
    scopedInstitutionId?: number
  ) {
    const uniqueIds = Array.from(
      new Set((learnerIds || []).map((id) => String(id).trim()).filter(Boolean))
    );
    if (uniqueIds.length === 0) {
      throw ApiError.badRequest('No learner IDs provided.');
    }
    if (!['Active', 'At Risk', 'Inactive'].includes(status)) {
      throw ApiError.badRequest('Status must be Active, At Risk, or Inactive.');
    }

    const conn = await pool.getConnection();
    const revokedUserIds: number[] = [];
    try {
      await conn.beginTransaction();

      const selectSql =
        scopedInstitutionId !== undefined
          ? `SELECT id, learner_id, email, COALESCE(institution_id, 1) AS institution_id
             FROM learners
             WHERE id IN (?) AND COALESCE(institution_id, 1) = ?
             FOR UPDATE`
          : `SELECT id, learner_id, email, COALESCE(institution_id, 1) AS institution_id
             FROM learners
             WHERE id IN (?)
             FOR UPDATE`;
      const [existing]: any = await conn.query(
        selectSql,
        scopedInstitutionId !== undefined ? [uniqueIds, scopedInstitutionId] : [uniqueIds]
      );

      if (existing.length === 0) {
        throw ApiError.notFound('Selected learner(s) were not found in this scope.');
      }
      if (existing.length < uniqueIds.length) {
        throw ApiError.badRequest(
          'Some selected learners do not exist or belong to another institution.'
        );
      }

      const matchedIds = existing.map((r: any) => Number(r.id));
      await conn.query('UPDATE learners SET status = ? WHERE id IN (?)', [status, matchedIds]);

      // Group matched learners by institution so teacher_students & users updates stay strictly tenant-scoped
      const byInst = new Map<number, { codes: string[]; emails: string[] }>();
      for (const r of existing) {
        const inst = Number(r.institution_id || 1) || 1;
        const bucket = byInst.get(inst) || { codes: [], emails: [] };
        if (r.learner_id) bucket.codes.push(String(r.learner_id));
        if (r.email) bucket.emails.push(String(r.email).trim().toLowerCase());
        byInst.set(inst, bucket);
      }

      const rosterStatus = status === 'At Risk' ? 'At Risk' : 'Active';
      const nextIsActive = status === 'Inactive' ? 0 : 1;

      for (const [instId, bucket] of byInst.entries()) {
        if (bucket.codes.length > 0 || bucket.emails.length > 0) {
          const conds: string[] = [];
          const vals: any[] = [rosterStatus, instId];
          if (bucket.codes.length > 0) {
            conds.push('student_id_code IN (?)');
            vals.push(bucket.codes);
          }
          if (bucket.emails.length > 0) {
            conds.push('LOWER(email) IN (?)');
            vals.push(bucket.emails);
          }
          await conn.query(
            `UPDATE teacher_students
             SET status = ?
             WHERE COALESCE(institution_id, 1) = ? AND (${conds.join(' OR ')})`,
            vals
          );
        }

        if (bucket.emails.length > 0) {
          const [uRows]: any = await conn.query(
            `SELECT id FROM users
             WHERE COALESCE(institution_id, 1) = ?
               AND LOWER(email) IN (?)
               AND role = 'student'
             FOR UPDATE`,
            [instId, bucket.emails]
          );
          if (uRows.length > 0) {
            const uids = uRows.map((u: any) => Number(u.id));
            if (nextIsActive === 0) {
              await conn.query(
                'UPDATE users SET is_active = 0, token_version = COALESCE(token_version, 0) + 1 WHERE id IN (?)',
                [uids]
              );
              await conn.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [uids]);
              revokedUserIds.push(...uids);
            } else {
              await conn.query('UPDATE users SET is_active = 1 WHERE id IN (?)', [uids]);
            }
          }
        }
      }

      await conn.commit();

      for (const uid of revokedUserIds) {
        invalidateTokenVersionCache(uid);
      }

      const auditInstId =
        scopedInstitutionId ?? (byInst.size === 1 ? Array.from(byInst.keys())[0] : 1);
      await auditService.record({
        action: 'UPDATE',
        resource: 'LEARNERS',
        details: `Bulk updated status to ${status} for ${matchedIds.length} learner(s)`,
        userName: authorName,
        institutionId: auditInstId,
      });

      return {
        updatedCount: matchedIds.length,
        status,
        learnerIds: matchedIds.map(String),
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async exportCsv(scopedInstitutionId?: number) {
    const [rows]: any = scopedInstitutionId !== undefined
      ? await pool.query(
          'SELECT learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date FROM learners WHERE COALESCE(institution_id, 1) = ? ORDER BY id ASC LIMIT 5000',
          [scopedInstitutionId]
        )
      : await pool.query(
          'SELECT learner_id, name, email, program, class_name, progress, attendance, avg_score, status, join_date FROM learners ORDER BY COALESCE(institution_id, 1) ASC, id ASC LIMIT 5000'
        );
    const headers = ['Learner ID', 'Name', 'Email', 'Program', 'Class', 'Progress (%)', 'Attendance (%)', 'Avg Score', 'Status', 'Join Date'];
    const csvLines = [headers.join(',')];

    for (const r of rows) {
      csvLines.push([
        sanitizeCsvCell(r.learner_id),
        sanitizeCsvCell(r.name),
        sanitizeCsvCell(r.email),
        sanitizeCsvCell(r.program),
        sanitizeCsvCell(r.class_name),
        r.progress,
        r.attendance,
        r.avg_score,
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.join_date),
      ].join(','));
    }

    return csvLines.join('\n');
  },
};

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { pool, withTransaction } from '../config/db.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from '../services/auditService.ts';
import { mailService } from '../services/mailService.ts';
import { loadInstitutionDirectory } from '../services/learnerService.ts';
import {
  institutionService,
  parseSafeInstitutionId,
  syncInstitutionsCollectionToMySql,
} from '../services/institutionService.ts';
import { superadminCollectionKeySchema } from '../validators/lmsValidators.ts';
import { clearTokenVersionCache, invalidateTokenVersionCache } from '../middlewares/auth.ts';
import { invalidateMaintenanceModeCache } from '../middlewares/maintenanceMode.ts';
import { clearRequestCounters } from '../middlewares/rateLimiter.ts';
import { DEFAULT_CATALOG_CATEGORIES } from '../config/catalogDefaults.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

function formatSecurityLogRow(r: any) {
  const dt = r.created_at ? new Date(r.created_at) : new Date();
  const actionUpper = String(r.action || 'INFO').toUpperCase();
  const detailsStr = String(r.details || '');
  const isFailed = detailsStr.toLowerCase().includes('failed');

  let iconType = 'edit';
  let iconTone = 'purple';
  let tabGroup = 'Audit Trail';

  if (actionUpper === 'LOGIN') {
    iconType = isFailed ? 'shield-alert' : 'login';
    iconTone = isFailed ? 'red' : 'green';
    tabGroup = isFailed ? 'Security Events' : 'Login History';
  } else if (String(r.resource).includes('USER')) {
    iconType = 'user-plus';
    iconTone = 'blue';
    tabGroup = 'Access Control';
  } else if (String(r.resource).includes('FILE')) {
    iconType = 'file';
    iconTone = 'green';
    tabGroup = 'Activity Logs';
  }

  return {
    id: `db-log-${r.id}`,
    date: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    user: r.user_name || 'System',
    role: r.user_role || 'Admin',
    action: isFailed ? 'Failed Login' : `${r.action} (${r.resource})`,
    actionDanger: isFailed,
    details: detailsStr,
    ipAddress: r.ip_address || '127.0.0.1',
    status: isFailed ? 'Failed' : 'Success',
    iconType,
    iconTone,
    tabGroup,
    institutionId: Number(r.institution_id || 1),
    institutionName: String(r.institution_name || 'Universitas Sugeng Hartono (USH)'),
  };
}

function normalizeDbRole(role: string): 'admin' | 'program_manager' | 'tutor' | 'superadmin' | 'student' {
  const lower = String(role || '').toLowerCase();
  if (lower.includes('superadmin') || lower.includes('system')) return 'superadmin';
  if (lower.includes('program')) return 'program_manager';
  if (lower.includes('admin')) return 'admin';
  if (lower.includes('tutor') || lower.includes('teacher') || lower.includes('educator')) return 'tutor';
  return 'student';
}

async function syncUsersCollectionToMySql(usersList: any[]) {
  const validEntries = usersList
    .filter((item) => typeof item?.email === 'string' && item.email.trim().includes('@'))
    .map((item) => ({
      email: item.email.trim().toLowerCase(),
      name: String(item.name || item.email.split('@')[0]).slice(0, 255),
      role: normalizeDbRole(item.role),
      isActive: String(item.status || 'Active').toLowerCase() === 'active' ? 1 : 0,
      institutionId: Number(item.institutionId || 1) || 1,
      avatar: item.avatar || null,
    }));

  if (validEntries.length === 0) return;

  await withTransaction(async (conn) => {
    const emails = Array.from(new Set(validEntries.map((u) => u.email)));
    const [existingRows]: any = await conn.query(
      'SELECT id, email, name, role, is_active, institution_id FROM users WHERE email IN (?)',
      [emails]
    );

    const existingByEmail = new Map<string, any>();
    for (const row of existingRows) {
      existingByEmail.set(String(row.email).toLowerCase(), row);
    }

    for (const entry of validEntries) {
      const existing = existingByEmail.get(entry.email);
      if (existing) {
        const isExistingSuper = String(existing.role) === 'superadmin';
        const effectiveRole = isExistingSuper ? 'superadmin' : entry.role === 'superadmin' ? existing.role : entry.role;
        const effectiveActive = isExistingSuper ? 1 : entry.isActive;
        const changed =
          existing.name !== entry.name ||
          existing.role !== effectiveRole ||
          Number(existing.is_active) !== effectiveActive ||
          Number(existing.institution_id || 1) !== entry.institutionId;

        if (changed) {
          await conn.query(
            'UPDATE users SET name = ?, role = ?, is_active = ?, institution_id = ? WHERE id = ?',
            [entry.name, effectiveRole, effectiveActive, entry.institutionId, existing.id]
          );
          if (Number(existing.is_active) !== effectiveActive || existing.role !== effectiveRole) {
            invalidateTokenVersionCache(existing.id);
          }
        }
      } else {
        if (entry.role === 'superadmin') continue;
        const tempPassHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
        await conn.query(
          `INSERT INTO users (name, email, password_hash, role, avatar_url, institution_id, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [entry.name, entry.email, tempPassHash, entry.role, entry.avatar, entry.institutionId, entry.isActive]
        );
      }
    }
  });
}

async function syncTicketsCollectionToMySql(ticketsList: any[]) {
  if (!Array.isArray(ticketsList) || ticketsList.length === 0) return;
  const allowedStatuses = new Set(['Open', 'In Progress', 'Resolved', 'Closed']);
  for (const t of ticketsList) {
    const code = String(t?.ticketCode || '').trim();
    const status = String(t?.status || '').trim();
    if (!code || !allowedStatuses.has(status)) continue;
    await pool.query(
      'UPDATE support_tickets SET status = ? WHERE ticket_id = ?',
      [status, code]
    );
  }
}

async function syncContentRecordsToMySql(contentList: any[]) {
  if (!Array.isArray(contentList) || contentList.length === 0) return;
  const allowedStatuses = new Set(['Published', 'Pending Approval', 'Draft', 'Archived']);
  for (const item of contentList) {
    const rawId = String(item?.id || '').trim();
    const status = String(item?.status || '').trim();
    if (!allowedStatuses.has(status)) continue;

    if (rawId.startsWith('db-crs-')) {
      const courseId = Number(rawId.replace('db-crs-', ''));
      if (!Number.isFinite(courseId) || courseId <= 0) continue;
      await pool.query('UPDATE courses SET status = ? WHERE id = ?', [status, courseId]);
    } else if (rawId.startsWith('db-lc-')) {
      const lcId = Number(rawId.replace('db-lc-', ''));
      if (!Number.isFinite(lcId) || lcId <= 0) continue;
      const lcStatus = status === 'Draft' ? 'Draft' : status === 'Archived' ? 'Archived' : 'Published';
      await pool.query('UPDATE learning_contents SET status = ? WHERE id = ?', [lcStatus, lcId]);
    }
  }
}

async function syncProgramsCollectionToMySql(programsList: any[]) {
  if (!Array.isArray(programsList)) return;
  const [dbProgs]: any = await pool.query('SELECT id, code, name FROM programs WHERE institution_id = 1');
  const incomingIds = new Set<number>();
  const incomingTitles = new Set<string>();

  for (const p of programsList) {
    const rawId = String(p?.id || '');
    const title = String(p?.title || p?.name || '').trim();
    if (!title) continue;
    incomingTitles.add(title.toLowerCase());

    const code =
      p?.code ||
      (title.toUpperCase().includes('SHINE')
        ? 'SHINE'
        : title.toUpperCase().includes('GLORY')
        ? 'GLORY'
        : title.toUpperCase().includes('TRIUMPH')
        ? 'TRIUMPH'
        : title.toUpperCase().includes('EXCLUSIVE')
        ? 'EXCLUSIVE'
        : title.slice(0, 8).toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const description = p?.description || '';
    const status = p?.status === 'Draft' ? 'Planning' : p?.status === 'Archived' ? 'Completed' : 'Active';
    const learners = Number(p?.enrolled || p?.learners || 0);
    const tag = p?.type || 'Language Program';
    const price = Math.max(0, Number(p?.price ?? 0) || 0);
    let discountPercent: number | null =
      p?.discountPercent !== undefined && p?.discountPercent !== null && p?.discountPercent !== ''
        ? Math.min(100, Math.max(0, Number(p.discountPercent) || 0))
        : null;
    if (discountPercent === 0) discountPercent = null;
    let discountPrice: number | null =
      p?.discountPrice !== undefined && p?.discountPrice !== null && p?.discountPrice !== ''
        ? Math.max(0, Number(p.discountPrice) || 0)
        : null;
    if (discountPercent !== null) {
      discountPrice = Math.round(((price * (100 - discountPercent)) / 100) * 100) / 100;
    } else if (discountPrice !== null && price > 0 && discountPrice < price) {
      discountPercent = Math.round(((1 - discountPrice / price) * 100) * 100) / 100;
    } else {
      discountPrice = null;
      discountPercent = null;
    }
    const currency = String(p?.currency || 'IDR').slice(0, 10);
    const billingCycle = String(p?.billingCycle || 'Per Program').slice(0, 50);

    if (rawId.startsWith('db-prog-')) {
      const dbId = Number(rawId.replace('db-prog-', ''));
      if (Number.isFinite(dbId) && dbId > 0) {
        incomingIds.add(dbId);
        await pool.query(
          'UPDATE programs SET name = ?, code = ?, description = ?, status = ?, learners = ?, tag = ?, price = ?, discount_price = ?, discount_percent = ?, currency = ?, billing_cycle = ? WHERE id = ?',
          [title, code, description, status, learners, tag, price, discountPrice, discountPercent, currency, billingCycle, dbId]
        );
        continue;
      }
    }

    const existing = dbProgs.find(
      (dp: any) =>
        dp.name.toLowerCase() === title.toLowerCase() ||
        (code && dp.code.toUpperCase() === code.toUpperCase())
    );
    if (existing) {
      incomingIds.add(existing.id);
      await pool.query(
        'UPDATE programs SET name = ?, code = ?, description = ?, status = ?, learners = ?, tag = ?, price = ?, discount_price = ?, discount_percent = ?, currency = ?, billing_cycle = ? WHERE id = ?',
        [title, code, description, status, learners, tag, price, discountPrice, discountPercent, currency, billingCycle, existing.id]
      );
    } else {
      const [insertRes]: any = await pool.query(
        `INSERT INTO programs (code, name, period, learners, status, progress, tag, badge_bg, description, price, discount_price, discount_percent, currency, billing_cycle, institution_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [code, title, '2026 Academic Year', learners, status, 70, tag, 'emerald', description, price, discountPrice, discountPercent, currency, billingCycle]
      );
      incomingIds.add(insertRes.insertId);
    }
  }

  if (programsList.length > 0) {
    for (const dp of dbProgs) {
      if (!incomingIds.has(dp.id) && !incomingTitles.has(dp.name.toLowerCase())) {
        await pool.query('DELETE FROM programs WHERE id = ?', [dp.id]);
      }
    }
  }
}

const SEARCH_NAV_TARGETS = new Set([
  'user-management',
  'program-catalogue',
  'content-management',
  'assessment-library',
  'support-helpdesk',
]);

async function ensureSearchDocumentsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS search_documents (
      id INT AUTO_INCREMENT PRIMARY KEY,
      source VARCHAR(40) NOT NULL,
      source_key VARCHAR(80) NOT NULL,
      title VARCHAR(255) NOT NULL,
      body TEXT,
      nav_target VARCHAR(80) NOT NULL,
      rebuilt_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_search_source (source, source_key)
    ) ENGINE=InnoDB
  `);
}

export const superadminController = {
  getState: asyncHandler(async (req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT collection_key, payload, version, updated_at FROM superadmin_collections'
    );
    const collections: Record<string, any> = {};
    const versions: Record<string, number> = {};

    for (const row of rows) {
      try {
        collections[row.collection_key] = JSON.parse(row.payload);
        versions[row.collection_key] = Number(row.version || 1);
      } catch {
        // Ignore corrupted JSON payload safely
      }
    }

    // Merge relational support_tickets into collections.tickets so Student/Admin tickets appear in Superadmin Helpdesk
    const [dbTickets]: any = await pool.query(
      'SELECT * FROM support_tickets ORDER BY id DESC LIMIT 100'
    );
    if (Array.isArray(dbTickets) && dbTickets.length > 0) {
      const existingTickets: any[] = Array.isArray(collections.tickets) ? collections.tickets : [];
      const byCode = new Map<string, any>();
      for (const et of existingTickets) {
        if (et?.ticketCode) byCode.set(String(et.ticketCode), et);
      }
      const relationalMapped = dbTickets.map((t: any) => {
        const code = String(t.ticket_id || `#ELW-${t.id}`);
        const prev = byCode.get(code);
        const status = t.status || prev?.status || 'Open';
        const statusTone =
          status === 'Resolved'
            ? 'green'
            : status === 'In Progress'
            ? 'amber'
            : status === 'Closed'
            ? 'slate'
            : 'red';
        const priority = t.priority || prev?.priority || 'Medium';
        const priorityTone = priority === 'High' ? 'red' : priority === 'Low' ? 'blue' : 'amber';
        return {
          id: prev?.id || `db-tkt-${t.id}`,
          ticketCode: code,
          subject: t.subject,
          description: t.description || prev?.description || t.subject,
          userName: t.created_by_email ? String(t.created_by_email).split('@')[0] : prev?.userName || 'Campus User',
          userRole: prev?.userRole || 'Learner',
          userInstitution: Number(t.institution_id || 1) === 1 ? 'USH' : `Inst #${t.institution_id}`,
          category: t.category || prev?.category || 'Technical Issue',
          categoryTone: prev?.categoryTone || 'blue',
          priority,
          priorityTone,
          status,
          statusTone,
          createdDate: t.last_updated || prev?.createdDate || 'Today',
          createdTime: prev?.createdTime || 'Live',
        };
      });
      const seenCodes = new Set(relationalMapped.map((r: any) => r.ticketCode));
      collections.tickets = [
        ...relationalMapped,
        ...existingTickets.filter((et) => !seenCodes.has(String(et?.ticketCode))),
      ];
    }

    // Merge relational programs into collections.programs
    const [dbPrograms]: any = await pool.query(
      'SELECT * FROM programs ORDER BY id ASC LIMIT 200'
    );
    if (Array.isArray(dbPrograms) && dbPrograms.length > 0) {
      const dbByTitle = new Map<string, any>();
      for (const dp of dbPrograms) {
        dbByTitle.set(String(dp.name || '').toLowerCase(), dp);
      }
      const existingPrograms: any[] = Array.isArray(collections.programs)
        ? collections.programs.map((p: any) => {
            const match = dbByTitle.get(String(p?.title || '').toLowerCase());
            if (!match) return p;
            return {
              ...p,
              price: Number(match.price ?? p.price ?? 0),
              discountPrice:
                match.discount_price !== null && match.discount_price !== undefined
                  ? Number(match.discount_price)
                  : p.discountPrice ?? null,
              discountPercent:
                match.discount_percent !== null && match.discount_percent !== undefined
                  ? Number(match.discount_percent)
                  : p.discountPercent ?? null,
              currency: match.currency || p.currency || 'IDR',
              billingCycle: match.billing_cycle || p.billingCycle || 'Per Program',
            };
          })
        : [];
      const seenTitles = new Set(existingPrograms.map((p: any) => String(p?.title || '').toLowerCase()));
      const mappedDbProgs = dbPrograms
        .filter((p: any) => !seenTitles.has(String(p.name || '').toLowerCase()))
        .map((p: any) => ({
          id: `db-prog-${p.id}`,
          title: p.name,
          description: p.description || `${p.period || 'Academic Program'} (${p.code || 'CORE'})`,
          thumbnail: '/image/superadmin/prog-general-english.png',
          type: p.tag || 'General English',
          typeTone: 'blue' as const,
          level: 'Intermediate',
          levelTone: 'blue' as const,
          units: 12,
          enrolled: Number(p.learners || 0),
          institutions: 1,
          status: p.status === 'Planning' ? 'Draft' : 'Active',
          price: Number(p.price ?? 0),
          discountPrice:
            p.discount_price !== null && p.discount_price !== undefined
              ? Number(p.discount_price)
              : null,
          discountPercent:
            p.discount_percent !== null && p.discount_percent !== undefined
              ? Number(p.discount_percent)
              : null,
          currency: p.currency || 'IDR',
          billingCycle: p.billing_cycle || 'Per Program',
          lastUpdatedDate: 'Live DB',
          lastUpdatedTime: 'Synced',
        }));
      collections.programs = [...existingPrograms, ...mappedDbProgs];
    }

    // Merge relational courses into collections.contentRecords
    const [dbCourses]: any = await pool.query(
      'SELECT * FROM courses ORDER BY id ASC LIMIT 200'
    );
    if (Array.isArray(dbCourses)) {
      const dbCourseById = new Map<string, any>();
      for (const c of dbCourses) {
        dbCourseById.set(`db-crs-${c.id}`, c);
      }

      const mapDbStatus = (raw: string) =>
        raw === 'Draft'
          ? 'Draft'
          : raw === 'Archived'
          ? 'Archived'
          : raw === 'Pending Approval'
          ? 'Pending Approval'
          : 'Published';

      const existingContent: any[] = Array.isArray(collections.contentRecords)
        ? collections.contentRecords
            .filter((item: any) => !String(item?.id || '').startsWith('db-crs-') || dbCourseById.has(String(item.id)))
            .map((item: any) => {
              const dbMatch = dbCourseById.get(String(item?.id || ''));
              if (!dbMatch) return item;
              return {
                ...item,
                title: dbMatch.title,
                description: dbMatch.description || item.description,
                program: dbMatch.program || item.program,
                status: mapDbStatus(dbMatch.status),
              };
            })
        : [];

      const seenIds = new Set(existingContent.map((c: any) => String(c?.id || '')));
      const seenCourseTitles = new Set(
        existingContent.map((c: any) => String(c?.title || '').toLowerCase())
      );
      const mappedDbCourses = dbCourses
        .filter(
          (c: any) =>
            !seenIds.has(`db-crs-${c.id}`) &&
            !seenCourseTitles.has(String(c.title || '').toLowerCase())
        )
        .map((c: any) => ({
          id: `db-crs-${c.id}`,
          title: c.title,
          description: c.description || `${c.category || 'Course'} (${c.program || 'Core'})`,
          program: c.program || 'General English Program',
          type: 'Interactive' as const,
          typeTone: 'blue' as const,
          tabGroup: 'Learning Materials' as const,
          lastUpdatedDate: 'Live DB',
          lastUpdatedAuthor: 'Admin Submission',
          status: mapDbStatus(c.status),
          views: 0,
          level: 'All Levels',
          duration: '-',
          fileSize: '-',
        }));
      if (existingContent.length > 0 || mappedDbCourses.length > 0) {
        collections.contentRecords = [...existingContent, ...mappedDbCourses];
      }
    }

    // Merge relational assessments into collections.assessmentRecords
    const [dbAssessments]: any = await pool.query(
      'SELECT * FROM assessments ORDER BY id ASC LIMIT 200'
    );
    const existingAssessments: any[] = Array.isArray(collections.assessmentRecords)
      ? collections.assessmentRecords
      : [];
    if (Array.isArray(dbAssessments) && dbAssessments.length > 0) {
      const seenAssTitles = new Set(
        existingAssessments.map((a: any) => String(a?.title || '').toLowerCase())
      );
      const mappedDbAss = dbAssessments
        .filter((a: any) => !seenAssTitles.has(String(a.title || '').toLowerCase()))
        .map((a: any) => ({
          id: `db-ass-${a.id}`,
          title: a.title,
          description: `${a.type || 'Quiz'} • ${a.class_name || 'Class'} (Due: ${a.due_date || 'TBD'})`,
          type: a.type === 'Quiz' ? 'Quiz' : 'Test Package',
          typeTone: 'purple' as const,
          program: a.program || 'General English Program',
          skills: [{ label: 'Grammar', tone: 'blue' as const }],
          itemsCount: Number(a.total_submissions || 20),
          difficulty: 'Intermediate' as const,
          difficultyTone: 'blue' as const,
          status: a.status === 'Draft' ? 'Draft' : 'Published',
          lastUpdatedDate: 'Live DB',
          lastUpdatedAuthor: 'DB Sync',
        }));
      collections.assessmentRecords = [...existingAssessments, ...mappedDbAss];
    } else {
      collections.assessmentRecords = existingAssessments;
    }

    // Merge relational users into collections.users & ensure complete ManagedUserRecord shape
    const [dbUsers]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, phone, gender, date_of_birth, institution_id,
              is_active, last_login_at, created_at
       FROM users
       ORDER BY id ASC
       LIMIT 250`
    );
    const institutionMetaById = new Map<number, any>();
    const collectionInstitutions = Array.isArray(collections.institutions)
      ? collections.institutions
      : [];
    for (const inst of collectionInstitutions) {
      const n = Number(String(inst?.id ?? '').replace(/\D/g, '')) || Number(inst?.id);
      if (Number.isFinite(n) && n > 0) institutionMetaById.set(n, inst);
    }
    const existingUsers: any[] = Array.isArray(collections.users) ? collections.users : [];
    const mapRoleLabel = (r: string) => {
      const lower = String(r || '').toLowerCase();
      if (lower.includes('superadmin') || lower.includes('system'))
        return { role: 'System Admin', roleTone: 'red' };
      if (lower.includes('program'))
        return { role: 'Program Manager', roleTone: 'green' };
      if (lower.includes('admin'))
        return { role: 'Institution Admin', roleTone: 'amber' };
      if (lower.includes('tutor') || lower.includes('teacher'))
        return { role: 'Tutor', roleTone: 'purple' };
      return { role: 'Learner', roleTone: 'blue' };
    };
    const formatDob = (value: unknown) => {
      if (!value) return 'Not set';
      const raw = String(value);
      if (!raw || raw === 'Not set') return 'Not set';
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return raw;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    const formatStamp = (value: unknown) => {
      if (!value) return null;
      const d = new Date(String(value));
      if (Number.isNaN(d.getTime())) return null;
      return {
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      };
    };
    const normalizeUserRecord = (u: any, idx: number) => {
      const roleInfo = mapRoleLabel(u?.role);
      const institutionId = Number(u?.institutionId ?? u?.institution_id ?? 0) || 0;
      const inst = institutionId ? institutionMetaById.get(institutionId) : null;
      const codePrefix = String(inst?.shortName || 'USR')
        .replace(/[()]/g, '')
        .replace(/\s+/g, '')
        .toUpperCase() || 'USR';
      const lastLogin = formatStamp(u?.last_login_at || u?.lastLoginAt);
      const created = formatStamp(u?.created_at || u?.accountCreated);
      const phone = String(u?.phone || '').trim();
      const gender = String(u?.gender || '').trim();
      const dobSource = u?.dob ?? u?.date_of_birth ?? u?.dateOfBirth;
      const programEnrollment = String(u?.programEnrollment || '').trim();
      const batchInfo = String(u?.batchInfo || '').trim();
      return {
        id: String(u?.id || `u-db-${idx + 1}`),
        code: String(u?.code || `${codePrefix}-USR-${String(u?.id || idx + 1).padStart(3, '0')}`),
        name: String(u?.name || String(u?.email || 'User').split('@')[0]),
        avatar: u?.avatar || u?.avatar_url || undefined,
        largeAvatar: u?.largeAvatar || u?.avatar || u?.avatar_url || undefined,
        email: String(u?.email || ''),
        phone: phone || 'Not set',
        dob: formatDob(dobSource),
        gender: gender || 'Not Specified',
        institutionId: institutionId || undefined,
        institutionName: String(
          u?.institutionName ||
            inst?.name ||
            (institutionId ? `Institution #${institutionId}` : 'Unassigned institution')
        ),
        institutionSubName: u?.institutionSubName ?? inst?.shortName ?? '',
        institutionTypeLabel: String(
          u?.institutionTypeLabel || inst?.fullTypeLabel || inst?.type || 'Institution'
        ),
        institutionLogo: String(
          u?.institutionLogo || inst?.logo || '/image/superadmin/inst-ush.png'
        ),
        role: u?.role && String(u.role).includes(' ') ? u.role : roleInfo.role,
        roleTone: u?.roleTone || roleInfo.roleTone,
        programEnrollment: programEnrollment || 'Not enrolled',
        batchInfo: batchInfo || 'Not enrolled',
        status:
          u?.status === 'Inactive' || u?.is_active === 0 ? 'Inactive' : 'Active',
        lastActiveDate: String(u?.lastActiveDate || lastLogin?.date || 'Not yet'),
        lastActiveTime: String(u?.lastActiveTime || lastLogin?.time || ''),
        accountCreated: String(
          u?.accountCreated ||
            (created ? `${created.date}, ${created.time}` : 'Unknown')
        ),
        twoFactorEnabled: Boolean(u?.twoFactorEnabled),
      };
    };

    const normalizedExistingUsers = existingUsers
      .filter((u: any) => u && typeof u === 'object' && u.email !== 'synced-tutor@elingway.id')
      .map((u: any, idx: number) => normalizeUserRecord(u, idx));
    const seenEmails = new Set(
      normalizedExistingUsers.map((u: any) => String(u.email).toLowerCase())
    );
    const mappedDbUsers = (Array.isArray(dbUsers) ? dbUsers : [])
      .filter((u: any) => u.email && !seenEmails.has(String(u.email).toLowerCase()))
      .map((u: any, idx: number) =>
        normalizeUserRecord(u, normalizedExistingUsers.length + idx)
      );
    if (normalizedExistingUsers.length > 0 || mappedDbUsers.length > 0) {
      collections.users = [...normalizedExistingUsers, ...mappedDbUsers];
    }

    if (!collections.catalogCategories || typeof collections.catalogCategories !== 'object') {
      collections.catalogCategories = DEFAULT_CATALOG_CATEGORIES;
    }

    res.json(ApiResponse.ok(collections, 'Superadmin state retrieved successfully', { versions }));
  }),

  getCatalogCategories: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'catalogCategories' LIMIT 1"
    );
    let parsed: any = null;
    if (rows.length > 0 && rows[0].payload) {
      try {
        parsed = JSON.parse(rows[0].payload);
      } catch {
        parsed = null;
      }
    }
    const data = {
      assessmentCategories:
        Array.isArray(parsed?.assessmentCategories) && parsed.assessmentCategories.length > 0
          ? parsed.assessmentCategories
          : DEFAULT_CATALOG_CATEGORIES.assessmentCategories,
      courseCategories:
        Array.isArray(parsed?.courseCategories) && parsed.courseCategories.length > 0
          ? parsed.courseCategories
          : DEFAULT_CATALOG_CATEGORIES.courseCategories,
    };
    res.json(ApiResponse.ok(data, 'Catalog categories retrieved successfully'));
  }),

  saveCollection: asyncHandler(async (req: Request, res: Response) => {
    const parsedKey = superadminCollectionKeySchema.safeParse(req.params.key);
    if (!parsedKey.success) {
      throw ApiError.badRequest(`Invalid collection key: '${req.params.key}'`);
    }

    const key = parsedKey.data;
    const { data, expectedVersion } = req.body;
    if (data === undefined) {
      throw ApiError.badRequest('Payload data is required');
    }

    const [existing]: any = await pool.query(
      'SELECT version FROM superadmin_collections WHERE collection_key = ? LIMIT 1',
      [key]
    );
    const currentVersion = existing.length > 0 ? Number(existing[0].version || 1) : 0;

    if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
      throw ApiError.conflict(
        `Collection '${key}' was modified by another administrator (expected version ${expectedVersion}, current ${currentVersion}).`
      );
    }

    const nextVersion = currentVersion + 1;
    const actor = req.user?.name || 'Super Administrator';
    const serialized = JSON.stringify(data);

    await pool.query(
      `INSERT INTO superadmin_collections (collection_key, payload, version, updated_by)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), version = VALUES(version), updated_by = VALUES(updated_by)`,
      [key, serialized, nextVersion, actor]
    );

    if (key === 'users' && Array.isArray(data)) {
      await syncUsersCollectionToMySql(data);
    } else if (key === 'institutions' && Array.isArray(data)) {
      await syncInstitutionsCollectionToMySql(data);
    } else if (key === 'tickets' && Array.isArray(data)) {
      await syncTicketsCollectionToMySql(data);
    } else if (key === 'contentRecords' && Array.isArray(data)) {
      await syncContentRecordsToMySql(data);
    } else if (key === 'programs' && Array.isArray(data)) {
      await syncProgramsCollectionToMySql(data);
    } else if (key === 'generalSettings') {
      invalidateMaintenanceModeCache();
    }

    await auditService.record({
      userId: req.user?.id,
      userName: actor,
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'SUPERADMIN_STATE',
      details: `Persisted Superadmin collection '${key}' v${nextVersion} (${Buffer.byteLength(serialized, 'utf8')} bytes)`,
      institutionId: req.user?.institutionId || 1,
    });

    res.json(
      ApiResponse.ok(
        {
          key,
          version: nextVersion,
          updatedBy: actor,
          updatedAt: new Date().toISOString(),
        },
        `Collection '${key}' persisted to MySQL`
      )
    );
  }),

  getSecurityLogs: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      `SELECT al.*, COALESCE(ip.institution_name, 'Universitas Sugeng Hartono (USH)') AS institution_name
       FROM audit_logs al
       LEFT JOIN institution_profile ip
         ON COALESCE(ip.institution_id, ip.id) = COALESCE(al.institution_id, 1)
       ORDER BY al.id DESC LIMIT 200`
    );
    const mapped = rows.map(formatSecurityLogRow);

    res.json(ApiResponse.ok(mapped, 'Superadmin security logs retrieved from MySQL'));
  }),

  getHealthMetrics: asyncHandler(async (_req: Request, res: Response) => {
    const pingStart = Date.now();
    await pool.query('SELECT 1');
    const dbLatencyMs = Math.max(1, Date.now() - pingStart);

    const [
      [usersCount],
      [activeUsersCount],
      [programsCount],
      [coursesCount],
      [classesCount],
      [submissionsCount],
      [feedbacksCount],
      [auditCount],
      [roleRows],
      [dailyRows],
      [pendingPaymentsRows],
      [pendingProposalsRows],
      [pendingCoursesRows],
      [openTicketsRows],
      [usersByInstRows],
      [classesByInstRows],
      [paymentsByInstRows],
      [announcementsByInstRows],
      [recentLogRows],
      [failedLogRows],
      directory,
    ]: any = await Promise.all([
      pool.query("SELECT COUNT(*) AS total FROM users WHERE role <> 'superadmin'"),
      pool.query("SELECT COUNT(*) AS total FROM users WHERE role <> 'superadmin' AND is_active = 1"),
      pool.query('SELECT COUNT(*) AS total FROM programs'),
      pool.query('SELECT COUNT(*) AS total FROM courses'),
      pool.query('SELECT COUNT(*) AS total FROM teacher_classes'),
      pool.query('SELECT COUNT(*) AS total FROM student_submissions'),
      pool.query('SELECT COUNT(*) AS total FROM teacher_feedbacks'),
      pool.query('SELECT COUNT(*) AS total FROM audit_logs'),
      pool.query("SELECT role, COUNT(*) AS cnt FROM users WHERE role <> 'superadmin' GROUP BY role"),
      pool.query(
        `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS dayKey,
                COUNT(*) AS events,
                COUNT(DISTINCT COALESCE(CAST(user_id AS CHAR), NULLIF(TRIM(user_name), ''))) AS activeUsers
         FROM audit_logs
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
         GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
         ORDER BY dayKey ASC`
      ),
      pool.query(
        "SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS totalAmount FROM program_payments WHERE status = 'Pending'"
      ),
      pool.query("SELECT COUNT(*) AS cnt FROM teacher_proposals WHERE status = 'Pending'"),
      pool.query("SELECT COUNT(*) AS cnt FROM courses WHERE status = 'Pending Approval'"),
      pool.query("SELECT COUNT(*) AS cnt FROM support_tickets WHERE status IN ('Open', 'In Progress')"),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, role, COUNT(*) AS cnt
         FROM users
         WHERE role <> 'superadmin'
         GROUP BY COALESCE(institution_id, 1), role`
      ),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, COUNT(*) AS cnt
         FROM classes
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, COUNT(*) AS cnt
         FROM program_payments
         WHERE status = 'Pending'
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, COUNT(*) AS cnt
         FROM announcements
         WHERE status = 'Published'
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 8'),
      pool.query(
        "SELECT * FROM audit_logs WHERE LOWER(COALESCE(details, '')) LIKE '%failed%' ORDER BY id DESC LIMIT 4"
      ),
      loadInstitutionDirectory(),
    ]);

    const roleBreakdown = { learners: 0, tutors: 0, managers: 0, admins: 0, total: 0 };
    for (const r of roleRows) {
      const n = Number(r.cnt || 0);
      roleBreakdown.total += n;
      if (r.role === 'student') roleBreakdown.learners += n;
      else if (r.role === 'tutor' || r.role === 'teacher') roleBreakdown.tutors += n;
      else if (r.role === 'program_manager') roleBreakdown.managers += n;
      else if (r.role === 'admin') roleBreakdown.admins += n;
    }

    const dailyMap = new Map<string, { events: number; activeUsers: number }>();
    for (const d of dailyRows) {
      dailyMap.set(String(d.dayKey), {
        events: Number(d.events || 0),
        activeUsers: Number(d.activeUsers || 0),
      });
    }
    const activitySeries: Array<{ label: string; events: number; activeUsers: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const match = dailyMap.get(key);
      activitySeries.push({
        label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        events: match?.events ?? 0,
        activeUsers: match?.activeUsers ?? 0,
      });
    }

    // Build real multi-campus overview from directory + live MySQL counts
    const instUsersMap = new Map<
      number,
      { learners: number; tutors: number; admins: number; total: number }
    >();
    for (const row of usersByInstRows) {
      const instId = Number(row.institution_id || 1);
      const bucket = instUsersMap.get(instId) || {
        learners: 0,
        tutors: 0,
        admins: 0,
        total: 0,
      };
      const n = Number(row.cnt || 0);
      bucket.total += n;
      if (row.role === 'student') bucket.learners += n;
      else if (row.role === 'tutor' || row.role === 'teacher') bucket.tutors += n;
      else bucket.admins += n;
      instUsersMap.set(instId, bucket);
    }

    const classesByInst = new Map<number, number>(
      classesByInstRows.map((r: any) => [Number(r.institution_id || 1), Number(r.cnt || 0)])
    );
    const pendingPayByInst = new Map<number, number>(
      paymentsByInstRows.map((r: any) => [Number(r.institution_id || 1), Number(r.cnt || 0)])
    );
    const annByInst = new Map<number, number>(
      announcementsByInstRows.map((r: any) => [Number(r.institution_id || 1), Number(r.cnt || 0)])
    );

    const campusIdSet = new Set<number>();
    for (const c of directory.campuses) campusIdSet.add(Number(c.id));
    for (const id of instUsersMap.keys()) campusIdSet.add(id);
    if (campusIdSet.size === 0) campusIdSet.add(1);

    const campusOverview = Array.from(campusIdSet)
      .sort((a, b) => a - b)
      .map((instId) => {
        const entry = directory.entries.get(instId);
        const u = instUsersMap.get(instId) || { learners: 0, tutors: 0, admins: 0, total: 0 };
        return {
          institutionId: instId,
          name: entry?.name || directory.nameMap.get(instId) || `Campus #${instId}`,
          shortName: entry?.shortName || '',
          type: entry?.type || 'Institution',
          status: entry?.status || 'Active',
          learnersCount: u.learners,
          tutorsCount: u.tutors,
          adminsCount: u.admins,
          totalUsers: u.total,
          classesCount: classesByInst.get(instId) || 0,
          pendingPaymentsCount: pendingPayByInst.get(instId) || 0,
          publishedAnnouncementsCount: annByInst.get(instId) || 0,
        };
      });

    // Real runtime & service health probes (never fake green)
    const mem = process.memoryUsage();
    const memoryRssMb = Math.round((mem.rss / 1024 / 1024) * 10) / 10;
    const uptimeSeconds = Math.round(process.uptime());

    let storageWritable = false;
    try {
      if (!fs.existsSync(UPLOADS_ROOT)) {
        fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
      }
      fs.accessSync(UPLOADS_ROOT, fs.constants.W_OK);
      storageWritable = true;
    } catch {
      storageWritable = false;
    }

    const smtpConfigured = mailService.isConfigured();

    const services = [
      {
        key: 'app',
        name: 'Application Server',
        status: 'operational' as const,
        detail: `${process.version} • ${memoryRssMb} MB RSS`,
      },
      {
        key: 'database',
        name: 'MySQL Database',
        status: 'operational' as const,
        detail: `${dbLatencyMs} ms ping`,
      },
      {
        key: 'storage',
        name: 'File Storage',
        status: storageWritable ? ('operational' as const) : ('degraded' as const),
        detail: storageWritable ? 'Writable upload volume' : 'Upload directory not writable',
      },
      {
        key: 'email',
        name: 'Email / SMTP Service',
        status: smtpConfigured ? ('operational' as const) : ('not_configured' as const),
        detail: smtpConfigured ? 'SMTP relay active' : 'SMTP_HOST not configured',
      },
      {
        key: 'security',
        name: 'Auth & Rate Limiter',
        status: 'operational' as const,
        detail: 'JWT + Token Revocation Guard',
      },
    ];

    const pendingQueues = {
      pendingPayments: Number(pendingPaymentsRows[0]?.cnt || 0),
      pendingPaymentsAmount: Number(pendingPaymentsRows[0]?.totalAmount || 0),
      pendingProposals: Number(pendingProposalsRows[0]?.cnt || 0),
      pendingCourses: Number(pendingCoursesRows[0]?.cnt || 0),
      openTickets: Number(openTicketsRows[0]?.cnt || 0),
    };

    const recentActivities = recentLogRows.map(formatSecurityLogRow);
    const securityAlerts = failedLogRows.map((row: any) => {
      const formatted = formatSecurityLogRow(row);
      return {
        id: `alert-${row.id}`,
        title: formatted.details || 'Failed login attempt detected',
        timestamp: `${formatted.date} ${formatted.time}`,
        user: formatted.user,
        ipAddress: formatted.ipAddress,
        tone: 'red' as const,
      };
    });

    res.json(
      ApiResponse.ok(
        {
          tables: {
            institutions: campusOverview.length,
            users: Number(usersCount[0]?.total || 0),
            activeUsers: Number(activeUsersCount[0]?.total || 0),
            programs: Number(programsCount[0]?.total || 0),
            courses: Number(coursesCount[0]?.total || 0),
            teacherClasses: Number(classesCount[0]?.total || 0),
            studentSubmissions: Number(submissionsCount[0]?.total || 0),
            teacherFeedbacks: Number(feedbacksCount[0]?.total || 0),
            auditLogs: Number(auditCount[0]?.total || 0),
          },
          roleBreakdown,
          activitySeries,
          pendingQueues,
          campusOverview,
          services,
          recentActivities,
          securityAlerts,
          runtime: {
            uptimeSeconds,
            memoryRssMb,
            dbLatencyMs,
            nodeVersion: process.version,
          },
        },
        'Superadmin system metrics retrieved'
      )
    );
  }),

  // --- Fase 1 PRD: Units (Program -> Course -> Unit) ---
  getUnits: asyncHandler(async (req: Request, res: Response) => {
    const courseId = req.query.courseId ? Number(req.query.courseId) : null;
    const [rows]: any = courseId
      ? await pool.query(
          'SELECT * FROM units WHERE course_id = ? ORDER BY unit_number ASC, id ASC LIMIT 200',
          [courseId]
        )
      : await pool.query('SELECT * FROM units ORDER BY course_id ASC, unit_number ASC LIMIT 200');

    res.json(
      ApiResponse.ok(
        rows.map((u: any) => ({
          id: String(u.id),
          courseId: Number(u.course_id),
          unitNumber: Number(u.unit_number),
          title: u.title,
          learningObjectives: u.learning_objectives || '',
          skillFocus: u.skill_focus || 'Grammar',
          createdAt: u.created_at,
        })),
        'Units retrieved successfully'
      )
    );
  }),

  createUnit: asyncHandler(async (req: Request, res: Response) => {
    const { courseId, unitNumber, title, learningObjectives, skillFocus } = req.body;
    const institutionId = req.user?.institutionId || 1;
    const [result]: any = await pool.query(
      `INSERT INTO units (course_id, unit_number, title, learning_objectives, skill_focus, institution_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [courseId, unitNumber || 1, title, learningObjectives || '', skillFocus || 'Grammar', institutionId]
    );
    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: 'superadmin',
      action: 'CREATE',
      resource: 'UNITS',
      details: `Created Unit ${unitNumber || 1}: ${title} (Course #${courseId}, Skill: ${skillFocus || 'Grammar'})`,
      institutionId,
    });
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          courseId: Number(courseId),
          unitNumber: Number(unitNumber || 1),
          title,
          learningObjectives: learningObjectives || '',
          skillFocus: skillFocus || 'Grammar',
        },
        'Unit created successfully'
      )
    );
  }),

  deleteUnit: asyncHandler(async (req: Request, res: Response) => {
    await pool.query('DELETE FROM units WHERE id = ?', [req.params.id]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Unit deleted successfully'));
  }),

  // --- Fase 1 PRD: Assign Program (SHINE/GLORY/TRIUMPH/EXCLUSIVE) to Student ---
  getStudentPrograms: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT * FROM student_programs ORDER BY assigned_at DESC LIMIT 200'
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          studentEmail: r.student_email,
          studentName: r.student_name || r.student_email.split('@')[0],
          programCode: r.program_code,
          programName: r.program_name,
          assignedBy: r.assigned_by || 'Super Administrator',
          assignedAt: r.assigned_at,
        })),
        'Student program assignments retrieved'
      )
    );
  }),

  assignStudentProgram: asyncHandler(async (req: Request, res: Response) => {
    const { studentEmail, studentName, programCode, programName } = req.body;
    const institutionId = req.user?.institutionId || 1;
    const assignedBy = req.user?.name || 'Super Administrator';
    const resolvedName = programName || `${programCode} Program`;
    const normalizedEmail = String(studentEmail).trim().toLowerCase();

    await pool.query(
      `INSERT INTO student_programs (student_email, student_name, program_code, program_name, assigned_by, institution_id)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE program_name = VALUES(program_name), student_name = VALUES(student_name), assigned_by = VALUES(assigned_by)`,
      [normalizedEmail, studentName || normalizedEmail.split('@')[0], programCode, resolvedName, assignedBy, institutionId]
    );

    const [rows]: any = await pool.query(
      'SELECT * FROM student_programs WHERE institution_id = ? AND student_email = ? AND program_code = ? LIMIT 1',
      [institutionId, normalizedEmail, programCode]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: assignedBy,
      userRole: 'superadmin',
      action: 'CREATE',
      resource: 'STUDENT_PROGRAMS',
      details: `Assigned program ${programCode} to ${normalizedEmail}`,
      institutionId,
    });

    const row = rows[0];
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(row?.id || ''),
          studentEmail: normalizedEmail,
          studentName: row?.student_name || studentName || normalizedEmail.split('@')[0],
          programCode,
          programName: resolvedName,
          assignedBy,
          assignedAt: row?.assigned_at || new Date().toISOString(),
        },
        `Program ${programCode} assigned to ${normalizedEmail}`
      )
    );
  }),

  removeStudentProgram: asyncHandler(async (req: Request, res: Response) => {
    await pool.query('DELETE FROM student_programs WHERE id = ?', [req.params.id]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Student program assignment removed'));
  }),

  // --- Fase 1 PRD: Teacher Proposals Approval Queue ---
  getProposals: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT * FROM teacher_proposals ORDER BY FIELD(status, "Pending", "Approved", "Rejected"), created_at DESC LIMIT 200'
    );
    res.json(
      ApiResponse.ok(
        rows.map((p: any) => ({
          id: String(p.id),
          title: p.title,
          proposalType: p.proposal_type,
          programCode: p.program_code,
          description: p.description || '',
          submittedByEmail: p.submitted_by_email,
          submittedByName: p.submitted_by_name,
          status: p.status,
          reviewNote: p.review_note || '',
          reviewedBy: p.reviewed_by || '',
          publishedSectionId: p.published_section_id ? String(p.published_section_id) : null,
          createdAt: p.created_at,
        })),
        'Teacher proposals retrieved'
      )
    );
  }),

  reviewProposal: asyncHandler(async (req: Request, res: Response) => {
    const { status, reviewNote, shuffleQuestions, navigationMode } = req.body;
    const reviewer = req.user?.name || 'Super Administrator';
    const institutionId = req.user?.institutionId || 1;
    const [existing]: any = await pool.query(
      'SELECT * FROM teacher_proposals WHERE id = ? LIMIT 1',
      [req.params.id]
    );
    if (!Array.isArray(existing) || existing.length === 0) {
      throw ApiError.notFound('Proposal not found');
    }

    const proposal = existing[0];
    let publishedSectionId: number | null = proposal.published_section_id ? Number(proposal.published_section_id) : null;

    if (status === 'Approved' && String(proposal.proposal_type) === 'Assessment' && !publishedSectionId) {
      const [secResult]: any = await pool.query(
        `INSERT INTO assessment_sections
         (assessment_id, title, section_order, navigation_mode, program_code, time_limit_minutes, max_attempts, passing_score, shuffle_questions, shuffle_options, review_policy, status, institution_id)
         VALUES (0, ?, 1, ?, ?, 20, 3, 70, ?, 1, 'full_review', 'Published', ?)`,
        [
          proposal.title,
          navigationMode || 'flexible',
          proposal.program_code || 'SHINE',
          shuffleQuestions !== undefined ? (shuffleQuestions ? 1 : 0) : 1,
          institutionId,
        ]
      );
      publishedSectionId = Number(secResult.insertId);
    }

    await pool.query(
      'UPDATE teacher_proposals SET status = ?, review_note = ?, reviewed_by = ?, published_section_id = ? WHERE id = ?',
      [status, reviewNote || '', reviewer, publishedSectionId, req.params.id]
    );

    await auditService.record({
      userId: req.user?.id,
      userName: reviewer,
      userRole: 'superadmin',
      action: 'UPDATE',
      resource: 'TEACHER_PROPOSALS',
      details: `${status} teacher proposal #${req.params.id} ('${proposal.title}')${publishedSectionId ? ` -> published section #${publishedSectionId}` : ''}`,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          id: String(req.params.id),
          status,
          reviewNote: reviewNote || '',
          reviewedBy: reviewer,
          publishedSectionId: publishedSectionId ? String(publishedSectionId) : null,
        },
        `Proposal marked as ${status}`
      )
    );
  }),

  // --- Fase 2 PRD: Unit-Based Learning Content CMS (Watch & Explore, Gamified, Smartbook) ---
  getLearningContents: asyncHandler(async (req: Request, res: Response) => {
    const { programCode, contentType } = req.query;
    const conditions: string[] = [];
    const params: any[] = [];
    if (programCode) {
      conditions.push('program_code = ?');
      params.push(String(programCode));
    }
    if (contentType) {
      conditions.push('content_type = ?');
      params.push(String(contentType));
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows]: any = await pool.query(
      `SELECT * FROM learning_contents ${whereClause} ORDER BY program_code ASC, unit_number ASC, id ASC LIMIT 200`,
      params
    );

    res.json(
      ApiResponse.ok(
        rows.map((r: any) => {
          let embeddedQuiz: any[] = [];
          if (r.embedded_quiz_json) {
            try {
              embeddedQuiz = JSON.parse(r.embedded_quiz_json);
            } catch {
              embeddedQuiz = [];
            }
          }
          return {
            id: String(r.id),
            programCode: r.program_code,
            unitNumber: Number(r.unit_number),
            unitTitle: r.unit_title,
            contentType: r.content_type,
            title: r.title,
            description: r.description || '',
            bodyText: r.body_text || '',
            learningObjectives: r.learning_objectives || '',
            videoUrl: r.video_url || '',
            audioUrl: r.audio_url || '',
            pptUrl: r.ppt_url || '',
            embeddedQuiz,
            durationLabel: r.duration_label || '10 mins',
            status: r.status || 'Published',
            createdAt: r.created_at,
          };
        }),
        'Learning contents retrieved'
      )
    );
  }),

  createLearningContent: asyncHandler(async (req: Request, res: Response) => {
    const {
      programCode,
      unitNumber,
      unitTitle,
      contentType,
      title,
      description,
      learningObjectives,
      bodyText,
      videoUrl,
      audioUrl,
      pptUrl,
      embeddedQuiz,
      durationLabel,
      status,
    } = req.body;
    const institutionId = req.user?.institutionId || 1;

    const objectives = learningObjectives || '';
    const [result]: any = await pool.query(
      `INSERT INTO learning_contents
       (program_code, unit_number, unit_title, content_type, title, description, learning_objectives, body_text, video_url, audio_url, ppt_url, embedded_quiz_json, duration_label, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        programCode || 'SHINE',
        unitNumber || 1,
        unitTitle,
        contentType,
        title,
        description || '',
        objectives,
        bodyText || '',
        videoUrl || '',
        audioUrl || '',
        pptUrl || '',
        JSON.stringify(Array.isArray(embeddedQuiz) ? embeddedQuiz : []),
        durationLabel || '10 mins',
        status || 'Published',
        institutionId,
      ]
    );

    const [courseRows]: any = await pool.query(
      `SELECT id FROM courses
       WHERE institution_id = ? AND (program_code = ? OR program LIKE ?)
       ORDER BY id ASC LIMIT 1`,
      [institutionId, programCode || 'SHINE', `%${programCode || 'SHINE'}%`]
    );
    const courseId = Number(courseRows[0]?.id || 0);
    if (courseId > 0) {
      const [unitRows]: any = await pool.query(
        'SELECT id FROM units WHERE institution_id = ? AND course_id = ? AND unit_number = ? LIMIT 1',
        [institutionId, courseId, unitNumber || 1]
      );
      if (unitRows[0]?.id) {
        await pool.query(
          'UPDATE units SET title = ?, learning_objectives = ? WHERE id = ?',
          [unitTitle, objectives, unitRows[0].id]
        );
      } else {
        await pool.query(
          `INSERT INTO units (course_id, unit_number, title, learning_objectives, skill_focus, institution_id)
           VALUES (?, ?, ?, ?, 'Grammar', ?)`,
          [courseId, unitNumber || 1, unitTitle, objectives, institutionId]
        );
      }
    }

    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: 'superadmin',
      action: 'CREATE',
      resource: 'LEARNING_CONTENTS',
      details: `Created ${contentType} content '${title}' (Program: ${programCode}, Unit ${unitNumber})`,
      institutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          programCode: programCode || 'SHINE',
          unitNumber: Number(unitNumber || 1),
          unitTitle,
          contentType,
          title,
          description: description || '',
          learningObjectives: objectives,
          bodyText: bodyText || '',
          videoUrl: videoUrl || '',
          audioUrl: audioUrl || '',
          pptUrl: pptUrl || '',
          embeddedQuiz: Array.isArray(embeddedQuiz) ? embeddedQuiz : [],
          durationLabel: durationLabel || '10 mins',
          status: status || 'Published',
        },
        'Unit learning content created successfully'
      )
    );
  }),

  deleteLearningContent: asyncHandler(async (req: Request, res: Response) => {
    await pool.query('DELETE FROM learning_contents WHERE id = ?', [req.params.id]);
    await pool.query('DELETE FROM student_unit_content_progress WHERE content_id = ?', [req.params.id]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Learning content deleted'));
  }),

  // --- Fase 3 PRD: Test Sections & 5-Type / 6-Skill Question Engine ---
  getExamSections: asyncHandler(async (_req: Request, res: Response) => {
    const [sections]: any = await pool.query(
      'SELECT * FROM assessment_sections ORDER BY section_order ASC, id ASC LIMIT 100'
    );
    const [questions]: any = await pool.query(
      'SELECT * FROM assessment_questions ORDER BY section_id ASC, question_order ASC, id ASC LIMIT 2000'
    );

    const bySection = new Map<number, any[]>();
    for (const q of questions) {
      let options: string[] = [];
      if (q.options_json) {
        try {
          options = JSON.parse(q.options_json);
        } catch {
          options = [];
        }
      }
      const list = bySection.get(Number(q.section_id)) || [];
      list.push({
        id: String(q.id),
        sectionId: Number(q.section_id),
        questionOrder: Number(q.question_order),
        questionType: q.question_type,
        skillCategory: q.skill_category,
        difficulty: q.difficulty,
        weight: Number(q.weight || 10),
        prompt: q.prompt,
        options,
        correctAnswer: q.correct_answer || '',
      });
      bySection.set(Number(q.section_id), list);
    }

    res.json(
      ApiResponse.ok(
        sections.map((s: any) => ({
          id: String(s.id),
          assessmentId: Number(s.assessment_id || 0),
          title: s.title,
          sectionOrder: Number(s.section_order || 1),
          navigationMode: s.navigation_mode || 'flexible',
          programCode: s.program_code || 'SHINE',
          timeLimitMinutes: Number(s.time_limit_minutes ?? 15),
          maxAttempts: Number(s.max_attempts ?? 3),
          passingScore: Number(s.passing_score ?? 70),
          shuffleQuestions: Boolean(s.shuffle_questions),
          shuffleOptions: Boolean(s.shuffle_options),
          adaptiveMode: Boolean(s.adaptive_mode),
          adaptiveQuestionLimit: Number(s.adaptive_question_limit ?? 10),
          reviewPolicy: s.review_policy || 'full_review',
          status: s.status || 'Published',
          questions: bySection.get(Number(s.id)) || [],
        })),
        'Exam sections retrieved'
      )
    );
  }),

  createExamSection: asyncHandler(async (req: Request, res: Response) => {
    const {
      assessmentId,
      title,
      sectionOrder,
      navigationMode,
      programCode,
      timeLimitMinutes,
      maxAttempts,
      passingScore,
      shuffleQuestions,
      shuffleOptions,
      adaptiveMode,
      adaptiveQuestionLimit,
      reviewPolicy,
      status,
    } = req.body;
    const institutionId = req.user?.institutionId || 1;
    const [result]: any = await pool.query(
      `INSERT INTO assessment_sections
       (assessment_id, title, section_order, navigation_mode, program_code, time_limit_minutes, max_attempts, passing_score, shuffle_questions, shuffle_options, adaptive_mode, adaptive_question_limit, review_policy, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        assessmentId || 0,
        title,
        sectionOrder || 1,
        navigationMode || 'flexible',
        programCode || 'SHINE',
        timeLimitMinutes ?? 15,
        maxAttempts ?? 3,
        passingScore ?? 70,
        shuffleQuestions ? 1 : 0,
        shuffleOptions ? 1 : 0,
        adaptiveMode ? 1 : 0,
        adaptiveQuestionLimit ?? 10,
        reviewPolicy || 'full_review',
        status || 'Published',
        institutionId,
      ]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          assessmentId: Number(assessmentId || 0),
          title,
          sectionOrder: Number(sectionOrder || 1),
          navigationMode: navigationMode || 'flexible',
          programCode: programCode || 'SHINE',
          timeLimitMinutes: Number(timeLimitMinutes ?? 15),
          maxAttempts: Number(maxAttempts ?? 3),
          passingScore: Number(passingScore ?? 70),
          shuffleQuestions: Boolean(shuffleQuestions),
          shuffleOptions: Boolean(shuffleOptions),
          adaptiveMode: Boolean(adaptiveMode),
          adaptiveQuestionLimit: Number(adaptiveQuestionLimit ?? 10),
          reviewPolicy: reviewPolicy || 'full_review',
          status: status || 'Published',
          questions: [],
        },
        'Exam section created'
      )
    );
  }),

  updateExamSectionSettings: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const [existing]: any = await pool.query('SELECT * FROM assessment_sections WHERE id = ? LIMIT 1', [id]);
    if (!Array.isArray(existing) || existing.length === 0) {
      throw ApiError.notFound('Exam section not found');
    }
    const cur = existing[0];
    const nextTime = req.body.timeLimitMinutes ?? cur.time_limit_minutes ?? 15;
    const nextAttempts = req.body.maxAttempts ?? cur.max_attempts ?? 3;
    const nextPassing = req.body.passingScore ?? cur.passing_score ?? 70;
    const nextShuffleQ =
      req.body.shuffleQuestions !== undefined ? (req.body.shuffleQuestions ? 1 : 0) : cur.shuffle_questions;
    const nextShuffleO =
      req.body.shuffleOptions !== undefined ? (req.body.shuffleOptions ? 1 : 0) : cur.shuffle_options;
    const nextAdaptive =
      req.body.adaptiveMode !== undefined ? (req.body.adaptiveMode ? 1 : 0) : (cur.adaptive_mode ?? 0);
    const nextAdaptiveLimit =
      req.body.adaptiveQuestionLimit ?? cur.adaptive_question_limit ?? 10;
    const nextReview = req.body.reviewPolicy ?? cur.review_policy ?? 'full_review';
    const nextNav = req.body.navigationMode ?? cur.navigation_mode ?? 'flexible';
    const nextStatus = req.body.status ?? cur.status ?? 'Published';

    await pool.query(
      `UPDATE assessment_sections
       SET time_limit_minutes = ?, max_attempts = ?, passing_score = ?, shuffle_questions = ?, shuffle_options = ?, adaptive_mode = ?, adaptive_question_limit = ?, review_policy = ?, navigation_mode = ?, status = ?
       WHERE id = ?`,
      [
        nextTime,
        nextAttempts,
        nextPassing,
        nextShuffleQ,
        nextShuffleO,
        nextAdaptive,
        nextAdaptiveLimit,
        nextReview,
        nextNav,
        nextStatus,
        id,
      ]
    );

    res.json(
      ApiResponse.ok(
        {
          id: String(id),
          timeLimitMinutes: Number(nextTime),
          maxAttempts: Number(nextAttempts),
          passingScore: Number(nextPassing),
          shuffleQuestions: Boolean(nextShuffleQ),
          shuffleOptions: Boolean(nextShuffleO),
          adaptiveMode: Boolean(nextAdaptive),
          adaptiveQuestionLimit: Number(nextAdaptiveLimit),
          reviewPolicy: nextReview,
          navigationMode: nextNav,
          status: nextStatus,
        },
        'Exam section settings updated'
      )
    );
  }),

  deleteExamSection: asyncHandler(async (req: Request, res: Response) => {
    await pool.query('DELETE FROM assessment_questions WHERE section_id = ?', [req.params.id]);
    await pool.query('DELETE FROM student_exam_drafts WHERE section_id = ?', [req.params.id]);
    await pool.query('DELETE FROM assessment_sections WHERE id = ?', [req.params.id]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Exam section deleted'));
  }),

  createExamQuestion: asyncHandler(async (req: Request, res: Response) => {
    const {
      sectionId,
      questionOrder,
      questionType,
      skillCategory,
      difficulty,
      weight,
      prompt,
      options,
      correctAnswer,
    } = req.body;
    const institutionId = req.user?.institutionId || 1;
    const [result]: any = await pool.query(
      `INSERT INTO assessment_questions
       (section_id, question_order, question_type, skill_category, difficulty, weight, prompt, options_json, correct_answer, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sectionId,
        questionOrder || 1,
        questionType,
        skillCategory,
        difficulty || 'Intermediate',
        weight || 10,
        prompt,
        JSON.stringify(Array.isArray(options) ? options : []),
        correctAnswer || '',
        institutionId,
      ]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          sectionId: Number(sectionId),
          questionOrder: Number(questionOrder || 1),
          questionType,
          skillCategory,
          difficulty: difficulty || 'Intermediate',
          weight: Number(weight || 10),
          prompt,
          options: Array.isArray(options) ? options : [],
          correctAnswer: correctAnswer || '',
        },
        'Exam question created'
      )
    );
  }),

  updateExamQuestion: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const [existing]: any = await pool.query('SELECT * FROM assessment_questions WHERE id = ? LIMIT 1', [id]);
    if (!Array.isArray(existing) || existing.length === 0) {
      throw ApiError.notFound('Exam question not found');
    }
    const cur = existing[0];
    const nextOrder = req.body.questionOrder ?? cur.question_order;
    const nextType = req.body.questionType ?? cur.question_type;
    const nextSkill = req.body.skillCategory ?? cur.skill_category;
    const nextDifficulty = req.body.difficulty ?? cur.difficulty;
    const nextWeight = req.body.weight ?? cur.weight;
    const nextPrompt = req.body.prompt ?? cur.prompt;
    const nextOptions =
      req.body.options !== undefined
        ? JSON.stringify(Array.isArray(req.body.options) ? req.body.options : [])
        : cur.options_json;
    const nextCorrect = req.body.correctAnswer !== undefined ? req.body.correctAnswer : cur.correct_answer;

    await pool.query(
      `UPDATE assessment_questions
       SET question_order = ?, question_type = ?, skill_category = ?, difficulty = ?, weight = ?, prompt = ?, options_json = ?, correct_answer = ?
       WHERE id = ?`,
      [nextOrder, nextType, nextSkill, nextDifficulty, nextWeight, nextPrompt, nextOptions, nextCorrect, id]
    );

    let parsedOptions: string[] = [];
    try {
      if (nextOptions) parsedOptions = JSON.parse(nextOptions);
    } catch {}

    res.json(
      ApiResponse.ok(
        {
          id: String(id),
          sectionId: Number(cur.section_id),
          questionOrder: Number(nextOrder),
          questionType: nextType,
          skillCategory: nextSkill,
          difficulty: nextDifficulty,
          weight: Number(nextWeight),
          prompt: nextPrompt,
          options: parsedOptions,
          correctAnswer: nextCorrect || '',
        },
        'Exam question updated'
      )
    );
  }),

  deleteExamQuestion: asyncHandler(async (req: Request, res: Response) => {
    await pool.query('DELETE FROM assessment_questions WHERE id = ?', [req.params.id]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Exam question deleted'));
  }),

  accAssessments: asyncHandler(async (req: Request, res: Response) => {
    const { titles, programCode, shuffleQuestions, shuffleOptions, navigationMode, reviewNote } = req.body;
    const institutionId = req.user?.institutionId || 1;
    const reviewer = req.user?.name || 'Super Administrator';
    const sectionIds: string[] = [];

    for (const rawTitle of titles as string[]) {
      const cleanTitle = rawTitle.trim();
      const [secRows]: any = await pool.query(
        'SELECT id FROM assessment_sections WHERE institution_id = ? AND LOWER(title) = LOWER(?) LIMIT 1',
        [institutionId, cleanTitle]
      );
      if (secRows.length > 0) {
        const secId = Number(secRows[0].id);
        await pool.query(
          `UPDATE assessment_sections
           SET status = 'Published', shuffle_questions = ?, shuffle_options = ?, navigation_mode = ?
           WHERE id = ? AND institution_id = ?`,
          [shuffleQuestions ? 1 : 0, shuffleOptions ? 1 : 0, navigationMode || 'flexible', secId, institutionId]
        );
        sectionIds.push(String(secId));
      } else {
        const [ins]: any = await pool.query(
          `INSERT INTO assessment_sections
           (assessment_id, title, section_order, navigation_mode, program_code, time_limit_minutes, max_attempts, passing_score, shuffle_questions, shuffle_options, review_policy, status, institution_id)
           VALUES (0, ?, 1, ?, ?, 15, 3, 70, ?, ?, 'full_review', 'Published', ?)`,
          [
            cleanTitle,
            navigationMode || 'flexible',
            programCode || 'SHINE',
            shuffleQuestions ? 1 : 0,
            shuffleOptions ? 1 : 0,
            institutionId,
          ]
        );
        sectionIds.push(String(ins.insertId));
      }

      await pool.query(
        "UPDATE assessments SET status = 'Active' WHERE institution_id = ? AND LOWER(title) = LOWER(?)",
        [institutionId, cleanTitle]
      );
    }

    await auditService.record({
      userId: req.user?.id,
      userName: reviewer,
      userRole: 'superadmin',
      action: 'UPDATE',
      resource: 'ASSESSMENT_ACC',
      details: `Published ${titles.length} assessment(s) (${shuffleQuestions ? 'Shuffled' : 'Sequential'}, ${navigationMode})${reviewNote ? ` — Note: ${reviewNote}` : ''}`,
      institutionId,
    });

    res.json(
      ApiResponse.ok(
        {
          publishedCount: sectionIds.length,
          sectionIds,
        },
        'Assessments approved and published'
      )
    );
  }),

  getRubrics: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const [rows]: any = await pool.query(
      'SELECT * FROM assessment_rubrics WHERE institution_id = ? ORDER BY is_default DESC, id ASC LIMIT 100',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => {
          let criteria: any[] = [];
          try {
            if (r.criteria_json) criteria = JSON.parse(r.criteria_json);
          } catch {}
          return {
            id: String(r.id),
            title: r.title,
            skillCategory: r.skill_category,
            cefrLevel: r.cefr_level || 'B1-B2',
            criteria,
            maxScore: Number(r.max_score || 100),
            isActive: Boolean(r.is_active),
            isDefault: Boolean(r.is_default),
          };
        }),
        'Assessment rubrics retrieved'
      )
    );
  }),

  createRubric: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const { title, skillCategory, cefrLevel, criteria, isActive, isDefault } = req.body;
    const maxScore = (criteria as any[]).reduce((sum, c) => sum + Number(c.maxPoints || 0), 0) || 100;

    if (isDefault) {
      await pool.query('UPDATE assessment_rubrics SET is_default = 0 WHERE institution_id = ?', [institutionId]);
    }

    const [result]: any = await pool.query(
      `INSERT INTO assessment_rubrics (title, skill_category, cefr_level, criteria_json, max_score, is_active, is_default, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        skillCategory || 'Writing',
        cefrLevel || 'B1-B2',
        JSON.stringify(criteria),
        maxScore,
        isActive !== false ? 1 : 0,
        isDefault ? 1 : 0,
        institutionId,
      ]
    );

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          title,
          skillCategory: skillCategory || 'Writing',
          cefrLevel: cefrLevel || 'B1-B2',
          criteria,
          maxScore,
          isActive: isActive !== false,
          isDefault: Boolean(isDefault),
        },
        'CEFR rubric created'
      )
    );
  }),

  updateRubric: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const { id } = req.params;
    const [existing]: any = await pool.query(
      'SELECT * FROM assessment_rubrics WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (!Array.isArray(existing) || existing.length === 0) {
      throw ApiError.notFound('Rubric not found');
    }
    const cur = existing[0];
    let curCriteria: any[] = [];
    try {
      if (cur.criteria_json) curCriteria = JSON.parse(cur.criteria_json);
    } catch {}

    const nextCriteria = req.body.criteria ?? curCriteria;
    const nextMax = nextCriteria.reduce((sum: number, c: any) => sum + Number(c.maxPoints || 0), 0) || 100;
    const nextDefault = req.body.isDefault !== undefined ? Boolean(req.body.isDefault) : Boolean(cur.is_default);
    if (req.body.isDefault) {
      await pool.query('UPDATE assessment_rubrics SET is_default = 0 WHERE institution_id = ?', [institutionId]);
    }

    const nextTitle = req.body.title ?? cur.title;
    const nextSkill = req.body.skillCategory ?? cur.skill_category;
    const nextCefr = req.body.cefrLevel ?? cur.cefr_level;
    const nextActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(cur.is_active);

    await pool.query(
      `UPDATE assessment_rubrics
       SET title = ?, skill_category = ?, cefr_level = ?, criteria_json = ?, max_score = ?, is_active = ?, is_default = ?
       WHERE id = ? AND institution_id = ?`,
      [
        nextTitle,
        nextSkill,
        nextCefr,
        JSON.stringify(nextCriteria),
        nextMax,
        nextActive ? 1 : 0,
        nextDefault ? 1 : 0,
        id,
        institutionId,
      ]
    );

    res.json(
      ApiResponse.ok(
        {
          id: String(id),
          title: nextTitle,
          skillCategory: nextSkill,
          cefrLevel: nextCefr,
          criteria: nextCriteria,
          maxScore: nextMax,
          isActive: nextActive,
          isDefault: nextDefault,
        },
        'CEFR rubric updated'
      )
    );
  }),

  toggleRubric: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const { id } = req.params;
    const [existing]: any = await pool.query(
      'SELECT is_active FROM assessment_rubrics WHERE id = ? AND institution_id = ? LIMIT 1',
      [id, institutionId]
    );
    if (!Array.isArray(existing) || existing.length === 0) {
      throw ApiError.notFound('Rubric not found');
    }
    const nextActive = !Boolean(existing[0].is_active);
    await pool.query('UPDATE assessment_rubrics SET is_active = ? WHERE id = ? AND institution_id = ?', [
      nextActive ? 1 : 0,
      id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: String(id), isActive: nextActive }, 'Rubric visibility updated'));
  }),

  deleteRubric: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    await pool.query('DELETE FROM assessment_rubrics WHERE id = ? AND institution_id = ?', [
      req.params.id,
      institutionId,
    ]);
    res.json(ApiResponse.ok({ id: req.params.id, deleted: true }, 'Rubric deleted'));
  }),

  createPlatformUser: asyncHandler(async (req: Request, res: Response) => {
    const { name, email, password, role, phone, institutionId, gender, dateOfBirth, avatarUrl } =
      req.body as {
      name: string;
      email: string;
      password: string;
      role: 'Learner' | 'Tutor' | 'Program Manager' | 'Institution Admin' | 'System Admin';
      phone?: string;
      institutionId: number;
      gender?: string;
      dateOfBirth?: string;
      avatarUrl?: string;
    };
    const normalizedEmail = email.trim().toLowerCase();
    const dbRole = normalizeDbRole(role);
    if (dbRole === 'superadmin') {
      throw ApiError.forbidden(
        'Creating additional Super Admin accounts is not allowed. Only one platform Super Admin exists.'
      );
    }
    const resolvedInstitutionId = Number(institutionId);
    if (!Number.isFinite(resolvedInstitutionId) || resolvedInstitutionId < 1) {
      throw ApiError.badRequest('Institution is required.');
    }
    const cleanPhone = String(phone || '').trim();
    const cleanGender = String(gender || '').trim();
    const cleanDob = String(dateOfBirth || '').trim();
    const cleanAvatar = String(avatarUrl || '').trim() || null;

    const [existing]: any = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (existing.length > 0) {
      throw ApiError.conflict('A user with this email already exists.');
    }

    // Resolve institution from Superadmin catalogue (no silent USH hardcode).
    const [instRows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
    );
    let institutionList: any[] = [];
    if (instRows[0]?.payload) {
      try {
        institutionList = JSON.parse(instRows[0].payload);
      } catch {
        institutionList = [];
      }
    }
    const matchedInst = (Array.isArray(institutionList) ? institutionList : []).find((inst) => {
      const n = Number(String(inst?.id ?? '').replace(/\D/g, '')) || Number(inst?.id);
      return n === resolvedInstitutionId;
    });
    const institutionName = String(
      matchedInst?.name || `Institution #${resolvedInstitutionId}`
    );
    const institutionSubName = String(matchedInst?.shortName || '');
    const institutionTypeLabel = String(
      matchedInst?.fullTypeLabel || matchedInst?.type || 'Institution'
    );
    const institutionLogo = String(matchedInst?.logo || '/image/superadmin/inst-ush.png');
    const codePrefix =
      String(matchedInst?.shortName || 'USR')
        .replace(/[()]/g, '')
        .replace(/\s+/g, '')
        .toUpperCase() || 'USR';

    const passwordHash = await bcrypt.hash(password, 10);
    const roleTone =
      role === 'System Admin'
        ? 'red'
        : role === 'Institution Admin'
          ? 'amber'
          : role === 'Program Manager'
            ? 'green'
            : role === 'Tutor'
              ? 'purple'
              : 'blue';

    const userId = await withTransaction(async (conn) => {
      const [result]: any = await conn.query(
        `INSERT INTO users
          (name, email, password_hash, role, avatar_url, phone, gender, date_of_birth, institution_id, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          name.trim(),
          normalizedEmail,
          passwordHash,
          dbRole,
          cleanAvatar,
          cleanPhone || null,
          cleanGender || null,
          cleanDob || null,
          resolvedInstitutionId,
        ]
      );
      const id = Number(result.insertId);
      // Role side-tables only — enrollment/program stays unassigned until explicitly set elsewhere.
      if (dbRole === 'student') {
        await conn.query(
          `INSERT INTO learners (learner_id, name, email, program, class_name, status, join_date, institution_id)
           VALUES (?, ?, ?, 'Unassigned', 'Unassigned', 'Active', CURDATE(), ?)`,
          [`LRN-${id}`, name.trim(), normalizedEmail, resolvedInstitutionId]
        );
      } else if (dbRole === 'tutor') {
        await conn.query(
          `INSERT INTO tutors (tutor_id, name, email, phone, specialization, status, institution_id)
           VALUES (?, ?, ?, ?, 'Unassigned', 'Active', ?)`,
          [`TUT-${id}`, name.trim(), normalizedEmail, cleanPhone || null, resolvedInstitutionId]
        );
      }
      return id;
    });

    const createdAt = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const dobDisplay = cleanDob
      ? new Date(`${cleanDob}T00:00:00`).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Not set';

    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'CREATE',
      resource: 'USERS',
      details: `Created platform user ${name.trim()} (${normalizedEmail}) as ${role} at ${institutionName}`,
      institutionId: resolvedInstitutionId,
    });

    res.status(201).json(
      ApiResponse.created(
        {
          id: String(userId),
          code: `${codePrefix}-USR-${String(userId).padStart(3, '0')}`,
          name: name.trim(),
          email: normalizedEmail,
          avatar: cleanAvatar || undefined,
          largeAvatar: cleanAvatar || undefined,
          phone: cleanPhone || 'Not set',
          dob: dobDisplay,
          gender: cleanGender || 'Not Specified',
          institutionId: resolvedInstitutionId,
          institutionName,
          institutionSubName,
          institutionTypeLabel,
          institutionLogo,
          role,
          roleTone,
          programEnrollment: 'Not enrolled',
          batchInfo: 'Not enrolled',
          status: 'Active',
          lastActiveDate: 'Not yet',
          lastActiveTime: '',
          accountCreated: createdAt,
          twoFactorEnabled: false,
        },
        'User created'
      )
    );
  }),

  updatePlatformUser: asyncHandler(async (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    if (!Number.isFinite(userId) || userId < 1) {
      throw ApiError.badRequest('Valid user id is required.');
    }

    const body = req.body as {
      name?: string;
      phone?: string;
      gender?: string;
      dateOfBirth?: string;
      role?: 'Learner' | 'Tutor' | 'Program Manager' | 'Institution Admin' | 'System Admin';
      status?: 'Active' | 'Inactive';
      institutionId?: number;
      avatarUrl?: string | null;
    };

    const [existingRows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, phone, gender, date_of_birth, institution_id, is_active
       FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );
    if (!existingRows.length) {
      throw ApiError.notFound('User not found.');
    }
    const existing = existingRows[0];

    const nextName = body.name !== undefined ? String(body.name).trim() : String(existing.name);
    const nextPhone =
      body.phone !== undefined ? String(body.phone).trim() || null : existing.phone;
    const nextGender =
      body.gender !== undefined ? String(body.gender).trim() || null : existing.gender;
    const nextDob =
      body.dateOfBirth !== undefined
        ? String(body.dateOfBirth).trim() || null
        : existing.date_of_birth;
    const nextRole = body.role !== undefined ? normalizeDbRole(body.role) : existing.role;
    const nextActive =
      body.status !== undefined ? (body.status === 'Active' ? 1 : 0) : Number(existing.is_active);
    const prevInstitutionId = Number(existing.institution_id || 1);
    const nextInstitutionId =
      body.institutionId !== undefined ? Number(body.institutionId) : prevInstitutionId;

    if (existing.role === 'superadmin' && (nextRole !== 'superadmin' || nextActive === 0)) {
      throw ApiError.forbidden('The single Super Admin account cannot be deactivated or downgraded.');
    }
    if (existing.role !== 'superadmin' && nextRole === 'superadmin') {
      throw ApiError.forbidden(
        'Promoting an account to Super Admin is not allowed. Only one platform Super Admin exists.'
      );
    }
    const nextAvatar =
      body.avatarUrl !== undefined
        ? body.avatarUrl
          ? String(body.avatarUrl).trim()
          : null
        : existing.avatar_url;

    const privilegeChanged =
      nextActive === 0 ||
      nextRole !== existing.role ||
      nextInstitutionId !== prevInstitutionId;

    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE users
         SET name = ?, phone = ?, gender = ?, date_of_birth = ?, role = ?, avatar_url = ?, is_active = ?, institution_id = ?
         WHERE id = ?`,
        [
          nextName,
          nextPhone,
          nextGender,
          nextDob,
          nextRole,
          nextAvatar,
          nextActive,
          nextInstitutionId,
          userId,
        ]
      );

      // Sync name, campus transfer & active/inactive status to learners & tutors side-tables
      await conn.query(
        `UPDATE learners
         SET name = ?,
             institution_id = ?,
             status = CASE
               WHEN ? = 0 THEN 'Inactive'
               WHEN status = 'Inactive' AND ? = 1 THEN 'Active'
               ELSE status
             END
         WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ?`,
        [nextName, nextInstitutionId, nextActive, nextActive, existing.email, prevInstitutionId]
      );

      await conn.query(
        `UPDATE tutors
         SET name = ?,
             phone = ?,
             institution_id = ?,
             status = CASE
               WHEN ? = 0 THEN 'Inactive'
               WHEN status = 'Inactive' AND ? = 1 THEN 'Active'
               ELSE status
             END
         WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ?`,
        [
          nextName,
          nextPhone,
          nextInstitutionId,
          nextActive,
          nextActive,
          existing.email,
          prevInstitutionId,
        ]
      );

      if (privilegeChanged) {
        await conn.query(
          'UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id = ?',
          [userId]
        );
        await conn.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
      }
    });

    if (privilegeChanged) {
      invalidateTokenVersionCache(userId);
    }

    const changeParts: string[] = [];
    if (nextRole !== existing.role) changeParts.push(`role ${existing.role} -> ${nextRole}`);
    if (nextActive !== Number(existing.is_active))
      changeParts.push(`status -> ${nextActive ? 'Active' : 'Inactive'}`);
    if (nextInstitutionId !== prevInstitutionId)
      changeParts.push(`campus #${prevInstitutionId} -> #${nextInstitutionId}`);

    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'USERS',
      details: `Updated platform user #${userId} (${existing.email})${
        changeParts.length > 0 ? `: ${changeParts.join(', ')}` : ''
      }`,
      institutionId: nextInstitutionId,
    });

    const directory = await loadInstitutionDirectory();
    const instEntry = directory.entries.get(nextInstitutionId);
    const roleLabel =
      body.role ||
      (nextRole === 'superadmin'
        ? 'System Admin'
        : nextRole === 'program_manager'
          ? 'Program Manager'
          : nextRole === 'admin'
            ? 'Institution Admin'
            : nextRole === 'tutor'
              ? 'Tutor'
              : 'Learner');
    const roleTone =
      roleLabel === 'System Admin'
        ? 'red'
        : roleLabel === 'Institution Admin'
          ? 'amber'
          : roleLabel === 'Program Manager'
            ? 'green'
            : roleLabel === 'Tutor'
              ? 'purple'
              : 'blue';

    res.json(
      ApiResponse.ok(
        {
          id: String(userId),
          name: nextName,
          email: existing.email,
          phone: nextPhone || 'Not set',
          gender: nextGender || 'Not Specified',
          dob: nextDob
            ? new Date(`${String(nextDob).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Not set',
          role: roleLabel,
          roleTone,
          status: nextActive ? 'Active' : 'Inactive',
          institutionId: nextInstitutionId,
          institutionName:
            instEntry?.name ||
            directory.nameMap.get(nextInstitutionId) ||
            `Institution #${nextInstitutionId}`,
          institutionSubName: instEntry?.shortName || '',
          institutionTypeLabel: instEntry?.type || 'Institution',
          institutionLogo: instEntry?.logo || '',
          avatar: nextAvatar || undefined,
          largeAvatar: nextAvatar || undefined,
          sessionRevoked: privilegeChanged,
        },
        'User updated'
      )
    );
  }),

  searchPlatformUsers: asyncHandler(async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.json(ApiResponse.ok([], 'Enter at least 2 characters to search'));
    }

    const like = `%${q}%`;
    const [rows]: any = await pool.query(
      `SELECT id, name, email, role, phone, avatar_url, institution_id, is_active
       FROM users
       WHERE role <> 'superadmin'
         AND (
           LOWER(name) LIKE LOWER(?)
           OR LOWER(email) LIKE LOWER(?)
           OR LOWER(COALESCE(phone, '')) LIKE LOWER(?)
         )
       ORDER BY is_active DESC, id DESC
       LIMIT 25`,
      [like, like, like]
    );

    const directory = await loadInstitutionDirectory();
    const mapped = rows.map((u: any) => {
      const instId = Number(u.institution_id || 1);
      const entry = directory.entries.get(instId);
      const roleLabel =
        u.role === 'program_manager'
          ? 'Program Manager'
          : u.role === 'admin'
            ? 'Institution Admin'
            : u.role === 'tutor' || u.role === 'teacher'
              ? 'Tutor'
              : 'Learner';
      const roleTone =
        roleLabel === 'Institution Admin'
          ? 'amber'
          : roleLabel === 'Program Manager'
            ? 'green'
            : roleLabel === 'Tutor'
              ? 'purple'
              : 'blue';
      return {
        id: String(u.id),
        code: `USR-${String(u.id).padStart(3, '0')}`,
        name: String(u.name || u.email),
        email: String(u.email),
        phone: String(u.phone || '').trim() || 'Not set',
        avatar: u.avatar_url || undefined,
        role: roleLabel,
        roleTone,
        status: Number(u.is_active) === 0 ? 'Inactive' : 'Active',
        institutionId: instId,
        institutionName:
          entry?.name || directory.nameMap.get(instId) || `Institution #${instId}`,
        institutionShortName: entry?.shortName || '',
      };
    });

    res.json(ApiResponse.ok(mapped, 'Cross-campus users retrieved'));
  }),

  getPlatformUserActivity: asyncHandler(async (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    if (!Number.isFinite(userId) || userId < 1) {
      throw ApiError.badRequest('Valid user id is required.');
    }

    const [uRows]: any = await pool.query(
      'SELECT id, name, email, institution_id FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (uRows.length === 0) {
      throw ApiError.notFound('User not found.');
    }
    const target = uRows[0];
    const emailPattern = `%${String(target.email || '').trim()}%`;
    const idPattern = `%user #${userId}%`;

    const [rows]: any = await pool.query(
      `SELECT id, user_name, user_role, action, resource, details, ip_address, created_at
       FROM audit_logs
       WHERE user_id = ?
          OR LOWER(COALESCE(user_name, '')) = LOWER(?)
          OR LOWER(COALESCE(details, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(details, '')) LIKE LOWER(?)
       ORDER BY id DESC
       LIMIT 20`,
      [userId, String(target.name || ''), emailPattern, idPattern]
    );

    const activities = rows.map((r: any) => {
      const dt = r.created_at ? new Date(r.created_at) : new Date();
      return {
        id: `u-log-${r.id}`,
        date: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        actor: String(r.user_name || 'System'),
        action: String(r.action || 'INFO'),
        resource: String(r.resource || 'SYSTEM'),
        details: String(r.details || ''),
        ipAddress: String(r.ip_address || '127.0.0.1'),
      };
    });

    res.json(ApiResponse.ok(activities, 'User activity logs retrieved'));
  }),

  bulkUpdatePlatformUsersStatus: asyncHandler(async (req: Request, res: Response) => {
    const { ids, status } = req.body as {
      ids: Array<number | string>;
      status: 'Active' | 'Inactive';
    };
    const uniqueIds = Array.from(
      new Set(ids.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))
    );
    if (uniqueIds.length === 0) {
      throw ApiError.badRequest('At least one valid numeric user ID is required.');
    }

    const nextActive = status === 'Active' ? 1 : 0;
    const actorUserId = Number(req.user?.id || 0);

    const result = await withTransaction(async (conn) => {
      const [found]: any = await conn.query(
        'SELECT id, email, role, institution_id FROM users WHERE id IN (?) FOR UPDATE',
        [uniqueIds]
      );
      if (found.length === 0) {
        throw ApiError.notFound('No matching users found.');
      }

      let eligible = found.filter(
        (u: any) => String(u.role) !== 'superadmin' && Number(u.id) !== actorUserId
      );
      if (eligible.length === 0) {
        throw ApiError.forbidden('Super Admin accounts cannot be deactivated via bulk action.');
      }

      // Guard: never deactivate the last active Institution Admin of any campus
      if (nextActive === 0) {
        const adminTargets = eligible.filter((u: any) => String(u.role) === 'admin');
        if (adminTargets.length > 0) {
          const instIds = Array.from(
            new Set(adminTargets.map((u: any) => Number(u.institution_id || 1)))
          );
          const [activeAdmins]: any = await conn.query(
            "SELECT id, COALESCE(institution_id, 1) AS inst_id FROM users WHERE role = 'admin' AND is_active = 1 AND COALESCE(institution_id, 1) IN (?)",
            [instIds]
          );
          const remainingByInst = new Map<number, number>();
          for (const a of activeAdmins) {
            const iid = Number(a.inst_id || 1);
            remainingByInst.set(iid, (remainingByInst.get(iid) || 0) + 1);
          }
          const protectedAdminIds = new Set<number>();
          for (const u of adminTargets) {
            const iid = Number(u.institution_id || 1);
            const rem = remainingByInst.get(iid) || 0;
            if (rem <= 1) {
              protectedAdminIds.add(Number(u.id));
            } else {
              remainingByInst.set(iid, rem - 1);
            }
          }
          if (protectedAdminIds.size > 0) {
            eligible = eligible.filter((u: any) => !protectedAdminIds.has(Number(u.id)));
            if (eligible.length === 0) {
              throw ApiError.conflict(
                'Cannot deactivate the last active Institution Admin of a campus. Assign another active admin first.'
              );
            }
          }
        }
      }
      const skippedCount = found.length - eligible.length;

      const eligibleIds = eligible.map((u: any) => Number(u.id));
      const eligibleEmails = eligible
        .map((u: any) => String(u.email || '').trim().toLowerCase())
        .filter(Boolean);

      await conn.query('UPDATE users SET is_active = ? WHERE id IN (?)', [
        nextActive,
        eligibleIds,
      ]);

      if (eligibleEmails.length > 0) {
        await conn.query(
          `UPDATE learners
           SET status = CASE
             WHEN ? = 0 THEN 'Inactive'
             WHEN status = 'Inactive' AND ? = 1 THEN 'Active'
             ELSE status
           END
           WHERE LOWER(email) IN (?)`,
          [nextActive, nextActive, eligibleEmails]
        );
        await conn.query(
          `UPDATE tutors
           SET status = CASE
             WHEN ? = 0 THEN 'Inactive'
             WHEN status = 'Inactive' AND ? = 1 THEN 'Active'
             ELSE status
           END
           WHERE LOWER(email) IN (?)`,
          [nextActive, nextActive, eligibleEmails]
        );
      }

      if (nextActive === 0) {
        await conn.query(
          'UPDATE users SET token_version = COALESCE(token_version, 0) + 1 WHERE id IN (?)',
          [eligibleIds]
        );
        await conn.query('DELETE FROM refresh_tokens WHERE user_id IN (?)', [eligibleIds]);
      }

      return { eligibleIds, skippedCount, firstInstId: Number(eligible[0]?.institution_id || 1) };
    });

    if (nextActive === 0) {
      for (const uid of result.eligibleIds) {
        invalidateTokenVersionCache(uid);
      }
    }

    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'USERS',
      details: `Bulk updated ${result.eligibleIds.length} user(s) status to ${status}`,
      institutionId: result.firstInstId,
    });

    res.json(
      ApiResponse.ok(
        {
          status,
          affectedCount: result.eligibleIds.length,
          skippedProtectedCount: result.skippedCount,
          ids: result.eligibleIds.map(String),
        },
        `Updated ${result.eligibleIds.length} user(s) to ${status}`
      )
    );
  }),

  deletePlatformUser: asyncHandler(async (req: Request, res: Response) => {
    const userId = Number(req.params.id);
    if (!Number.isFinite(userId) || userId < 1) {
      throw ApiError.badRequest('Valid user id is required.');
    }
    if (Number(req.user?.id || 0) === userId) {
      throw ApiError.forbidden('You cannot delete your own active Super Admin account.');
    }

    const [rows]: any = await pool.query(
      'SELECT id, name, email, role, institution_id FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      throw ApiError.notFound('User not found.');
    }
    const target = rows[0];
    if (String(target.role) === 'superadmin') {
      throw ApiError.forbidden('The platform Super Admin account cannot be deleted.');
    }

    const instId = Number(target.institution_id || 1);

    // Guard: never delete the last active Institution Admin of a campus
    if (String(target.role) === 'admin') {
      const [otherAdmins]: any = await pool.query(
        "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = 1 AND COALESCE(institution_id, 1) = ? AND id <> ?",
        [instId, userId]
      );
      if (Number(otherAdmins[0]?.cnt || 0) === 0) {
        throw ApiError.conflict(
          'Cannot delete the last active Institution Admin for this campus. Assign another active admin first.'
        );
      }
    }

    await withTransaction(async (conn) => {
      await conn.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
      await conn.query('DELETE FROM password_reset_tokens WHERE user_id = ?', [userId]);
      await conn.query('DELETE FROM announcement_reads WHERE user_id = ?', [userId]);
      await conn.query(
        'DELETE FROM learners WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ?',
        [target.email, instId]
      );
      await conn.query(
        'DELETE FROM tutors WHERE LOWER(email) = LOWER(?) AND COALESCE(institution_id, 1) = ?',
        [target.email, instId]
      );
      if (String(target.role) === 'tutor') {
        await conn.query(
          `UPDATE classes
           SET tutor = 'Pending Superadmin Assignment'
           WHERE COALESCE(institution_id, 1) = ? AND LOWER(TRIM(tutor)) = LOWER(TRIM(?))`,
          [instId, target.name || '']
        );
        await conn.query(
          `UPDATE teacher_classes
           SET tutor_email = ''
           WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor_email) = LOWER(?)`,
          [instId, target.email || '']
        );
        await conn.query(
          `UPDATE teaching_schedules
           SET tutor_email = ''
           WHERE COALESCE(institution_id, 1) = ? AND LOWER(tutor_email) = LOWER(?)`,
          [instId, target.email || '']
        );
      }
      await conn.query('DELETE FROM users WHERE id = ?', [userId]);
    });

    invalidateTokenVersionCache(userId);

    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'DELETE',
      resource: 'USERS',
      details: `Deleted platform user #${userId} (${target.email}, role: ${target.role})`,
      institutionId: instId,
    });

    res.json(
      ApiResponse.ok(
        { id: String(userId), email: target.email, deleted: true },
        'User account deleted permanently'
      )
    );
  }),

  clearSystemCache: asyncHandler(async (req: Request, res: Response) => {
    const tokenChecksCleared = clearTokenVersionCache();
    invalidateMaintenanceModeCache();
    await clearRequestCounters();
    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'SYSTEM_CACHE',
      details: `Cleared ${tokenChecksCleared} cached login checks and the request counters`,
      institutionId: req.user?.institutionId || 1,
    });
    res.json(
      ApiResponse.ok(
        { tokenChecksCleared },
        tokenChecksCleared > 0
          ? `Cleared ${tokenChecksCleared} cached login checks and the request counters.`
          : 'Login check cache was already empty. Request counters were reset.'
      )
    );
  }),

  rebuildSearchIndex: asyncHandler(async (req: Request, res: Response) => {
    await ensureSearchDocumentsTable();
    const counts = await withTransaction(async (conn) => {
      await conn.query('DELETE FROM search_documents');
      const written: Record<string, number> = {};

      const writeRows = async (
        source: string,
        navTarget: string,
        rows: Array<{ key: string; title: string; body: string }>
      ) => {
        const usable = rows.filter((row) => row.title.trim());
        written[source] = usable.length;
        for (const row of usable) {
          await conn.query(
            `INSERT INTO search_documents (source, source_key, title, body, nav_target)
             VALUES (?, ?, ?, ?, ?)`,
            [
              source,
              row.key.slice(0, 80),
              row.title.trim().slice(0, 255),
              row.body.slice(0, 1000),
              navTarget,
            ]
          );
        }
      };

      const [users]: any = await conn.query(
        'SELECT id, name, email, role FROM users ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'users',
        'user-management',
        users.map((row: any) => ({
          key: String(row.id),
          title: String(row.name || row.email || ''),
          body: `${row.email || ''} ${row.role || ''}`.trim(),
        }))
      );

      const [programs]: any = await conn.query(
        'SELECT id, code, name, status FROM programs ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'programs',
        'program-catalogue',
        programs.map((row: any) => ({
          key: String(row.id),
          title: String(row.name || row.code || ''),
          body: `${row.code || ''} ${row.status || ''}`.trim(),
        }))
      );

      const [courses]: any = await conn.query(
        'SELECT id, title, category, status FROM courses ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'courses',
        'content-management',
        courses.map((row: any) => ({
          key: String(row.id),
          title: String(row.title || ''),
          body: `${row.category || ''} ${row.status || ''}`.trim(),
        }))
      );

      const [contents]: any = await conn.query(
        'SELECT id, title, program_code, content_type, status FROM learning_contents ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'learning',
        'content-management',
        contents.map((row: any) => ({
          key: String(row.id),
          title: String(row.title || ''),
          body: `${row.program_code || ''} ${row.content_type || ''} ${row.status || ''}`.trim(),
        }))
      );

      const [classes]: any = await conn.query(
        'SELECT id, name, class_code, program FROM classes ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'classes',
        'program-catalogue',
        classes.map((row: any) => ({
          key: String(row.id),
          title: String(row.name || row.class_code || ''),
          body: `${row.class_code || ''} ${row.program || ''}`.trim(),
        }))
      );

      const [assessments]: any = await conn.query(
        'SELECT id, title, type, program, class_name FROM assessments ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'assessments',
        'assessment-library',
        assessments.map((row: any) => ({
          key: String(row.id),
          title: String(row.title || ''),
          body: `${row.type || ''} ${row.program || ''} ${row.class_name || ''}`.trim(),
        }))
      );

      const [tickets]: any = await conn.query(
        'SELECT id, ticket_id, subject, status, category FROM support_tickets ORDER BY id ASC LIMIT 500'
      );
      await writeRows(
        'tickets',
        'support-helpdesk',
        tickets.map((row: any) => ({
          key: String(row.id),
          title: String(row.subject || row.ticket_id || ''),
          body: `${row.ticket_id || ''} ${row.status || ''} ${row.category || ''}`.trim(),
        }))
      );

      return written;
    });

    const documents = Object.values(counts).reduce((sum, count) => sum + count, 0);
    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'SEARCH_INDEX',
      details: `Rebuilt search index with ${documents} records`,
      institutionId: req.user?.institutionId || 1,
    });
    res.json(ApiResponse.ok({ documents, counts }, `Search index rebuilt with ${documents} records.`));
  }),

  searchIndex: asyncHandler(async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.json(ApiResponse.ok([], 'Query is too short'));
      return;
    }
    await ensureSearchDocumentsTable();
    const like = `%${q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    const [rows]: any = await pool.query(
      `SELECT source, source_key, title, body, nav_target
       FROM search_documents
       WHERE title LIKE ? OR body LIKE ?
       ORDER BY title ASC
       LIMIT 20`,
      [like, like]
    );
    const matches = rows
      .filter((row: any) => SEARCH_NAV_TARGETS.has(String(row.nav_target)))
      .map((row: any) => ({
        source: row.source,
        sourceKey: row.source_key,
        title: row.title,
        body: row.body || '',
        navTarget: row.nav_target,
      }));
    res.json(ApiResponse.ok(matches, 'Search results'));
  }),

  issuePasswordReset: asyncHandler(async (req: Request, res: Response) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const requestedMode = req.body.mode as 'default' | 'custom' | 'code' | undefined;
    const customPassword =
      typeof req.body.newPassword === 'string' && req.body.newPassword.trim().length > 0
        ? req.body.newPassword.trim()
        : undefined;

    const [rows]: any = await pool.query(
      'SELECT id, name, email, role, institution_id, is_active FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (rows.length === 0) {
      throw ApiError.notFound('No account uses that email.');
    }
    if (!rows[0].is_active) {
      throw ApiError.badRequest('This account is inactive. Activate it before resetting the password.');
    }
    const user = rows[0];

    const isDirectReset =
      requestedMode === 'default' || requestedMode === 'custom' || Boolean(customPassword);

    if (isDirectReset) {
      if (user.role === 'superadmin' && Number(user.id) !== Number(req.user?.id)) {
        throw ApiError.forbidden('Cannot directly overwrite the platform Super Admin password.');
      }
      if (requestedMode === 'custom' && !customPassword) {
        throw ApiError.badRequest('Custom password must be at least 6 characters.');
      }

      const defaultSystemResetPassword =
        String(process.env.DEFAULT_LEARNER_PASSWORD || 'elingway123').trim() || 'elingway123';
      const tempPassword = customPassword || defaultSystemResetPassword;
      const passwordHash = await bcrypt.hash(tempPassword, 12);

      await pool.query(
        `UPDATE users
         SET password_hash = ?, token_version = COALESCE(token_version, 0) + 1
         WHERE id = ?`,
        [passwordHash, user.id]
      );
      await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [user.id]);
      await pool.query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
        [user.id]
      );
      invalidateTokenVersionCache(Number(user.id));

      await auditService.record({
        userId: req.user?.id,
        userName: req.user?.name || 'Super Administrator',
        userRole: req.user?.role || 'superadmin',
        action: 'UPDATE',
        resource: 'AUTH_PASSWORD_RESET',
        details: customPassword
          ? `Reset password (custom) for ${user.email}`
          : `Reset password to system default for ${user.email}`,
        institutionId: Number(user.institution_id || 1),
      });

      res.json(
        ApiResponse.ok(
          {
            email: user.email,
            tempPassword,
            directReset: true,
            mode: customPassword ? 'custom' : 'default',
          },
          'Password updated directly. Existing sessions have been signed out.'
        )
      );
      return;
    }

    const rawToken = crypto.randomBytes(4).toString('hex').toUpperCase();
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await pool.query(
      `INSERT INTO password_reset_tokens (token_hash, user_id, email, expires_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [tokenHash, user.id, user.email]
    );
    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'AUTH_PASSWORD_RESET',
      details: `Issued a password reset code for ${user.email}`,
      institutionId: Number(user.institution_id || 1),
    });
    res.json(
      ApiResponse.ok(
        { email: user.email, resetToken: rawToken, expiresInMinutes: 15 },
        'Reset code created. No email was sent.'
      )
    );
  }),

  createPlatformTicket: asyncHandler(async (req: Request, res: Response) => {
    const { subject, category, description, userName } = req.body as {
      subject: string;
      category: string;
      description?: string;
      userName?: string;
    };
    const ticketId = `#ELW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const [result]: any = await pool.query(
      `INSERT INTO support_tickets (ticket_id, subject, status, last_updated, category, priority, created_by_email, description, institution_id)
       VALUES (?, ?, 'Open', ?, ?, 'Medium', ?, ?, ?)`,
      [
        ticketId,
        subject.trim(),
        now,
        category,
        req.user?.email || 'superadmin@elingway.id',
        description || '',
        req.user?.institutionId || 1,
      ]
    );
    await auditService.record({
      userId: req.user?.id,
      userName: req.user?.name || 'Super Administrator',
      userRole: req.user?.role || 'superadmin',
      action: 'CREATE',
      resource: 'SUPPORT_TICKETS',
      details: `Opened support ticket ${ticketId}: ${subject}`,
      institutionId: req.user?.institutionId || 1,
    });
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          ticketCode: ticketId,
          subject: subject.trim(),
          description: description || '',
          userName: userName || req.user?.name || 'Super Administrator',
          category,
          status: 'Open',
          createdDate: now,
        },
        'Support ticket created'
      )
    );
  }),

  // Program Payments & Course Access Approval
  getPayments: asyncHandler(async (req: Request, res: Response) => {
    const rawInstParam = req.query.institutionId ? Number(req.query.institutionId) : null;
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    const clauses: string[] = [];
    const params: any[] = [];
    if (rawInstParam && Number.isFinite(rawInstParam) && rawInstParam > 0) {
      clauses.push('COALESCE(p.institution_id, 1) = ?');
      params.push(rawInstParam);
    }
    if (statusFilter && ['Pending', 'Approved', 'Rejected'].includes(statusFilter)) {
      clauses.push('p.status = ?');
      params.push(statusFilter);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows]: any = await pool.query(
      `SELECT p.*, COALESCE(NULLIF(p.institution_name, ''), ip.institution_name, '') AS resolved_institution_name
       FROM program_payments p
       LEFT JOIN institution_profile ip ON ip.id = COALESCE(p.institution_id, 1)
       ${where}
       ORDER BY p.id DESC LIMIT 300`,
      params
    );
    const items = rows.map((r: any) => ({
      id: String(r.id),
      institutionId: Number(r.institution_id || 1),
      studentEmail: r.student_email,
      studentName: r.student_name,
      programCode: r.program_code,
      programName: r.program_name,
      className: r.class_name || '',
      institutionName: r.resolved_institution_name || r.institution_name || '',
      studentCount: Number(r.student_count || 1),
      amount: Number(r.amount || 0),
      currency: r.currency || 'IDR',
      paymentMethod: r.payment_method || 'Bank Transfer',
      paymentProofNote: r.payment_proof_note || '',
      proofFileId: r.proof_file_id || null,
      status: r.status || 'Pending',
      reviewedBy: r.reviewed_by || null,
      reviewedAt: r.reviewed_at || null,
      createdAt: r.created_at,
    }));
    res.json(ApiResponse.ok(items));
  }),

  createPayment: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const {
      studentEmail,
      studentName,
      programCode,
      programName,
      amount,
      currency,
      paymentMethod,
      paymentProofNote,
    } = req.body || {};

    if (!studentEmail || !studentName || !programCode) {
      res.status(400).json({ success: false, message: 'studentEmail, studentName, and programCode are required' });
      return;
    }

    const [progRows]: any = await pool.query(
      `SELECT name, price, discount_price, currency FROM programs
       WHERE institution_id = ? AND (UPPER(code) = UPPER(?) OR LOWER(name) = LOWER(?))
       LIMIT 1`,
      [institutionId, programCode, programName || programCode]
    );
    const prog = progRows[0];
    const resolvedName = programName || prog?.name || `${programCode} Program`;
    const resolvedAmount =
      amount !== undefined && amount !== null && amount !== ''
        ? Math.max(0, Number(amount) || 0)
        : prog?.discount_price !== null && prog?.discount_price !== undefined
          ? Number(prog.discount_price)
          : Number(prog?.price ?? 0);
    const resolvedCurrency = currency || prog?.currency || 'IDR';

    const [result]: any = await pool.query(
      `INSERT INTO program_payments
       (student_email, student_name, program_code, program_name, amount, currency, payment_method, payment_proof_note, status, institution_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        String(studentEmail).trim().toLowerCase(),
        String(studentName).trim(),
        String(programCode).trim().toUpperCase(),
        resolvedName,
        resolvedAmount,
        resolvedCurrency,
        paymentMethod || 'Bank Transfer',
        paymentProofNote || '',
        institutionId,
      ]
    );

    res.status(201).json(
      ApiResponse.created({ id: String(result.insertId), status: 'Pending' }, 'Payment record created')
    );
  }),

  approvePayment: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid payment ID' });
      return;
    }

    const [rows]: any = await pool.query(
      'SELECT * FROM program_payments WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      res.status(404).json({ success: false, message: 'Payment record not found' });
      return;
    }
    const payment = rows[0];
    const targetInstitutionId = Number(payment.institution_id || req.user?.institutionId || 1);
    const reviewer = req.user?.name || 'Super Administrator';

    await pool.query(
      `UPDATE program_payments SET status = 'Approved', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?`,
      [reviewer, id]
    );

    // Grant student access to the program in student_programs
    if (!String(payment.student_email || '').endsWith('@campus.local')) {
      await pool.query(
        `INSERT INTO student_programs (student_email, student_name, program_code, program_name, assigned_by, institution_id)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           student_name = VALUES(student_name),
           program_name = VALUES(program_name),
           assigned_by = VALUES(assigned_by)`,
        [
          payment.student_email,
          payment.student_name,
          payment.program_code,
          payment.program_name,
          reviewer,
          targetInstitutionId,
        ]
      );
    }

    // If this payment covers a class/cohort, also unlock all learners in that class
    if (payment.class_name) {
      const [classLearners]: any = await pool.query(
        `SELECT name, email FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(class_name) = LOWER(?)`,
        [targetInstitutionId, payment.class_name]
      );
      for (const l of classLearners) {
        if (!l.email) continue;
        await pool.query(
          `INSERT INTO student_programs (student_email, student_name, program_code, program_name, assigned_by, institution_id)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             student_name = VALUES(student_name),
             program_name = VALUES(program_name),
             assigned_by = VALUES(assigned_by)`,
          [l.email, l.name, payment.program_code, payment.program_name, reviewer, targetInstitutionId]
        );
      }
    }

    await auditService.record({
      userId: req.user?.id,
      userName: reviewer,
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'PROGRAM_PAYMENTS',
      details: `Approved payment #${id} for ${payment.student_email} (${payment.program_code}) and unlocked course access`,
      institutionId: targetInstitutionId,
    });

    res.json(
      ApiResponse.ok(
        { id: String(id), status: 'Approved', accessGranted: true },
        'Payment approved and course access unlocked for student'
      )
    );
  }),

  rejectPayment: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid payment ID' });
      return;
    }

    const [rows]: any = await pool.query(
      'SELECT * FROM program_payments WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      res.status(404).json({ success: false, message: 'Payment record not found' });
      return;
    }
    const payment = rows[0];
    const targetInstitutionId = Number(payment.institution_id || req.user?.institutionId || 1);
    const reviewer = req.user?.name || 'Super Administrator';

    await pool.query(
      `UPDATE program_payments SET status = 'Rejected', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?`,
      [reviewer, id]
    );

    await pool.query(
      `DELETE FROM student_programs WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = LOWER(?) AND program_code = ?`,
      [targetInstitutionId, payment.student_email, payment.program_code]
    );

    // Also revoke access for all learners in the class if this payment covered a class/cohort
    if (payment.class_name) {
      const [classLearners]: any = await pool.query(
        `SELECT email FROM learners WHERE COALESCE(institution_id, 1) = ? AND LOWER(class_name) = LOWER(?)`,
        [targetInstitutionId, payment.class_name]
      );
      for (const l of classLearners) {
        if (!l.email) continue;
        await pool.query(
          `DELETE FROM student_programs WHERE COALESCE(institution_id, 1) = ? AND LOWER(student_email) = LOWER(?) AND program_code = ?`,
          [targetInstitutionId, l.email, payment.program_code]
        );
      }
    }

    await auditService.record({
      userId: req.user?.id,
      userName: reviewer,
      userRole: req.user?.role || 'superadmin',
      action: 'UPDATE',
      resource: 'PROGRAM_PAYMENTS',
      details: `Rejected payment #${id} for ${payment.student_email} (${payment.program_code}) and revoked course access`,
      institutionId: targetInstitutionId,
    });

    res.json(
      ApiResponse.ok(
        { id: String(id), status: 'Rejected', accessGranted: false },
        'Payment rejected and course access revoked'
      )
    );
  }),

  // Payment Methods / Types Management
  getPaymentMethods: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const [rows]: any = await pool.query(
      'SELECT * FROM payment_methods WHERE institution_id = ? ORDER BY id DESC LIMIT 100',
      [institutionId]
    );
    res.json(
      ApiResponse.ok(
        rows.map((r: any) => ({
          id: String(r.id),
          name: r.name,
          accountNumber: r.account_number || '',
          accountHolder: r.account_holder || '',
          instructions: r.instructions || '',
          isActive: Boolean(r.is_active),
          createdAt: r.created_at,
        }))
      )
    );
  }),

  createPaymentMethod: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const { name, accountNumber, accountHolder, instructions } = req.body || {};
    if (!name || !String(name).trim()) {
      res.status(400).json({ success: false, message: 'Payment method name is required' });
      return;
    }
    const [result]: any = await pool.query(
      `INSERT INTO payment_methods (name, account_number, account_holder, instructions, is_active, institution_id)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [
        String(name).trim(),
        String(accountNumber || '').trim(),
        String(accountHolder || '').trim(),
        String(instructions || '').trim(),
        institutionId,
      ]
    );
    res.status(201).json(
      ApiResponse.created(
        {
          id: String(result.insertId),
          name: String(name).trim(),
          accountNumber: String(accountNumber || '').trim(),
          accountHolder: String(accountHolder || '').trim(),
          instructions: String(instructions || '').trim(),
          isActive: true,
        },
        'Payment method added'
      )
    );
  }),

  togglePaymentMethod: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid payment method ID' });
      return;
    }
    const [result]: any = await pool.query(
      'UPDATE payment_methods SET is_active = NOT is_active WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [id, institutionId]
    );
    if (!result.affectedRows) {
      res.status(404).json({ success: false, message: 'Payment method not found' });
      return;
    }
    res.json(ApiResponse.ok({ id: String(id) }, 'Payment method updated'));
  }),

  deletePaymentMethod: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = req.user?.institutionId || 1;
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      res.status(400).json({ success: false, message: 'Invalid payment method ID' });
      return;
    }
    const [result]: any = await pool.query(
      'DELETE FROM payment_methods WHERE id = ? AND COALESCE(institution_id, 1) = ?',
      [id, institutionId]
    );
    if (!result.affectedRows) {
      res.status(404).json({ success: false, message: 'Payment method not found' });
      return;
    }
    res.json(ApiResponse.ok({ id: String(id) }, 'Payment method deleted'));
  }),

  getCurrencies: asyncHandler(async (_req: Request, res: Response) => {
    const [rows]: any = await pool.query(
      'SELECT id, code, label, symbol, step_value AS stepValue, is_active AS isActive, sort_order AS sortOrder FROM currencies WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    );
    res.json(ApiResponse.ok(rows, 'Currencies retrieved'));
  }),

  createCurrency: asyncHandler(async (req: Request, res: Response) => {
    const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 10);
    const label = String(req.body?.label || code).trim().slice(0, 80);
    const symbol = String(req.body?.symbol || code).trim().slice(0, 10);
    const stepValue = Math.max(0.0001, Number(req.body?.stepValue ?? 1) || 1);
    if (!code) throw ApiError.badRequest('Currency code is required');
    const [result]: any = await pool.query(
      `INSERT INTO currencies (code, label, symbol, step_value, is_active, sort_order)
       VALUES (?, ?, ?, ?, 1, 99)
       ON DUPLICATE KEY UPDATE label = VALUES(label), symbol = VALUES(symbol), step_value = VALUES(step_value), is_active = 1`,
      [code, label, symbol, stepValue]
    );
    res.status(201).json(ApiResponse.created({ id: result.insertId || null, code, label, symbol, stepValue }, 'Currency saved'));
  }),

  getTenantUsersSummary: asyncHandler(async (_req: Request, res: Response) => {
    const [collRows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
    );
    let collectionInstitutions: any[] = [];
    if (collRows.length > 0 && collRows[0].payload) {
      try {
        const parsed = JSON.parse(collRows[0].payload);
        if (Array.isArray(parsed)) collectionInstitutions = parsed;
      } catch {}
    }

    const [profileRows]: any = await pool.query(
      `SELECT institution_id, institution_name, institution_type, logo_url,
              contact_person_name, contact_person_email, portal_preferences
       FROM institution_profile`
    );

    const [
      [aggRows],
      [classCountRows],
      [progCountRows],
      [adminRows],
      [saCountRows],
    ]: any = await Promise.all([
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id,
                COUNT(*) AS totalUsers,
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS learnersCount,
                SUM(CASE WHEN role IN ('tutor', 'teacher') THEN 1 ELSE 0 END) AS tutorsCount,
                SUM(CASE WHEN role = 'program_manager' THEN 1 ELSE 0 END) AS managersCount,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminsCount,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeUsers,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS inactiveUsers
         FROM users
         WHERE role <> 'superadmin'
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, COUNT(*) AS classesCount
         FROM classes
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query(
        `SELECT COALESCE(institution_id, 1) AS institution_id, COUNT(DISTINCT program) AS programsCount
         FROM (
           SELECT institution_id, program FROM learners WHERE TRIM(COALESCE(program, '')) <> ''
           UNION
           SELECT institution_id, program FROM classes WHERE TRIM(COALESCE(program, '')) <> ''
         ) p
         GROUP BY COALESCE(institution_id, 1)`
      ),
      pool.query(
        `SELECT id, name, email, role, COALESCE(institution_id, 1) AS institution_id
         FROM users
         WHERE role IN ('admin', 'program_manager') AND is_active = 1
         ORDER BY FIELD(role, 'admin', 'program_manager'), id ASC`
      ),
      pool.query("SELECT COUNT(*) AS cnt FROM users WHERE role = 'superadmin'"),
    ]);
    const platformAdminsCount = Number(saCountRows[0]?.cnt || 0);

    const instMap = new Map<number, any>();
    for (const inst of collectionInstitutions) {
      const n = parseSafeInstitutionId(inst?.id);
      if (n) {
        instMap.set(n, inst);
      }
    }

    const profileMap = new Map<number, any>();
    for (const p of profileRows) {
      const n = Number(p.institution_id || 0);
      if (n > 0) profileMap.set(n, p);
    }

    const aggMap = new Map<number, any>();
    for (const a of aggRows) {
      const n = Number(a.institution_id || 1);
      aggMap.set(n, a);
    }

    const classCountMap = new Map<number, number>(
      classCountRows.map((r: any) => [Number(r.institution_id || 1), Number(r.classesCount || 0)])
    );
    const progCountMap = new Map<number, number>(
      progCountRows.map((r: any) => [Number(r.institution_id || 1), Number(r.programsCount || 0)])
    );

    const adminsByInst = new Map<number, Array<{ id: string; name: string; email: string; role: string }>>();
    for (const ad of adminRows) {
      const n = Number(ad.institution_id || 1);
      const list = adminsByInst.get(n) || [];
      list.push({
        id: String(ad.id),
        name: String(ad.name || ad.email),
        email: String(ad.email),
        role: ad.role === 'program_manager' ? 'Program Manager' : 'Institution Admin',
      });
      adminsByInst.set(n, list);
    }

    const allIds = new Set<number>([
      ...instMap.keys(),
      ...profileMap.keys(),
      ...aggMap.keys(),
    ]);

    const tenants = Array.from(allIds)
      .sort((a, b) => a - b)
      .map((instId) => {
        const inst = instMap.get(instId);
        const profile = profileMap.get(instId);
        const agg = aggMap.get(instId);
        let explicitProgCount = 0;
        if (profile?.portal_preferences) {
          try {
            const parsed = JSON.parse(profile.portal_preferences);
            if (Array.isArray(parsed?.assignedProgramCodes)) {
              explicitProgCount = parsed.assignedProgramCodes.length;
            }
          } catch {}
        }
        return {
          institutionId: instId,
          id: String(inst?.id || `inst-${instId}`),
          name: String(inst?.name || profile?.institution_name || `Institution #${instId}`),
          shortName: String(inst?.shortName || ''),
          type: String(inst?.type || profile?.institution_type || 'Institution'),
          status: String(inst?.status || 'Active'),
          logo: String(inst?.logo || profile?.logo_url || ''),
          totalUsers: Number(agg?.totalUsers || 0),
          learnersCount: Number(agg?.learnersCount || 0),
          tutorsCount: Number(agg?.tutorsCount || 0),
          managersCount: Number(agg?.managersCount || 0),
          adminsCount: Number(agg?.adminsCount || 0),
          activeUsers: Number(agg?.activeUsers || 0),
          inactiveUsers: Number(agg?.inactiveUsers || 0),
          classesCount: classCountMap.get(instId) || 0,
          activeProgramsCount: Math.max(progCountMap.get(instId) || 0, explicitProgCount),
          admins: adminsByInst.get(instId) || [],
        };
      });

    const totals = tenants.reduce(
      (acc, t) => ({
        campuses: acc.campuses + 1,
        users: acc.users + t.totalUsers,
        learners: acc.learners + t.learnersCount,
        tutors: acc.tutors + t.tutorsCount,
        managers: acc.managers + t.managersCount,
        admins: acc.admins + t.adminsCount,
        activeUsers: acc.activeUsers + t.activeUsers,
      }),
      { campuses: 0, users: 0, learners: 0, tutors: 0, managers: 0, admins: 0, activeUsers: 0 }
    );

    res.json(
      ApiResponse.ok(
        { tenants, platformAdminsCount, totals },
        'Campus user summary retrieved'
      )
    );
  }),

  getTenantUsers: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = Number(req.params.institutionId);
    if (!Number.isFinite(institutionId) || institutionId <= 0) {
      throw ApiError.badRequest('Invalid institution ID');
    }

    const roleFilter = String(req.query.role || 'all').trim();
    const statusFilter = String(req.query.status || 'All').trim();
    const search = String(req.query.search || '').trim();
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20) || 20));
    const offset = (page - 1) * limit;

    // Load institution metadata
    const [collRows]: any = await pool.query(
      "SELECT payload FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
    );
    let instMeta: any = null;
    if (collRows.length > 0 && collRows[0].payload) {
      try {
        const parsed = JSON.parse(collRows[0].payload);
        if (Array.isArray(parsed)) {
          instMeta = parsed.find((inst: any) => {
            const n = Number(String(inst?.id ?? '').replace(/\D/g, '')) || Number(inst?.id);
            return n === institutionId;
          });
        }
      } catch {}
    }
    const [profileRows]: any = await pool.query(
      'SELECT institution_name, institution_type, logo_url FROM institution_profile WHERE institution_id = ? LIMIT 1',
      [institutionId]
    );
    const profile = profileRows[0] || null;
    const instName = String(instMeta?.name || profile?.institution_name || `Institution #${institutionId}`);
    const instSubName = String(instMeta?.shortName || '');
    const instTypeLabel = String(instMeta?.fullTypeLabel || instMeta?.type || profile?.institution_type || 'Institution');
    const instLogo = String(instMeta?.logo || profile?.logo_url || '/image/superadmin/inst-ush.png');

    // Unfiltered campus summary counts & managing admins
    const [countAggRows]: any = await pool.query(
      `SELECT COUNT(*) AS totalUsers,
              SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS learnersCount,
              SUM(CASE WHEN role IN ('tutor', 'teacher') THEN 1 ELSE 0 END) AS tutorsCount,
              SUM(CASE WHEN role = 'program_manager' THEN 1 ELSE 0 END) AS managersCount,
              SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminsCount,
              SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeUsers,
              SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS inactiveUsers
       FROM users
       WHERE COALESCE(institution_id, 1) = ? AND role <> 'superadmin'`,
      [institutionId]
    );
    const countsRow = countAggRows[0] || {};
    const counts = {
      totalUsers: Number(countsRow.totalUsers || 0),
      learnersCount: Number(countsRow.learnersCount || 0),
      tutorsCount: Number(countsRow.tutorsCount || 0),
      managersCount: Number(countsRow.managersCount || 0),
      adminsCount: Number(countsRow.adminsCount || 0),
      activeUsers: Number(countsRow.activeUsers || 0),
      inactiveUsers: Number(countsRow.inactiveUsers || 0),
    };

    const [adminRows]: any = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE COALESCE(institution_id, 1) = ? AND role IN ('admin', 'program_manager') AND is_active = 1
       ORDER BY FIELD(role, 'admin', 'program_manager'), id ASC`,
      [institutionId]
    );
    const admins = adminRows.map((a: any) => ({
      id: String(a.id),
      name: String(a.name || a.email),
      email: String(a.email),
      role: a.role === 'program_manager' ? 'Program Manager' : 'Institution Admin',
    }));

    // Build filtered WHERE clause
    const whereClauses: string[] = ['COALESCE(institution_id, 1) = ?'];
    const whereParams: any[] = [institutionId];

    if (roleFilter === 'Learner') {
      whereClauses.push("role = 'student'");
    } else if (roleFilter === 'Tutor') {
      whereClauses.push("role IN ('tutor', 'teacher')");
    } else if (roleFilter === 'Program Manager') {
      whereClauses.push("role = 'program_manager'");
    } else if (roleFilter === 'Institution Admin') {
      whereClauses.push("role = 'admin'");
    } else if (roleFilter === 'System Admin') {
      whereClauses.push("role = 'superadmin'");
    } else {
      whereClauses.push("role <> 'superadmin'");
    }

    if (statusFilter === 'Active') {
      whereClauses.push('is_active = 1');
    } else if (statusFilter === 'Inactive') {
      whereClauses.push('is_active = 0');
    }

    if (search) {
      const like = `%${search}%`;
      whereClauses.push('(name LIKE ? OR email LIKE ? OR phone LIKE ?)');
      whereParams.push(like, like, like);
    }

    const whereSql = whereClauses.join(' AND ');
    const [filteredTotalRows]: any = await pool.query(
      `SELECT COUNT(*) AS cnt FROM users WHERE ${whereSql}`,
      whereParams
    );
    const total = Number(filteredTotalRows[0]?.cnt || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [userRows]: any = await pool.query(
      `SELECT id, name, email, role, avatar_url, phone, gender, date_of_birth,
              institution_id, is_active, last_login_at, created_at
       FROM users
       WHERE ${whereSql}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [...whereParams, limit, offset]
    );

    const enrollmentByEmail = new Map<string, { program: string; classCode: string }>();
    const emails = userRows.map((u: any) => String(u.email || '').toLowerCase()).filter(Boolean);
    if (emails.length > 0) {
      const [tsRows]: any = await pool.query(
        `SELECT email, program, class_code
         FROM teacher_students
         WHERE institution_id = ? AND LOWER(email) IN (?)
         ORDER BY id DESC`,
        [institutionId, emails]
      );
      for (const ts of tsRows) {
        const key = String(ts.email || '').toLowerCase();
        if (key && !enrollmentByEmail.has(key)) {
          enrollmentByEmail.set(key, {
            program: String(ts.program || ''),
            classCode: String(ts.class_code || ''),
          });
        }
      }
    }

    const codePrefix =
      String(instSubName || 'USR')
        .replace(/[()]/g, '')
        .replace(/\s+/g, '')
        .toUpperCase() || 'USR';

    const mapRoleLabel = (r: string) => {
      const lower = String(r || '').toLowerCase();
      if (lower.includes('superadmin') || lower.includes('system'))
        return { role: 'System Admin', roleTone: 'red' };
      if (lower.includes('program'))
        return { role: 'Program Manager', roleTone: 'green' };
      if (lower.includes('admin'))
        return { role: 'Institution Admin', roleTone: 'amber' };
      if (lower.includes('tutor') || lower.includes('teacher'))
        return { role: 'Tutor', roleTone: 'purple' };
      return { role: 'Learner', roleTone: 'blue' };
    };
    const formatDob = (value: unknown) => {
      if (!value) return 'Not set';
      const raw = String(value);
      if (!raw || raw === 'Not set') return 'Not set';
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return raw;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    const formatStamp = (value: unknown) => {
      if (!value) return null;
      const d = new Date(String(value));
      if (Number.isNaN(d.getTime())) return null;
      return {
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      };
    };

    const mappedUsers = userRows.map((u: any) => {
      const roleInfo = mapRoleLabel(u.role);
      const lastLogin = formatStamp(u.last_login_at);
      const created = formatStamp(u.created_at);
      const enroll = enrollmentByEmail.get(String(u.email || '').toLowerCase());
      return {
        id: String(u.id),
        code: `${codePrefix}-USR-${String(u.id).padStart(3, '0')}`,
        name: String(u.name || String(u.email || 'User').split('@')[0]),
        avatar: u.avatar_url || undefined,
        largeAvatar: u.avatar_url || undefined,
        email: String(u.email || ''),
        phone: String(u.phone || '').trim() || 'Not set',
        dob: formatDob(u.date_of_birth),
        gender: String(u.gender || '').trim() || 'Not Specified',
        institutionId,
        institutionName: instName,
        institutionSubName: instSubName,
        institutionTypeLabel: instTypeLabel,
        institutionLogo: instLogo,
        role: roleInfo.role,
        roleTone: roleInfo.roleTone,
        programEnrollment: enroll?.program || 'Not enrolled',
        batchInfo: enroll?.classCode || 'Not enrolled',
        status: Number(u.is_active) === 0 ? 'Inactive' : 'Active',
        lastActiveDate: lastLogin?.date || 'Not yet',
        lastActiveTime: lastLogin?.time || '',
        accountCreated: created ? `${created.date}, ${created.time}` : 'Unknown',
        twoFactorEnabled: false,
      };
    });

    res.json(
      ApiResponse.ok(
        {
          institution: {
            institutionId,
            id: String(instMeta?.id || `inst-${institutionId}`),
            name: instName,
            shortName: instSubName,
            type: instTypeLabel,
            status: String(instMeta?.status || 'Active'),
            logo: instLogo,
          },
          admins,
          counts,
          users: mappedUsers,
          meta: { page, limit, total, totalPages },
        },
        'Tenant users retrieved'
      )
    );
  }),

  // --- Authoritative Multi-Tenant Institutions CRUD & Live Details ---
  createInstitution: asyncHandler(async (req: Request, res: Response) => {
    const actor = req.user?.name || 'Super Administrator';
    const created = await institutionService.create(req.body, actor, req.user?.id);
    res
      .status(201)
      .json(ApiResponse.created(created, 'Institution onboarded successfully'));
  }),

  getInstitutionDetails: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = parseSafeInstitutionId(req.params.id);
    if (!institutionId) {
      throw ApiError.badRequest('Invalid institution ID.');
    }
    const details = await institutionService.getDetails(institutionId);
    res.json(ApiResponse.ok(details, 'Institution live details retrieved'));
  }),

  updateInstitutionPolicies: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = parseSafeInstitutionId(req.params.id);
    if (!institutionId) {
      throw ApiError.badRequest('Invalid institution ID.');
    }
    const actor = req.user?.name || 'Super Administrator';
    const result = await institutionService.updatePolicies(
      institutionId,
      req.body,
      actor,
      req.user?.id
    );
    res.json(ApiResponse.ok(result, 'Institution policies updated'));
  }),

  updateInstitutionPrograms: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = parseSafeInstitutionId(req.params.id);
    if (!institutionId) {
      throw ApiError.badRequest('Invalid institution ID.');
    }
    const actor = req.user?.name || 'Super Administrator';
    const result = await institutionService.updateAssignedPrograms(
      institutionId,
      req.body.programCodes,
      actor,
      req.user?.id
    );
    res.json(ApiResponse.ok(result, 'Institution assigned programs updated'));
  }),

  deleteInstitution: asyncHandler(async (req: Request, res: Response) => {
    const institutionId = parseSafeInstitutionId(req.params.id);
    if (!institutionId) {
      throw ApiError.badRequest('Invalid institution ID.');
    }
    const actor = req.user?.name || 'Super Administrator';
    const result = await institutionService.remove(institutionId, actor, req.user?.id);
    res.json(ApiResponse.ok(result, 'Institution deleted successfully'));
  }),
};

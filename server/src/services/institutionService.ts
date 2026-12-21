import { pool } from '../config/db.ts';
import { ApiError } from '../utils/ApiError.ts';
import { auditService } from './auditService.ts';

const MAX_MYSQL_INT = 2_147_483_647;

export interface InstitutionPolicies {
  ssoEnabled: boolean;
  autoApproveLearners: boolean;
  proctoringRequired: boolean;
  weeklyDigest: boolean;
  maxSeats?: number;
  contractExpiresAt?: string;
}

export const DEFAULT_INSTITUTION_POLICIES: InstitutionPolicies = {
  ssoEnabled: true,
  autoApproveLearners: false,
  proctoringRequired: true,
  weeklyDigest: true,
  maxSeats: 0,
  contractExpiresAt: '',
};

export async function checkInstitutionSeatAndContract(
  institutionId: number,
  incomingNewSeats: number
): Promise<void> {
  if (!Number.isInteger(institutionId) || institutionId <= 0) return;

  const [rows]: any = await pool.query(
    'SELECT institution_name, portal_preferences FROM institution_profile WHERE institution_id = ? LIMIT 1',
    [institutionId]
  );
  if (!rows || rows.length === 0) return;

  const prefs = parseJsonSafe<Record<string, any>>(rows[0]?.portal_preferences, {});
  const policies: InstitutionPolicies = {
    ...DEFAULT_INSTITUTION_POLICIES,
    ...(prefs.policies || {}),
  };

  const expiry = String(policies.contractExpiresAt || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    const expiryEndOfDay = new Date(`${expiry}T23:59:59Z`);
    if (!Number.isNaN(expiryEndOfDay.getTime()) && expiryEndOfDay.getTime() < Date.now()) {
      throw ApiError.forbidden(
        `Kontrak B2B untuk ${rows[0].institution_name || 'institusi ini'} telah berakhir pada ${expiry}. Hubungi Superadmin untuk perpanjangan kontrak.`
      );
    }
  }

  const maxSeats = Number(policies.maxSeats || 0);
  if (maxSeats > 0 && incomingNewSeats > 0) {
    const [cntRows]: any = await pool.query(
      "SELECT COUNT(*) AS cnt FROM learners WHERE COALESCE(institution_id, 1) = ? AND status != 'Inactive'",
      [institutionId]
    );
    const currentActive = Number(cntRows?.[0]?.cnt || 0);
    if (currentActive + incomingNewSeats > maxSeats) {
      const remaining = Math.max(0, maxSeats - currentActive);
      throw ApiError.conflict(
        `Kuota lisensi peserta penuh (${currentActive}/${maxSeats} seats terpakai, sisa ${remaining}). Hubungi Superadmin untuk menambah kuota B2B.`
      );
    }
  }
}

export function parseSafeInstitutionId(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;
  const n = Number(digits);
  if (!Number.isInteger(n) || n <= 0 || n > MAX_MYSQL_INT) return null;
  return n;
}

export function normalizeWebsiteUrl(raw?: string | null): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function readInstitutionsCollection(): Promise<{
  items: any[];
  version: number;
}> {
  const [rows]: any = await pool.query(
    "SELECT payload, version FROM superadmin_collections WHERE collection_key = 'institutions' LIMIT 1"
  );
  if (rows.length === 0) return { items: [], version: 0 };
  const parsed = parseJsonSafe<any[]>(rows[0].payload, []);
  return {
    items: Array.isArray(parsed) ? parsed : [],
    version: Number(rows[0].version || 1),
  };
}

async function writeInstitutionsCollection(
  items: any[],
  currentVersion: number,
  actorName: string
): Promise<number> {
  const nextVersion = currentVersion + 1;
  await pool.query(
    `INSERT INTO superadmin_collections (collection_key, payload, version, updated_by)
     VALUES ('institutions', ?, ?, ?)
     ON DUPLICATE KEY UPDATE payload = VALUES(payload), version = VALUES(version), updated_by = VALUES(updated_by)`,
    [JSON.stringify(items), nextVersion, actorName]
  );
  return nextVersion;
}

export async function allocateNextInstitutionId(
  existingCollection?: any[]
): Promise<number> {
  const collection =
    existingCollection ?? (await readInstitutionsCollection()).items;
  let maxId = 0;

  for (const item of collection) {
    const n = parseSafeInstitutionId(item?.id);
    if (n && n > maxId) maxId = n;
  }

  const [
    [profMax],
    [userMax],
    [learnerMax],
    [classMax],
  ]: any = await Promise.all([
    pool.query('SELECT COALESCE(MAX(institution_id), 0) AS maxId FROM institution_profile'),
    pool.query('SELECT COALESCE(MAX(institution_id), 0) AS maxId FROM users'),
    pool.query('SELECT COALESCE(MAX(institution_id), 0) AS maxId FROM learners'),
    pool.query('SELECT COALESCE(MAX(institution_id), 0) AS maxId FROM classes'),
  ]);

  for (const row of [profMax[0], userMax[0], learnerMax[0], classMax[0]]) {
    const n = Number(row?.maxId || 0);
    if (Number.isInteger(n) && n > maxId && n < MAX_MYSQL_INT - 10) {
      maxId = n;
    }
  }

  return maxId + 1;
}

async function upsertInstitutionProfileRow(inst: any, numericId: number) {
  const name = String(inst?.name || `Institution #${numericId}`).trim().slice(0, 255);
  const type = String(inst?.fullTypeLabel || inst?.type || 'Higher Education').trim().slice(0, 100);
  const address = String(inst?.address || inst?.fullLocation || inst?.location || '').trim();
  const website = normalizeWebsiteUrl(inst?.website);
  const contactEmail = String(inst?.contactEmail || '').trim().slice(0, 255);
  const contactPhone = String(inst?.contactPhone || '').trim().slice(0, 50);
  const contactName = String(inst?.contactName || '').trim().slice(0, 255);
  const description = String(inst?.description || '').trim();
  const logoUrl = String(inst?.logo || '').trim().slice(0, 500);

  const [existingRows]: any = await pool.query(
    'SELECT id, portal_preferences FROM institution_profile WHERE institution_id = ? LIMIT 1',
    [numericId]
  );

  let nextPrefsStr: string | undefined;
  if (inst?.policies || Array.isArray(inst?.assignedProgramCodes)) {
    const existingPrefs = parseJsonSafe<Record<string, any>>(
      existingRows[0]?.portal_preferences,
      {}
    );
    const merged: Record<string, any> = {
      ...existingPrefs,
      ...(inst.policies ? { policies: inst.policies } : {}),
      ...(Array.isArray(inst.assignedProgramCodes)
        ? { assignedProgramCodes: inst.assignedProgramCodes }
        : {}),
    };
    nextPrefsStr = JSON.stringify(merged);
  }

  if (existingRows.length > 0) {
    await pool.query(
      `UPDATE institution_profile
       SET institution_name = ?,
           institution_type = ?,
           address = ?,
           website = ?,
           contact_email = ?,
           contact_phone = ?,
           description = ?,
           logo_url = COALESCE(NULLIF(?, ''), logo_url),
           contact_person_name = ?,
           contact_person_email = ?,
           contact_person_phone = ?
           ${nextPrefsStr !== undefined ? ', portal_preferences = ?' : ''}
       WHERE institution_id = ?`,
      nextPrefsStr !== undefined
        ? [
            name,
            type,
            address,
            website,
            contactEmail,
            contactPhone,
            description,
            logoUrl,
            contactName,
            contactEmail,
            contactPhone,
            nextPrefsStr,
            numericId,
          ]
        : [
            name,
            type,
            address,
            website,
            contactEmail,
            contactPhone,
            description,
            logoUrl,
            contactName,
            contactEmail,
            contactPhone,
            numericId,
          ]
    );
  } else {
    await pool.query(
      `INSERT INTO institution_profile (
         institution_id, institution_name, institution_type, address, website,
         contact_email, contact_phone, description, logo_url, platform_name,
         primary_color, secondary_color, accent_color,
         contact_person_name, contact_person_email, contact_person_position, contact_person_phone,
         portal_preferences
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ELINGWAY', '#10b981', '#6366f1', '#f59e0b', ?, ?, 'Primary Contact', ?, ?)`,
      [
        numericId,
        name,
        type,
        address,
        website,
        contactEmail,
        contactPhone,
        description,
        logoUrl,
        contactName,
        contactEmail,
        contactPhone,
        nextPrefsStr ?? JSON.stringify({ policies: DEFAULT_INSTITUTION_POLICIES }),
      ]
    );
  }
}

export async function syncInstitutionsCollectionToMySql(institutionsList: any[]) {
  for (const inst of institutionsList) {
    const numericId = parseSafeInstitutionId(inst?.id);
    if (!numericId) continue;
    await upsertInstitutionProfileRow(inst, numericId);
  }
}

export const institutionService = {
  async create(
    input: {
      name: string;
      shortName?: string;
      type?: 'Higher Education' | 'Secondary School' | 'Language Center';
      location?: string;
      address?: string;
      website?: string;
      contactName?: string;
      contactEmail: string;
      contactPhone?: string;
      description?: string;
      status?: 'Active' | 'Pending' | 'Inactive';
      logo?: string;
    },
    actorName: string,
    actorUserId?: number
  ) {
    const cleanName = String(input.name || '').trim();
    if (cleanName.length < 2) {
      throw ApiError.badRequest('Institution name must be at least 2 characters.');
    }

    const { items, version } = await readInstitutionsCollection();
    const numericId = await allocateNextInstitutionId(items);

    const type = input.type || 'Higher Education';
    const typeTone =
      type === 'Secondary School'
        ? 'green'
        : type === 'Language Center'
          ? 'purple'
          : 'blue';
    const fullTypeLabel =
      type === 'Higher Education'
        ? 'Higher Education Institution'
        : type === 'Secondary School'
          ? 'Secondary School'
          : 'Language Learning Center';

    const cleanLocation = String(input.location || '').trim() || 'Indonesia';
    const cleanAddress = String(input.address || '').trim() || cleanLocation;
    const cleanWebsite = normalizeWebsiteUrl(input.website);

    const newRecord = {
      id: `inst-${numericId}`,
      name: cleanName,
      shortName: String(input.shortName || '').trim(),
      logo: String(input.logo || '').trim(),
      type,
      typeTone,
      fullTypeLabel,
      location: cleanLocation,
      fullLocation: cleanAddress,
      website: cleanWebsite,
      address: cleanAddress,
      contactName: String(input.contactName || '').trim() || 'Campus Coordinator',
      contactEmail: String(input.contactEmail || '').trim().toLowerCase(),
      contactPhone: String(input.contactPhone || '').trim() || 'Not set',
      enrollments: 0,
      activePrograms: 0,
      activeUsers: 0,
      totalClasses: 0,
      status: input.status || 'Active',
      description: String(input.description || '').trim(),
      policies: { ...DEFAULT_INSTITUTION_POLICIES },
      assignedProgramCodes: [] as string[],
    };

    const nextItems = [newRecord, ...items];
    const nextVersion = await writeInstitutionsCollection(nextItems, version, actorName);
    await upsertInstitutionProfileRow(newRecord, numericId);

    await auditService.record({
      userId: actorUserId,
      userName: actorName,
      userRole: 'superadmin',
      action: 'CREATE',
      resource: 'INSTITUTIONS',
      details: `Onboarded institution '${cleanName}' (ID #${numericId})`,
      institutionId: numericId,
    });

    return {
      institution: newRecord,
      institutionId: numericId,
      version: nextVersion,
    };
  },

  async getDetails(institutionId: number) {
    if (!Number.isInteger(institutionId) || institutionId <= 0 || institutionId > MAX_MYSQL_INT) {
      throw ApiError.badRequest('Invalid institution ID.');
    }

    const [
      [profileRows],
      [userStatsRows],
      [adminRows],
      [classCountRows],
      [learnerProgRows],
      [classProgRows],
      [catalogProgRows],
      [pendingPayRows],
      [annRows],
      [auditRows],
    ]: any = await Promise.all([
      pool.query(
        'SELECT * FROM institution_profile WHERE institution_id = ? LIMIT 1',
        [institutionId]
      ),
      pool.query(
        `SELECT COUNT(*) AS totalUsers,
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS learnersCount,
                SUM(CASE WHEN role IN ('tutor', 'teacher') THEN 1 ELSE 0 END) AS tutorsCount,
                SUM(CASE WHEN role = 'program_manager' THEN 1 ELSE 0 END) AS managersCount,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminsCount,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeUsers,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS inactiveUsers
         FROM users
         WHERE role <> 'superadmin' AND COALESCE(institution_id, 1) = ?`,
        [institutionId]
      ),
      pool.query(
        `SELECT id, name, email, role, is_active
         FROM users
         WHERE COALESCE(institution_id, 1) = ? AND role IN ('admin', 'program_manager')
         ORDER BY is_active DESC, FIELD(role, 'admin', 'program_manager'), id ASC`,
        [institutionId]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM classes WHERE COALESCE(institution_id, 1) = ?',
        [institutionId]
      ),
      pool.query(
        `SELECT program, COUNT(*) AS learnersCount
         FROM learners
         WHERE COALESCE(institution_id, 1) = ? AND TRIM(COALESCE(program, '')) <> ''
         GROUP BY program`,
        [institutionId]
      ),
      pool.query(
        `SELECT program, COUNT(*) AS classesCount
         FROM classes
         WHERE COALESCE(institution_id, 1) = ? AND TRIM(COALESCE(program, '')) <> ''
         GROUP BY program`,
        [institutionId]
      ),
      pool.query('SELECT id, code, name, status, period, tag FROM programs ORDER BY id ASC'),
      pool.query(
        "SELECT COUNT(*) AS cnt FROM program_payments WHERE COALESCE(institution_id, 1) = ? AND status = 'Pending'",
        [institutionId]
      ),
      pool.query(
        "SELECT COUNT(*) AS cnt FROM announcements WHERE COALESCE(institution_id, 1) = ? AND status = 'Published'",
        [institutionId]
      ),
      pool.query(
        'SELECT * FROM audit_logs WHERE COALESCE(institution_id, 1) = ? ORDER BY id DESC LIMIT 12',
        [institutionId]
      ),
    ]);

    const profile = profileRows[0] || null;
    const prefs = parseJsonSafe<Record<string, any>>(profile?.portal_preferences, {});
    const policies: InstitutionPolicies = {
      ...DEFAULT_INSTITUTION_POLICIES,
      ...(prefs?.policies && typeof prefs.policies === 'object' ? prefs.policies : {}),
    };
    const assignedCodes = new Set<string>(
      Array.isArray(prefs?.assignedProgramCodes)
        ? prefs.assignedProgramCodes.map((c: any) => String(c).trim()).filter(Boolean)
        : []
    );

    // Map live learners & classes by program name/code
    const learnersByProg = new Map<string, number>();
    for (const r of learnerProgRows) {
      learnersByProg.set(String(r.program).trim().toLowerCase(), Number(r.learnersCount || 0));
    }
    const classesByProg = new Map<string, number>();
    for (const r of classProgRows) {
      classesByProg.set(String(r.program).trim().toLowerCase(), Number(r.classesCount || 0));
    }

    const catalogPrograms = catalogProgRows.map((p: any) => {
      const code = String(p.code || '').trim();
      const name = String(p.name || code).trim();
      const learnersCount =
        (learnersByProg.get(name.toLowerCase()) || 0) +
        (code.toLowerCase() !== name.toLowerCase()
          ? learnersByProg.get(code.toLowerCase()) || 0
          : 0);
      const classesCount =
        (classesByProg.get(name.toLowerCase()) || 0) +
        (code.toLowerCase() !== name.toLowerCase()
          ? classesByProg.get(code.toLowerCase()) || 0
          : 0);
      const assigned =
        assignedCodes.has(code) ||
        assignedCodes.has(name) ||
        learnersCount > 0 ||
        classesCount > 0;
      return {
        id: String(p.id),
        code,
        name,
        period: String(p.period || ''),
        tag: String(p.tag || 'Core'),
        status: String(p.status || 'Active'),
        learnersCount,
        classesCount,
        assigned,
        explicitlyAssigned: assignedCodes.has(code) || assignedCodes.has(name),
      };
    });

    // Also include any active programs found in learners/classes that aren't in catalog table yet
    const catalogNamesLower = new Set<string>();
    for (const cp of catalogPrograms) {
      catalogNamesLower.add(cp.name.toLowerCase());
      if (cp.code) catalogNamesLower.add(cp.code.toLowerCase());
    }
    const extraPrograms: Array<{
      id: string;
      code: string;
      name: string;
      period: string;
      tag: string;
      status: string;
      learnersCount: number;
      classesCount: number;
      assigned: boolean;
      explicitlyAssigned: boolean;
    }> = [];
    const seenExtra = new Set<string>();
    for (const r of [...learnerProgRows, ...classProgRows]) {
      const rawName = String(r.program || '').trim();
      const lower = rawName.toLowerCase();
      if (!rawName || catalogNamesLower.has(lower) || seenExtra.has(lower)) continue;
      seenExtra.add(lower);
      extraPrograms.push({
        id: `live-${lower}`,
        code: rawName,
        name: rawName,
        period: 'Active Track',
        tag: 'Campus Track',
        status: 'Active',
        learnersCount: learnersByProg.get(lower) || 0,
        classesCount: classesByProg.get(lower) || 0,
        assigned: true,
        explicitlyAssigned: false,
      });
    }

    const activePrograms = [
      ...catalogPrograms.filter((p: any) => p.assigned),
      ...extraPrograms,
    ];

    const u = userStatsRows[0] || {};
    const stats = {
      totalUsers: Number(u.totalUsers || 0),
      learnersCount: Number(u.learnersCount || 0),
      tutorsCount: Number(u.tutorsCount || 0),
      managersCount: Number(u.managersCount || 0),
      adminsCount: Number(u.adminsCount || 0),
      activeUsers: Number(u.activeUsers || 0),
      inactiveUsers: Number(u.inactiveUsers || 0),
      classesCount: Number(classCountRows[0]?.cnt || 0),
      activeProgramsCount: activePrograms.length,
      pendingPaymentsCount: Number(pendingPayRows[0]?.cnt || 0),
      publishedAnnouncementsCount: Number(annRows[0]?.cnt || 0),
    };

    const admins = adminRows.map((ad: any) => ({
      id: String(ad.id),
      name: String(ad.name || ad.email),
      email: String(ad.email),
      role: ad.role === 'program_manager' ? 'Program Manager' : 'Institution Admin',
      isActive: Boolean(Number(ad.is_active ?? 1)),
    }));

    const activities = auditRows.map((r: any) => {
      const dt = r.created_at ? new Date(r.created_at) : new Date();
      return {
        id: `log-${r.id}`,
        date: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        user: String(r.user_name || 'System'),
        role: String(r.user_role || 'Admin'),
        action: String(r.action || 'INFO'),
        resource: String(r.resource || 'SYSTEM'),
        details: String(r.details || ''),
      };
    });

    return {
      institutionId,
      stats,
      admins,
      policies,
      assignedProgramCodes: Array.from(assignedCodes),
      activePrograms,
      catalogPrograms,
      activities,
    };
  },

  async updatePolicies(
    institutionId: number,
    policiesPatch: Partial<InstitutionPolicies>,
    actorName: string,
    actorUserId?: number
  ) {
    if (!Number.isInteger(institutionId) || institutionId <= 0 || institutionId > MAX_MYSQL_INT) {
      throw ApiError.badRequest('Invalid institution ID.');
    }

    const [rows]: any = await pool.query(
      'SELECT id, portal_preferences FROM institution_profile WHERE institution_id = ? LIMIT 1',
      [institutionId]
    );
    const existingPrefs = parseJsonSafe<Record<string, any>>(
      rows[0]?.portal_preferences,
      {}
    );
    const nextPolicies: InstitutionPolicies = {
      ...DEFAULT_INSTITUTION_POLICIES,
      ...(existingPrefs.policies || {}),
      ...policiesPatch,
    };
    const nextPrefs = {
      ...existingPrefs,
      policies: nextPolicies,
    };

    if (rows.length > 0) {
      await pool.query(
        'UPDATE institution_profile SET portal_preferences = ? WHERE institution_id = ?',
        [JSON.stringify(nextPrefs), institutionId]
      );
    } else {
      const { items } = await readInstitutionsCollection();
      const matched = items.find((i) => parseSafeInstitutionId(i?.id) === institutionId);
      await upsertInstitutionProfileRow(
        {
          ...(matched || { name: `Institution #${institutionId}` }),
          policies: nextPolicies,
        },
        institutionId
      );
    }

    // Mirror policies in superadmin_collections if entry exists
    const { items, version } = await readInstitutionsCollection();
    const idx = items.findIndex((i) => parseSafeInstitutionId(i?.id) === institutionId);
    if (idx >= 0) {
      const updatedItems = items.map((item, i) =>
        i === idx ? { ...item, policies: nextPolicies } : item
      );
      await writeInstitutionsCollection(updatedItems, version, actorName);
    }

    await auditService.record({
      userId: actorUserId,
      userName: actorName,
      userRole: 'superadmin',
      action: 'UPDATE',
      resource: 'INSTITUTIONS',
      details: `Updated institution policies for ID #${institutionId}`,
      institutionId,
    });

    return { institutionId, policies: nextPolicies };
  },

  async updateAssignedPrograms(
    institutionId: number,
    programCodes: string[],
    actorName: string,
    actorUserId?: number
  ) {
    if (!Number.isInteger(institutionId) || institutionId <= 0 || institutionId > MAX_MYSQL_INT) {
      throw ApiError.badRequest('Invalid institution ID.');
    }

    const cleanCodes = Array.from(
      new Set(programCodes.map((c) => String(c || '').trim()).filter(Boolean))
    );

    const [rows]: any = await pool.query(
      'SELECT id, portal_preferences FROM institution_profile WHERE institution_id = ? LIMIT 1',
      [institutionId]
    );
    const existingPrefs = parseJsonSafe<Record<string, any>>(
      rows[0]?.portal_preferences,
      {}
    );
    const nextPrefs = {
      ...existingPrefs,
      assignedProgramCodes: cleanCodes,
    };

    if (rows.length > 0) {
      await pool.query(
        'UPDATE institution_profile SET portal_preferences = ? WHERE institution_id = ?',
        [JSON.stringify(nextPrefs), institutionId]
      );
    } else {
      const { items } = await readInstitutionsCollection();
      const matched = items.find((i) => parseSafeInstitutionId(i?.id) === institutionId);
      await upsertInstitutionProfileRow(
        {
          ...(matched || { name: `Institution #${institutionId}` }),
          assignedProgramCodes: cleanCodes,
        },
        institutionId
      );
    }

    const { items, version } = await readInstitutionsCollection();
    const idx = items.findIndex((i) => parseSafeInstitutionId(i?.id) === institutionId);
    if (idx >= 0) {
      const updatedItems = items.map((item, i) =>
        i === idx
          ? {
              ...item,
              assignedProgramCodes: cleanCodes,
              activePrograms: cleanCodes.length,
            }
          : item
      );
      await writeInstitutionsCollection(updatedItems, version, actorName);
    }

    await auditService.record({
      userId: actorUserId,
      userName: actorName,
      userRole: 'superadmin',
      action: 'UPDATE',
      resource: 'INSTITUTIONS',
      details: `Updated assigned programs (${cleanCodes.length}) for institution ID #${institutionId}`,
      institutionId,
    });

    return { institutionId, assignedProgramCodes: cleanCodes };
  },

  async remove(
    institutionId: number,
    actorName: string,
    actorUserId?: number
  ) {
    if (!Number.isInteger(institutionId) || institutionId <= 0 || institutionId > MAX_MYSQL_INT) {
      throw ApiError.badRequest('Invalid institution ID.');
    }

    if (institutionId === 1) {
      throw ApiError.conflict(
        'Primary default institution (#1) cannot be deleted. Deactivate it if needed.'
      );
    }

    const [
      [uRows],
      [lRows],
      [cRows],
      [tcRows],
      [pRows],
    ]: any = await Promise.all([
      pool.query(
        "SELECT COUNT(*) AS cnt FROM users WHERE role <> 'superadmin' AND institution_id = ?",
        [institutionId]
      ),
      pool.query('SELECT COUNT(*) AS cnt FROM learners WHERE institution_id = ?', [institutionId]),
      pool.query('SELECT COUNT(*) AS cnt FROM classes WHERE institution_id = ?', [institutionId]),
      pool.query('SELECT COUNT(*) AS cnt FROM teacher_classes WHERE institution_id = ?', [institutionId]),
      pool.query('SELECT COUNT(*) AS cnt FROM program_payments WHERE institution_id = ?', [institutionId]),
    ]);

    const usersCnt = Number(uRows[0]?.cnt || 0);
    const learnersCnt = Number(lRows[0]?.cnt || 0);
    const classesCnt = Number(cRows[0]?.cnt || 0) + Number(tcRows[0]?.cnt || 0);
    const paymentsCnt = Number(pRows[0]?.cnt || 0);

    if (usersCnt > 0 || learnersCnt > 0 || classesCnt > 0 || paymentsCnt > 0) {
      const parts: string[] = [];
      if (usersCnt > 0) parts.push(`${usersCnt} user(s)`);
      if (learnersCnt > 0) parts.push(`${learnersCnt} learner record(s)`);
      if (classesCnt > 0) parts.push(`${classesCnt} class(es)`);
      if (paymentsCnt > 0) parts.push(`${paymentsCnt} payment record(s)`);
      throw ApiError.conflict(
        `Cannot delete institution #${institutionId}: ${parts.join(', ')} are still linked. Deactivate this institution instead or reassign its records first.`
      );
    }

    const { items, version } = await readInstitutionsCollection();
    const target = items.find((i) => parseSafeInstitutionId(i?.id) === institutionId);
    const remaining = items.filter((i) => parseSafeInstitutionId(i?.id) !== institutionId);

    const [profDel]: any = await pool.query(
      'DELETE FROM institution_profile WHERE institution_id = ?',
      [institutionId]
    );

    if (!target && Number(profDel.affectedRows || 0) === 0) {
      throw ApiError.notFound(`Institution #${institutionId} not found.`);
    }

    let nextVersion = version;
    if (remaining.length !== items.length) {
      nextVersion = await writeInstitutionsCollection(remaining, version, actorName);
    }

    await auditService.record({
      userId: actorUserId,
      userName: actorName,
      userRole: 'superadmin',
      action: 'DELETE',
      resource: 'INSTITUTIONS',
      details: `Deleted empty institution '${target?.name || `#${institutionId}`}' (ID #${institutionId})`,
      institutionId: 1,
    });

    return { deleted: true, institutionId, version: nextVersion };
  },
};

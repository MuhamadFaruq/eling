import { Router, Request, Response } from 'express';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { ApiResponse } from '../utils/ApiResponse.ts';
import { ApiError } from '../utils/ApiError.ts';
import { learnspaceUnitService } from '../services/learnspaceUnitService.ts';

const router = Router();
router.use(optionalAuth);

function resolveInstitutionId(req: Request): number {
  const isSuperadmin = req.user?.role === 'superadmin';
  if (isSuperadmin) {
    const q = Number(req.query.institutionId || req.body?.institutionId || 0);
    if (Number.isInteger(q) && q > 0) return q;
  }
  return Number(req.user?.institutionId || 1);
}

// Student endpoints (also accessible by admin/superadmin for live Student Preview)
router.get(
  '/student',
  guardRoles('student', 'tutor', 'teacher', 'admin', 'program_manager', 'superadmin'),
  asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const email = req.user?.email || 'rina@student.ush.ac.id';
    const programCode = typeof req.query.programCode === 'string' ? req.query.programCode : undefined;
    const units = await learnspaceUnitService.getStudentUnits(
      email,
      institutionId,
      programCode,
      req.user?.role || 'student'
    );
    res.json(ApiResponse.ok(units, 'Student LearnSpace units retrieved'));
  })
);

router.post(
  '/student/:id/progress',
  guardRoles('student', 'tutor', 'teacher', 'admin', 'program_manager', 'superadmin'),
  asyncHandler(async (req: Request, res: Response) => {
    const unitId = Number(req.params.id);
    if (!Number.isInteger(unitId) || unitId <= 0) {
      throw ApiError.badRequest('Invalid unit ID.');
    }
    const institutionId = resolveInstitutionId(req);
    const email = req.user?.email || 'rina@student.ush.ac.id';
    const result = await learnspaceUnitService.saveStudentProgress(
      unitId,
      email,
      institutionId,
      req.body || {}
    );
    res.json(ApiResponse.ok(result, 'Student LearnSpace progress saved'));
  })
);

// Read/Preview/Analytics endpoints (Superadmin, Admin, Program Manager, Tutor/Teacher)
const readGuard = guardRoles('superadmin', 'admin', 'program_manager', 'tutor', 'teacher');
// Authoring, Edit, Publish, Duplicate & Delete endpoints (Superadmin-only)
const superadminGuard = guardRoles('superadmin');

router.get(
  '/catalog',
  readGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const meta = await learnspaceUnitService.getCatalogMeta(institutionId);
    res.json(ApiResponse.ok(meta, 'LearnSpace catalog metadata retrieved'));
  })
);

router.get(
  '/analytics',
  readGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const unitId = req.query.unitId ? Number(req.query.unitId) : undefined;
    const data = await learnspaceUnitService.getAnalytics(institutionId, unitId);
    res.json(ApiResponse.ok(data, 'LearnSpace unit analytics retrieved'));
  })
);

router.get(
  '/',
  readGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const programCode = typeof req.query.programCode === 'string' ? req.query.programCode : undefined;
    const status =
      req.query.status === 'Published' || req.query.status === 'In Review' || req.query.status === 'Draft'
        ? req.query.status
        : undefined;
    const units = await learnspaceUnitService.listUnits({
      institutionId,
      programCode,
      status,
      includeGlobalFallback: true,
    });
    res.json(ApiResponse.ok(units, 'LearnSpace units retrieved'));
  })
);

router.get(
  '/:id',
  readGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Invalid unit ID.');
    const institutionId = resolveInstitutionId(req);
    const unit = await learnspaceUnitService.getUnitById(id, institutionId);
    res.json(ApiResponse.ok(unit, 'LearnSpace unit retrieved'));
  })
);

router.post(
  '/',
  superadminGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const institutionId = resolveInstitutionId(req);
    const actor = req.user?.name || 'Super Admin';
    const created = await learnspaceUnitService.createUnit(req.body || {}, institutionId, actor);
    res.status(201).json(ApiResponse.created(created, 'LearnSpace unit created'));
  })
);

router.put(
  '/:id',
  superadminGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Invalid unit ID.');
    const institutionId = resolveInstitutionId(req);
    const actor = req.user?.name || 'Super Admin';
    const updated = await learnspaceUnitService.updateUnit(
      id,
      req.body || {},
      institutionId,
      actor,
      true
    );
    res.json(ApiResponse.ok(updated, 'LearnSpace unit updated'));
  })
);

router.post(
  '/:id/duplicate',
  superadminGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Invalid unit ID.');
    const institutionId = resolveInstitutionId(req);
    const actor = req.user?.name || 'Super Admin';
    const copy = await learnspaceUnitService.duplicateUnit(id, institutionId, actor);
    res.status(201).json(ApiResponse.created(copy, 'LearnSpace unit duplicated'));
  })
);

router.post(
  '/:id/copy-to-institution',
  superadminGuard,
  asyncHandler(async (req: Request, res: Response) => {
    if (req.user?.role !== 'superadmin') {
      throw ApiError.forbidden('Hanya Superadmin yang dapat menyalin Unit lintas institusi.');
    }
    const id = Number(req.params.id);
    const targetInstitutionId = Number(req.body?.targetInstitutionId);
    if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Invalid unit ID.');
    if (!Number.isInteger(targetInstitutionId) || targetInstitutionId <= 0) {
      throw ApiError.badRequest('Target institutionId tidak valid.');
    }
    const sourceInstitutionId = resolveInstitutionId(req);
    const src = await learnspaceUnitService.getUnitById(id, sourceInstitutionId);
    const actor = req.user?.name || 'Super Admin';
    const copied = await learnspaceUnitService.createUnit(
      {
        programCode: src.programCode,
        courseTitle: src.courseTitle,
        unitNumber: src.unitNumber,
        unitTitle: src.unitTitle,
        cefrLevel: src.cefrLevel,
        unlockRule: src.unlockRule,
        accessConfig: src.accessConfig,
        objectives: src.objectives,
        vocabulary: src.vocabulary,
        watchVideos: src.watchVideos,
        gamifiedActivities: src.gamifiedActivities,
        smartbookChapters: src.smartbookChapters,
      },
      targetInstitutionId,
      actor
    );
    res.status(201).json(ApiResponse.created(copied, 'LearnSpace unit copied to target institution'));
  })
);

router.delete(
  '/:id',
  superadminGuard,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest('Invalid unit ID.');
    const institutionId = resolveInstitutionId(req);
    const actor = req.user?.name || 'Super Admin';
    const removed = await learnspaceUnitService.deleteUnit(
      id,
      institutionId,
      actor,
      req.user?.role === 'superadmin'
    );
    res.json(ApiResponse.ok(removed, 'LearnSpace unit deleted'));
  })
);

export default router;

import { Router } from 'express';
import { superadminController } from '../controllers/superadminController.ts';
import { optionalAuth, guardRoles } from '../middlewares/auth.ts';
import { validate } from '../middlewares/validate.ts';
import { saveSuperadminCollectionSchema } from '../validators/lmsValidators.ts';

const router = Router();

router.use(optionalAuth);
router.use(guardRoles('superadmin'));

router.get('/state', superadminController.getState);
router.put('/collections/:key', validate({ body: saveSuperadminCollectionSchema }), superadminController.saveCollection);
router.get('/health-metrics', superadminController.getHealthMetrics);
router.get('/security-logs', superadminController.getSecurityLogs);

export default router;

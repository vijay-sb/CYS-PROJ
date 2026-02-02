import { Router } from 'express';
import { getAllLogs } from '../controllers/auditController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.get('/', authenticateToken, getAllLogs as any);

export default router;

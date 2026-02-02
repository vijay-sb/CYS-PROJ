import { Router } from 'express';
import { createProject, getProjects, addMember } from '../controllers/projectController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createProject as any);
router.get('/', getProjects as any);
router.post('/:projectId/members', addMember as any);

export default router;
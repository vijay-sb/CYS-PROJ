import { Router } from 'express';
import authRoutes from './authRoutes';
import secretRoutes from './secretRoutes';
import projectRoutes from './projectRoutes';
import auditRoutes from './auditRoutes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

router.use('/auth', authRoutes);
router.use('/secrets', secretRoutes);
router.use('/projects', projectRoutes);
router.use('/audit', auditRoutes);

export default router;
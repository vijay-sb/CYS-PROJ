import { Router } from 'express';
import { createSecret, getSecrets, revealSecret } from '../controllers/secretController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Apply auth middleware to all routes
router.use(authenticateToken);

router.post('/', createSecret as any);
router.get('/', getSecrets as any);
router.post('/:id/reveal', revealSecret as any);

export default router;
import { Router } from 'express';

import { getBootstrapData } from '../controllers/dataController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, getBootstrapData);

export default router;

import { Router } from 'express';

import {
  listNotifications,
  markNotificationRead,
  registerPushToken,
  sendReminder,
  unregisterPushToken,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listNotifications);
router.patch('/:id/read', markNotificationRead);
router.post('/remind', sendReminder);
router.post('/push-token', registerPushToken);
router.delete('/push-token', unregisterPushToken);

export default router;

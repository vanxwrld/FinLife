import { Router } from 'express';

import {
  acceptInvitation,
  createGroup,
  deleteGroup,
  inviteUser,
  listGroups,
  previewInvitation,
  removeGroupMember,
  searchInviteCandidates,
  updateGroup,
} from '../controllers/groupController.js';
import { requireAuth, requireGroupAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listGroups);
router.post('/', createGroup);
router.patch('/:groupId', requireGroupAdmin, updateGroup);
router.delete('/:groupId', requireGroupAdmin, deleteGroup);
router.delete('/:groupId/members/:memberId', requireGroupAdmin, removeGroupMember);
router.post('/invitations/preview', previewInvitation);
router.post('/:groupId/invitations/accept', acceptInvitation);
router.get('/:groupId/invite-candidates', searchInviteCandidates);
router.post('/:groupId/invite', inviteUser);

export default router;

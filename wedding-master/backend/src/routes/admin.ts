import { Router } from 'express';
import {
  stats,
  listInvitations,
  setInvitationStatus,
  reviewInvitation,
  deleteInvitation,
  getReceipt,
  listUsers,
  deleteUser,
  impersonateUser,
  listWishes,
  setWishHidden,
  deleteWish,
} from '../controllers/adminController';
import { requireAdmin } from '../middleware/auth';
import { adminLogin } from '../controllers/adminAuthController';
import { adminCreateTrack, adminDeleteTrack, adminListMusic, adminTrimTrack, adminUpdateTrack } from '../controllers/musicController';
import { setFeatured, setShowcaseHidden, setShowcasePhoto } from '../controllers/showcaseController';
import { saveTemplateSettings } from '../controllers/templateSettingsController';
import { addPayout, createPartner, listPartners, partnerInvitations, updatePartner } from '../controllers/partnerController';

const router = Router();

// Login himoyadan oldin — qolgan hamma admin marshrutlari token talab qiladi
router.post('/login', adminLogin);

router.use(requireAdmin);

router.get('/stats', stats);
router.get('/invitations', listInvitations);
router.patch('/invitations/:id', setInvitationStatus);
router.post('/invitations/:id/review', reviewInvitation);
router.get('/invitations/:id/receipt', getReceipt);
router.patch('/invitations/:id/featured', setFeatured);
router.patch('/invitations/:id/showcase', setShowcaseHidden);
router.patch('/invitations/:id/showcase-photo', setShowcasePhoto);
router.delete('/invitations/:id', deleteInvitation);
router.get('/wishes', listWishes);
router.patch('/wishes/:id', setWishHidden);
router.delete('/wishes/:id', deleteWish);
router.get('/users', listUsers);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/impersonate', impersonateUser);
router.get('/music', adminListMusic);
router.post('/music', adminCreateTrack);
router.patch('/music/:id', adminUpdateTrack);
router.post('/music/:id/trim', adminTrimTrack);
router.delete('/music/:id', adminDeleteTrack);
router.put('/templates/:key', saveTemplateSettings);
router.get('/partners', listPartners);
router.post('/partners', createPartner);
router.patch('/partners/:id', updatePartner);
router.post('/partners/:id/payouts', addPayout);
router.get('/partners/:id/invitations', partnerInvitations);

export default router;

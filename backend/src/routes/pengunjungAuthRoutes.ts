import { Router } from 'express';
import { daftarPengunjung, masukPengunjung, profilPengunjung, simpanFotoProfilPengunjung } from '../controllers/pengunjungAuthController.js';
import { validatePengunjungLogin, validatePengunjungRegister } from '../middlewares/pengunjungAuthValidator.js';
import { verifyPengunjungToken } from '../middlewares/pengunjungAuth.js';

const router = Router();

router.post('/register', validatePengunjungRegister, daftarPengunjung);
router.post('/login', validatePengunjungLogin, masukPengunjung);
router.get('/profile', verifyPengunjungToken, profilPengunjung);
router.put('/profile/photo', verifyPengunjungToken, simpanFotoProfilPengunjung);

export default router;

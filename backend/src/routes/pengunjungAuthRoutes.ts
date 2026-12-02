import { Router } from 'express';
import { ajukanTokoPengunjung, daftarPengunjung, denahPengunjung, masukGooglePengunjung, masukPengunjung, profilPengunjung, simpanFotoProfilPengunjung, tokoPengunjung } from '../controllers/pengunjungAuthController.js';
import { validatePengajuanToko, validatePengunjungGoogle, validatePengunjungLogin, validatePengunjungRegister } from '../middlewares/pengunjungAuthValidator.js';
import { verifyPengunjungToken } from '../middlewares/pengunjungAuth.js';

const router = Router();

router.post('/register', validatePengunjungRegister, daftarPengunjung);
router.post('/login', validatePengunjungLogin, masukPengunjung);
router.post('/google', validatePengunjungGoogle, masukGooglePengunjung);
router.get('/profile', verifyPengunjungToken, profilPengunjung);
router.get('/denah', denahPengunjung);
router.put('/profile/photo', verifyPengunjungToken, simpanFotoProfilPengunjung);
router.get('/toko', verifyPengunjungToken, tokoPengunjung);
router.post('/toko', verifyPengunjungToken, validatePengajuanToko, ajukanTokoPengunjung);

export default router;

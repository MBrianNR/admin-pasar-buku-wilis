import { Router } from 'express';
import { daftarPengunjung, masukPengunjung } from '../controllers/pengunjungAuthController.js';
import { validatePengunjungLogin, validatePengunjungRegister } from '../middlewares/pengunjungAuthValidator.js';

const router = Router();

router.post('/register', validatePengunjungRegister, daftarPengunjung);
router.post('/login', validatePengunjungLogin, masukPengunjung);

export default router;

import { Router } from 'express';
import { ajukanTokoPengunjung, daftarPengunjung, denahPengunjung, masukGooglePengunjung, masukPengunjung, perbaruiProfilTokoPengunjung, profilPengunjung, simpanFotoProfilPengunjung, simpanFotoTokoPengunjung, tokoPengunjung, ubahStatusOperasionalToko } from '../controllers/pengunjungAuthController.js';
import { validatePengajuanToko, validatePengunjungGoogle, validatePengunjungLogin, validatePengunjungRegister } from '../middlewares/pengunjungAuthValidator.js';
import { optionalPengunjungToken, verifyPengunjungToken } from '../middlewares/pengunjungAuth.js';
import { daftarPesanChat, daftarPercakapanChat, kirimPesanChat, mulaiPercakapanChat, rekomendasiBukuChat } from '../controllers/chatPengunjungController.js';
import { hapusFcmToken, simpanFcmToken } from '../controllers/fcmTokenController.js';
import { buatBalasanTopikPengunjung, buatTopikPengunjung, daftarBalasanTopikPengunjung, daftarTopikPengunjung } from '../controllers/forumPengunjungController.js';
import { createBukuPengunjung, deleteBukuPengunjung, updateBukuPengunjung } from '../controllers/bukuController.js';
import { validateBuku, validateNumericId, validateUpdateBuku } from '../middlewares/validator.js';

const router = Router();

router.post('/register', validatePengunjungRegister, daftarPengunjung);
router.post('/login', validatePengunjungLogin, masukPengunjung);
router.post('/google', validatePengunjungGoogle, masukGooglePengunjung);
router.get('/profile', verifyPengunjungToken, profilPengunjung);
router.get('/denah', denahPengunjung);
router.put('/profile/photo', verifyPengunjungToken, simpanFotoProfilPengunjung);
router.get('/toko', verifyPengunjungToken, tokoPengunjung);
router.patch('/toko/status', verifyPengunjungToken, ubahStatusOperasionalToko);
router.put('/toko/profile', verifyPengunjungToken, perbaruiProfilTokoPengunjung);
router.put('/toko/photo', verifyPengunjungToken, simpanFotoTokoPengunjung);
router.post('/toko', verifyPengunjungToken, validatePengajuanToko, ajukanTokoPengunjung);
router.post('/toko/buku', verifyPengunjungToken, validateBuku, createBukuPengunjung);
router.put('/toko/buku/:id', verifyPengunjungToken, validateNumericId, validateUpdateBuku, updateBukuPengunjung);
router.delete('/toko/buku/:id', verifyPengunjungToken, validateNumericId, deleteBukuPengunjung);
router.get('/forum', optionalPengunjungToken, daftarTopikPengunjung);
router.post('/forum', verifyPengunjungToken, buatTopikPengunjung);
router.get('/forum/:id/balasan', optionalPengunjungToken, daftarBalasanTopikPengunjung);
router.post('/forum/:id/balasan', verifyPengunjungToken, buatBalasanTopikPengunjung);
router.get('/chat/percakapan', verifyPengunjungToken, daftarPercakapanChat);
router.post('/chat/percakapan', verifyPengunjungToken, mulaiPercakapanChat);
router.get('/chat/percakapan/:id/pesan', verifyPengunjungToken, daftarPesanChat);
router.post('/chat/percakapan/:id/pesan', verifyPengunjungToken, kirimPesanChat);
router.post('/chat/rekomendasi', verifyPengunjungToken, rekomendasiBukuChat);
router.post('/fcm-token', verifyPengunjungToken, simpanFcmToken);
router.delete('/fcm-token', verifyPengunjungToken, hapusFcmToken);

export default router;

import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { PengunjungModel } from '../models/pengunjungModel.js';
import { KiosModel } from '../models/kiosModel.js';
import type { KiosInput, KiosProfileUpdate } from '../models/kiosModel.js';
import { isDuplicateError, serverError } from '../utils/helpers.js';
import { parseJamOperasional } from '../utils/jamOperasional.js';
import { SPECIALIZATIONS } from '../utils/constants.js';
import { GoogleAuthError, verifyGoogleToken } from '../utils/googleAuth.js';

const buatToken = (id: number): string => jwt.sign(
    { id, tipe: 'pengunjung' },
    process.env.JWT_SECRET as string,
    { expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'] }
);

export const daftarPengunjung = async (req: Request, res: Response): Promise<void> => {
    const { nama, email, password } = req.body as { nama: string; email: string; password: string };
    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const id = await PengunjungModel.create(nama, email, passwordHash);
        res.status(201).json({
            success: true,
            message: 'Pendaftaran berhasil.',
            data: { token: buatToken(id), user: { id, nama, email } }
        });
    } catch (error) {
        if (isDuplicateError(error)) {
            res.status(409).json({ success: false, message: 'Email sudah terdaftar. Silakan masuk.' });
            return;
        }
        serverError(res, error, 'Pendaftaran gagal. Silakan coba lagi.');
    }
};

export const masukPengunjung = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body as { email: string; password: string };
    try {
        const user = await PengunjungModel.findByEmail(email);
        const cocok = user ? await bcrypt.compare(password, user.password_hash) : false;
        if (!user || !cocok) {
            res.status(401).json({ success: false, message: 'Email atau kata sandi salah.' });
            return;
        }
        res.status(200).json({
            success: true,
            message: 'Berhasil masuk.',
            data: {
                token: buatToken(user.id),
                user: { id: user.id, nama: user.nama, email: user.email, foto_profil_url: user.foto_profil_url }
            }
        });
    } catch (error) {
        serverError(res, error, 'Login gagal. Silakan coba lagi.');
    }
};

export const masukGooglePengunjung = async (req: Request, res: Response): Promise<void> => {
    const { idToken, accessToken } = req.body as { idToken?: string; accessToken?: string };
    try {
        const google = await verifyGoogleToken({ idToken, accessToken });
        if (google.email.length > 150) {
            res.status(400).json({ success: false, message: 'Email akun Google terlalu panjang.' });
            return;
        }

        let id = (await PengunjungModel.findByGoogleId(google.sub))?.id ?? null;
        let baru = false;

        if (id === null) {
            const sudahAda = await PengunjungModel.findByEmail(google.email);
            if (sudahAda) {
                // Email sudah terdaftar (verified oleh Google): hubungkan ke akun yang sama
                await PengunjungModel.linkGoogle(sudahAda.id, google.sub, google.foto);
                id = sudahAda.id;
            } else {
                // Akun Google tidak punya kata sandi; hash acak supaya login email+sandi tidak mungkin
                const hashAcak = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
                try {
                    id = await PengunjungModel.createGoogle(google.nama.slice(0, 100), google.email, hashAcak, google.sub, google.foto);
                    baru = true;
                } catch (error) {
                    if (!isDuplicateError(error)) throw error;
                    // Request paralel sudah membuat akunnya
                    id = (await PengunjungModel.findByEmail(google.email))?.id ?? null;
                }
            }
        }

        const user = id === null ? null : await PengunjungModel.findById(id);
        if (!user) {
            serverError(res, new Error('Akun Google tidak ditemukan setelah dibuat.'), 'Login Google gagal. Silakan coba lagi.');
            return;
        }
        res.status(baru ? 201 : 200).json({
            success: true,
            message: baru ? 'Pendaftaran dengan Google berhasil.' : 'Berhasil masuk.',
            data: {
                token: buatToken(user.id),
                user: { id: user.id, nama: user.nama, email: user.email, foto_profil_url: user.foto_profil_url }
            }
        });
    } catch (error) {
        if (error instanceof GoogleAuthError) {
            res.status(error.status).json({ success: false, message: error.message });
            return;
        }
        serverError(res, error, 'Login Google gagal. Silakan coba lagi.');
    }
};

export const profilPengunjung = async (_req: Request, res: Response): Promise<void> => {
    try {
        const user = await PengunjungModel.findById(Number(res.locals.pengunjungId));
        if (!user) {
            res.status(404).json({ success: false, message: 'Akun pengunjung tidak ditemukan.' });
            return;
        }
        res.json({ success: true, data: { user } });
    } catch (error) {
        serverError(res, error, 'Profil gagal dimuat.');
    }
};

export const denahPengunjung = async (_req: Request, res: Response): Promise<void> => {
    try {
        const kios = await KiosModel.findForDenah();
        res.set('Cache-Control', 'no-store');
        res.status(200).json({ success: true, data: { kios } });
    } catch (error) {
        serverError(res, error, 'Data denah kios gagal dimuat.');
    }
};

export const tokoPengunjung = async (_req: Request, res: Response): Promise<void> => {
    try {
        const kios = await KiosModel.findByPenggunaId(Number(res.locals.pengunjungId));
        res.status(200).json({ success: true, data: { kios } });
    } catch (error) {
        serverError(res, error, 'Status toko gagal dimuat.');
    }
};

export const ubahStatusOperasionalToko = async (req: Request, res: Response): Promise<void> => {
    const status = req.body?.status_operasional;
    if (typeof status !== 'string' || !['buka', 'tutup_sementara', 'tutup'].includes(status)) {
        res.status(400).json({ success: false, message: 'Status toko tidak valid.' });
        return;
    }
    try {
        const userId = Number(res.locals.pengunjungId);
        const kiosSaatIni = await KiosModel.findByPenggunaId(userId);
        if (!kiosSaatIni || kiosSaatIni.status === 'pending') {
            res.status(404).json({ success: false, message: 'Toko aktif tidak ditemukan.' });
            return;
        }
        await KiosModel.updateOperationalStatusByUser(
            userId, status as 'buka' | 'tutup_sementara' | 'tutup'
        );
        const kios = await KiosModel.findByPenggunaId(userId);
        res.status(200).json({ success: true, message: 'Status toko berhasil diperbarui.', data: { kios } });
    } catch (error) {
        serverError(res, error, 'Status toko gagal diperbarui.');
    }
};

export const perbaruiProfilTokoPengunjung = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as Record<string, unknown>;
    const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
    const pemilik = typeof body?.pemilik === 'string' ? body.pemilik.trim() : '';
    const whatsapp = typeof body?.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const jam = typeof body?.jam_operasional === 'string' ? body.jam_operasional.trim() : '';
    const status = body?.status_operasional;
    const tahunInput = body?.tahun_berdiri;
    const tahun = tahunInput == null || tahunInput === '' ? null : Number(tahunInput);
    const spesialisasiInput = body?.spesialisasi;
    let spesialisasi: string[] | undefined;

    if (spesialisasiInput !== undefined) {
        const known: readonly string[] = SPECIALIZATIONS;
        if (!Array.isArray(spesialisasiInput) || spesialisasiInput.length < 1 ||
            spesialisasiInput.some(item => typeof item !== 'string' || !known.includes(item))) {
            res.status(400).json({ success: false, message: 'Pilih minimal satu kategori buku yang tersedia.' });
            return;
        }
        spesialisasi = [...new Set(spesialisasiInput as string[])];
    }

    if (!nama || nama.length > 100 || !pemilik || pemilik.length > 100 ||
        !whatsapp || whatsapp.length > 20 || jam.length > 120 ||
        (tahun !== null && (!Number.isInteger(tahun) || tahun < 1800 || tahun > new Date().getFullYear())) ||
        typeof status !== 'string' || !['buka', 'tutup_sementara', 'tutup'].includes(status)) {
        res.status(400).json({ success: false, message: 'Data profil toko tidak valid. Periksa kembali informasi yang diisi.' });
        return;
    }
    if (jam && !parseJamOperasional(jam)) {
        res.status(400).json({ success: false, message: 'Format jam buka tidak valid. Tulis jam buka dan tutup, contoh: 08.30 - 17.00 WIB.' });
        return;
    }

    const profile: KiosProfileUpdate = {
        nama,
        pemilik,
        whatsapp,
        status_operasional: status as KiosProfileUpdate['status_operasional'],
        tahun_berdiri: tahun,
        jam_operasional: jam,
        spesialisasi,
    };
    try {
        const userId = Number(res.locals.pengunjungId);
        const kiosSaatIni = await KiosModel.findByPenggunaId(userId);
        if (!kiosSaatIni || kiosSaatIni.status === 'pending') {
            res.status(404).json({ success: false, message: 'Toko aktif tidak ditemukan.' });
            return;
        }
        await KiosModel.updateProfileByUser(userId, profile);
        const kios = await KiosModel.findByPenggunaId(userId);
        res.status(200).json({ success: true, message: 'Profil toko berhasil diperbarui.', data: { kios } });
    } catch (error) {
        serverError(res, error, 'Profil toko gagal diperbarui.');
    }
};

export const simpanFotoTokoPengunjung = async (req: Request, res: Response): Promise<void> => {
    const { foto_toko_url: url, foto_toko_file_key: fileKey } = req.body as {
        foto_toko_url?: unknown;
        foto_toko_file_key?: unknown;
    };
    const userId = Number(res.locals.pengunjungId);
    if (typeof url !== 'string' || !/^https:\/\//i.test(url) || url.length > 2048 ||
        typeof fileKey !== 'string' || fileKey.length > 500 ||
        !fileKey.startsWith(`uploads/toko-profil/${userId}/`) || fileKey.split('/').includes('..')) {
        res.status(400).json({ success: false, message: 'Data foto toko tidak valid.' });
        return;
    }
    try {
        const kios = await KiosModel.findByPenggunaId(userId);
        if (!kios || kios.status === 'pending') {
            res.status(404).json({ success: false, message: 'Toko aktif tidak ditemukan.' });
            return;
        }
        await KiosModel.updateProfilePhotoByUser(userId, url, fileKey);
        res.json({ success: true, message: 'Foto profil toko berhasil disimpan.', data: { foto_toko_url: url, foto_toko_file_key: fileKey } });
    } catch (error) {
        serverError(res, error, 'Foto profil toko gagal disimpan.');
    }
};

export const ajukanTokoPengunjung = async (req: Request, res: Response): Promise<void> => {
    const userId = Number(res.locals.pengunjungId);
    const body = req.body as Omit<KiosInput, 'email' | 'status'>;
    try {
        const user = await PengunjungModel.findById(userId);
        if (!user) {
            res.status(404).json({ success: false, message: 'Akun pengunjung tidak ditemukan.' });
            return;
        }
        if (await KiosModel.findByPenggunaId(userId)) {
            res.status(409).json({ success: false, message: 'Akun ini sudah memiliki pengajuan atau toko.' });
            return;
        }
        await KiosModel.submitApplication({ ...body, email: user.email, status: 'pending' }, userId);
        res.status(201).json({
            success: true,
            message: 'Pengajuan toko berhasil dikirim dan menunggu validasi admin.',
            data: { kios: await KiosModel.findByPenggunaId(userId) }
        });
    } catch (error) {
        if (isDuplicateError(error)) {
            res.status(409).json({ success: false, message: 'Nomor kios tersebut sudah terdaftar. Pilih nomor kios lain.' });
            return;
        }
        if (typeof error === 'object' && error !== null && (error as { code?: string }).code === 'DUPLICATE_USER_STORE') {
            res.status(409).json({ success: false, message: 'Akun ini sudah memiliki pengajuan atau toko.' });
            return;
        }
        serverError(res, error, 'Pengajuan toko gagal dikirim.');
    }
};

export const simpanFotoProfilPengunjung = async (req: Request, res: Response): Promise<void> => {
    const { foto_profil_url: url, foto_profil_file_key: fileKey } = req.body as {
        foto_profil_url?: unknown;
        foto_profil_file_key?: unknown;
    };
    const id = Number(res.locals.pengunjungId);
    if (typeof url !== 'string' || !/^https:\/\//i.test(url) || url.length > 2048 ||
        typeof fileKey !== 'string' || fileKey.length > 500 ||
        !fileKey.startsWith(`uploads/profil/${id}/`) || fileKey.split('/').includes('..')) {
        res.status(400).json({ success: false, message: 'Data foto profil tidak valid.' });
        return;
    }
    try {
        await PengunjungModel.updateProfilePhoto(id, url, fileKey);
        res.json({ success: true, message: 'Foto profil berhasil disimpan.', data: { foto_profil_url: url, foto_profil_file_key: fileKey } });
    } catch (error) {
        serverError(res, error, 'Foto profil gagal disimpan.');
    }
};

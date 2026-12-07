import type { Request, Response, NextFunction } from 'express';
import { SPECIALIZATIONS } from '../utils/constants.js';
import { normalizeKiosId } from '../utils/helpers.js';
import { parseJamOperasional } from '../utils/jamOperasional.js';

const gagal = (res: Response, message: string): void => {
    res.status(400).json({ success: false, message });
};

const emailValid = (email: string): boolean => /^\S+@\S+\.\S+$/.test(email);

export const validatePengunjungRegister = (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body as Record<string, unknown>
        : {};
    const { nama, email, password } = body;

    if (typeof nama !== 'string' || !nama.trim()) {
        gagal(res, 'Nama wajib diisi.');
        return;
    }
    if (nama.trim().length > 100) {
        gagal(res, 'Nama maksimal 100 karakter.');
        return;
    }
    if (typeof email !== 'string' || !emailValid(email.trim()) || email.trim().length > 150) {
        gagal(res, 'Format email tidak valid.');
        return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 72 || Buffer.byteLength(password, 'utf8') > 72) {
        gagal(res, 'Kata sandi harus 6-72 karakter.');
        return;
    }

    req.body = { nama: nama.trim(), email: email.trim().toLowerCase(), password };
    next();
};

export const validatePengunjungLogin = (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body as Record<string, unknown>
        : {};
    const { email, password } = body;

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        gagal(res, 'Email dan kata sandi wajib diisi.');
        return;
    }
    if (!emailValid(email.trim())) {
        gagal(res, 'Format email tidak valid.');
        return;
    }

    req.body = { email: email.trim().toLowerCase(), password };
    next();
};

export const validatePengunjungGoogle = (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body as Record<string, unknown>
        : {};
    const idToken = body.id_token ?? body.idToken;
    const accessToken = body.access_token ?? body.accessToken;

    const valid = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 4096;
    if (!valid(idToken) && !valid(accessToken)) {
        gagal(res, 'Token Google wajib dikirim.');
        return;
    }

    req.body = {
        idToken: valid(idToken) ? idToken : undefined,
        accessToken: valid(accessToken) ? accessToken : undefined,
    };
    next();
};

export const validatePengajuanToko = (req: Request, res: Response, next: NextFunction): void => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? req.body as Record<string, unknown>
        : {};
    const nama = body.nama;
    const pemilik = body.pemilik;
    const whatsapp = body.whatsapp;
    const kiosId = normalizeKiosId(body.kios_id);
    const tahun = body.tahun_berdiri == null || body.tahun_berdiri === '' ? null : Number(body.tahun_berdiri);
    const jam = body.jam_operasional;
    const spesialisasi = body.spesialisasi;
    const dokumenUrl = body.dokumen_identitas_url;
    const fileKey = body.dokumen_identitas_file_key;
    const userId = String(res.locals.pengunjungId || '');

    if (typeof nama !== 'string' || !nama.trim() || nama.trim().length > 100) {
        gagal(res, 'Nama kios wajib diisi, maksimal 100 karakter.'); return;
    }
    if (typeof pemilik !== 'string' || !pemilik.trim() || pemilik.trim().length > 100) {
        gagal(res, 'Nama pemilik wajib diisi, maksimal 100 karakter.'); return;
    }
    if (typeof whatsapp !== 'string' || whatsapp.replace(/\D/g, '').length < 9 || whatsapp.length > 20) {
        gagal(res, 'Nomor WhatsApp aktif tidak valid.'); return;
    }
    if (!kiosId) { gagal(res, 'Nomor kios tidak valid, contoh: A-15.'); return; }
    if (tahun !== null && (!Number.isInteger(tahun) || tahun < 1800 || tahun > new Date().getFullYear())) {
        gagal(res, 'Tahun berdiri tidak valid.'); return;
    }
    if (typeof jam !== 'string' || !jam.trim() || jam.trim().length > 120) {
        gagal(res, 'Rencana jam operasional wajib diisi, maksimal 120 karakter.'); return;
    }
    if (!parseJamOperasional(jam)) {
        gagal(res, 'Format jam buka tidak valid. Tulis jam buka dan tutup, contoh: 08.30 - 17.00 WIB.'); return;
    }
    const known: readonly string[] = SPECIALIZATIONS;
    if (!Array.isArray(spesialisasi) || spesialisasi.length < 1 || spesialisasi.some(s => typeof s !== 'string' || !known.includes(s))) {
        gagal(res, 'Pilih minimal satu spesialisasi kios yang tersedia.'); return;
    }
    if (body.menyetujui !== true) { gagal(res, 'Pernyataan data harus disetujui.'); return; }
    if (typeof dokumenUrl !== 'string' || !/^https:\/\//i.test(dokumenUrl) || dokumenUrl.length > 2048 ||
        typeof fileKey !== 'string' || fileKey.length > 500 || !fileKey.startsWith(`uploads/toko/${userId}/`) || fileKey.split('/').includes('..')) {
        gagal(res, 'Unggah foto KTP atau Kartu NIB yang valid terlebih dahulu.'); return;
    }

    req.body = {
        id: kiosId,
        nama: nama.trim(),
        pemilik: pemilik.trim(),
        whatsapp: whatsapp.trim(),
        tahun_berdiri: tahun,
        jam_operasional: jam.trim(),
        spesialisasi: [...new Set(spesialisasi)],
        dokumen_identitas_url: dokumenUrl,
        dokumen_identitas_file_key: fileKey,
    };
    next();
};

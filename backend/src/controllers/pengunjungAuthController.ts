import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PengunjungModel } from '../models/pengunjungModel.js';
import { isDuplicateError, serverError } from '../utils/helpers.js';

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
            data: { token: buatToken(user.id), user: { id: user.id, nama: user.nama, email: user.email } }
        });
    } catch (error) {
        serverError(res, error, 'Login gagal. Silakan coba lagi.');
    }
};

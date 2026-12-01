import type { Request, Response, NextFunction } from 'express';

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

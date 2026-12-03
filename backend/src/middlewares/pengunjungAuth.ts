import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const verifyPengunjungToken = (req: Request, res: Response, next: NextFunction): void => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        res.status(401).json({ success: false, message: 'Sesi pengunjung tidak ditemukan. Silakan masuk kembali.' });
        return;
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: number; tipe?: string };
        if (decoded.tipe !== 'pengunjung' || !Number.isInteger(decoded.id)) {
            res.status(403).json({ success: false, message: 'Token bukan milik akun pengunjung.' });
            return;
        }
        res.locals.pengunjungId = decoded.id;
        next();
    } catch {
        res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa. Silakan masuk kembali.' });
    }
};

// Forum boleh dibaca tanpa akun; bila token tersedia, izinkan pemilik melihat topik
// miliknya yang masih menunggu moderasi.
export const optionalPengunjungToken = (req: Request, res: Response, next: NextFunction): void => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (!token) {
        next();
        return;
    }
    if (scheme !== 'Bearer') {
        res.status(401).json({ success: false, message: 'Format token tidak valid.' });
        return;
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: number; tipe?: string };
        if (decoded.tipe !== 'pengunjung' || !Number.isInteger(decoded.id)) {
            res.status(403).json({ success: false, message: 'Token bukan milik akun pengunjung.' });
            return;
        }
        res.locals.pengunjungId = decoded.id;
        next();
    } catch {
        res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa.' });
    }
};

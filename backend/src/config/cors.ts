import cors, { type CorsOptions } from 'cors';
import type { RequestHandler } from 'express';

/**
 * Kebijakan CORS.
 *
 * Masalah yang diselesaikan: dulu origin hanya diambil dari string CORS_ORIGIN,
 * sehingga dev server yang port-nya berubah-ubah (Next.js, Flutter web memakai
 * port acak) selalu diblokir browser karena balasan tidak punya header
 * Access-Control-Allow-Origin.
 *
 * Aturan sekarang:
 * 1. Request tanpa header Origin (curl, Postman, aplikasi mobile native) lolos.
 * 2. Origin loopback (localhost / 127.0.0.1 / [::1]) dengan port APA PUN lolos.
 * 3. Origin lain harus terdaftar di CORS_ORIGIN (pisahkan dengan koma).
 * 4. CORS_ORIGIN=* berarti semua origin boleh (cocok untuk API publik tanpa cookie).
 */

const WILDCARD = '*';
const LOOPBACK_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const DEFAULT_ALLOWED_ORIGIN = 'http://localhost:3000';

const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '').toLowerCase();

const configuredOrigins = (process.env.CORS_ORIGIN ?? DEFAULT_ALLOWED_ORIGIN)
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);

export const allowAllOrigins: boolean = configuredOrigins.includes(WILDCARD);

export const allowedOrigins: readonly string[] = configuredOrigins.filter((origin) => origin !== WILDCARD);

export const isOriginAllowed = (origin: string | undefined): boolean => {
    // Tanpa header Origin: bukan permintaan lintas-origin dari browser.
    if (!origin) return true;
    if (allowAllOrigins) return true;

    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.includes(normalized)) return true;

    // Dev server lokal selalu boleh, berapa pun port-nya.
    return LOOPBACK_PATTERN.test(normalized);
};

export const corsOptions: CorsOptions = {
    origin(origin, callback) {
        callback(null, isOriginAllowed(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    // Supaya frontend bisa membaca nama file dari GET /api/kios/export (CSV).
    exposedHeaders: ['Content-Disposition'],
    credentials: true,
    optionsSuccessStatus: 204,
    // Cache hasil preflight 24 jam agar tidak bolak-balik OPTIONS.
    maxAge: 86_400,
};

/**
 * Menolak lebih awal dengan pesan yang jelas kalau origin tidak diizinkan.
 * Tanpa middleware ini browser hanya menampilkan "CORS error" tanpa sebab,
 * padahal masalahnya cuma origin belum terdaftar di CORS_ORIGIN.
 */
export const rejectUnknownOrigins: RequestHandler = (req, res, next) => {
    const origin = req.get('origin');

    if (isOriginAllowed(origin)) {
        next();
        return;
    }

    res.status(403).json({
        success: false,
        message:
            `Origin "${origin}" tidak diizinkan mengakses API ini. ` +
            `Tambahkan origin tersebut ke CORS_ORIGIN (pisahkan dengan koma), atau set CORS_ORIGIN=* ` +
            `kalau API memang boleh diakses dari mana saja.`,
        data: null,
    });
};

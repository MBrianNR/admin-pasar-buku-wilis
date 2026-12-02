import { OAuth2Client } from 'google-auth-library';

export interface GoogleProfile {
    sub: string;
    email: string;
    nama: string;
    foto: string | null;
}

// Error yang pesannya aman ditampilkan ke pengguna
export class GoogleAuthError extends Error {
    status: number;
    constructor(message: string, status = 401) {
        super(message);
        this.status = status;
    }
}

const client = new OAuth2Client();

// GOOGLE_CLIENT_ID boleh lebih dari satu, dipisah koma (web, android, ios)
const allowedClientIds = (): string[] =>
    (process.env.GOOGLE_CLIENT_ID || '').split(',').map(s => s.trim()).filter(Boolean);

const namaDariEmail = (email: string): string => email.split('@')[0] || 'Pengunjung';

const bersihkanFoto = (url: unknown): string | null =>
    typeof url === 'string' && /^https:\/\//i.test(url) && url.length <= 2048 ? url : null;

const dariIdToken = async (idToken: string, audience: string[]): Promise<GoogleProfile> => {
    const ticket = await client.verifyIdToken({ idToken, audience });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email) throw new GoogleAuthError('Akun Google tidak menyediakan email.');
    if (!p.email_verified) throw new GoogleAuthError('Email akun Google belum terverifikasi.');
    return {
        sub: p.sub,
        email: p.email.toLowerCase(),
        nama: (p.name || namaDariEmail(p.email)).trim(),
        foto: bersihkanFoto(p.picture),
    };
};

// Flutter Web (google_sign_in) sering hanya memberi access token, bukan id token.
const dariAccessToken = async (accessToken: string, audience: string[]): Promise<GoogleProfile> => {
    const info = await client.getTokenInfo(accessToken);
    if (!info.aud || !audience.includes(info.aud)) {
        throw new GoogleAuthError('Token Google bukan untuk aplikasi ini.');
    }
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new GoogleAuthError('Gagal membaca profil Google.');
    const p = await res.json() as { sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string };
    if (!p.sub || !p.email) throw new GoogleAuthError('Akun Google tidak menyediakan email.');
    if (!p.email_verified) throw new GoogleAuthError('Email akun Google belum terverifikasi.');
    return {
        sub: p.sub,
        email: p.email.toLowerCase(),
        nama: (p.name || namaDariEmail(p.email)).trim(),
        foto: bersihkanFoto(p.picture),
    };
};

export const verifyGoogleToken = async (input: { idToken?: string; accessToken?: string }): Promise<GoogleProfile> => {
    const audience = allowedClientIds();
    if (audience.length === 0) {
        console.error('GOOGLE_CLIENT_ID belum diisi di .env');
        throw new GoogleAuthError('Login Google belum dikonfigurasi di server.', 500);
    }
    try {
        if (input.idToken) return await dariIdToken(input.idToken, audience);
        if (input.accessToken) return await dariAccessToken(input.accessToken, audience);
    } catch (error) {
        if (error instanceof GoogleAuthError) throw error;
        console.error('Verifikasi token Google gagal:', error);
        throw new GoogleAuthError('Token Google tidak valid atau kedaluwarsa.');
    }
    throw new GoogleAuthError('Token Google wajib dikirim.', 400);
};

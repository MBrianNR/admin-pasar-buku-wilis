import type { AddressInfo } from 'node:net';

/**
 * Pemeriksaan header CORS tanpa perlu database.
 * Jalankan: `npm run check:cors` (atau `npm run check:cors -- wildcard` untuk menguji CORS_ORIGIN=*).
 */
const mode = process.argv[2] ?? 'list';
process.env.JWT_SECRET ||= 'verifikasi-cors';
process.env.CORS_ORIGIN =
    mode === 'wildcard' ? '*' : 'http://localhost:3000,https://pasar-buku-wilis.vercel.app';

const { default: app } = await import('../src/app.js');

const server = app.listen(0);
await new Promise<void>((resolve) => server.once('listening', resolve));
const { port } = server.address() as AddressInfo;
const base = `http://127.0.0.1:${port}`;

let failures = 0;

function check(label: string, pass: boolean, detail: string): void {
    if (!pass) failures += 1;
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  (${detail})`);
}

const send = (path: string, headers: Record<string, string>, method = 'GET') =>
    fetch(`${base}${path}`, { method, headers });

const acao = (res: Response) => res.headers.get('access-control-allow-origin');

console.log(`\n=== mode: ${mode} ===`);

// 1. Preflight dari dev server Flutter (port acak) — kasus yang dulu diblokir browser.
let res = await send(
    '/api/buku',
    { Origin: 'http://localhost:57957', 'Access-Control-Request-Method': 'GET' },
    'OPTIONS'
);
check(
    'preflight localhost:57957',
    mode === 'wildcard' ? res.status !== 403 : res.status === 204 && acao(res) === 'http://localhost:57957',
    `status=${res.status} ACAO=${acao(res)}`
);

const allowHeaders = res.headers.get('access-control-allow-headers') ?? '';
check('preflight mengizinkan Authorization', /authorization/i.test(allowHeaders), `ACAH=${allowHeaders}`);

// 2. GET biasa dari origin dev server.
res = await send('/', { Origin: 'http://localhost:57957' });
check(
    'GET / dari localhost:57957',
    res.status === 200 && acao(res) === 'http://localhost:57957',
    `status=${res.status} ACAO=${acao(res)}`
);

// 3. GET dari 127.0.0.1 dengan port lain.
res = await send('/', { Origin: 'http://127.0.0.1:8080' });
check(
    'GET / dari 127.0.0.1:8080',
    res.status === 200 && acao(res) === 'http://127.0.0.1:8080',
    `status=${res.status} ACAO=${acao(res)}`
);

// 4. GET dari origin hasil deploy yang terdaftar di CORS_ORIGIN.
res = await send('/', { Origin: 'https://pasar-buku-wilis.vercel.app' });
check(
    'GET / dari origin terdaftar',
    res.status === 200 && acao(res) === 'https://pasar-buku-wilis.vercel.app',
    `status=${res.status} ACAO=${acao(res)}`
);

// 5. Tanpa header Origin (curl / Postman / aplikasi mobile native).
res = await send('/', {});
check('GET / tanpa Origin', res.status === 200, `status=${res.status} ACAO=${acao(res)}`);

// 6. Origin asing.
res = await send('/', { Origin: 'https://situs-asing.example.com' });
if (mode === 'wildcard') {
    check(
        'origin asing diizinkan saat CORS_ORIGIN=*',
        res.status === 200 && acao(res) === 'https://situs-asing.example.com',
        `status=${res.status} ACAO=${acao(res)}`
    );
} else {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    check(
        'origin asing ditolak 403 + pesan jelas',
        res.status === 403 && acao(res) === null && /CORS_ORIGIN/.test(body?.message ?? ''),
        `status=${res.status} ACAO=${acao(res)}`
    );
}

server.close();

// Tutup pool MySQL supaya proses keluar bersih (tidak ada handle menggantung).
const { default: db } = await import('../src/config/db.js');
await db.end();

console.log(`\n${failures === 0 ? 'SEMUA PEMERIKSAAN LULUS' : `${failures} PEMERIKSAAN GAGAL`}\n`);
process.exitCode = failures === 0 ? 0 : 1;

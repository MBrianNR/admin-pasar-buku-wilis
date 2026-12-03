/**
 * Diagnosa koneksi ke backend Express: buka halaman ini di browser (atau curl)
 * untuk tahu apa yang salah tanpa menebak-nebak.
 *
 *   GET /api/system/backend-status
 *
 * Contoh jawaban saat normal:
 *   { "success": true, "data": { "reachable": true, "origin": "https://api.example.com", ... } }
 */

import { NextResponse } from 'next/server';
import { peekBackendOrigin, runsOnVercel } from '@/lib/server/backendOrigin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PROBE_TIMEOUT_MS = 8_000;

async function probeBackend(origin: string): Promise<{ reachable: boolean; status: number | null; message: string }> {
    try {
        const response = await fetch(origin, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        });
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        return {
            reachable: response.ok,
            status: response.status,
            message: body?.message || `Backend menjawab dengan status ${response.status}.`,
        };
    } catch (error) {
        return {
            reachable: false,
            status: null,
            message: error instanceof Error ? error.message : 'Tidak dapat menjangkau backend.',
        };
    }
}

export async function GET() {
    const { origin, source, problem } = peekBackendOrigin();

    if (problem) {
        return NextResponse.json(
            {
                success: false,
                message: problem,
                data: {
                    origin,
                    source,
                    onVercel: runsOnVercel(),
                    reachable: false,
                    fix: 'Vercel -> Project -> Settings -> Environment Variables -> tambah BACKEND_URL (URL publik backend Express), lalu Redeploy.',
                },
            },
            { status: 503 },
        );
    }

    const probe = await probeBackend(origin);

    return NextResponse.json(
        {
            success: probe.reachable,
            message: probe.reachable
                ? `Backend di ${origin} dapat dijangkau.`
                : `Backend di ${origin} tidak dapat dijangkau: ${probe.message}`,
            data: {
                origin,
                source,
                onVercel: runsOnVercel(),
                reachable: probe.reachable,
                backendStatus: probe.status,
                backendMessage: probe.message,
                proxyEndpoint: '/api/*',
            },
        },
        { status: probe.reachable ? 200 : 502 },
    );
}

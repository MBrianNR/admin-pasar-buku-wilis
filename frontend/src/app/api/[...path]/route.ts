/**
 * Proxy semua endpoint backend Express: `/api/*` di aplikasi Next.js.
 *
 * Browser memanggil `/api/auth/login`, `/api/kios`, dst. di origin sendiri, lalu
 * route ini meneruskannya ke backend (`BACKEND_URL`). Efeknya:
 * - tidak ada lagi CORS preflight maupun 403 karena origin belum terdaftar;
 * - frontend https boleh memanggil backend http (tidak diblokir mixed content);
 * - salah isi NEXT_PUBLIC_API_URL tidak lagi membuat request nyasar ke rute
 *   Next.js yang tidak ada.
 *
 * Rute statis lain di folder yang sama (`/api/upload`, `/api/upload/delete`,
 * `/api/system/...`) tetap diutamakan Next.js sehingga tidak ikut diteruskan.
 */

import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/server/proxyToBackend';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, context: RouteContext): Promise<Response> {
    const { path } = await context.params;
    return proxyToBackend(request, path);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const HEAD = handle;
export const OPTIONS = handle;

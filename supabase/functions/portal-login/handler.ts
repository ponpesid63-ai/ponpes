import { HttpError, corsHeaders, errorResponse, jsonResponse, logEvent, newRequestId } from '../_shared/http.ts';
import type { StudentCredentials } from '../_shared/firebase-auth.ts';

export interface PortalLoginDeps {
  readStudent(nis: string): Promise<StudentCredentials | null>;
  mintToken(nis: string): Promise<string>;
  allowedOrigins: readonly string[];
  now?: () => number;
}

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_WINDOW_MS = 15 * 60_000;

const NIS_PATTERN = /^[A-Za-z0-9._-]{1,30}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INVALID = 'NIS atau tanggal lahir tidak cocok.';

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

export function createPortalLoginHandler(deps: PortalLoginDeps): (req: Request) => Promise<Response> {
  const now = deps.now ?? Date.now;
  const failures = new Map<string, { count: number; resetAt: number }>();

  const locked = (key: string) => {
    const entry = failures.get(key);
    if (!entry || entry.resetAt <= now()) return false;
    return entry.count >= MAX_FAILED_ATTEMPTS;
  };
  const fail = (key: string) => {
    const entry = failures.get(key);
    if (!entry || entry.resetAt <= now()) failures.set(key, { count: 1, resetAt: now() + LOCK_WINDOW_MS });
    else entry.count += 1;
    if (failures.size > 5000) failures.delete(failures.keys().next().value as string);
  };

  return async (req) => {
    const requestId = newRequestId();
    const cors = corsHeaders(req, deps.allowedOrigins, 'POST, OPTIONS');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      if (req.method !== 'POST') throw new HttpError(405, 'Metode tidak diizinkan.', 'method_not_allowed');
      const body = (await req.json().catch(() => null)) as { nis?: unknown; birthDate?: unknown } | null;
      const nis = typeof body?.nis === 'string' ? body.nis.trim() : '';
      const birthDate = typeof body?.birthDate === 'string' ? body.birthDate.trim() : '';
      if (!NIS_PATTERN.test(nis) || !DATE_PATTERN.test(birthDate)) throw new HttpError(400, 'Isi NIS dan tanggal lahir dengan benar.', 'invalid_input');

      const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'unknown';
      const keys = [`ip:${ip}`, `nis:${nis}`];
      if (keys.some(locked)) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 'rate_limited');

      const student = await deps.readStudent(nis);
      // Pesan sama untuk NIS tidak ada, tanggal lahir salah, dan siswa nonaktif, supaya NIS tidak bisa ditebak.
      if (!student || !student.active || !sameText(student.birthDate, birthDate)) {
        keys.forEach(fail);
        logEvent('warn', 'portal_login_failed', { request_id: requestId });
        throw new HttpError(401, INVALID, 'invalid_credentials');
      }

      failures.delete(`nis:${nis}`);
      return jsonResponse({ token: await deps.mintToken(nis) }, 200, cors);
    } catch (error) {
      return errorResponse(error, cors, requestId, 'portal_login_error');
    }
  };
}

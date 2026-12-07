import { bearerToken } from '../_shared/auth.ts';
import { HttpError, corsHeaders, errorResponse, newRequestId } from '../_shared/http.ts';
import { contentDisposition, isUuid } from '../_shared/media-rules.ts';
import type { MediaRepo, MediaRow } from '../_shared/media-service.ts';

export interface MediaFileDeps {
  repo: Pick<MediaRepo, 'find'>;
  download(driveFileId: string, range: string | null): Promise<Response>;
  isAdminToken(jwt: string): Promise<boolean>;
  allowedOrigins: readonly string[];
  cacheTtlMs?: number;
}

const DEFAULT_CACHE_TTL_MS = 5 * 60_000;
const cacheControl = (row: MediaRow) =>
  row.visibility !== 'public'
    ? 'private, no-store'
    : row.mime_type.startsWith('image/')
      ? 'public, max-age=31536000, s-maxage=31536000, immutable'
      : 'public, max-age=3600, s-maxage=300';

const PASS_THROUGH_HEADERS = ['Content-Range', 'Content-Length', 'Accept-Ranges'];

export function createMediaFileHandler(deps: MediaFileDeps): (req: Request) => Promise<Response> {
  const metadataCache = new Map<string, { row: MediaRow | null; expiresAt: number }>();
  const ttl = deps.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;

  async function lookup(id: string): Promise<MediaRow | null> {
    const hit = metadataCache.get(id);
    if (hit && hit.expiresAt > Date.now()) return hit.row;
    const row = await deps.repo.find(id);
    metadataCache.set(id, { row, expiresAt: Date.now() + ttl });
    if (metadataCache.size > 500) metadataCache.delete(metadataCache.keys().next().value as string);
    return row;
  }

  return async (req) => {
    const requestId = newRequestId();
    const cors = { ...corsHeaders(req, deps.allowedOrigins, 'GET, HEAD, OPTIONS'), 'Cross-Origin-Resource-Policy': 'cross-origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Metode tidak diizinkan.', 'method_not_allowed');
      const url = new URL(req.url);
      const id = url.searchParams.get('id') ?? url.pathname.split('/').filter(Boolean).pop() ?? '';
      if (!isUuid(id)) throw new HttpError(404, 'Media tidak ditemukan.', 'not_found');

      const row = await lookup(id);
      if (!row || row.trashed_at) throw new HttpError(404, 'Media tidak ditemukan.', 'not_found');

      const isPublic = row.visibility === 'public';
      if (!isPublic) {
        const token = bearerToken(req);
        if (!token || !(await deps.isAdminToken(token))) throw new HttpError(404, 'Media tidak ditemukan.', 'not_found');
      }

      const etag = `"${row.sha256}"`;
      const headers: Record<string, string> = {
        ...cors,
        'Content-Type': row.mime_type,
        'Content-Disposition': contentDisposition(row.mime_type, row.original_name),
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        ETag: etag,
        'Cache-Control': cacheControl(row),
      };

      if (isPublic && req.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers });
      if (req.method === 'HEAD') return new Response(null, { status: 200, headers: { ...headers, 'Content-Length': String(row.size_bytes) } });

      const upstream = await deps.download(row.drive_file_id, req.headers.get('Range'));
      for (const name of PASS_THROUGH_HEADERS) {
        const value = upstream.headers.get(name);
        if (value) headers[name] = value;
      }
      return new Response(upstream.body, { status: upstream.status === 206 ? 206 : 200, headers });
    } catch (error) {
      return errorResponse(error, cors, requestId, 'media_file_error');
    }
  };
}

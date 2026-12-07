import type { AdminIdentity } from '../_shared/auth.ts';
import type { FolderResolver } from '../_shared/drive-folders.ts';
import { HttpError, corsHeaders, errorResponse, jsonResponse, logEvent, newRequestId } from '../_shared/http.ts';
import { KIND_RULES, MULTIPART_OVERHEAD_BYTES } from '../_shared/media-rules.ts';
import type { MediaRow, MediaService } from '../_shared/media-service.ts';

export interface MediaApiDeps {
  service: MediaService;
  folders: FolderResolver;
  authorize(req: Request): Promise<AdminIdentity>;
  allowedOrigins: readonly string[];
  mediaBaseUrl: string;
}

const MAX_REQUEST_BYTES = Math.max(...Object.values(KIND_RULES).map((rule) => rule.maxBytes)) + MULTIPART_OVERHEAD_BYTES;

export function toClientRow(row: MediaRow, mediaBaseUrl: string) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    subject: row.subject,
    grade: row.grade,
    school_year: row.school_year,
    original_name: row.original_name,
    mime_type: row.mime_type,
    size_bytes: row.size_bytes,
    visibility: row.visibility,
    created_at: row.created_at,
    path: `drive:${row.id}`,
    url: `${mediaBaseUrl}/${row.id}`,
  };
}

export function createMediaApiHandler(deps: MediaApiDeps): (req: Request) => Promise<Response> {
  const methods = 'POST, OPTIONS';

  return async (req) => {
    const requestId = newRequestId();
    const cors = corsHeaders(req, deps.allowedOrigins, methods);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      if (req.method !== 'POST') throw new HttpError(405, 'Metode tidak diizinkan.', 'method_not_allowed');
      const identity = await deps.authorize(req);
      const declaredLength = Number(req.headers.get('Content-Length') ?? 0);
      if (declaredLength > MAX_REQUEST_BYTES) throw new HttpError(413, 'Ukuran permintaan terlalu besar.', 'too_large');

      const contentType = req.headers.get('Content-Type') ?? '';
      if (contentType.startsWith('multipart/form-data')) {
        const form = await req.formData();
        const row = await deps.service.upload(form, identity.userId);
        logEvent('info', 'media_uploaded', { request_id: requestId, kind: row.kind, size_bytes: row.size_bytes });
        return jsonResponse({ media: toClientRow(row, deps.mediaBaseUrl) }, 201, cors);
      }

      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body || typeof body !== 'object') throw new HttpError(400, 'Permintaan tidak valid.', 'invalid_body');
      const action = String(body.action ?? '');

      if (action === 'list') {
        const { rows, total } = await deps.service.list(body);
        return jsonResponse({ rows: rows.map((row) => toClientRow(row, deps.mediaBaseUrl)), total }, 200, cors);
      }
      if (action === 'update') {
        const row = await deps.service.update(String(body.id ?? ''), body);
        return jsonResponse({ media: toClientRow(row, deps.mediaBaseUrl) }, 200, cors);
      }
      if (action === 'delete') {
        const ids = Array.isArray(body.ids) ? body.ids.slice(0, 50) : [body.id];
        for (const id of ids) await deps.service.remove(String(id ?? ''));
        return jsonResponse({ success: true }, 200, cors);
      }
      if (action === 'ensure-structure') {
        const paths = await deps.folders.ensureStructure();
        return jsonResponse({ folders: paths }, 200, cors);
      }
      throw new HttpError(400, 'Aksi tidak dikenal.', 'unknown_action');
    } catch (error) {
      return errorResponse(error, cors, requestId, 'media_api_error');
    }
  };
}

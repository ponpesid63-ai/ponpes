import type { AdminDirectory } from './auth.ts';
import type { FolderStore } from './drive-folders.ts';
import { driveLock, withLock, type RpcClient, type RpcResult } from './locks.ts';
import type { MediaListQuery, MediaPatch, MediaRepo, MediaRow, NewMediaRow } from './media-service.ts';
import { escapeLike } from './media-rules.ts';

export interface RestConfig {
  url: string;
  serviceKey: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

export class RestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code = '') {
    super(`Supabase REST ${status}`);
    this.name = 'RestError';
    this.status = status;
    this.code = code;
  }
}

async function errorCode(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    return typeof body.message === 'string' && /^[a-z_]{3,40}$/.test(body.message) ? body.message : '';
  } catch {
    return '';
  }
}

export function createRest({ url, serviceKey }: RestConfig, fetchImpl: typeof fetch = fetch) {
  const baseHeaders = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };

  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    const response = await fetchImpl(`${url}${path}`, {
      ...init,
      headers: { ...baseHeaders, ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new RestError(response.status, await errorCode(response));
    return response;
  }

  const rpc: RpcClient['rpc'] = async (fn, args): Promise<RpcResult> => {
    try {
      const response = await call(`/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
      });
      return { data: await response.json(), error: null };
    } catch (error) {
      const code = error instanceof RestError ? error.code : '';
      return { data: null, error: { message: code || (error instanceof Error ? error.message : 'rpc failed') } };
    }
  };

  return { call, rpc };
}

export type Rest = ReturnType<typeof createRest>;

// Admin memakai tabel admin_profiles yang sudah ada (sama seperti fungsi is_admin() di supabase/security.sql).
export function createAdminDirectory(rest: Rest, config: RestConfig): AdminDirectory {
  return {
    async userFromToken(jwt) {
      const response = await fetch(`${config.url}/auth/v1/user`, {
        headers: { apikey: config.serviceKey, Authorization: `Bearer ${jwt}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return null;
      const user = (await response.json()) as { id?: string };
      return user.id ? { id: user.id } : null;
    },
    async isAdmin(userId) {
      const response = await rest.call(`/rest/v1/admin_profiles?select=id&id=eq.${encodeURIComponent(userId)}&limit=1`);
      const rows = (await response.json()) as { id: string }[];
      return rows.length > 0;
    },
  };
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function createMediaRepo(rest: Rest): MediaRepo {
  const table = '/rest/v1/media_files';

  return {
    async find(id) {
      const response = await rest.call(`${table}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`);
      return ((await response.json()) as MediaRow[])[0] ?? null;
    },
    async insert(row: NewMediaRow) {
      const response = await rest.call(table, {
        method: 'POST',
        headers: { ...JSON_HEADERS, Prefer: 'return=representation' },
        body: JSON.stringify(row),
      });
      return ((await response.json()) as MediaRow[])[0] as MediaRow;
    },
    async list(query: MediaListQuery) {
      const params = new URLSearchParams({
        select: '*',
        kind: `eq.${query.kind}`,
        trashed_at: 'is.null',
        order: 'created_at.desc',
        limit: String(query.pageSize),
        offset: String(query.page * query.pageSize),
      });
      if (query.subject) params.set('subject', `eq.${query.subject}`);
      if (query.grade) params.set('grade', `eq.${query.grade}`);
      const term = query.search.replace(/[^\p{L}\p{N} _-]/gu, ' ').trim();
      if (term) {
        const pattern = `*${escapeLike(term)}*`;
        params.set('or', `(title.ilike.${pattern},original_name.ilike.${pattern},subject.ilike.${pattern})`);
      }
      const response = await rest.call(`${table}?${params}`, { headers: { Prefer: 'count=exact' } });
      const range = response.headers.get('Content-Range') ?? '';
      const total = Number(range.split('/')[1]);
      const rows = (await response.json()) as MediaRow[];
      return { rows, total: Number.isFinite(total) ? total : rows.length };
    },
    async update(id, patch: MediaPatch) {
      const response = await rest.call(`${table}?id=eq.${encodeURIComponent(id)}&trashed_at=is.null`, {
        method: 'PATCH',
        headers: { ...JSON_HEADERS, Prefer: 'return=representation' },
        body: JSON.stringify(patch),
      });
      return ((await response.json()) as MediaRow[])[0] ?? null;
    },
    async markTrashed(id) {
      await rest.call(`${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify({ trashed_at: new Date().toISOString() }),
      });
    },
  };
}

export function createFolderStore(rest: Rest): FolderStore {
  const table = '/rest/v1/drive_folders';
  return {
    async get(path) {
      const response = await rest.call(`${table}?select=drive_folder_id&path=eq.${encodeURIComponent(path)}&limit=1`);
      return ((await response.json()) as { drive_folder_id: string }[])[0]?.drive_folder_id ?? null;
    },
    async save(path, folderId) {
      await rest.call(`${table}?on_conflict=path`, {
        method: 'POST',
        headers: { ...JSON_HEADERS, Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify({ path, drive_folder_id: folderId }),
      });
    },
    withLock(path, work) {
      return withLock(rest, driveLock(`folder:${path}`, crypto.randomUUID(), 60, 'Folder Drive sedang disiapkan. Coba lagi sebentar.'), work);
    },
  };
}

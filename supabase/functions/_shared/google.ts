import { HttpError, logEvent } from './http.ts';

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

interface RequestOptions {
  timeoutMs?: number;
  retries?: number;
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const TOKEN_REFRESH_MARGIN_MS = 60_000;
const FOLDER_MIME = 'application/vnd.google-apps.folder';

export interface DriveFile {
  id: string;
  name?: string;
  size?: string;
  md5Checksum?: string;
  createdTime?: string;
}

export interface DriveFolderEntry {
  id: string;
  name: string;
  size_bytes: number;
  created_at: string;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const escapeQuery = (value: string) => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

export function createGoogleDrive(
  readCredentials: () => GoogleCredentials,
  fetchImpl: typeof fetch = fetch,
  wait: (ms: number) => Promise<void> = sleep,
) {
  let cached: { token: string; expiresAt: number } | null = null;
  let refreshing: Promise<string> | null = null;

  async function requestToken(): Promise<string> {
    const credentials = readCredentials();
    let response: Response;
    try {
      response = await fetchImpl(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: credentials.clientId,
          client_secret: credentials.clientSecret,
          refresh_token: credentials.refreshToken,
          grant_type: 'refresh_token',
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new HttpError(502, 'Layanan Google tidak dapat dihubungi. Coba lagi sebentar.', 'google_unreachable');
    }
    const data = (await response.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
    if (!response.ok || !data.access_token) {
      logEvent('error', 'google_oauth_failed', { status: response.status, google_error: data.error ?? 'unknown' });
      if (data.error === 'invalid_grant') {
        throw new HttpError(
          502,
          'Izin akses Google sudah kedaluwarsa atau dicabut. Administrator perlu membuat ulang GOOGLE_REFRESH_TOKEN.',
          'google_token_revoked',
        );
      }
      throw new HttpError(502, 'Autentikasi Google gagal. Hubungi administrator.', 'google_auth');
    }
    cached = { token: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
    return data.access_token;
  }

  async function accessToken(forceRefresh = false): Promise<string> {
    if (!forceRefresh && cached && cached.expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()) return cached.token;
    refreshing ??= requestToken().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request(url: string, init: RequestInit = {}, options: RequestOptions = {}): Promise<Response> {
    const method = (init.method ?? 'GET').toUpperCase();
    const timeoutMs = options.timeoutMs ?? 15_000;
    const retries = options.retries ?? (method === 'POST' ? 0 : 2);
    let lastStatus = 0;
    let reauthenticated = false;
    let attempt = 0;

    while (attempt <= retries) {
      if (attempt > 0) await wait(300 * 2 ** (attempt - 1) + Math.floor(Math.random() * 100));
      let response: Response;
      try {
        const token = await accessToken();
        response = await fetchImpl(url, {
          ...init,
          headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        if (error instanceof HttpError) throw error;
        lastStatus = 0;
        attempt += 1;
        continue;
      }
      if (response.ok) return response;
      lastStatus = response.status;
      if (response.status === 401 && !reauthenticated) {
        reauthenticated = true;
        await accessToken(true);
        continue;
      }
      if (!RETRYABLE_STATUS.has(response.status)) break;
      attempt += 1;
    }

    if (lastStatus === 404) throw new HttpError(404, 'File tidak ditemukan di Google Drive.', 'drive_not_found');
    logEvent('error', 'drive_request_failed', { method, status: lastStatus });
    throw new HttpError(502, 'Google Drive sedang tidak dapat dihubungi. Coba lagi sebentar.', 'drive_unavailable');
  }

  async function readJson<T>(fileId: string): Promise<T> {
    const response = await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`);
    return (await response.json()) as T;
  }

  async function writeJson(fileId: string, data: unknown): Promise<void> {
    await request(
      `${DRIVE_UPLOAD_API}/files/${encodeURIComponent(fileId)}?uploadType=media&supportsAllDrives=true`,
      { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) },
      { timeoutMs: 20_000 },
    );
  }

  async function createJsonFile(name: string, parentId: string, data: unknown): Promise<string> {
    const created = await request(`${DRIVE_API}/files?fields=id&supportsAllDrives=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'application/json', parents: [parentId] }),
    });
    const { id } = (await created.json()) as DriveFile;
    try {
      await writeJson(id, data);
    } catch (error) {
      await trash(id).catch(() => undefined);
      throw error;
    }
    return id;
  }

  async function findFolder(parentId: string, name: string): Promise<string | null> {
    const q = `name='${escapeQuery(name)}' and '${escapeQuery(parentId)}' in parents and mimeType='${FOLDER_MIME}' and trashed=false`;
    const response = await request(
      `${DRIVE_API}/files?${new URLSearchParams({
        q,
        fields: 'files(id)',
        orderBy: 'createdTime',
        pageSize: '1',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      })}`,
    );
    const { files } = (await response.json()) as { files?: DriveFile[] };
    return files?.[0]?.id ?? null;
  }

  async function findRootFolder(name: string): Promise<string | null> {
    const q = `name='${escapeQuery(name)}' and 'root' in parents and mimeType='${FOLDER_MIME}' and trashed=false`;
    const response = await request(
      `${DRIVE_API}/files?${new URLSearchParams({ q, fields: 'files(id)', orderBy: 'createdTime', pageSize: '1' })}`,
    );
    const { files } = (await response.json()) as { files?: DriveFile[] };
    return files?.[0]?.id ?? null;
  }

  async function createFolder(parentId: string | null, name: string): Promise<string> {
    const response = await request(`${DRIVE_API}/files?fields=id&supportsAllDrives=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER_MIME, ...(parentId ? { parents: [parentId] } : {}) }),
    });
    return ((await response.json()) as DriveFile).id;
  }

  async function uploadFile(input: {
    name: string;
    parentId: string;
    mimeType: string;
    bytes: Uint8Array;
    appProperties: Record<string, string>;
  }): Promise<DriveFile> {
    const boundary = `drive-${crypto.randomUUID()}`;
    const metadata = JSON.stringify({
      name: input.name,
      parents: [input.parentId],
      mimeType: input.mimeType,
      appProperties: input.appProperties,
    });
    const encoder = new TextEncoder();
    const head = encoder.encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`,
    );
    const tail = encoder.encode(`\r\n--${boundary}--`);
    const body = new Uint8Array(head.length + input.bytes.length + tail.length);
    body.set(head, 0);
    body.set(input.bytes, head.length);
    body.set(tail, head.length + input.bytes.length);

    const response = await request(
      `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,size,md5Checksum&supportsAllDrives=true`,
      { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body },
      { timeoutMs: 60_000 },
    );
    return (await response.json()) as DriveFile;
  }

  async function listFolder(parentId: string): Promise<DriveFolderEntry[]> {
    const q = `'${escapeQuery(parentId)}' in parents and trashed=false and mimeType!='${FOLDER_MIME}'`;
    const response = await request(
      `${DRIVE_API}/files?${new URLSearchParams({
        q,
        fields: 'files(id,name,size,createdTime)',
        orderBy: 'createdTime desc',
        pageSize: '100',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      })}`,
    );
    const { files } = (await response.json()) as { files?: DriveFile[] };
    return (files ?? []).map((file) => ({
      id: file.id,
      name: file.name ?? '',
      size_bytes: Number(file.size ?? 0),
      created_at: file.createdTime ?? '',
    }));
  }

  async function trash(fileId: string): Promise<void> {
    await request(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
  }

  async function move(fileId: string, newParentId: string, oldParentId: string): Promise<void> {
    await request(
      `${DRIVE_API}/files/${encodeURIComponent(fileId)}?${new URLSearchParams({
        addParents: newParentId,
        removeParents: oldParentId,
        supportsAllDrives: 'true',
      })}`,
      { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' },
    );
  }

  async function download(fileId: string, range?: string | null): Promise<Response> {
    return request(
      `${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
      { headers: range ? { Range: range } : {} },
      { timeoutMs: 30_000 },
    );
  }

  return {
    readJson,
    writeJson,
    createJsonFile,
    findFolder,
    findRootFolder,
    createFolder,
    uploadFile,
    listFolder,
    trash,
    move,
    download,
  };
}

export type GoogleDrive = ReturnType<typeof createGoogleDrive>;

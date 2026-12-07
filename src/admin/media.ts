import { FunctionError, errorFromResponse, functionHeaders, functionUrl, invokeFunction } from '@/lib/api/functions';

// Klien untuk fungsi Edge "media-api" / "media-file": menyimpan modul ajar di Google Drive.
// Menangani kind 'document' (modul ajar). Fitur lain (artikel, galeri, dll.) tidak disentuh
// dan tetap memakai jalur penyimpanan lama (lihat admin/storage.ts).
export type MediaKind = 'document';
export type MediaVisibility = 'public' | 'private';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  title: string | null;
  description: string | null;
  subject: string | null;
  grade: string | null;
  school_year: string | null;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  visibility: MediaVisibility;
  created_at: string;
  path: string;
  url: string;
}

export const DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt'] as const;
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
export const DOCUMENT_GRADES = ['7', '8', '9', 'Umum'] as const;

const UPLOAD_TIMEOUT_MS = 120_000;
const MEDIA_API = 'media-api';

export function validateDocumentFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!(DOCUMENT_EXTENSIONS as readonly string[]).includes(extension)) {
    return `Format file harus ${DOCUMENT_EXTENSIONS.map((item) => item.toUpperCase()).join(', ')}.`;
  }
  if (file.size === 0) return 'File kosong.';
  if (file.size > MAX_DOCUMENT_BYTES) return 'Ukuran file maksimal 20 MB.';
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export interface UploadOptions {
  kind: MediaKind;
  file: File;
  id?: string;
  fields?: Record<string, string>;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

function sendForm<T>(
  fn: string,
  key: string,
  form: FormData,
  headers: Record<string, string>,
  options: Pick<UploadOptions, 'onProgress' | 'signal'>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', functionUrl(fn));
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.timeout = UPLOAD_TIMEOUT_MS;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(event.loaded / event.total);
    };
    request.onerror = () => reject(new FunctionError('Koneksi terputus saat mengunggah. Coba lagi.', 0, 'network'));
    request.ontimeout = () => reject(new FunctionError('Unggahan terlalu lama. Periksa koneksi lalu coba lagi.', 0, 'network'));
    request.onabort = () => reject(new FunctionError('Unggahan dibatalkan.', 0, 'aborted'));
    request.onload = () => {
      let payload: unknown = null;
      try {
        payload = JSON.parse(request.responseText);
      } catch {
        payload = null;
      }
      if (request.status >= 200 && request.status < 300 && payload && typeof payload === 'object' && key in payload) {
        resolve((payload as Record<string, T>)[key] as T);
      } else {
        reject(errorFromResponse(request.status, payload));
      }
    };
    options.signal?.addEventListener('abort', () => request.abort(), { once: true });
    request.send(form);
  });
}

export async function uploadMedia({ kind, file, id, fields = {}, onProgress, signal }: UploadOptions): Promise<MediaItem> {
  const form = new FormData();
  form.set('kind', kind);
  form.set('id', id ?? crypto.randomUUID());
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  form.set('file', file);
  return sendForm<MediaItem>(MEDIA_API, 'media', form, await functionHeaders(), { onProgress, signal });
}

export interface MediaListFilter {
  search: string;
  subject: string;
  grade: string;
}

export const listMedia = (kind: MediaKind, filter: MediaListFilter, page: number) =>
  invokeFunction<{ rows: MediaItem[]; total: number }>(MEDIA_API, { action: 'list', kind, ...filter, page, page_size: 20 });

export const updateMedia = async (id: string, values: Record<string, string>): Promise<MediaItem> =>
  (await invokeFunction<{ media: MediaItem }>(MEDIA_API, { action: 'update', id, ...values })).media;

export async function deleteMedia(ids: string[]): Promise<void> {
  await invokeFunction(MEDIA_API, { action: 'delete', ids });
}

export async function downloadMedia(item: MediaItem): Promise<void> {
  let response: Response;
  try {
    response = await fetch(item.url, { headers: await functionHeaders(), signal: AbortSignal.timeout(60_000) });
  } catch {
    throw new FunctionError('Gagal mengunduh file. Periksa koneksi lalu coba lagi.', 0, 'network');
  }
  if (!response.ok) throw errorFromResponse(response.status, await response.json().catch(() => null));
  const blobUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = item.original_name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
}

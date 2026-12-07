import { HttpError } from './http.ts';
import {
  type MediaKind,
  type MediaVisibility,
  KIND_RULES,
  folderPathFor,
  isMediaKind,
  isUuid,
  sanitizeOriginalName,
  validateUpload,
} from './media-rules.ts';
import type { FolderResolver } from './drive-folders.ts';

export interface MediaRow {
  id: string;
  drive_file_id: string;
  kind: MediaKind;
  folder_path: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  visibility: MediaVisibility;
  title: string | null;
  description: string | null;
  subject: string | null;
  grade: string | null;
  school_year: string | null;
  uploaded_by: string | null;
  created_at: string;
  trashed_at: string | null;
}

export type NewMediaRow = Omit<MediaRow, 'created_at' | 'trashed_at'>;

export interface MediaListQuery {
  kind: MediaKind;
  search: string;
  subject: string;
  grade: string;
  page: number;
  pageSize: number;
}

export type MediaPatch = Partial<Pick<MediaRow, 'title' | 'description' | 'subject' | 'grade' | 'school_year' | 'visibility' | 'folder_path'>>;

export interface MediaRepo {
  find(id: string): Promise<MediaRow | null>;
  insert(row: NewMediaRow): Promise<MediaRow>;
  list(query: MediaListQuery): Promise<{ rows: MediaRow[]; total: number }>;
  update(id: string, patch: MediaPatch): Promise<MediaRow | null>;
  markTrashed(id: string): Promise<void>;
}

export interface MediaDrive {
  uploadFile(input: {
    name: string;
    parentId: string;
    mimeType: string;
    bytes: Uint8Array;
    appProperties: Record<string, string>;
  }): Promise<{ id: string }>;
  trash(fileId: string): Promise<void>;
  move(fileId: string, newParentId: string, oldParentId: string): Promise<void>;
}

export interface MediaServiceDeps {
  repo: MediaRepo;
  drive: MediaDrive;
  folders: FolderResolver;
}

const TEXT_LIMITS = { title: 150, description: 500, subject: 80, grade: 20, school_year: 20 } as const;
const GRADES = ['', '7', '8', '9', 'Umum'];

function cleanText(raw: unknown, field: keyof typeof TEXT_LIMITS): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') throw new HttpError(400, `Field ${field} tidak valid.`, 'invalid_field');
  const value = raw.replace(/\s+/g, ' ').trim();
  if (value.length > TEXT_LIMITS[field]) throw new HttpError(400, `Field ${field} maksimal ${TEXT_LIMITS[field]} karakter.`, 'invalid_field');
  return value || null;
}

function cleanVisibility(raw: unknown, fallback: MediaVisibility): MediaVisibility {
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (raw === 'public' || raw === 'private') return raw;
  throw new HttpError(400, 'Visibilitas tidak valid.', 'invalid_field');
}

function cleanMetadata(source: Record<string, unknown>) {
  const grade = cleanText(source.grade, 'grade');
  if (grade !== null && !GRADES.includes(grade)) throw new HttpError(400, 'Kelas tidak valid.', 'invalid_field');
  return {
    title: cleanText(source.title, 'title'),
    description: cleanText(source.description, 'description'),
    subject: cleanText(source.subject, 'subject'),
    grade,
    school_year: cleanText(source.school_year, 'school_year'),
  };
}

export function createMediaService({ repo, drive, folders }: MediaServiceDeps) {
  async function upload(form: FormData, uploadedBy: string): Promise<MediaRow> {
    const kindRaw = form.get('kind');
    if (!isMediaKind(kindRaw)) throw new HttpError(400, 'Jenis media tidak valid.', 'invalid_kind');
    const kind = kindRaw;

    const file = form.get('file');
    if (!(file instanceof File)) throw new HttpError(400, 'File belum dipilih.', 'missing_file');

    const idRaw = form.get('id');
    const id = typeof idRaw === 'string' && idRaw ? idRaw : crypto.randomUUID();
    if (!isUuid(id)) throw new HttpError(400, 'ID unggahan tidak valid.', 'invalid_id');

    const existing = await repo.find(id);
    if (existing) {
      if (existing.uploaded_by !== uploadedBy || existing.kind !== kind || existing.trashed_at) {
        throw new HttpError(409, 'ID unggahan sudah dipakai.', 'id_conflict');
      }
      return existing;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateUpload({
      kind,
      filename: file.name,
      declaredMime: file.type,
      size: bytes.length,
      head: bytes.subarray(0, 16),
    });
    if (!check.ok) throw new HttpError(check.status, check.message, 'invalid_file');

    const metadata = cleanMetadata(Object.fromEntries(form.entries()));
    const visibility = cleanVisibility(form.get('visibility'), KIND_RULES[kind].visibility);
    if (!metadata.title) throw new HttpError(400, 'Judul wajib diisi.', 'invalid_field');

    const folderPath = folderPathFor(kind, { visibility });
    const folderId = await folders.ensureFolder(folderPath);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');

    const stored = await drive.uploadFile({
      name: `${id}.${check.extension}`,
      parentId: folderId,
      mimeType: check.mime,
      bytes,
      appProperties: { media_id: id, kind },
    });

    try {
      return await repo.insert({
        id,
        drive_file_id: stored.id,
        kind,
        folder_path: folderPath.join('/'),
        original_name: sanitizeOriginalName(file.name),
        mime_type: check.mime,
        size_bytes: bytes.length,
        sha256,
        visibility,
        ...metadata,
        uploaded_by: uploadedBy,
      });
    } catch (error) {
      await drive.trash(stored.id).catch(() => undefined);
      throw error;
    }
  }

  async function remove(id: string): Promise<void> {
    if (!isUuid(id)) throw new HttpError(400, 'ID media tidak valid.', 'invalid_id');
    const row = await repo.find(id);
    if (!row || row.trashed_at) return;
    try {
      await drive.trash(row.drive_file_id);
    } catch (error) {
      if (!(error instanceof HttpError && error.status === 404)) throw error;
    }
    await repo.markTrashed(id);
  }

  async function update(id: string, source: Record<string, unknown>): Promise<MediaRow> {
    if (!isUuid(id)) throw new HttpError(400, 'ID media tidak valid.', 'invalid_id');
    const row = await repo.find(id);
    if (!row || row.trashed_at) throw new HttpError(404, 'Media tidak ditemukan.', 'not_found');
    if (row.kind !== 'document') throw new HttpError(400, 'Hanya dokumen yang dapat diubah.', 'invalid_kind');
    const metadata = cleanMetadata(source);
    if (!metadata.title) throw new HttpError(400, 'Judul dokumen wajib diisi.', 'invalid_field');
    const visibility = cleanVisibility(source.visibility, row.visibility);
    let folderPath = row.folder_path;
    if (visibility !== row.visibility) {
      const from = await folders.ensureFolder(row.folder_path.split('/'));
      const target = folderPathFor('document', { visibility });
      const to = await folders.ensureFolder(target);
      await drive.move(row.drive_file_id, to, from);
      folderPath = target.join('/');
    }
    const updated = await repo.update(id, { ...metadata, visibility, folder_path: folderPath });
    if (!updated) throw new HttpError(404, 'Media tidak ditemukan.', 'not_found');
    return updated;
  }

  async function list(source: Record<string, unknown>) {
    const kind = isMediaKind(source.kind) ? source.kind : 'document';
    const pageSize = Math.min(50, Math.max(1, Number(source.page_size) || 20));
    const page = Math.max(0, Math.floor(Number(source.page) || 0));
    const text = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 80) : '');
    return repo.list({ kind, search: text(source.search), subject: text(source.subject), grade: text(source.grade), page, pageSize });
  }

  return { upload, remove, update, list };
}

export type MediaService = ReturnType<typeof createMediaService>;

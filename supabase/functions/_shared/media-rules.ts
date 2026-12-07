// Aturan media yang disimpan di Google Drive: modul ajar ('document'). Fitur lain (artikel, galeri, dll.) tidak disentuh.
export const MEDIA_KINDS = ['document'] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];
export type MediaVisibility = 'public' | 'private';

type Signature = 'pdf' | 'zip' | 'ole' | 'text';

interface FileType {
  mime: string;
  signature: Signature;
  canonicalExtension: string;
}

const FILE_TYPES: Record<string, FileType> = {
  pdf: { mime: 'application/pdf', signature: 'pdf', canonicalExtension: 'pdf' },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    signature: 'zip',
    canonicalExtension: 'docx',
  },
  pptx: {
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    signature: 'zip',
    canonicalExtension: 'pptx',
  },
  xlsx: {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    signature: 'zip',
    canonicalExtension: 'xlsx',
  },
  odt: { mime: 'application/vnd.oasis.opendocument.text', signature: 'zip', canonicalExtension: 'odt' },
  csv: { mime: 'text/csv', signature: 'text', canonicalExtension: 'csv' },
  json: { mime: 'application/json', signature: 'text', canonicalExtension: 'json' },
  doc: { mime: 'application/msword', signature: 'ole', canonicalExtension: 'doc' },
  ppt: { mime: 'application/vnd.ms-powerpoint', signature: 'ole', canonicalExtension: 'ppt' },
  xls: { mime: 'application/vnd.ms-excel', signature: 'ole', canonicalExtension: 'xls' },
};

const DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt'];

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
export const MULTIPART_OVERHEAD_BYTES = 256 * 1024;

interface KindRule {
  extensions: string[];
  maxBytes: number;
  visibility: MediaVisibility;
  folder: string[];
}

export const KIND_RULES: Record<MediaKind, KindRule> = {
  document: {
    extensions: DOCUMENT_EXTENSIONS,
    maxBytes: MAX_DOCUMENT_BYTES,
    visibility: 'private',
    folder: ['modul', 'admin'],
  },
};

export const STATIC_FOLDER_PATHS: string[][] = [
  ['modul'],
  ['modul', 'admin'],
  ['modul', 'publik'],
];

export const isMediaKind = (value: unknown): value is MediaKind =>
  typeof value === 'string' && (MEDIA_KINDS as readonly string[]).includes(value);

export interface FolderOptions {
  visibility?: MediaVisibility;
}

export function folderPathFor(kind: MediaKind, options: FolderOptions = {}): string[] {
  return ['modul', (options.visibility ?? KIND_RULES[kind].visibility) === 'public' ? 'publik' : 'admin'];
}

export const structurePaths = (): string[][] => STATIC_FOLDER_PATHS.map((path) => [...path]);

export function extensionOf(filename: string): string {
  const match = /\.([A-Za-z0-9]{1,5})$/.exec(filename.trim());
  return match?.[1]?.toLowerCase() ?? '';
}

export function sanitizeOriginalName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const visible = Array.from(base)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f && !'<>:"|?*'.includes(char);
    })
    .join('');
  return visible.replace(/\s+/g, ' ').trim().slice(0, 150) || 'file';
}

export function detectSignature(head: Uint8Array): Signature | null {
  const startsWith = (bytes: number[], offset = 0) => bytes.every((byte, index) => head[offset + index] === byte);
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';
  if (startsWith([0x50, 0x4b, 0x03, 0x04])) return 'zip';
  if (startsWith([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return 'ole';
  return null;
}

export interface UploadInput {
  kind: MediaKind;
  filename: string;
  declaredMime: string;
  size: number;
  head: Uint8Array;
}

export type UploadCheck =
  | { ok: true; extension: string; mime: string }
  | { ok: false; status: number; message: string };

const GENERIC_MIME_TYPES = ['', 'application/octet-stream'];

export function validateUpload({ kind, filename, declaredMime, size, head }: UploadInput): UploadCheck {
  const rule = KIND_RULES[kind];
  if (size <= 0) return { ok: false, status: 400, message: 'File kosong.' };
  if (size > rule.maxBytes) {
    return {
      ok: false,
      status: 413,
      message: `Ukuran file maksimal ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`,
    };
  }
  const extension = extensionOf(filename);
  const type = FILE_TYPES[extension];
  if (!type || !rule.extensions.includes(extension)) {
    return { ok: false, status: 415, message: `Format file tidak diizinkan. Gunakan: ${rule.extensions.join(', ')}.` };
  }
  if (!GENERIC_MIME_TYPES.includes(declaredMime) && declaredMime !== type.mime) {
    return { ok: false, status: 415, message: 'Jenis file tidak sesuai dengan ekstensinya.' };
  }
  // CSV/JSON tidak punya tanda khusus: pastikan bukan berkas biner yang menyamar.
  const matches = type.signature === 'text' ? detectSignature(head) === null && !head.includes(0) : detectSignature(head) === type.signature;
  if (!matches) {
    return { ok: false, status: 415, message: 'Isi file tidak sesuai dengan format yang dinyatakan.' };
  }
  return { ok: true, extension: type.canonicalExtension, mime: type.mime };
}

export function contentDisposition(mime: string, originalName: string): string {
  if (mime.startsWith('image/')) return 'inline';
  const safe = sanitizeOriginalName(originalName);
  const ascii = safe.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(safe)}`;
}

export const isUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`);
}

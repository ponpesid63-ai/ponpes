import { HttpError } from './http.ts';

// Cek admin memakai tabel admin_profiles yang sudah ada (lihat supabase/security.sql, fungsi is_admin()).
// Tidak menambah konsep role baru — siapa pun yang terdaftar di admin_profiles dianggap admin,
// sama seperti perilaku panel admin yang sudah ada.
export interface AdminDirectory {
  userFromToken(jwt: string): Promise<{ id: string } | null>;
  isAdmin(userId: string): Promise<boolean>;
}

export interface AdminIdentity {
  userId: string;
}

export function bearerToken(req: Request): string {
  return (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
}

export async function isAdminToken(jwt: string, directory: AdminDirectory): Promise<boolean> {
  const user = await directory.userFromToken(jwt);
  return user !== null && (await directory.isAdmin(user.id));
}

export async function requireAdmin(req: Request, directory: AdminDirectory): Promise<AdminIdentity> {
  const jwt = bearerToken(req);
  if (!jwt) throw new HttpError(401, 'Sesi login tidak ditemukan. Silakan masuk kembali.', 'unauthorized');
  const user = await directory.userFromToken(jwt);
  if (!user) throw new HttpError(401, 'Sesi login tidak valid. Silakan masuk kembali.', 'unauthorized');
  if (!(await directory.isAdmin(user.id))) throw new HttpError(403, 'Akun Anda tidak punya izin untuk tindakan ini.', 'forbidden');
  return { userId: user.id };
}

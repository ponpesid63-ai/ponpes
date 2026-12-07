import { isAdminToken } from '../_shared/auth.ts';
import { createGoogleDrive } from '../_shared/google.ts';
import { parseAllowedOrigins } from '../_shared/http.ts';
import { createAdminDirectory, createMediaRepo, createRest } from '../_shared/supabase-rest.ts';
import { createMediaFileHandler } from './handler.ts';

const env = (key: string) => {
  const value = Deno.env.get(key);
  if (!value) throw new Error(`Secret ${key} belum dikonfigurasi`);
  return value;
};

const supabase = { url: env('SUPABASE_URL'), serviceKey: env('SUPABASE_SERVICE_ROLE_KEY') };
const rest = createRest(supabase);
const directory = createAdminDirectory(rest, supabase);
const google = createGoogleDrive(() => ({
  clientId: env('GOOGLE_CLIENT_ID'),
  clientSecret: env('GOOGLE_CLIENT_SECRET'),
  refreshToken: env('GOOGLE_REFRESH_TOKEN'),
}));

Deno.serve(
  createMediaFileHandler({
    repo: createMediaRepo(rest),
    download: (driveFileId, range) => google.download(driveFileId, range),
    isAdminToken: (jwt) => isAdminToken(jwt, directory),
    allowedOrigins: parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS')),
  }),
);

import { requireAdmin } from '../_shared/auth.ts';
import { createFolderResolver } from '../_shared/drive-folders.ts';
import { createGoogleDrive } from '../_shared/google.ts';
import { parseAllowedOrigins } from '../_shared/http.ts';
import { createMediaService } from '../_shared/media-service.ts';
import { createAdminDirectory, createFolderStore, createMediaRepo, createRest } from '../_shared/supabase-rest.ts';
import { createMediaApiHandler } from './handler.ts';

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
const folders = createFolderResolver(google, createFolderStore(rest), Deno.env.get('GOOGLE_DRIVE_ROOT_FOLDER_ID'));
const service = createMediaService({ repo: createMediaRepo(rest), drive: google, folders });

Deno.serve(
  createMediaApiHandler({
    service,
    folders,
    authorize: (req) => requireAdmin(req, directory),
    allowedOrigins: parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS')),
    mediaBaseUrl: `${supabase.url}/functions/v1/media-file`,
  }),
);

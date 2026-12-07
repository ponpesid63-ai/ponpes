import { mintCustomToken, readStudentCredentials, type FirebaseAccount } from '../_shared/firebase-auth.ts';
import { parseAllowedOrigins } from '../_shared/http.ts';
import { createPortalLoginHandler } from './handler.ts';

const env = (key: string) => {
  const value = Deno.env.get(key);
  if (!value) throw new Error(`Secret ${key} belum dikonfigurasi`);
  return value;
};

const account = (): FirebaseAccount => ({
  projectId: env('FIREBASE_PROJECT_ID'),
  clientEmail: env('FIREBASE_CLIENT_EMAIL'),
  privateKey: env('FIREBASE_PRIVATE_KEY'),
  databaseId: Deno.env.get('FIREBASE_DATABASE_ID') ?? 'default',
});

Deno.serve(
  createPortalLoginHandler({
    readStudent: (nis) => readStudentCredentials(account(), nis),
    mintToken: (nis) => mintCustomToken(account(), nis),
    allowedOrigins: parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS')),
  }),
);

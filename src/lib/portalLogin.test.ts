import { createVerify, generateKeyPairSync } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { mintCustomToken } from '../../supabase/functions/_shared/firebase-auth.ts';
import { MAX_FAILED_ATTEMPTS, createPortalLoginHandler } from '../../supabase/functions/portal-login/handler.ts';

const call = (handler: (req: Request) => Promise<Response>, body: unknown, ip = '1.1.1.1') =>
  handler(
    new Request('https://x.test/portal-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    }),
  );

const make = () => {
  const readStudent = vi.fn(async (nis: string) =>
    nis === '1001' ? { birthDate: '2012-05-17', active: true } : nis === '1002' ? { birthDate: '2008-01-01', active: false } : null,
  );
  const mintToken = vi.fn(async (nis: string) => `token-${nis}`);
  return { readStudent, mintToken, handler: createPortalLoginHandler({ readStudent, mintToken, allowedOrigins: [] }) };
};

describe('portal-login', () => {
  it('menerbitkan token bila NIS dan tanggal lahir cocok', async () => {
    const { handler } = make();
    const response = await call(handler, { nis: '1001', birthDate: '2012-05-17' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ token: 'token-1001' });
  });

  it('pesan gagal sama untuk NIS tidak ada, tanggal salah, dan siswa nonaktif', async () => {
    const { handler } = make();
    const messages = await Promise.all(
      [
        { nis: '9999', birthDate: '2012-05-17' },
        { nis: '1001', birthDate: '2012-05-18' },
        { nis: '1002', birthDate: '2008-01-01' },
      ].map(async (body, index) => (await call(handler, body, `2.2.2.${index}`)).json()),
    );
    expect(new Set(messages.map((item: { error: string }) => item.error)).size).toBe(1);
  });

  it('mengunci setelah terlalu banyak percobaan salah, walau tanggal kemudian benar', async () => {
    const { handler, mintToken } = make();
    for (let attempt = 0; attempt < MAX_FAILED_ATTEMPTS; attempt += 1) {
      expect((await call(handler, { nis: '1001', birthDate: '2000-01-01' }, `3.3.3.${attempt}`)).status).toBe(401);
    }
    const locked = await call(handler, { nis: '1001', birthDate: '2012-05-17' }, '9.9.9.9');
    expect(locked.status).toBe(429);
    expect(mintToken).not.toHaveBeenCalled();
  });

  it('menolak input yang bentuknya salah tanpa membaca database', async () => {
    const { handler, readStudent } = make();
    expect((await call(handler, { nis: '../x', birthDate: '2012-05-17' })).status).toBe(400);
    expect((await call(handler, { nis: '1001', birthDate: '17/05/2012' })).status).toBe(400);
    expect(readStudent).not.toHaveBeenCalled();
  });
});

describe('custom token Firebase', () => {
  it('ditandatangani RS256 dan membawa uid serta klaim nis', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    const token = await mintCustomToken({ projectId: 'p', clientEmail: 'sa@p.iam.gserviceaccount.com', privateKey: pem.replaceAll('\n', '\\n'), databaseId: 'default' }, '1001');
    const [header, payload, signature] = token.split('.') as [string, string, string];
    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${header}.${payload}`);
    expect(verifier.verify(publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    expect(claims.uid).toBe('s_1001');
    expect(claims.claims).toEqual({ nis: '1001' });
    expect(claims.exp - claims.iat).toBe(3600);
  });
});

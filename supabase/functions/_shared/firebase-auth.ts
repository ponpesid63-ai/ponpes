// Akses Firebase dari server memakai service account: membaca data siswa (REST) dan menerbitkan custom token.
export interface FirebaseAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  databaseId: string;
}

const encoder = new TextEncoder();

function base64Url(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? encoder.encode(data) : data;
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function importPrivateKey(pem: string): Promise<CryptoKey> {
  const body = pem.replace(/\\n/g, '\n').replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

async function signJwt(account: FirebaseAccount, claims: Record<string, unknown>): Promise<string> {
  const unsigned = `${base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64Url(JSON.stringify(claims))}`;
  const key = await importPrivateKey(account.privateKey);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(unsigned));
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`;
}

export const studentUid = (nis: string): string => `s_${nis}`;

export async function mintCustomToken(account: FirebaseAccount, nis: string): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  return signJwt(account, {
    iss: account.clientEmail,
    sub: account.clientEmail,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: issuedAt,
    exp: issuedAt + 3600,
    uid: studentUid(nis),
    claims: { nis },
  });
}

let cachedAccessToken: { value: string; expiresAt: number } | null = null;

async function accessToken(account: FirebaseAccount): Promise<string> {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) return cachedAccessToken.value;
  const issuedAt = Math.floor(Date.now() / 1000);
  const assertion = await signJwt(account, {
    iss: account.clientEmail,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: issuedAt,
    exp: issuedAt + 3600,
  });
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!response.ok) throw new Error(`Token Google gagal (${response.status})`);
  const payload = (await response.json()) as { access_token: string; expires_in: number };
  cachedAccessToken = { value: payload.access_token, expiresAt: Date.now() + payload.expires_in * 1000 };
  return payload.access_token;
}

export interface StudentCredentials {
  birthDate: string;
  active: boolean;
}

export async function readStudentCredentials(account: FirebaseAccount, nis: string): Promise<StudentCredentials | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${account.projectId}/databases/${account.databaseId}/documents/students/${encodeURIComponent(nis)}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken(account)}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Firestore gagal (${response.status})`);
  const fields = ((await response.json()) as { fields?: Record<string, { stringValue?: string; booleanValue?: boolean }> }).fields ?? {};
  return { birthDate: fields.birthDate?.stringValue ?? '', active: fields.active?.booleanValue !== false };
}

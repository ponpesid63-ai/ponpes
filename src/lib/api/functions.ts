import { adminDb } from '@/admin/supabase';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/lib/supabase/env';
import { ApiError } from './errors';

const DEFAULT_TIMEOUT_MS = 20_000;
const RETRYABLE_STATUS = [0, 408, 502, 503, 504];

export class FunctionError extends ApiError {
  readonly status: number;
  readonly requestId: string | undefined;

  constructor(message: string, status: number, code?: string, requestId?: string) {
    super(message, code);
    this.name = 'FunctionError';
    this.status = status;
    this.requestId = requestId;
  }
}

export const isRetryableError = (error: unknown): boolean =>
  error instanceof FunctionError && RETRYABLE_STATUS.includes(error.status);

export const functionUrl = (name: string): string => `${SUPABASE_URL}/functions/v1/${name}`;

export async function functionHeaders(): Promise<Record<string, string>> {
  const { data } = await adminDb.auth.getSession();
  return { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${data.session?.access_token ?? SUPABASE_PUBLISHABLE_KEY}` };
}

const NETWORK_MESSAGE = 'Koneksi ke server terputus atau terlalu lama. Periksa internet Anda lalu coba lagi.';

export function errorFromResponse(status: number, payload: unknown): FunctionError {
  const body = (payload && typeof payload === 'object' ? payload : {}) as { error?: unknown; code?: unknown; request_id?: unknown };
  const message = typeof body.error === 'string' && body.error ? body.error : 'Layanan sedang bermasalah. Coba lagi sebentar.';
  return new FunctionError(
    message,
    status,
    typeof body.code === 'string' ? body.code : undefined,
    typeof body.request_id === 'string' ? body.request_id : undefined,
  );
}

export async function invokeFunction<T>(name: string, body: Record<string, unknown>, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  let response: Response;
  try {
    response = await fetch(functionUrl(name), {
      method: 'POST',
      headers: { ...(await functionHeaders()), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new FunctionError(NETWORK_MESSAGE, 0, 'network');
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw errorFromResponse(response.status, payload);
  return payload as T;
}

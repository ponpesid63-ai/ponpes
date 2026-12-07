export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = 'error') {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export interface LogFields {
  [key: string]: string | number | boolean | null | undefined;
}

export function logEvent(level: 'info' | 'warn' | 'error', event: string, fields: LogFields = {}): void {
  const line = JSON.stringify({ level, event, ...fields });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const safeErrorFields = (error: unknown): LogFields => ({
  error_name: error instanceof Error ? error.name : typeof error,
  error_message: error instanceof Error ? error.message.slice(0, 200) : 'non-error thrown',
});

export function parseAllowedOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

const ALLOWED_HEADERS = 'authorization, x-client-info, apikey, content-type, x-request-id, x-supabase-api-version';

export function corsHeaders(req: Request, allowedOrigins: readonly string[], methods: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  const origin = req.headers.get('Origin');
  if (allowedOrigins.length === 0) headers['Access-Control-Allow-Origin'] = '*';
  else if (origin && allowedOrigins.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

export function jsonResponse(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export function errorResponse(
  error: unknown,
  headers: Record<string, string>,
  requestId: string,
  event: string,
): Response {
  if (error instanceof HttpError) {
    if (error.status >= 500) logEvent('error', event, { request_id: requestId, status: error.status, code: error.code, ...safeErrorFields(error) });
    return jsonResponse({ error: error.message, code: error.code, request_id: requestId }, error.status, headers);
  }
  logEvent('error', event, { request_id: requestId, status: 500, ...safeErrorFields(error) });
  return jsonResponse(
    { error: 'Terjadi kesalahan pada server. Sebutkan kode ini ke admin bila berulang.', code: 'internal', request_id: requestId },
    500,
    headers,
  );
}

export const newRequestId = (): string => crypto.randomUUID().slice(0, 8);

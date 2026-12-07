import { HttpError, logEvent } from './http.ts';

export interface RpcResult {
  data: unknown;
  error: { message: string } | null;
}

export interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<RpcResult>;
}

export interface LockSpec {
  acquire: { fn: string; args: Record<string, unknown> };
  release: { fn: string; args: Record<string, unknown> };
  busyMessage: string;
}

export const driveLock = (key: string, token: string, seconds: number, busyMessage: string): LockSpec => ({
  acquire: { fn: 'drive_acquire_lock', args: { p_key: key, p_token: token, p_seconds: seconds } },
  release: { fn: 'drive_release_lock', args: { p_key: key, p_token: token } },
  busyMessage,
});

export async function tryAcquire(db: RpcClient, spec: LockSpec): Promise<boolean> {
  const { data, error } = await db.rpc(spec.acquire.fn, spec.acquire.args);
  if (error) throw new HttpError(503, spec.busyMessage, 'lock_unavailable');
  return data === true;
}

export async function release(db: RpcClient, spec: LockSpec): Promise<void> {
  try {
    const { error } = await db.rpc(spec.release.fn, spec.release.args);
    if (error) logEvent('warn', 'lock_release_failed', { fn: spec.release.fn, error_message: error.message.slice(0, 120) });
  } catch {
    logEvent('warn', 'lock_release_threw', { fn: spec.release.fn });
  }
}

const POLL_INTERVAL_MS = 250;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function withLock<T>(
  db: RpcClient,
  spec: LockSpec,
  work: () => Promise<T>,
  options: { waitMs?: number } = {},
): Promise<T> {
  const deadline = Date.now() + (options.waitMs ?? 0);
  let acquired = await tryAcquire(db, spec);
  while (!acquired && Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
    acquired = await tryAcquire(db, spec);
  }
  if (!acquired) throw new HttpError(503, spec.busyMessage, 'busy');
  try {
    return await work();
  } finally {
    await release(db, spec);
  }
}

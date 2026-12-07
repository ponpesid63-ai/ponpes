import { HttpError } from './http.ts';
import { structurePaths } from './media-rules.ts';

export const ROOT_FOLDER_NAME = 'ponpes_imk_kuripan';
const KEY_PREFIX = `${ROOT_FOLDER_NAME}/`;
const ROOT_KEY = ROOT_FOLDER_NAME;

export interface FolderStore {
  get(path: string): Promise<string | null>;
  save(path: string, folderId: string): Promise<void>;
  withLock<T>(path: string, work: () => Promise<T>): Promise<T>;
}

export interface FolderApi {
  findRootFolder(name: string): Promise<string | null>;
  findFolder(parentId: string, name: string): Promise<string | null>;
  createFolder(parentId: string | null, name: string): Promise<string>;
}

export interface FolderResolver {
  ensureFolder(path: readonly string[]): Promise<string>;
  ensureStructure(): Promise<string[]>;
}

const joinPath = (segments: readonly string[]) => segments.join('/');

export function createFolderResolver(
  api: FolderApi,
  store: FolderStore,
  configuredRootId: string | undefined,
): FolderResolver {
  const memo = new Map<string, string>();

  async function resolve(key: string, create: () => Promise<string>): Promise<string> {
    const remembered = memo.get(key);
    if (remembered) return remembered;
    const known = await store.get(key);
    if (known) {
      memo.set(key, known);
      return known;
    }
    const folderId = await store.withLock(key, async () => {
      const recheck = await store.get(key);
      if (recheck) return recheck;
      const created = await create();
      await store.save(key, created);
      return created;
    });
    memo.set(key, folderId);
    return folderId;
  }

  async function rootId(): Promise<string> {
    if (configuredRootId) return configuredRootId;
    return resolve(ROOT_KEY, async () => (await api.findRootFolder(ROOT_FOLDER_NAME)) ?? (await api.createFolder(null, ROOT_FOLDER_NAME)));
  }

  async function ensureFolder(path: readonly string[]): Promise<string> {
    if (path.length === 0) throw new HttpError(500, 'Path folder Drive kosong.', 'internal');
    let parentId = await rootId();
    for (let depth = 1; depth <= path.length; depth += 1) {
      const name = path[depth - 1] as string;
      const parent = parentId;
      parentId = await resolve(`${KEY_PREFIX}${joinPath(path.slice(0, depth))}`, async () => (await api.findFolder(parent, name)) ?? (await api.createFolder(parent, name)));
    }
    return parentId;
  }

  async function ensureStructure(): Promise<string[]> {
    const paths = structurePaths();
    for (const path of paths) await ensureFolder(path);
    return paths.map(joinPath);
  }

  return { ensureFolder, ensureStructure };
}

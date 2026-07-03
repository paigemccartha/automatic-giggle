import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

export interface ObjectStore {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  has(key: string): Promise<boolean>;
}

/**
 * Local-disk object store for development. Swap for an S3/R2-backed
 * implementation of the same interface when deploying — nothing else in
 * the art-sources module needs to change.
 */
export function createLocalDiskObjectStore(rootDir: string): ObjectStore {
  function resolvePath(key: string): string {
    const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
    return path.join(rootDir, normalized);
  }

  return {
    async put(key, data) {
      const filePath = resolvePath(key);
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, data);
    },
    async get(key) {
      return readFile(resolvePath(key));
    },
    async has(key) {
      try {
        await readFile(resolvePath(key));
        return true;
      } catch {
        return false;
      }
    },
  };
}

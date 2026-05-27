import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export function getDataDir(): string {
  return process.env.DATA_DIR ?? path.join(process.cwd(), "data");
}

export function getDataFilePath(fileName: string, dataDir = getDataDir()): string {
  return path.join(dataDir, fileName);
}

export async function ensureDataDir(dataDir = getDataDir()): Promise<void> {
  await mkdir(dataDir, { recursive: true });
}

export async function readJsonFile<T>(
  fileName: string,
  fallback: T,
  dataDir = getDataDir(),
): Promise<T> {
  await ensureDataDir(dataDir);
  const filePath = getDataFilePath(fileName, dataDir);

  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return fallback;
    }
    throw error;
  }
}

export async function writeJsonFile<T>(
  fileName: string,
  value: T,
  dataDir = getDataDir(),
): Promise<void> {
  await ensureDataDir(dataDir);
  const filePath = getDataFilePath(fileName, dataDir);
  const tempPath = `${filePath}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tempPath, filePath);
}

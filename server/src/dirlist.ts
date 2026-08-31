import { promises as fs } from "node:fs";
import path from "node:path";
import { GitError } from "./git.js";

async function listDrives(): Promise<string[]> {
  if (process.platform !== "win32") return ["/"];
  const drives: string[] = [];
  for (let i = 65; i <= 90; i++) {
    const d = `${String.fromCharCode(i)}:\\`;
    try {
      await fs.access(d);
      drives.push(d);
    } catch {
      // 盘符不存在，跳过
    }
  }
  return drives;
}

export async function listDir(
  raw: string
): Promise<{ path: string; parent: string | null; dirs: string[] }> {
  const p = raw.trim();
  if (!p) {
    return { path: "", parent: null, dirs: await listDrives() };
  }
  const dir = path.resolve(p);
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => {
    throw new GitError("无法读取该目录");
  });
  const dirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((n) => !n.startsWith(".") && !n.startsWith("$"))
    .sort((a, b) => a.localeCompare(b, "zh-CN"));
  const parent = path.dirname(dir);
  return { path: dir, parent: parent === dir ? null : parent, dirs };
}

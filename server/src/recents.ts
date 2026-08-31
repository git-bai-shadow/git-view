import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
const file = path.join(dataDir, "recent-repos.json");

export interface RecentRepo {
  path: string;
  name: string;
  ts: number;
}

export async function loadRecents(): Promise<RecentRepo[]> {
  try {
    const raw = await fs.readFile(file, "utf8");
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.path === "string") : [];
  } catch {
    return [];
  }
}

export async function pushRecent(repo: { path: string; name: string }): Promise<void> {
  try {
    const list = await loadRecents();
    // Windows 路径大小写/斜杠不敏感：用归一化后的 key 去重，避免同一仓库出现两条记录
    const key = (p: string) => path.resolve(p).toLowerCase();
    const next = [
      { path: repo.path, name: repo.name, ts: Date.now() },
      ...list.filter((r) => key(r.path) !== key(repo.path)),
    ].slice(0, 8);
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(file, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // 持久化失败不影响主流程
  }
}

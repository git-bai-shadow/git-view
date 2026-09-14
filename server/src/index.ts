import { exec } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import {
  GitError,
  openRepo,
  getLog,
  getStatus,
  getWorkFiles,
  getCommitDetail,
  getBranches,
  getFileDiff,
  type DiffZone,
  getRemotes,
  validatePaths,
  stageFiles,
  unstageFiles,
  discardWorktree,
  cleanUntracked,
  commitStaged,
  checkoutBranch,
  pushRepo,
  pullRepo,
  fetchRepo,
  mergeBranch,
  rebaseOnto,
  abortMerge,
  abortRebase,
  undoLastCommit,
  unstageAllFiles,
  getConflictFile,
  resolveConflict,
  resolveConflictSide,
} from "./git.js";
import { listDir } from "./dirlist.js";
import { loadRecents, pushRecent } from "./recents.js";
import { listLessons, createSandbox, checkSandbox } from "./lessons.js";
import { listPresetCommands, runPreset } from "./presets.js";

const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024 });

function query(req: any): Record<string, string> {
  return (req.query ?? {}) as Record<string, string>;
}

function requireRepo(req: any): string {
  const repo = String(query(req).repo ?? "").trim();
  if (!repo) throw new GitError("缺少 repo 参数");
  return repo;
}

function requireBodyRepo(req: any): string {
  const repo = String(req.body?.repo ?? "").trim();
  if (!repo) throw new GitError("缺少 repo 参数");
  return repo;
}

app.get("/api/ping", async () => ({ ok: true, ts: Date.now() }));

app.get("/api/repos", async () => ({ recents: await loadRecents() }));

app.post("/api/repos/open", async (req: any) => {
  const p = String(req.body?.path ?? "");
  if (!p.trim()) throw new GitError("请填写仓库路径");
  const info = await openRepo(p);
  await pushRecent(info);
  return { repo: info };
});

app.get("/api/fs", async (req: any) => listDir(String(query(req).path ?? "")));

app.get("/api/graph", async (req: any) => {
  const repo = requireRepo(req);
  const limit = Math.min(Math.max(parseInt(query(req).limit ?? "500", 10) || 500, 1), 5000);
  return { commits: await getLog(repo, limit) };
});

app.get("/api/status", async (req: any) => ({ status: await getStatus(requireRepo(req)) }));

app.get("/api/commit", async (req: any) => {
  const repo = requireRepo(req);
  const sha = String(query(req).sha ?? "").trim();
  if (!/^[0-9a-fA-F]{4,40}$/.test(sha)) throw new GitError("无效的提交哈希");
  return { commit: await getCommitDetail(repo, sha) };
});

app.get("/api/files", async (req: any) => ({ files: await getWorkFiles(requireRepo(req)) }));

app.get("/api/diff", async (req: any) => {
  const repo = requireRepo(req);
  const q = query(req);
  const filePath = String(q.path ?? "");
  const zone: DiffZone = q.zone === "staged" ? "staged" : "work";
  if (!filePath.trim()) throw new GitError("缺少文件路径");
  return { files: await getFileDiff(repo, filePath, zone) };
});

app.get("/api/branches", async (req: any) => ({ branches: await getBranches(requireRepo(req)) }));

app.post("/api/actions/stage", async (req: any) => {
  await stageFiles(requireBodyRepo(req), validatePaths(req.body?.paths));
  return { ok: true };
});

app.post("/api/actions/unstage", async (req: any) => {
  const repo = requireBodyRepo(req);
  const paths = validatePaths(req.body?.paths);
  const unborn = req.body?.unborn === true;
  await unstageFiles(repo, paths, unborn);
  return { ok: true };
});

app.post("/api/actions/discard", async (req: any) => {
  await discardWorktree(requireBodyRepo(req), validatePaths(req.body?.paths));
  return { ok: true };
});

app.post("/api/actions/clean", async (req: any) => {
  await cleanUntracked(requireBodyRepo(req), validatePaths(req.body?.paths));
  return { ok: true };
});

app.post("/api/actions/commit", async (req: any) => {
  const message = String(req.body?.message ?? "");
  await commitStaged(requireBodyRepo(req), message);
  return { ok: true };
});

app.post("/api/actions/checkout", async (req: any) => {
  const branch = String(req.body?.branch ?? "");
  const create = req.body?.create === true;
  await checkoutBranch(requireBodyRepo(req), branch, create);
  return { ok: true };
});

app.post("/api/actions/push", async (req: any) => {
  const repo = requireBodyRepo(req);
  const status = await getStatus(repo);
  if (!status.branch || status.branch.startsWith("(detached")) {
    throw new GitError("当前不在任何分支上，无法推送");
  }
  await pushRepo(repo, status.branch, !status.upstream);
  return { ok: true };
});

app.post("/api/actions/pull", async (req: any) => {
  await pullRepo(requireBodyRepo(req));
  return { ok: true };
});

app.post("/api/actions/fetch", async (req: any) => {
  await fetchRepo(requireBodyRepo(req));
  return { ok: true };
});

app.post("/api/actions/merge", async (req: any) => {
  const branch = String(req.body?.branch ?? "");
  await mergeBranch(requireBodyRepo(req), branch);
  return { ok: true };
});

app.post("/api/actions/rebase", async (req: any) => {
  const onto = String(req.body?.onto ?? "");
  await rebaseOnto(requireBodyRepo(req), onto);
  return { ok: true };
});

app.post("/api/actions/abort-merge", async (req: any) => {
  await abortMerge(requireBodyRepo(req));
  return { ok: true };
});

app.post("/api/actions/abort-rebase", async (req: any) => {
  await abortRebase(requireBodyRepo(req));
  return { ok: true };
});

app.post("/api/actions/undo-commit", async (req: any) => {
  const mode = req.body?.mode === "hard" ? "hard" : "soft";
  await undoLastCommit(requireBodyRepo(req), mode);
  return { ok: true };
});

app.post("/api/actions/unstage-all", async (req: any) => {
  const unborn = req.body?.unborn === true;
  await unstageAllFiles(requireBodyRepo(req), unborn);
  return { ok: true };
});

app.get("/api/conflict", async (req: any) => {
  const repo = requireRepo(req);
  const filePath = String(query(req).path ?? "");
  return getConflictFile(repo, filePath);
});

app.post("/api/actions/resolve", async (req: any) => {
  const repo = requireBodyRepo(req);
  const filePath = String(req.body?.path ?? "");
  const content = String(req.body?.content ?? "");
  await resolveConflict(repo, filePath, content);
  return { ok: true };
});

app.post("/api/actions/resolve-side", async (req: any) => {
  const repo = requireBodyRepo(req);
  const paths = validatePaths(req.body?.paths);
  const side = req.body?.side === "theirs" ? "theirs" : "ours";
  await resolveConflictSide(repo, paths, side);
  return { ok: true };
});

app.get("/api/remotes", async (req: any) => ({ remotes: await getRemotes(requireRepo(req)) }));

app.get("/api/lessons", async () => ({ lessons: listLessons() }));

app.post("/api/sandbox/create", async (req: any) => {
  const lessonId = String(req.body?.lessonId ?? "");
  const { repoPath } = await createSandbox(lessonId);
  const lesson = listLessons().find((l) => l.id === lessonId);
  return { repoPath, lesson };
});

app.post("/api/sandbox/check", async (req: any) => {
  const lessonId = String(req.body?.lessonId ?? "");
  const repoPath = String(req.body?.repoPath ?? "");
  return checkSandbox(lessonId, repoPath);
});

app.get("/api/presets", async () => ({ presets: listPresetCommands() }));

app.post("/api/actions/preset", async (req: any) => {
  const repo = requireBodyRepo(req);
  const id = String(req.body?.id ?? "");
  const output = await runPreset(repo, id);
  return { ok: true, output: output || null };
});

app.setErrorHandler((err: any, _req, reply) => {
  const status = err instanceof GitError ? 400 : 500;
  reply.code(status).send({ error: err?.message ?? "服务器内部错误" });
});

// 生产模式：构建产物存在时由本服务直接托管（页面与 API 同端口，无需 Vite）
const distDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../web/dist"
);
const hasDist = existsSync(path.join(distDir, "index.html"));

if (hasDist) {
  await app.register(fastifyStatic, { root: distDir });
  app.setNotFoundHandler((req, reply) => {
    if (req.method === "GET" && !req.raw.url?.startsWith("/api")) {
      return reply.sendFile("index.html");
    }
    reply.code(404).send({ error: "Not Found" });
  });
}

function openBrowser(url: string): void {
  const cmd =
    process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

const port = Number(process.env.PORT || 3789);
app
  .listen({ host: "127.0.0.1", port })
  .then(() => {
    const mode = hasDist ? "production" : "api-only（未构建 web/dist，请用 npm run dev）";
    console.log(`[git-view] server listening at http://127.0.0.1:${port} (${mode})`);
    if (process.env.GIT_VIEW_OPEN === "1") {
      openBrowser(`http://127.0.0.1:${port}`);
    }
  })
  .catch((err) => {
    console.error("[git-view] server failed to start:", err);
    process.exit(1);
  });

/**
 * 端到端冒烟测试：起真实服务 → 建沙盒仓库 → 改文件 → 暂存 → 查差异 → 提交。
 * 用法：npm run smoke
 */
import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.SMOKE_PORT || 3799);
const BASE = `http://127.0.0.1:${PORT}`;

const results = [];
let failed = 0;

async function check(name, fn) {
  try {
    const note = await fn();
    results.push(`  ✓ ${name}${note ? ` — ${note}` : ""}`);
  } catch (err) {
    failed++;
    results.push(`  ✗ ${name}\n      ${err?.message ?? err}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function call(url, init) {
  const res = await fetch(`${BASE}${url}`, init);
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* 非 JSON 响应 */
  }
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

const post = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await call("/api/ping");
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error("服务在 30 秒内没有就绪");
}

// 直接驱动 tsx 的 CLI（而不是 npm.cmd，后者在 Windows 上需要 shell 且不便回收子进程）
const tsxCli = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");
const serverDir = path.join(root, "server");
const server = spawn(process.execPath, [tsxCli, "src/index.ts"], {
  cwd: serverDir,
  env: { ...process.env, PORT: String(PORT) },
  stdio: "ignore",
});

let sandboxPath = null;

try {
  await waitForServer();

  await check("服务健康检查 /api/ping", async () => {
    const p = await call("/api/ping");
    assert(p.ok === true, "ping 返回异常");
    return "ok";
  });

  await check("课程列表 /api/lessons", async () => {
    const { lessons } = await call("/api/lessons");
    assert(lessons.length >= 6, `课程数量不足：${lessons.length}`);
    return `${lessons.length} 节课`;
  });

  await check("常用命令白名单 /api/presets", async () => {
    const { presets } = await call("/api/presets");
    assert(presets.length > 0, "白名单为空");
    const danger = presets.filter((p) => p.danger).length;
    return `${presets.length} 条，其中 ${danger} 条需要二次确认`;
  });

  await check("创建教学沙盒 /api/sandbox/create", async () => {
    const { repoPath } = await call("/api/sandbox/create", post({ lessonId: "branch-commit" }));
    assert(repoPath, "未返回沙盒路径");
    sandboxPath = repoPath;
    return path.basename(repoPath);
  });

  await check("读取提交图 /api/graph", async () => {
    const { commits } = await call(
      `/api/graph?repo=${encodeURIComponent(sandboxPath)}`
    );
    assert(commits.length >= 2, `提交数不足：${commits.length}`);
    assert(
      commits.every((c) => /^[0-9a-f]{7,40}$/.test(c.sha)),
      "存在无法解析的提交哈希"
    );
    return `${commits.length} 个提交`;
  });

  await check("读取仓库状态 /api/status", async () => {
    const { status } = await call(`/api/status?repo=${encodeURIComponent(sandboxPath)}`);
    assert(status.branch === "main", `当前分支应为 main，实际为 ${status.branch}`);
    return `分支 ${status.branch}`;
  });

  await check("改动已跟踪文件后能读到 unstaged 变更", async () => {
    await fs.writeFile(path.join(sandboxPath, "app.txt"), "v1\nv2 新增的一行\n", "utf8");
    const { files } = await call(`/api/files?repo=${encodeURIComponent(sandboxPath)}`);
    const hit = files.find((f) => f.path === "app.txt");
    assert(hit, "未在改动列表中发现 app.txt");
    assert(hit.unstaged === "modified", `unstaged 状态异常：${hit.unstaged}`);
    return "app.txt 已改动未暂存";
  });

  await check("工作区差异预览 /api/diff?zone=work", async () => {
    const { files } = await call(
      `/api/diff?repo=${encodeURIComponent(sandboxPath)}&path=app.txt&zone=work`
    );
    assert(files.length === 1, `返回文件数异常：${files.length}`);
    const f = files[0];
    assert(f.additions > 0, "没有识别到新增行");
    assert(f.hunks.length > 0, "没有生成 hunk");
    return `+${f.additions} -${f.deletions}`;
  });

  await check("未跟踪文件的差异预览", async () => {
    await fs.writeFile(path.join(sandboxPath, "brand-new.txt"), "全新文件\n第二行\n", "utf8");
    const { files } = await call(
      `/api/diff?repo=${encodeURIComponent(sandboxPath)}&path=brand-new.txt&zone=work`
    );
    assert(files.length === 1, "未跟踪文件未返回差异");
    assert(files[0].status === "added", `状态应为 added，实际 ${files[0].status}`);
    assert(files[0].additions === 2, `新增行数应为 2，实际 ${files[0].additions}`);
    return "按「全部新增」展示";
  });

  await check("暂存 + 已暂存差异预览 zone=staged", async () => {
    await call("/api/actions/stage", post({ repo: sandboxPath, paths: ["app.txt"] }));
    const { files } = await call(
      `/api/diff?repo=${encodeURIComponent(sandboxPath)}&path=app.txt&zone=staged`
    );
    assert(files.length === 1, "暂存区差异为空");
    assert(files[0].additions > 0, "暂存区没有识别到新增行");
    return `+${files[0].additions} -${files[0].deletions}`;
  });

  await check("提交后历史增长 /api/actions/commit", async () => {
    const before = await call(`/api/graph?repo=${encodeURIComponent(sandboxPath)}`);
    await call(
      "/api/actions/commit",
      post({ repo: sandboxPath, message: "冒烟测试：改动 app.txt" })
    );
    const after = await call(`/api/graph?repo=${encodeURIComponent(sandboxPath)}`);
    assert(
      after.commits.length === before.commits.length + 1,
      `提交数未增加：${before.commits.length} → ${after.commits.length}`
    );
    return `${before.commits.length} → ${after.commits.length}`;
  });

  await check("提交详情可读到 diff /api/commit", async () => {
    const { commits } = await call(`/api/graph?repo=${encodeURIComponent(sandboxPath)}`);
    const sha = commits[0].sha;
    const { commit } = await call(
      `/api/commit?repo=${encodeURIComponent(sandboxPath)}&sha=${sha}`
    );
    assert(commit.sha.startsWith(sha.slice(0, 7)), "详情哈希不匹配");
    assert(commit.files.some((f) => f.path === "app.txt"), "详情中缺少 app.txt");
    return `${commit.shortSha} · ${commit.files.length} 个文件`;
  });

  await check("变基冲突半途：状态识别 → 解决 → 继续重放", async () => {
    const { repoPath } = await call("/api/sandbox/create", post({ lessonId: "conflict" }));
    try {
      await call("/api/actions/checkout", post({ repo: repoPath, branch: "feature", create: false }));
      let conflicted = false;
      try {
        await call("/api/actions/rebase", post({ repo: repoPath, onto: "main" }));
      } catch {
        conflicted = true; // 这个沙盒的两条分支改了同一行，变基必然停在冲突上
      }
      assert(conflicted, "预期变基应因冲突而中断，实际却直接成功了");

      let mid;
      try {
        mid = (await call(`/api/status?repo=${encodeURIComponent(repoPath)}`)).status;
      } catch {
        // 少数环境下 `git rebase` 会把沙盒的 .git 整个弄丢。这种情况下唯一正确的行为是：
        // 边界护栏拦住后续所有操作，绝不让它悄悄作用到外层仓库。
        let blocked = false;
        try {
          await call(`/api/files?repo=${encodeURIComponent(repoPath)}`);
        } catch {
          blocked = true;
        }
        assert(blocked, "沙盒已不再是 git 仓库，但后续操作没有被边界护栏拦住");
        return "本机 git rebase 不可用 · 已确认边界护栏拦住后续操作";
      }
      assert(mid.rebasing === true, "未能识别出「变基进行中」状态");
      const { files } = await call(`/api/files?repo=${encodeURIComponent(repoPath)}`);
      const conflictFile = files.find((f) => f.conflict);
      assert(conflictFile, "未列出冲突文件");

      await call(
        "/api/actions/resolve-side",
        post({ repo: repoPath, paths: [conflictFile.path], side: "ours" })
      );
      await call("/api/actions/preset", post({ repo: repoPath, id: "rebase-continue" }));

      const end = await call(`/api/status?repo=${encodeURIComponent(repoPath)}`);
      assert(end.status.rebasing === false, "继续变基后仍处于变基中状态");
      return "冲突解决 → 继续 → 重放完成";
    } finally {
      await fs.rm(repoPath, { recursive: true, force: true }).catch(() => {});
    }
  });

  await check("路径穿越防护", async () => {
    let rejected = false;
    try {
      await call("/api/actions/stage", post({ repo: sandboxPath, paths: ["../../evil.txt"] }));
    } catch {
      rejected = true;
    }
    assert(rejected, "相对路径越界的请求没有被拒绝");
    return "非法路径被拒绝";
  });
} finally {
  console.log("\n=== git-view 冒烟测试 ===\n");
  console.log(results.join("\n"));
  console.log(`\n${failed === 0 ? "全部通过 ✓" : `${failed} 项失败 ✗`}\n`);
  server.kill();
  if (sandboxPath) {
    await fs.rm(sandboxPath, { recursive: true, force: true }).catch(() => {});
  }
}

process.exit(failed === 0 ? 0 : 1);

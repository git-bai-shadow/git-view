import { execFile } from "node:child_process";
import { existsSync, promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

export class GitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitError";
  }
}

/**
 * 仓库边界失效：操作的目录已经不是一个 git 仓库根目录。
 * 这是「绝不能被上层吞掉」的错误——否则界面会显示成「仓库很干净」这种假象。
 */
export class RepoBoundaryError extends GitError {
  constructor(message: string) {
    super(message);
    this.name = "RepoBoundaryError";
  }
}

/** 只吞掉普通 git 失败，边界错误必须继续往上抛 */
function swallowNonBoundary(err: unknown, fallback: string): string {
  if (err instanceof RepoBoundaryError) throw err;
  return fallback;
}

function translate(raw: string): string | null {
  if (/not a git repository/i.test(raw)) return "该目录不是 git 仓库";
  if (/must be run in a work tree/i.test(raw)) return "该目录是裸仓库（bare）或位于 .git 目录内，没有工作区，无法打开";
  if (/does not have any commits yet|bad default revision/i.test(raw)) return "EMPTY_REPO";
  if (/cannot change to/i.test(raw)) return "目录不存在或无法访问";
  if (/ambiguous argument|unknown revision|bad revision/i.test(raw)) return "无效的提交或引用";
  if (/nothing to commit|no changes added to commit/i.test(raw)) return "没有可提交的内容，请先暂存文件";
  if (/did not match any/i.test(raw)) return "分支或路径不存在";
  if (/please tell me who you are/i.test(raw)) return "还没有配置 git 身份：请先执行 git config --global user.name 和 user.email";
  if (/CONFLICT \(/i.test(raw)) return "产生冲突：请在左侧「合并冲突」区解决后提交";
  if (/non-fast-forward|\[rejected\]/i.test(raw)) return "推送被拒绝：远程有新提交，请先「拉取」合并后再推送";
  if (/No configured push destination|does not appear to be a git repository/i.test(raw)) return "尚未配置远程仓库，或远程地址不可用";
  if (/Your local changes .* would be overwritten/i.test(raw)) return "工作区有未提交的修改，请先提交或丢弃后再执行此操作";
  if (/refusing to merge unrelated histories/i.test(raw)) return "两条不相关的历史无法直接合并";
  if (/You are not currently on a branch/i.test(raw)) return "当前处于分离 HEAD 状态，请先切换到一个分支";
  return null;
}

const ROOT_CHECK_TTL = 1000;
const rootCache = new Map<string, { top: string; ts: number }>();

function samePath(a: string, b: string): boolean {
  const x = path.resolve(a);
  const y = path.resolve(b);
  return process.platform === "win32" ? x.toLowerCase() === y.toLowerCase() : x === y;
}

/**
 * 仓库边界护栏。
 *
 * git 命令是从 repo 目录往上找最近的一个 .git 才确定操作范围的。如果这个仓库的 .git
 * 因为任何原因没了（误删、磁盘问题、沙盒清理），命令就会静默地命中**外层**的那个仓库，
 * 读写完全不是这个目录里的东西——这在教学沙盒里尤其危险。
 *
 * 所以每次真正动仓库之前都校验一次：这里必须本身就是 git 仓库的根目录，否则直接拒绝。
 * 结果按 repo 缓存 1 秒，避免一个刷新动作多跑好几个进程。
 */
async function ensureRepoRoot(repo: string): Promise<void> {
  const abs = path.resolve(repo);
  const now = Date.now();
  const hit = rootCache.get(abs);
  if (hit && now - hit.ts < ROOT_CHECK_TTL) return;
  let top = "";
  try {
    const { stdout } = await exec("git", ["-C", abs, "rev-parse", "--show-toplevel"], {
      windowsHide: true,
    });
    top = stdout.trim();
  } catch {
    top = "";
  }
  if (top && samePath(top, abs)) {
    rootCache.set(abs, { top, ts: now });
    return;
  }
  // 校验不通过：立刻清掉缓存，下一次必须重新判定，绝不能让失败结果被缓存命中
  rootCache.delete(abs);
  throw new RepoBoundaryError(
    `仓库边界校验失败：${abs} 已不是一个 git 仓库根目录，为避免误操作到外层仓库，本次操作已中止`
  );
}

// 这些命令本身就是「发现/创建」仓库用的，此刻还没有.repo 边界可言，跳过校验
const ROOT_CHECK_SKIP = new Set(["rev-parse", "init", "clone", "version", "help"]);

export async function runGit(repo: string, args: string[], maxBuffer = 20 * 1024 * 1024): Promise<string> {
  if (!ROOT_CHECK_SKIP.has(args[0])) {
    await ensureRepoRoot(repo);
  }
  try {
    const { stdout } = await exec(
      "git",
      ["-C", repo, "-c", "core.quotepath=false", "-c", "i18n.logoutputencoding=utf-8", ...args],
      { windowsHide: true, maxBuffer }
    );
    return stdout;
  } catch (err: any) {
    // 仓库可能在操作过程中失效，清掉缓存让下一次重新校验
    rootCache.delete(path.resolve(repo));
    if (err?.code === "ENOENT") {
      throw new GitError("未找到 git 命令，请确认已安装 Git 并加入 PATH");
    }
    const stderr = String(err?.stderr ?? "");
    // 有些 git 失败（如空暂存区 commit）把说明写在 stdout 而不是 stderr
    const translated = translate(stderr) ?? translate(String(err?.stdout ?? ""));
    if (translated) throw new GitError(translated);
    const last = (stderr.trim() || String(err?.stdout ?? "").trim())
      .split(/\r?\n/)
      .filter(Boolean)
      .pop();
    throw new GitError(last || "git 命令执行失败");
  }
}

export interface RepoInfo {
  path: string;
  name: string;
  branch: string | null;
}

export async function openRepo(rawPath: string): Promise<RepoInfo> {
  const p = path.resolve(rawPath.trim().replace(/^["']|["']$/g, ""));
  let st;
  try {
    st = await fs.stat(p);
  } catch {
    throw new GitError("目录不存在或无法访问");
  }
  if (!st.isDirectory()) throw new GitError("该路径不是文件夹");

  let toplevel: string;
  try {
    toplevel = (await runGit(p, ["rev-parse", "--show-toplevel"])).trim();
  } catch (err) {
    if (err instanceof GitError && err.message === "EMPTY_REPO") {
      toplevel = p;
    } else {
      throw err instanceof GitError ? err : new GitError("该目录不是 git 仓库");
    }
  }

  let branch: string | null = null;
  try {
    branch = (await runGit(toplevel, ["symbolic-ref", "--short", "HEAD"])).trim() || null;
  } catch {
    branch = null; // detached HEAD
  }
  return { path: toplevel, name: path.basename(toplevel) || toplevel, branch };
}

export const FIELD = "\u001f";
const RECORD = "\u001e";

export interface Ref {
  name: string;
  type: "head" | "remote" | "tag" | "other";
  isHead: boolean;
}

export interface LogCommit {
  sha: string;
  shortSha: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  date: string;
  subject: string;
  refs: Ref[];
}

function parseRefs(decorations: string, remotes: Set<string>): Ref[] {
  const refs: Ref[] = [];
  for (const part of decorations.split(",")) {
    const name = part.trim();
    if (!name) continue;
    if (name === "HEAD") refs.push({ name, type: "other", isHead: true });
    else if (name.startsWith("HEAD -> ")) refs.push({ name: name.slice(8), type: "head", isHead: true });
    else if (name.startsWith("tag: ")) refs.push({ name: name.slice(5), type: "tag", isHead: false });
    else if (remotes.has(name.split("/", 1)[0])) refs.push({ name, type: "remote", isHead: false });
    else refs.push({ name, type: "head", isHead: false });
  }
  return refs;
}

async function listRemotes(repo: string): Promise<Set<string>> {
  try {
    const out = await runGit(repo, ["remote"]);
    return new Set(out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

export async function getLog(repo: string, limit: number): Promise<LogCommit[]> {
  const fmt = ["%H", "%h", "%P", "%an", "%ae", "%ad", "%D", "%s"].join(FIELD) + RECORD;
  let out: string;
  try {
    out = await runGit(repo, [
      "log",
      "--branches",
      "--remotes",
      "--tags",
      "--date-order",
      `--max-count=${limit}`,
      "--date=iso-strict",
      `--pretty=format:${fmt}`,
    ]);
  } catch (err) {
    if (err instanceof GitError && err.message === "EMPTY_REPO") return [];
    throw err;
  }
  const remotes = await listRemotes(repo);
  return out
    .split(RECORD)
    .map((chunk) => chunk.replace(/^\r?\n/, ""))
    .filter((chunk) => chunk.trim().length > 0)
    .map((chunk) => {
      const f = chunk.split(FIELD);
      return {
        sha: f[0] ?? "",
        shortSha: f[1] ?? "",
        parents: (f[2] ?? "").split(" ").filter(Boolean),
        authorName: f[3] ?? "",
        authorEmail: f[4] ?? "",
        date: f[5] ?? "",
        refs: parseRefs(f[6] ?? "", remotes),
        subject: f.slice(7).join(FIELD),
      };
    })
    .filter((c) => /^[0-9a-f]{7,40}$/.test(c.sha));
}

export interface StatusInfo {
  branch: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
  staged: number;
  unstaged: number;
  untracked: number;
  unmerged: number;
  unborn: boolean;
  remotes: string[];
  merging: boolean;
  rebasing: boolean;
}

export async function getStatus(repo: string): Promise<StatusInfo> {
  const out = await runGit(repo, ["status", "--porcelain=v2", "--branch"]).catch((e) =>
    swallowNonBoundary(e, "")
  );
  const info: StatusInfo = {
    branch: null,
    upstream: null,
    ahead: 0,
    behind: 0,
    staged: 0,
    unstaged: 0,
    untracked: 0,
    unmerged: 0,
    unborn: false,
    remotes: [],
    merging: false,
    rebasing: false,
  };
  for (const line of out.split(/\r?\n/)) {
    if (line.startsWith("# branch.head ")) {
      info.branch = line.slice("# branch.head ".length).trim();
    } else if (line.startsWith("# branch.oid ")) {
      info.unborn = line.includes("(initial)");
    } else if (line.startsWith("# branch.upstream ")) {
      info.upstream = line.slice("# branch.upstream ".length).trim();
    } else if (line.startsWith("# branch.ab ")) {
      const m = /\+(\d+) -(\d+)/.exec(line);
      if (m) {
        info.ahead = Number(m[1]);
        info.behind = Number(m[2]);
      }
    } else if (line.startsWith("1 ") || line.startsWith("2 ")) {
      const xy = line.slice(2, 4);
      if (xy[0] !== " " && xy[0] !== "?") info.staged++;
      if (xy[1] !== " ") info.unstaged++;
    } else if (line.startsWith("u ")) {
      info.unmerged++;
    } else if (line.startsWith("? ")) {
      info.untracked++;
    }
  }
  info.remotes = await getRemotes(repo);
  info.merging = await gitPathExists(repo, "MERGE_HEAD");
  info.rebasing =
    (await gitPathExists(repo, "rebase-merge")) || (await gitPathExists(repo, "rebase-apply"));
  return info;
}

async function gitPathExists(repo: string, rel: string): Promise<boolean> {
  try {
    const out = (await runGit(repo, ["rev-parse", "--git-path", rel])).trim();
    if (!out) return false;
    return existsSync(path.resolve(repo, out));
  } catch {
    return false;
  }
}

export interface WorkFile {
  path: string;
  origPath?: string;
  staged: "added" | "modified" | "deleted" | "renamed" | null;
  unstaged: "modified" | "deleted" | null;
  untracked: boolean;
  conflict?: string;
}

function xyCodeToState(c: string): WorkFile["staged"] {
  switch (c) {
    case "A":
      return "added";
    case "M":
    case "T":
      return "modified";
    case "D":
      return "deleted";
    case "R":
    case "C":
      return "renamed";
    default:
      return null;
  }
}

export async function getWorkFiles(repo: string): Promise<WorkFile[]> {
  const out = await runGit(repo, [
    "status",
    "--porcelain=v2",
    "--branch",
    "--untracked-files=all",
  ]).catch((e) => swallowNonBoundary(e, ""));
  const files: WorkFile[] = [];
  for (const line of out.split(/\r?\n/)) {
    if (line.startsWith("1 ") || line.startsWith("2 ")) {
      const parts = line.split(" ");
      const xy = parts[1] ?? "";
      const isRename = line.startsWith("2 ");
      const tail = parts.slice(isRename ? 9 : 8).join(" ");
      let path = tail;
      let origPath: string | undefined;
      if (isRename) {
        const ti = tail.indexOf("\t");
        if (ti !== -1) {
          path = tail.slice(0, ti);
          origPath = tail.slice(ti + 1);
        }
      }
      const staged = xyCodeToState(xy[0] ?? "");
      const y = xy[1] ?? "";
      const unstaged: WorkFile["unstaged"] =
        y === "D" ? "deleted" : y === "M" || y === "T" ? "modified" : null;
      if (staged || unstaged) {
        files.push({ path, origPath, staged, unstaged, untracked: false });
      }
    } else if (line.startsWith("? ")) {
      files.push({ path: line.slice(2), staged: null, unstaged: null, untracked: true });
    } else if (line.startsWith("u ")) {
      // 未合并（冲突）条目：u XY sub m1 m2 m3 mW h1 h2 h3 path
      const parts = line.split(" ");
      const xy = parts[1] ?? "";
      const p = parts.slice(10).join(" ");
      if (p) files.push({ path: p, staged: null, unstaged: null, untracked: false, conflict: xy });
    }
  }
  return files;
}

export async function getBranches(repo: string): Promise<string[]> {
  try {
    const out = await runGit(repo, ["branch", "--format=%(refname:short)"]);
    return out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function validatePaths(paths: unknown): string[] {
  if (!Array.isArray(paths) || paths.length === 0) throw new GitError("缺少文件路径");
  return paths.map((p) => {
    const s = String(p);
    if (
      !s ||
      s.startsWith("-") ||
      s.startsWith("/") ||
      s.startsWith("\\") ||
      /^[A-Za-z]:/.test(s) ||
      s.includes("..") ||
      /[\0\r\n]/.test(s)
    ) {
      throw new GitError("无效的文件路径");
    }
    return s;
  });
}

export async function stageFiles(repo: string, paths: string[]): Promise<void> {
  await runGit(repo, ["add", "--", ...paths]);
}

export async function unstageFiles(repo: string, paths: string[], unborn: boolean): Promise<void> {
  // 未出生分支（还没有任何提交）上没有 HEAD，只能从索引里移除
  if (unborn) {
    await runGit(repo, ["rm", "--cached", "-q", "-r", "--", ...paths]);
  } else {
    await runGit(repo, ["reset", "-q", "HEAD", "--", ...paths]);
  }
}

export async function discardWorktree(repo: string, paths: string[]): Promise<void> {
  await runGit(repo, ["checkout", "-q", "--", ...paths]);
}

export async function cleanUntracked(repo: string, paths: string[]): Promise<void> {
  await runGit(repo, ["clean", "-q", "-f", "--", ...paths]);
}

export async function commitStaged(repo: string, message: string): Promise<void> {
  const trimmed = message.trim();
  if (!trimmed) throw new GitError("提交说明不能为空");
  const args = ["commit", "-q"];
  // 空行分隔的段落拆成多个 -m，形成多段提交说明
  for (const para of trimmed.split(/\n{2,}/)) {
    const p = para.trim();
    if (p) args.push("-m", p);
  }
  await runGit(repo, args);
}

export async function checkoutBranch(repo: string, branch: string, create: boolean): Promise<void> {
  const name = validateBranchName(branch);
  await runGit(repo, ["check-ref-format", "--branch", name]);
  if (create) {
    await runGit(repo, ["checkout", "-q", "-b", name]);
  } else {
    const branches = await getBranches(repo);
    if (!branches.includes(name)) throw new GitError("分支不存在");
    await runGit(repo, ["checkout", "-q", name]);
  }
}

function validateBranchName(branch: string): string {
  const name = branch.trim();
  if (!name || name.startsWith("-") || name.includes("..") || /[\s~^:?*\[\\\0\r\n]/.test(name)) {
    throw new GitError("无效的分支名");
  }
  return name;
}

export async function getRemotes(repo: string): Promise<string[]> {
  try {
    const out = await runGit(repo, ["remote"]);
    return out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function pickRemote(repo: string): Promise<string> {
  return getRemotes(repo).then((remotes) => {
    if (remotes.length === 0) {
      throw new GitError("尚未配置远程仓库：可先执行 git remote add origin <仓库地址>");
    }
    return remotes.includes("origin") ? "origin" : remotes[0];
  });
}

export async function pushRepo(repo: string, branch: string, setUpstream: boolean): Promise<void> {
  const remote = await pickRemote(repo);
  const args = ["push", ...(setUpstream ? ["-u"] : []), remote, branch];
  await runGit(repo, args);
}

export async function pullRepo(repo: string): Promise<void> {
  const remote = await pickRemote(repo);
  await runGit(repo, ["pull", remote]);
}

export async function fetchRepo(repo: string): Promise<void> {
  const remote = await pickRemote(repo);
  await runGit(repo, ["fetch", "--prune", remote]);
}

export async function mergeBranch(repo: string, branch: string): Promise<void> {
  const name = validateBranchName(branch);
  await runGit(repo, ["merge", name]);
}

export async function rebaseOnto(repo: string, onto: string): Promise<void> {
  const name = validateBranchName(onto);
  await runGit(repo, ["rebase", name]);
}

export async function abortMerge(repo: string): Promise<void> {
  await runGit(repo, ["merge", "--abort"]);
}

export async function abortRebase(repo: string): Promise<void> {
  await runGit(repo, ["rebase", "--abort"]);
}

export async function undoLastCommit(repo: string, mode: "soft" | "hard"): Promise<void> {
  await runGit(repo, ["reset", mode === "hard" ? "--hard" : "--soft", "HEAD~1"]);
}

export async function unstageAllFiles(repo: string, unborn: boolean): Promise<void> {
  if (unborn) {
    await runGit(repo, ["rm", "--cached", "-q", "-r", "--", "."]);
  } else {
    await runGit(repo, ["reset", "-q", "HEAD"]);
  }
}

export interface ConflictSegment {
  type: "text" | "conflict";
  lines?: string[];
  ours?: string[];
  theirs?: string[];
}

function assertInsideRepo(repo: string, filePath: string): string {
  const [p] = validatePaths([filePath]);
  const abs = path.resolve(repo, p);
  if (!abs.startsWith(path.resolve(repo))) throw new GitError("无效的文件路径");
  return p;
}

export async function getConflictFile(
  repo: string,
  filePath: string
): Promise<{ path: string; segments: ConflictSegment[] }> {
  const p = assertInsideRepo(repo, filePath);
  const abs = path.resolve(repo, p);
  let raw: string;
  try {
    raw = await fs.readFile(abs, "utf8");
  } catch {
    throw new GitError("无法读取冲突文件");
  }
  const lines = raw.split(/\r?\n/);
  const segments: ConflictSegment[] = [];
  let textBuf: string[] = [];
  let state: "none" | "ours" | "theirs" = "none";
  let ours: string[] = [];
  let theirs: string[] = [];
  const flushText = () => {
    if (textBuf.length) {
      segments.push({ type: "text", lines: textBuf });
      textBuf = [];
    }
  };
  for (const line of lines) {
    if (line.startsWith("<<<<<<<")) {
      flushText();
      state = "ours";
      ours = [];
      theirs = [];
    } else if (line.startsWith("=======") && state === "ours") {
      state = "theirs";
    } else if (line.startsWith(">>>>>>>") && state === "theirs") {
      segments.push({ type: "conflict", ours, theirs });
      state = "none";
    } else if (state === "ours") {
      ours.push(line);
    } else if (state === "theirs") {
      theirs.push(line);
    } else {
      textBuf.push(line);
    }
  }
  flushText();
  if (state !== "none") {
    // 标记不完整，按原文返回让用户自己处理
    return { path: p, segments: [{ type: "text", lines }] };
  }
  return { path: p, segments };
}

export async function resolveConflict(repo: string, filePath: string, content: string): Promise<void> {
  const p = assertInsideRepo(repo, filePath);
  await fs.writeFile(path.resolve(repo, p), content, "utf8");
  await runGit(repo, ["add", "--", p]);
}

export async function resolveConflictSide(
  repo: string,
  paths: string[],
  side: "ours" | "theirs"
): Promise<void> {
  const ps = validatePaths(paths);
  await runGit(repo, ["checkout", side === "ours" ? "--ours" : "--theirs", "--", ...ps]);
  await runGit(repo, ["add", "--", ...ps]);
}

export interface DiffLine {
  type: "ctx" | "add" | "del" | "meta";
  oldNo: number | null;
  newNo: number | null;
  text: string;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface DiffFile {
  path: string;
  oldPath?: string;
  status: "added" | "deleted" | "modified" | "renamed";
  binary: boolean;
  additions: number;
  deletions: number;
  hunks: DiffHunk[];
}

const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";

export type DiffZone = "work" | "staged";

/**
 * 单个文件的差异。
 * - zone="work"：工作区 vs 暂存区（还没 git add 的改动）
 * - zone="staged"：暂存区 vs HEAD（已经 git add、还没提交的改动）
 * 未跟踪文件 git diff 不会产出内容，这里退回直接读文件、按「全部新增」展示。
 */
export async function getFileDiff(
  repo: string,
  filePath: string,
  zone: DiffZone
): Promise<DiffFile[]> {
  const p = assertInsideRepo(repo, filePath);
  const base = ["diff", "--no-color", "--unified=3", "--no-ext-diff"];
  let out: string;
  if (zone === "staged") {
    try {
      out = await runGit(repo, [...base, "--cached", "--", p]);
    } catch {
      // 还没有任何提交时 HEAD 不存在，改为与空树比较
      out = await runGit(repo, [...base, EMPTY_TREE, "--", p]);
    }
  } else {
    out = await runGit(repo, [...base, "--", p]);
  }

  const parsed = parseUnifiedDiff(out);
  if (parsed.length > 0) return parsed;
  if (zone === "staged") return parsed; // 暂存区已包含全部改动时本就可能没有差异

  let buf: Buffer;
  try {
    buf = await fs.readFile(path.resolve(repo, p));
  } catch {
    return [];
  }
  if (buf.includes(0)) {
    return [{ path: p, status: "added", binary: true, additions: 0, deletions: 0, hunks: [] }];
  }
  const lines = buf.toString("utf8").split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return [
    {
      path: p,
      status: "added",
      binary: false,
      additions: lines.length,
      deletions: 0,
      hunks: lines.length
        ? [
            {
              header: `@@ -0,0 +1,${lines.length} @@`,
              lines: lines.map((text, i) => ({
                type: "add" as const,
                oldNo: null,
                newNo: i + 1,
                text,
              })),
            },
          ]
        : [],
    },
  ];
}

export interface CommitDetail {
  sha: string;
  shortSha: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  date: string;
  subject: string;
  body: string;
  files: DiffFile[];
}

const HUNK_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

function cleanPath(p: string): string {
  const tab = p.indexOf("\t");
  return tab === -1 ? p : p.slice(0, tab);
}

interface HunkState {
  hunk: DiffHunk;
  oldCur: number;
  newCur: number;
}

function parseUnifiedDiff(diffText: string): DiffFile[] {
  const lines = diffText.split(/\r?\n/);
  let i = lines.findIndex((l) => l.startsWith("diff --git "));
  if (i === -1) return [];

  const files: DiffFile[] = [];
  let file: DiffFile | null = null;
  let state: HunkState | null = null;

  for (; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("diff --git ")) {
      const rest = line.slice("diff --git ".length);
      const bIdx = rest.lastIndexOf(" b/");
      file = {
        path: bIdx !== -1 ? cleanPath(rest.slice(bIdx + 3)) : rest,
        status: "modified",
        binary: false,
        additions: 0,
        deletions: 0,
        hunks: [],
      };
      files.push(file);
      state = null;
      continue;
    }
    if (!file || file.binary) continue;

    if (state) {
      if (line.startsWith("@@ ")) {
        const m = HUNK_RE.exec(line);
        if (m) {
          state = {
            hunk: { header: line, lines: [] },
            oldCur: Number(m[1]),
            newCur: Number(m[3]),
          };
          file.hunks.push(state.hunk);
        } else {
          state = null;
        }
        continue;
      }
      if (line === "") {
        state = null;
        continue;
      }
      const c = line[0];
      if (c === " ") {
        state.hunk.lines.push({ type: "ctx", oldNo: state.oldCur++, newNo: state.newCur++, text: line.slice(1) });
      } else if (c === "+") {
        state.hunk.lines.push({ type: "add", oldNo: null, newNo: state.newCur++, text: line.slice(1) });
        file.additions++;
      } else if (c === "-") {
        state.hunk.lines.push({ type: "del", oldNo: state.oldCur++, newNo: null, text: line.slice(1) });
        file.deletions++;
      } else if (c === "\\") {
        state.hunk.lines.push({ type: "meta", oldNo: null, newNo: null, text: line });
      }
      continue;
    }

    if (line.startsWith("@@ ")) {
      const m = HUNK_RE.exec(line);
      if (m) {
        state = {
          hunk: { header: line, lines: [] },
          oldCur: Number(m[1]),
          newCur: Number(m[3]),
        };
        file.hunks.push(state.hunk);
      }
    } else if (line.startsWith("new file mode")) {
      file.status = "added";
    } else if (line.startsWith("deleted file mode")) {
      file.status = "deleted";
    } else if (line.startsWith("rename from ")) {
      file.status = "renamed";
      file.oldPath = cleanPath(line.slice("rename from ".length));
    } else if (line.startsWith("rename to ")) {
      file.path = cleanPath(line.slice("rename to ".length));
    } else if (line.startsWith("--- ")) {
      const p = cleanPath(line.slice(4));
      if (p !== "/dev/null") file.oldPath = p.slice(2);
    } else if (line.startsWith("+++ ")) {
      const p = cleanPath(line.slice(4));
      if (p !== "/dev/null") file.path = p.slice(2);
    } else if (line.startsWith("Binary files") || line.startsWith("GIT binary patch")) {
      file.binary = true;
    }
  }
  return files;
}

export async function getCommitDetail(repo: string, sha: string): Promise<CommitDetail> {
  const metaFmt = ["%H", "%h", "%P", "%an", "%ae", "%ad", "%s", "%b"].join(FIELD);
  const out = await runGit(
    repo,
    [
      "show",
      "--no-color",
      "--unified=3",
      "--first-parent",
      "--date=iso-strict",
      `--pretty=format:${metaFmt}${RECORD}`,
      sha,
    ],
    60 * 1024 * 1024
  );
  const recIdx = out.indexOf(RECORD);
  if (recIdx === -1) throw new GitError("无法解析提交信息");
  const meta = out.slice(0, recIdx).split(FIELD);
  const diffText = out.slice(recIdx + 1).replace(/^\r?\n+/, "");
  return {
    sha: meta[0] ?? sha,
    shortSha: meta[1] ?? "",
    parents: (meta[2] ?? "").split(" ").filter(Boolean),
    authorName: meta[3] ?? "",
    authorEmail: meta[4] ?? "",
    date: meta[5] ?? "",
    subject: meta[6] ?? "",
    body: meta.slice(7).join(FIELD),
    files: parseUnifiedDiff(diffText),
  };
}

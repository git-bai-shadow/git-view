export interface Ref {
  name: string;
  type: "head" | "remote" | "tag" | "other";
  isHead: boolean;
}

export interface Commit {
  sha: string;
  shortSha: string;
  parents: string[];
  authorName: string;
  authorEmail: string;
  date: string;
  subject: string;
  refs: Ref[];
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

export interface WorkFile {
  path: string;
  origPath?: string;
  staged: "added" | "modified" | "deleted" | "renamed" | null;
  unstaged: "modified" | "deleted" | null;
  untracked: boolean;
  conflict?: string;
}

export interface ConflictSegment {
  type: "text" | "conflict";
  lines?: string[];
  ours?: string[];
  theirs?: string[];
}

export interface LessonStep {
  goal: string;
  hint: string;
}

export interface LessonInfo {
  id: string;
  title: string;
  intro: string;
  anim: "branch" | "merge" | "rebase" | null;
  stepCount: number;
  steps: LessonStep[];
}

export type SandboxLesson = LessonInfo;

export interface LessonCheck {
  pass: boolean;
  step: number;
  detail: string;
}

export interface PresetCmd {
  id: string;
  group: "日常" | "保存现场" | "继续 / 中止";
  label: string;
  desc: string;
  cmd: string;
  danger: boolean;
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

export interface RepoInfo {
  path: string;
  name: string;
  branch: string | null;
}

export interface RecentRepo {
  path: string;
  name: string;
  ts: number;
}

export interface DirListing {
  path: string;
  parent: string | null;
  dirs: string[];
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("无法连接本地服务，请确认 server 已启动（npm run dev）");
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // 非 JSON 响应
  }
  if (!res.ok) throw new Error(data?.error || `请求失败（HTTP ${res.status}）`);
  return data as T;
}

const enc = encodeURIComponent;

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export type FileAction = "stage" | "unstage" | "discard" | "clean";

export const api = {
  recents: () => req<{ recents: RecentRepo[] }>("/api/repos"),
  openRepo: (path: string) => req<{ repo: RepoInfo }>("/api/repos/open", post({ path })),
  listDir: (path: string) => req<DirListing>(`/api/fs?path=${enc(path)}`),
  graph: (repo: string, limit = 500) =>
    req<{ commits: Commit[] }>(`/api/graph?repo=${enc(repo)}&limit=${limit}`),
  status: (repo: string) => req<{ status: StatusInfo }>(`/api/status?repo=${enc(repo)}`),
  commit: (repo: string, sha: string) =>
    req<{ commit: CommitDetail }>(`/api/commit?repo=${enc(repo)}&sha=${enc(sha)}`),
  files: (repo: string) => req<{ files: WorkFile[] }>(`/api/files?repo=${enc(repo)}`),
  diff: (repo: string, path: string, zone: "work" | "staged") =>
    req<{ files: DiffFile[] }>(`/api/diff?repo=${enc(repo)}&path=${enc(path)}&zone=${zone}`),
  branches: (repo: string) => req<{ branches: string[] }>(`/api/branches?repo=${enc(repo)}`),
  act: (repo: string, action: FileAction, paths: string[], unborn = false) =>
    req<{ ok: boolean }>(`/api/actions/${action}`, post({ repo, paths, unborn })),
  commitMsg: (repo: string, message: string) =>
    req<{ ok: boolean }>("/api/actions/commit", post({ repo, message })),
  checkout: (repo: string, branch: string, create: boolean) =>
    req<{ ok: boolean }>("/api/actions/checkout", post({ repo, branch, create })),
  push: (repo: string) => req<{ ok: boolean }>("/api/actions/push", post({ repo })),
  pull: (repo: string) => req<{ ok: boolean }>("/api/actions/pull", post({ repo })),
  fetch: (repo: string) => req<{ ok: boolean }>("/api/actions/fetch", post({ repo })),
  merge: (repo: string, branch: string) =>
    req<{ ok: boolean }>("/api/actions/merge", post({ repo, branch })),
  rebase: (repo: string, onto: string) =>
    req<{ ok: boolean }>("/api/actions/rebase", post({ repo, onto })),
  abortMerge: (repo: string) => req<{ ok: boolean }>("/api/actions/abort-merge", post({ repo })),
  abortRebase: (repo: string) => req<{ ok: boolean }>("/api/actions/abort-rebase", post({ repo })),
  undoCommit: (repo: string, mode: "soft" | "hard") =>
    req<{ ok: boolean }>("/api/actions/undo-commit", post({ repo, mode })),
  unstageAll: (repo: string, unborn: boolean) =>
    req<{ ok: boolean }>("/api/actions/unstage-all", post({ repo, unborn })),
  conflict: (repo: string, path: string) =>
    req<{ path: string; segments: ConflictSegment[] }>(
      `/api/conflict?repo=${enc(repo)}&path=${enc(path)}`
    ),
  resolve: (repo: string, path: string, content: string) =>
    req<{ ok: boolean }>("/api/actions/resolve", post({ repo, path, content })),
  resolveSide: (repo: string, paths: string[], side: "ours" | "theirs") =>
    req<{ ok: boolean }>("/api/actions/resolve-side", post({ repo, paths, side })),
  lessons: () => req<{ lessons: LessonInfo[] }>("/api/lessons"),
  sandboxCreate: (lessonId: string) =>
    req<{ repoPath: string; lesson: LessonInfo }>("/api/sandbox/create", post({ lessonId })),
  sandboxCheck: (lessonId: string, repoPath: string) =>
    req<LessonCheck>("/api/sandbox/check", post({ lessonId, repoPath })),
  presets: () => req<{ presets: PresetCmd[] }>("/api/presets"),
  runPreset: (repo: string, id: string) =>
    req<{ ok: boolean; output: string | null }>("/api/actions/preset", post({ repo, id })),
};

import { create } from "zustand";
import {
  api,
  type Commit,
  type CommitDetail,
  type FileAction,
  type RepoInfo,
  type RecentRepo,
  type SandboxLesson,
  type StatusInfo,
  type WorkFile,
} from "./api";

export interface JournalEntry {
  id: number;
  cmd: string;
  ok: boolean;
  msg?: string;
}

export interface LessonState {
  def: SandboxLesson;
  repoPath: string;
  stepIndex: number;
  status: "active" | "done";
  checking: boolean;
  detail: string | null;
}

interface AppState {
  repo: RepoInfo | null;
  status: StatusInfo | null;
  commits: Commit[];
  files: WorkFile[];
  branches: string[];
  journal: JournalEntry[];
  graphLoading: boolean;
  selectedSha: string | null;
  detail: CommitDetail | null;
  detailLoading: boolean;
  error: string | null;
  recents: RecentRepo[];
  lesson: LessonState | null;

  loadRecents: () => Promise<void>;
  openRepo: (path: string) => Promise<void>;
  closeRepo: () => void;
  refresh: () => Promise<void>;
  selectCommit: (sha: string | null) => void;
  setError: (msg: string | null) => void;
  gitAction: (cmd: string, fn: (repo: string) => Promise<unknown>) => Promise<boolean>;
  runFileAction: (action: FileAction, paths: string[], cmd: string, unborn?: boolean) => Promise<void>;
  commitStaged: (message: string, cmd: string) => Promise<boolean>;
  checkoutBranch: (branch: string, create: boolean, cmd: string) => Promise<boolean>;
  addJournal: (entry: Omit<JournalEntry, "id">) => void;
  startLesson: (lessonId: string) => Promise<void>;
  checkLesson: () => Promise<void>;
  resetLesson: () => Promise<void>;
  exitLesson: () => void;
}

let journalSeq = 1;

export const useStore = create<AppState>()((set, get) => ({
  repo: null,
  status: null,
  commits: [],
  files: [],
  branches: [],
  journal: [],
  graphLoading: false,
  selectedSha: null,
  detail: null,
  detailLoading: false,
  error: null,
  recents: [],
  lesson: null,

  loadRecents: async () => {
    try {
      const { recents } = await api.recents();
      set({ recents });
    } catch {
      // 忽略，最近列表不影响主流程
    }
  },

  openRepo: async (path) => {
    // 清掉上一个仓库的数据，避免加载期间闪现旧内容
    set({
      error: null,
      graphLoading: true,
      status: null,
      commits: [],
      files: [],
      branches: [],
      selectedSha: null,
      detail: null,
      detailLoading: false,
    });
    try {
      const { repo } = await api.openRepo(path);
      set({ repo });
      await get().refresh();
    } catch (err: any) {
      set({ error: err?.message ?? "打开仓库失败", graphLoading: false });
    }
  },

  closeRepo: () =>
    set({
      repo: null,
      status: null,
      commits: [],
      files: [],
      branches: [],
      selectedSha: null,
      detail: null,
      detailLoading: false,
      error: null,
      lesson: null, // 离开当前仓库即退出课程上下文
    }),

  refresh: async () => {
    const repo = get().repo;
    if (!repo) return;
    set({ graphLoading: true, error: null });
    try {
      const [graph, status, files, branches] = await Promise.all([
        api.graph(repo.path),
        api.status(repo.path),
        api.files(repo.path),
        api.branches(repo.path),
      ]);
      set({
        commits: graph.commits,
        status: status.status,
        files: files.files,
        branches: branches.branches,
        graphLoading: false,
      });
    } catch (err: any) {
      set({ error: err?.message ?? "加载提交历史失败", graphLoading: false });
    }
  },

  selectCommit: (sha) => {
    set({ selectedSha: sha, detail: null, detailLoading: !!sha });
    const repo = get().repo;
    if (!sha || !repo) return;
    api
      .commit(repo.path, sha)
      .then(({ commit }) => {
        if (get().selectedSha === sha) set({ detail: commit, detailLoading: false });
      })
      .catch((err) => {
        if (get().selectedSha === sha) {
          set({ detailLoading: false, error: err?.message ?? "加载提交详情失败" });
        }
      });
  },

  setError: (msg) => set({ error: msg }),

  gitAction: async (cmd, fn) => {
    const repo = get().repo;
    if (!repo) return false;
    try {
      await fn(repo.path);
      get().addJournal({ cmd, ok: true });
      await get().refresh();
      return true;
    } catch (err: any) {
      const msg = err?.message ?? "操作失败";
      get().addJournal({ cmd, ok: false, msg });
      set({ error: msg });
      // 失败也可能改变了仓库状态（如合并冲突），刷新让界面反映现状
      await get().refresh();
      return false;
    }
  },

  runFileAction: async (action, paths, cmd, unborn = false) => {
    const repo = get().repo;
    if (!repo) return;
    try {
      await api.act(repo.path, action, paths, unborn);
      get().addJournal({ cmd, ok: true });
      await get().refresh();
    } catch (err: any) {
      const msg = err?.message ?? "操作失败";
      get().addJournal({ cmd, ok: false, msg });
      set({ error: msg });
      await get().refresh();
    }
  },

  commitStaged: async (message, cmd) => {
    const repo = get().repo;
    if (!repo) return false;
    try {
      await api.commitMsg(repo.path, message);
      get().addJournal({ cmd, ok: true });
      await get().refresh();
      return true;
    } catch (err: any) {
      const msg = err?.message ?? "提交失败";
      get().addJournal({ cmd, ok: false, msg });
      set({ error: msg });
      return false;
    }
  },

  checkoutBranch: async (branch, create, cmd) => {
    const repo = get().repo;
    if (!repo) return false;
    try {
      await api.checkout(repo.path, branch, create);
      get().addJournal({ cmd, ok: true });
      await get().refresh();
      return true;
    } catch (err: any) {
      const msg = err?.message ?? "切换分支失败";
      get().addJournal({ cmd, ok: false, msg });
      set({ error: msg });
      return false;
    }
  },

  addJournal: (entry) =>
    set({ journal: [{ ...entry, id: journalSeq++ }, ...get().journal].slice(0, 12) }),

  startLesson: async (lessonId) => {
    set({ error: null, graphLoading: true });
    try {
      const { repoPath } = await api.sandboxCreate(lessonId);
      const { lessons } = await api.lessons();
      const def = lessons.find((l) => l.id === lessonId);
      if (!def) throw new Error("课程不存在");
      set({
        repo: { path: repoPath, name: def.title, branch: null },
        lesson: {
          def,
          repoPath,
          stepIndex: 0,
          status: "active",
          checking: false,
          detail: null,
        },
        journal: [],
      });
      await get().refresh();
    } catch (err: any) {
      set({ error: err?.message ?? "创建教学沙盒失败", graphLoading: false });
    }
  },

  checkLesson: async () => {
    const lesson = get().lesson;
    if (!lesson || lesson.checking) return;
    set({ lesson: { ...lesson, checking: true, detail: null } });
    try {
      const result = await api.sandboxCheck(lesson.def.id, lesson.repoPath);
      const cur = get().lesson;
      if (!cur || cur.def.id !== lesson.def.id) return;
      if (result.pass) {
        set({ lesson: { ...cur, status: "done", checking: false, detail: result.detail } });
      } else {
        const stepIndex = Math.max(cur.stepIndex, Math.min(result.step, cur.def.stepCount - 1));
        set({ lesson: { ...cur, stepIndex, checking: false, detail: result.detail } });
      }
      await get().refresh();
    } catch (err: any) {
      const cur = get().lesson;
      if (cur) set({ lesson: { ...cur, checking: false, detail: err?.message ?? "检查失败" } });
    }
  },

  resetLesson: async () => {
    const lesson = get().lesson;
    if (!lesson) return;
    await get().startLesson(lesson.def.id);
  },

  exitLesson: () => {
    set({ lesson: null });
    get().closeRepo();
  },
}));

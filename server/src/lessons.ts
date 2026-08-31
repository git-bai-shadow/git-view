import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GitError, getStatus, getWorkFiles, runGit } from "./git.js";

const sandboxRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../data/sandbox"
);

async function git(repo: string, args: string[]): Promise<string> {
  return runGit(repo, args);
}

async function write(repo: string, rel: string, content: string): Promise<void> {
  const abs = path.join(repo, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf8");
}

async function commitAll(repo: string, msg: string): Promise<void> {
  await git(repo, ["add", "-A"]);
  await git(repo, ["commit", "-q", "-m", msg]);
}

async function freshRepo(dir: string): Promise<void> {
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  await git(dir, ["init", "-q", "-b", "main"]);
  await git(dir, ["config", "user.name", "学员"]);
  await git(dir, ["config", "user.email", "learner@git-view.local"]);
}

export interface LessonStep {
  goal: string;
  hint: string;
}

export interface LessonDef {
  id: string;
  title: string;
  intro: string;
  anim?: "branch" | "merge" | "rebase";
  steps: LessonStep[];
  setup: (repo: string) => Promise<void>;
  check: (repo: string) => Promise<{ pass: boolean; step: number; detail: string }>;
}

async function commitCount(repo: string, range: string[] = ["HEAD"]): Promise<number> {
  const out = await git(repo, ["rev-list", "--count", ...range]);
  return Number(out.trim()) || 0;
}

async function currentBranch(repo: string): Promise<string> {
  try {
    return (await git(repo, ["symbolic-ref", "--short", "HEAD"])).trim();
  } catch {
    return "(detached)";
  }
}

async function isAncestor(repo: string, a: string, b: string): Promise<boolean> {
  try {
    await git(repo, ["merge-base", "--is-ancestor", a, b]);
    return true;
  } catch {
    return false;
  }
}

export const LESSONS: LessonDef[] = [
  {
    id: "commit",
    title: "第一课 · 提交：给项目拍快照",
    intro:
      "commit（提交）就是给整个项目拍一张快照，以后随时可以回到任何一张。节奏永远是三步：修改 → 暂存 → 提交。左边的历史图会实时长出新节点。",
    steps: [
      { goal: "新建或修改一个文件（比如 hello.txt），在工作区点「暂存」", hint: "等价命令：git add hello.txt" },
      { goal: "在提交框写一句说明，点「提交」", hint: "等价命令：git commit -m \"说明\"" },
      { goal: "再重复两轮「修改 → 暂存 → 提交」，攒够 3 个提交", hint: "提交说明写清楚「做了什么」，未来的你会感谢现在的你" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n\n在这里随便练，弄坏了点「重置本课」就好。\n");
      await commitAll(repo, "初始提交");
    },
    async check(repo) {
      const n = await commitCount(repo);
      const clean = (await getWorkFiles(repo)).length === 0;
      const made = Math.max(n - 1, 0); // setup 已含 1 个初始提交
      return {
        pass: made >= 3 && clean,
        step: Math.min(made, 3),
        detail: `你已完成 ${made} 个提交${clean ? "，工作区干净" : "，还有未处理的变化"}`,
      };
    },
  },
  {
    id: "branch",
    title: "第二课 · 分支：平行的世界",
    intro:
      "分支是从当前时刻分出去的一条平行时间线。在分支里大胆改，主线毫发无伤。玩坏了随时切回来。",
    anim: "branch",
    steps: [
      { goal: "点「切换分支」→ 在「新建分支并切换」输入 feature，点「创建并切换」", hint: "等价命令：git checkout -b feature" },
      { goal: "观察左边：提交图分叉了！左上角徽章应显示 ⎇ feature", hint: "你现在的所有改动都只发生在 feature 世界里" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n");
      await commitAll(repo, "初始提交");
      await write(repo, "app.txt", "v1\n");
      await commitAll(repo, "添加 app.txt");
    },
    async check(repo) {
      const cur = await currentBranch(repo);
      return { pass: cur === "feature", step: cur === "feature" ? 2 : 0, detail: `当前分支：${cur}` };
    },
  },
  {
    id: "branch-commit",
    title: "第三课 · 在分支上工作",
    intro: "分支的意义在于隔离开发：功能在分支上一点点提交，成熟之后再回到主线。",
    steps: [
      { goal: "用「切换分支」切到 feature 分支", hint: "等价命令：git checkout feature" },
      { goal: "在 feature 里修改文件并提交一次", hint: "节奏不变：修改 → 暂存 → 提交" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n");
      await commitAll(repo, "初始提交");
      await write(repo, "app.txt", "v1\n");
      await commitAll(repo, "添加 app.txt");
      await git(repo, ["branch", "feature"]);
    },
    async check(repo) {
      const cur = await currentBranch(repo);
      const ahead = cur === "feature" ? await commitCount(repo, ["main..feature"]) : 0;
      return {
        pass: cur === "feature" && ahead >= 1,
        step: cur === "feature" ? Math.min(1 + ahead, 2) : 0,
        detail: `当前分支：${cur}，feature 领先 main ${ahead} 个提交`,
      };
    },
  },
  {
    id: "merge",
    title: "第四课 · 合并：把支线接回主线",
    intro:
      "功能做完了，用 merge 把 feature 的成果接回 main。git 会自动把两条线的改动合到一起。",
    anim: "merge",
    steps: [
      { goal: "确认当前在 main 分支（不在就用「切换分支」切回来）", hint: "合并永远是把别人合并进「当前所在」的分支" },
      { goal: "打开「切换分支」，在 feature 那一行点「合并」", hint: "等价命令：git merge feature" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n");
      await commitAll(repo, "初始提交");
      await write(repo, "app.txt", "v1\n");
      await commitAll(repo, "添加 app.txt");
      await git(repo, ["checkout", "-q", "-b", "feature"]);
      await write(repo, "feature.txt", "feature 的功能\n");
      await commitAll(repo, "feature：新功能");
      await git(repo, ["checkout", "-q", "main"]);
    },
    async check(repo) {
      const cur = await currentBranch(repo);
      const merged = await isAncestor(repo, "feature", "main");
      return {
        pass: cur === "main" && merged,
        step: merged ? 2 : 0,
        detail: `当前分支：${cur}，feature ${merged ? "已" : "尚未"}并入 main`,
      };
    },
  },
  {
    id: "conflict",
    title: "第五课 · 冲突：两个人改了同一行",
    intro:
      "两条分支改了同一个文件的同一处，git 不知道听谁的，就会标出冲突让你裁决。别怕，冲突是安全的：git 把两个版本都摆给你看。",
    anim: "merge",
    steps: [
      { goal: "把 feature 合并进 main（「切换分支」→ feature 行「合并」），会出现冲突提示", hint: "git 会说：产生冲突" },
      { goal: "在左侧红色「合并冲突」区点开 content.txt", hint: "绿色是「我的」，蓝色是「对方的」" },
      { goal: "每个冲突块点「用我的」或「用对方的」，然后点「标记已解决并暂存」", hint: "git add content.txt" },
      { goal: "在提交框写说明并「提交」，完成这次合并", hint: "解决完冲突的提交会自动成为一次合并提交" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n");
      await commitAll(repo, "初始提交");
      await write(repo, "content.txt", "第一行：共同起点\n");
      await commitAll(repo, "共同内容");
      await git(repo, ["checkout", "-q", "-b", "feature"]);
      await write(repo, "content.txt", "第一行：feature 改的\n");
      await commitAll(repo, "feature：改第一行");
      await git(repo, ["checkout", "-q", "main"]);
      await write(repo, "content.txt", "第一行：main 改的\n");
      await commitAll(repo, "main：改第一行");
    },
    async check(repo) {
      const cur = await currentBranch(repo);
      const st = await getStatus(repo);
      const conflicts = (await getWorkFiles(repo)).filter((f) => f.conflict);
      let parents = 1;
      if (cur !== "(detached)" && !st.unborn) {
        const out = await git(repo, ["rev-list", "--parents", "-n", "1", "HEAD"]);
        parents = out.trim().split(" ").length - 1;
      }
      const pass = cur === "main" && conflicts.length === 0 && parents === 2;
      let step = 0;
      if (conflicts.length > 0) step = 1;
      else if (st.merging) step = 3;
      else if (parents === 2) step = 4;
      return {
        pass,
        step,
        detail: `当前分支：${cur}，剩余冲突 ${conflicts.length} 个，HEAD 父提交 ${parents} 个`,
      };
    },
  },
  {
    id: "rebase",
    title: "第六课 · 变基：把历史捋成一条线",
    intro:
      "rebase（变基）是 merge 的另一种收尾方式：把你的提交「搬」到主线最新提交的后面，历史变成一条直线，没有合并气泡。",
    anim: "rebase",
    steps: [
      { goal: "切到 feature 分支", hint: "变基的是「当前分支」，先站对位置" },
      { goal: "「切换分支」→ main 那一行点「变基」", hint: "等价命令：git rebase main" },
      { goal: "切回 main，把 feature「合并」进来——这次会快速前进，历史是直线", hint: "git merge feature（fast-forward）" },
    ],
    async setup(repo) {
      await write(repo, "README.md", "# git 练习场\n");
      await commitAll(repo, "初始提交");
      await write(repo, "base.txt", "共同起点\n");
      await commitAll(repo, "共同起点");
      await git(repo, ["checkout", "-q", "-b", "feature"]);
      await write(repo, "feature.txt", "feature 的提交\n");
      await commitAll(repo, "feature：独立提交");
      await git(repo, ["checkout", "-q", "main"]);
      await write(repo, "main.txt", "main 的提交\n");
      await commitAll(repo, "main：独立提交");
    },
    async check(repo) {
      const cur = await currentBranch(repo);
      const merged = await isAncestor(repo, "feature", "main");
      const merges = await commitCount(repo, ["--merges", "main"]);
      const linear = merges === 0;
      return {
        pass: cur === "main" && merged && linear,
        step: merged && linear ? 3 : 0,
        detail: `当前分支：${cur}，feature ${merged ? "已并入" : "未并入"} main，历史${linear ? "是直线" : "中存在合并提交"}`,
      };
    },
  },
];

export function listLessons() {
  return LESSONS.map(({ id, title, intro, anim, steps }) => ({
    id,
    title,
    intro,
    anim: anim ?? null,
    stepCount: steps.length,
    steps: steps.map((s) => ({ goal: s.goal, hint: s.hint })),
  }));
}

export function getLesson(id: string): LessonDef {
  const def = LESSONS.find((l) => l.id === id);
  if (!def) throw new GitError("课程不存在");
  return def;
}

function assertSandboxPath(repoPath: string): string {
  const abs = path.resolve(String(repoPath ?? "").trim());
  if (!abs.startsWith(sandboxRoot)) throw new GitError("只能在教学沙盒仓库中执行此操作");
  return abs;
}

export async function createSandbox(lessonId: string): Promise<{ repoPath: string }> {
  const def = getLesson(lessonId);
  // 清理同一课程的旧沙盒
  try {
    const dirs = await fs.readdir(sandboxRoot);
    await Promise.all(
      dirs
        .filter((d) => d.startsWith(`${lessonId}-`))
        .map((d) => fs.rm(path.join(sandboxRoot, d), { recursive: true, force: true }))
    );
  } catch {
    // 目录还不存在，忽略
  }
  const dir = path.join(sandboxRoot, `${lessonId}-${Date.now()}`);
  await freshRepo(dir);
  await def.setup(dir);
  return { repoPath: dir };
}

export async function checkSandbox(
  lessonId: string,
  repoPath: string
): Promise<{ pass: boolean; step: number; detail: string }> {
  const def = getLesson(lessonId);
  const dir = assertSandboxPath(repoPath);
  return def.check(dir);
}

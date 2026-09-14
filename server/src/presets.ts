import { GitError, runGit } from "./git.js";

// 常用命令白名单：前端「常用命令」面板只能执行这里登记过的命令，
// 不提供任意命令执行，避免把本地服务变成远程 shell。
export interface PresetCmd {
  id: string;
  group: "日常" | "保存现场" | "继续 / 中止";
  label: string;
  desc: string;
  cmd: string; // 展示用的等价命令
  danger: boolean;
  args: string[];
  /** c 选项插在 git 命令前（如 rebase --continue 需要跳过编辑器） */
  preConfig?: string[];
}

export const PRESET_COMMANDS: PresetCmd[] = [
  {
    id: "pull",
    group: "日常",
    label: "拉取并合并",
    desc: "把远程的新提交下载下来并合并到当前分支（git pull）",
    cmd: "git pull",
    danger: false,
    args: ["pull"],
  },
  {
    id: "fetch",
    group: "日常",
    label: "仅获取远程更新",
    desc: "下载远程的新提交但不合并，安全（git fetch --prune）",
    cmd: "git fetch --prune",
    danger: false,
    args: ["fetch", "--prune", "--all"],
  },
  {
    id: "push",
    group: "日常",
    label: "推送当前分支",
    desc: "把本地提交上传到远程（git push）",
    cmd: "git push",
    danger: false,
    args: ["push"],
  },
  {
    id: "remote-v",
    group: "日常",
    label: "查看远程地址",
    desc: "显示已配置的远程仓库地址（git remote -v）",
    cmd: "git remote -v",
    danger: false,
    args: ["remote", "-v"],
  },
  {
    id: "stash",
    group: "保存现场",
    label: "收起当前修改",
    desc: "把工作区里未提交的修改暂时收起来，工作区变干净（git stash -u，含未跟踪文件）",
    cmd: "git stash -u",
    danger: false,
    args: ["stash", "-u"],
  },
  {
    id: "stash-pop",
    group: "保存现场",
    label: "恢复收起的修改",
    desc: "把最近收起的修改放回工作区（git stash pop）",
    cmd: "git stash pop",
    danger: false,
    args: ["stash", "pop"],
  },
  {
    id: "stash-list",
    group: "保存现场",
    label: "查看收起列表",
    desc: "看当前收起了几份现场（git stash list）",
    cmd: "git stash list",
    danger: false,
    args: ["stash", "list"],
  },
  {
    id: "stash-drop",
    group: "保存现场",
    label: "丢弃最近一份现场",
    desc: "永久删除最近收起的那份修改（git stash drop），删除后无法找回",
    cmd: "git stash drop",
    danger: true,
    args: ["stash", "drop"],
  },
  {
    id: "rebase-continue",
    group: "继续 / 中止",
    label: "继续变基",
    desc: "冲突解决并暂存后，继续执行剩下的变基步骤（git rebase --continue）",
    cmd: "git rebase --continue",
    danger: false,
    args: ["rebase", "--continue"],
    preConfig: ["core.editor=true"],
  },
  {
    id: "rebase-skip",
    group: "继续 / 中止",
    label: "跳过当前提交",
    desc: "变基时跳过当前这个提交（git rebase --skip），该提交不会出现在新历史上",
    cmd: "git rebase --skip",
    danger: true,
    args: ["rebase", "--skip"],
  },
  {
    id: "rebase-abort",
    group: "继续 / 中止",
    label: "中止变基",
    desc: "放弃变基，仓库回到变基开始前的状态（git rebase --abort）",
    cmd: "git rebase --abort",
    danger: false,
    args: ["rebase", "--abort"],
  },
  {
    id: "merge-abort",
    group: "继续 / 中止",
    label: "中止合并",
    desc: "放弃合并，仓库回到合并开始前的状态（git merge --abort）",
    cmd: "git merge --abort",
    danger: false,
    args: ["merge", "--abort"],
  },
  {
    id: "clean-fd",
    group: "保存现场",
    label: "清空全部未跟踪文件",
    desc: "删除所有未跟踪的文件和空目录（git clean -fd），删除后无法找回",
    cmd: "git clean -fd",
    danger: true,
    args: ["clean", "-fd"],
  },
];

const BY_ID = new Map(PRESET_COMMANDS.map((c) => [c.id, c]));

export function listPresetCommands() {
  return PRESET_COMMANDS.map(({ id, group, label, desc, cmd, danger }) => ({
    id,
    group,
    label,
    desc,
    cmd,
    danger,
  }));
}

/** 执行白名单命令；只读命令返回输出文本，写操作返回空输出 */
export async function runPreset(repo: string, id: string): Promise<string> {
  const def = BY_ID.get(String(id ?? ""));
  if (!def) throw new GitError("未知命令");
  const out = await runGit(repo, [
    ...(def.preConfig ? ["-c", ...def.preConfig] : []),
    ...def.args,
  ]);
  return out.trim();
}

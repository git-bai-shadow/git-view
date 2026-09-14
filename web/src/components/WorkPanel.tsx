import { useState } from "react";
import { api, type WorkFile } from "../api";
import { useStore } from "../store";
import { BranchDialog } from "./BranchDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import { ConflictDialog } from "./ConflictDialog";
import { FileDiffDialog } from "./FileDiffDialog";

const STATE_BADGE = {
  added: { label: "新增", cls: "border-[#3fb950]/40 bg-[#3fb950]/15 text-[#7ee787]" },
  modified: { label: "修改", cls: "border-[#e3b341]/40 bg-[#e3b341]/12 text-[#e3b341]" },
  deleted: { label: "删除", cls: "border-[#f85149]/40 bg-[#f85149]/12 text-[#ff7b72]" },
  renamed: { label: "重命名", cls: "border-[#a371f7]/40 bg-[#a371f7]/15 text-[#d2a8ff]" },
} as const;

const UNTRACKED_BADGE = { label: "未跟踪", cls: "border-white/20 bg-white/8 text-white/60" };
const CONFLICT_BADGE = { label: "冲突", cls: "border-[#ff7b72]/50 bg-[#ff7b72]/18 text-[#ffa8a2]" };

type FileActionKind = "unstage" | "stage" | "discard" | "clean";

interface Confirm {
  title: string;
  desc: string;
  cmd: string;
  run: () => Promise<boolean | void>;
}

function FileRow({
  file,
  zone,
  onAction,
  onOpenConflict,
  onOpenDiff,
}: {
  file: WorkFile;
  zone: "staged" | "work";
  onAction: (kind: FileActionKind, file: WorkFile) => void;
  onOpenConflict: (path: string) => void;
  onOpenDiff: (path: string) => void;
}) {
  const badge =
    zone === "staged"
      ? STATE_BADGE[file.staged ?? "modified"]
      : file.conflict
        ? CONFLICT_BADGE
        : file.untracked
          ? UNTRACKED_BADGE
          : STATE_BADGE[file.unstaged ?? "modified"];
  const path = file.origPath ? `${file.origPath} → ${file.path}` : file.path;

  const btn =
    "shrink-0 rounded-full border border-white/15 bg-white/8 px-2 py-0.5 text-[10px] text-white/75 transition hover:border-white/35 hover:bg-white/15";
  const btnDanger =
    "shrink-0 rounded-full border border-[#ff7b72]/40 bg-[#ff7b72]/10 px-2 py-0.5 text-[10px] text-[#ffc9c4] transition hover:border-[#ff7b72]/70 hover:bg-[#ff7b72]/20";

  return (
    <div className="group flex items-center gap-1.5 rounded-lg px-2 py-1 transition hover:bg-white/6">
      <span className={`gbadge shrink-0 !px-1.5 !py-0 !text-[10px] ${badge.cls}`}>{badge.label}</span>
      {file.conflict ? (
        <button
          className="min-w-0 flex-1 truncate text-left font-mono text-[11px] text-[#ffa8a2] hover:underline"
          title="点击打开冲突向导"
          onClick={() => onOpenConflict(file.path)}
        >
          {path}
        </button>
      ) : (
        <button
          className="min-w-0 flex-1 truncate text-left font-mono text-[11px] text-white/65 transition hover:text-white hover:underline"
          title={`${path}（点击查看差异）`}
          onClick={() => onOpenDiff(file.path)}
        >
          {path}
        </button>
      )}
      <span className="flex shrink-0 items-center gap-1">
        {file.conflict ? (
          <button className={btn} onClick={() => onOpenConflict(file.path)}>
            解决
          </button>
        ) : zone === "staged" ? (
          <>
            <button className={btn} onClick={() => onOpenDiff(file.path)} title="查看这段改动的差异">
              查看差异
            </button>
            <button
              className={btn}
              title={`git reset HEAD -- ${file.path}`}
              onClick={() => onAction("unstage", file)}
            >
              取消暂存
            </button>
          </>
        ) : (
          <>
            <button className={btn} onClick={() => onOpenDiff(file.path)} title="查看这段改动的差异">
              查看差异
            </button>
            <button
              className={btn}
              title={`git add ${file.path}`}
              onClick={() => onAction("stage", file)}
            >
              暂存
            </button>
            {!file.untracked && (
              <button
                className={btnDanger}
                title={`git checkout -- ${file.path}（丢弃未提交修改）`}
                onClick={() => onAction("discard", file)}
              >
                丢弃
              </button>
            )}
            {file.untracked && (
              <button
                className={btnDanger}
                title={`git clean -f -- ${file.path}（永久删除文件）`}
                onClick={() => onAction("clean", file)}
              >
                删除
              </button>
            )}
          </>
        )}
      </span>
    </div>
  );
}

function Section({ title, count, hint, children }: { title: string; count?: number; hint?: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/8 p-3">
      <div className="mb-1.5 text-xs font-medium text-white/55">
        {title}
        {count !== undefined && `（${count}）`}
      </div>
      {children}
      {hint && <div className="mt-1 px-2 font-mono text-[10px] text-white/25">{hint}</div>}
    </div>
  );
}

export function WorkPanel() {
  const status = useStore((s) => s.status);
  const files = useStore((s) => s.files);
  const journal = useStore((s) => s.journal);
  const runFileAction = useStore((s) => s.runFileAction);
  const commitStaged = useStore((s) => s.commitStaged);
  const gitAction = useStore((s) => s.gitAction);
  const unborn = !!status?.unborn;

  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [branchDialog, setBranchDialog] = useState(false);
  const [conflictPath, setConflictPath] = useState<string | null>(null);
  const [diffFile, setDiffFile] = useState<{ path: string; zone: "work" | "staged" } | null>(null);

  const conflictFiles = files.filter((f) => f.conflict);
  const stagedFiles = files.filter((f) => f.staged);
  const workFiles = files.filter((f) => !f.conflict && (f.unstaged || f.untracked));
  const hasRemote = (status?.remotes.length ?? 0) > 0;
  const remoteName = status?.remotes.includes("origin") ? "origin" : status?.remotes[0];
  // 合并进行中时，即使暂存区看起来是空的（解决结果恰好与 HEAD 一致），也要允许提交来完成合并
  const mergeFinishing = !!status?.merging && conflictFiles.length === 0;
  const canCommit = stagedFiles.length > 0 || mergeFinishing;

  const onAction = (kind: FileActionKind, file: WorkFile) => {
    if (kind === "unstage") {
      runFileAction("unstage", [file.path], `git reset HEAD -- ${file.path}`, unborn);
    } else if (kind === "stage") {
      runFileAction("stage", [file.path], `git add ${file.path}`);
    } else if (kind === "discard") {
      setConfirm({
        title: "丢弃未提交的修改",
        desc: `将永久丢弃「${file.path}」在工作区的修改，恢复到暂存区/上一次提交的状态。此操作无法撤销。`,
        cmd: `git checkout -- ${file.path}`,
        run: () => runFileAction("discard", [file.path], `git checkout -- ${file.path}`),
      });
    } else if (kind === "clean") {
      setConfirm({
        title: "删除未跟踪文件",
        desc: `将永久删除未跟踪文件「${file.path}」。它从未被 git 记录过，删除后无法找回。`,
        cmd: `git clean -f -- ${file.path}`,
        run: () => runFileAction("clean", [file.path], `git clean -f -- ${file.path}`),
      });
    }
  };

  const doCommit = async () => {
    const message = msg.trim();
    if (!message || stagedFiles.length === 0 || busy) return;
    setBusy(true);
    const firstLine = message.split("\n")[0];
    const ok = await commitStaged(message, `git commit -m "${firstLine}"`);
    setBusy(false);
    if (ok) setMsg("");
  };

  return (
    <div className="glass-soft flex w-80 shrink-0 flex-col rounded-2xl">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-white/10 px-3">
        {status?.branch && (
          <span className="gbadge border-[#3fb950]/40 bg-[#3fb950]/12 text-[#7ee787]">
            ⎇ {status.branch}
          </span>
        )}
        {!!(status?.ahead || status?.behind) && (
          <span className="text-[11px] text-white/50">
            ↑{status!.ahead} ↓{status!.behind}
          </span>
        )}
        <span className="flex-1" />
        <button onClick={() => setBranchDialog(true)} className="gbtn !px-2.5 !py-1 !text-[11px]">
          分支 ⌄
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {/* 合并冲突 */}
        {conflictFiles.length > 0 && (
          <div className="glass-danger m-3 rounded-xl p-3">
            <div className="text-xs font-semibold text-[#ffa8a2]">
              ⚔ 合并冲突（{conflictFiles.length} 个文件）
            </div>
            <p className="mt-1 text-[11px] leading-4 text-white/55">
              点开文件，逐块选择保留哪个版本；都解决并提交后冲突才算结束。
            </p>
            <div className="mt-2 space-y-1">
              {conflictFiles.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setConflictPath(f.path)}
                  className="glass-inset flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono text-[11px] text-[#ffc9c4] transition hover:border-[#ff7b72]/50"
                >
                  <span className="min-w-0 flex-1 truncate">{f.path}</span>
                  <span className="ml-2 shrink-0 text-[10px] opacity-70">解决 →</span>
                </button>
              ))}
            </div>
            {status?.merging && (
              <button
                className="gbtn gbtn-danger mt-2 !py-1 !text-[11px]"
                onClick={() =>
                  setConfirm({
                    title: "中止合并",
                    desc: "放弃这次合并，仓库回到合并前的状态。已解决的冲突也会被丢弃。",
                    cmd: "git merge --abort",
                    run: () => gitAction("git merge --abort", (r) => api.abortMerge(r)),
                  })
                }
              >
                中止合并（回到合并前）
              </button>
            )}
          </div>
        )}
        {status?.rebasing && (
          <div className="glass-danger m-3 rounded-xl p-3">
            <div className="text-xs font-semibold text-[#ffa8a2]">⚔ 变基进行中</div>
            <p className="mt-1 text-[11px] leading-4 text-white/55">
              变基会一个一个地重放提交，遇到冲突就停下来等你裁决。冲突文件在下面点开解决并暂存后，
              点「继续」接着重放剩下的提交。
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                className="gbtn !px-2.5 !py-1 !text-[11px]"
                disabled={conflictFiles.length > 0}
                title={
                  conflictFiles.length > 0
                    ? "还有冲突文件没解决，先把它们都解决并暂存"
                    : "git rebase --continue"
                }
                onClick={() =>
                  gitAction("git rebase --continue", (r) => api.runPreset(r, "rebase-continue"))
                }
              >
                继续 git rebase --continue
              </button>
              {conflictFiles.length > 0 && (
                <span className="self-center text-[10px] text-[#ffd479]">
                  还有 {conflictFiles.length} 个冲突待解决
                </span>
              )}
              <button
                className="gbtn gbtn-danger !px-2.5 !py-1 !text-[11px]"
                title="git rebase --skip（当前这个提交不会出现在新历史上）"
                onClick={() =>
                  setConfirm({
                    title: "跳过当前提交",
                    desc: "跳过变基当前停留的这个提交，它的改动不会出现在新历史上。想保留改动请不要跳过。",
                    cmd: "git rebase --skip",
                    run: () =>
                      gitAction("git rebase --skip", (r) => api.runPreset(r, "rebase-skip")),
                  })
                }
              >
                跳过本次提交
              </button>
              <button
                className="gbtn gbtn-danger !px-2.5 !py-1 !text-[11px]"
                title="git rebase --abort"
                onClick={() =>
                  setConfirm({
                    title: "中止变基",
                    desc: "放弃这次变基，仓库回到开始变基之前的状态。已完成的部分会被撤销。",
                    cmd: "git rebase --abort",
                    run: () =>
                      gitAction("git rebase --abort", (r) => api.runPreset(r, "rebase-abort")),
                  })
                }
              >
                中止变基（回到起点）
              </button>
            </div>
          </div>
        )}

        {/* 提交框 */}
        <div className="border-b border-white/8 p-3">
          <textarea
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) doCommit();
            }}
            rows={2}
            placeholder="提交说明（commit message）…&#10;Ctrl+Enter 快速提交"
            className="ginput resize-y !text-xs leading-5"
          />
          <div
            className="mt-1 truncate font-mono text-[10px] text-white/30"
            title={`git commit -m "${msg.split("\n")[0] ?? ""}"`}
          >
            git commit -m &quot;{msg.split("\n")[0] || "…"}&quot;
          </div>
          <button
            onClick={doCommit}
            disabled={busy || !canCommit || !msg.trim()}
            className="gbtn gbtn-primary mt-2 w-full !rounded-xl"
          >
            {busy
              ? "提交中…"
              : stagedFiles.length > 0
                ? `提交（${stagedFiles.length} 个文件）`
                : mergeFinishing
                  ? "完成合并提交"
                  : "提交"}
          </button>
          {stagedFiles.length === 0 && !mergeFinishing && (
            <div className="mt-1 text-[10px] text-white/30">暂存区为空，先在下方「工作区」点「暂存」</div>
          )}
          {mergeFinishing && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#ffd479]/30 bg-[#ffd479]/8 px-2.5 py-1.5">
              <span className="text-[10px] leading-4 text-[#ffd479]">
                冲突已解决，写句说明提交即可完成合并
              </span>
              <button
                className="gbtn gbtn-danger shrink-0 !px-2 !py-0.5 !text-[10px]"
                onClick={() =>
                  setConfirm({
                    title: "中止合并",
                    desc: "放弃这次合并，仓库回到合并前的状态。",
                    cmd: "git merge --abort",
                    run: () => gitAction("git merge --abort", (r) => api.abortMerge(r)),
                  })
                }
              >
                中止合并
              </button>
            </div>
          )}
        </div>

        {/* 暂存区 */}
        <Section title="暂存区" count={stagedFiles.length} hint="git add 暂存 · git reset HEAD 取消">
          {stagedFiles.length === 0 ? (
            <div className="px-2 py-1 text-[11px] text-white/30">没有已暂存的文件</div>
          ) : (
            stagedFiles.map((f) => (
              <FileRow
                key={`s-${f.path}`}
                file={f}
                zone="staged"
                onAction={onAction}
                onOpenConflict={setConflictPath}
                onOpenDiff={(p) => setDiffFile({ path: p, zone: "staged" })}
              />
            ))
          )}
        </Section>

        {/* 工作区 */}
        <Section title="工作区" count={workFiles.length} hint="丢弃 = checkout -- · 删除 = clean -f">
          {workFiles.length === 0 ? (
            <div className="px-2 py-1 text-[11px] text-white/30">工作区干净，没有待处理的修改 🎉</div>
          ) : (
            workFiles.map((f) => (
              <FileRow
                key={`w-${f.path}`}
                file={f}
                zone="work"
                onAction={onAction}
                onOpenConflict={setConflictPath}
                onOpenDiff={(p) => setDiffFile({ path: p, zone: "work" })}
              />
            ))
          )}
        </Section>

        {/* 远程 */}
        {hasRemote && (
          <Section title={`远程 · ${remoteName}`} hint="push 会带上 -u 建立跟踪（首次推送）">
            <div className="flex flex-wrap gap-1.5">
              <button
                className="gbtn !px-2.5 !py-1 !text-[11px]"
                title={`git pull ${remoteName}`}
                onClick={() => gitAction(`git pull ${remoteName}`, (r) => api.pull(r))}
              >
                拉取 pull
              </button>
              <button
                className="gbtn !px-2.5 !py-1 !text-[11px]"
                title={`git fetch --prune ${remoteName}`}
                onClick={() => gitAction(`git fetch --prune ${remoteName}`, (r) => api.fetch(r))}
              >
                获取 fetch
              </button>
              <button
                className="gbtn !px-2.5 !py-1 !text-[11px]"
                disabled={unborn || !status?.branch}
                title={`git push${status?.upstream ? "" : " -u"}（推送到远程）`}
                onClick={() => gitAction(`git push`, (r) => api.push(r))}
              >
                推送 push{!!(status?.ahead || status?.behind) ? ` ↑${status!.ahead} ↓${status!.behind}` : ""}
              </button>
            </div>
          </Section>
        )}
        {!hasRemote && (
          <Section title="远程">
            <div className="px-2 py-1 text-[11px] text-white/30">
              这个仓库还没有配置远程（git remote add origin …），push/pull 将在这里出现
            </div>
          </Section>
        )}

        {/* 救援 */}
        <Section title="救援" hint="危险操作都会先让你确认后果">
          <div className="flex flex-wrap gap-1.5">
            <button
              className="gbtn !px-2.5 !py-1 !text-[11px]"
              disabled={unborn || stagedFiles.length === 0}
              title="git reset（取消全部暂存，文件内容不动）"
              onClick={() =>
                setConfirm({
                  title: "取消全部暂存",
                  desc: "暂存区里的所有文件都会退回工作区，文件内容不会丢失。",
                  cmd: "git reset HEAD",
                  run: () => gitAction("git reset HEAD", (r) => api.unstageAll(r, unborn)),
                })
              }
            >
              取消全部暂存
            </button>
            <button
              className="gbtn !px-2.5 !py-1 !text-[11px]"
              disabled={unborn}
              title="git reset --soft HEAD~1（撤销最近一次提交，改动回到暂存区）"
              onClick={() =>
                setConfirm({
                  title: "撤销最近一次提交（保留修改）",
                  desc: "最近一次提交会从历史里移除，它的全部改动会回到暂存区，可以改完重新提交。",
                  cmd: "git reset --soft HEAD~1",
                  run: () => gitAction("git reset --soft HEAD~1", (r) => api.undoCommit(r, "soft")),
                })
              }
            >
              撤销上次提交（保留修改）
            </button>
            <button
              className="gbtn gbtn-danger !px-2.5 !py-1 !text-[11px]"
              disabled={unborn}
              title="git reset --hard HEAD~1（危险：改动会一起消失）"
              onClick={() =>
                setConfirm({
                  title: "撤销最近一次提交（彻底丢弃）",
                  desc: "最近一次提交连同它的全部改动都会被永久丢弃，无法恢复。除非确定不要了，否则请用左边「保留修改」的版本。",
                  cmd: "git reset --hard HEAD~1",
                  run: () => gitAction("git reset --hard HEAD~1", (r) => api.undoCommit(r, "hard")),
                })
              }
            >
              撤销上次提交（丢弃）
            </button>
          </div>
        </Section>

        {/* 最近命令 */}
        <Section title="最近命令">
          {journal.length === 0 ? (
            <div className="px-2 py-1 text-[11px] text-white/30">
              你在这里执行的每个操作，都会以真实 git 命令的形式记录在这里
            </div>
          ) : (
            journal.map((j) => (
              <div key={j.id} className="px-2 py-1">
                <div className="flex items-start gap-1.5">
                  <span className={j.ok ? "text-[#7ee787]" : "text-[#ff7b72]"}>{j.ok ? "✓" : "✗"}</span>
                  <code className="min-w-0 flex-1 break-all font-mono text-[10px] leading-4 text-white/60">
                    {j.cmd}
                  </code>
                </div>
                {!j.ok && j.msg && <div className="pl-4 text-[10px] text-[#ffa8a2]">{j.msg}</div>}
              </div>
            ))
          )}
        </Section>
      </div>

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          desc={confirm.desc}
          cmd={confirm.cmd}
          onOk={() => {
            const run = confirm.run;
            setConfirm(null);
            run();
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {branchDialog && <BranchDialog onClose={() => setBranchDialog(false)} />}
      {conflictPath && <ConflictDialog path={conflictPath} onClose={() => setConflictPath(null)} />}
      {diffFile && (
        <FileDiffDialog
          path={diffFile.path}
          initialZone={diffFile.zone}
          onClose={() => setDiffFile(null)}
        />
      )}
    </div>
  );
}

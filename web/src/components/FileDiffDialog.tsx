import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api, type DiffFile } from "../api";
import { useStore } from "../store";
import { ConfirmDialog } from "./ConfirmDialog";
import { FilePatch } from "./DiffView";

type Zone = "work" | "staged";

/**
 * 工作区 / 暂存区里单个文件的差异预览。
 * 提交前就能看清改了什么，不必先提交再从历史里回看。
 */
export function FileDiffDialog({
  path,
  initialZone = "work",
  onClose,
}: {
  path: string;
  initialZone?: Zone;
  onClose: () => void;
}) {
  const repo = useStore((s) => s.repo);
  const unborn = !!useStore((s) => s.status?.unborn);
  const runFileAction = useStore((s) => s.runFileAction);
  const [zone, setZone] = useState<Zone>(initialZone);
  const [files, setFiles] = useState<DiffFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ title: string; desc: string; cmd: string; run: () => void } | null>(
    null
  );

  useEffect(() => {
    if (!repo) return;
    setFiles(null);
    setError(null);
    api
      .diff(repo.path, path, zone)
      .then(({ files: list }) => setFiles(list))
      .catch((err) => setError(err?.message ?? "读取差异失败"));
  }, [repo, path, zone]);

  const act = async (cmdbuild: string, kind: "stage" | "unstage" | "discard") => {
    if (busy) return;
    setBusy(true);
    await runFileAction(kind, [path], cmdbuild, unborn);
    setBusy(false);
    onClose();
  };

  const zoneHint =
    zone === "work"
      ? "工作区 vs 暂存区：还没 git add 的改动"
      : "暂存区 vs 上一次提交：已 git add、还没 commit 的改动";

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass anim-fade-up flex max-h-[85vh] w-[860px] max-w-full flex-col rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold">
              <span className="mr-1.5 text-white/45">差异 ·</span>
              <span className="font-mono text-[13px]">{path}</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-white/45">{zoneHint}</p>
          </div>
          <button className="ml-3 text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="flex shrink-0 gap-2 border-b border-white/10 px-6 py-3">
          <button
            className={`gbtn !py-1 !text-[11px] ${zone === "work" ? "gbtn-primary" : ""}`}
            onClick={() => setZone("work")}
          >
            工作区改动
          </button>
          <button
            className={`gbtn !py-1 !text-[11px] ${zone === "staged" ? "gbtn-primary" : ""}`}
            onClick={() => setZone("staged")}
          >
            已暂存的改动
          </button>
          <span className="flex-1" />
          {zone === "work" ? (
            <>
              <button
                className="gbtn !py-1 !text-[11px]"
                disabled={busy}
                onClick={() => act(`git add ${path}`, "stage")}
                title={`git add ${path}`}
              >
                暂存 git add
              </button>
              <button
                className="gbtn gbtn-danger !py-1 !text-[11px]"
                disabled={busy}
                onClick={() =>
                  setConfirm({
                    title: "丢弃未提交的修改",
                    desc: `将永久丢弃「${path}」在工作区的修改，恢复到暂存区/上一次提交的状态。此操作无法撤销。`,
                    cmd: `git checkout -- ${path}`,
                    run: () => act(`git checkout -- ${path}`, "discard"),
                  })
                }
                title={`git checkout -- ${path}`}
              >
                丢弃 git checkout
              </button>
            </>
          ) : (
            <button
              className="gbtn !py-1 !text-[11px]"
              disabled={busy}
              onClick={() => act(`git reset HEAD -- ${path}`, "unstage")}
              title={`git reset HEAD -- ${path}`}
            >
              取消暂存 git reset
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-5">
          {error && <div className="glass-danger rounded-xl px-3 py-2 text-xs text-[#ffc9c4]">{error}</div>}
          {!files && !error && (
            <div className="py-10 text-center text-sm text-white/45">读取差异…</div>
          )}
          {files && files.length === 0 && (
            <div className="py-10 text-center text-sm text-white/45">
              这里没有可显示的差异
              <div className="mt-1 text-[11px] text-white/30">
                改动可能只存在于另一个区域，试试切换上面的「工作区改动 / 已暂存的改动」
              </div>
            </div>
          )}
          {files && files.length > 0 && (
            <div className="space-y-3">
              {files.map((f, i) => (
                <FilePatch key={`${f.path}-${i}`} file={f} />
              ))}
            </div>
          )}
        </div>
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
    </div>,
    document.body
  );
}

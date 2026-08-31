import { useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api";
import { useStore } from "../store";

export function BranchDialog({ onClose }: { onClose: () => void }) {
  const branches = useStore((s) => s.branches);
  const status = useStore((s) => s.status);
  const checkoutBranch = useStore((s) => s.checkoutBranch);
  const gitAction = useStore((s) => s.gitAction);
  const dirty = useStore((s) => s.files.some((f) => f.staged || f.unstaged));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const current = status?.branch ?? "";

  const doCheckout = async (branch: string, create: boolean) => {
    if (busy) return;
    setBusy(true);
    setErr(null);
    const cmd = create ? `git checkout -b ${branch}` : `git checkout ${branch}`;
    const ok = await checkoutBranch(branch, create, cmd);
    setBusy(false);
    if (ok) onClose();
    else setErr("切换失败，详见错误提示");
  };

  const doMerge = async (branch: string) => {
    if (busy) return;
    setBusy(true);
    const ok = await gitAction(`git merge ${branch}`, (repo) => api.merge(repo, branch));
    setBusy(false);
    if (ok) onClose();
  };

  const doRebase = async (onto: string) => {
    if (busy) return;
    setBusy(true);
    const ok = await gitAction(`git rebase ${onto}`, (repo) => api.rebase(repo, onto));
    setBusy(false);
    if (ok) onClose();
  };

  // backdrop-filter 的祖先会改变 fixed 定位的参照物，用 Portal 挂到 body 保证全屏居中
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass anim-fade-up w-[480px] max-w-full rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">分支</h3>
          <button className="text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        {dirty && (
          <div className="glass-inset mb-3 rounded-xl border-[#ffd479]/30 px-3 py-2 text-xs leading-5 text-[#ffd479]">
            工作区有未提交的修改。切换分支时 git 会尝试把它们带到目标分支，若与目标分支冲突则会拒绝切换。
          </div>
        )}

        <div className="glass-inset max-h-56 overflow-auto rounded-xl">
          {branches.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-white/35">还没有本地分支</div>
          )}
          {branches.map((b) => (
            <div key={b} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition hover:bg-white/8">
              <span className="min-w-0 flex-1 truncate font-mono">
                {b === current && <span className="mr-1 text-[#7ee787]">✓</span>}
                {b}
              </span>
              {b !== current ? (
                <>
                  <button
                    disabled={busy}
                    title={`把 ${b} 合并进当前分支（git merge ${b}）`}
                    onClick={() => doMerge(b)}
                    className="gbtn !px-2.5 !py-1 !text-[11px]"
                  >
                    合并
                  </button>
                  <button
                    disabled={busy}
                    title={`把当前分支变基到 ${b} 上（git rebase ${b}）`}
                    onClick={() => doRebase(b)}
                    className="gbtn !px-2.5 !py-1 !text-[11px]"
                  >
                    变基
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => doCheckout(b, false)}
                    className="gbtn !px-2.5 !py-1 !text-[11px]"
                  >
                    切换
                  </button>
                </>
              ) : (
                <span className="shrink-0 text-[11px] text-[#7ee787]">当前分支</span>
              )}
            </div>
          ))}
        </div>

        <div className="glass-inset mt-3 rounded-xl p-3">
          <div className="mb-2 text-xs text-white/55">新建分支并切换</div>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && name.trim() && doCheckout(name.trim(), true)}
              placeholder="例如 feature/search"
              className="ginput min-w-0 flex-1 font-mono !text-xs"
            />
            <button
              disabled={busy || !name.trim()}
              onClick={() => doCheckout(name.trim(), true)}
              className="gbtn gbtn-primary shrink-0"
            >
              创建并切换
            </button>
          </div>
          <div className="mt-2 font-mono text-[10px] text-white/35">
            等价命令：git checkout -b 新分支名（基于当前位置创建）
          </div>
        </div>

        {err && <div className="mt-3 text-xs text-[#ffa8a2]">{err}</div>}
      </div>
    </div>,
    document.body
  );
}

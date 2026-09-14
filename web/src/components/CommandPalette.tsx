import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api, type PresetCmd } from "../api";
import { useStore } from "../store";
import { ConfirmDialog } from "./ConfirmDialog";

const GROUPS: { key: PresetCmd["group"]; hint: string }[] = [
  { key: "日常", hint: "与远程仓库打交道的日常操作" },
  { key: "保存现场", hint: "stash：把没提交的修改先收起来，回头再放出来" },
  { key: "继续 / 中止", hint: "合并 / 变基进行到一半时的方向盘" },
];

// 常用命令面板：白名单里的高频 git 命令，点一下执行；
// 危险命令仍先弹确认，等价命令始终可见（所见即所学）
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const runPreset = useStore((s) => s.runPreset);
  const status = useStore((s) => s.status);
  const rebasing = useStore((s) => !!s.status?.rebasing);
  const [presets, setPresets] = useState<PresetCmd[] | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [pending, setPending] = useState<PresetCmd | null>(null);
  const [lastOutput, setLastOutput] = useState<{ cmd: string; out: string } | null>(null);

  useEffect(() => {
    api
      .presets()
      .then(({ presets: list }) => setPresets(list))
      .catch(() => setPresets([]));
  }, []);

  const run = async (c: PresetCmd) => {
    if (running || pending) return;
    setRunning(c.id);
    setLastOutput(null);
    // 只读命令（如 git remote -v / git stash list）的输出直接回填展示，无需重复执行
    const res = await runPreset(c);
    setRunning(null);
    if (res.ok && res.output) setLastOutput({ cmd: c.cmd, out: res.output });
  };

  const onPick = (c: PresetCmd) => {
    if (c.danger) setPending(c);
    else run(c);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass anim-fade-up flex max-h-[85vh] w-[560px] max-w-full flex-col rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold">⌨ 常用命令</h3>
            <p className="mt-0.5 text-[11px] text-white/45">
              点一下即可执行。带 ⚠ 的会先让你确认后果；等价命令都写在按钮上，看多了自然就会了。
            </p>
          </div>
          <button className="text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-auto p-5">
          {!presets && <div className="py-8 text-center text-sm text-white/45">加载命令列表…</div>}
          {presets &&
            GROUPS.map((g) => {
              const items = presets.filter((c) => c.group === g.key);
              if (items.length === 0) return null;
              return (
                <div key={g.key}>
                  <div className="mb-1.5 text-xs font-medium text-white/55">
                    {g.key}
                    <span className="ml-2 font-normal text-white/30">{g.hint}</span>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((c) => {
                      const highlighted =
                        (rebasing && (c.id.startsWith("rebase") || c.id === "merge-abort")) ||
                        (!!status?.merging && (c.id === "merge-abort" || c.id === "rebase-abort"));
                      return (
                        <div
                          key={c.id}
                          className={`glass-soft flex items-center gap-3 rounded-xl p-3 transition ${
                            highlighted ? "!border-[#ffd479]/50 shadow-[0_0_16px_rgba(255,212,121,0.15)]" : ""
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium">
                              {c.danger && <span className="mr-1 text-[#ffa8a2]">⚠</span>}
                              {c.label}
                              {highlighted && (
                                <span className="ml-2 rounded-full border border-[#ffd479]/50 bg-[#ffd479]/10 px-2 py-px text-[10px] text-[#ffd479]">
                                  当前状态适用
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] leading-4 text-white/45">{c.desc}</div>
                            <code className="mt-1 inline-block rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-[#ffd479]">
                              {c.cmd}
                            </code>
                          </div>
                          <button
                            disabled={!!running || !!pending}
                            onClick={() => onPick(c)}
                            className={`gbtn shrink-0 ${c.danger ? "gbtn-danger" : ""}`}
                          >
                            {running === c.id ? "执行中…" : "执行"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

          {lastOutput && (
            <div className="glass-inset rounded-xl p-3">
              <div className="mb-1 font-mono text-[10px] text-white/40">{lastOutput.cmd}</div>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-5 text-white/70">
                {lastOutput.out}
              </pre>
            </div>
          )}
        </div>
      </div>

      {pending && (
        <ConfirmDialog
          title={`执行「${pending.label}」`}
          desc={pending.desc}
          cmd={pending.cmd}
          okLabel="执行"
          onOk={() => {
            const c = pending;
            setPending(null);
            run(c);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </div>,
    document.body
  );
}

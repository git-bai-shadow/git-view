import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { api, type ConflictSegment } from "../api";
import { useStore } from "../store";

// 冲突解决向导：逐块选择保留「我的（HEAD）」还是「对方的」，然后写回并暂存
export function ConflictDialog({ path, onClose }: { path: string; onClose: () => void }) {
  const repo = useStore((s) => s.repo);
  const gitAction = useStore((s) => s.gitAction);
  const [segments, setSegments] = useState<ConflictSegment[] | null>(null);
  const [choices, setChoices] = useState<Record<number, "ours" | "theirs">>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!repo) return;
    api
      .conflict(repo.path, path)
      .then(({ segments: segs }) => setSegments(segs))
      .catch((err) => setError(err?.message ?? "读取冲突失败"));
  }, [repo, path]);

  const conflictIdx = useMemo(
    () => (segments ?? []).map((s, i) => (s.type === "conflict" ? i : -1)).filter((i) => i >= 0),
    [segments]
  );
  const allChosen = conflictIdx.every((i) => choices[i]);

  const content = useMemo(() => {
    if (!segments) return "";
    return segments
      .map((seg, i) => {
        if (seg.type === "text") return (seg.lines ?? []).join("\n");
        const pick = choices[i] ?? "ours";
        return ((pick === "ours" ? seg.ours : seg.theirs) ?? []).join("\n");
      })
      .join("\n");
  }, [segments, choices]);

  const markResolved = async () => {
    if (!repo || !allChosen || busy) return;
    setBusy(true);
    const ok = await gitAction(`git add ${path}（解决冲突后）`, (r) => api.resolve(r, path, content));
    setBusy(false);
    if (ok) onClose();
  };

  const chooseSideForAll = (side: "ours" | "theirs") => {
    const next: Record<number, "ours" | "theirs"> = {};
    for (const i of conflictIdx) next[i] = side;
    setChoices(next);
  };

  const oursName = "我的（当前分支）";
  const theirsName = "对方的（正在合并进来）";

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass anim-fade-up flex max-h-[85vh] w-[720px] max-w-full flex-col rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#ffa8a2]">⚔ 合并冲突 · {path}</h3>
            <p className="mt-0.5 text-[11px] text-white/45">
              绿色块是「我的」，蓝色块是「对方的」。每块选一边，也可以都看看再决定。
            </p>
          </div>
          <button className="text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-5">
          {error && <div className="glass-danger rounded-xl px-3 py-2 text-xs text-[#ffc9c4]">{error}</div>}
          {!segments && !error && <div className="py-8 text-center text-sm text-white/45">读取冲突内容…</div>}
          {segments && (
            <div className="space-y-3">
              {conflictIdx.length > 1 && (
                <div className="flex gap-2">
                  <button className="gbtn" onClick={() => chooseSideForAll("ours")}>
                    全部用我的
                  </button>
                  <button className="gbtn" onClick={() => chooseSideForAll("theirs")}>
                    全部用对方的
                  </button>
                </div>
              )}
              {segments.map((seg, i) => {
                if (seg.type === "text") {
                  return (
                    <pre
                      key={i}
                      className="glass-inset overflow-x-auto rounded-xl px-3 py-2 font-mono text-[11px] leading-5 text-white/50"
                    >
                      {(seg.lines ?? []).join("\n")}
                    </pre>
                  );
                }
                const choice = choices[i];
                return (
                  <div key={i} className="space-y-2">
                    <div
                      className={`overflow-hidden rounded-xl border transition ${
                        choice === "ours"
                          ? "border-[#3fb950]/70 shadow-[0_0_18px_rgba(63,185,80,0.25)]"
                          : "border-white/12 opacity-80"
                      }`}
                    >
                      <div className="flex items-center justify-between bg-[#3fb950]/15 px-3 py-1.5 text-[11px] text-[#7ee787]">
                        <span>⬤ {oursName}</span>
                        <button
                          onClick={() => setChoices((c) => ({ ...c, [i]: "ours" }))}
                          className={`gbtn !px-2.5 !py-0.5 !text-[10px] ${choice === "ours" ? "!border-[#3fb950]/70 !text-[#7ee787]" : ""}`}
                        >
                          {choice === "ours" ? "✓ 已选择" : "用我的"}
                        </button>
                      </div>
                      <pre className="overflow-x-auto bg-[#0a0f0a]/70 px-3 py-2 font-mono text-[11px] leading-5 text-[#aff5b4]">
                        {(seg.ours ?? []).join("\n") || "（空）"}
                      </pre>
                    </div>
                    <div
                      className={`overflow-hidden rounded-xl border transition ${
                        choice === "theirs"
                          ? "border-[#58a6ff]/70 shadow-[0_0_18px_rgba(88,166,255,0.25)]"
                          : "border-white/12 opacity-80"
                      }`}
                    >
                      <div className="flex items-center justify-between bg-[#58a6ff]/15 px-3 py-1.5 text-[11px] text-[#79c0ff]">
                        <span>⬤ {theirsName}</span>
                        <button
                          onClick={() => setChoices((c) => ({ ...c, [i]: "theirs" }))}
                          className={`gbtn !px-2.5 !py-0.5 !text-[10px] ${choice === "theirs" ? "!border-[#58a6ff]/70 !text-[#79c0ff]" : ""}`}
                        >
                          {choice === "theirs" ? "✓ 已选择" : "用对方的"}
                        </button>
                      </div>
                      <pre className="overflow-x-auto bg-[#0a0e16]/70 px-3 py-2 font-mono text-[11px] leading-5 text-[#a5d6ff]">
                        {(seg.theirs ?? []).join("\n") || "（空）"}
                      </pre>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
          <span className="text-[11px] text-white/40">
            {conflictIdx.length === 0
              ? "这个文件没有标准的冲突标记"
              : allChosen
                ? "所有冲突块已选择，可以标记解决"
                : `还有 ${conflictIdx.filter((i) => !choices[i]).length} 块未选择`}
          </span>
          <div className="flex gap-2">
            <button onClick={onClose} className="gbtn">
              稍后处理
            </button>
            <button
              disabled={!allChosen || busy || conflictIdx.length === 0}
              onClick={markResolved}
              className="gbtn gbtn-primary"
              title={`等价命令：写入文件后 git add ${path}`}
            >
              {busy ? "处理中…" : "标记已解决并暂存"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

import { useStore } from "../store";

export function Toolbar() {
  const repo = useStore((s) => s.repo);
  const graphLoading = useStore((s) => s.graphLoading);
  const refresh = useStore((s) => s.refresh);
  const closeRepo = useStore((s) => s.closeRepo);
  const inLesson = useStore((s) => !!s.lesson);

  return (
    <div className="glass-soft m-3 mb-0 flex h-12 shrink-0 items-center gap-3 rounded-2xl px-4">
      <span className="bg-gradient-to-r from-[#6ea8ff] to-[#b18cff] bg-clip-text text-sm font-bold text-transparent">
        git-view
      </span>
      <span className="h-4 w-px bg-white/15" />
      <span className="shrink-0 text-sm font-medium">{repo?.name}</span>
      <span className="min-w-0 truncate font-mono text-xs text-white/40">{repo?.path}</span>
      {inLesson && (
        <span className="gbadge border-[#a371f7]/50 bg-[#a371f7]/20 text-[#d2a8ff]">教学模式 · 沙盒仓库</span>
      )}
      <span className="flex-1" />
      <button onClick={() => refresh()} className="gbtn">
        {graphLoading ? "刷新中…" : "刷新"}
      </button>
      <button onClick={closeRepo} className="gbtn">
        切换仓库
      </button>
    </div>
  );
}

import { useStore } from "../store";

export function Toolbar({ onOpenPalette }: { onOpenPalette: () => void }) {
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
      <button
        onClick={onOpenPalette}
        className="gbtn"
        title="打开常用命令面板（Ctrl/Cmd + K）"
      >
        ⌘ 常用命令
        <kbd className="ml-1 rounded border border-white/20 bg-black/25 px-1 font-mono text-[10px] text-white/50">
          Ctrl+K
        </kbd>
      </button>
      <button onClick={() => refresh()} className="gbtn" title="重新读取仓库状态（快捷键 r）">
        {graphLoading ? "刷新中…" : "刷新"}
      </button>
      <button onClick={closeRepo} className="gbtn">
        切换仓库
      </button>
    </div>
  );
}

import { useEffect, useState } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { CommitDetail } from "./components/CommitDetail";
import { CommitGraphView } from "./components/CommitGraphView";
import { LessonBar } from "./components/LessonBar";
import { RepoPicker } from "./components/RepoPicker";
import { Toolbar } from "./components/Toolbar";
import { WorkPanel } from "./components/WorkPanel";
import { useStore } from "./store";

export default function App() {
  const repo = useStore((s) => s.repo);
  const commits = useStore((s) => s.commits);
  const selectedSha = useStore((s) => s.selectedSha);
  const graphLoading = useStore((s) => s.graphLoading);
  const error = useStore((s) => s.error);
  const setError = useStore((s) => s.setError);
  const selectCommit = useStore((s) => s.selectCommit);
  const refresh = useStore((s) => s.refresh);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Ctrl/Cmd+K 打开「常用命令」面板；同时兼顾部分键盘布局上的 Ctrl+/
  useEffect(() => {
    if (!repo) return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [repo]);

  // 用户在编辑器/命令行里改了仓库后回到本窗口时自动同步最新状态
  // 仓库打开期间定时轮询，外部改动也能在几秒内反映到界面上
  useEffect(() => {
    if (!repo) return;
    const onFocus = () => {
      if (document.visibilityState === "visible") refresh(true);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh(true);
    }, 15000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.clearInterval(timer);
    };
  }, [repo, refresh]);

  return (
    <div className="relative h-full">
      <div className="app-bg" />
      <div className="relative z-10 flex h-full flex-col">
        {!repo ? (
          <RepoPicker />
        ) : (
          <>
            <Toolbar onOpenPalette={() => setPaletteOpen(true)} />
            <LessonBar />
            {error && (
              <div className="glass-danger mx-3 mt-2 flex shrink-0 items-center justify-between rounded-xl px-4 py-2 text-xs text-[#ffc9c4]">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="ml-3 opacity-70 hover:opacity-100">
                  ✕
                </button>
              </div>
            )}
            <div className="flex min-h-0 flex-1 gap-3 p-3 pt-3">
              <WorkPanel />
              <CommitGraphView
                commits={commits}
                selectedSha={selectedSha}
                loading={graphLoading}
                onSelect={selectCommit}
              />
              <CommitDetail />
            </div>
          </>
        )}
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

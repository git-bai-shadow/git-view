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

  return (
    <div className="relative h-full">
      <div className="app-bg" />
      <div className="relative z-10 flex h-full flex-col">
        {!repo ? (
          <RepoPicker />
        ) : (
          <>
            <Toolbar />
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
    </div>
  );
}

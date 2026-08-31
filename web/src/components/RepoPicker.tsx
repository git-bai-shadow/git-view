import { useEffect, useState } from "react";
import { useStore } from "../store";
import { FolderBrowser } from "./FolderBrowser";
import { LessonPicker } from "./LessonPicker";

export function RepoPicker() {
  const recents = useStore((s) => s.recents);
  const error = useStore((s) => s.error);
  const openRepo = useStore((s) => s.openRepo);
  const loadRecents = useStore((s) => s.loadRecents);
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [lessonsOpen, setLessonsOpen] = useState(false);

  useEffect(() => {
    loadRecents();
  }, [loadRecents]);

  const submit = async () => {
    if (!path.trim() || busy) return;
    setBusy(true);
    await openRepo(path);
    setBusy(false);
  };

  return (
    <div className="flex h-full items-center justify-center overflow-auto p-6">
      <div className="anim-fade-up w-[580px] max-w-full">
        <div className="mb-8 text-center">
          <h1 className="bg-gradient-to-r from-[#6ea8ff] via-[#b18cff] to-[#ff9d6e] bg-clip-text text-4xl font-bold tracking-wide text-transparent">
            git-view
          </h1>
          <p className="mt-3 text-sm text-white/55">给新手的 Git 可视化工作台 · 看懂每一次提交</p>
        </div>

        <div className="glass rounded-3xl p-7">
          <label className="mb-2 block text-xs text-white/55">本地仓库路径</label>
          <div className="flex gap-2">
            <input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="例如 D:\projects\my-app"
              className="ginput min-w-0 flex-1"
            />
            <button onClick={() => setBrowserOpen(true)} className="gbtn shrink-0">
              浏览…
            </button>
            <button
              onClick={submit}
              disabled={busy || !path.trim()}
              className="gbtn gbtn-primary shrink-0"
            >
              {busy ? "打开中…" : "打开"}
            </button>
          </div>

          {error && (
            <div className="glass-danger mt-3 rounded-xl px-3 py-2 text-xs text-[#ffc9c4]">{error}</div>
          )}

          <button
            onClick={() => setLessonsOpen(true)}
            className="gbtn gbtn-primary mt-4 w-full !rounded-2xl !py-2.5 !text-[13px]"
          >
            🎓 教学模式 · 闯关学 Git（沙盒练习，零风险）
          </button>

          {recents.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 text-xs text-white/45">最近打开</div>
              <div className="space-y-1.5">
                {recents.map((r) => (
                  <button
                    key={r.path}
                    onClick={() => openRepo(r.path)}
                    className="glass-soft flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition hover:border-white/25 hover:bg-white/10"
                  >
                    <span className="shrink-0 font-medium">{r.name}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/40">
                      {r.path}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-white/35">
          数据只在本地处理，服务仅监听 127.0.0.1
        </p>
      </div>

      {browserOpen && (
        <FolderBrowser
          onPick={(p) => {
            setBrowserOpen(false);
            openRepo(p);
          }}
          onClose={() => setBrowserOpen(false)}
        />
      )}
      {lessonsOpen && <LessonPicker onClose={() => setLessonsOpen(false)} />}
    </div>
  );
}

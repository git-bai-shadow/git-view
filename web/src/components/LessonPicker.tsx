import { useEffect, useState } from "react";
import { api, type LessonInfo } from "../api";
import { useStore } from "../store";

export function LessonPicker({ onClose }: { onClose: () => void }) {
  const startLesson = useStore((s) => s.startLesson);
  const [lessons, setLessons] = useState<LessonInfo[] | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .lessons()
      .then(({ lessons: list }) => setLessons(list))
      .catch((err) => setError(err?.message ?? "读取课程失败"));
  }, []);

  const start = async (id: string) => {
    if (starting) return;
    setStarting(id);
    await startLesson(id);
    // 成功后 repo 会被设置，整个选择页随 App 切换消失；失败则留在弹窗显示错误
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass anim-fade-up flex max-h-[85vh] w-[640px] max-w-full flex-col rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold">🎓 教学模式 · 闯关学 Git</h3>
            <p className="mt-0.5 text-[11px] text-white/45">
              每课在一个一次性沙盒仓库里进行，用的是真实 git，弄坏就重置，零风险。
            </p>
          </div>
          <button className="text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-5">
          {error && <div className="glass-danger rounded-xl px-3 py-2 text-xs text-[#ffc9c4]">{error}</div>}
          {!lessons && !error && (
            <div className="py-10 text-center text-sm text-white/45">加载课程…</div>
          )}
          {lessons?.map((l, i) => (
            <div key={l.id} className="glass-soft flex items-center gap-4 rounded-2xl p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-sm font-bold text-white/70">
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium">{l.title}</div>
                <div className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-white/45">{l.intro}</div>
                <div className="mt-1 text-[10px] text-white/35">{l.stepCount} 个关卡</div>
              </div>
              <button
                disabled={!!starting}
                onClick={() => start(l.id)}
                className="gbtn gbtn-primary shrink-0"
              >
                {starting === l.id ? "准备中…" : "开始课程"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

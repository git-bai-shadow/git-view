import { useState } from "react";
import { useStore } from "../store";
import { ConceptAnimation } from "./ConceptAnimation";
import { ConfirmDialog } from "./ConfirmDialog";

export function LessonBar() {
  const lesson = useStore((s) => s.lesson);
  const checkLesson = useStore((s) => s.checkLesson);
  const resetLesson = useStore((s) => s.resetLesson);
  const exitLesson = useStore((s) => s.exitLesson);
  const [showHint, setShowHint] = useState(false);
  const [showAnim, setShowAnim] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!lesson) return null;
  const step = lesson.def.steps[lesson.stepIndex];

  if (lesson.status === "done") {
    return (
      <div className="glass mx-3 mt-3 shrink-0 rounded-2xl px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#7ee787]">课程完成！{lesson.def.title}</div>
            {lesson.detail && <div className="mt-0.5 text-[11px] text-white/50">{lesson.detail}</div>}
          </div>
          <button onClick={() => setConfirmReset(true)} className="gbtn">
            再练一次
          </button>
          <button onClick={exitLesson} className="gbtn gbtn-primary">
            返回选课
          </button>
        </div>
        {confirmReset && (
          <ConfirmDialog
            title="重新开始本课"
            desc="会清空当前沙盒仓库并从头布置本课场景。"
            okLabel="重新开始"
            onOk={() => {
              setConfirmReset(false);
              resetLesson();
            }}
            onCancel={() => setConfirmReset(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="glass mx-3 mt-3 shrink-0 rounded-2xl px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] text-white/45">
            <span className="truncate font-medium text-white/70">{lesson.def.title}</span>
            <span>
              第 {lesson.stepIndex + 1}/{lesson.def.stepCount} 步
            </span>
            <span className="flex items-center gap-1">
              {lesson.def.steps.map((_, i) => (
                <span
                  key={i}
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    i < lesson.stepIndex
                      ? "bg-[#3fb950]"
                      : i === lesson.stepIndex
                        ? "bg-[#6ea8ff] ring-2 ring-[#6ea8ff]/30"
                        : "bg-white/20"
                  }`}
                />
              ))}
            </span>
          </div>
          <div className="mt-1 text-[13px]">{step?.goal}</div>
          {showHint && step && (
            <div className="mt-1 font-mono text-[11px] text-[#ffd479]">{step.hint}</div>
          )}
          {lesson.detail && (
            <div className="mt-1 text-[11px] text-[#ffd479]">检查结果：{lesson.detail}</div>
          )}
          {lesson.stepIndex === 0 && (
            <div className="mt-1 text-[11px] leading-4 text-white/40">{lesson.def.intro}</div>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {showHint ? (
            <button onClick={() => setShowHint(false)} className="gbtn">
              收起提示
            </button>
          ) : (
            <button onClick={() => setShowHint(true)} className="gbtn">
              看提示
            </button>
          )}
          {lesson.def.anim && (
            <button onClick={() => setShowAnim((v) => !v)} className="gbtn">
              {showAnim ? "收起动画" : "看原理动画"}
            </button>
          )}
          <button onClick={() => setConfirmReset(true)} className="gbtn">
            重置本课
          </button>
          <button onClick={exitLesson} className="gbtn">
            退出课程
          </button>
          <button onClick={checkLesson} disabled={lesson.checking} className="gbtn gbtn-primary">
            {lesson.checking ? "检查中…" : "检查 ✓"}
          </button>
        </div>
      </div>
      {showAnim && lesson.def.anim && <ConceptAnimation kind={lesson.def.anim} />}
      {confirmReset && (
        <ConfirmDialog
          title="重置本课"
          desc="会清空当前沙盒仓库并从头布置本课场景，你在这个沙盒里的操作会全部消失。"
          okLabel="重置"
          onOk={() => {
            setConfirmReset(false);
            resetLesson();
          }}
          onCancel={() => setConfirmReset(false)}
        />
      )}
    </div>
  );
}

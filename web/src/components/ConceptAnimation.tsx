import { useEffect, useState } from "react";

const MAIN = "#58a6ff";
const FEAT = "#f778ba";
const MERGE = "#a371f7";
const DIM = "rgba(255,255,255,0.12)";

function Dot({ x, y, color, r = 7, dim = false }: { x: number; y: number; color: string; r?: number; dim?: boolean }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={color}
      opacity={dim ? 0.18 : 1}
      stroke="rgba(255,255,255,0.35)"
      strokeWidth={1.5}
      className="pop-dot"
    />
  );
}

function Line({ d, color, dim = false }: { d: string; color: string; dim?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={dim ? DIM : color}
      strokeWidth={3}
      strokeLinecap="round"
      className="draw-line"
    />
  );
}

const SCENES: Record<"branch" | "merge" | "rebase", string[]> = {
  branch: [
    "main 主线上有了两个提交",
    "从最新提交开辟出 feature 分支",
    "feature 上出现新提交",
    "feature 里继续开发",
    "完成后合并回 main",
  ],
  merge: [
    "main 与 feature 各自前进",
    "main 上也有了新提交",
    "merge：产生一个合并提交，两条线在这里汇合",
  ],
  rebase: [
    "main 与 feature 各有各的提交（历史分叉）",
    "rebase：把 feature 的提交「复制」到 main 最新提交后面",
    "旧位置被抛弃，历史变成一条直线",
  ],
};

export function ConceptAnimation({ kind }: { kind: "branch" | "merge" | "rebase" }) {
  const captions = SCENES[kind];
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 1600);
    return () => clearInterval(t);
  }, []);
  const total = captions.length + 1; // 末尾停顿一拍再循环
  const pos = tick % total;
  const cycle = Math.floor(tick / total);
  const shown = Math.min(pos, captions.length);
  const caption = shown === 0 ? "" : captions[shown - 1];

  return (
    <div className="glass-inset mt-3 rounded-2xl p-4">
      <svg key={cycle} viewBox="0 0 300 195" className="mx-auto block h-[195px] w-[300px]">
        {kind === "branch" && (
          <>
            {shown >= 1 && (
              <>
                <Line d="M 70 30 L 70 95" color={MAIN} />
                <Dot x={70} y={30} color={MAIN} />
                <Dot x={70} y={80} color={MAIN} />
              </>
            )}
            {shown >= 2 && <Line d="M 70 80 C 110 80, 110 110, 150 110 L 150 120" color={FEAT} />}
            {shown >= 3 && <Dot x={150} y={130} color={FEAT} />}
            {shown >= 4 && (
              <>
                <Line d="M 150 137 L 150 155" color={FEAT} />
                <Dot x={150} y={165} color={FEAT} />
              </>
            )}
            {shown >= 5 && (
              <>
                <Line d="M 70 87 L 70 175" color={MAIN} />
                <Line d="M 150 172 C 120 172, 100 178, 80 178" color={FEAT} />
                <Dot x={70} y={178} color={MERGE} r={8} />
              </>
            )}
          </>
        )}
        {kind === "merge" && (
          <>
            {shown >= 1 && (
              <>
                <Line d="M 70 30 L 70 95" color={MAIN} />
                <Dot x={70} y={30} color={MAIN} />
                <Dot x={70} y={80} color={MAIN} />
                <Line d="M 70 80 C 110 80, 110 105, 150 110" color={FEAT} />
                <Dot x={150} y={118} color={FEAT} />
              </>
            )}
            {shown >= 2 && (
              <>
                <Line d="M 70 87 L 70 135" color={MAIN} />
                <Dot x={70} y={142} color={MAIN} />
              </>
            )}
            {shown >= 3 && (
              <>
                <Line d="M 70 149 L 70 175" color={MAIN} />
                <Line d="M 150 125 C 150 165, 110 178, 82 178" color={FEAT} />
                <Dot x={70} y={178} color={MERGE} r={8} />
              </>
            )}
          </>
        )}
        {kind === "rebase" && (
          <>
            <Line d="M 70 30 L 70 100" color={MAIN} />
            <Dot x={70} y={30} color={MAIN} />
            {shown >= 1 && (
              <>
                <Dot x={70} y={80} color={MAIN} />
                <Line d="M 70 80 C 110 80, 110 90, 150 95" color={FEAT} />
                <Dot x={150} y={102} color={FEAT} />
                <Dot x={150} y={140} color={FEAT} />
                <Line d="M 150 109 L 150 133" color={FEAT} />
              </>
            )}
            {shown >= 2 && (
              <>
                <Dot x={70} y={128} color={FEAT} />
                <Dot x={70} y={165} color={FEAT} />
                <Line d="M 70 87 L 70 158" color={FEAT} />
              </>
            )}
            {shown >= 3 && (
              <>
                <Dot x={150} y={102} color={FEAT} dim />
                <Dot x={150} y={140} color={FEAT} dim />
                <Line d="M 150 109 L 150 133" color={DIM} />
              </>
            )}
          </>
        )}
      </svg>
      <div className="mt-2 min-h-[20px] text-center text-xs text-white/70">
        {caption ? `${shown}. ${caption}` : "…"}
      </div>
    </div>
  );
}

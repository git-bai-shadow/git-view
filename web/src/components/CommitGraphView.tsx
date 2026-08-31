import { useEffect, useMemo, useRef } from "react";
import type { Commit, Ref } from "../api";
import { laneColor, layoutGraph } from "../graph/layout";
import { useStore } from "../store";
import { fmtDate, refChipClass, refLabel, sortRefs } from "../util";

const ROW_H = 28;
const LANE_W = 15;
const NODE_R = 4.5;

function RefChip({ ref: r }: { ref: Ref }) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-px text-[11px] leading-4 ${refChipClass(r)}`}>
      {refLabel(r)}
    </span>
  );
}

interface Props {
  commits: Commit[];
  selectedSha: string | null;
  loading: boolean;
  onSelect: (sha: string) => void;
}

export function CommitGraphView({ commits, selectedSha, loading, onSelect }: Props) {
  const selectCommit = useStore((s) => s.selectCommit);
  const refresh = useStore((s) => s.refresh);
  const { rows, edges, laneCount } = useMemo(() => layoutGraph(commits), [commits]);
  const graphW = Math.max(laneCount * LANE_W + 24, 64);
  const height = rows.length * ROW_H;
  const listRef = useRef<HTMLDivElement>(null);

  // 键盘导航：↑/↓ 切换选中提交，Esc 关闭详情，r 刷新（输入框聚焦时不生效）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const cur = rows.findIndex((r) => r.commit.sha === selectedSha);
        const next =
          cur === -1
            ? e.key === "ArrowDown"
              ? 0
              : rows.length - 1
            : Math.min(Math.max(cur + (e.key === "ArrowDown" ? 1 : -1), 0), rows.length - 1);
        const row = rows[next];
        if (!row) return;
        onSelect(row.commit.sha);
        requestAnimationFrame(() => {
          listRef.current
            ?.querySelector(`[data-sha="${row.commit.sha}"]`)
            ?.scrollIntoView({ block: "nearest" });
        });
      } else if (e.key === "Escape") {
        selectCommit(null);
      } else if (e.key === "r" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        refresh();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, selectedSha, onSelect, selectCommit, refresh]);

  if (loading && rows.length === 0) {
    return <div className="flex flex-1 items-center justify-center text-sm text-white/45">加载提交历史…</div>;
  }
  if (rows.length === 0) {
    return <div className="glass-soft flex flex-1 items-center justify-center rounded-2xl text-sm text-white/45">该仓库还没有任何提交</div>;
  }

  return (
    <div ref={listRef} className="glass-soft flex-1 overflow-auto rounded-2xl">
      <div className="relative" style={{ minWidth: graphW + 620 }}>
        <svg className="pointer-events-none absolute left-0 top-0" width={graphW} height={height}>
          {edges.map((e, i) => {
            const x1 = e.fromLane * LANE_W + LANE_W / 2;
            const y1 = e.fromRow * ROW_H + ROW_H / 2;
            const x2 = e.toLane * LANE_W + LANE_W / 2;
            const y2 = e.toRow * ROW_H + ROW_H / 2;
            const color = laneColor(e.lane);
            if (x1 === x2) {
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={1.5} opacity={0.8} />;
            }
            const midY = y1 + (y2 - y1) / 2;
            return (
              <path
                key={i}
                d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                opacity={0.8}
              />
            );
          })}
          {rows.map((r) => (
            <circle
              key={r.commit.sha}
              cx={r.lane * LANE_W + LANE_W / 2}
              cy={r.row * ROW_H + ROW_H / 2}
              r={r.commit.refs.some((x) => x.isHead) ? NODE_R + 1 : NODE_R}
              fill={laneColor(r.lane)}
              stroke="#0d1117"
              strokeWidth={1.5}
            />
          ))}
        </svg>

        {rows.map((r) => {
          const c = r.commit;
          const selected = c.sha === selectedSha;
          return (
            <div
              key={c.sha}
              data-sha={c.sha}
              onClick={() => onSelect(c.sha)}
              className={`flex cursor-pointer items-center rounded-lg text-[13px] ${selected ? "bg-white/12" : "hover:bg-white/6"}`}
              style={{ height: ROW_H }}
            >
              <div className="shrink-0" style={{ width: graphW }} />
              <span className="w-16 shrink-0 font-mono text-[11px] text-white/35">{c.shortSha}</span>
              <span className="min-w-0 flex-1 truncate pr-4">
                {c.subject}
                {c.refs.length > 0 && (
                  <span className="ml-2 inline-flex max-w-full gap-1 overflow-hidden align-middle">
                    {sortRefs(c.refs)
                      .slice(0, 6)
                      .map((rf) => (
                        <RefChip key={rf.name} ref={rf} />
                      ))}
                  </span>
                )}
              </span>
              <span className="w-28 shrink-0 truncate text-right text-white/50">{c.authorName}</span>
              <span className="w-28 shrink-0 pl-4 text-white/35">{fmtDate(c.date)}</span>
              <span className="w-3 shrink-0" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

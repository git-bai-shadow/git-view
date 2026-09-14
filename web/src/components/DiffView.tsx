import { useState } from "react";
import type { DiffFile, DiffLine } from "../api";

const COLLAPSE_LIMIT = 400;

const FILE_BADGE: Record<DiffFile["status"], { label: string; cls: string }> = {
  added: { label: "新增", cls: "border-[#3fb950]/40 bg-[#3fb950]/15 text-[#7ee787]" },
  deleted: { label: "删除", cls: "border-[#f85149]/40 bg-[#f85149]/12 text-[#ff7b72]" },
  renamed: { label: "重命名", cls: "border-[#a371f7]/40 bg-[#a371f7]/15 text-[#d2a8ff]" },
  modified: { label: "修改", cls: "border-[#e3b341]/40 bg-[#e3b341]/12 text-[#e3b341]" },
};

function lineClass(type: DiffLine["type"]): string {
  switch (type) {
    case "add":
      return "flex bg-[#2ea043]/14 text-[#aff5b4]";
    case "del":
      return "flex bg-[#f85149]/14 text-[#ffd8d3]";
    case "meta":
      return "flex text-white/35";
    default:
      return "flex text-white/60";
  }
}

// 超过 COLLAPSE_LIMIT 行的差异默认折叠，避免一次渲染上万行 DOM
function truncateHunks(hunks: DiffFile["hunks"], limit: number) {
  const out: { header: string; lines: DiffLine[]; truncated: boolean }[] = [];
  let shown = 0;
  for (const h of hunks) {
    if (shown >= limit) {
      out.push({ header: h.header, lines: [], truncated: true });
      continue;
    }
    const lines = h.lines.slice(0, limit - shown);
    shown += lines.length;
    out.push({ header: h.header, lines, truncated: lines.length < h.lines.length });
  }
  return out;
}

/** 单个文件的补丁视图。提交详情与工作区差异预览共用同一套渲染。 */
export function FilePatch({ file }: { file: DiffFile }) {
  const [expanded, setExpanded] = useState(false);
  const badge = FILE_BADGE[file.status] ?? FILE_BADGE.modified;
  const totalLines = file.hunks.reduce((n, h) => n + h.lines.length, 0);
  const collapsed = !expanded && totalLines > COLLAPSE_LIMIT;
  const displayHunks: { header: string; lines: DiffLine[]; truncated: boolean }[] = collapsed
    ? truncateHunks(file.hunks, COLLAPSE_LIMIT)
    : file.hunks.map((h) => ({ header: h.header, lines: h.lines, truncated: false }));
  const hiddenCount = totalLines - displayHunks.reduce((n, h) => n + h.lines.length, 0);

  return (
    <div className="glass-inset overflow-hidden rounded-xl">
      <div className="flex items-center gap-2 border-b border-white/10 bg-white/6 px-3 py-2">
        <span className={`gbadge shrink-0 !px-1.5 !py-0 !text-[10px] ${badge.cls}`}>{badge.label}</span>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/85">
          {file.status === "renamed" && file.oldPath ? `${file.oldPath} → ` : ""}
          {file.path}
        </span>
        {!file.binary && (file.additions > 0 || file.deletions > 0) && (
          <span className="shrink-0 font-mono text-[11px]">
            <span className="text-[#7ee787]">+{file.additions}</span>{" "}
            <span className="text-[#ff7b72]">-{file.deletions}</span>
          </span>
        )}
      </div>
      {file.binary ? (
        <div className="px-3 py-3 text-xs text-white/35">二进制文件，不显示内容差异</div>
      ) : file.hunks.length === 0 ? (
        <div className="px-3 py-2 text-xs text-white/35">（无内容差异，可能只是文件模式变化）</div>
      ) : (
        <div className="overflow-x-auto py-1 font-mono text-[12px] leading-5">
          {displayHunks.map((h, i) => (
            <div key={i}>
              <div className="bg-[#1c2333]/70 px-3 text-[#79c0ff]">{h.header}</div>
              {h.lines.map((l, j) => (
                <div key={j} className={lineClass(l.type)}>
                  <span className="w-10 shrink-0 select-none px-1 text-right text-white/20">{l.oldNo ?? ""}</span>
                  <span className="w-10 shrink-0 select-none px-1 text-right text-white/20">{l.newNo ?? ""}</span>
                  <span className="w-4 shrink-0 select-none text-center">
                    {l.type === "add" ? "+" : l.type === "del" ? "-" : ""}
                  </span>
                  <span className="whitespace-pre-wrap break-all pr-3">{l.text}</span>
                </div>
              ))}
              {h.truncated && <div className="px-3 text-white/30">…（此块剩余部分已折叠）</div>}
            </div>
          ))}
          {collapsed && (
            <button onClick={() => setExpanded(true)} className="gbtn mx-3 my-2 !text-[11px]">
              差异较长，已折叠 {hiddenCount} 行 · 显示全部（共 {totalLines} 行）
            </button>
          )}
        </div>
      )}
    </div>
  );
}

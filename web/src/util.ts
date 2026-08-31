import type { Ref } from "./api";

export function fmtDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const datePart = d.toLocaleDateString("zh-CN", {
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const timePart = d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  return `${datePart} ${timePart}`;
}

export function fmtFullDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("zh-CN", { hour12: false });
}

const REF_ORDER: Record<Ref["type"], number> = { other: 0, head: 1, tag: 2, remote: 3 };

export function sortRefs(refs: Ref[]): Ref[] {
  return [...refs].sort((a, b) => {
    if (a.isHead !== b.isHead) return a.isHead ? -1 : 1;
    return REF_ORDER[a.type] - REF_ORDER[b.type];
  });
}

export function refLabel(r: Ref): string {
  return r.isHead && r.type === "head" ? `HEAD → ${r.name}` : r.name;
}

export function refChipClass(r: Ref): string {
  if (r.isHead) return "border-[#a371f7]/60 bg-[#a371f7]/20 text-[#d2a8ff]";
  if (r.type === "head") return "border-[#3fb950]/50 bg-[#3fb950]/15 text-[#7ee787]";
  if (r.type === "tag") return "border-[#e3b341]/50 bg-[#e3b341]/15 text-[#e3b341]";
  return "border-[#6e7681]/60 bg-[#8b949e]/15 text-[#adbac7]";
}

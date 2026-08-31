import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api, type DirListing } from "../api";

function joinDir(cur: string, name: string): string {
  if (!cur) return name;
  const sep = cur.includes("\\") ? "\\" : "/";
  return cur.endsWith(sep) ? cur + name : cur + sep + name;
}

export function FolderBrowser({
  onPick,
  onClose,
}: {
  onPick: (path: string) => void;
  onClose: () => void;
}) {
  const [listing, setListing] = useState<DirListing | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (p: string) => {
    setError(null);
    try {
      setListing(await api.listDir(p));
    } catch (err: any) {
      setError(err?.message ?? "读取目录失败");
    }
  }, []);

  useEffect(() => {
    load("");
  }, [load]);

  const atDrives = listing !== null && listing.path === "";
  const canPick = !atDrives && listing !== null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass anim-fade-up w-[560px] max-w-full rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">选择仓库文件夹</h3>
          <button className="text-white/50 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="glass-inset mb-2 flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-xs text-white/70">
          <span className="min-w-0 flex-1 truncate">{listing?.path || "此电脑"}</span>
          {listing?.parent && (
            <button className="shrink-0 text-[#7ea8ff] hover:underline" onClick={() => load(listing.parent!)}>
              上一级
            </button>
          )}
        </div>

        {error && (
          <div className="glass-danger mb-2 rounded-xl px-3 py-2 text-xs text-[#ffc9c4]">{error}</div>
        )}

        <div className="glass-inset max-h-72 overflow-auto rounded-xl">
          {(listing?.dirs.length ?? 0) === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-white/35">没有子文件夹</div>
          ) : (
            listing!.dirs.map((d) => (
              <button
                key={d}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[13px] transition hover:bg-white/10"
                onClick={() => load(joinDir(listing!.path, d))}
              >
                <span className="text-[#ffd479]">▸</span>
                <span className="truncate">{d}</span>
              </button>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="gbtn">
            取消
          </button>
          <button
            disabled={!canPick}
            onClick={() => canPick && onPick(listing!.path)}
            className="gbtn gbtn-primary"
          >
            选择当前目录
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

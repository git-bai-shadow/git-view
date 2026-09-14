import { useStore } from "../store";
import { fmtFullDate } from "../util";
import { FilePatch } from "./DiffView";

export function CommitDetail() {
  const selectedSha = useStore((s) => s.selectedSha);
  const detail = useStore((s) => s.detail);
  const detailLoading = useStore((s) => s.detailLoading);
  const selectCommit = useStore((s) => s.selectCommit);

  if (!selectedSha) return null;

  return (
    <div className="glass-soft flex w-[46%] min-w-[420px] flex-col rounded-2xl">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <span className="text-xs text-white/55">提交详情</span>
        <button onClick={() => selectCommit(null)} className="text-xs text-white/50 hover:text-white">
          关闭 ✕
        </button>
      </div>

      {detailLoading && <div className="p-6 text-sm text-white/45">加载提交详情…</div>}
      {!detailLoading && !detail && <div className="p-6 text-sm text-white/45">未加载到提交详情</div>}

      {detail && (
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <div className="glass-inset mb-3 rounded-xl p-4">
            <h2 className="text-[15px] font-semibold leading-6">{detail.subject}</h2>
            {detail.body.trim() && (
              <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] leading-5 text-white/55">
                {detail.body.trim()}
              </pre>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/45">
              <span className="font-medium text-white/75">{detail.authorName}</span>
              <span>{fmtFullDate(detail.date)}</span>
              <button
                title="点击复制完整哈希"
                onClick={() => navigator.clipboard?.writeText(detail.sha)}
                className="font-mono text-[#7ea8ff] hover:underline"
              >
                {detail.shortSha}
              </button>
              {detail.parents.length > 1 && (
                <span className="gbadge border-[#a371f7]/50 bg-[#a371f7]/15 text-[#d2a8ff]">合并提交</span>
              )}
            </div>
          </div>

          <div className="mb-2 text-xs text-white/45">变更文件 · {detail.files.length}</div>
          {detail.files.length === 0 ? (
            <div className="text-sm text-white/35">这个提交没有文件变更</div>
          ) : (
            <div className="space-y-3">
              {detail.files.map((f, i) => (
                <FilePatch key={i} file={f} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { createPortal } from "react-dom";

interface Props {
  title: string;
  desc?: string;
  cmd?: string;
  okLabel?: string;
  onOk: () => void;
  onCancel: () => void;
}

// 危险操作确认弹窗：说明后果 + 展示等价命令，用户明确确认后才执行
// 用 Portal 挂到 body，避免被带 backdrop-filter 的面板改变 fixed 定位参照
export function ConfirmDialog({ title, desc, cmd, okLabel = "确认执行", onOk, onCancel }: Props) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="glass anim-fade-up w-[460px] max-w-full rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-sm font-semibold text-[#ffa8a2]">⚠ {title}</h3>
        {desc && <p className="mt-2 text-[13px] leading-5 text-white/75">{desc}</p>}
        {cmd && (
          <pre className="glass-inset mt-3 overflow-x-auto rounded-xl px-3 py-2 font-mono text-[11px] text-[#ffd479]">
            {cmd}
          </pre>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="gbtn">
            取消
          </button>
          <button onClick={onOk} className="gbtn gbtn-danger">
            {okLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

import { useState } from 'react'
import { X } from 'lucide-react'
import clsx from 'clsx'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
  onClose: () => void
}

export default function CommitDialog({ git, toast, onClose }: Props) {
  const [message, setMessage] = useState('')
  const [stageAll, setStageAll] = useState(false)

  const handleCommit = async () => {
    if (!message.trim()) return
    try {
      await git.commit(message.trim(), stageAll)
      toast.success('提交成功')
      onClose()
    } catch {
      toast.error('提交失败')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-lg mx-4 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">创建提交</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="输入提交信息..."
          rows={4}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          autoFocus
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleCommit()
          }}
        />

        <label className="flex items-center gap-2 mt-3 cursor-pointer">
          <input
            type="checkbox"
            checked={stageAll}
            onChange={e => setStageAll(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-600">暂存所有更改</span>
        </label>

        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleCommit}
            disabled={!message.trim() || git.loading}
            className={clsx(
              'px-4 py-2 text-sm text-white rounded-lg transition-colors font-medium',
              !message.trim() || git.loading
                ? 'bg-blue-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            )}
          >
            {git.loading ? '提交中...' : '提交'}
          </button>
        </div>
      </div>
    </div>
  )
}

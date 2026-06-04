import { useState } from 'react'
import clsx from 'clsx'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Package, Play, Trash2, Plus, X } from 'lucide-react'
import ConfirmDialog from './ConfirmDialog'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
}

export default function StashView({ git, toast }: Props) {
  const [showCreate, setShowCreate] = useState(false)
  const [message, setMessage] = useState('')
  const [dropTarget, setDropTarget] = useState<number | null>(null)

  const handleCreate = async () => {
    try {
      await git.createStash(message.trim() || undefined)
      setMessage('')
      setShowCreate(false)
      toast.success('修改已暂存')
    } catch {
      toast.error('暂存失败')
    }
  }

  const handleApply = async (index: number) => {
    try {
      await git.applyStash(index)
      toast.success('暂存已应用')
    } catch {
      toast.error('应用暂存失败')
    }
  }

  const handleDrop = async (index: number) => {
    try {
      await git.dropStash(index)
      toast.success('暂存已删除')
    } catch {
      toast.error('删除暂存失败')
    }
  }

  return (
    <div className="p-4 space-y-4 overflow-auto h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">暂存管理</h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          暂存修改
        </button>
      </div>

      {showCreate && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200 animate-fade-in">
          <input
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="暂存描述（可选）..."
            className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <button
            onClick={handleCreate}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setShowCreate(false); setMessage('') }}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {git.stash.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Package className="w-12 h-12 mb-3 opacity-50" />
          <p className="text-sm">暂无暂存记录</p>
        </div>
      ) : (
        <div className="space-y-2">
          {git.stash.map(s => (
            <div
              key={s.index}
              className="flex items-center gap-4 p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors group"
            >
              <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                <span className="text-xs font-mono font-semibold text-gray-500">@{s.index}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 truncate">{s.message}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatDistanceToNow(new Date(s.date), { addSuffix: true, locale: zhCN })}
                </p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleApply(s.index)}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                  title="应用"
                >
                  <Play className="w-3 h-3" />
                  应用
                </button>
                <button
                  onClick={() => setDropTarget(s.index)}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                  title="删除"
                >
                  <Trash2 className="w-3 h-3" />
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {dropTarget !== null && (
        <ConfirmDialog
          title="删除暂存"
          message="确定要删除这个暂存记录吗？此操作不可撤销。"
          confirmLabel="删除"
          danger
          onConfirm={async () => {
            await handleDrop(dropTarget)
            setDropTarget(null)
          }}
          onCancel={() => setDropTarget(null)}
        />
      )}
    </div>
  )
}

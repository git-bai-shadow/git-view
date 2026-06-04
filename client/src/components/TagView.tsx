import { useState } from 'react'
import { Tag, Plus, X } from 'lucide-react'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
}

export default function TagView({ git, toast }: Props) {
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const handleCreate = async () => {
    if (!name.trim()) return
    try {
      await git.createTag(name.trim(), message.trim() || undefined)
      setName('')
      setMessage('')
      setShowCreate(false)
      toast.success(`标签 "${name.trim()}" 已创建`)
    } catch {
      toast.error('创建标签失败')
    }
  }

  return (
    <div className="p-4 space-y-4 overflow-auto h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">标签管理</h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建标签
        </button>
      </div>

      {showCreate && (
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2 animate-fade-in">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="标签名称..."
            className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoFocus
          />
          <input
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="标签说明（可选）..."
            className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => { setShowCreate(false); setName(''); setMessage('') }}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={handleCreate}
              disabled={!name.trim()}
              className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              创建
            </button>
          </div>
        </div>
      )}

      {git.tags.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Tag className="w-12 h-12 mb-3 opacity-50" />
          <p className="text-sm">暂无标签</p>
        </div>
      ) : (
        <div className="space-y-2">
          {git.tags.map(t => (
            <div
              key={t.name}
              className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="w-8 h-8 bg-yellow-50 rounded-lg flex items-center justify-center shrink-0">
                <Tag className="w-4 h-4 text-yellow-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800">{t.name}</p>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{t.hash.substring(0, 8)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

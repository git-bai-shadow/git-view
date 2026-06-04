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

export default function CloneDialog({ git, toast, onClose }: Props) {
  const [url, setUrl] = useState('')
  const [destination, setDestination] = useState('')

  const handleClone = async () => {
    if (!url.trim() || !destination.trim()) return
    try {
      await git.clone(url.trim(), destination.trim())
      toast.success('仓库克隆成功')
      onClose()
    } catch {
      toast.error('克隆仓库失败')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">克隆仓库</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">仓库 URL</label>
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://github.com/user/repo.git"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">目标路径</label>
            <input
              value={destination}
              onChange={e => setDestination(e.target.value)}
              placeholder="/path/to/destination"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={e => e.key === 'Enter' && handleClone()}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleClone}
            disabled={!url.trim() || !destination.trim() || git.loading}
            className={clsx(
              'px-4 py-2 text-sm text-white rounded-lg transition-colors font-medium',
              !url.trim() || !destination.trim() || git.loading
                ? 'bg-blue-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            )}
          >
            {git.loading ? '克隆中...' : '克隆'}
          </button>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import clsx from 'clsx'
import { GitBranch, Plus, Trash2, ArrowRightLeft, Check, X as XIcon } from 'lucide-react'
import ConfirmDialog from './ConfirmDialog'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
}

export default function BranchManager({ git, toast }: Props) {
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const localBranches = git.branches.filter(b => !b.remote)
  const remoteBranches = git.branches.filter(b => b.remote)

  const handleCreate = async () => {
    if (!newName.trim()) return
    try {
      await git.createBranch(newName.trim())
      setNewName('')
      setShowCreate(false)
      toast.success(`分支 "${newName.trim()}" 已创建`)
    } catch {
      toast.error('创建分支失败')
    }
  }

  const handleCheckout = async (name: string) => {
    try {
      await git.checkout(name)
      toast.success(`已切换到分支 "${name}"`)
    } catch {
      toast.error(`切换分支失败`)
    }
  }

  const handleDelete = async (name: string) => {
    try {
      await git.deleteBranch(name)
      toast.success(`分支 "${name}" 已删除`)
    } catch {
      toast.error('删除分支失败，可能包含未合并的更改')
    }
  }

  const handleMerge = async (name: string) => {
    try {
      await git.merge(name)
      toast.success(`已合并分支 "${name}"`)
    } catch {
      toast.error('合并分支失败，可能存在冲突')
    }
  }

  return (
    <div className="p-4 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">分支管理</h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          新建分支
        </button>
      </div>

      {showCreate && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200 animate-fade-in">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="分支名称..."
            className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <button
            onClick={handleCreate}
            disabled={!newName.trim()}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setShowCreate(false); setNewName('') }}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">本地分支</h3>
        <div className="space-y-1">
          {localBranches.map(branch => (
            <div
              key={branch.name}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-colors group',
                branch.current
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              )}
            >
              <GitBranch className={clsx('w-4 h-4 shrink-0', branch.current ? 'text-blue-600' : 'text-gray-400')} />
              <span className={clsx('text-sm flex-1', branch.current ? 'font-semibold text-blue-700' : 'text-gray-700')}>
                {branch.name}
              </span>
              {branch.current && (
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                  当前
                </span>
              )}
              {!branch.current && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleCheckout(branch.name)}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="切换"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    切换
                  </button>
                  <button
                    onClick={() => handleMerge(branch.name)}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                    title="合并"
                  >
                    合并
                  </button>
                  <button
                    onClick={() => setDeleteTarget(branch.name)}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="删除"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {remoteBranches.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">远程分支</h3>
          <div className="space-y-1">
            {remoteBranches.map(branch => (
              <div
                key={branch.name}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors"
              >
                <GitBranch className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="text-sm text-gray-700 flex-1">{branch.name}</span>
                <span className="text-xs text-gray-400">{branch.remote}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="删除分支"
          message={`确定要删除分支 "${deleteTarget}" 吗？此操作不可撤销。`}
          confirmLabel="删除"
          danger
          onConfirm={async () => {
            await handleDelete(deleteTarget)
            setDeleteTarget(null)
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}

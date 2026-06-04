import { GitPullRequest, Upload, RefreshCw, Home, GitBranch, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
  onHome: () => void
}

export default function Toolbar({ git, toast, onHome }: Props) {
  const currentBranch = git.branches.find(b => b.current)

  const handlePull = async () => {
    try {
      await git.pull()
      toast.success('拉取成功')
    } catch {
      toast.error('拉取失败')
    }
  }

  const handlePush = async () => {
    try {
      await git.push()
      toast.success('推送成功')
    } catch {
      toast.error('推送失败')
    }
  }

  const handleFetch = async () => {
    try {
      await git.fetch()
      toast.success('获取远程更新成功')
    } catch {
      toast.error('获取远程更新失败')
    }
  }

  const handleRefresh = async () => {
    await git.refresh()
    toast.info('已刷新')
  }

  return (
    <div className="h-12 border-b border-gray-200 bg-white flex items-center px-4 gap-4 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm text-gray-500 truncate max-w-xs" title={git.currentRepo || ''}>
          {git.currentRepo}
        </span>
        {currentBranch && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-100">
            <GitBranch className="w-3 h-3" />
            {currentBranch.name}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 mx-auto">
        <ToolbarButton icon={GitPullRequest} label="拉取" onClick={handlePull} loading={git.loading} />
        <ToolbarButton icon={Upload} label="推送" onClick={handlePush} loading={git.loading} />
        <ToolbarButton icon={RefreshCw} label="获取" onClick={handleFetch} loading={git.loading} />
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={handleRefresh}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          title="刷新"
        >
          <RefreshCw className={clsx('w-4 h-4', git.loading && 'animate-spin')} />
        </button>
        <button
          onClick={onHome}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          title="返回首页"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
  loading?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
      title={label}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
      <span>{label}</span>
    </button>
  )
}

import { useState } from 'react'
import clsx from 'clsx'
import { ChevronDown, ChevronRight, Plus, Minus, RotateCcw, CircleDot } from 'lucide-react'
import type { GitFile } from '../types'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
}

const statusColors: Record<string, string> = {
  A: 'text-green-500',
  M: 'text-yellow-500',
  D: 'text-red-500',
  U: 'text-orange-500',
  R: 'text-purple-500',
  '?': 'text-gray-400',
}

const statusLabels: Record<string, string> = {
  A: '新增',
  M: '修改',
  D: '删除',
  U: '冲突',
  R: '重命名',
  '?': '未跟踪',
}

export default function Sidebar({ git, toast }: Props) {
  const [expandedStaged, setExpandedStaged] = useState(true)
  const [expandedUnstaged, setExpandedUnstaged] = useState(true)
  const [expandedUntracked, setExpandedUntracked] = useState(true)

  return (
    <div className="h-full overflow-y-auto bg-white border-r border-gray-200">
      {git.status.staged.length > 0 && (
        <div className="border-b border-gray-200 p-3 bg-blue-50/50">
          <QuickCommit git={git} toast={toast} />
        </div>
      )}
      <FileSection
        title="暂存区"
        files={git.status.staged}
        expanded={expandedStaged}
        onToggle={() => setExpandedStaged(!expandedStaged)}
        git={git}
        type="staged"
      />
      <FileSection
        title="修改"
        files={git.status.unstaged}
        expanded={expandedUnstaged}
        onToggle={() => setExpandedUnstaged(!expandedUnstaged)}
        git={git}
        type="unstaged"
      />
      <FileSection
        title="未跟踪"
        files={git.status.untracked}
        expanded={expandedUntracked}
        onToggle={() => setExpandedUntracked(!expandedUntracked)}
        git={git}
        type="untracked"
      />
      {git.status.conflicted.length > 0 && (
        <FileSection
          title="冲突"
          files={git.status.conflicted}
          expanded={true}
          onToggle={() => {}}
          git={git}
          type="conflicted"
        />
      )}
    </div>
  )
}

function QuickCommit({ git, toast }: { git: GitHook; toast: ToastHook }) {
  const [msg, setMsg] = useState('')
  const handleCommit = async () => {
    if (!msg.trim()) return
    try {
      await git.commit(msg.trim())
      setMsg('')
      toast.success('提交成功')
    } catch {
      toast.error('提交失败')
    }
  }
  return (
    <div className="flex gap-1.5">
      <input
        value={msg}
        onChange={e => setMsg(e.target.value)}
        placeholder="输入提交信息，按 Enter 提交"
        className="flex-1 px-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        onKeyDown={e => { if (e.key === 'Enter') handleCommit(); e.stopPropagation() }}
      />
      <button
        onClick={handleCommit}
        disabled={!msg.trim() || git.loading}
        className="px-2 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
      >
        提交
      </button>
    </div>
  )
}

function FileSection({
  title,
  files,
  expanded,
  onToggle,
  git,
  type,
}: {
  title: string
  files: GitFile[]
  expanded: boolean
  onToggle: () => void
  git: GitHook
  type: 'staged' | 'unstaged' | 'untracked' | 'conflicted'
}) {
  const handleBatchAction = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (type === 'staged') {
      await git.unstageAll()
    } else if (type === 'unstaged' || type === 'conflicted') {
      await git.stageAll()
    } else {
      await git.stage(files.map(f => f.path))
    }
  }

  return (
    <div className="border-b border-gray-100">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-gray-50 transition-colors group"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        )}
        <span className="text-xs font-medium text-gray-600 uppercase tracking-wide">{title}</span>
        {files.length > 0 && (
          <span className="ml-auto inline-flex items-center justify-center w-5 h-5 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
            {files.length}
          </span>
        )}
        {files.length > 0 && (
          <button
            onClick={handleBatchAction}
            className="ml-1 p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors opacity-0 group-hover:opacity-100"
            title={type === 'staged' ? '取消暂存全部' : '暂存全部'}
          >
            {type === 'staged' ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        )}
      </button>

      {expanded && files.length > 0 && (
        <div className="pb-1">
          {files.map(file => (
            <FileRow key={file.path} file={file} git={git} type={type} />
          ))}
        </div>
      )}
    </div>
  )
}

function FileRow({ file, git, type }: { file: GitFile; git: GitHook; type: string }) {
  const isActive = git.selectedFile === file.path

  const handleClick = () => {
    git.setSelectedFile(file.path)
  }

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (type === 'staged') {
      await git.unstage([file.path])
    } else {
      await git.stage([file.path])
    }
  }

  const statusChar = file.status.charAt(0).toUpperCase()
  const fileName = file.path.split('/').pop() || file.path
  const dirPath = file.path.includes('/') ? file.path.substring(0, file.path.lastIndexOf('/')) : ''

  return (
    <button
      onClick={handleClick}
      className={clsx(
        'w-full flex items-center gap-2 px-3 py-1.5 text-left transition-colors group/file',
        isActive ? 'bg-blue-50' : 'hover:bg-gray-50'
      )}
    >
      <span className={clsx('text-xs font-mono font-bold w-4 text-center', statusColors[statusChar] || 'text-gray-400')}>
        {statusChar}
      </span>
      <div className="min-w-0 flex-1">
        <span className={clsx('text-sm truncate block', isActive ? 'text-blue-700 font-medium' : 'text-gray-700')}>
          {fileName}
        </span>
        {dirPath && (
          <span className="text-xs text-gray-400 truncate block">{dirPath}</span>
        )}
      </div>
      <button
        onClick={handleToggle}
        className={clsx(
          'p-1 rounded transition-all shrink-0',
          type === 'staged'
            ? 'text-orange-400 hover:text-orange-600 hover:bg-orange-50'
            : 'text-green-400 hover:text-green-600 hover:bg-green-50',
          'opacity-0 group-hover/file:opacity-100'
        )}
        title={type === 'staged' ? '取消暂存' : '暂存'}
      >
        {type === 'staged' ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
      </button>
    </button>
  )
}

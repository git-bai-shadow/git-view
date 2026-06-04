import { useState } from 'react'
import clsx from 'clsx'
import { FolderOpen, Download, Plus, GitBranch, Clock, FolderSearch } from 'lucide-react'
import * as api from '../api/git'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
}

export default function Welcome({ git, toast }: Props) {
  const [openDialog, setOpenDialog] = useState(false)
  const [cloneDialog, setCloneDialog] = useState(false)
  const [initDialog, setInitDialog] = useState(false)
  const [path, setPath] = useState('')
  const [cloneUrl, setCloneUrl] = useState('')
  const [cloneDest, setCloneDest] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [picking, setPicking] = useState(false)

  const handleOpen = async () => {
    if (!path.trim()) return
    try {
      await git.open(path.trim())
      setOpenDialog(false)
      setPath('')
      toast.success('仓库已打开')
    } catch (e: any) {
      toast.error(e.message || '打开仓库失败，请检查路径是否为有效的 Git 仓库')
    }
  }

  const handleClone = async () => {
    if (!cloneUrl.trim() || !cloneDest.trim()) return
    try {
      await git.clone(cloneUrl.trim(), cloneDest.trim())
      setCloneDialog(false)
      setCloneUrl('')
      setCloneDest('')
      toast.success('仓库克隆成功')
    } catch (e: any) {
      toast.error(e.message || '克隆仓库失败')
    }
  }

  const handleInit = async () => {
    if (!path.trim()) return
    try {
      await git.init(path.trim())
      setInitDialog(false)
      setPath('')
      toast.success('仓库已初始化')
    } catch (e: any) {
      toast.error(e.message || '初始化仓库失败')
    }
  }

  const pickFolder = async (target: 'open' | 'clone' | 'init') => {
    setPicking(true)
    try {
      const selected = await api.pickFolder()
      if (selected) {
        if (target === 'clone') {
          setCloneDest(selected)
        } else {
          setPath(selected)
        }
      }
    } catch {
      toast.error('无法打开文件夹选择器')
    } finally {
      setPicking(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50"
      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={e => {
        e.preventDefault()
        setIsDragging(false)
        const items = e.dataTransfer.files
        if (items.length > 0) {
          const dropPath = (items[0] as any).path
          if (dropPath) git.open(dropPath).then(() => toast.success('仓库已打开')).catch(err => toast.error(err.message))
        }
      }}
    >
      <div className="w-full max-w-xl px-6">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-6 shadow-lg">
            <GitBranch className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Git View</h1>
          <p className="text-gray-500 text-lg">可视化 Git 操作，让版本控制更简单</p>
        </div>

        <div className="flex gap-3 justify-center mb-10">
          <button
            onClick={() => { setOpenDialog(true); setPath('') }}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm font-medium"
          >
            <FolderOpen className="w-5 h-5" />
            打开仓库
          </button>
          <button
            onClick={() => { setCloneDialog(true); setCloneUrl(''); setCloneDest('') }}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 shadow-sm font-medium"
          >
            <Download className="w-5 h-5" />
            克隆仓库
          </button>
          <button
            onClick={() => { setInitDialog(true); setPath('') }}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 shadow-sm font-medium"
          >
            <Plus className="w-5 h-5" />
            新建仓库
          </button>
        </div>

        {git.recentRepos.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-600">最近打开</span>
            </div>
            <div className="divide-y divide-gray-50">
              {git.recentRepos.map(repo => (
                <button
                  key={repo}
                  onClick={() => { git.open(repo).catch(e => toast.error(e.message)); toast.info('正在打开仓库...') }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3"
                >
                  <FolderOpen className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="text-sm text-gray-700 truncate">{repo}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {git.loading && (
          <div className="mt-4 text-center text-sm text-gray-500">
            处理中...
          </div>
        )}
      </div>

      {openDialog && (
        <Dialog title="打开仓库" onClose={() => setOpenDialog(false)}>
          <div className="flex gap-2">
            <input
              value={path}
              onChange={e => setPath(e.target.value)}
              placeholder="输入本地仓库路径，如 D:\projects\my-repo"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleOpen()}
            />
            <button
              onClick={() => pickFolder('open')}
              disabled={picking}
              className="px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors disabled:opacity-50"
              title="浏览文件夹"
            >
              <FolderSearch className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">点击右侧按钮可打开系统文件夹选择器</p>
          <div className="flex justify-end gap-2 mt-4">
            <CancelButton onClick={() => setOpenDialog(false)} />
            <ConfirmButton onClick={handleOpen} label="打开" />
          </div>
        </Dialog>
      )}

      {cloneDialog && (
        <Dialog title="克隆仓库" onClose={() => setCloneDialog(false)}>
          <input
            value={cloneUrl}
            onChange={e => setCloneUrl(e.target.value)}
            placeholder="Git 仓库 URL，如 https://github.com/user/repo.git"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoFocus
          />
          <div className="flex gap-2 mt-2">
            <input
              value={cloneDest}
              onChange={e => setCloneDest(e.target.value)}
              placeholder="目标保存路径..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={e => e.key === 'Enter' && handleClone()}
            />
            <button
              onClick={() => pickFolder('clone')}
              disabled={picking}
              className="px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors disabled:opacity-50"
              title="浏览文件夹"
            >
              <FolderSearch className="w-5 h-5" />
            </button>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <CancelButton onClick={() => setCloneDialog(false)} />
            <ConfirmButton onClick={handleClone} label="克隆" loading={git.loading} />
          </div>
        </Dialog>
      )}

      {initDialog && (
        <Dialog title="新建仓库" onClose={() => setInitDialog(false)}>
          <div className="flex gap-2">
            <input
              value={path}
              onChange={e => setPath(e.target.value)}
              placeholder="输入新仓库路径，如 D:\projects\new-repo"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleInit()}
            />
            <button
              onClick={() => pickFolder('init')}
              disabled={picking}
              className="px-3 py-2 border border-gray-200 rounded-lg text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors disabled:opacity-50"
              title="浏览文件夹"
            >
              <FolderSearch className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">将在此路径创建新的 Git 仓库</p>
          <div className="flex justify-end gap-2 mt-4">
            <CancelButton onClick={() => setInitDialog(false)} />
            <ConfirmButton onClick={handleInit} label="创建" />
          </div>
        </Dialog>
      )}

      {isDragging && (
        <div className="fixed inset-0 z-40 bg-blue-500/10 border-2 border-dashed border-blue-400 flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-2xl shadow-xl px-8 py-6 text-center">
            <FolderOpen className="w-12 h-12 text-blue-500 mx-auto mb-3" />
            <p className="text-lg font-medium text-gray-900">拖放到此处打开仓库</p>
          </div>
        </div>
      )}
    </div>
  )
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4 animate-fade-in">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        {children}
      </div>
    </div>
  )
}

function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
    >
      取消
    </button>
  )
}

function ConfirmButton({ onClick, label, loading }: { onClick: () => void; label: string; loading?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={clsx(
        'px-4 py-2 text-sm text-white rounded-lg transition-colors font-medium',
        loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
      )}
    >
      {loading ? '处理中...' : label}
    </button>
  )
}

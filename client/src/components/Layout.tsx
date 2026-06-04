import { useState, useRef, useCallback, useEffect } from 'react'
import clsx from 'clsx'
import { GitCommit, GitBranch, Package, Tag, ChevronDown, ChevronUp, Minus } from 'lucide-react'
import Toolbar from './Toolbar'
import Sidebar from './Sidebar'
import CommitGraph from './CommitGraph'
import BranchManager from './BranchManager'
import StashView from './StashView'
import TagView from './TagView'
import DiffViewer from './DiffViewer'
import CommitDialog from './CommitDialog'
import type { GitHook } from '../hooks/useGit'
import type { ToastHook } from '../hooks/useToast'

interface Props {
  git: GitHook
  toast: ToastHook
  onHome: () => void
}

type Tab = 'graph' | 'branches' | 'stash' | 'tags'

const tabs: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'graph', label: '提交历史', icon: GitCommit },
  { key: 'branches', label: '分支', icon: GitBranch },
  { key: 'stash', label: '暂存', icon: Package },
  { key: 'tags', label: '标签', icon: Tag },
]

export default function Layout({ git, toast, onHome }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('graph')
  const [showDiff, setShowDiff] = useState(true)
  const [diffHeight, setDiffHeight] = useState(300)
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [showCommitDialog, setShowCommitDialog] = useState(false)
  const diffResizeRef = useRef<HTMLDivElement>(null)
  const sidebarResizeRef = useRef<HTMLDivElement>(null)
  const isResizingDiff = useRef(false)
  const isResizingSidebar = useRef(false)

  const handleDiffMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizingDiff.current = true
    const startY = e.clientY
    const startHeight = diffHeight

    const onMouseMove = (e: MouseEvent) => {
      if (!isResizingDiff.current) return
      const delta = startY - e.clientY
      setDiffHeight(Math.max(100, Math.min(startHeight + delta, window.innerHeight - 200)))
    }

    const onMouseUp = () => {
      isResizingDiff.current = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
  }, [diffHeight])

  const handleSidebarMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizingSidebar.current = true
    const startX = e.clientX
    const startWidth = sidebarWidth

    const onMouseMove = (e: MouseEvent) => {
      if (!isResizingSidebar.current) return
      const delta = e.clientX - startX
      setSidebarWidth(Math.max(200, Math.min(startWidth + delta, 500)))
    }

    const onMouseUp = () => {
      isResizingSidebar.current = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [sidebarWidth])

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Toolbar git={git} toast={toast} onHome={onHome} />

      <div className="flex-1 flex overflow-hidden">
        <div style={{ width: sidebarWidth }} className="shrink-0">
          <Sidebar git={git} toast={toast} />
        </div>

        <div
          ref={sidebarResizeRef}
          onMouseDown={handleSidebarMouseDown}
          className="w-1 hover:w-1.5 bg-gray-200 hover:bg-blue-400 cursor-col-resize transition-all shrink-0"
        />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center border-b border-gray-200 bg-white px-2 shrink-0">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition-colors relative',
                    activeTab === tab.key
                      ? 'text-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  {activeTab === tab.key && (
                    <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full" />
                  )}
                </button>
              ))}

              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={() => setShowCommitDialog(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors font-medium"
                >
                  <GitCommit className="w-4 h-4" />
                  提交
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-hidden">
              {activeTab === 'graph' && <CommitGraph commits={git.commits} git={git} />}
              {activeTab === 'branches' && <BranchManager git={git} toast={toast} />}
              {activeTab === 'stash' && <StashView git={git} toast={toast} />}
              {activeTab === 'tags' && <TagView git={git} toast={toast} />}
            </div>
          </div>

          {showDiff && (
            <>
              <div
                ref={diffResizeRef}
                onMouseDown={handleDiffMouseDown}
                className="h-1 hover:h-1.5 bg-gray-200 hover:bg-blue-400 cursor-row-resize transition-all shrink-0 flex items-center justify-center"
              >
                <div className="flex items-center gap-1">
                  <Minus className="w-3 h-3 text-gray-400" />
                </div>
              </div>
              <div style={{ height: diffHeight }} className="shrink-0 overflow-hidden border-t border-gray-200">
                <DiffViewer diff={git.diff} />
              </div>
            </>
          )}

          {!showDiff && (
            <button
              onClick={() => setShowDiff(true)}
              className="shrink-0 h-8 border-t border-gray-200 bg-white flex items-center justify-center gap-1 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <ChevronUp className="w-3 h-3" />
              显示差异面板
            </button>
          )}

          {showDiff && (
            <button
              onClick={() => setShowDiff(false)}
              className="absolute bottom-1 right-4 z-10 p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="收起差异面板"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showCommitDialog && (
        <CommitDialog git={git} toast={toast} onClose={() => setShowCommitDialog(false)} />
      )}
    </div>
  )
}

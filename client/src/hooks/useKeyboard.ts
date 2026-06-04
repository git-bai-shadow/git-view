import { useEffect } from 'react'
import type { GitHook } from './useGit'
import type { ToastHook } from './useToast'

export function useKeyboard(git: GitHook, toast: ToastHook) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isInput = (e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA'
      if (isInput) return

      // Ctrl+R / Cmd+R = Refresh (prevent browser refresh)
      if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault()
        git.refresh()
        toast.info('已刷新')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [git, toast])
}

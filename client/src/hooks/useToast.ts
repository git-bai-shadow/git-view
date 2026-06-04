import { useState, useCallback, useRef } from 'react'

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

let counter = 0

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const remove = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const add = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = `toast-${++counter}`
    setToasts(prev => [...prev, { id, message, type }])
    const timer = setTimeout(() => remove(id), 3000)
    timers.current.set(id, timer)
    return id
  }, [remove])

  const success = useCallback((msg: string) => add(msg, 'success'), [add])
  const error = useCallback((msg: string) => add(msg, 'error'), [add])
  const info = useCallback((msg: string) => add(msg, 'info'), [add])

  return { toasts, add, remove, success, error, info }
}

export type ToastHook = ReturnType<typeof useToast>

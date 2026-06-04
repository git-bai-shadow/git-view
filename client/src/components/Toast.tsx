import clsx from 'clsx'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import type { ToastHook } from '../hooks/useToast'

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
}

const colors = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
}

const iconColors = {
  success: 'text-green-500',
  error: 'text-red-500',
  info: 'text-blue-500',
}

export function ToastContainer({ toast }: { toast: ToastHook }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toast.toasts.map(t => {
        const Icon = icons[t.type]
        return (
          <div
            key={t.id}
            className={clsx(
              'flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg toast-enter',
              colors[t.type]
            )}
          >
            <Icon className={clsx('w-5 h-5 shrink-0', iconColors[t.type])} />
            <span className="text-sm flex-1">{t.message}</span>
            <button
              onClick={() => toast.remove(t.id)}
              className="shrink-0 hover:opacity-70 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

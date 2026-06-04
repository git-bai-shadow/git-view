import { AlertTriangle } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({ title, message, confirmLabel = '确认', danger = false, onConfirm, onCancel }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onCancel} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4 animate-fade-in">
        <div className="flex items-center gap-3 mb-3">
          <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center', danger ? 'bg-red-50' : 'bg-yellow-50')}>
            <AlertTriangle className={clsx('w-5 h-5', danger ? 'text-red-500' : 'text-yellow-500')} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
        <p className="text-sm text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors rounded-lg">取消</button>
          <button
            onClick={onConfirm}
            className={clsx(
              'px-4 py-2 text-sm text-white rounded-lg transition-colors font-medium',
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

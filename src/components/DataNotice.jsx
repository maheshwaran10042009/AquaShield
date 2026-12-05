import { AlertTriangle, LoaderCircle, RefreshCw } from 'lucide-react'

export function LoadingNotice({ children = 'Loading data…' }) {
  return <p className="data-notice" role="status"><LoaderCircle size={16} className="spin" />{children}</p>
}

export function ErrorNotice({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="data-error" role="alert">
      <AlertTriangle size={17} />
      <span>{message}</span>
      {onRetry && <button className="secondary-button" type="button" onClick={onRetry}><RefreshCw size={14} /> Retry</button>}
    </div>
  )
}

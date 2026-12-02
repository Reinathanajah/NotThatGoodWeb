import './feedback.css'

export type BannerVariant = 'loading' | 'empty' | 'error' | 'info' | 'success'

interface StatusBannerProps {
  variant: BannerVariant
  title: string
  message?: string
  actionLabel?: string
  onAction?: () => void
  skeletonLines?: number
}

export function StatusBanner({
  variant,
  title,
  message,
  actionLabel,
  onAction,
}: StatusBannerProps) {
  if (variant === 'loading') {
    return (
      <div className="ntgw-loader" role="status" aria-live="polite">
        <span className="ntgw-spinner" aria-hidden="true" />
        <span>{title}</span>
      </div>
    )
  }

  const role = variant === 'error' ? 'alert' : 'status'

  return (
    <div className={`status-banner status-banner--${variant}`} role={role}>
      <div className="status-banner-body">
        <p className="status-banner-title">{title}</p>
        {message ? <p className="status-banner-desc">{message}</p> : null}
      </div>

      {actionLabel && onAction ? (
        <button type="button" className="sf-btn sf-btn--secondary" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
